// Impact report over attested before/after pairs. Pure; no clock, network, or randomness.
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
  labels: ["historical replay", "synthetic cases (invented households; results checked against official sources)"];
  rows: ImpactRow[]; // one per pair and compared output key
  counts: Record<string, { changed: number; unchanged: number }>; // per output key; the only aggregate
}

export type ImpactFailure =
  | { kind: "facts-differ"; pairId: string }
  | { kind: "unsupported"; pairId: string; side: "before" | "after"; reasons: string[] }
  | { kind: "value-mismatch"; pairId: string; side: "before" | "after"; output: string; expected: FactValue; actual: Scalar }
  | { kind: "non-integer-output"; pairId: string; output: string };

/** Stub: implemented in task 2.3. Returns a typed failure until then. */
export function buildImpactReport(
  _pack: RulePack,
  pairs: ImpactPairInput[],
): { ok: true; report: ImpactReport } | { ok: false; failures: ImpactFailure[] } {
  return {
    ok: false,
    failures: pairs.length > 0
      ? pairs.map((p): ImpactFailure => ({ kind: "unsupported", pairId: p.id, side: "before", reasons: ["NOT_IMPLEMENTED"] }))
      : [{ kind: "unsupported", pairId: "", side: "before", reasons: ["NOT_IMPLEMENTED"] }],
  };
}
