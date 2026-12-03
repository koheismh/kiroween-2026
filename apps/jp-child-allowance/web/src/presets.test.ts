import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateRulePack } from "@changeling/core";
import type { OutputMeta } from "@changeling/core";
import { describe, expect, it } from "vitest";
import { buildImpactData } from "../../../../site/build/impact.ts";
import { initialForm, parsePreset, presetForm, PRESET_PAIR_ID } from "./presets.ts";
import { DEFAULT_FORM, evaluateForm } from "./view-model.ts";

const appDir = fileURLToPath(new URL("../../", import.meta.url));
const v = validateRulePack(JSON.parse(readFileSync(`${appDir}rules/pack.json`, "utf8")));
if (!v.ok) throw new Error(v.errors.join("; "));
const pack = v.pack;
const outputs = JSON.parse(readFileSync(`${appDir}outputs.json`, "utf8")) as Record<string, OutputMeta>;

describe("parsePreset", () => {
  it("accepts only before and after", () => {
    expect(parsePreset("?preset=before")).toBe("before");
    expect(parsePreset("?x=1&preset=after")).toBe("after");
    for (const s of ["", "?preset=", "?preset=BEFORE", "?preset=toString", "?preset=__proto__", "?preset=before%00"]) {
      expect(parsePreset(s)).toBeUndefined();
    }
  });
  it("falls back to the default form for unknown values", () => {
    expect(initialForm("?preset=nope", DEFAULT_FORM)).toBe(DEFAULT_FORM);
    expect(initialForm("?preset=after", DEFAULT_FORM)).not.toBe(DEFAULT_FORM);
  });
});

describe("JP presets match the impact report", () => {
  const report = buildImpactData(appDir);
  for (const name of ["before", "after"] as const) {
    it(`${name} preset evaluates to the ${name} values of ${PRESET_PAIR_ID}`, () => {
      const form = presetForm(name);
      expect(form).toBeDefined();
      const { view } = evaluateForm(pack, outputs, form!);
      if (view.kind !== "ok") throw new Error(`preset ${name} is unsupported: ${JSON.stringify(view)}`);
      const rows = report.rows.filter((r) => r.pairId === PRESET_PAIR_ID);
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        const shown = view.outputs.find((o) => o.id === row.output);
        expect(shown?.raw).toBe(name === "before" ? row.before : row.after);
      }
    });
  }
});
