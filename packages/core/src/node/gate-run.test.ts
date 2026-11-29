// Task 7.5: `approve` recomputes the gates and never trusts a stored gate-report.json.
// Temp directories only. No real apps, ground-truth/, approvals/, attest, or approve.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REQUIRED_GATES, type GateReport } from "../gates.js";
import { validateRulePack } from "../model.js";
import { appPath, verifyApp } from "./approval-files.js";
import { runCli, type CliIo } from "./cli.js";
import { prepareApp, runGates } from "./gate-run.js";
import { checkGroundTruthSnapshotAgainstPack, groundTruthDir, readGroundTruthSnapshot } from "./groundtruth-files.js";
import { canonicalDigest } from "./signing.js";
import { buildApp, makeExample, makePackJson, writeJsonFile } from "./test-app.js";

let root: string;
let app: string;
let keyPath: string;
let out: string[];
let err: string[];
const PASS = "correct horse battery";

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "changeling-gaterun-"));
  app = join(root, "app");
  keyPath = join(root, "keys", "approver.key");
  out = [];
  err = [];
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function io(): CliIo {
  return {
    out: (l) => out.push(l),
    err: (l) => err.push(l),
    env: { CHANGELING_PASSPHRASE: PASS },
    home: root,
    today: () => "2025-01-02",
    restrictFile: () => ({ ok: true }),
    promptSecret: () => Promise.reject(new Error("no prompt in tests")),
  };
}

async function keygen(): Promise<void> {
  expect(await runCli(["keygen", "--app", app, "--key", keyPath], io())).toBe(0);
  const id = /key id: ([0-9a-f]{64})/.exec(out.join("\n"))?.[1];
  writeJsonFile(appPath(app, "trustAnchor"), { schemaVersion: 1, approverKeyId: id });
}

function digestOf(path: string): string {
  const d = canonicalDigest(JSON.parse(readFileSync(path, "utf8")));
  if (!d.ok) throw new Error("digest");
  return d.digest;
}

/** A hand-written report that claims every gate passed, bound to the pack on disk. */
function forgePassingReport(message = "FORGED"): GateReport {
  const report: GateReport = {
    schemaVersion: 1,
    packDigest: digestOf(appPath(app, "pack")),
    gates: REQUIRED_GATES.map((id) => ({ id, status: "pass" as const, message })),
  };
  writeJsonFile(appPath(app, "gateReport"), report);
  return report;
}

const storedReportText = () => readFileSync(appPath(app, "gateReport"), "utf8");

describe("prepareApp recomputes the gates", () => {
  it("approves a correct pack with no stored report, and writes nothing", () => {
    buildApp(app);
    expect(existsSync(appPath(app, "gateReport"))).toBe(false);
    const r = prepareApp(app, "k".repeat(64), "2025-01-03");
    expect(r).toMatchObject({ ok: true });
    if (r.ok) {
      expect(r.gateReport.packDigest).toBe(digestOf(appPath(app, "pack")));
      expect(r.gateReport.gates.map((g) => [g.id, g.status])).toEqual(REQUIRED_GATES.map((id) => [id, "pass"]));
    }
    expect(existsSync(appPath(app, "gateReport"))).toBe(false);
    expect(existsSync(appPath(app, "record"))).toBe(false);
  });

  const cases: [string, () => void, string, string][] = [
    ["schema", () => buildApp(app, { pack: makePackJson({ badSchema: true }) }), "schema", "schema: "],
    [
      "citations",
      () => buildApp(app, { pack: makePackJson({ quote: "text that is not in the source" }) }),
      "citations",
      "citations: tax@1: QUOTE_NOT_FOUND",
    ],
    [
      "ground-truth (lock failure)",
      () => {
        buildApp(app);
        writeJsonFile(join(groundTruthDir(app), "a.json"), makeExample("a", { facts: { wages: 101 } }));
      },
      "ground-truth",
      "ground-truth: example modified since attest: a.json",
    ],
    [
      "ground-truth (value mismatch)",
      () => buildApp(app, { pack: makePackJson({ taxAdd: 11 }) }),
      "ground-truth",
      "ground-truth: example a: key tax expected 110, rule pack gave 111",
    ],
    [
      "ground-truth (unsupported result)",
      () => buildApp(app, { example: makeExample("a", { facts: { wages: 5000000 } }) }),
      "ground-truth",
      "ground-truth: example a: evaluation returned unsupported (FACT_OUT_OF_SCOPE(wages))",
    ],
  ];

  for (const [name, build, gate, line] of cases) {
    it(`a passing hand-written report does not make a ${name} failure approvable`, () => {
      build();
      forgePassingReport();
      const before = storedReportText();
      const r = prepareApp(app, "k".repeat(64), "2025-01-03");
      expect(r).toMatchObject({ ok: false, failed: "gates" });
      if (!r.ok) expect(r.detail).toContain(line);
      const run = runGates(app);
      expect(run.ok && run.run.report.gates.find((g) => g.id === gate)?.status).toBe("fail");
      expect(storedReportText()).toBe(before); // nothing written
      expect(existsSync(appPath(app, "record"))).toBe(false);
    });
  }

  it("fails citations and ground truth, not passes them, when the pack fails the schema gate", () => {
    buildApp(app, { pack: makePackJson({ badSchema: true }) });
    const run = runGates(app);
    expect(run.ok && run.run.report.gates.map((g) => g.status)).toEqual(["fail", "fail", "fail"]);
  });

  it("refuses a stale report bound to another pack digest, and ignores it for a correct pack", () => {
    buildApp(app, { pack: makePackJson({ quote: "text that is not in the source" }) });
    writeJsonFile(appPath(app, "gateReport"), { ...forgePassingReport(), packDigest: "0".repeat(64) });
    expect(prepareApp(app, "k".repeat(64), "2025-01-03")).toMatchObject({ ok: false, failed: "gates" });
    // Same stale report over a correct pack: the stored report is not read, the fresh one is bound to the pack.
    buildApp(app);
    writeJsonFile(appPath(app, "gateReport"), { ...forgePassingReport(), packDigest: "0".repeat(64) });
    const r = prepareApp(app, "k".repeat(64), "2025-01-03");
    expect(r.ok && r.gateReport.packDigest).toBe(digestOf(appPath(app, "pack")));
  });

  it("an unparseable stored report is not read at all", () => {
    buildApp(app);
    writeFileSync(appPath(app, "gateReport"), "{ not json");
    expect(prepareApp(app, "k".repeat(64), "2025-01-03")).toMatchObject({ ok: true });
  });
});

describe("one ground-truth snapshot per run", () => {
  it("lock check and evaluation use the same snapshot; later disk changes are not observed", () => {
    buildApp(app);
    const pack = validateRulePack(makePackJson());
    if (!pack.ok) throw new Error("fixture");
    const snap = readGroundTruthSnapshot(app);
    const first = checkGroundTruthSnapshotAgainstPack(snap, pack.pack);
    expect(first).toEqual({ ok: true });
    // The directory changes after the read: a wrong expected value and a lock mismatch.
    writeJsonFile(join(groundTruthDir(app), "a.json"), makeExample("a", { expected: { tax: 999, flag: true } }));
    writeJsonFile(join(groundTruthDir(app), "b.json"), makeExample("b"));
    expect(checkGroundTruthSnapshotAgainstPack(snap, pack.pack)).toEqual({ ok: true });
    // A fresh read sees the change.
    expect(checkGroundTruthSnapshotAgainstPack(readGroundTruthSnapshot(app), pack.pack)).toMatchObject({ ok: false });
  });
});

describe("approve (CLI) replaces any stored report with the recomputed one", () => {
  it("ignores a forged passing report, writes the recomputed one, and verify passes", async () => {
    buildApp(app);
    const forged = forgePassingReport();
    await keygen();
    expect(await runCli(["approve", "--app", app, "--key", keyPath, "--at", "2025-01-03"], io())).toBe(0);
    const written = JSON.parse(storedReportText()) as GateReport;
    expect(written).not.toEqual(forged);
    expect(storedReportText()).not.toContain("FORGED");
    expect(written.packDigest).toBe(digestOf(appPath(app, "pack")));
    expect(verifyApp(app)).toMatchObject({ ok: true });
  });

  it("approves with no stored report and creates it", async () => {
    buildApp(app);
    await keygen();
    expect(await runCli(["approve", "--app", app, "--key", keyPath], io())).toBe(0);
    expect(existsSync(appPath(app, "gateReport"))).toBe(true);
    expect(verifyApp(app)).toMatchObject({ ok: true });
  });

  it("refuses a value mismatch under a forged report, naming gate, example, and key, and writes nothing", async () => {
    buildApp(app, { pack: makePackJson({ taxAdd: 11 }) });
    forgePassingReport();
    const before = storedReportText();
    await keygen();
    expect(await runCli(["approve", "--app", app, "--key", keyPath], io())).toBe(1);
    expect(err.join("\n")).toContain("ground-truth: example a: key tax");
    expect(storedReportText()).toBe(before);
    expect(existsSync(appPath(app, "record"))).toBe(false);
  });

  it("verify keeps the stored-report check as tamper evidence (stale report after approval)", async () => {
    buildApp(app);
    await keygen();
    expect(await runCli(["approve", "--app", app, "--key", keyPath], io())).toBe(0);
    writeJsonFile(appPath(app, "gateReport"), { ...forgePassingReport(), packDigest: "0".repeat(64) });
    expect(verifyApp(app)).toMatchObject({ ok: false, failed: "gate-digest" });
  });
});
