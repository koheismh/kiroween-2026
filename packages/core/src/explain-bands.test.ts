import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { evaluate, explainBands, type EvalInput } from "./evaluator.js";
import type { RulePack } from "./model.js";

const us = JSON.parse(readFileSync(new URL("../../../apps/us-tax-estimator/rules/pack.json", import.meta.url), "utf8")) as RulePack;

const input = (wagesCents: number, knowledgeDate = "2025-12-01"): EvalInput => ({
  facts: { wagesCents, filingStatus: "single", age65OrOlder: false, blind: false, claimedAsDependent: false },
  period: "2025-06-30",
  knowledgeDate,
  outputs: ["incomeTaxCents"],
});

function explain(wagesCents: number, knowledgeDate?: string) {
  const r = explainBands(us, input(wagesCents, knowledgeDate), "incomeTaxCents");
  if (r.kind !== "ok") throw new Error(`unsupported: ${JSON.stringify(r.reasons)}`);
  const ev = evaluate(us, input(wagesCents, knowledgeDate));
  if (ev.kind !== "ok") throw new Error("evaluate unsupported");
  expect(r.total).toBe(ev.values["incomeTaxCents"]);
  expect(r.rows.reduce((s, x) => s + x.amountInBand, 0)).toBe(r.input);
  return r;
}

describe("explainBands (US pack)", () => {
  it("first bracket only", () => {
    const r = explain(2_000_000); // taxable 425,000 cents
    expect(r.input).toBe(425_000);
    expect(r.rows[0]).toEqual({ from: 0, to: 1_192_500, bps: 1000, amountInBand: 425_000 });
    expect(r.rows.slice(1).every((x) => x.amountInBand === 0)).toBe(true);
    expect(r.total).toBe(42_500);
  });

  it("middle bracket spans two bands", () => {
    const r = explain(5_000_000); // taxable 3,425,000 cents
    expect(r.rows[0]?.amountInBand).toBe(1_192_500);
    expect(r.rows[1]).toEqual({ from: 1_192_500, to: 4_847_500, bps: 1200, amountInBand: 2_232_500 });
    expect(r.total).toBe(387_150);
  });

  it("top edge: taxable 626,350 dollars ends exactly at the sixth band", () => {
    const r = explain(64_210_000);
    expect(r.input).toBe(62_635_000);
    expect(r.rows[5]?.amountInBand).toBe(62_635_000 - 25_052_500);
    expect(r.rows[6]).toEqual({ from: 62_635_000, to: null, bps: 3700, amountInBand: 0 });
  });

  it("above the top edge reaches the open band", () => {
    const r = explain(64_210_000 + 100);
    expect(r.rows[6]?.amountInBand).toBe(100);
  });

  it("wages at the standard deduction give zero taxable income and zero tax", () => {
    const r = explain(1_575_000);
    expect(r.input).toBe(0);
    expect(r.total).toBe(0);
    expect(r.rows.every((x) => x.amountInBand === 0)).toBe(true);
  });

  it("uses the temporal rules of evaluate (original deduction before the revision is known)", () => {
    const r = explain(5_000_000, "2025-01-01");
    expect(r.input).toBe(3_500_000);
  });

  it("returns reasons for unsupported input, and for a rule that is not bands", () => {
    const bad = explainBands(us, { ...input(5_000_000), facts: { wagesCents: -1 } }, "incomeTaxCents");
    expect(bad.kind).toBe("unsupported");
    const notBands = explainBands(us, input(5_000_000), "standardDeductionCents");
    expect(notBands).toMatchObject({ kind: "unsupported", reasons: [{ code: "NOT_A_BANDS_RULE" }] });
  });
});
