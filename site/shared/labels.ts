// Pure label logic shared by every page. Requirement 4.4, 4.5, 4.14.
import type { ApprovalInfo, BuildMode } from "@changeling/core";

export const DISCLAIMER = "Demonstration estimate, not legal or tax advice";

export function buildModeLabel(mode: BuildMode): string {
  return mode === "development" ? "Development build" : "Release build";
}

export interface ApprovalLabel {
  tone: "ok" | "warn" | "danger";
  text: string;
}

export function approvalLabel(approval: ApprovalInfo): ApprovalLabel {
  if (approval.status === "verified") {
    const key = approval.keyId ? ` (key ${approval.keyId.slice(0, 12)})` : "";
    return { tone: "ok", text: `Approval verified at build time${key}` };
  }
  if (approval.status === "not-approved") {
    return { tone: "warn", text: "Not approved by the developer" };
  }
  return { tone: "danger", text: `Approval check failed: ${approval.code ?? "unknown"}` };
}
