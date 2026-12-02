// RC-6 (Property 10): every scope fact is a visible input. FACT_INPUTS equals the fact paths of pack.scope.facts.
// Scalar fact `x` gives path `x`; an array fact `list` with item facts gives `list[].field`.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FACT_INPUTS as JP_INPUTS } from "../../apps/jp-child-allowance/web/src/facts.ts";
import { FACT_INPUTS as US_INPUTS } from "../../apps/us-tax-estimator/web/src/facts.ts";
import { REPO } from "./build-sandbox.ts";

function scopePaths(facts: Record<string, any>): string[] {
  const out: string[] = [];
  for (const [name, spec] of Object.entries(facts)) {
    if (spec && spec.type === "array") {
      for (const field of Object.keys(spec.item ?? {})) out.push(`${name}[].${field}`);
    } else {
      out.push(name);
    }
  }
  return out;
}

const apps = [
  { id: "jp-child-allowance", inputs: JP_INPUTS },
  { id: "us-tax-estimator", inputs: US_INPUTS },
] as const;

describe("RC-6: FACT_INPUTS equals pack.scope.facts", () => {
  it.each(apps)("$id", ({ id, inputs }) => {
    const pack = JSON.parse(readFileSync(join(REPO, "apps", id, "rules", "pack.json"), "utf8"));
    const expected = scopePaths(pack.scope.facts);
    expect(expected.length).toBeGreaterThan(0);
    expect([...inputs].sort()).toEqual([...expected].sort());
    expect(new Set(inputs).size).toBe(inputs.length); // no duplicates
  });
});
