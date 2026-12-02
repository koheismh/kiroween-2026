// Impact data for the site build (task 3.3). Reads impact-pairs.json and one ground-truth
// snapshot (library read, never written), checks the lock, builds the report with
// buildImpactReport, then recomputes every row with a separate loop over evaluate.
// Any problem throws ImpactBuildError, which fails the build. No clock, network, or randomness.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildImpactReport,
  describeFailure,
  evaluate,
  GroundTruthExampleSchema,
  validateRulePack,
  type GroundTruthExample,
  type ImpactFailure,
  type ImpactPairInput,
  type ImpactReport,
  type ImpactSide,
  type OutputMeta,
} from "@changeling/core";
import { checkGroundTruthSnapshot, readGroundTruthSnapshot } from "@changeling/core/dist/node/groundtruth-files.js";
import type { AppRoot } from "./approval.ts";

export class ImpactBuildError extends Error {
  readonly problems: string[];

  constructor(message: string, problems: string[]) {
    super(`${message}: ${problems.join("; ")}`);
    this.problems = problems;
    this.name = "ImpactBuildError";
  }
}

interface PairFileEntry {
  id: string;
  title: string;
  before: string;
  after: string;
}

function readJsonFile(path: string): unknown {
  if (!existsSync(path)) throw new ImpactBuildError("impact data", [`missing file ${path}`]);
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch {
    throw new ImpactBuildError("impact data", [`unparseable JSON in ${path}`]);
  }
}

function parsePairFile(raw: unknown): PairFileEntry[] {
  if (!Array.isArray(raw)) throw new ImpactBuildError("impact-pairs.json", ["expected an array"]);
  const problems: string[] = [];
  const seen = new Set<string>();
  const out: PairFileEntry[] = [];
  raw.forEach((e: unknown, i) => {
    const o = e as Record<string, unknown> | null;
    const ok =
      o !== null &&
      typeof o === "object" &&
      ["id", "title", "before", "after"].every((k) => typeof o[k] === "string" && (o[k] as string).length > 0);
    if (!ok) {
      problems.push(`entry ${i}: needs non-empty string id, title, before, after`);
      return;
    }
    const entry = o as unknown as PairFileEntry;
    if (seen.has(entry.id)) problems.push(`duplicate pair id ${entry.id}`);
    seen.add(entry.id);
    out.push({ id: entry.id, title: entry.title, before: entry.before, after: entry.after });
  });
  if (problems.length > 0) throw new ImpactBuildError("impact-pairs.json", problems);
  return out;
}

function describeImpactFailure(f: ImpactFailure): string {
  switch (f.kind) {
    case "facts-differ":
      return `pair ${f.pairId}: the two examples have different facts`;
    case "unsupported":
      return `pair ${f.pairId} (${f.side}): unsupported (${f.reasons.join(", ")})`;
    case "value-mismatch":
      return `pair ${f.pairId} (${f.side}): ${f.output} expected ${String(f.expected)}, evaluated ${String(f.actual)}`;
    case "non-integer-output":
      return `pair ${f.pairId}: output ${f.output} is not an integer`;
  }
}

function toSide(ex: GroundTruthExample): ImpactSide {
  return {
    exampleId: ex.id,
    sourceId: ex.sourceId,
    locator: ex.locator,
    attester: ex.attester,
    period: ex.period,
    knowledgeDate: ex.knowledgeDate,
    facts: ex.facts,
    expected: ex.expected,
  };
}

/** Build the impact report for one app directory. Throws ImpactBuildError on any failure. */
export function buildImpactData(appDir: string): ImpactReport {
  const packValidation = validateRulePack(readJsonFile(join(appDir, "rules", "pack.json")));
  if (!packValidation.ok) throw new ImpactBuildError("rule pack", ["pack failed schema validation"]);
  const pack = packValidation.pack;

  const pairFile = parsePairFile(readJsonFile(join(appDir, "impact-pairs.json")));
  const outputs = readJsonFile(join(appDir, "outputs.json")) as Record<string, OutputMeta>;

  // One read; the lock check and the examples used below come from the same snapshot.
  const snap = readGroundTruthSnapshot(appDir);
  const lock = checkGroundTruthSnapshot(snap);
  if (!lock.ok) {
    throw new ImpactBuildError("ground-truth lock check failed", lock.failures.map(describeFailure));
  }
  const byId = new Map<string, GroundTruthExample>();
  for (const value of Object.values(snap.examples)) {
    const parsed = GroundTruthExampleSchema.safeParse(value);
    if (parsed.success) byId.set(parsed.data.id, parsed.data);
  }

  const problems: string[] = [];
  const pairs: ImpactPairInput[] = [];
  for (const p of pairFile) {
    const before = byId.get(p.before);
    const after = byId.get(p.after);
    if (!before) problems.push(`pair ${p.id}: example ${p.before} is not in the locked ground-truth set`);
    if (!after) problems.push(`pair ${p.id}: example ${p.after} is not in the locked ground-truth set`);
    if (before && after) pairs.push({ id: p.id, title: p.title, before: toSide(before), after: toSide(after) });
  }
  if (problems.length > 0) throw new ImpactBuildError("invalid impact pairs", problems);

  const built = buildImpactReport(pack, pairs);
  if (!built.ok) throw new ImpactBuildError("impact report failed", built.failures.map(describeImpactFailure));
  const report = built.report;

  // Every compared output key needs display metadata.
  const missingMeta = [...new Set(report.rows.map((r) => r.output))].filter(
    (k) => !Object.prototype.hasOwnProperty.call(outputs, k),
  );
  if (missingMeta.length > 0) {
    throw new ImpactBuildError("outputs.json", missingMeta.map((k) => `no Output_Metadata for output key ${k}`));
  }

  // Independent recomputation: a separate loop straight over evaluate.
  const diffs: string[] = [];
  const pairById = new Map(pairs.map((p) => [p.id, p]));
  for (const row of report.rows) {
    const pair = pairById.get(row.pairId);
    if (!pair) {
      diffs.push(`row for unknown pair ${row.pairId}`);
      continue;
    }
    const values: number[] = [];
    for (const side of [pair.before, pair.after]) {
      const res = evaluate(pack, {
        facts: side.facts,
        period: side.period,
        knowledgeDate: side.knowledgeDate,
        outputs: [row.output],
      });
      const v = res.kind === "ok" ? res.values[row.output] : undefined;
      if (typeof v !== "number") {
        diffs.push(`pair ${row.pairId}: recomputation of ${row.output} on ${side.exampleId} gave no number`);
        break;
      }
      values.push(v);
    }
    if (values.length === 2) {
      const [bv, av] = values as [number, number];
      if (bv !== row.before || av !== row.after || av - bv !== row.delta) {
        diffs.push(`pair ${row.pairId}: ${row.output} report ${row.before}->${row.after}, recomputed ${bv}->${av}`);
      }
    }
  }
  if (diffs.length > 0) throw new ImpactBuildError("impact recomputation differs", diffs);

  return report;
}

export async function buildImpact(app: AppRoot): Promise<ImpactReport> {
  return buildImpactData(app.dir);
}
