// Pure view-model for the JP household editor. No DOM, no clock, no virtual modules.
// Property 1: the view shows exactly what `evaluate` returns, and an unsupported view has no numeric field.
import { evaluate, isIsoDate } from "@changeling/core";
import type { EvalResult, OutputMeta, RulePack } from "@changeling/core";

export const OUTPUT_IDS: readonly string[] = ["monthlyAllowanceYen", "paymentsPerYear"];

export interface ChildForm {
  birthDate: string;
  supported: boolean;
}

/** Raw text as typed. Nothing is trimmed into a guess: bad text reaches the evaluator and is reported. */
export interface FormState {
  recipientIncomeYen: string;
  dependents: string;
  children: ChildForm[];
  /** `YYYY-MM` from a month input. */
  periodMonth: string;
  /** `YYYY-MM-DD`. Historical replay: what the rules looked like on this date. */
  knowledgeDate: string;
}

export const DEFAULT_FORM: FormState = {
  recipientIncomeYen: "5000000",
  dependents: "2",
  children: [
    { birthDate: "2020-05-10", supported: false },
    { birthDate: "2016-08-20", supported: false },
  ],
  periodMonth: "2024-11",
  knowledgeDate: "2024-11-01",
};

function intOrRaw(s: string): number | string | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  return /^-?\d+$/.test(t) ? Number(t) : t;
}

export interface BuiltInput {
  facts: Record<string, unknown>;
  period: string;
  knowledgeDate: string;
  outputs: string[];
}

export function buildInput(form: FormState): BuiltInput {
  const facts: Record<string, unknown> = {};
  const income = intOrRaw(form.recipientIncomeYen);
  if (income !== undefined) facts["recipientIncomeYen"] = income;
  const deps = intOrRaw(form.dependents);
  if (deps !== undefined) facts["dependents"] = deps;
  facts["children"] = form.children.map((c) => {
    const item: Record<string, unknown> = { supported: c.supported };
    if (c.birthDate.trim() !== "") item["birthDate"] = c.birthDate.trim();
    return item;
  });
  const period = /^\d{4}-\d{2}$/.test(form.periodMonth) ? `${form.periodMonth}-01` : form.periodMonth;
  return { facts, period, knowledgeDate: form.knowledgeDate, outputs: [...OUTPUT_IDS] };
}

// ---- formatting --------------------------------------------------------------

function group(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Integer arithmetic only. `scale` is a power of ten (1 for yen). */
export function formatValue(meta: OutputMeta | undefined, v: number | boolean | string): string {
  if (typeof v !== "number") return String(v);
  if (!meta) return group(v);
  const neg = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  const scale = meta.scale > 0 ? meta.scale : 1;
  const whole = Math.trunc(abs / scale);
  const digits = String(scale).length - 1;
  const frac = digits > 0 ? "." + String(abs % scale).padStart(digits, "0") : "";
  const body = `${group(whole)}${frac}`;
  if (meta.unit === "JPY") return `${neg}¥${body}`;
  if (meta.unit === "USD") return `${neg}$${body}`;
  return `${neg}${body}`;
}

// ---- unsupported reasons in plain English -----------------------------------------

const PLAIN: Record<string, { title: string; text: string }> = {
  UNVERIFIED_CASE: {
    title: "Known unverified case. No number is shown.",
    text: "The project records list this situation as not checked against the official sources. It is either a month around a child's age boundary (age 3, or the end of the school-year window for ages 12, 15, 18 and 22), or a historical date on which the rule change may already have been public. Showing a number here could be wrong, so none is shown. See the records in docs/spikes/checkpoint-2-review.md and docs/decisions.md.",
  },
  PERIOD_OUT_OF_SCOPE: { title: "Payment month is outside the supported range.", text: "Choose a month inside the range shown next to the field." },
  MISSING_FACT: { title: "A required value is missing.", text: "Fill in this field to get an estimate." },
  INVALID_FACT_TYPE: { title: "This value is not in the expected format.", text: "Enter a whole number, or a full date." },
  FACT_OUT_OF_SCOPE: { title: "This value is outside what the estimator supports.", text: "The estimator covers a limited set of households. This value is outside that set, so no number is given." },
  DATE_AFTER_PERIOD: { title: "A child is born after the payment month.", text: "Children born after the selected month are not supported. Choose a later month or a different birth date." },
  TOO_MANY_ITEMS: { title: "Too many children.", text: "The estimator supports a limited number of children." },
  TOO_FEW_ITEMS: { title: "Too few children.", text: "Add at least the required number of children." },
  DUPLICATE_ITEM: { title: "Two children share a birth date.", text: "Twins and other same-day births are not supported because the order of the children is ambiguous." },
  UNKNOWN_FACT: { title: "Unknown input.", text: "This input is not part of the supported scope." },
  NO_RULE_FOR_PERIOD: { title: "No rule was known for this month on that date.", text: "On the chosen \"as known on\" date, the rules for this payment month had not been published yet. Move the date later, or choose an earlier month." },
  INVALID_KNOWLEDGE_DATE: { title: "The \"as known on\" date is not a valid date.", text: "Enter a date as YYYY-MM-DD." },
};

export interface ReasonView {
  code: string;
  title: string;
  explanation: string;
  /** The evaluator's own message (English, technical). */
  detail: string;
  path: string | null;
}

export interface OutputView {
  id: string;
  label: string;
  display: string;
  per: string;
  /** Raw evaluator value, kept so tests can compare with `evaluate`. */
  raw: number | boolean | string;
}

export interface TraceView {
  ruleId: string;
  versionId: string;
  knownFrom: string;
  knownFromBasis: string;
  citationCount: number;
}

export type ResultView =
  | { kind: "ok"; outputs: OutputView[]; trace: TraceView[] }
  | { kind: "unsupported"; reasons: ReasonView[] };

export function reasonView(r: { code: string; message: string; path?: string | undefined }): ReasonView {
  const p = PLAIN[r.code];
  return {
    code: r.code,
    title: p?.title ?? "This case is not supported.",
    explanation: p?.text ?? "The estimator cannot give a trustworthy number for this input.",
    detail: r.message,
    path: r.path ?? null,
  };
}

export function viewOf(result: EvalResult, outputs: Record<string, OutputMeta>): ResultView {
  if (result.kind === "unsupported") return { kind: "unsupported", reasons: result.reasons.map(reasonView) };
  const views: OutputView[] = OUTPUT_IDS.flatMap((id) => {
    const v = result.values[id];
    if (v === undefined) return [];
    const meta = outputs[id];
    return [{ id, label: meta?.label ?? id, display: formatValue(meta, v), per: meta?.per ?? "", raw: v }];
  });
  const trace = result.trace.map((t) => ({
    ruleId: t.ruleId,
    versionId: t.versionId,
    knownFrom: t.knownFrom,
    knownFromBasis: t.knownFromBasis,
    citationCount: t.citations.length,
  }));
  return { kind: "ok", outputs: views, trace };
}

/** Evaluate a form and build its view. This is the only path from inputs to a displayed number. */
export function evaluateForm(pack: RulePack, outputs: Record<string, OutputMeta>, form: FormState): { result: EvalResult; view: ResultView } {
  const input = buildInput(form);
  if (!isIsoDate(input.knowledgeDate)) {
    const result: EvalResult = {
      kind: "unsupported",
      reasons: [{ code: "INVALID_KNOWLEDGE_DATE", path: "knowledgeDate", message: "knowledge date must be an ISO date YYYY-MM-DD" }],
    };
    return { result, view: viewOf(result, outputs) };
  }
  const result = evaluate(pack, input);
  return { result, view: viewOf(result, outputs) };
}

/** Reasons that belong to one input, matched by evaluator path prefix. */
export function reasonsAt(view: ResultView, path: string): ReasonView[] {
  if (view.kind !== "unsupported") return [];
  return view.reasons.filter((r) => r.path === path);
}

export const FIELD_PATH = {
  income: "recipientIncomeYen",
  dependents: "dependents",
  period: "period",
  knowledge: "knowledgeDate",
  birth: (i: number) => `children[${i}].birthDate`,
  supported: (i: number) => `children[${i}].supported`,
} as const;
