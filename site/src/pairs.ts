// Pair titles (household facts in one line) read from the committed impact-pairs.json files.
// Read-only imports; the numbers themselves come from site data, never from these files.
import jpPairs from "../../apps/jp-child-allowance/impact-pairs.json";
import usPairs from "../../apps/us-tax-estimator/impact-pairs.json";

interface PairFile {
  id: string;
  title: string;
}

export const PAIR_TITLES: Record<string, string> = Object.fromEntries(
  ([...(jpPairs as PairFile[]), ...(usPairs as PairFile[])] as PairFile[]).map((p) => [p.id, p.title]),
);

export function pairTitle(pairId: string): string {
  return PAIR_TITLES[pairId] ?? pairId;
}
