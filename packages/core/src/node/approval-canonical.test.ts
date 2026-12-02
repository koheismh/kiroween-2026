// RC-3 (task 2.4): canonical tamper alignment for pack, gate report, and ground-truth lock.
// Content changes fail, formatting-only rewrites pass, unparseable files fail.
// Temp directory and a temporary in-memory key only. No real keys, no CLI.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REQUIRED_GATES } from "../gates.js";
import { appPath, verifyApp } from "./approval-files.js";
import { canonicalDigest, generateApproverKey, signPayload, type ApprovalPayload } from "./signing.js";

const PASS = "test-passphrase";
const key = generateApproverKey(PASS);

const pack = { schemaVersion: 1, rules: [{ id: "a", n: 100, name: "A" }], scope: { x: 1, y: 2 } };
const lock = { files: { "x.json": "a".repeat(64), "y.json": "b".repeat(64) } };

function dig(v: unknown): string {
  const d = canonicalDigest(v);
  if (!d.ok) throw new Error("digest");
  return d.digest;
}

const gateReport = {
  schemaVersion: 1,
  packDigest: dig(pack),
  gates: REQUIRED_GATES.map((id) => ({ id, status: "pass" })),
};

type FileKey = Parameters<typeof appPath>[1];

describe("RC-3: canonical tamper alignment in an approved temp app", () => {
  let app: string;

  const put = (k: FileKey, text: string): void => {
    const p = appPath(app, k);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, text);
  };
  const putJson = (k: FileKey, v: unknown): void => put(k, JSON.stringify(v));

  beforeEach(() => {
    app = mkdtempSync(join(tmpdir(), "changeling-rc3-"));
    const payload: ApprovalPayload = {
      packDigest: dig(pack),
      gateReportDigest: dig(gateReport),
      groundTruthLockDigest: dig(lock),
      approverKeyId: key.keyId,
      approvedAt: "2025-01-03",
    };
    const s = signPayload(payload, key.privateKeyPem, PASS);
    if (!s.ok) throw new Error("sign");
    putJson("pack", pack);
    putJson("gateReport", gateReport);
    putJson("lock", lock);
    put("publicKey", key.publicKeyPem);
    putJson("trustAnchor", { schemaVersion: 1, approverKeyId: key.keyId });
    putJson("record", { schemaVersion: 1, payload, signature: s.signature });
  });
  afterEach(() => rmSync(app, { recursive: true, force: true }));

  it("verifies the untouched app", () => {
    expect(verifyApp(app)).toMatchObject({ ok: true });
  });

  describe("formatting-only rewrites pass", () => {
    it("pretty-printed with CRLF line endings", () => {
      for (const [k, v] of [["pack", pack], ["gateReport", gateReport], ["lock", lock]] as [FileKey, unknown][]) {
        put(k, JSON.stringify(v, null, 4).replace(/\n/g, "\r\n") + "\r\n");
      }
      expect(verifyApp(app)).toMatchObject({ ok: true });
    });

    it("object keys reordered (pack, gate report, lock)", () => {
      putJson("pack", { scope: { y: 2, x: 1 }, rules: [{ name: "A", n: 100, id: "a" }], schemaVersion: 1 });
      putJson("gateReport", { gates: gateReport.gates.map((g) => ({ status: g.status, id: g.id })), packDigest: gateReport.packDigest, schemaVersion: 1 });
      putJson("lock", { files: { "y.json": "b".repeat(64), "x.json": "a".repeat(64) } });
      expect(verifyApp(app)).toMatchObject({ ok: true });
    });

    it("equivalent escape and number spelling", () => {
      // "A" as \u0041 and 100 as 1e2; identical parsed content.
      put("pack", '{"schemaVersion":1,"rules":[{"id":"a","n":1e2,"name":"\\u0041"}],"scope":{"x":1,"y":2}}');
      expect(verifyApp(app)).toMatchObject({ ok: true });
    });
  });

  describe("content changes fail with the matching code", () => {
    it("pack: a changed value", () => {
      putJson("pack", { ...pack, rules: [{ id: "a", n: 101, name: "A" }] });
      expect(verifyApp(app)).toMatchObject({ ok: false, failed: "pack-digest" });
    });

    it("pack: an added field", () => {
      putJson("pack", { ...pack, extra: true });
      expect(verifyApp(app)).toMatchObject({ ok: false, failed: "pack-digest" });
    });

    it("gate report: a changed gate status", () => {
      const g = gateReport.gates.map((x, i) => (i === 0 ? { ...x, status: "fail" } : x));
      putJson("gateReport", { ...gateReport, gates: g });
      expect(verifyApp(app)).toMatchObject({ ok: false, failed: "gate-digest" });
    });

    it("gate report: a removed gate", () => {
      putJson("gateReport", { ...gateReport, gates: gateReport.gates.slice(1) });
      expect(verifyApp(app)).toMatchObject({ ok: false, failed: "gate-digest" });
    });

    it("lock: a changed hash", () => {
      putJson("lock", { files: { ...lock.files, "x.json": "c".repeat(64) } });
      expect(verifyApp(app)).toMatchObject({ ok: false, failed: "gt-lock" });
    });

    it("lock: an added file entry", () => {
      putJson("lock", { files: { ...lock.files, "z.json": "d".repeat(64) } });
      expect(verifyApp(app)).toMatchObject({ ok: false, failed: "gt-lock" });
    });
  });

  describe("unparseable files fail", () => {
    for (const k of ["pack", "gateReport", "lock"] as const) {
      it(`${k}: truncated JSON`, () => {
        put(k, '{"schemaVersion":1,');
        expect(verifyApp(app)).toMatchObject({ ok: false, failed: "record" });
      });
    }
  });

  it("a non-integer number in the pack fails and is not treated as a formatting change", () => {
    put("pack", '{"schemaVersion":1,"rules":[{"id":"a","n":100.5,"name":"A"}],"scope":{"x":1,"y":2}}');
    expect(verifyApp(app)).toMatchObject({ ok: false, failed: "pack-digest" });
  });
});
