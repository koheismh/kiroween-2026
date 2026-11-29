// Ground-truth evaluation gate (task 7.4). Temp directories and in-memory packs only; the real
// apps/*/ground-truth/ directories are never touched by these tests.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { evaluateExamples, groundTruthGateResult, type GroundTruthExample } from "../groundtruth.js";
import { validateRulePack, type Expr, type RulePack } from "../model.js";
import { attestGroundTruth, checkGroundTruthAgainstPack, groundTruthDir } from "./groundtruth-files.js";

const H = "c".repeat(64);
const lit = (value: number | boolean | string): Expr => ({ op: "lit", value });
const rule = (ruleId: string, expr: Expr) => ({
  ruleId,
  versionId: "1",
  appliesFrom: "2025-01-01",
  appliesTo: "2025-12-31",
  knownFrom: "2024-11-04",
  knownFromBasis: "publication",
  citations: [{ sourceId: "s", snapshotSha256: H, quote: "a quote long enough" }],
  expr,
});
// tax = wages + 10; flag = true
const mkPack = (taxExpr: Expr = { op: "add", args: [{ op: "fact", path: "wages" }, lit(10)] }): RulePack => {
  const r = validateRulePack({
    appId: "t",
    schemaVersion: 1,
    scope: { period: { min: "2025-01-01", max: "2025-12-31" }, facts: { wages: { type: "integer", min: 0, max: 1000000 } } },
    rules: [rule("tax", taxExpr), rule("flag", lit(true))],
  });
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.pack;
};

const ex = (id: string, over: Partial<GroundTruthExample> = {}): GroundTruthExample => ({
  id,
  sourceId: "src-1",
  locator: "table 1",
  period: "2025-06-01",
  knowledgeDate: "2025-06-01",
  facts: { wages: 100 },
  expected: { tax: 110, flag: true },
  attester: "human",
  ...over,
});

let app: string;
function put(name: string, v: unknown): void {
  const dir = groundTruthDir(app);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name), JSON.stringify(v, null, 2));
}
beforeEach(() => {
  app = mkdtempSync(join(tmpdir(), "changeling-gte-"));
});
afterEach(() => rmSync(app, { recursive: true, force: true }));

describe("ground-truth evaluation gate", () => {
  it("passes a correct pack with a valid lock", () => {
    put("a.json", ex("a"));
    attestGroundTruth(app);
    expect(checkGroundTruthAgainstPack(app, mkPack())).toEqual({ ok: true });
  });

  it("fails a valid lock combined with a wrong rule output, naming example and key", () => {
    put("a.json", ex("a"));
    expect(attestGroundTruth(app)).toMatchObject({ ok: true });
    const wrong = mkPack({ op: "add", args: [{ op: "fact", path: "wages" }, lit(11)] });
    const r = checkGroundTruthAgainstPack(app, wrong);
    expect(r).toEqual({
      ok: false,
      failures: [{ kind: "value-mismatch", id: "a", key: "tax", expected: 110, actual: 111 }],
    });
    expect(groundTruthGateResult(r)).toMatchObject({ status: "fail", message: expect.stringContaining("a: key tax") });
  });

  it("fails when an expected key is not a rule of the pack", () => {
    put("a.json", ex("a", { expected: { tax: 110, nope: 1 } }));
    attestGroundTruth(app);
    const r = checkGroundTruthAgainstPack(app, mkPack());
    expect(r.ok).toBe(false);
    // The evaluator reports the unknown rule as unsupported; it never invents a value.
    expect(r).toMatchObject({ failures: [{ kind: "unsupported-example", id: "a" }] });
  });

  it("fails on a missing output key when the result lacks it", () => {
    // Pure-function check with a pack whose evaluation result is fine but the example asks for a key
    // that cannot be produced: inherited property names must not count as outputs.
    const f = evaluateExamples(mkPack(), { "a.json": ex("a", { expected: { tax: 110, toString: 1 } }) });
    expect(f.length).toBe(1);
    expect(["missing-output", "unsupported-example"]).toContain(f[0]?.kind);
  });

  it("fails when the result is unsupported (fact outside scope)", () => {
    put("a.json", ex("a", { facts: { wages: 5000000 } }));
    attestGroundTruth(app);
    const r = checkGroundTruthAgainstPack(app, mkPack());
    expect(r).toMatchObject({ ok: false, failures: [{ kind: "unsupported-example", id: "a", reasons: ["FACT_OUT_OF_SCOPE(wages)"] }] });
  });

  it("fails an unevaluable example (period outside every rule version)", () => {
    put("a.json", ex("a", { period: "2026-01-01" }));
    attestGroundTruth(app);
    const r = checkGroundTruthAgainstPack(app, mkPack());
    expect(r).toMatchObject({ ok: false, failures: [{ kind: "unsupported-example", id: "a" }] });
  });

  it("reports an evaluator exception as an evaluation error", () => {
    const boom = { ...mkPack(), rules: null } as unknown as RulePack;
    const f = evaluateExamples(boom, { "a.json": ex("a") });
    expect(f).toMatchObject([{ kind: "evaluation-error", id: "a" }]);
  });

  it("still reports lock problems together with evaluation failures", () => {
    put("a.json", ex("a"));
    attestGroundTruth(app);
    put("b.json", ex("b")); // added after attest
    const wrong = mkPack(lit(0));
    const r = checkGroundTruthAgainstPack(app, wrong);
    expect(r.ok).toBe(false);
    const kinds = r.ok ? [] : r.failures.map((x) => x.kind);
    expect(kinds).toContain("added");
    expect(kinds.filter((k) => k === "value-mismatch")).toHaveLength(2);
  });

  it("skips schema-invalid examples in evaluation (reported by validation instead)", () => {
    put("a.json", { id: "a" });
    expect(evaluateExamples(mkPack(), { "a.json": { id: "a" } })).toEqual([]);
    expect(attestGroundTruth(app).ok).toBe(false);
  });
});
