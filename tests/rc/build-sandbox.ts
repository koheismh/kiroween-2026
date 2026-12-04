// Shared fixture for RC-1, RC-2, RC-4, RC-8 (black-box build tests).
// A sandbox is a copy of `site/`, both `apps/<id>/` directories, and the root package/tsconfig files,
// placed inside the repository folder as `.build-tmp-rc-*` (gitignored via `.build-tmp-*/`) so that
// Node and Vite still resolve dependencies from the repository `node_modules`.
// The build is run as a child process with the sandbox as its working root. Real `apps/`, approvals,
// ground truth, and keys are only read (copied), never written. Approval records are produced with
// library functions and a temporary in-memory key; no command-line approval tooling is run.
//
// A plain copy inherits whatever approval state the repository has (both apps are approved since
// commit b437fc3). Tests that need unapproved apps must say so: `Sandbox.create({ unapproved: true })`
// deletes the copied signed record and gate report inside the sandbox only, which is the state the
// repository had before the developer approved (public key and trust anchor present, no record).
import { spawnSync } from "node:child_process";
import { vi } from "vitest";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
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

  /**
   * Copy the buildable parts of the repo. `proposals/` is skipped unless `withProposals` is set.
   * With `unapproved`, both apps start without an approval record, whatever the repository holds.
   */
  static create(opts: { withProposals?: boolean; unapproved?: boolean } = {}): Sandbox {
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
    const sb = new Sandbox(root);
    if (opts.unapproved) for (const id of APP_IDS) sb.clearApproval(id);
    return sb;
  }

  /**
   * Put one app into the unapproved state by deleting the sandbox copies of the signed approval record and
   * the gate report. The public key and the trust anchor stay, as before the first real approval.
   * Refuses any path outside this sandbox, so the repository's real approval records cannot be touched.
   */
  clearApproval(id: AppId): void {
    const base = resolve(this.root) + sep;
    if (!resolve(this.root).startsWith(resolve(REPO, ".build-tmp-rc-"))) throw new Error(`not a sandbox: ${this.root}`);
    for (const k of ["record", "gateReport"] as const) {
      const p = resolve(appPath(this.app(id), k));
      if (!p.startsWith(base)) throw new Error(`refusing to delete outside the sandbox: ${p}`);
      rmSync(p, { force: true });
    }
    if (this.hasApprovalRecord(id)) throw new Error(`${id}: approval record still present after clearApproval`);
  }

  /** True when the sandbox copy of the app has a signed approval record. */
  hasApprovalRecord(id: AppId): boolean {
    return existsSync(appPath(this.app(id), "record"));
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

/**
 * Read-only snapshot of the repository's real approval files (content, or null when absent).
 * Tests compare it before and after to show that no sandbox operation touched the real records.
 */
export function readRealApprovalState(): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const id of APP_IDS) {
    for (const k of ["record", "publicKey", "gateReport", "trustAnchor", "pack", "lock"] as const) {
      const p = appPath(join(REPO, "apps", id), k);
      out[`${id}/${relative(join(REPO, "apps", id), p).split("\\").join("/")}`] = existsSync(p) ? readFileSync(p, "utf8") : null;
    }
  }
  return out;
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
