import { describe, expect, it } from "vitest";
import { approvalDetail, approvalLabel, buildModeLabel } from "./labels.ts";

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

  it("describes verification as build-time only", () => {
    const detail = approvalDetail({ status: "verified", keyId: "abcdef0123456789" });
    expect(detail).toContain("verified when this site was built");
    expect(detail).toContain("does not re-verify");
    expect(approvalDetail({ status: "failed", code: "gt-lock" })).toContain("gt-lock");
    expect(approvalDetail({ status: "not-approved" })).toContain("No developer signature");
  });
});
