// Shared fixture for RC-1, RC-2, RC-4, RC-8 (black-box build tests).
// A sandbox is a copy of `site/`, both `apps/<id>/` directories, and the root package/tsconfig files,
// placed inside the repository folder as `.build-tmp-rc-*` (gitignored via `.build-tmp-*/`) so that
// Node and Vite still resolve dependencies from the repository `node_modules`.
// The build is run as a child process with the sandbox as its working root. Real `apps/`, approvals,
// ground truth, and keys are only read (copied), never written. Approval records are produced with
// library functions and a temporary in-memory key; no command-line approval tooling is run.
import { spawnSync } from "node:child_process";
import { vi } from "vitest";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REQUIRED_GATES } from "@changeling/core/dist/gates.js";
import { appPath } from "@changeling/core/dist/node/approval-files.js";
import { canonicalDigest, generateApproverKey, signPayload, type ApprovalPayload } from "@changeling/core/dist/node/signing.js";

// Each build may take up to the spawnSync timeout below; the Vitest 5 s default is too short when
// several build-heavy RC files run in parallel. Applies to every test file that imports this fixture.
vi.setConfig({ testTimeout: 300_000 });

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const APP_IDS = ["jp-child-allowance", "us-tax-estimator"] as const;
export type AppId = (typeof APP_IDS)[number];
const PASS = "rc-temp-passphrase";

export interface BuildResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

export class Sandbox {
  readonly root: string;
  private constructor(root: string) {
    this.root = root;
  }

  /** Copy the buildable parts of the repo. `proposals/` is skipped unless `withProposals` is set. */
  static create(opts: { withProposals?: boolean } = {}): Sandbox {
    const root = mkdtempSync(join(REPO, ".build-tmp-rc-"));
    const keep = (src: string): boolean => {
      const rel = relative(REPO, src).split("\\").join("/");
      if (/(^|\/)(node_modules|generated|dist|dist-dev)(\/|$)/.test(rel)) return false;
      if (/\.test\.tsx?$/.test(rel)) return false;
      if (!opts.withProposals && /^apps\/[^/]+\/proposals(\/|$)/.test(rel)) return false;
      return true;
    };
    cpSync(join(REPO, "site"), join(root, "site"), { recursive: true, filter: keep });
    for (const id of APP_IDS) cpSync(join(REPO, "apps", id), join(root, "apps", id), { recursive: true, filter: keep });
    for (const f of readdirSync(REPO)) {
      if (/^(package\.json|tsconfig.*\.json)$/.test(f)) cpSync(join(REPO, f), join(root, f));
    }
    return new Sandbox(root);
  }

  destroy(): void {
    rmSync(this.root, { recursive: true, force: true });
  }

  app(id: AppId): string {
    return join(this.root, "apps", id);
  }
  path(...p: string[]): string {
    return join(this.root, ...p);
  }
  exists(...p: string[]): boolean {
    return existsSync(this.path(...p));
  }
  read(...p: string[]): string {
    return readFileSync(this.path(...p), "utf8");
  }
  readJson(...p: string[]): any {
    return JSON.parse(this.read(...p));
  }

  /** Edit a JSON file in place (content change). */
  editJson(file: string, fn: (v: any) => void): void {
    const v = JSON.parse(readFileSync(file, "utf8"));
    fn(v);
    writeFileSync(file, JSON.stringify(v, null, 2));
  }

  /**
   * Write gate report, public key, trust anchor and a signed record for the app's CURRENT pack and lock,
   * using a temporary key generated in memory. Library functions only.
   */
  approve(id: AppId, sharedKey?: ReturnType<typeof generateApproverKey>): void {
    const dir = this.app(id);
    const dig = (v: unknown): string => {
      const d = canonicalDigest(v);
      if (!d.ok) throw new Error("digest failed");
      return d.digest;
    };
    const pack = JSON.parse(readFileSync(appPath(dir, "pack"), "utf8"));
    const lock = JSON.parse(readFileSync(appPath(dir, "lock"), "utf8"));
    const gateReport = { schemaVersion: 1, packDigest: dig(pack), gates: REQUIRED_GATES.map((g) => ({ id: g, status: "pass" })) };
    const key = sharedKey ?? generateApproverKey(PASS);
    const payload: ApprovalPayload = {
      packDigest: dig(pack),
      gateReportDigest: dig(gateReport),
      groundTruthLockDigest: dig(lock),
      approverKeyId: key.keyId,
      approvedAt: "2025-01-03",
    };
    const s = signPayload(payload, key.privateKeyPem, PASS);
    if (!s.ok) throw new Error("sign failed");
    const put = (k: Parameters<typeof appPath>[1], text: string): void => {
      mkdirSync(dirname(appPath(dir, k)), { recursive: true });
      writeFileSync(appPath(dir, k), text);
    };
    put("gateReport", JSON.stringify(gateReport));
    put("publicKey", key.publicKeyPem);
    put("trustAnchor", JSON.stringify({ schemaVersion: 1, approverKeyId: key.keyId }));
    put("record", JSON.stringify({ schemaVersion: 1, payload, signature: s.signature }));
  }

  /** Run `node site/build.ts --mode <mode>` with the sandbox as root. */
  build(mode: "development" | "release", extra: { env?: Record<string, string>; nodeArgs?: string[] } = {}): BuildResult {
    const env = { ...process.env, ...extra.env };
    if (!extra.env || !("CHANGELING_TRUSTED_KEY_ID" in extra.env)) delete env.CHANGELING_TRUSTED_KEY_ID;
    const r = spawnSync(process.execPath, [...(extra.nodeArgs ?? []), "site/build.ts", "--mode", mode], {
      cwd: this.root,
      env,
      encoding: "utf8",
      timeout: 240_000,
    });
    return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
  }
}

/** Approve both apps with one temporary key; returns its key id. */
export function approveBoth(sb: Sandbox): string {
  const key = generateApproverKey(PASS);
  for (const id of APP_IDS) sb.approve(id, key);
  return key.keyId;
}

/** All file paths under a directory (relative, forward slashes). */
export function listFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out.push(relative(dir, p).split("\\").join("/"));
    }
  };
  if (existsSync(dir)) walk(dir);
  return out;
}
