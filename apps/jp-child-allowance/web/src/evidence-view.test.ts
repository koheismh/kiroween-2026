import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateRulePack } from "@changeling/core";
import type { EvidenceEntry } from "@changeling/core";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { boundaryDisclosure, entriesForTrace, NOT_PROVIDED, safeHref, textOrNotProvided } from "./evidence-view.ts";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const v = validateRulePack(JSON.parse(readFileSync(here("../../rules/pack.json"), "utf8")));
if (!v.ok) throw new Error(v.errors.join("; "));
const pack = v.pack;
const text = JSON.parse(readFileSync(here("../evidence-text.json"), "utf8")) as Record<string, { translation?: string; interpretation?: string; unresolved?: string[] }>;

const citationIds = pack.rules.flatMap((r) => r.citations.map((_, i) => `${r.ruleId}@${r.versionId}#${i}`));

describe("evidence-text.json", () => {
  it("has one entry per pack citation and nothing else", () => {
    expect(Object.keys(text).sort()).toEqual([...citationIds].sort());
  });
  it("has a translation, an interpretation and unresolved questions for every citation", () => {
    for (const id of citationIds) {
      expect(text[id]?.translation?.trim(), id).toBeTruthy();
      expect(text[id]?.interpretation?.trim(), id).toBeTruthy();
      expect(text[id]?.unresolved?.length, id).toBeGreaterThan(0);
    }
  });
});

const entry = (ruleVersion: string, n: number): EvidenceEntry => ({
  citationId: `${ruleVersion}#${n}`, ruleVersion, snapshotId: "s", sha256: "0".repeat(64), url: "https://x.example/", publisher: "p",
  quote: "q", translation: null, interpretation: null, unresolved: [],
});

describe("entriesForTrace", () => {
  it("Property 3: groups are exactly the rule versions in the trace", () => {
    const keys = ["a@1", "a@2", "b@1", "c@1"];
    const evidence = keys.flatMap((k) => [entry(k, 0), entry(k, 1)]);
    fc.assert(
      fc.property(fc.subarray(keys), (subset) => {
        const trace = subset.map((k) => ({ ruleId: k.split("@")[0]!, versionId: k.split("@")[1]! }));
        const groups = entriesForTrace([...trace, ...trace], evidence);
        expect(groups.map((g) => g.ruleVersion)).toEqual(subset);
        for (const g of groups) expect(g.entries).toHaveLength(2);
      }),
      { numRuns: 100 },
    );
  });
});

describe("textOrNotProvided", () => {
  it("shows 'not provided' for null, empty, and blank text", () => {
    for (const s of [null, undefined, "", "   "]) expect(textOrNotProvided(s)).toEqual({ text: NOT_PROVIDED, provided: false });
    expect(textOrNotProvided("x")).toEqual({ text: "x", provided: true });
  });
});

describe("safeHref", () => {
  it("allows only http(s)", () => {
    expect(safeHref("https://a.example/")).toBe("https://a.example/");
    expect(safeHref("javascript:alert(1)")).toBeNull();
  });
});

describe("boundaryDisclosure", () => {
  it("follows the pack's declared unverified months", () => {
    expect(boundaryDisclosure(pack)).toEqual({ marchAges: [12, 15, 18, 22], age3Unverified: true });
  });
});
