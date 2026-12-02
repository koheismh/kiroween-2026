import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { evaluate, unverifiedTargetMonth } from "./evaluator.js";
import { validateRulePack, type RulePack } from "./model.js";

const cite = [{ sourceId: "s", snapshotSha256: "0".repeat(64), quote: "q" }];
const ver = (versionId: string, value: number, extra: Record<string, unknown>) => ({
  ruleId: "amount",
  versionId,
  appliesFrom: "2020-01-01",
  knownFrom: "2020-01-01",
  knownFromBasis: "publication",
  citations: cite,
  expr: { op: "lit", value },
  ...extra,
});
const make = (rules: unknown[], birth: Record<string, unknown> = {}): RulePack => {
  const v = validateRulePack({
    appId: "t",
    schemaVersion: 1,
    scope: {
      period: { dayOfMonth: 1 },
      facts: {
        kids: {
          type: "array",
          maxItems: 3,
          item: {
            birthDate: {
              type: "date",
              ...birth,
              unverifiedMonths: [{ afterYears: 3 }, { afterYears: 15, firstOnOrAfter: "03-31" }],
            },
          },
        },
      },
    },
    rules,
  });
  if (!v.ok) throw new Error(v.errors.join("; "));
  return v.pack;
};
const run = (p: RulePack, birthDate: string, period: string, knowledgeDate = "2030-01-01") =>
  evaluate(p, { facts: { kids: [{ birthDate }] }, period, knowledgeDate, outputs: ["amount"] });
const codes = (r: ReturnType<typeof run>) => (r.kind === "unsupported" ? r.reasons.map((x) => x.code) : []);

describe("unverifiedMonths (case a, b)", () => {
  const p = make([ver("v1", 5, {})]);
  it("computes target months", () => {
    expect(unverifiedTargetMonth("2021-10-01", { afterYears: 3 })).toBe("2024-10");
    expect(unverifiedTargetMonth("2008-06-06", { afterYears: 15, firstOnOrAfter: "03-31" })).toBe("2024-03");
    expect(unverifiedTargetMonth("2008-02-10", { afterYears: 15, firstOnOrAfter: "03-31" })).toBe("2023-03");
  });
  it("blocks the month of a third birthday, including a birthday on the 1st", () => {
    expect(codes(run(p, "2021-10-01", "2024-10-01"))).toEqual(["UNVERIFIED_CASE"]);
    expect(codes(run(p, "2021-10-20", "2024-10-01"))).toEqual(["UNVERIFIED_CASE"]);
  });
  it("blocks the month of an age-window edge and leaves neighbours alone", () => {
    expect(codes(run(p, "2008-06-06", "2024-03-01"))).toEqual(["UNVERIFIED_CASE"]);
    expect(run(p, "2008-06-06", "2024-02-01").kind).toBe("ok");
    expect(run(p, "2008-06-06", "2024-04-01").kind).toBe("ok");
    expect(run(p, "2021-10-01", "2024-09-01").kind).toBe("ok");
  });
  it("handles February 29 (month comparison only)", () => {
    expect(codes(run(p, "2020-02-29", "2023-02-01"))).toEqual(["UNVERIFIED_CASE"]);
    expect(run(p, "2020-02-29", "2023-03-01").kind).toBe("ok");
  });
});

describe("production US pack", () => {
  it("has no snapshot-upper-bound version, so case (c) cannot change a US result", () => {
    const us = JSON.parse(readFileSync(fileURLToPath(new URL("../../../apps/us-tax-estimator/rules/pack.json", import.meta.url)), "utf8")) as RulePack;
    expect(us.rules.filter((r) => r.knownFromBasis === "snapshot-upper-bound")).toEqual([]);
  });
});

describe("snapshot-upper-bound rule (case c)", () => {
  const old = ver("old", 1, { appliesTo: undefined });
  const mk = (basis: string) => make([old, ver("new", 2, { appliesFrom: "2024-10-01", knownFrom: "2024-07-31", knownFromBasis: basis })]);
  it("returns UNVERIFIED_CASE with the rule id when the newer version is only an upper bound", () => {
    const r = run(mk("snapshot-upper-bound"), "2020-05-05", "2024-10-01", "2024-06-30");
    expect(r.kind).toBe("unsupported");
    if (r.kind === "unsupported") expect(r.reasons[0]).toMatchObject({ code: "UNVERIFIED_CASE", path: "amount" });
  });
  it("is silent for other bases, after the knowledge date, and before the period", () => {
    expect(run(mk("publication"), "2020-05-05", "2024-10-01", "2024-06-30")).toMatchObject({ kind: "ok", values: { amount: 1 } });
    expect(run(mk("snapshot-upper-bound"), "2020-05-05", "2024-10-01", "2024-08-01")).toMatchObject({ kind: "ok", values: { amount: 2 } });
    expect(run(mk("snapshot-upper-bound"), "2020-05-05", "2024-09-01", "2024-06-30")).toMatchObject({ kind: "ok", values: { amount: 1 } });
  });
  it("keeps NO_RULE_FOR_PERIOD when no version is resolvable", () => {
    const r = run(mk("snapshot-upper-bound"), "2020-05-05", "2024-09-01", "2019-01-01");
    expect(r.kind === "unsupported" && r.reasons[0]?.code).toBe("NO_RULE_FOR_PERIOD");
  });
});
