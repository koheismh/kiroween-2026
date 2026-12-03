// RC-3 (Property 2): canonical tamper alignment for the pack, the gate report and the ground-truth lock.
// Black-box: only `verifyApp` and the file-layout helper are used. Each case runs against
//   (1) a small synthetic app and (2) temp copies of the content of both real apps' pack and lock.
// A content change fails and names the artifact; a formatting-only rewrite passes; unparseable files fail.
// Temp directories and a temporary in-memory key only. Real approvals, ground truth and keys are never written.
// This does not claim that every byte change is detected: digests are canonical (parsed content).
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REQUIRED_GATES } from "../../packages/core/src/gates.ts";
import { appPath, verifyApp } from "../../packages/core/src/node/approval-files.ts";
import { canonicalDigest, generateApproverKey, signPayload, type ApprovalPayload } from "../../packages/core/src/node/signing.ts";
import { REPO } from "./build-sandbox.ts";

const PASS = "rc3-temp-passphrase";
const key = generateApproverKey(PASS);

type FileKey = Parameters<typeof appPath>[1];
type Json = any;

function dig(v: unknown): string {
  const d = canonicalDigest(v);
  if (!d.ok) throw new Error("digest failed");
  return d.digest;
}

const readReal = (id: string, k: FileKey): Json => JSON.parse(readFileSync(appPath(join(REPO, "apps", id), k), "utf8"));

const fixtures: { name: string; pack: Json; lock: Json }[] = [
  {
    name: "synthetic app",
    pack: { schemaVersion: 1, rules: [{ id: "a", n: 100, name: "A \u00a7" }], scope: { x: 1, y: 2 } },
    lock: { schemaVersion: 1, files: { "x.json": "a".repeat(64), "y.json": "b".repeat(64) } },
  },
  { name: "content of jp-child-allowance", pack: readReal("jp-child-allowance", "pack"), lock: readReal("jp-child-allowance", "lock") },
  { name: "content of us-tax-estimator", pack: readReal("us-tax-estimator", "pack"), lock: readReal("us-tax-estimator", "lock") },
];

describe.each(fixtures)("RC-3: $name", ({ pack, lock }) => {
  const gateReport = {
    schemaVersion: 1,
    packDigest: dig(pack),
    gates: REQUIRED_GATES.map((id) => ({ id, status: "pass" })),
  };
  let app: string;

  const put = (k: FileKey, text: string): void => {
    const p = appPath(app, k);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, text);
  };
  const putJson = (k: FileKey, v: unknown): void => put(k, JSON.stringify(v));
  const fail = (code: string) => expect(verifyApp(app)).toMatchObject({ ok: false, failed: code });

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
    if (!s.ok) throw new Error("sign failed");
    putJson("pack", pack);
    putJson("gateReport", gateReport);
    putJson("lock", lock);
    put("publicKey", key.publicKeyPem);
    putJson("trustAnchor", { schemaVersion: 1, approverKeyId: key.keyId });
    putJson("record", { schemaVersion: 1, payload, signature: s.signature });
  });
  afterEach(() => rmSync(app, { recursive: true, force: true }));

  it("verifies the untouched approved app", () => {
    expect(verifyApp(app)).toMatchObject({ ok: true });
  });

  describe("formatting-only rewrites pass", () => {
    it("pretty-printed with CRLF line endings and a trailing newline", () => {
      for (const [k, v] of [["pack", pack], ["gateReport", gateReport], ["lock", lock]] as [FileKey, unknown][]) {
        put(k, JSON.stringify(v, null, 4).replace(/\n/g, "\r\n") + "\r\n");
      }
      expect(verifyApp(app)).toMatchObject({ ok: true });
    });

    it("tab-indented with a UTF-8 non-ASCII text written as escapes", () => {
      for (const [k, v] of [["pack", pack], ["gateReport", gateReport], ["lock", lock]] as [FileKey, unknown][]) {
        const text = JSON.stringify(v, null, "\t").replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
        put(k, text);
      }
      expect(verifyApp(app)).toMatchObject({ ok: true });
    });

    it("object keys reordered in every file", () => {
      const rev = (v: any): any =>
        Array.isArray(v)
          ? v.map(rev)
          : v && typeof v === "object"
            ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, rev(x)]))
            : v;
      putJson("pack", rev(pack));
      putJson("gateReport", rev(gateReport));
      putJson("lock", rev(lock));
      expect(verifyApp(app)).toMatchObject({ ok: true });
    });

    it("an integer spelled as an exponent in the pack (100 as 1e2)", () => {
      // Replace the first standalone integer 100 only if present; otherwise append an equivalent form via the lock schemaVersion.
      const text = JSON.stringify(pack);
      const m = /([:\[,])100([,}\]])/.exec(text);
      if (m) {
        put("pack", text.replace(m[0], `${m[1]}1e2${m[2]}`));
      } else {
        put("pack", text.replace(/"schemaVersion":1/, '"schemaVersion":1e0'));
      }
      expect(verifyApp(app)).toMatchObject({ ok: true });
    });
  });

  describe("content changes fail and name the artifact", () => {
    it("pack: an added field", () => {
      putJson("pack", { ...pack, tampered: true });
      fail("pack-digest");
    });

    it("pack: a changed value", () => {
      putJson("pack", { ...pack, appId: `${pack.appId ?? "x"}-changed` });
      if (pack.appId === undefined) putJson("pack", { ...pack, schemaVersion: 2 });
      fail("pack-digest");
    });

    it("pack: a removed field", () => {
      const { schemaVersion: _drop, ...rest } = pack;
      putJson("pack", rest);
      fail("pack-digest");
    });

    it("gate report: a changed gate status", () => {
      const gates = gateReport.gates.map((g, i) => (i === 0 ? { ...g, status: "fail" } : g));
      putJson("gateReport", { ...gateReport, gates });
      fail("gate-digest");
    });

    it("gate report: a removed gate", () => {
      putJson("gateReport", { ...gateReport, gates: gateReport.gates.slice(1) });
      fail("gate-digest");
    });

    it("lock: a changed hash", () => {
      const files = { ...lock.files };
      const first = Object.keys(files)[0]!;
      files[first] = files[first] === "c".repeat(64) ? "d".repeat(64) : "c".repeat(64);
      putJson("lock", { ...lock, files });
      fail("gt-lock");
    });

    it("lock: an added file entry", () => {
      putJson("lock", { ...lock, files: { ...lock.files, "zz-extra.json": "e".repeat(64) } });
      fail("gt-lock");
    });

    it("lock: a removed file entry", () => {
      const files = { ...lock.files };
      delete files[Object.keys(files)[0]!];
      putJson("lock", { ...lock, files });
      fail("gt-lock");
    });
  });

  describe("unparseable files fail", () => {
    for (const k of ["pack", "gateReport", "lock"] as const) {
      it(`${k}: truncated JSON`, () => {
        put(k, JSON.stringify(k === "pack" ? pack : k === "lock" ? lock : gateReport).slice(0, 20));
        const r = verifyApp(app);
        expect(r.ok).toBe(false);
      });
      it(`${k}: empty file`, () => {
        put(k, "");
        expect(verifyApp(app).ok).toBe(false);
      });
    }
  });

  it("a non-integer number in the pack fails and is not treated as a formatting change", () => {
    put("pack", JSON.stringify(pack).replace(/"schemaVersion":1/, '"schemaVersion":1.5'));
    expect(verifyApp(app).ok).toBe(false);
  });
});
