// Pure label logic shared by every page. Requirement 4.4, 4.5, 4.14.
import type { ApprovalInfo, BuildMode } from "@changeling/core";

export const DISCLAIMER = "Demonstration estimate, not legal or tax advice";

/** Links used in the source credits. The CFA policy and the IRS statement are the publishers' own pages. */
export const SOURCE_LINKS = {
  cfaPolicy: "https://www.cfa.go.jp/copyright-policy",
  irsUse: "https://www.irs.gov/about-irs/use-of-content-from-irsgov",
  notice: "https://github.com/koheismh/kiroween-2026/blob/main/apps/NOTICE.md",
} as const;

/**
 * Source credit lines (draft for the developer's review, see docs/spikes/source-licensing-review.md).
 * They credit the publisher and say what this project changed. They name no license version (Requirement 9.2)
 * and do not claim that the use is permitted: the developer's rights review is still open.
 */
export const SOURCE_CREDIT = {
  jp: {
    lead: "Source: Children and Families Agency (こども家庭庁), Government of Japan.",
    detail:
      "Official pages saved on 2026-11-23 (UTC): the current page and two earlier versions kept by the Internet Archive (dated 2023-12-04 and 2024-07-31). Used under the terms on the agency's copyright policy. This project edited and translated the content and calculated from it. That work is the developer's, not the agency's, and the English is non-official. The agency has not endorsed this project, and its logo is not used.",
  },
  us: {
    lead: "Source: Internal Revenue Service, Internal Revenue Bulletins 2024-45 and 2025-45 (irs.gov), saved on 2026-11-23 (UTC).",
    detail:
      "The IRS states that content created or maintained by federal employees in the course of their duties is not subject to copyright, and asks for credit. This project is not approved, endorsed or sponsored by the IRS or the Department of the Treasury, and uses no IRS or Treasury logo, seal or insignia.",
  },
  review: "The developer's rights review of these sources is not finished.",
} as const;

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