import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { OutputMeta } from "../../../../packages/core/src/index.js";
import { loadPack } from "../../../../packages/core/src/node/pack-files.js";
import { buildImpactData } from "../../../../site/build/impact.ts";
import { initialForm, parsePreset, presetForm, PRESET_PAIR_ID } from "./presets.ts";
import { buildView, DEFAULT_FORM } from "./view-model.ts";

const appDir = fileURLToPath(new URL("../../", import.meta.url));
const pack = loadPack(appDir);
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

describe("US presets match the impact report", () => {
  const report = buildImpactData(appDir);
  for (const name of ["before", "after"] as const) {
    it(`${name} preset evaluates to the ${name} values of ${PRESET_PAIR_ID}`, () => {
      const form = presetForm(name);
      expect(form).toBeDefined();
      const view = buildView(pack, outputs, form!);
      if (view.kind !== "ok") throw new Error(`preset ${name} is unsupported`);
      const rows = report.rows.filter((r) => r.pairId === PRESET_PAIR_ID);
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        const shown = view.rows.find((r) => r.key === row.output);
        expect(shown).toBeDefined();
        // Same integer the report holds, shown with the app's own formatter (cents -> "15,750.00").
        const cents = Number(shown!.amount.replace(/[,.]/g, ""));
        expect(cents).toBe(name === "before" ? row.before : row.after);
      }
    });
  }
});
