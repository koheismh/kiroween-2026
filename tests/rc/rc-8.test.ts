// RC-8 (Property 3): a displayed quote that is not in its snapshot fails the build.
// Development mode needs no approval. Release mode is tested with a temp approval of the edited pack,
// so the failure comes from the quote check and not from the approval check.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { appPath } from "@changeling/core/dist/node/approval-files.js";
import { Sandbox, APP_IDS, type AppId } from "./build-sandbox.ts";

const SLOW = 300_000;
const BAD = "this sentence does not occur in any source snapshot 7f3a";
let sb: Sandbox;
beforeEach(() => {
  // Start unapproved, as the header says: development mode needs no approval, so an approval failure
  // inherited from the repository's real records can never be the cause of a result here.
  sb = Sandbox.create({ unapproved: true });
});
afterEach(() => sb.destroy());

function corruptQuote(id: AppId): string {
  let cid = "";
  sb.editJson(appPath(sb.app(id), "pack"), (p) => {
    const rule = p.rules.find((r: any) => r.citations?.length > 0);
    rule.citations[0].quote = BAD;
    cid = `${rule.ruleId}@${rule.versionId}#0`;
  });
  return cid;
}

describe("RC-8: quote mismatch fails the build", () => {
  it.each(APP_IDS)("%s: development build exits nonzero and names the citation id", (id) => {
    const cid = corruptQuote(id);
    const r = sb.build("development");
    expect(r.status).not.toBe(0);
    expect(r.stdout + r.stderr).toContain(cid);
    expect(sb.exists("dist-dev", "index.html")).toBe(false);
  });

  it.each(APP_IDS)("%s: release build with an approved edited pack still fails on the quote and leaves no dist/", (id) => {
    const cid = corruptQuote(id);
    for (const a of APP_IDS) sb.approve(a); // sign the edited pack, so approval cannot be the cause
    const r = sb.build("release");
    expect(r.status).not.toBe(0);
    expect(r.stdout + r.stderr).toContain(cid);
    expect(sb.exists("dist")).toBe(false);
    expect(sb.exists(".build-tmp-release")).toBe(false);
  }, SLOW);

  it("failed quote check does not delete or replace a previous dist/ silently as deployable output (stale dist/ probe)", () => {
    const cid = corruptQuote("us-tax-estimator");
    for (const a of APP_IDS) sb.approve(a);
    mkdirSync(sb.path("dist"), { recursive: true });
    writeFileSync(sb.path("dist", "index.html"), "<html>STALE-RELEASE</html>");
    const r = sb.build("release");
    expect(r.status).not.toBe(0);
    expect(r.stdout + r.stderr).toContain(cid);
    expect(sb.exists("dist", "index.html"), "stale dist/index.html remains deployable after failed release").toBe(false);
  });

  it("control: an unmodified copy passes the quote check (development build succeeds)", () => {
    const r = sb.build("development");
    expect(r.status, r.stdout + r.stderr).toBe(0);
  }, SLOW);
});
