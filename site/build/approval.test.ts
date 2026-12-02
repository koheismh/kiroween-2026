// Task 3.1: approval mapping and release refusal. Temp apps and temporary in-memory keys only.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REQUIRED_GATES } from "@changeling/core/dist/gates.js";
import { appPath } from "@changeling/core/dist/node/approval-files.js";
import { canonicalDigest, generateApproverKey, signPayload, type ApprovalPayload } from "@changeling/core/dist/node/signing.js";
import { checkApproval, formatRefusal, mapApprovalResult, releaseFailures } from "./approval.ts";

const PASS = "test-passphrase";
const key = generateApproverKey(PASS);
const pack = { schemaVersion: 1, appId: "t", rules: [{ id: "a", n: 1 }] };
const lock = { files: { "x.json": "a".repeat(64) } };

function dig(v: unknown): string {
  const d = canonicalDigest(v);
  if (!d.ok) throw new Error("digest");
  return d.digest;
}
const gateReport = { schemaVersion: 1, packDigest: dig(pack), gates: REQUIRED_GATES.map((id) => ({ id, status: "pass" })) };

describe("checkApproval", () => {
  let dir: string;
  type K = Parameters<typeof appPath>[1];
  const put = (k: K, text: string): void => {
    const p = appPath(dir, k);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, text);
  };
  const putJson = (k: K, v: unknown): void => put(k, JSON.stringify(v));

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "changeling-b1-"));
    putJson("pack", pack);
    putJson("gateReport", gateReport);
    putJson("lock", lock);
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  function approve(): void {
    const payload: ApprovalPayload = {
      packDigest: dig(pack),
      gateReportDigest: dig(gateReport),
      groundTruthLockDigest: dig(lock),
      approverKeyId: key.keyId,
      approvedAt: "2025-01-03",
    };
    const s = signPayload(payload, key.privateKeyPem, PASS);
    if (!s.ok) throw new Error("sign");
    put("publicKey", key.publicKeyPem);
    putJson("trustAnchor", { schemaVersion: 1, approverKeyId: key.keyId });
    putJson("record", { schemaVersion: 1, payload, signature: s.signature });
  }

  it("reports verified with key id and pack digest, and returns the verified pack", async () => {
    approve();
    const r = await checkApproval({ appId: "t", dir });
    expect(r.approval).toEqual({ status: "verified", keyId: key.keyId, packDigest: dig(pack) });
    expect(r.pack).toEqual(pack);
  });

  it("reports not-approved when no approval record exists", async () => {
    const r = await checkApproval({ appId: "t", dir });
    expect(r.approval.status).toBe("not-approved");
    expect(r.approval.code).toBe("no-record");
  });

  it("reports failed with pack-digest after a content change", async () => {
    approve();
    putJson("pack", { ...pack, rules: [{ id: "a", n: 2 }] });
    const r = await checkApproval({ appId: "t", dir });
    expect(r.approval).toMatchObject({ status: "failed", code: "pack-digest" });
  });

  it("reports failed with gt-lock after a lock change", async () => {
    approve();
    putJson("lock", { files: { "x.json": "b".repeat(64) } });
    expect((await checkApproval({ appId: "t", dir })).approval).toMatchObject({ status: "failed", code: "gt-lock" });
  });

  it("reports failed with key-id when the trust anchor pins another key", async () => {
    approve();
    putJson("trustAnchor", { schemaVersion: 1, approverKeyId: "0".repeat(64) });
    const r = await checkApproval({ appId: "t", dir });
    expect(r.approval.status).toBe("failed");
  });

  it("reports failed (record) for an unparseable gate report", async () => {
    approve();
    put("gateReport", "{not json");
    expect((await checkApproval({ appId: "t", dir })).approval).toMatchObject({ status: "failed", code: "record" });
  });

  it("throws when the pack itself is missing", async () => {
    rmSync(appPath(dir, "pack"));
    await expect(checkApproval({ appId: "t", dir })).rejects.toThrow(/pack/);
  });
});

describe("mapApprovalResult", () => {
  it("treats a failure as not-approved only when the record is missing", () => {
    const fail = { ok: false as const, failed: "record" as const, detail: "approval record is missing" };
    expect(mapApprovalResult(fail, true).status).toBe("not-approved");
    expect(mapApprovalResult(fail, false).status).toBe("failed");
  });
});

describe("release refusal", () => {
  const ok = { appId: "a", approval: { status: "verified" as const } };
  const na = { appId: "b", approval: { status: "not-approved" as const, code: "no-record" } };
  const bad = { appId: "c", approval: { status: "failed" as const, code: "pack-digest" } };

  it("passes only when every app is verified", () => {
    expect(releaseFailures([ok, ok])).toEqual([]);
    expect(releaseFailures([ok, na]).map((a) => a.appId)).toEqual(["b"]);
  });

  it("names every app with status and code", () => {
    const msg = formatRefusal([ok, na, bad]);
    expect(msg).toContain("b: not-approved (no-record)");
    expect(msg).toContain("c: failed (pack-digest)");
    expect(msg).toContain("a: verified");
  });
});
