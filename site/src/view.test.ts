import { describe, expect, it } from "vitest";
import type { AppSiteData, OutputMeta } from "@changeling/core";
import { formatDelta, formatValue, groupByOutput, leadFigures, workedExample } from "./view.ts";

const usd: OutputMeta = { label: "Tax", unit: "USD", scale: 100, per: "per tax year" };
const jpy: OutputMeta = { label: "Allowance", unit: "JPY", scale: 1, per: "per month" };
const count: OutputMeta = { label: "Payments", unit: "count", scale: 1, per: "per year" };

describe("formatValue", () => {
  it("formats minor units with integer arithmetic", () => {
    expect(formatValue(396150, usd)).toBe("$3,961.50");
    expect(formatValue(5, usd)).toBe("$0.05");
    expect(formatValue(50000, jpy)).toBe("50,000 yen");
    expect(formatValue(6, count)).toBe("6");
    expect(formatDelta(-9000, usd)).toBe("-$90.00");
    expect(formatDelta(0, usd)).toBe("no change");
  });
});

const row = (output: string, before: number, after: number) => ({
  pairId: "P",
  output,
  before,
  after,
  delta: after - before,
  kind: "rule-change-between-periods" as const,
  beforeRef: { exampleId: "A", sourceId: "s", locator: "l" },
  afterRef: { exampleId: "B", sourceId: "s", locator: "l" },
});

function app(appId: string, rows: ReturnType<typeof row>[]): AppSiteData {
  return {
    appId,
    outputs: { m: jpy, c: count },
    impact: { appId, labels: ["historical replay", "synthetic cases (invented households; results checked against official sources)"], rows, counts: {} },
  } as unknown as AppSiteData;
}

describe("leadFigures and groupByOutput", () => {
  it("returns nothing for empty data and skips count outputs", () => {
    expect(leadFigures([app("a", [])])).toEqual([]);
    expect(leadFigures([app("a", [row("c", 3, 6)])])).toEqual([]);
  });
  it("picks one money figure per app and never mixes apps", () => {
    const figs = leadFigures([app("a", [row("c", 3, 6), row("m", 35000, 50000)]), app("b", [])]);
    expect(figs).toHaveLength(1);
    expect(figs[0]).toMatchObject({ appId: "a", before: "35,000 yen", after: "50,000 yen", delta: "+15,000 yen" });
  });
  it("groups rows by output key", () => {
    const g = groupByOutput(app("a", [row("m", 1, 2), row("c", 3, 6), row("m", 4, 5)]));
    expect(g.map((x) => [x.output, x.rows.length])).toEqual([["m", 2], ["c", 1]]);
  });
});

describe("workedExample", () => {
  const ev = (citationId: string, ruleVersion: string, snapshotId: string, translation: string | null) => ({
    citationId, ruleVersion, snapshotId, sha256: "x", url: "u", publisher: "p", quote: "q-" + citationId, translation, interpretation: "i", unresolved: [],
  });
  it("picks evidence from the after snapshot, prefers the output, and drops 'not applicable' translations", () => {
    const a = { ...app("x", [row("m", 1, 2)]), evidence: [ev("a", "m@1", "other", "t"), ev("b", "z@1", "s", "no money"), ev("c", "m@2", "s", "not applicable, source is English")] } as unknown as AppSiteData;
    const ex = workedExample(a, leadFigures([a])[0]);
    expect(ex?.citationId).toBe("c");
    expect(ex?.translation).toBeNull();
    expect(workedExample(a, undefined)).toBeUndefined();
  });
});
