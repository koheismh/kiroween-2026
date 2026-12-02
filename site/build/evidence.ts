// Evidence builder (task 3.2). One Evidence_Entry per citation in the pack, with the quote
// text taken from the pack citation, the URL from the snapshot meta.json, and translation,
// interpretation and unresolved questions from `apps/<app>/web/evidence-text.json` (outside
// `rules/`, so adding text does not change the pack digest).
// The quote check uses `checkCitation` from core, the same normalization as `verifyCitations`.
// It shows that the quote exists in the snapshot. It does not check legal interpretation.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkCitation, type EvidenceEntry, type RulePack } from "@changeling/core";
import { loadSnapshot, type SnapshotLoad } from "@changeling/core/dist/node/snapshots.js";
import { loadPack } from "@changeling/core/dist/node/pack-files.js";
import type { AppRoot } from "./approval.ts";

/** Hand-written text for one citation, keyed by citationId (`<ruleId>@<versionId>#<index>`). */
export interface EvidenceText {
  translation?: string;
  interpretation?: string;
  unresolved?: string[];
}

const PUBLISHERS: [suffix: string, name: string][] = [
  ["cfa.go.jp", "Children and Families Agency (Japan)"],
  ["irs.gov", "Internal Revenue Service (United States)"],
];

/** Publisher name from the host of the original URL. An archive URL wraps the original URL. */
export function publisherFor(url: string): string {
  const wrapped = /^https?:\/\/web\.archive\.org\/web\/[^/]+\/(https?:\/\/.+)$/.exec(url);
  let host: string;
  try {
    host = new URL(wrapped ? wrapped[1]! : url).hostname.toLowerCase();
  } catch {
    return "unknown publisher";
  }
  const hit = PUBLISHERS.find(([s]) => host === s || host.endsWith(`.${s}`));
  return hit ? hit[1] : host;
}

function readText(appDir: string): Record<string, EvidenceText> {
  const file = join(appDir, "web", "evidence-text.json");
  if (!existsSync(file)) return {};
  const parsed = JSON.parse(readFileSync(file, "utf8")) as unknown;
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${file}: expected a JSON object keyed by citation id`);
  }
  return parsed as Record<string, EvidenceText>;
}

function nonEmpty(s: string | undefined): string | null {
  return typeof s === "string" && s.trim() !== "" ? s : null;
}

/**
 * Build the entries for a pack. Throws one Error naming every citation id whose quote is not
 * found in its snapshot (or whose snapshot cannot be loaded).
 */
export function buildEvidenceEntries(pack: RulePack, appDir: string, text: Record<string, EvidenceText>): EvidenceEntry[] {
  const snapshots = new Map<string, SnapshotLoad>();
  const entries: EvidenceEntry[] = [];
  const failures: string[] = [];
  for (const rule of pack.rules) {
    rule.citations.forEach((c, index) => {
      const citationId = `${rule.ruleId}@${rule.versionId}#${index}`;
      const dir = join(appDir, "sources", c.sourceId);
      let loaded = snapshots.get(c.sourceId);
      if (!loaded) {
        loaded = loadSnapshot(dir);
        snapshots.set(c.sourceId, loaded);
      }
      if (!loaded.ok) {
        failures.push(`${citationId}: snapshot ${c.sourceId} ${loaded.code}`);
        return;
      }
      const check = checkCitation(c, loaded.snapshot);
      if (!check.ok) {
        failures.push(`${citationId}: ${check.code}`);
        return;
      }
      const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as { url?: unknown };
      if (typeof meta.url !== "string") {
        failures.push(`${citationId}: meta.json has no url`);
        return;
      }
      const t = text[citationId] ?? {};
      entries.push({
        citationId,
        ruleVersion: `${rule.ruleId}@${rule.versionId}`,
        snapshotId: loaded.snapshot.id,
        sha256: loaded.snapshot.sha256,
        url: meta.url,
        publisher: publisherFor(meta.url),
        quote: c.quote,
        translation: nonEmpty(t.translation),
        interpretation: nonEmpty(t.interpretation),
        unresolved: Array.isArray(t.unresolved) ? [...t.unresolved] : [],
      });
    });
  }
  if (failures.length > 0) throw new Error(`evidence quote check failed:\n  ${failures.join("\n  ")}`);
  return entries;
}

export async function buildEvidence(app: AppRoot): Promise<EvidenceEntry[]> {
  return buildEvidenceEntries(loadPack(app.dir), app.dir, readText(app.dir));
}
