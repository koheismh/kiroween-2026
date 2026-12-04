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
    return { tone: "ok", text: "Approved by the developer" };
  }
  if (approval.status === "not-approved") {
    return { tone: "warn", text: "Not approved by the developer" };
  }
  return { tone: "danger", text: `Approval check failed: ${approval.code ?? "unknown"}` };
}
// Technical details for the expandable section next to the approval badge. The key ID is shown separately.
export function approvalDetail(approval: ApprovalInfo): string {
  if (approval.status === "verified") {
    return "The developer's signature over the rule pack, the gate report and the ground-truth lock was verified when this site was built. Your browser does not re-verify it.";
  }
  if (approval.status === "not-approved") return "No developer signature was found for this rule pack. Only development builds can show an unapproved pack.";
  return `The build-time signature check failed (${approval.code ?? "unknown"}).`;
}