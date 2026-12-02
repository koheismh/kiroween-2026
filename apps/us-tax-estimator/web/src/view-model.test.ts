import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { evaluate, type OutputMeta } from "../../../../packages/core/src/index.js";
import { loadPack } from "../../../../packages/core/src/node/pack-files.js";
import { FACT_INPUTS } from "./facts.ts";
import { buildView, DEFAULT_FORM, OUTPUT_KEYS, type FormState } from "./view-model.ts";

const appDir = fileURLToPath(new URL("../../", import.meta.url));
const pack = loadPack(appDir);
const outputs = JSON.parse(readFileSync(`${appDir}outputs.json`, "utf8")) as Record<string, OutputMeta>;
const form = (over: Partial<FormState>): FormState => ({ ...DEFAULT_FORM, ...over });

describe("US view-model examples", () => {
  it("shows the revised deduction and tax for the default household", () => {
    const v = buildView(pack, outputs, DEFAULT_FORM);
    if (v.kind !== "ok") throw new Error("expected ok");
    expect(v.rows.map((r) => r.display)).toEqual(["USD 15,750.00", "USD 3,871.50"]);
    expect(v.supersededNote).toBeNull();
    expect(v.trace.map((t) => t.versionId)).toContain("2025-revised");
  });

  it("replays the original rule before the 2025-07-04 enactment and labels it superseded", () => {
    const v = buildView(pack, outputs, form({ knowledgeDate: "2025-03-01" }));
    if (v.kind !== "ok") throw new Error("expected ok");
    expect(v.rows.map((r) => r.display)).toEqual(["USD 15,000.00", "USD 3,961.50"]);
    expect(v.supersededNote).toContain("Correct at the time, superseded");
    expect(v.supersededNote).toContain("2025-07-04");
    expect(v.replayLabel).toContain("Historical replay");
  });

  it("returns a plain-English reason and no number for out-of-scope or missing input", () => {
    const cases: [Partial<FormState>, string][] = [
      [{ filingStatus: "marriedFilingJointly" }, "FACT_OUT_OF_SCOPE"],
      [{ age65OrOlder: true }, "FACT_OUT_OF_SCOPE"],
      [{ taxYear: "2026" }, "PERIOD_OUT_OF_SCOPE"],
      [{ wagesDollars: "" }, "MISSING_FACT"],
      [{ wagesDollars: "50000.50" }, "WAGES_NOT_WHOLE_DOLLARS"],
      [{ knowledgeDate: "" }, "INVALID_KNOWLEDGE_DATE"],
      [{ knowledgeDate: "2020-01-01" }, "NO_RULE_FOR_PERIOD"],
      [{ wagesDollars: "99999999999" }, "FACT_OUT_OF_SCOPE"],
    ];
    for (const [over, code] of cases) {
      const v = buildView(pack, outputs, form(over));
      if (v.kind !== "unsupported") throw new Error(`expected unsupported for ${JSON.stringify(over)}`);
      expect(v.reasons.map((r) => r.code)).toContain(code);
      expect(v.reasons.every((r) => r.explanation.length > 10)).toBe(true);
      expect("rows" in v).toBe(false);
    }
  });

  it("has a visible input for every scope fact", () => {
    expect([...FACT_INPUTS].sort()).toEqual(Object.keys(pack.scope.facts).sort());
  });
});

// Feature: checkpoint-2-delivery, Property 1: View matches evaluator
// **Validates: Requirements 3.3, 3.4, 3.8, 3.9, 16.5**
describe("Property 1: view matches evaluator", () => {
  const wagesText = fc.oneof(
    fc.integer({ min: 0, max: 2_000_000_000 }).map(String),
    fc.integer({ min: 0, max: 5_000_000 }).map((n) => n.toLocaleString("en-US")),
    fc.constantFrom("", "abc", "1.5", "-3", "1e6", "$40,000"),
  );
  const date = fc
    .tuple(fc.integer({ min: 2024, max: 2026 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 28 }))
    .map(([y, m, d]) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  const formArb = fc.record({
    wagesDollars: wagesText,
    filingStatus: fc.constantFrom("single", "marriedFilingJointly"),
    age65OrOlder: fc.boolean(),
    blind: fc.boolean(),
    claimedAsDependent: fc.boolean(),
    taxYear: fc.constantFrom("2024", "2025", "2026"),
    knowledgeDate: fc.oneof(date, fc.constant("")),
  });

  it("shows the evaluator's values or reason codes, and no number when unsupported", () => {
    fc.assert(
      fc.property(formArb, (f) => {
        const v = buildView(pack, outputs, f);
        const digits = f.wagesDollars.replace(/[$,]/g, "");
        const facts: Record<string, unknown> = {
          filingStatus: f.filingStatus,
          age65OrOlder: f.age65OrOlder,
          blind: f.blind,
          claimedAsDependent: f.claimedAsDependent,
        };
        if (/^\d{1,10}$/.test(digits)) facts["wagesCents"] = Number(digits) * 100;
        const direct = evaluate(pack, { facts, period: `${f.taxYear}-12-31`, knowledgeDate: f.knowledgeDate, outputs: [...OUTPUT_KEYS] });
        const wagesUnreadable = f.wagesDollars !== "" && !/^\d{1,10}$/.test(digits);
        if (wagesUnreadable) {
          expect(v.kind).toBe("unsupported");
          return;
        }
        if (direct.kind === "ok") {
          expect(v.kind).toBe("ok");
          if (v.kind !== "ok") return;
          for (const row of v.rows) {
            const n = direct.values[row.key];
            expect(typeof n).toBe("number");
            expect(row.display).toBe(`USD ${(Math.floor((n as number) / 100)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${String((n as number) % 100).padStart(2, "0")}`);
          }
        } else {
          expect(v.kind).toBe("unsupported");
          if (v.kind !== "unsupported") return;
          expect(v.reasons.map((r) => r.code).sort()).toEqual(direct.reasons.map((r) => r.code).sort());
          expect(Object.keys(v).sort()).toEqual(["kind", "knowledgeDate", "period", "reasons", "replayLabel", "taxYear"]);
          expect(JSON.stringify(v.reasons)).not.toMatch(/"(amount|display|value|cents)"/);
        }
      }),
      { numRuns: 200 },
    );
  });
});
