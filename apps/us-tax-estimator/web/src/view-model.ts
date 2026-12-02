// Pure view-model for the US wage form. No DOM, no virtual modules, so Node tests can run it.
// It passes only visible form values to `evaluate` and never produces a number for an
// unsupported result (Requirements 3.3, 3.4, 3.8, 3.9, 3.13, 14.4, 14.5, 14.6).
import { evaluate, type OutputMeta, type Reason, type RulePack } from "@changeling/core";
import { formatMinorUnits, parseWholeDollars } from "./dollars.ts";
import { FACT_INPUTS } from "./facts.ts";

export const OUTPUT_KEYS = ["standardDeductionCents", "incomeTaxCents"] as const;
export const DEFAULT_TAX_YEAR = "2025";
export const DEFAULT_KNOWLEDGE_DATE = "2025-12-31";

/** Raw values of the visible inputs. Text stays text until the view-model converts it. */
export interface FormState {
  wagesDollars: string;
  filingStatus: string;
  age65OrOlder: boolean;
  blind: boolean;
  claimedAsDependent: boolean;
  taxYear: string;
  knowledgeDate: string;
}

export const DEFAULT_FORM: FormState = {
  wagesDollars: "50,000",
  filingStatus: "single",
  age65OrOlder: false,
  blind: false,
  claimedAsDependent: false,
  taxYear: DEFAULT_TAX_YEAR,
  knowledgeDate: DEFAULT_KNOWLEDGE_DATE,
};

export interface OutputRow {
  key: string;
  label: string;
  per: string;
  currency: string;
  amount: string; // formatted, for example "15,750.00"
  display: string; // for example "USD 15,750.00"
}

export interface TraceRow {
  ruleId: string;
  versionId: string;
  knownFrom: string;
  basis: string;
  citations: number;
}

export interface ReasonRow {
  code: string;
  path: string | null;
  explanation: string;
}

interface Common {
  period: string;
  taxYear: string;
  knowledgeDate: string;
  replayLabel: string;
}

export type View =
  | (Common & {
      kind: "ok";
      rows: OutputRow[];
      trace: TraceRow[];
      /** Set when a rule version known later than the knowledge date also covers the period. */
      supersededNote: string | null;
    })
  | (Common & { kind: "unsupported"; reasons: ReasonRow[] });

export const REPLAY_LABEL = "Historical replay: rules as known on this date, not live detection";

const PLAIN: Record<string, (r: Reason) => string> = {
  MISSING_FACT: (r) => `A required value is missing${r.path ? ` (${r.path})` : ""}. Enter it to get an estimate.`,
  INVALID_FACT_TYPE: (r) => `The value${r.path ? ` for ${r.path}` : ""} is not in a form the estimator can read.`,
  FACT_OUT_OF_SCOPE: (r) => `This estimator does not cover that input${r.path ? ` (${r.path})` : ""}. ${r.message}.`,
  PERIOD_OUT_OF_SCOPE: () => "This estimator covers tax year 2025 only. Pick 2025 to get an estimate.",
  UNKNOWN_FACT: (r) => `The input${r.path ? ` ${r.path}` : ""} is not part of this estimator's scope.`,
  INVALID_KNOWLEDGE_DATE: () => "Enter an \"as known on\" date in the form YYYY-MM-DD.",
  NO_RULE_FOR_PERIOD: () => "No version of the rule was publicly known on the \"as known on\" date. Choose a later date.",
  UNVERIFIED_CASE: () => "The project's records list this case as not verified against the sources, so no number is shown.",
  RULE_OVERFLOW: () => "The amount is too large to compute exactly.",
  WAGES_NOT_WHOLE_DOLLARS: () => "Enter wages as whole US dollars, for example 50,000. Cents, signs, and exponents are not accepted.",
  WAGES_TOO_LARGE: () => "That wage amount is too large to convert to cents exactly.",
};

export function explainReason(r: Reason): ReasonRow {
  const text = PLAIN[r.code]?.(r) ?? `${r.message}.`;
  return { code: r.code, path: r.path ?? null, explanation: text };
}

/** Facts passed to the evaluator, built from visible inputs only. Missing wages stay missing. */
export function buildFacts(form: FormState): { facts: Record<string, unknown>; inputReasons: Reason[] } {
  const inputReasons: Reason[] = [];
  const facts: Record<string, unknown> = {
    filingStatus: form.filingStatus,
    age65OrOlder: form.age65OrOlder,
    blind: form.blind,
    claimedAsDependent: form.claimedAsDependent,
  };
  const wages = parseWholeDollars(form.wagesDollars);
  if (wages.ok) facts["wagesCents"] = wages.cents;
  else if (wages.code === "NOT_WHOLE_DOLLARS") {
    inputReasons.push({ code: "WAGES_NOT_WHOLE_DOLLARS", path: "wagesCents", message: "wages must be whole dollars" });
  } else if (wages.code === "TOO_LARGE") {
    inputReasons.push({ code: "WAGES_TOO_LARGE", path: "wagesCents", message: "wages are too large" });
  }
  // EMPTY: leave the fact out so the evaluator reports MISSING_FACT.
  for (const k of Object.keys(facts)) {
    if (!FACT_INPUTS.includes(k)) throw new Error(`fact ${k} has no visible input`);
  }
  return { facts, inputReasons };
}

export function periodForYear(taxYear: string): string {
  return `${taxYear}-12-31`;
}

function formatRow(key: string, value: number, outputs: Record<string, OutputMeta>): OutputRow {
  const meta = outputs[key];
  if (!meta) throw new Error(`no output metadata for ${key}`);
  const amount = formatMinorUnits(value, meta.scale);
  return { key, label: meta.label, per: meta.per, currency: meta.unit, amount, display: `${meta.unit} ${amount}` };
}

export function buildView(pack: RulePack, outputs: Record<string, OutputMeta>, form: FormState): View {
  const period = periodForYear(form.taxYear);
  const common: Common = { period, taxYear: form.taxYear, knowledgeDate: form.knowledgeDate, replayLabel: REPLAY_LABEL };
  const { facts, inputReasons } = buildFacts(form);
  if (inputReasons.length > 0) return { ...common, kind: "unsupported", reasons: inputReasons.map(explainReason) };

  const res = evaluate(pack, { facts, period, knowledgeDate: form.knowledgeDate, outputs: [...OUTPUT_KEYS] });
  if (res.kind === "unsupported") return { ...common, kind: "unsupported", reasons: res.reasons.map(explainReason) };

  const rows: OutputRow[] = [];
  for (const key of OUTPUT_KEYS) {
    const v = res.values[key];
    if (typeof v !== "number") throw new Error(`evaluator returned no number for ${key}`);
    rows.push(formatRow(key, v, outputs));
  }
  const trace = res.trace.map((t) => ({
    ruleId: t.ruleId,
    versionId: t.versionId,
    knownFrom: t.knownFrom,
    basis: t.knownFromBasis,
    citations: t.citations.length,
  }));
  return { ...common, kind: "ok", rows, trace, supersededNote: supersededNote(pack, res.trace.map((t) => t.ruleId), period, form.knowledgeDate) };
}

/** Requirement 14.6: a result that was right under the knowledge at the time and was later superseded. */
export function supersededNote(pack: RulePack, ruleIds: string[], period: string, knowledgeDate: string): string | null {
  const later = pack.rules
    .filter((r) => ruleIds.includes(r.ruleId) && r.appliesFrom <= period && (r.appliesTo === undefined || period <= r.appliesTo) && r.knownFrom > knowledgeDate)
    .sort((a, b) => (a.knownFrom < b.knownFrom ? -1 : 1))[0];
  if (!later) return null;
  return `Correct at the time, superseded: version ${later.versionId} of ${later.ruleId} became known on ${later.knownFrom} (${later.knownFromBasis}) and changes this result. This is not an error.`;
}
