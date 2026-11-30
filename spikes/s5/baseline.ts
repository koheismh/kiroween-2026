// Throwaway spike S5 (task 8.2): derive the baseline pack mechanically from the repo pack.
// Usage: node spikes/s5/baseline.ts <repo-pack.json> <cutoff-date YYYY-MM-DD> <out.json>
// Rule: drop every rule version whose knownFrom is after the cutoff (the original snapshot's
// publication date). Everything else is copied unchanged. Output is JSON with 2-space indent and a
// trailing newline. No clock, network, or randomness.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const [packPath, cutoff, outPath] = process.argv.slice(2);
if (!packPath || !cutoff || !outPath || !/^\d{4}-\d{2}-\d{2}$/.test(cutoff)) {
  console.error("usage: node spikes/s5/baseline.ts <repo-pack.json> <cutoff YYYY-MM-DD> <out.json>");
  process.exit(2);
}
const pack = JSON.parse(readFileSync(packPath, "utf8")) as { rules: { ruleId: string; versionId: string; knownFrom: string }[] };
const dropped = pack.rules.filter((r) => r.knownFrom > cutoff).map((r) => `${r.ruleId}@${r.versionId}`);
pack.rules = pack.rules.filter((r) => r.knownFrom <= cutoff);
const text = JSON.stringify(pack, null, 2) + "\n";
writeFileSync(outPath, text);
console.log(`kept ${pack.rules.length}, dropped ${dropped.length}: ${dropped.join(", ")}`);
console.log(`sha256 ${createHash("sha256").update(text, "utf8").digest("hex")}`);
