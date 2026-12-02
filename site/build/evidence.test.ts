import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { RulePack } from "@changeling/core";
import { loadPack } from "@changeling/core/dist/node/pack-files.js";
import { buildEvidence, buildEvidenceEntries, publisherFor } from "./evidence.ts";

const SNAP_TEXT = "The standard deduction for single filers is 15,750 dollars.\nOther text follows here.";
const tmp: string[] = [];

function fixture(quote: string): { dir: string; pack: RulePack } {
  const dir = mkdtempSync(join(tmpdir(), "evidence-"));
  tmp.push(dir);
  const id = "snap-1";
  const bytes = Buffer.from(SNAP_TEXT, "utf8");
  const sha = createHash("sha256").update(bytes).digest("hex");
  const sdir = join(dir, "sources", id);
  mkdirSync(sdir, { recursive: true });
  writeFileSync(join(sdir, "original.bin"), bytes);
  writeFileSync(join(sdir, "extracted.txt"), SNAP_TEXT);
  writeFileSync(join(sdir, "meta.json"), JSON.stringify({ id, url: "https://www.irs.gov/x", sha256: sha }));
  const pack = {
    rules: [{ ruleId: "r", versionId: "v1", citations: [{ sourceId: id, snapshotSha256: sha, quote }] }],
  } as unknown as RulePack;
  return { dir, pack };
}

afterEach(() => {
  for (const d of tmp.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("buildEvidenceEntries", () => {
  it("builds an entry with url, publisher, quote and null text when none is provided", () => {
    const { dir, pack } = fixture("standard deduction for single filers is 15,750");
    const [e] = buildEvidenceEntries(pack, dir, {});
    expect(e).toMatchObject({
      citationId: "r@v1#0",
      ruleVersion: "r@v1",
      snapshotId: "snap-1",
      url: "https://www.irs.gov/x",
      publisher: "Internal Revenue Service (United States)",
      quote: "standard deduction for single filers is 15,750",
      translation: null,
      interpretation: null,
      unresolved: [],
    });
  });

  it("fills translation, interpretation and unresolved questions from the text file", () => {
    const { dir, pack } = fixture("standard deduction for single filers is 15,750");
    const [e] = buildEvidenceEntries(pack, dir, { "r@v1#0": { translation: "T", interpretation: "I", unresolved: ["q"] } });
    expect([e!.translation, e!.interpretation, e!.unresolved]).toEqual(["T", "I", ["q"]]);
  });

  it("treats whitespace differences as a match (same normalization as the citation check)", () => {
    const { dir, pack } = fixture("single  filers is\n15,750 dollars");
    expect(buildEvidenceEntries(pack, dir, {})).toHaveLength(1);
  });

  it("fails and names the citation id when the quote is not in the snapshot", () => {
    const { dir, pack } = fixture("standard deduction for single filers is 99,999");
    expect(() => buildEvidenceEntries(pack, dir, {})).toThrow(/r@v1#0: QUOTE_NOT_FOUND/);
  });

  it("fails when the snapshot is missing", () => {
    const { dir, pack } = fixture("standard deduction for single filers is 15,750");
    rmSync(join(dir, "sources"), { recursive: true });
    expect(() => buildEvidenceEntries(pack, dir, {})).toThrow(/r@v1#0: snapshot snap-1 MISSING_FILE/);
  });
});

describe("publisherFor", () => {
  it("unwraps archive URLs and maps known hosts", () => {
    expect(publisherFor("https://web.archive.org/web/20231204125125id_/https://www.cfa.go.jp/a/")).toBe("Children and Families Agency (Japan)");
    expect(publisherFor("https://www.irs.gov/irb/2025-45_IRB")).toBe("Internal Revenue Service (United States)");
    expect(publisherFor("https://example.org/x")).toBe("example.org");
  });
});

describe("real apps", () => {
  it.each(["jp-child-allowance", "us-tax-estimator"])("%s: every pack citation yields an entry and all quotes exist", async (appId) => {
    const dir = resolve(import.meta.dirname, "..", "..", "apps", appId);
    const pack = loadPack(dir);
    const entries = await buildEvidence({ appId, dir });
    expect(entries).toHaveLength(pack.rules.reduce((n, r) => n + r.citations.length, 0));
    for (const e of entries) {
      expect(e.url).toMatch(/^https:\/\//);
      expect(e.publisher.length).toBeGreaterThan(0);
    }
  });
});
