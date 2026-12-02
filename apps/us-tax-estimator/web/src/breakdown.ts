// Bracket breakdown view-model. The split comes from core `explainBands`; nothing here
// recomputes tax (Requirement 3.11). No DOM, so Node tests can run it.
import { explainBands, type RulePack } from "@changeling/core";
import { formatMinorUnits } from "./dollars.ts";
import { buildFacts, periodForYear, type FormState } from "./view-model.ts";

export const TAX_RULE_ID = "incomeTaxCents";

export interface BandView {
  /** Lower edge and upper edge in dollars, for example "$11,925.01 to $48,475". */
  range: string;
  rate: string; // for example "12%"
  inBand: string; // dollars, for example "36,550.00"
  /** Share of taxable income in this band, 0 to 1000 (per mille), for the bar width. */
  permille: number;
  active: boolean;
}

export type BreakdownView =
  | {
      kind: "ok";
      taxableIncome: string;
      bands: BandView[];
      total: string; // tax in dollars, from explainBands
      totalCents: number;
    }
  | { kind: "none" };

/** Basis points as a percent string using integers only: 1000 -> "10%", 3550 -> "35.5%". */
export function formatBps(bps: number): string {
  const whole = Math.floor(bps / 100);
  const frac = bps % 100;
  if (frac === 0) return `${whole}%`;
  const f = String(frac).padStart(2, "0").replace(/0$/, "");
  return `${whole}.${f}%`;
}

const dollars = (cents: number): string => formatMinorUnits(cents, 100);

export function buildBreakdown(pack: RulePack, form: FormState): BreakdownView {
  const { facts, inputReasons } = buildFacts(form);
  if (inputReasons.length > 0) return { kind: "none" };
  const r = explainBands(pack, { facts, period: periodForYear(form.taxYear), knowledgeDate: form.knowledgeDate, outputs: [TAX_RULE_ID] }, TAX_RULE_ID);
  if (r.kind !== "ok") return { kind: "none" };
  const bands: BandView[] = r.rows.map((b, i) => {
    const lower = i === 0 ? "$0" : `$${dollars(b.from)}`;
    const range = b.to === null ? `over ${lower}` : `${lower} to $${dollars(b.to)}`;
    return {
      range,
      rate: formatBps(b.bps),
      inBand: dollars(b.amountInBand),
      permille: r.input === 0 ? 0 : Math.floor((b.amountInBand * 1000) / r.input),
      active: b.amountInBand > 0,
    };
  });
  return { kind: "ok", taxableIncome: dollars(r.input), bands, total: dollars(r.total), totalCents: r.total };
}
