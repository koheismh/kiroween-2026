import { describe, expect, it } from "vitest";
import { APPROVAL_MEANING, GLOSSARY, presetHref, REFORM_CARDS } from "./copy.ts";

describe("landing copy", () => {
  it("states what approval is and is not", () => {
    expect(APPROVAL_MEANING).toMatch(/digital signature/);
    expect(APPROVAL_MEANING).toMatch(/not legal certification/);
    expect(APPROVAL_MEANING).toMatch(/government agency/);
    expect(APPROVAL_MEANING).toMatch(/only detects later modification/);
  });
  it("builds preset links for the two known presets only", () => {
    expect(presetHref("jp-child-allowance", "before")).toBe("./jp-child-allowance/?preset=before");
    expect(presetHref("us-tax-estimator", "after")).toBe("./us-tax-estimator/?preset=after");
  });
  it("has one reform card per app, each labeled as a historical replay on a synthetic household", () => {
    expect(REFORM_CARDS.map((c) => c.appId).sort()).toEqual(["jp-child-allowance", "us-tax-estimator"]);
    for (const c of REFORM_CARDS) expect(c.note).toMatch(/Historical replay on a synthetic household/);
  });
  it("glosses the jargon used on the landing page", () => {
    const terms = GLOSSARY.map((g) => g.term.toLowerCase());
    for (const t of ["rule pack", "gates", "ground truth", "kiro crew", "jidō teate"]) expect(terms).toContain(t);
  });
});
