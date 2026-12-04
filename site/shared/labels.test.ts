import { describe, expect, it } from "vitest";
import { approvalDetail, approvalLabel, buildModeLabel, SOURCE_CREDIT, SOURCE_LINKS } from "./labels.ts";

describe("shared labels", () => {
  it("labels build modes", () => {
    expect(buildModeLabel("development")).toBe("Development build");
    expect(buildModeLabel("release")).toBe("Release build");
  });

  it("labels each approval status", () => {
    expect(approvalLabel({ status: "not-approved" }).text).toBe("Not approved by the developer");
    expect(approvalLabel({ status: "failed", code: "pack-digest" }).text).toBe("Approval check failed: pack-digest");
    const ok = approvalLabel({ status: "verified", keyId: "abcdef0123456789" });
    expect(ok.tone).toBe("ok");
    expect(ok.text).toBe("Approved by the developer");
    expect(ok.text).not.toContain("abcdef");
  });

  it("credits both publishers without naming a license or claiming permission", () => {
    const all = [SOURCE_CREDIT.jp.lead, SOURCE_CREDIT.jp.detail, SOURCE_CREDIT.us.lead, SOURCE_CREDIT.us.detail, SOURCE_CREDIT.review].join(" ");
    // Requirement 9.1: the exact CFA credit and the policy link.
    expect(SOURCE_CREDIT.jp.lead).toContain("Source: Children and Families Agency");
    expect(SOURCE_LINKS.cfaPolicy).toBe("https://www.cfa.go.jp/copyright-policy");
    expect(SOURCE_LINKS.irsUse).toBe("https://www.irs.gov/about-irs/use-of-content-from-irsgov");
    // Requirement 9.2: no license version until the developer has checked the policy page.
    expect(all).not.toMatch(/PDL|Public Data License|CC BY|Creative Commons|Standard Terms/i);
    // Honest limits: the edit is attributed to the project, translations are non-official, no endorsement, rights review open.
    expect(SOURCE_CREDIT.jp.detail).toContain("non-official");
    expect(SOURCE_CREDIT.jp.detail).toContain("not the agency's");
    expect(SOURCE_CREDIT.jp.detail).toContain("has not endorsed");
    expect(SOURCE_CREDIT.us.detail).toContain("not approved, endorsed or sponsored");
    expect(SOURCE_CREDIT.review).toContain("not finished");
    // No blanket-permission wording.
    expect(all).not.toMatch(/fully licensed|free to use|public domain|permission (is|has been) granted|cleared/i);
  });

  it("describes verification as build-time only", () => {
    const detail = approvalDetail({ status: "verified", keyId: "abcdef0123456789" });
    expect(detail).toContain("verified when this site was built");
    expect(detail).toContain("does not re-verify");
    expect(approvalDetail({ status: "failed", code: "gt-lock" })).toContain("gt-lock");
    expect(approvalDetail({ status: "not-approved" })).toContain("No developer signature");
  });
});
