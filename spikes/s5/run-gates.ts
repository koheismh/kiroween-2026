// Throwaway spike S5 (task 8.3): run the required gates on a candidate pack in a temp app directory.
// Usage (repo root, after `npm run typecheck`):
//   node spikes/s5/run-gates.ts <candidate-pack.json> <out-dir> <label>
// Builds a temp app dir: rules/pack.json (candidate), both US source snapshots, and a read-only copy of the
// real ground-truth/. Calls the shared `runGates`. Never writes to apps/, never reads approvals/.
// stdout: one diagnostic per line. Exit 0 when every gate passed, 1 when a gate failed, 2 on usage or setup error.
// Writes <out-dir>/report.json (verbatim GateReport), diagnostics.json and diag-NN.txt (one per diagnostic).
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { runGates } from "../../packages/core/dist/node/gate-run.js";

const [packArg, outArg, label] = process.argv.slice(2);
if (!packArg || !outArg || !label) {
  console.error("usage: node spikes/s5/run-gates.ts <candidate-pack.json> <out-dir> <label>");
  process.exit(2);
}
const app = resolve("apps/us-tax-estimator");
const tmp = mkdtempSync(join(tmpdir(), "s5-gates-"));
const readonlyFiles: string[] = [];
try {
  mkdirSync(join(tmp, "rules"), { recursive: true });
  cpSync(resolve(packArg), join(tmp, "rules", "pack.json"));
  for (const id of ["us-irb-2024-45", "us-irb-2025-45"]) {
    cpSync(join(app, "sources", id), join(tmp, "sources", id), { recursive: true });
  }
  cpSync(join(app, "ground-truth"), join(tmp, "ground-truth"), { recursive: true });
  for (const f of readdirSync(join(tmp, "ground-truth"))) {
    const p = join(tmp, "ground-truth", f);
    if (statSync(p).isFile()) {
      chmodSync(p, 0o444);
      readonlyFiles.push(p);
    }
  }

  const r = runGates(tmp);
  mkdirSync(resolve(outArg), { recursive: true });
  const out = resolve(outArg);
  if (!r.ok) {
    const line = `${r.failed}: ${r.detail}`;
    console.log(line);
    writeFileSync(join(out, "report.json"), JSON.stringify({ runGatesFailed: r }, null, 2) + "\n");
    writeFileSync(join(out, "diagnostics.json"), JSON.stringify([line], null, 2) + "\n");
    process.exitCode = 1;
  } else {
    const { report, lines } = r.run;
    for (const l of lines) console.log(l);
    writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
    writeFileSync(join(out, "diagnostics.json"), JSON.stringify(lines, null, 2) + "\n");
    lines.forEach((l, i) => writeFileSync(join(out, `diag-${String(i + 1).padStart(2, "0")}.txt`), l + "\n"));
    console.error(`label=${label} packDigest=${report.packDigest} gates=${report.gates.map((g) => `${g.id}:${g.status}`).join(",")}`);
    process.exitCode = report.gates.every((g) => g.status === "pass") ? 0 : 1;
  }
} catch (e) {
  console.error(`setup error: ${e instanceof Error ? e.stack : String(e)}`);
  process.exitCode = 2;
} finally {
  for (const p of readonlyFiles) {
    try { chmodSync(p, 0o666); } catch { /* ignore */ }
  }
  rmSync(tmp, { recursive: true, force: true });
}
void readFileSync;
