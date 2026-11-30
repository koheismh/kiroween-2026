// Throwaway spike S5 (task 8.1): section diff of the 2025 US standard deduction revision.
// Usage (from the repo root, after `npm run typecheck` has built packages/core/dist):
//   node spikes/s5/diff.ts <original-snapshot-dir> <revised-snapshot-dir> <out-dir>
// Inputs: only the two snapshot directories, loaded through the shared loader (sha256 of original.bin
// checked against meta.json, text re-derived from the bytes). Nothing else is read except the
// TypeScript package version for the tool-version record.
// No clock, no network, no randomness: two runs must give byte-identical files.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, resolve } from "node:path";
import { loadSnapshot } from "../../packages/core/dist/node/snapshots.js";

const [origArg, revArg, outArg] = process.argv.slice(2);
if (!origArg || !revArg || !outArg) {
  console.error("usage: node spikes/s5/diff.ts <original-dir> <revised-dir> <out-dir>");
  process.exit(2);
}
const rel = (p: string): string => relative(process.cwd(), resolve(p)).split("\\").join("/");
const command = `node spikes/s5/diff.ts ${rel(origArg)} ${rel(revArg)} ${rel(outArg)}`;

const sha = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");

// Which sections are diffed. Chosen by key after reading the table of contents of both documents:
// the original Rev. Proc. 2024-40 holds the 2025 standard deduction in 2.15; the revised Rev. Proc. 2025-32
// restates the 2025 amounts in 2.08 (OBBBA section 70102) and 3.01 (table, which removes 2.15(1)).
const SELECT = {
  original: { keys: ["2.15"], docLabel: "Rev. Proc. 2024-40" },
  revised: { keys: ["2.08", "3.01"], docLabel: "Rev. Proc. 2025-32" },
};

// Region anchors: the document body starts at the LAST line equal to `start` (the table of contents has an
// earlier copy) and ends before the LAST line equal to `end`. The revised region stops before
// "SECTION 4. 2026 ADJUSTED ITEMS", so 2026 text never enters the diff input.
const REGION = {
  original: { start: "SECTION 2. 2025 ADJUSTED ITEMS", end: "SECTION 3. EFFECTIVE DATE" },
  revised: { start: "SECTION 2. CHANGES", end: "SECTION 4. 2026 ADJUSTED ITEMS" },
};

interface Section {
  key: string;
  title: string;
  startLine: number; // 1-based, in extracted.txt
  endLine: number; // inclusive
  lines: string[];
}

function loadOrDie(dir: string) {
  const r = loadSnapshot(resolve(dir));
  if (!r.ok) {
    console.error(`snapshot ${dir} failed verification: ${r.code}: ${r.message}`);
    process.exit(1);
  }
  return r.snapshot;
}

function lastIndex(lines: string[], text: string): { index: number; count: number } {
  let index = -1;
  let count = 0;
  lines.forEach((l, i) => {
    if (l.trim() === text) {
      index = i;
      count++;
    }
  });
  if (index < 0) throw new Error(`anchor not found: ${text}`);
  return { index, count };
}

const SEC = /^\s*SECTION (\d+)\.\s*(.*?)\s*$/;
const ITEM = /^\s*\.(\d\d)\s+(.*?)\s*$/;

function splitSections(text: string, anchors: { start: string; end: string }) {
  const lines = text.split("\n");
  const s = lastIndex(lines, anchors.start);
  const e = lastIndex(lines, anchors.end);
  if (e.index <= s.index) throw new Error("region end precedes start");
  const sections: Section[] = [];
  let top = "";
  let cur: Section | null = null;
  const close = (endIdx: number) => {
    if (cur) {
      cur.endLine = endIdx;
      sections.push(cur);
      cur = null;
    }
  };
  for (let i = s.index; i < e.index; i++) {
    const line = lines[i] as string;
    const sm = SEC.exec(line);
    const im = ITEM.exec(line);
    if (sm) {
      close(i);
      top = sm[1] as string;
      cur = { key: top, title: sm[2] as string, startLine: i + 1, endLine: i + 1, lines: [] };
    } else if (im && top) {
      close(i);
      cur = { key: `${top}.${im[1]}`, title: (im[2] as string).slice(0, 80), startLine: i + 1, endLine: i + 1, lines: [] };
    }
    if (cur) cur.lines.push(line);
  }
  close(e.index);
  return { sections, region: { startLine: s.index + 1, endLine: e.index, startAnchorOccurrences: s.count, endAnchorOccurrences: e.count } };
}

type Op = { op: "equal" | "del" | "add"; line: string };

// Line diff on trimmed text (LCS). Verbatim (untrimmed) lines are kept in the output.
function lineDiff(a: string[], b: string[]): Op[] {
  const n = a.length;
  const m = b.length;
  const t = (x: string): string => x.trim();
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i]![j] = t(a[i]!) === t(b[j]!) ? L[i + 1]![j + 1]! + 1 : Math.max(L[i + 1]![j]!, L[i]![j + 1]!);
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (t(a[i]!) === t(b[j]!)) ops.push({ op: "equal", line: b[j++]! }), i++;
    else if (L[i + 1]![j]! >= L[i]![j + 1]!) ops.push({ op: "del", line: a[i++]! });
    else ops.push({ op: "add", line: b[j++]! });
  }
  while (i < n) ops.push({ op: "del", line: a[i++]! });
  while (j < m) ops.push({ op: "add", line: b[j++]! });
  return ops;
}

const origSnap = loadOrDie(origArg);
const revSnap = loadOrDie(revArg);
const orig = splitSections(origSnap.text, REGION.original);
const rev = splitSections(revSnap.text, REGION.revised);

const pick = (all: Section[], keys: string[], label: string): Section[] =>
  keys.map((k) => {
    const s = all.find((x) => x.key === k);
    if (!s) throw new Error(`${label}: section ${k} not found`);
    return s;
  });
const origSel = pick(orig.sections, SELECT.original.keys, "original");
const revSel = pick(rev.sections, SELECT.revised.keys, "revised");

// Sanity checks on the selection (fail loudly rather than diff the wrong text).
const need = (s: Section, re: RegExp) => {
  if (!re.test(s.lines.join("\n"))) throw new Error(`section ${s.key} does not match ${re}`);
};
need(origSel[0]!, /Standard Deduction/);
need(revSel[0]!, /Section 70102 of the OBBBA/);
need(revSel[1]!, /Removal of Section 2\.15\(1\) of Rev\. Proc\. 2024-40/);

const summary = (s: Section) => ({
  key: s.key,
  title: s.title,
  lines: `${s.startLine}-${s.endLine}`,
  textSha256: sha(s.lines.join("\n")),
});
const skip = (all: Section[], keys: string[]) =>
  all.filter((x) => !keys.includes(x.key)).map((x) => ({ key: x.key, title: x.title.slice(0, 60) }));

// Table block of the original 2.15(1): from "(1) In general" up to "(2) Dependent".
const origLines = origSel[0]!.lines;
const iTable = origLines.findIndex((l) => l.trim().startsWith("(1) In general"));
const iNext = origLines.findIndex((l) => l.trim().startsWith("(2) Dependent"));
if (iTable < 0 || iNext < 0) throw new Error("original 2.15(1) block not found");
const origTable = origLines.slice(iTable, iNext);
const origRest = origLines.slice(iNext);

// Pairing: original 2.15(1) <-> revised 3.01 (the revised table that removes 2.15(1)).
const tableOps = lineDiff(origTable, revSel[1]!.lines);
const hunks: { before: string[]; removed: string[]; added: string[] }[] = [];
{
  let k = 0;
  while (k < tableOps.length) {
    if (tableOps[k]!.op === "equal") {
      k++;
      continue;
    }
    const before = k > 0 && tableOps[k - 1]!.op === "equal" ? [tableOps[k - 1]!.line] : [];
    const removed: string[] = [];
    const added: string[] = [];
    while (k < tableOps.length && tableOps[k]!.op !== "equal") {
      (tableOps[k]!.op === "del" ? removed : added).push(tableOps[k]!.line);
      k++;
    }
    hunks.push({ before, removed, added });
  }
}

const readme = JSON.parse(readFileSync(join(process.cwd(), "node_modules", "typescript", "package.json"), "utf8")) as { version: string };

const out = {
  spike: "S5 task 8.1",
  label: "historical replay of published IRS text; not live detection",
  command,
  tools: { node: process.version, typescript: readme.version, loader: "packages/core/dist/node/snapshots.js (loadSnapshot)" },
  snapshots: {
    original: { id: origSnap.id, sha256: origSnap.sha256, document: SELECT.original.docLabel, region: orig.region },
    revised: { id: revSnap.id, sha256: revSnap.sha256, document: SELECT.revised.docLabel, region: rev.region },
  },
  selection: {
    method:
      "Sections split by headings (`SECTION n.` and `.nn` items) inside a region cut from each snapshot by anchor lines. Selected by explicit key after reading both tables of contents: original 2.15 (Standard Deduction); revised 2.08 (OBBBA section 70102) and 3.01 (2025 table that removes 2.15(1)). Each selection is checked by content (see script `need` calls).",
    regionNote: "The revised region ends before 'SECTION 4. 2026 ADJUSTED ITEMS', so no 2026 text is part of the diff input.",
    selected: { original: origSel.map(summary), revised: revSel.map(summary) },
    skippedSections: {
      original: skip(orig.sections, SELECT.original.keys),
      revised: skip(rev.sections, SELECT.revised.keys),
    },
    skippedWithinSelected: [
      {
        key: "2.15(2),(3) of original",
        reason: "Dependent and aged/blind amounts. The selected revised sections do not restate them for 2025, so there is nothing to diff.",
        lines: origRest.map((l) => l.trim()),
      },
    ],
  },
  diffs: [
    {
      id: "D1",
      kind: "changed",
      original: { snapshot: origSnap.id, key: "2.15(1)" },
      revised: { snapshot: revSnap.id, key: "3.01" },
      hunks,
    },
    {
      id: "D2",
      kind: "added",
      original: null,
      revised: { snapshot: revSnap.id, key: "2.08" },
      verbatim: revSel[0]!.lines,
    },
  ],
};

mkdirSync(outArg, { recursive: true });
writeFileSync(join(outArg, "diff.json"), JSON.stringify(out, null, 2) + "\n");

const fence = (ls: string[]): string => "```text\n" + ls.join("\n") + "\n```";
const md: string[] = [];
md.push("# S5 run-1: section diff (US standard deduction, 2025)", "");
md.push("Historical replay of two published IRS documents. Original text, English. Not live detection.", "");
md.push("## Command and tools", "", "```", command, "```", "");
md.push(`- node ${process.version}`, `- typescript ${readme.version}`, "- loader: `loadSnapshot` from `packages/core/dist/node/snapshots.js` (recomputes sha256 of `original.bin`, compares with `meta.json`, re-derives the text)", "");
md.push("## Snapshots", "");
md.push(`- original \`${origSnap.id}\` (${SELECT.original.docLabel}) sha256 \`${origSnap.sha256}\``);
md.push(`- revised \`${revSnap.id}\` (${SELECT.revised.docLabel}) sha256 \`${revSnap.sha256}\``, "");
md.push("## How sections were chosen", "", out.selection.method, "", out.selection.regionNote, "");
md.push(`- original region: extracted.txt lines ${orig.region.startLine}-${orig.region.endLine}; selected key 2.15 (lines ${origSel[0]!.startLine}-${origSel[0]!.endLine}); ${out.selection.skippedSections.original.length} other sections in region skipped`);
md.push(`- revised region: extracted.txt lines ${rev.region.startLine}-${rev.region.endLine}; selected keys 2.08 (lines ${revSel[0]!.startLine}-${revSel[0]!.endLine}) and 3.01 (lines ${revSel[1]!.startLine}-${revSel[1]!.endLine}); ${out.selection.skippedSections.revised.length} other sections in region skipped`);
md.push("- skipped within selected: original 2.15(2) dependent and 2.15(3) aged/blind (not restated in the selected revised sections)");
md.push("- full skipped key lists are in `diff.json`", "");
md.push("## D1 changed: original 2.15(1) vs revised 3.01", "");
hunks.forEach((h, n) => {
  md.push(`### Hunk ${n + 1}`, "");
  if (h.before.length) md.push("Context:", "", fence(h.before), "");
  if (h.removed.length) md.push(`Original (${origSnap.id}):`, "", fence(h.removed), "");
  if (h.added.length) md.push(`Revised (${revSnap.id}):`, "", fence(h.added), "");
});
md.push("## D2 added: revised 2.08 (no counterpart in the original)", "", fence(revSel[0]!.lines), "");
writeFileSync(join(outArg, "diff.md"), md.join("\n") + "\n");
console.log(`wrote ${join(outArg, "diff.json")} and ${join(outArg, "diff.md")}`);
