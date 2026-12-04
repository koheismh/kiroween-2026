// RC-2 (Property 9): development build with unapproved apps succeeds, marks development, writes dist-dev/.
// Sandboxes start unapproved explicitly; the repository's own approval records are only read.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appPath } from "@changeling/core/dist/node/approval-files.js";
import { APP_IDS, listFiles, readRealApprovalState, Sandbox, type BuildResult } from "./build-sandbox.ts";

const SLOW = 300_000;
const realBefore = readRealApprovalState();
afterAll(() => {
  expect(readRealApprovalState(), "real approval records, packs or locks changed during RC-2").toEqual(realBefore);
});

describe("RC-2: development build, apps not approved", () => {
  let sb: Sandbox;
  let r: BuildResult;
  beforeAll(() => {
    sb = Sandbox.create({ unapproved: true });
    for (const id of APP_IDS) if (sb.hasApprovalRecord(id)) throw new Error(`${id}: sandbox is not unapproved`);
    r = sb.build("development");
  }, SLOW);
  afterAll(() => sb.destroy());

  it("exits 0 and writes dist-dev/, never dist/", () => {
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(sb.exists("dist-dev", "index.html")).toBe(true);
    expect(sb.exists("dist-dev", "impact.html")).toBe(true);
    expect(sb.exists("dist-dev", "jp-child-allowance", "index.html")).toBe(true);
    expect(sb.exists("dist-dev", "us-tax-estimator", "index.html")).toBe(true);
    expect(sb.exists("dist")).toBe(false);
    expect(sb.exists(".build-tmp-release")).toBe(false);
  });

  it("site data marks development and not-approved for both apps", () => {
    const all = sb.readJson("site", "generated", "all.json");
    expect(all.buildMode).toBe("development");
    expect(all.apps).toHaveLength(2);
    for (const a of all.apps) {
      expect(a.buildMode).toBe("development");
      expect(a.approval.status).toBe("not-approved");
    }
  });

  it("built pages carry the development and not-approved labels", () => {
    const js = listFiles(sb.path("dist-dev"))
      .filter((f) => /\.(js|html)$/.test(f))
      .map((f) => sb.read("dist-dev", f))
      .join("\n");
    expect(js).toContain("Development build");
    expect(js).toContain("Not approved by the developer");
  });
});

describe("RC-2: development build, one app failed approval", () => {
  it("still succeeds; failed app carries code pack-digest in site data", () => {
    const sb = Sandbox.create({ unapproved: true });
    try {
      sb.approve("us-tax-estimator");
      sb.editJson(appPath(sb.app("us-tax-estimator"), "pack"), (p) => {
        p.scope.assumptions.push("content added after approval (schema-valid change)");
      });
      sb.approve("jp-child-allowance");
      const r = sb.build("development");
      expect(r.status, r.stdout + r.stderr).toBe(0);
      expect(sb.exists("dist-dev", "index.html")).toBe(true);
      expect(sb.exists("dist")).toBe(false);
      const all = sb.readJson("site", "generated", "all.json");
      const by = Object.fromEntries(all.apps.map((a: any) => [a.appId, a.approval]));
      expect(by["us-tax-estimator"]).toMatchObject({ status: "failed", code: "pack-digest" });
      expect(by["jp-child-allowance"].status).toBe("verified");
    } finally {
      sb.destroy();
    }
  }, SLOW);
});
