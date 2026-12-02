// Pure helpers for the JP evidence view. No DOM, no virtual modules.
import type { EvidenceEntry, RulePack } from "@changeling/core";

export const NOT_PROVIDED = "not provided";

export const LABELS = {
  quote: "Official source text",
  translation: "Non-official translation",
  interpretation: "Project interpretation, not verified by the citation check",
  unresolved: "Unresolved questions",
  check: "Quote exists in snapshot",
} as const;

export interface TraceKey {
  ruleId: string;
  versionId: string;
}

export interface EvidenceGroup {
  ruleVersion: string;
  entries: EvidenceEntry[];
}

/** Entries of exactly the rule versions in the trace, grouped in trace order (Property 3). */
export function entriesForTrace(trace: readonly TraceKey[], evidence: readonly EvidenceEntry[]): EvidenceGroup[] {
  const seen = new Set<string>();
  const groups: EvidenceGroup[] = [];
  for (const t of trace) {
    const key = `${t.ruleId}@${t.versionId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    groups.push({ ruleVersion: key, entries: evidence.filter((e) => e.ruleVersion === key) });
  }
  return groups;
}

/** Text for an optional field: the text itself, or the fixed "not provided". */
export function textOrNotProvided(s: string | null | undefined): { text: string; provided: boolean } {
  return typeof s === "string" && s.trim() !== "" ? { text: s, provided: true } : { text: NOT_PROVIDED, provided: false };
}

/** The original URL, or the page wrapped by an archive URL. Only http(s) links are returned. */
export function safeHref(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

/** First 12 hex characters of a SHA-256, for display. The full value stays in the title. */
export function shortHash(sha256: string): string {
  return sha256.slice(0, 12);
}

export interface BoundaryDisclosure {
  /** Ages at which the pack uses the "first March 31 after the birthday" rule. */
  marchAges: number[];
  /** True when the pack lists the age-3 step month as a known unverified month. */
  age3Unverified: boolean;
}

/** Reads the declared unverified months from the pack scope, so the text follows the pack. */
export function boundaryDisclosure(pack: RulePack): BoundaryDisclosure {
  const children = pack.scope.facts["children"];
  const marchAges: number[] = [];
  let age3Unverified = false;
  if (children && children.type === "array") {
    const birth = children.item["birthDate"];
    const months = birth && birth.type === "date" ? (birth.unverifiedMonths ?? []) : [];
    for (const m of months) {
      if (m.firstOnOrAfter !== undefined) marchAges.push(m.afterYears);
      else if (m.afterYears === 3) age3Unverified = true;
    }
  }
  return { marchAges: marchAges.sort((a, b) => a - b), age3Unverified };
}
