// Spike S5 (task 8.5): prepare fixtures for the Crew reviewer from the three real S5 runs.
// Usage (repo root, after `npm run typecheck`): node spikes/s5/prepare-crew-fixtures.ts
// Reads each pack and its bare gates/run-<n>/report.json, computes the pack digest independently with
// canonicalDigest, runs checkGateReport, and writes spikes/s5/crew-fixtures/manifest.json.
// Exit 0 when every computed digest equals the report's packDigest, 1 on any mismatch, 2 on setup error.
// Read-only on S5 evidence, approvals/ and ground-truth/. Run 3 is the corrected candidate, not the unedited proposal.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { checkGateReport } from "../../packages/core/dist/gates.js";
import { canonicalDigest, sha256Hex } from "../../packages/core/dist/node/signing.js";

const RUNS = [
  { run: 1, label: "unedited proposal", pack: "apps/us-tax-estimator/proposals/s5-run-1/pack.json", report: "spikes/s5/run-1/gates/run-1/report.json" },
  { run: 2, label: "baseline control (deliberate negative test)", pack: "spikes/s5/run-1/baseline-pack.json", report: "spikes/s5/run-1/gates/run-2/report.json" },
  { run: 3, label: "corrected candidate (human-directed repair, not a pass for the unedited proposal)", pack: "apps/us-tax-estimator/proposals/s5-run-1-corrected/pack.json", report: "spikes/s5/run-1/gates/run-3/report.json" },
];

try {
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const dirty = execFileSync("git", ["status", "--porcelain", "--", "apps", "spikes/s5/run-1", "packages"], { encoding: "utf8" }).trim();
  let mismatch = false;
  const runs = RUNS.map((r) => {
    const pack = JSON.parse(readFileSync(resolve(r.pack), "utf8"));
    const reportBytes = readFileSync(resolve(r.report));
    const report = JSON.parse(reportBytes.toString("utf8"));
    const d = canonicalDigest(pack);
    if (!d.ok) throw new Error(`run ${r.run}: cannot canonicalize pack: ${d.code}`);
    const reportDigest = typeof report.packDigest === "string" ? report.packDigest : null;
    const digestMatches = reportDigest === d.digest;
    if (!digestMatches) mismatch = true;
    const check = checkGateReport(report, d.digest);
    return {
      run: r.run,
      label: r.label,
      packPath: r.pack,
      reportPath: r.report,
      computedPackDigest: d.digest,
      reportPackDigest: reportDigest,
      digestMatches,
      reportFileSha256: sha256Hex(reportBytes),
      checkGateReport: check,
    };
  });
  const manifest = { generatedBy: "spikes/s5/prepare-crew-fixtures.ts", repoCommit: commit, evidenceDirtyAtGeneration: dirty.length > 0, runs };
  const outDir = resolve("spikes/s5/crew-fixtures");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(resolve(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  for (const r of runs) {
    const failed = r.checkGateReport.ok ? [] : r.checkGateReport.failures.map((f) => (f.kind === "failed" || f.kind === "missing" || f.kind === "duplicate" ? `${f.kind}:${f.gateIds.join("+")}` : f.kind));
    console.log(`run ${r.run} digest=${r.computedPackDigest} match=${r.digestMatches} check=${r.checkGateReport.ok ? "ok" : failed.join(",")}`);
  }
  process.exitCode = mismatch ? 1 : 0;
} catch (e) {
  console.error(`setup error: ${e instanceof Error ? e.stack : String(e)}`);
  process.exitCode = 2;
}
