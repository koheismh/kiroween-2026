// RC-4 (Property 9): the shipped pack is the verified pack; proposals/ is never read by the build.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { canonicalDigest } from "@changeling/core/dist/node/signing.js";
import { APP_IDS, REPO, Sandbox } from "./build-sandbox.ts";

const SLOW = 300_000;
const realPack = (id: string): unknown => JSON.parse(readFileSync(join(REPO, "apps", id, "rules", "pack.json"), "utf8"));
const digestOf = (v: unknown): string => {
  const d = canonicalDigest(v);
  if (!d.ok) throw new Error("digest");
  return d.digest;
};

describe("RC-4: shipped pack equals verified pack (approved temp copies, data stage)", () => {
  let sb: Sandbox;
  beforeAll(() => {
    sb = Sandbox.create();
    for (const id of APP_IDS) sb.approve(id);
    const r = sb.build("development");
    expect(r.status, r.stdout + r.stderr).toBe(0);
  }, SLOW);
  afterAll(() => sb.destroy());

  it.each(APP_IDS)("%s: site data pack equals the repository pack.json", (id) => {
    const data = sb.readJson("site", "generated", `${id}.json`);
    expect(data.pack).toEqual(realPack(id));
    expect(data.approval.status).toBe("verified");
  });

  it.each(APP_IDS)("%s: packDigest in site data equals the verified approval digest and the pack's canonical digest", (id) => {
    const data = sb.readJson("site", "generated", `${id}.json`);
    const record = sb.readJson("apps", id, "approvals", "approval.json");
    expect(data.approval.packDigest).toBe(record.payload.packDigest);
    expect(data.packDigest).toBe(record.payload.packDigest);
    expect(data.packDigest).toBe(digestOf(data.pack));
  });

  it("us-tax-estimator ships the production pack (2025-revised, knownFrom 2025-07-04, enactment)", () => {
    const data = sb.readJson("site", "generated", "us-tax-estimator.json");
    const rev = data.pack.rules.filter((r: any) => r.versionId === "2025-revised");
    expect(rev.length).toBeGreaterThan(0);
    for (const r of rev) {
      expect(r.knownFrom).toBe("2025-07-04");
      expect(r.knownFromBasis).toBe("enactment");
    }
  });
});

describe("RC-4: proposals/ is not an input of the build", () => {
  it("poisoned proposals/ (invalid JSON, a decoy pack) gives byte-identical site data to a build without proposals/", () => {
    const clean = Sandbox.create();
    const poisoned = Sandbox.create();
    try {
      for (const s of [clean, poisoned]) for (const id of APP_IDS) s.approve(id);
      // Each approve() uses its own temporary key, so compare only key-independent fields.
      for (const id of APP_IDS) {
        const dir = join(poisoned.app(id), "proposals");
        mkdirSync(join(dir, "decoy"), { recursive: true });
        writeFileSync(join(dir, "pack.json"), "{ not json");
        writeFileSync(join(dir, "decoy", "rules.json"), JSON.stringify({ appId: id, rules: [] }));
        writeFileSync(join(dir, "approval.json"), "{ not json");
      }
      const a = clean.build("development");
      const b = poisoned.build("development");
      expect(a.status, a.stdout + a.stderr).toBe(0);
      expect(b.status, b.stdout + b.stderr).toBe(0);
      for (const id of APP_IDS) {
        const da = clean.readJson("site", "generated", `${id}.json`);
        const db = poisoned.readJson("site", "generated", `${id}.json`);
        expect(db.pack).toEqual(da.pack);
        expect(db.packDigest).toBe(da.packDigest);
        expect(db.evidence).toEqual(da.evidence);
        expect(db.impact).toEqual(da.impact);
      }
    } finally {
      clean.destroy();
      poisoned.destroy();
    }
  }, SLOW);
});
