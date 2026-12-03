// RC-5: known unverified cases return UNVERIFIED_CASE (no number); the attested examples still pass.
// Pure library calls on the real JP pack (read-only). Nothing is written.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { evaluate } from "../../packages/core/src/evaluator.ts";
import { describeFailure } from "../../packages/core/src/groundtruth.ts";
import { checkGroundTruthAgainstPack } from "../../packages/core/src/node/groundtruth-files.ts";
import { loadPack } from "../../packages/core/src/node/pack-files.ts";
import { REPO } from "./build-sandbox.ts";

const jpDir = join(REPO, "apps", "jp-child-allowance");
const usDir = join(REPO, "apps", "us-tax-estimator");
const jp = loadPack(jpDir);
const OUT = ["monthlyAllowanceYen", "paymentsPerYear"];

const run = (birthDate: string, period: string, knowledgeDate = "2030-01-01") =>
  evaluate(jp, {
    facts: { dependents: 1, recipientIncomeYen: 3_000_000, children: [{ supported: true, birthDate }] },
    period,
    knowledgeDate,
    outputs: OUT,
  });
const codes = (r: ReturnType<typeof run>): string[] => (r.kind === "unsupported" ? r.reasons.map((x) => x.code) : []);

describe("RC-5: known unverified cases", () => {
  it("(a) third birthday in the period month, including a birthday on the 1st", () => {
    for (const birth of ["2021-10-01", "2021-10-15", "2021-10-31"]) {
      expect(codes(run(birth, "2024-10-01"))).toContain("UNVERIFIED_CASE");
    }
  });

  it("(a) neighbouring months are not blocked by the age-3 entry", () => {
    expect(run("2021-10-15", "2024-09-01").kind).toBe("ok");
    expect(run("2021-10-15", "2024-11-01").kind).toBe("ok");
  });

  // Child's birthday in June of year Y; the window closes on 31 March of Y+age+1.
  it.each([12, 15, 18, 22])("(b) window-closing March for age %i", (age) => {
    const birth = `${2025 - age - 1}-06-06`;
    const r = run(birth, "2025-03-01");
    expect(codes(r)).toContain("UNVERIFIED_CASE");
    if (r.kind === "unsupported") expect(JSON.stringify(r)).not.toMatch(/monthlyAllowanceYen":\s*\d/);
  });

  it("(c) period 2024-10-01 with knowledge 2024-07-30 returns UNVERIFIED_CASE", () => {
    expect(codes(run("2015-05-05", "2024-10-01", "2024-07-30"))).toContain("UNVERIFIED_CASE");
  });

  it("(c) the same case is evaluable once the change was knowable (2024-07-31)", () => {
    expect(run("2015-05-05", "2024-10-01", "2024-07-31").kind).toBe("ok");
  });

  it.each([
    ["jp-child-allowance", jpDir, 10],
    ["us-tax-estimator", usDir, 4],
  ])("%s: all attested examples pass and match the lock (%i)", (_id, dir, count) => {
    const pack = loadPack(dir);
    const r = checkGroundTruthAgainstPack(dir, pack);
    expect(r.ok ? [] : r.failures.map(describeFailure)).toEqual([]);
    // Lock covers exactly the attested examples, so US-01 to US-04 inputs are unchanged since attestation.
    expect(Object.keys(JSON.parse(readFileSync(join(dir, "ground-truth", "ground-truth.lock"), "utf8")).files ?? {}).length).toBe(count);
  });
});
