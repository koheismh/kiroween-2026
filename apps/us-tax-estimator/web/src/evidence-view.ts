// Evidence view-model: selects the Evidence_Entries for the rule versions in the trace and
// attaches the labels required by Requirements 6 and 9.7. Pure; no DOM.
import type { EvidenceEntry } from "@changeling/core";

export const LABEL_OFFICIAL = "official source text";
export const LABEL_TRANSLATION = "non-official translation";
export const LABEL_INTERPRETATION = "project interpretation, not verified by the citation check";
export const LABEL_QUOTE_CHECK = "quote exists in snapshot";
export const NOT_PROVIDED = "not provided";
/** Stored in `evidence-text.json` for English sources; the view shows it without the translation label. */
export const ENGLISH_SOURCE = "not applicable, source is English";

export interface EvidenceItem {
  citationId: string;
  ruleVersion: string;
  url: string;
  publisher: string;
  snapshotId: string;
  sha256: string;
  quote: string;
  translationLabel: string;
  translation: string;
  interpretationLabel: string;
  interpretation: string;
  unresolved: string[];
  checkLabel: string;
}

/** Entries whose rule version appears in the trace, in the order of the pack entries. */
export function selectEvidence(entries: EvidenceEntry[], trace: { ruleId: string; versionId: string }[]): EvidenceItem[] {
  const used = new Set(trace.map((t) => `${t.ruleId}@${t.versionId}`));
  return entries
    .filter((e) => used.has(e.ruleVersion))
    .map((e) => ({
      citationId: e.citationId,
      ruleVersion: e.ruleVersion,
      url: e.url,
      publisher: e.publisher,
      snapshotId: e.snapshotId,
      sha256: e.sha256,
      quote: e.quote,
      translationLabel: e.translation === ENGLISH_SOURCE ? "translation" : LABEL_TRANSLATION,
      translation: e.translation ?? NOT_PROVIDED,
      interpretationLabel: LABEL_INTERPRETATION,
      interpretation: e.interpretation ?? NOT_PROVIDED,
      unresolved: e.unresolved,
      checkLabel: LABEL_QUOTE_CHECK,
    }));
}
