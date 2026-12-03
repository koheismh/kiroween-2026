// Impact report over attested before/after pairs. Pure; no clock, network, or randomness.
import { canonicalize } from "./canonical.js";
import { evaluate } from "./evaluator.js";
import type { RulePack, Scalar } from "./model.js";
import type { FactValue } from "./groundtruth.js";

export interface ImpactSide {
  exampleId: string;
  sourceId: string;
  locator: string;
  attester: string;
  period: string;
  knowledgeDate: string;
  facts: Record<string, unknown>;
  expected: Record<string, FactValue>;
}

export interface ImpactPairInput {
  id: string;
  title: string;
  before: ImpactSide;
  after: ImpactSide;
}

export interface ImpactRow {
  pairId: string;
  output: string;
  before: number;
  after: number;
  delta: number;
  kind: "correct-at-the-time-superseded" | "rule-change-between-periods";
  beforeRef: { exampleId: string; sourceId: string; locator: string };
  afterRef: { exampleId: string; sourceId: string; locator: string };
}

export interface ImpactReport {
  appId: string;
  labels: ["historical replay", "synthetic cases (invented households; expected values derived with ChatGPT's help, attested by the developer against official sources, spot-checked, not blind)"];
  rows: ImpactRow[]; // one per pair and compared output key
  counts: Record<string, { changed: number; unchanged: number }>; // per output key; the only aggregate
}

export type ImpactFailure =
  | { kind: "facts-differ"; pairId: string }
  | { kind: "unsupported"; pairId: string; side: "before" | "after"; reasons: string[] }
  | { kind: "value-mismatch"; pairId: string; side: "before" | "after"; output: string; expected: FactValue; actual: Scalar }
  | { kind: "non-integer-output"; pairId: string; output: string };

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);

/** Evaluate one side with the pack and check every attested output. Returns values or failures. */
function checkSide(
  pack: RulePack,
  pairId: string,
  side: "before" | "after",
  s: ImpactSide,
): { ok: true; values: Record<string, Scalar> } | { ok: false; failures: ImpactFailure[] } {
  const keys = Object.keys(s.expected).sort(cmp);
  let res: ReturnType<typeof evaluate>;
  try {
    res = evaluate(pack, { facts: s.facts, period: s.period, knowledgeDate: s.knowledgeDate, outputs: keys });
  } catch {
    return { ok: false, failures: [{ kind: "unsupported", pairId, side, reasons: ["EVALUATION_ERROR"] }] };
  }
  if (res.kind !== "ok") {
    return {
      ok: false,
      failures: [{ kind: "unsupported", pairId, side, reasons: res.reasons.map((r) => r.code) }],
    };
  }
  const failures: ImpactFailure[] = [];
  for (const key of keys) {
    const actual = Object.prototype.hasOwnProperty.call(res.values, key) ? res.values[key] : undefined;
    const expected = s.expected[key] as FactValue;
    if (actual === undefined || expected !== actual) {
      failures.push({ kind: "value-mismatch", pairId, side, output: key, expected, actual: actual as Scalar });
    }
  }
  return failures.length > 0 ? { ok: false, failures } : { ok: true, values: res.values };
}

/**
 * Build the impact report. Rows are one per pair and output key present in both `expected` objects,
 * sorted by pair id then output key. The only aggregate is a changed/unchanged count per output key.
 * Any invalid pair makes the whole call fail; no partial report is returned.
 */
export function buildImpactReport(
  pack: RulePack,
  pairs: ImpactPairInput[],
): { ok: true; report: ImpactReport } | { ok: false; failures: ImpactFailure[] } {
  const sorted = [...pairs].sort((a, b) => cmp(a.id, b.id));
  const failures: ImpactFailure[] = [];
  const rows: ImpactRow[] = [];

  for (const pair of sorted) {
    const cb = canonicalize(pair.before.facts);
    const ca = canonicalize(pair.after.facts);
    if (!cb.ok || !ca.ok || cb.json !== ca.json) {
      failures.push({ kind: "facts-differ", pairId: pair.id });
      continue;
    }
    const b = checkSide(pack, pair.id, "before", pair.before);
    const a = checkSide(pack, pair.id, "after", pair.after);
    if (!b.ok) failures.push(...b.failures);
    if (!a.ok) failures.push(...a.failures);
    if (!b.ok || !a.ok) continue;

    const kind: ImpactRow["kind"] =
      pair.before.period === pair.after.period && pair.after.knowledgeDate > pair.before.knowledgeDate
        ? "correct-at-the-time-superseded"
        : "rule-change-between-periods";
    const common = Object.keys(pair.before.expected)
      .filter((k) => Object.prototype.hasOwnProperty.call(pair.after.expected, k))
      .sort(cmp);
    for (const output of common) {
      const bv = b.values[output];
      const av = a.values[output];
      if (!isInt(bv) || !isInt(av)) {
        failures.push({ kind: "non-integer-output", pairId: pair.id, output });
        continue;
      }
      rows.push({
        pairId: pair.id,
        output,
        before: bv,
        after: av,
        delta: av - bv,
        kind,
        beforeRef: { exampleId: pair.before.exampleId, sourceId: pair.before.sourceId, locator: pair.before.locator },
        afterRef: { exampleId: pair.after.exampleId, sourceId: pair.after.sourceId, locator: pair.after.locator },
      });
    }
  }

  if (failures.length > 0) return { ok: false, failures };

  const counts: Record<string, { changed: number; unchanged: number }> = {};
  for (const row of rows) {
    const c = (counts[row.output] ??= { changed: 0, unchanged: 0 });
    if (row.delta === 0) c.unchanged += 1;
    else c.changed += 1;
  }
  const orderedCounts: ImpactReport["counts"] = {};
  for (const k of Object.keys(counts).sort(cmp)) orderedCounts[k] = counts[k]!;

  return {
    ok: true,
    report: {
      appId: pack.appId,
      labels: ["historical replay", "synthetic cases (invented households; expected values derived with ChatGPT's help, attested by the developer against official sources, spot-checked, not blind)"],
      rows,
      counts: orderedCounts,
    },
  };
}
