import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildImpactData, ImpactBuildError } from "./impact.ts";

const ROOT = resolve(import.meta.dirname, "..", "..");
const temps: string[] = [];

/** Copy the parts of a real app that the impact build reads into a temp directory. */
function tempApp(appId: string): string {
  const src = join(ROOT, "apps", appId);
  const dir = mkdtempSync(join(tmpdir(), "impact-"));
  temps.push(dir);
  for (const name of ["rules", "ground-truth", "impact-pairs.json", "outputs.json"]) {
    cpSync(join(src, name), join(dir, name), { recursive: true });
  }
  return dir;
}

function editJson(path: string, edit: (v: any) => void): void {
  const v = JSON.parse(readFileSync(path, "utf8"));
  edit(v);
  writeFileSync(path, JSON.stringify(v, null, 2));
}

function expectFail(fn: () => unknown, text: string): void {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(ImpactBuildError);
    expect((e as Error).message).toContain(text);
    return;
  }
  throw new Error("expected the impact build to fail");
}

afterEach(() => {
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("buildImpactData on the real apps", () => {
  it("JP: five pairs give the attested values", () => {
    const r = buildImpactData(join(ROOT, "apps", "jp-child-allowance"));
    expect(r.appId).toBe("jp-child-allowance");
    const row = r.rows.find((x) => x.pairId === "JP-01-02" && x.output === "monthlyAllowanceYen");
    expect(row).toMatchObject({ before: 35000, after: 50000, delta: 15000 });
    expect(new Set(r.rows.map((x) => x.pairId)).size).toBe(5);
  });

  it("US: two pairs give the attested values", () => {
    const r = buildImpactData(join(ROOT, "apps", "us-tax-estimator"));
    const row = r.rows.find((x) => x.pairId.startsWith("US-01") && x.output === "incomeTaxCents");
    expect(row).toMatchObject({ before: 396150, after: 387150, delta: -9000 });
    expect(r.rows.every((x) => x.beforeRef.sourceId.length > 0 && x.afterRef.locator.length > 0)).toBe(true);
  });
});

describe("buildImpactData failures", () => {
  it("fails on an unknown example id", () => {
    const dir = tempApp("jp-child-allowance");
    editJson(join(dir, "impact-pairs.json"), (v) => {
      v[0].after = "JP-99";
    });
    expectFail(() => buildImpactData(dir), "JP-99");
  });

  it("fails when an example file changed after the lock", () => {
    const dir = tempApp("jp-child-allowance");
    editJson(join(dir, "ground-truth", "JP-02.json"), (v) => {
      v.expected.monthlyAllowanceYen = 1;
    });
    expectFail(() => buildImpactData(dir), "ground-truth lock check failed");
  });

  it("fails when the ground-truth lock is missing", () => {
    const dir = tempApp("jp-child-allowance");
    rmSync(join(dir, "ground-truth", "ground-truth.lock"));
    expectFail(() => buildImpactData(dir), "ground-truth lock check failed");
  });

  it("fails when the two examples of a pair have different facts", () => {
    const dir = tempApp("jp-child-allowance");
    editJson(join(dir, "impact-pairs.json"), (v) => {
      v[0].after = "JP-04";
    });
    expectFail(() => buildImpactData(dir), "different facts");
  });

  it("fails when an output key has no metadata", () => {
    const dir = tempApp("us-tax-estimator");
    editJson(join(dir, "outputs.json"), (v) => {
      delete v.incomeTaxCents;
    });
    expectFail(() => buildImpactData(dir), "incomeTaxCents");
  });

  it("fails on a malformed pair file", () => {
    const dir = tempApp("jp-child-allowance");
    writeFileSync(join(dir, "impact-pairs.json"), JSON.stringify([{ id: "x" }]));
    expectFail(() => buildImpactData(dir), "needs non-empty string");
  });

  it("fails when the pair file is missing", () => {
    const dir = tempApp("jp-child-allowance");
    rmSync(join(dir, "impact-pairs.json"));
    expectFail(() => buildImpactData(dir), "missing file");
  });
});
