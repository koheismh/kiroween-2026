// One-click replay presets. The household comes from the attested impact pair US-01-02 (read-only imports);
// no expected output is stored here. Pure: no DOM, no clock.
import pairs from "../../impact-pairs.json";
import us01 from "../../ground-truth/US-01.json";
import us02 from "../../ground-truth/US-02.json";
import type { FormState } from "./view-model.ts";

export type PresetName = "before" | "after";

export const PRESET_PAIR_ID = "US-01-02";

interface Example {
  id: string;
  period: string;
  knowledgeDate: string;
  facts: { wagesCents: number; filingStatus: string; age65OrOlder: boolean; blind: boolean; claimedAsDependent: boolean };
}

/** Reads `?preset=before|after`. Anything else is ignored. */
export function parsePreset(search: string): PresetName | undefined {
  const v = new URLSearchParams(search).get("preset");
  return v === "before" || v === "after" ? v : undefined;
}

function exampleFor(name: PresetName): Example | undefined {
  const pair = (pairs as { id: string; before: string; after: string }[]).find((p) => p.id === PRESET_PAIR_ID);
  if (!pair) return undefined;
  const want = name === "before" ? pair.before : pair.after;
  return [us01, us02].find((e) => e.id === want) as Example | undefined;
}

/** Form values of the pair's before or after example, or undefined when the pair data does not line up. */
export function presetForm(name: PresetName): FormState | undefined {
  const ex = exampleFor(name);
  if (!ex) return undefined;
  // The form takes whole dollars and a tax year; refuse an example that cannot be shown exactly.
  if (!Number.isSafeInteger(ex.facts.wagesCents) || ex.facts.wagesCents % 100 !== 0) return undefined;
  if (!/^\d{4}-12-31$/.test(ex.period)) return undefined;
  return {
    wagesDollars: String(ex.facts.wagesCents / 100),
    filingStatus: ex.facts.filingStatus,
    age65OrOlder: ex.facts.age65OrOlder,
    blind: ex.facts.blind,
    claimedAsDependent: ex.facts.claimedAsDependent,
    taxYear: ex.period.slice(0, 4),
    knowledgeDate: ex.knowledgeDate,
  };
}

/**
 * Initial form. `?preset=before|after` selects that attested example. With no recognized preset the page opens on
 * the "before" example, so a first visit already shows the old-rules household. `fallback` is used only when the
 * pair data cannot be turned into a form. Every field stays editable afterwards.
 */
export function initialForm(search: string, fallback: FormState): FormState {
  const name = parsePreset(search) ?? "before";
  return presetForm(name) ?? fallback;
}
