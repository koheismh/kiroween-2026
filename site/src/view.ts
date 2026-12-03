// Pure view helpers for the landing page and the impact page. No clock, network, or randomness.
// Everything shown comes from site data; nothing here invents a figure.
import type { AppSiteData, ImpactRow, OutputMeta } from "@changeling/core";

/** Format an integer in minor units with an explicit currency or unit label (integer arithmetic only). */
export function formatValue(value: number, meta: OutputMeta): string {
  const negative = value < 0;
  const abs = Math.abs(value);
  const sign = negative ? "-" : "";
  const grouped = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (meta.unit === "count") return `${sign}${grouped(abs)}`;
  const whole = Math.floor(abs / meta.scale);
  const frac = abs % meta.scale;
  const digits = String(meta.scale).length - 1;
  const fracText = digits > 0 ? `.${String(frac).padStart(digits, "0")}` : "";
  const amount = `${sign}${grouped(whole)}${fracText}`;
  return meta.unit === "JPY" ? `${amount} yen` : `${sign}$${grouped(whole)}${fracText}`;
}

export function formatDelta(delta: number, meta: OutputMeta): string {
  if (delta === 0) return "no change";
  return `${delta > 0 ? "+" : ""}${formatValue(delta, meta)}`;
}

export const KIND_LABEL: Record<ImpactRow["kind"], string> = {
  "correct-at-the-time-superseded": "Correct at the time, superseded",
  "rule-change-between-periods": "Rule change between periods",
};

export interface Figure {
  appId: string;
  row: ImpactRow;
  meta: OutputMeta;
  before: string;
  after: string;
  delta: string;
}

/** Money rows first (one lead figure per app), taken in the report's own sorted order. */
export function leadFigures(apps: AppSiteData[]): Figure[] {
  const out: Figure[] = [];
  for (const app of apps) {
    const rows = app.impact.rows.filter((r) => {
      const m = app.outputs[r.output];
      return m !== undefined && m.unit !== "count" && r.before !== r.after;
    });
    const row = rows[0];
    if (!row) continue;
    const meta = app.outputs[row.output]!;
    out.push({
      appId: app.appId,
      row,
      meta,
      before: formatValue(row.before, meta),
      after: formatValue(row.after, meta),
      delta: formatDelta(row.delta, meta),
    });
  }
  return out;
}

export interface WorkedExample {
  figure: Figure;
  citationId: string;
  snapshotId: string;
  publisher: string;
  url: string;
  quote: string;
  /** null when the source is already English or no translation exists. */
  translation: string | null;
  interpretation: string;
}

const NOT_APPLICABLE = /^not applicable/i;

/**
 * Passage that supports the lead figure of a pair, where scoring alone cannot tell (JP-01-02: children aged 11, 8 and 5,
 * so the "age 3 up to high school age" line applies, not the "under 3" line).
 */
const PREFERRED_CITATION: Record<string, string> = {
  "JP-01-02": "monthlyAllowanceYen@post-2024-10#3",
};

/**
 * Worked example for one app: the lead figure plus one evidence entry from the snapshot behind the "after" result.
 * Everything is read from site data. Entries naming the figure's output come first, then entries that mention money.
 * Returns undefined when there is no figure or no matching evidence.
 */
export function workedExample(app: AppSiteData, figure: Figure | undefined): WorkedExample | undefined {
  if (!figure) return undefined;
  const snap = figure.row.afterRef.sourceId;
  const pool = app.evidence.filter((e) => e.snapshotId === snap);
  if (pool.length === 0) return undefined;
  const preferred = PREFERRED_CITATION[figure.row.pairId];
  const score = (e: (typeof pool)[number]): number => {
    // Score the quote itself. A "not applicable" translation placeholder carries no text to score.
    const tr = e.translation && !NOT_APPLICABLE.test(e.translation) ? e.translation : "";
    const text = `${e.quote} ${tr}`;
    return (
      (e.citationId === preferred ? 8 : 0) +
      (e.ruleVersion.startsWith(`${figure.row.output}@`) ? 4 : 0) +
      (/\$\s?\d|\d[\d,]*\s?(yen|円)|円/i.test(text) ? 2 : 0)
    );
  };
  // Tie-safe: equal scores are broken by citation id, never by array order.
  const best = [...pool].sort((a, b) => score(b) - score(a) || (a.citationId < b.citationId ? -1 : a.citationId > b.citationId ? 1 : 0))[0]!;
  const tr = best.translation;
  return {
    figure,
    citationId: best.citationId,
    snapshotId: best.snapshotId,
    publisher: best.publisher,
    url: best.url,
    quote: best.quote,
    translation: tr && !NOT_APPLICABLE.test(tr) ? tr : null,
    interpretation: best.interpretation ?? "",
  };
}

/** Rows grouped by output key, keeping the report's order. Never sums across rows. */
export function groupByOutput(app: AppSiteData): { output: string; meta: OutputMeta | undefined; rows: ImpactRow[] }[] {
  const order: string[] = [];
  const by = new Map<string, ImpactRow[]>();
  for (const r of app.impact.rows) {
    if (!by.has(r.output)) {
      by.set(r.output, []);
      order.push(r.output);
    }
    by.get(r.output)!.push(r);
  }
  return order.map((output) => ({ output, meta: app.outputs[output], rows: by.get(output)! }));
}

export interface CrewReview {
  run: number;
  recommendation: string;
  summary: string;
  provenance: string;
  url: string;
}

const CREW_BASE = "https://github.com/koheismh/changeling-crew/blob/f52cf21/examples/s5";

/** Existing S5 Crew reviews (historical experiment). Recommendation lines are quoted verbatim from review.md. */
export const CREW_REVIEWS: CrewReview[] = [
  {
    run: 1,
    recommendation: "DO NOT APPROVE",
    summary: "The citations gate failed on the unedited proposal.",
    provenance: "Ran through kiro-cli with a copied agent, not through the installed Crew app.",
    url: `${CREW_BASE}/run-1/review.md`,
  },
  {
    run: 2,
    recommendation: "DO NOT APPROVE",
    summary: "The ground-truth gate failed on the baseline. This was a deliberate negative control.",
    provenance: "Ran through kiro-cli with a copied agent, not through the installed Crew app.",
    url: `${CREW_BASE}/run-2/review.md`,
  },
  {
    run: 3,
    recommendation: "APPROVE-ELIGIBLE",
    summary: "The human-corrected candidate passed all gates.",
    provenance: "Ran through the installed Crew app, as reported by the developer.",
    url: `${CREW_BASE}/run-3/review.md`,
  },
];

export const REPO_URL = "https://github.com/koheismh/kiroween-2026";
export const CFA_COPYRIGHT_URL = "https://www.cfa.go.jp/copyright-policy";

export const APP_TITLES: Record<string, { name: string; blurb: string }> = {
  "jp-child-allowance": {
    name: "Japan: child allowance",
    blurb: "October 2024 reform of the child allowance: eligibility, amounts, and payment schedule.",
  },
  "us-tax-estimator": {
    name: "United States: wage tax estimator",
    blurb: "Single wage earner, tax year 2025: standard deduction and progressive brackets.",
  },
};

export function appTitle(appId: string): { name: string; blurb: string } {
  return APP_TITLES[appId] ?? { name: appId, blurb: "" };
}
