// RC-7: impact reporting over attested pairs. Temp copies only; real files are read, never written.
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildImpactData, ImpactBuildError } from "../../site/build/impact.ts";
import { buildImpactReport, type ImpactPairInput, type ImpactSide } from "../../packages/core/src/impact.ts";
import type { RulePack } from "../../packages/core/src/model.ts";
import { APP_IDS, REPO } from "./build-sandbox.ts";

const temps: string[] = [];
afterEach(() => {
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true });
});

function tempApp(id: string): string {
  const dir = mkdtempSync(join(tmpdir(), "changeling-rc7-"));
  temps.push(dir);
  for (const n of ["rules", "ground-truth", "impact-pairs.json", "outputs.json"]) {
    cpSync(join(REPO, "apps", id, n), join(dir, n), { recursive: true });
  }
  return dir;
}
function editPairs(dir: string, edit: (v: any[]) => void): void {
  const p = join(dir, "impact-pairs.json");
  const v = JSON.parse(readFileSync(p, "utf8"));
  edit(v);
  writeFileSync(p, JSON.stringify(v));
}
function failsWith(fn: () => unknown, text: string): void {
  let err: unknown;
  try {
    fn();
  } catch (e) {
    err = e;
  }
  expect(err).toBeInstanceOf(ImpactBuildError);
  expect((err as Error).message).toContain(text);
}

describe("RC-7: failing cases", () => {
  it("a non-attested id fails", () => {
    for (const id of APP_IDS) {
      const dir = tempApp(id);
      editPairs(dir, (v) => {
        v[0].after = "NOT-ATTESTED-99";
      });
      failsWith(() => buildImpactData(dir), "not in the locked ground-truth set");
    }
  });

  it("an id from ground-truth-candidates (agent-suggested) is not accepted", () => {
    const dir = tempApp("jp-child-allowance"); // candidates are not copied; their ids are not locked
    editPairs(dir, (v) => {
      v[0].before = "JP-C1";
    });
    failsWith(() => buildImpactData(dir), "not in the locked ground-truth set");
  });

  it("differing facts fail", () => {
    const dir = tempApp("jp-child-allowance");
    editPairs(dir, (v) => {
      v[0].after = "JP-04"; // JP-01 and JP-04 are attested but have different households
    });
    failsWith(() => buildImpactData(dir), "different facts");
  });
});

describe("RC-7: core cases on the US pack (unsupported side, expected-value mismatch)", () => {
  const pack = JSON.parse(readFileSync(join(REPO, "apps", "us-tax-estimator", "rules", "pack.json"), "utf8")) as RulePack;
  const facts = { claimedAsDependent: false, filingStatus: "single", wagesCents: 5000000, age65OrOlder: false, blind: false };
  const side = (id: string, kd: string, expected: ImpactSide["expected"], f: Record<string, unknown> = facts): ImpactSide => ({
    exampleId: id, sourceId: "s", locator: "l", attester: "t", period: "2025-12-31", knowledgeDate: kd, facts: f, expected,
  });
  const pair = (): ImpactPairInput => ({
    id: "P",
    title: "t",
    before: side("B", "2025-06-30", { incomeTaxCents: 396150 }),
    after: side("A", "2025-12-31", { incomeTaxCents: 387150 }),
  });

  it("the unmodified pair is accepted", () => {
    expect(buildImpactReport(pack, [pair()]).ok).toBe(true);
  });
  it("an unsupported side fails", () => {
    const p = pair();
    const bad = { ...facts, filingStatus: "married" };
    p.before.facts = bad;
    p.after.facts = bad;
    const r = buildImpactReport(pack, [p]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.failures.some((f) => f.kind === "unsupported")).toBe(true);
  });
  it("an expected-value mismatch fails", () => {
    const p = pair();
    p.after.expected = { incomeTaxCents: 387151 };
    const r = buildImpactReport(pack, [p]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.failures[0]).toMatchObject({ kind: "value-mismatch", side: "after", output: "incomeTaxCents" });
  });
});

describe("RC-7: the real pairs", () => {
  const jp = buildImpactData(join(REPO, "apps", "jp-child-allowance"));
  const us = buildImpactData(join(REPO, "apps", "us-tax-estimator"));

  it("produce the attested values", () => {
    expect(jp.rows.find((r) => r.pairId === "JP-01-02" && r.output === "monthlyAllowanceYen")).toMatchObject({ before: 35000, after: 50000, delta: 15000 });
    expect(us.rows.find((r) => r.pairId.startsWith("US-01") && r.output === "incomeTaxCents")).toMatchObject({ before: 396150, after: 387150, delta: -9000 });
    expect(new Set(jp.rows.map((r) => r.pairId)).size).toBe(5);
    expect(new Set(us.rows.map((r) => r.pairId)).size).toBe(2);
  });

  it("no row mixes apps or outputs; counts are per output key only", () => {
    for (const [id, rep] of [["jp-child-allowance", jp], ["us-tax-estimator", us]] as const) {
      const outputs = Object.keys(JSON.parse(readFileSync(join(REPO, "apps", id, "outputs.json"), "utf8")));
      const prefix = id === "jp-child-allowance" ? "JP-" : "US-";
      expect(rep.appId).toBe(id);
      for (const r of rep.rows) {
        expect(outputs).toContain(r.output);
        expect(r.beforeRef.exampleId.startsWith(prefix) && r.afterRef.exampleId.startsWith(prefix)).toBe(true);
        expect(r.pairId.startsWith(prefix)).toBe(true);
      }
      expect(Object.keys(rep.counts).sort()).toEqual([...new Set(rep.rows.map((r) => r.output))].sort());
      expect(Object.keys(rep).sort()).toEqual(["appId", "counts", "labels", "rows"]);
    }
    const jpOut = new Set(jp.rows.map((r) => r.output));
    expect(us.rows.some((r) => jpOut.has(r.output))).toBe(false);
  });
});
