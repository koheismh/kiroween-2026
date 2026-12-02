import { describe, expect, it } from "vitest";
import { approvalLabel, buildModeLabel } from "./labels.ts";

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
    expect(ok.text).toContain("abcdef012345");
  });
});
