import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { evaluate, validateRulePack } from "@changeling/core";
import type { OutputMeta } from "@changeling/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FACT_INPUTS } from "./facts.ts";
import { buildInput, DEFAULT_FORM, evaluateForm, formatValue, OUTPUT_IDS } from "./view-model.ts";
import type { FormState } from "./view-model.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const packRaw = JSON.parse(readFileSync(here("../../rules/pack.json"), "utf8"));
const outputs = JSON.parse(readFileSync(here("../../outputs.json"), "utf8")) as Record<string, OutputMeta>;
const v = validateRulePack(packRaw);
if (!v.ok) throw new Error(v.errors.join("; "));
const pack = v.pack;

/** Walk any object and report whether a number appears. */
const hasNumber = (x: unknown): boolean =>
  typeof x === "number" || (typeof x === "object" && x !== null && Object.values(x).some(hasNumber));

describe("FACT_INPUTS", () => {
  it("covers every scope fact", () => {
    const paths: string[] = [];
    for (const [k, f] of Object.entries(pack.scope.facts)) {
      if (f.type === "array") for (const ik of Object.keys(f.item)) paths.push(`${k}[].${ik}`);
      else paths.push(k);
    }
    expect([...FACT_INPUTS].sort()).toEqual(paths.sort());
  });
});

describe("formatValue", () => {
  it("formats yen and counts", () => {
    expect(formatValue(outputs["monthlyAllowanceYen"], 35000)).toBe("¥35,000");
    expect(formatValue(outputs["paymentsPerYear"], 6)).toBe("6");
    expect(formatValue({ label: "x", unit: "USD", scale: 100, per: "" }, 396150)).toBe("$3,961.50");
  });
});

describe("evaluateForm", () => {
  it("shows the evaluator's numbers for the default household", () => {
    const { result, view } = evaluateForm(pack, outputs, DEFAULT_FORM);
    expect(result.kind).toBe("ok");
    expect(view.kind).toBe("ok");
    if (view.kind === "ok") expect(view.trace.length).toBeGreaterThan(0);
  });

  it("explains UNVERIFIED_CASE in plain English with no number", () => {
    // Third birthday in the payment month.
    const form: FormState = { ...DEFAULT_FORM, children: [{ birthDate: "2021-11-10", supported: false }] };
    const { view } = evaluateForm(pack, outputs, form);
    expect(view.kind).toBe("unsupported");
    if (view.kind === "unsupported") {
      expect(view.reasons.map((r) => r.code)).toContain("UNVERIFIED_CASE");
      expect(view.reasons[0]?.explanation).toMatch(/not checked/);
      expect(hasNumber(view)).toBe(false);
    }
  });

  it("reports a bad knowledge date and bad text without a number", () => {
    const a = evaluateForm(pack, outputs, { ...DEFAULT_FORM, knowledgeDate: "" }).view;
    expect(a.kind === "unsupported" && a.reasons[0]?.code).toBe("INVALID_KNOWLEDGE_DATE");
    const b = evaluateForm(pack, outputs, { ...DEFAULT_FORM, recipientIncomeYen: "12.5" }).view;
    expect(b.kind === "unsupported" && b.reasons.some((r) => r.code === "INVALID_FACT_TYPE")).toBe(true);
    const c = evaluateForm(pack, outputs, { ...DEFAULT_FORM, recipientIncomeYen: "" }).view;
    expect(c.kind === "unsupported" && c.reasons.some((r) => r.code === "MISSING_FACT")).toBe(true);
  });
});

// Feature: checkpoint-2-delivery, Property 1: View matches evaluator
// **Validates: Requirements 3.3, 3.4, 3.8, 3.9, 16.5**
describe("Property 1: view matches evaluator", () => {
  const ymd = fc
    .tuple(fc.integer({ min: 2005, max: 2026 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 28 }))
    .map(([y, m, d]) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  const formArb: fc.Arbitrary<FormState> = fc.record({
    recipientIncomeYen: fc.oneof(fc.integer({ min: 0, max: 12_000_000 }).map(String), fc.constantFrom("", "abc", "1.5", "-3")),
    dependents: fc.oneof(fc.integer({ min: 0, max: 5 }).map(String), fc.constantFrom("", "9")),
    children: fc.array(fc.record({ birthDate: fc.oneof(ymd, fc.constant("")), supported: fc.boolean() }), { maxLength: 7 }),
    periodMonth: fc
      .tuple(fc.integer({ min: 2023, max: 2027 }), fc.integer({ min: 1, max: 12 }))
      .map(([y, m]) => `${y}-${String(m).padStart(2, "0")}`),
    knowledgeDate: fc.oneof(ymd, fc.constant("")),
  });

  it("shows the same values or reason codes as evaluate, and no number when unsupported", () => {
    fc.assert(
      fc.property(formArb, (form) => {
        const { view } = evaluateForm(pack, outputs, form);
        const input = buildInput(form);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input.knowledgeDate) || Number.isNaN(Date.parse(input.knowledgeDate))) {
          expect(view.kind).toBe("unsupported");
          expect(hasNumber(view)).toBe(false);
          return;
        }
        const direct = evaluate(pack, input);
        if (direct.kind === "unsupported") {
          expect(view.kind).toBe("unsupported");
          if (view.kind === "unsupported") expect(view.reasons.map((r) => r.code)).toEqual(direct.reasons.map((r) => r.code));
          expect(hasNumber(view)).toBe(false);
        } else {
          expect(view.kind).toBe("ok");
          if (view.kind === "ok") {
            for (const id of OUTPUT_IDS) {
              const shown = view.outputs.find((o) => o.id === id);
              expect(shown?.raw).toBe(direct.values[id]);
              expect(shown?.display).toBe(formatValue(outputs[id], direct.values[id] as number));
            }
          }
        }
      }),
      { numRuns: 200 },
    );
  });
});
