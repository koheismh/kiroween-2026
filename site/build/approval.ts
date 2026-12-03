// Build-time approval check (task 3.1). Reads each app's approval inputs once, runs the
// library verifyApproval, and maps the result to ApprovalInfo. The pack object that was
// digest-checked is the object returned for embedding (Requirement 4.13).
// No private key is read, and nothing here signs or approves anything.
import type { ApprovalInfo, RulePack } from "@changeling/core";
import { appPath, readApprovalInputs, readJson, readPublicKey, readTrustAnchors } from "@changeling/core/dist/node/approval-files.js";
import { verifyApproval, type VerifyApprovalResult } from "@changeling/core/dist/node/approval.js";

export interface AppRoot {
  appId: string;
  dir: string; // absolute path of apps/<appId>
}

export interface CheckedApp {
  approval: ApprovalInfo;
  /** The parsed pack that verifyApproval digest-checked. */
  pack: RulePack;
}

/** Map a library result to ApprovalInfo. A missing approval record means "not approved", not "failed". */
export function mapApprovalResult(result: VerifyApprovalResult, recordMissing: boolean): ApprovalInfo {
  if (result.ok) {
    return { status: "verified", keyId: result.payload.approverKeyId, packDigest: result.payload.packDigest };
  }
  if (recordMissing) {
    return { status: "not-approved", code: "no-record", detail: "no approval record exists for this app" };
  }
  return { status: "failed", code: result.failed, detail: result.detail };
}

/** Read inputs once, verify, and return the verification outcome with the verified pack object. */
export async function checkApproval(app: AppRoot, trustedKeyId?: string): Promise<CheckedApp> {
  const { inputs, unparseable } = readApprovalInputs(app.dir);
  if (inputs.pack === undefined) {
    throw new Error(`${app.appId}: rules/pack.json is missing or unparseable; cannot build site data`);
  }
  const pack = inputs.pack as RulePack;
  const rec = readJson(appPath(app.dir, "record"));
  const recordMissing = !rec.ok && rec.reason === "missing";

  let result: VerifyApprovalResult;
  if (unparseable.length > 0) {
    result = { ok: false, failed: "record", detail: `unparseable JSON: ${unparseable.join(", ")}` };
  } else if (!rec.ok) {
    result = { ok: false, failed: "record", detail: `approval record is ${rec.reason}` };
  } else {
    result = verifyApproval(inputs, rec.value, readPublicKey(app.dir), readTrustAnchors(app.dir, trustedKeyId));
  }
  return { approval: mapApprovalResult(result, recordMissing), pack };
}

/** Apps that block a release build. Empty when every app is verified. */
export function releaseFailures(apps: { appId: string; approval: ApprovalInfo }[]): { appId: string; approval: ApprovalInfo }[] {
  return apps.filter((a) => a.approval.status !== "verified");
}

/** Refusal text: names every failing app with its status and failure code. */
export function formatRefusal(apps: { appId: string; approval: ApprovalInfo }[]): string {
  const lines = ["Release build refused. Every app must be verified:"];
  for (const a of apps) {
    const code = a.approval.code ? ` (${a.approval.code})` : "";
    lines.push(`  ${a.appId}: ${a.approval.status}${code}`);
  }
  return lines.join("\n");
}
