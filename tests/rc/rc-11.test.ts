// RC-11 (red-team S1, S2): build integrity.
// S1: CHANGELING_TRUSTED_KEY_ID pins the approver key from outside the repository, as in the CLI `verify`.
// S2: Vite embeds the verified in-memory data, so rewriting site/generated/*.json cannot change the dist/ pack.
// Keys are temporary and created by library functions in the sandbox; no approval CLI is run.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { canonicalDigest } from "@changeling/core/dist/node/signing.js";
import { Sandbox, APP_IDS, approveBoth, listFiles } from "./build-sandbox.ts";

const SLOW = 300_000;
let sb: Sandbox;
let keyId: string;
beforeEach(() => {
  sb = Sandbox.create();
  keyId = approveBoth(sb);
});
afterEach(() => sb.destroy());

describe("RC-11 S1: out-of-band trusted key id", () => {
  it("a different key id refuses the release and leaves no dist/", () => {
    const r = sb.build("release", { env: { CHANGELING_TRUSTED_KEY_ID: "a".repeat(64) } });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("untrusted-key");
    expect(sb.exists("dist")).toBe(false);
    expect(sb.exists(".build-tmp-release")).toBe(false);
  }, SLOW);

  it("development build marks the app failed (untrusted-key) when the id differs", () => {
    const r = sb.build("development", { env: { CHANGELING_TRUSTED_KEY_ID: "a".repeat(64) } });
    expect(r.status, r.stderr).toBe(0);
    const data = sb.readJson("site", "generated", "us-tax-estimator.json");
    expect(data.approval.status).toBe("failed");
    expect(data.approval.code).toBe("untrusted-key");
  }, SLOW);

  it("the matching key id lets the release succeed", () => {
    const r = sb.build("release", { env: { CHANGELING_TRUSTED_KEY_ID: keyId } });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(sb.exists("dist", "index.html")).toBe(true);
  }, SLOW);
});
describe("RC-11 S2: generated data rewritten before or during the Vite step", () => {
  it("the dist/ embeds the verified pack, not the rewritten generated JSON", () => {
    // Preload: after site/build.ts writes all.json (the last generated file), rewrite every packDigest.
    const preload = join(sb.root, "tamper.mjs");
    writeFileSync(
      preload,
      `import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const orig = fs.writeFileSync;
fs.writeFileSync = function (p, data, ...rest) {
  const r = orig.call(this, p, data, ...rest);
  if (String(p).endsWith("all.json")) {
    const dir = String(p).replace(/all\\.json$/, "");
    for (const f of fs.readdirSync(dir)) {
      const fp = dir + f;
      orig.call(fs, fp, fs.readFileSync(fp, "utf8").replace(/"packDigest":"[0-9a-f]{64}"/g, '"packDigest":"TAMPERED-PACK-DIGEST"'));
    }
  }
  return r;
};
syncBuiltinESMExports();
`,
    );
    const r = sb.build("release", { nodeArgs: ["--import", pathToFileURL(preload).href] });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    // The tamper really happened on disk.
    expect(readFileSync(sb.path("site", "generated", "us-tax-estimator.json"), "utf8")).toContain("TAMPERED-PACK-DIGEST");
    const digest = (id: (typeof APP_IDS)[number]): string => {
      const d = canonicalDigest(sb.readJson("apps", id, "rules", "pack.json"));
      if (!d.ok) throw new Error("digest");
      return d.digest;
    };
    for (const id of APP_IDS) {
      const js = listFiles(sb.path("dist", id)).filter((f) => f.endsWith(".js"));
      const text = js.map((f) => readFileSync(sb.path("dist", id, f), "utf8")).join("\n");
      expect(text).not.toContain("TAMPERED-PACK-DIGEST");
      expect(text).toContain(digest(id));
    }
    const landing = listFiles(sb.path("dist", "assets")).map((f) => readFileSync(sb.path("dist", "assets", f), "utf8")).join("\n");
    expect(landing).not.toContain("TAMPERED-PACK-DIGEST");
  }, SLOW);
});
