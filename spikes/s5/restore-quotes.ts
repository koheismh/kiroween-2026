// Throwaway spike S5 (task 8.4): human-directed, agent-executed repair of the four corrupted baseline citation quotes.
// Usage (repo root): node spikes/s5/restore-quotes.ts <proposal-pack.json> <baseline-pack.json> <out-pack.json>
// Reads and writes raw bytes as UTF-8 without BOM. Changes only the text of citation quotes on versions that exist
// in the baseline pack and whose quote differs from the baseline quote. Everything else is copied byte for byte.
// Then verifies: output parses; every baseline version is deep-equal to the output's version; the only differences
// from the input are the replaced quotes; each restored quote is byte-identical to the baseline and is a substring
// of the snapshot's extracted.txt.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { isDeepStrictEqual } from "node:util";

const [propArg, baseArg, outArg] = process.argv.slice(2);
if (!propArg || !baseArg || !outArg) {
  console.error("usage: node spikes/s5/restore-quotes.ts <proposal> <baseline> <out>");
  process.exit(2);
}
const rd = (p: string): Buffer => readFileSync(resolve(p));
const propBuf = rd(propArg);
const baseBuf = rd(baseArg);
const hasBom = (b: Buffer) => b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf;
if (hasBom(propBuf) || hasBom(baseBuf)) throw new Error("BOM present in input");
const propText = propBuf.toString("utf8");
const prop = JSON.parse(propText);
const base = JSON.parse(baseBuf.toString("utf8"));

let out = propText;
const changes: { ruleId: string; versionId: string; index: number; from: string; to: string }[] = [];
for (const bv of base.rules) {
  const pv = prop.rules.find((v: any) => v.ruleId === bv.ruleId && v.versionId === bv.versionId);
  if (!pv) throw new Error(`baseline version missing in proposal: ${bv.ruleId}@${bv.versionId}`);
  if (pv.citations.length !== bv.citations.length) throw new Error(`citation count differs: ${bv.ruleId}@${bv.versionId}`);
  bv.citations.forEach((bc: any, i: number) => {
    const pc = pv.citations[i];
    if (pc.quote !== bc.quote) {
      const from = JSON.stringify(pc.quote);
      const to = JSON.stringify(bc.quote);
      const n = out.split(from).length - 1;
      if (n !== 1) throw new Error(`expected exactly 1 occurrence of corrupted quote, got ${n}: ${from}`);
      out = out.replace(from, () => to);
      changes.push({ ruleId: bv.ruleId, versionId: bv.versionId, index: i, from: pc.quote, to: bc.quote });
    }
  });
}
mkdirSync(dirname(resolve(outArg)), { recursive: true });
writeFileSync(resolve(outArg), Buffer.from(out, "utf8"));

// Verification
const outBuf = rd(outArg);
const fin = JSON.parse(outBuf.toString("utf8"));
if (hasBom(outBuf)) throw new Error("BOM in output");
for (const bv of base.rules) {
  const fv = fin.rules.find((v: any) => v.ruleId === bv.ruleId && v.versionId === bv.versionId);
  if (!isDeepStrictEqual(fv, bv)) throw new Error(`restored version not deep-equal to baseline: ${bv.ruleId}@${bv.versionId}`);
}
// Only the changed quotes differ: undo them in the output and compare with the input bytes.
let undone = out;
for (const c of changes) undone = undone.replace(JSON.stringify(c.to), () => JSON.stringify(c.from));
if (undone !== propText) throw new Error("output differs from input beyond the quote changes");
const snapText = new Map<string, string>();
for (const c of changes) {
  const bq = Buffer.from(c.to, "utf8");
  const baseHas = baseBuf.includes(bq);
  const sid = base.rules.find((v: any) => v.ruleId === c.ruleId && v.versionId === c.versionId).citations[c.index].sourceId;
  if (!snapText.has(sid)) snapText.set(sid, readFileSync(join("apps/us-tax-estimator/sources", sid, "extracted.txt")).toString("utf8"));
  const inSnap = Buffer.from(snapText.get(sid)!, "utf8").includes(bq);
  console.log(`${c.ruleId}@${c.versionId}[${c.index}] bytes=${bq.length} inBaselineBytes=${baseHas} inSnapshotExtractedBytes=${inSnap}`);
  if (!baseHas) throw new Error("restored quote not found byte-for-byte in baseline");
}
console.log(`changes=${changes.length}`);
console.log(`out=${outArg} bytes=${outBuf.length}`);
