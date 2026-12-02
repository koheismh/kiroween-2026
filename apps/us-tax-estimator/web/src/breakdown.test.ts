import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, OutputMeta } from "../../../../packages/core/src/index.js";
import { loadPack } from "../../../../packages/core/src/node/pack-files.js";
import { buildBreakdown, formatBps } from "./breakdown.ts";
import { ENGLISH_SOURCE, LABEL_INTERPRETATION, NOT_PROVIDED, selectEvidence } from "./evidence-view.ts";
import { buildView, DEFAULT_FORM } from "./view-model.ts";

const appDir = fileURLToPath(new URL("../../", import.meta.url));
const pack = loadPack(appDir);
const outputs = JSON.parse(readFileSync(`${appDir}outputs.json`, "utf8")) as Record<string, OutputMeta>;

describe("breakdown", () => {
  it("total equals the incomeTax result and band amounts sum to taxable income", () => {
    for (const w of ["15,750", "50,000", "120,000", "700,000"]) {
      const form = { ...DEFAULT_FORM, wagesDollars: w };
      const v = buildView(pack, outputs, form);
      const b = buildBreakdown(pack, form);
      if (v.kind !== "ok" || b.kind !== "ok") throw new Error("expected ok");
      expect(`USD ${b.total}`).toBe(v.rows[1]!.display);
      const sum = b.bands.reduce((s, x) => s + Number(x.inBand.replace(/[,.]/g, "")), 0);
      expect(sum).toBe(Number(b.taxableIncome.replace(/[,.]/g, "")));
    }
  });

  it("shows no breakdown for unsupported input and formats rates with integers", () => {
    expect(buildBreakdown(pack, { ...DEFAULT_FORM, filingStatus: "headOfHousehold" })).toEqual({ kind: "none" });
    expect(formatBps(1000)).toBe("10%");
    expect(formatBps(3550)).toBe("35.5%");
  });
});

describe("evidence view", () => {
  const entry = (ruleVersion: string, over: Partial<EvidenceEntry> = {}): EvidenceEntry => ({
    citationId: `${ruleVersion}#0`, ruleVersion, snapshotId: "s", sha256: "h", url: "https://example.test", publisher: "p",
    quote: "q", translation: null, interpretation: null, unresolved: [], ...over,
  });
  it("selects entries of traced versions and shows missing text as not provided", () => {
    const items = selectEvidence([entry("a@1"), entry("a@2"), entry("b@1", { translation: ENGLISH_SOURCE })], [{ ruleId: "a", versionId: "2" }, { ruleId: "b", versionId: "1" }]);
    expect(items.map((i) => i.ruleVersion)).toEqual(["a@2", "b@1"]);
    expect(items[0]!.translation).toBe(NOT_PROVIDED);
    expect(items[0]!.interpretationLabel).toBe(LABEL_INTERPRETATION);
    expect(items[1]!.translation).toBe(ENGLISH_SOURCE);
  });
});
