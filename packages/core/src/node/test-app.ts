// Test-only fixture: builds a small, fully valid app directory (pack, source snapshot, attested
// ground truth) inside a caller-supplied temp directory. Used by CLI and gate-run tests so they
// never touch the real apps/ directories.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { GroundTruthExample } from "../groundtruth.js";
import type { Expr } from "../model.js";
import { appPath } from "./approval-files.js";
import { attestGroundTruth, groundTruthDir } from "./groundtruth-files.js";

export const SOURCE_ID = "src-1";
export const SOURCE_TEXT = "The standard deduction for a single filer is 15,000 dollars.";
export const SOURCE_SHA = createHash("sha256").update(SOURCE_TEXT).digest("hex");
export const QUOTE = "standard deduction for a single filer";

const lit = (value: number | boolean | string): Expr => ({ op: "lit", value });

export function makePackJson(opts: { taxAdd?: number; quote?: string; badSchema?: boolean } = {}): unknown {
  const rule = (ruleId: string, expr: Expr) => ({
    ruleId,
    versionId: "1",
    appliesFrom: "2025-01-01",
    appliesTo: "2025-12-31",
    knownFrom: "2024-11-04",
    knownFromBasis: "publication",
    citations: [{ sourceId: SOURCE_ID, snapshotSha256: SOURCE_SHA, quote: opts.quote ?? QUOTE }],
    expr,
  });
  return {
    appId: "t",
    schemaVersion: opts.badSchema ? 99 : 1,
    scope: { period: { min: "2025-01-01", max: "2025-12-31" }, facts: { wages: { type: "integer", min: 0, max: 1000000 } } },
    rules: [rule("tax", { op: "add", args: [{ op: "fact", path: "wages" }, lit(opts.taxAdd ?? 10)] }), rule("flag", lit(true))],
  };
}

export function makeExample(id: string, over: Partial<GroundTruthExample> = {}): GroundTruthExample {
  return {
    id,
    sourceId: SOURCE_ID,
    locator: "table 1",
    period: "2025-06-01",
    knowledgeDate: "2025-06-01",
    facts: { wages: 100 },
    expected: { tax: 110, flag: true },
    attester: "human",
    ...over,
  };
}

export function writeJsonFile(path: string, v: unknown): void {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, JSON.stringify(v, null, 2));
}

/** Write the source snapshot, the pack, and one attested example (via `attestGroundTruth`, temp dir only). */
export function buildApp(appDir: string, opts: { pack?: unknown; example?: GroundTruthExample; attest?: boolean } = {}): void {
  const src = join(appDir, "sources", SOURCE_ID);
  mkdirSync(src, { recursive: true });
  writeFileSync(join(src, "original.bin"), SOURCE_TEXT);
  writeFileSync(join(src, "extracted.txt"), SOURCE_TEXT);
  writeJsonFile(join(src, "meta.json"), { id: SOURCE_ID, sha256: SOURCE_SHA });
  writeJsonFile(appPath(appDir, "pack"), opts.pack ?? makePackJson());
  mkdirSync(groundTruthDir(appDir), { recursive: true });
  writeJsonFile(join(groundTruthDir(appDir), "a.json"), opts.example ?? makeExample("a"));
  if (opts.attest !== false) attestGroundTruth(appDir);
}
