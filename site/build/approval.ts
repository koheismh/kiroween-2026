// STUB (task 1.4). Lane B1 (task 3.1) replaces this with verifyApproval over the app's
// approval inputs, read once. Until then every app reports "not-approved", so a release
// build refuses and a development build marks every page.
import type { ApprovalInfo } from "@changeling/core";

export interface AppRoot {
  appId: string;
  dir: string; // absolute path of apps/<appId>
}

export async function checkApproval(_app: AppRoot): Promise<ApprovalInfo> {
  return { status: "not-approved", detail: "approval verification is not implemented yet (stub)" };
}
