// One-click replay presets. The household comes from the attested impact pair JP-01-02 (read-only imports);
// no expected output is stored here. Pure: no DOM, no clock.
import pairs from "../../impact-pairs.json";
import jp01 from "../../ground-truth/JP-01.json";
import jp02 from "../../ground-truth/JP-02.json";
import type { FormState } from "./view-model.ts";

export type PresetName = "before" | "after";

export const PRESET_PAIR_ID = "JP-01-02";

interface Example {
  id: string;
  period: string;
  knowledgeDate: string;
  facts: { dependents: number; recipientIncomeYen: number; children: { birthDate: string; supported: boolean }[] };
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
  return [jp01, jp02].find((e) => e.id === want) as Example | undefined;
}

/** Form values of the pair's before or after example, or undefined when the pair data does not line up. */
export function presetForm(name: PresetName): FormState | undefined {
  const ex = exampleFor(name);
  if (!ex) return undefined;
  return {
    recipientIncomeYen: String(ex.facts.recipientIncomeYen),
    dependents: String(ex.facts.dependents),
    children: ex.facts.children.map((c) => ({ birthDate: c.birthDate, supported: c.supported })),
    periodMonth: ex.period.slice(0, 7),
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
