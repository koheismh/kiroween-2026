import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildImpactReport, type ImpactPairInput, type ImpactSide } from "./impact.js";
import type { RulePack } from "./model.js";

const pack = JSON.parse(
  readFileSync(new URL("../../../apps/us-tax-estimator/rules/pack.json", import.meta.url), "utf8"),
) as RulePack;

const facts = (wagesCents: number) => ({
  claimedAsDependent: false,
  filingStatus: "single",
  wagesCents,
  age65OrOlder: false,
  blind: false,
});

const side = (id: string, knowledgeDate: string, wagesCents: number, expected: ImpactSide["expected"], period = "2025-12-31"): ImpactSide => ({
  exampleId: id,
  sourceId: `src-${id}`,
  locator: `loc-${id}`,
  attester: "tester",
  period,
  knowledgeDate,
  facts: facts(wagesCents),
  expected,
});

const pairA = (): ImpactPairInput => ({
  id: "P-A",
  title: "a",
  before: side("A1", "2025-06-30", 5000000, { incomeTaxCents: 396150, standardDeductionCents: 1500000 }),
  after: side("A2", "2025-12-31", 5000000, { incomeTaxCents: 387150, standardDeductionCents: 1575000 }),
});
const pairB = (): ImpactPairInput => ({
  id: "P-B",
  title: "b",
  before: side("B1", "2025-06-30", 1550000, { incomeTaxCents: 5000, standardDeductionCents: 1500000 }),
  after: side("B2", "2025-12-31", 1550000, { incomeTaxCents: 0, standardDeductionCents: 1575000 }),
});

describe("buildImpactReport", () => {
  it("builds rows with before, after, delta, refs and labels", () => {
    const r = buildImpactReport(pack, [pairA()]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.report.appId).toBe(pack.appId);
    expect(r.report.labels[0]).toBe("historical replay");
    expect(r.report.rows.map((x) => x.output)).toEqual(["incomeTaxCents", "standardDeductionCents"]);
    const tax = r.report.rows[0]!;
    expect([tax.before, tax.after, tax.delta]).toEqual([396150, 387150, -9000]);
    expect(tax.beforeRef).toEqual({ exampleId: "A1", sourceId: "src-A1", locator: "loc-A1" });
    expect(tax.kind).toBe("correct-at-the-time-superseded");
  });

  it("has no sum or average fields; counts are per output key only", () => {
    const r = buildImpactReport(pack, [pairA(), pairB()]);
    if (!r.ok) throw new Error("expected ok");
    expect(Object.keys(r.report).sort()).toEqual(["appId", "counts", "labels", "rows"]);
    expect(r.report.counts).toEqual({
      incomeTaxCents: { changed: 2, unchanged: 0 },
      standardDeductionCents: { changed: 2, unchanged: 0 },
    });
  });

  it("counts an unchanged output", () => {
    const p = pairA();
    p.after = side("A2", "2025-12-31", 5000000, { incomeTaxCents: 387150 });
    p.before = side("A1", "2025-12-31", 5000000, { incomeTaxCents: 387150 }, "2025-12-31");
    const r = buildImpactReport(pack, [p]);
    if (!r.ok) throw new Error("expected ok");
    expect(r.report.counts).toEqual({ incomeTaxCents: { changed: 0, unchanged: 1 } });
  });

  it("only compares output keys present in both expected objects", () => {
    const p = pairA();
    p.before.expected = { incomeTaxCents: 396150 };
    const r = buildImpactReport(pack, [p]);
    if (!r.ok) throw new Error("expected ok");
    expect(r.report.rows.map((x) => x.output)).toEqual(["incomeTaxCents"]);
  });

  it("is order independent and deterministic", () => {
    const x = buildImpactReport(pack, [pairA(), pairB()]);
    const y = buildImpactReport(pack, [pairB(), pairA()]);
    const z = buildImpactReport(pack, [pairA(), pairB()]);
    expect(y).toEqual(x);
    expect(z).toEqual(x);
    if (x.ok) expect(x.report.rows.map((r) => r.pairId)).toEqual(["P-A", "P-A", "P-B", "P-B"]);
  });

  it("returns an empty report for no pairs", () => {
    const r = buildImpactReport(pack, []);
    expect(r).toMatchObject({ ok: true, report: { rows: [], counts: {} } });
  });

  it("labels different periods as rule change between periods", () => {
    const p = pairA();
    p.before = side("A1", "2025-06-30", 5000000, { incomeTaxCents: 396150 }, "2025-06-30");
    const r = buildImpactReport(pack, [p]);
    if (!r.ok) throw new Error("expected ok");
    expect(r.report.rows[0]!.kind).toBe("rule-change-between-periods");
  });

  it("fails with facts-differ when facts differ", () => {
    const p = pairA();
    p.after.facts = facts(5000100);
    expect(buildImpactReport(pack, [p])).toEqual({ ok: false, failures: [{ kind: "facts-differ", pairId: "P-A" }] });
  });

  it("fails with unsupported and reason codes", () => {
    const p = pairA();
    p.before.facts = { ...facts(5000000), filingStatus: "married" };
    p.after.facts = { ...facts(5000000), filingStatus: "married" };
    const r = buildImpactReport(pack, [p]);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    const sides = r.failures.map((f) => (f.kind === "unsupported" ? f.side : f.kind));
    expect(sides).toEqual(["before", "after"]);
    const f = r.failures[0]!;
    expect(f.kind === "unsupported" && f.reasons.length > 0).toBe(true);
  });

  it("fails with value-mismatch naming side and output", () => {
    const p = pairA();
    p.after.expected = { incomeTaxCents: 387151 };
    const r = buildImpactReport(pack, [p]);
    expect(r).toEqual({
      ok: false,
      failures: [{ kind: "value-mismatch", pairId: "P-A", side: "after", output: "incomeTaxCents", expected: 387151, actual: 387150 }],
    });
  });

  it("fails with value-mismatch when the evaluator gives no such output", () => {
    const p = pairA();
    p.before.expected = { incomeTaxCents: 396150, noSuchOutput: 1 };
    const r = buildImpactReport(pack, [p]);
    expect(r.ok).toBe(false);
  });

  it("returns every failing pair, sorted by pair id", () => {
    const a = pairA();
    const b = pairB();
    a.after.facts = facts(1);
    b.after.facts = facts(2);
    const r = buildImpactReport(pack, [b, a]);
    expect(r).toEqual({
      ok: false,
      failures: [
        { kind: "facts-differ", pairId: "P-A" },
        { kind: "facts-differ", pairId: "P-B" },
      ],
    });
  });
});
