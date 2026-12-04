// RC-1 (Property 9): release refusal and stale-output safety.
// Black-box: runs `node site/build.ts --mode release` in a sandbox copy of both real apps.
// Approved states use a temporary key and library functions only.
// Every sandbox starts unapproved explicitly (the repository itself holds real approvals); tests that need
// a verified app call sb.approve(), which signs the sandbox copy with a temporary key.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { appPath } from "@changeling/core/dist/node/approval-files.js";
import { APP_IDS, readRealApprovalState, REPO, Sandbox } from "./build-sandbox.ts";

const SLOW = 300_000;
const realBefore = readRealApprovalState();
afterAll(() => {
  expect(readRealApprovalState(), "real approval records, packs or locks changed during RC-1").toEqual(realBefore);
});
let sb: Sandbox;
beforeEach(() => {
  sb = Sandbox.create({ unapproved: true });
});
afterEach(() => sb.destroy());

describe("RC-1: sandbox fixture", () => {
  it("starts with no approval record for either app, whatever the repository holds", () => {
    for (const id of APP_IDS) {
      expect(sb.hasApprovalRecord(id), `${id} sandbox copy still has an approval record`).toBe(false);
      expect(sb.exists("apps", id, "gate-report.json")).toBe(false);
      // Unapproved means "no record", not "broken": the pack, lock, public key and trust anchor are still copied.
      expect(sb.exists("apps", id, "rules", "pack.json")).toBe(true);
      expect(sb.exists("apps", id, "trust-anchor.json")).toBe(true);
    }
  });
});

/** Plant a previous release output that must never survive a failed or refused release. */
function plantStale(): void {
  mkdirSync(sb.path("dist"), { recursive: true });
  writeFileSync(sb.path("dist", "index.html"), "<html>STALE-RELEASE</html>");
  writeFileSync(sb.path("dist", "STALE.txt"), "stale");
}

/** A deployable release output: the folder the README tells the developer to upload. */
function deployableDist(): boolean {
  return sb.exists("dist");
}

describe("RC-1: release build refuses unapproved or tampered apps", () => {
  it("both apps not-approved: exit 1, names both with status, no dist/", () => {
    const r = sb.build("release");
    expect(r.status).toBe(1);
    const out = r.stdout + r.stderr;
    expect(out).toContain("jp-child-allowance");
    expect(out).toContain("us-tax-estimator");
    expect(out).toMatch(/jp-child-allowance: not-approved/);
    expect(out).toMatch(/us-tax-estimator: not-approved/);
    expect(deployableDist()).toBe(false);
    expect(sb.exists(".build-tmp-release")).toBe(false);
  });

  it("one app not-approved, one verified: refuses and names the unapproved app", () => {
    sb.approve("jp-child-allowance");
    const r = sb.build("release");
    expect(r.status).toBe(1);
    const out = r.stdout + r.stderr;
    expect(out).toMatch(/us-tax-estimator: not-approved/);
    expect(out).toMatch(/jp-child-allowance: verified/);
    expect(deployableDist()).toBe(false);
  });

  it("one app failed (pack content changed after approval): names app, status failed, code pack-digest", () => {
    sb.approve("jp-child-allowance");
    sb.approve("us-tax-estimator");
    sb.editJson(appPath(sb.app("us-tax-estimator"), "pack"), (p) => {
      p.tamperedAfterApproval = true;
    });
    const r = sb.build("release");
    expect(r.status).toBe(1);
    const out = r.stdout + r.stderr;
    expect(out).toMatch(/us-tax-estimator: failed \(pack-digest\)/);
    expect(out).toMatch(/jp-child-allowance: verified/);
    expect(deployableDist()).toBe(false);
  });

  it("one app failed (gate report changed): code gate-digest", () => {
    sb.approve("jp-child-allowance");
    sb.approve("us-tax-estimator");
    sb.editJson(appPath(sb.app("jp-child-allowance"), "gateReport"), (g) => {
      g.note = "changed";
    });
    const r = sb.build("release");
    expect(r.status).toBe(1);
    expect(r.stdout + r.stderr).toMatch(/jp-child-allowance: failed \(gate-digest\)/);
    expect(deployableDist()).toBe(false);
  });

  it("refusal leaves no dist/ even when a previous dist/ exists", () => {
    plantStale();
    const r = sb.build("release");
    expect(r.status).toBe(1);
    // Defect probe (design: "Release_Build deletes any old release output first", "leaves no dist/").
    expect(sb.exists("dist", "index.html"), "stale dist/index.html still deployable after refusal").toBe(false);
    expect(deployableDist(), "dist/ exists after a refused release build").toBe(false);
  });

  it("failed release (verified, but build step fails) leaves no dist/ and no temp output, even with a previous dist/", () => {
    sb.approve("jp-child-allowance");
    sb.approve("us-tax-estimator");
    plantStale();
    // Break the US app's entry module so Vite fails after approval and data stages passed.
    writeFileSync(sb.path("apps", "us-tax-estimator", "web", "src", "main.tsx"), "export const broken = (((;\n");
    const r = sb.build("release");
    expect(r.status).not.toBe(0);
    expect(deployableDist(), "dist/ exists after a failed release build").toBe(false);
    expect(sb.exists(".build-tmp-release"), "temp release dir left behind").toBe(false);
  }, SLOW);

  it("both verified: release succeeds and writes a complete dist/ with no temp dir", () => {
    sb.approve("jp-child-allowance");
    sb.approve("us-tax-estimator");
    plantStale();
    const r = sb.build("release");
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(sb.exists("dist", "index.html")).toBe(true);
    expect(sb.exists("dist", "impact.html")).toBe(true);
    expect(sb.exists("dist", "jp-child-allowance", "index.html")).toBe(true);
    expect(sb.exists("dist", "us-tax-estimator", "index.html")).toBe(true);
    expect(sb.exists("dist", "STALE.txt"), "stale file survived into new release").toBe(false);
    expect(sb.exists(".build-tmp-release")).toBe(false);
    expect(sb.read("dist", "index.html")).not.toContain("STALE-RELEASE");
    const all = sb.readJson("site", "generated", "all.json");
    expect(all.buildMode).toBe("release");
    expect(all.apps.map((a: any) => a.approval.status)).toEqual(["verified", "verified"]);
  }, SLOW);
});

describe("RC-1: output folders are not committed by accident", () => {
  it("dist/, dist-dev/ and .build-tmp-release/ are gitignored in the real repository", () => {
    for (const p of ["dist/", "dist-dev/", ".build-tmp-release/", ".build-tmp-release/index.html", "site/generated/"]) {
      // `git check-ignore -q` exits 0 when the path is ignored, 1 when not.
      expect(() => execFileSync("git", ["check-ignore", "-q", p], { cwd: REPO }), `${p} should be gitignored`).not.toThrow();
    }
  });

  it("a leftover .build-tmp-release/ from a crashed build is never published as dist/", () => {
    const sb2 = Sandbox.create({ unapproved: true });
    try {
      mkdirSync(sb2.path(".build-tmp-release"), { recursive: true });
      writeFileSync(sb2.path(".build-tmp-release", "index.html"), "<html>PARTIAL</html>");
      const r = sb2.build("release"); // both apps unapproved: refused
      expect(r.status).toBe(1);
      expect(sb2.exists("dist")).toBe(false);
    } finally {
      sb2.destroy();
    }
  });
});
