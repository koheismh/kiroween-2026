// Site build orchestrator.
//   node site/build.ts --mode development|release [--data-only]
// Development: always builds, output in dist-dev/. Release: exits 1 before writing any
// output unless both apps are "verified"; builds into a temp directory and renames it to
// dist/ only after every step passed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { canonicalDigest } from "@changeling/core/dist/node/signing.js";
import type { AppSiteData, BuildMode, OutputMeta } from "@changeling/core";
import { checkApproval, formatRefusal, releaseFailures, type AppRoot } from "./build/approval.ts";
import { buildEvidence } from "./build/evidence.ts";
import { buildImpact } from "./build/impact.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APP_IDS = ["jp-child-allowance", "us-tax-estimator"] as const;
const GENERATED = resolve(ROOT, "site", "generated");

function parseArgs(argv: string[]): { mode: BuildMode; dataOnly: boolean } {
  const i = argv.indexOf("--mode");
  const mode = i >= 0 ? argv[i + 1] : undefined;
  if (mode !== "development" && mode !== "release") {
    console.error("usage: node site/build.ts --mode development|release [--data-only]");
    process.exit(2);
  }
  return { mode, dataOnly: argv.includes("--data-only") };
}

function gitCommit(): string {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

async function main(): Promise<void> {
  const { mode, dataOnly } = parseArgs(process.argv.slice(2));
  // Release: drop any previous deployable output first, so a refused or failed run leaves none.
  if (mode === "release") {
    rmSync(resolve(ROOT, "dist"), { recursive: true, force: true });
    rmSync(resolve(ROOT, ".build-tmp-release"), { recursive: true, force: true });
  }
  const commit = gitCommit();
  const roots: AppRoot[] = APP_IDS.map((appId) => ({ appId, dir: resolve(ROOT, "apps", appId) }));
  // Approval first: pack and approval inputs are read once, and a release refuses before any other work.
  const checked = await Promise.all(roots.map((r) => checkApproval(r)));
  if (mode === "release") {
    const statuses = roots.map((r, i) => ({ appId: r.appId, approval: checked[i]!.approval }));
    if (releaseFailures(statuses).length > 0) {
      console.error(formatRefusal(statuses));
      process.exit(1);
    }
  }

  const apps: AppSiteData[] = [];
  for (const [i, app] of roots.entries()) {
    const { appId } = app;
    const { approval, pack } = checked[i]!;
    const digest = canonicalDigest(pack);
    const outputs = JSON.parse(readFileSync(resolve(app.dir, "outputs.json"), "utf8")) as Record<string, OutputMeta>;
    apps.push({
      appId,
      buildMode: mode,
      approval,
      pack,
      packDigest: digest.ok ? digest.digest : "unavailable",
      outputs,
      evidence: await buildEvidence(app),
      impact: await buildImpact(app),
      builtFrom: { commit },
    });
  }

  rmSync(GENERATED, { recursive: true, force: true });
  mkdirSync(GENERATED, { recursive: true });
  for (const a of apps) writeFileSync(resolve(GENERATED, `${a.appId}.json`), JSON.stringify(a));
  writeFileSync(resolve(GENERATED, "all.json"), JSON.stringify({ buildMode: mode, apps }));
  if (dataOnly) return;

  const finalDir = resolve(ROOT, mode === "release" ? "dist" : "dist-dev");
  const outDir = mode === "release" ? resolve(ROOT, ".build-tmp-release") : finalDir;
  rmSync(outDir, { recursive: true, force: true });

  const projects = [
    { config: resolve(ROOT, "site", "vite.config.ts"), out: outDir },
    ...APP_IDS.map((id) => ({
      config: resolve(ROOT, "apps", id, "web", "vite.config.ts"),
      out: resolve(outDir, id),
    })),
  ];
  try {
    for (const p of projects) {
      await build({ configFile: p.config, logLevel: "warn", build: { outDir: p.out, emptyOutDir: false } });
    }
  } catch (e) {
    if (mode === "release") rmSync(outDir, { recursive: true, force: true }); // leave no release output
    throw e;
  }
  if (mode === "release") {
    if (!existsSync(outDir)) throw new Error("release output missing");
    renameSync(outDir, finalDir);
  }
  console.log(`${mode} build written to ${finalDir}`);
  for (const a of apps) console.log(`  ${a.appId}: ${a.approval.status}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
