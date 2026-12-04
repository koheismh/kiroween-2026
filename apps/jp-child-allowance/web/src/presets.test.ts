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
  it("opens on the before example when no preset is specified", () => {
    const before = presetForm("before");
    expect(before).toBeDefined();
    for (const s of ["", "?", "?x=1", "?preset=", "?preset=nope", "?preset=BEFORE", "?preset=__proto__"]) {
      expect(initialForm(s, DEFAULT_FORM), s).toEqual(before);
    }
    expect(initialForm("", DEFAULT_FORM)).not.toEqual(DEFAULT_FORM);
  });
  it("keeps explicit presets", () => {
    expect(initialForm("?preset=before", DEFAULT_FORM)).toEqual(presetForm("before"));
    expect(initialForm("?x=1&preset=after", DEFAULT_FORM)).toEqual(presetForm("after"));
    expect(presetForm("after")).not.toEqual(presetForm("before"));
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
