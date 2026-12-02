// STUB (task 1.4). Lane A2 (task 3.3) replaces this with the impact data built from
// impact-pairs.json and the locked ground-truth examples.
import type { ImpactReport } from "@changeling/core";
import type { AppRoot } from "./approval.ts";

export async function buildImpact(app: AppRoot): Promise<ImpactReport> {
  return {
    appId: app.appId,
    labels: ["historical replay", "synthetic cases (invented households; results checked against official sources)"],
    rows: [],
    counts: {},
  };
}
