import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { describeFailure } from "../../../packages/core/src/groundtruth.js";
import { checkGroundTruthAgainstPack } from "../../../packages/core/src/node/groundtruth-files.js";
import { loadPack, runCandidates, verifyCitations } from "../../../packages/core/src/node/pack-files.js";

const appDir = fileURLToPath(new URL("..", import.meta.url));

describe("jp-child-allowance rule pack", () => {
  const pack = loadPack(appDir);
  it("validates", () => {
    expect(pack.appId).toBe("jp-child-allowance");
  });
  it("has every citation verified against the committed snapshots", () => {
    expect(verifyCitations(pack, appDir)).toEqual([]);
  });
  it("declares an unverified month for the age-3 step and every throughMarch31After age", () => {
    const ages = new Set<number>();
    const walk = (x: unknown): void => {
      if (Array.isArray(x)) x.forEach(walk);
      else if (typeof x === "object" && x !== null) {
        const o = x as Record<string, unknown>;
        if (o["op"] === "ageOn" && o["mode"] === "throughMarch31After") ages.add(o["age"] as number);
        Object.values(o).forEach(walk);
      }
    };
    walk(pack.rules.map((r) => r.expr));
    expect(ages.size).toBeGreaterThan(0);
    const children = pack.scope.facts["children"];
    const birth = children && children.type === "array" ? children.item["birthDate"] : undefined;
    const declared = birth && birth.type === "date" ? (birth.unverifiedMonths ?? []) : [];
    expect(declared).toContainEqual({ afterYears: 3 });
    for (const age of ages) expect(declared).toContainEqual({ afterYears: age, firstOnOrAfter: "03-31" });
  });
  // Smoke check only: the candidates are agent-suggested and are not attested ground truth.
  it("agrees with the agent-suggested candidates", () => {
    expect(runCandidates(pack, appDir, ["monthlyAllowanceYen"])).toEqual([]);
  });
  // Read-only: evaluates every attested example in ground-truth/ and compares every expected key.
  it("matches every attested ground-truth example and the lock", () => {
    const r = checkGroundTruthAgainstPack(appDir, pack);
    expect(r.ok ? [] : r.failures.map(describeFailure)).toEqual([]);
  });
});
