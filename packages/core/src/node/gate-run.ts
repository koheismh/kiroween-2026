// Gate recomputation for `approve` (task 7.5, R5.5, R5.8, R6).
// `approve` never reads `gate-report.json`. It recomputes the schema, citations, and ground-truth
// gates from the pack, the source snapshots, and the attested ground truth, then builds the report
// itself, bound to the digest of the pack it just read. The caller writes the report only after
// every gate passed and the record is signed, so a refused approval writes nothing.
import { describeFailure, groundTruthGateResult } from "../groundtruth.js";
import type { GateReport, GateResult } from "../gates.js";
import { validateRulePack } from "../model.js";
import { prepareApproval, type ApprovalFailure, type ApprovalInputs } from "./approval.js";
import { appPath, readJson } from "./approval-files.js";
import { checkGroundTruthSnapshotAgainstPack, readGroundTruthSnapshot } from "./groundtruth-files.js";
import { verifyCitations } from "./pack-files.js";
import { canonicalDigest, type ApprovalPayload } from "./signing.js";

export interface GateRun {
  report: GateReport;
  /** One line per failure, prefixed with the gate id. Empty when every gate passed. */
  lines: string[];
  /** The parsed pack that was digested and evaluated. */
  pack: unknown;
  /** The ground-truth lock from the same snapshot that was evaluated. */
  lock: unknown;
}

export type RunGatesResult = { ok: true; run: GateRun } | ApprovalFailure;

function summarize(id: string, failures: string[]): GateResult {
  if (failures.length === 0) return { id, status: "pass" };
  const more = failures.length - 1;
  return { id, status: "fail", message: `${failures[0]}${more > 0 ? ` (+${more} more)` : ""}` };
}

/** Recompute all required gates for `appDir`. Reads the pack and the ground-truth directory once. Never writes. */
export function runGates(appDir: string): RunGatesResult {
  const packRead = readJson(appPath(appDir, "pack"));
  if (!packRead.ok) return { ok: false, failed: "pack-digest", detail: `pack is ${packRead.reason}` };
  const digest = canonicalDigest(packRead.value);
  if (!digest.ok) {
    return { ok: false, failed: "pack-digest", detail: `pack is not canonicalizable: ${digest.code} at ${digest.path}` };
  }

  const lines: string[] = [];
  const add = (id: string, items: string[]): string[] => {
    lines.push(...items.map((l) => `${id}: ${l}`));
    return items;
  };

  const validated = validateRulePack(packRead.value);
  const schemaFailures = validated.ok ? [] : validated.errors;
  const schema = summarize("schema", add("schema", schemaFailures));

  // Without a valid pack the other gates cannot run. They fail rather than pass.
  const notRun = ["not run: the pack failed the schema gate"];
  const snap = readGroundTruthSnapshot(appDir);
  let citations: GateResult;
  let groundTruth: GateResult;
  if (!validated.ok) {
    citations = summarize("citations", add("citations", notRun));
    groundTruth = summarize("ground-truth", add("ground-truth", notRun));
  } else {
    citations = summarize("citations", add("citations", verifyCitations(validated.pack, appDir)));
    const check = checkGroundTruthSnapshotAgainstPack(snap, validated.pack);
    groundTruth = groundTruthGateResult(check);
    if (!check.ok) add("ground-truth", check.failures.map(describeFailure));
  }

  return {
    ok: true,
    run: {
      report: { schemaVersion: 1, packDigest: digest.digest, gates: [schema, citations, groundTruth] },
      lines,
      pack: packRead.value,
      lock: snap.lock,
    },
  };
}

export type PrepareAppResult = { ok: true; payload: ApprovalPayload; gateReport: GateReport } | ApprovalFailure;

/**
 * Pre-sign step for `approve`. Recomputes the gates, refuses when any fails (naming each failure),
 * and otherwise returns the payload and the freshly built gate report to write. Writes nothing.
 */
export function prepareApp(appDir: string, approverKeyId: string, approvedAt: string): PrepareAppResult {
  const r = runGates(appDir);
  if (!r.ok) return r;
  const { run } = r;
  if (run.report.gates.some((g) => g.status !== "pass")) {
    return { ok: false, failed: "gates", detail: run.lines.join("\n") };
  }
  const inputs: ApprovalInputs = { pack: run.pack, gateReport: run.report, groundTruthLock: run.lock };
  const prepared = prepareApproval(inputs, approverKeyId, approvedAt);
  return prepared.ok ? { ok: true, payload: prepared.payload, gateReport: run.report } : prepared;
}
