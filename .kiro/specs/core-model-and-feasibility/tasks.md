# Tasks: Core Model and Feasibility Spikes

Time boxes are hard limits. At the limit, stop, record the result in `docs/spikes/<id>.md`, and report GO, GO-WITH-FALLBACK, or NO-GO. Do not extend a box without approval. Commit and push after each numbered task (see git-workflow steering).

Order: scaffold, then source availability (S2) and Crew feasibility (S4), then the evaluator (S1). The evaluator is not built until S2 and S4 report and the developer decides at Checkpoint 1.

Status as of 2026-11-24 (JST): tasks 1 to 4 done. Checkpoint 1 closed (continue as planned). Task 5 (S1) is done (GO on expressiveness). Next: tasks 6 and 7.

- [x] 1. Scaffold workspace (box: 45 min)
  - [x] 1.1 npm workspace with `packages/core`, TypeScript strict, Vitest, and a `.gitignore` that keeps `.kiro/` tracked and ignores keys and env files
  - [x] 1.2 `docs/decisions.md` and `docs/spikes/` directory
  - [x] 1.3 Git workflow steering
  - [x] 1.4 Install Node.js LTS (v26.13.1, via winget; it was missing). `npm run typecheck` and `npm test` pass on the placeholder module.
  - _Requirements: tech and git-workflow steering_

- [x] 2. S2: Source availability (box: 90 min) - GO, see `docs/spikes/s2.md`
  - [x] 2.1 Script `scripts/snapshot.mjs` that fetches a URL, stores bytes and extracted text, and records URL, final URL, status, content type, timestamp, and SHA-256
  - [x] 2.2 Snapshot the three given sources plus two Wayback captures (JP "before" 2023-12-04 and JP "after" 2024-07-31). Five snapshots are committed under `apps/*/sources/` (about 1.1 MB). `.gitattributes` keeps their bytes unchanged. All five hashes were re-verified after copying.
  - [x] 2.3 JP "before" source identified (Wayback capture of the CFA "å…ç«¥æ‰‹å½“åˆ¶åº¦ã®ã”æ¡ˆå†…" page). Second-source oracles listed as candidates only: the two CFA PDFs and the IRS Form 1040 instructions. None fetched or attested.
  - [x] 2.4 Write `docs/spikes/s2.md` with the verdict
  - [x] 2.5 Check licensing: CFA content is under Public Data License 1.0 with attribution. IRS licence statement not verified.
  - [x] 2.6 **Human:** confirm the five snapshots are the intended documents (approved 2026-11-24)
  - _Requirements: R7 (availability only), R8_

- [x] 3. S4: Crew feasibility (box: 90 min) - GO, see `docs/spikes/s4.md`
  - [x] 3.1 Read the Crew App Kit docs and the locally installed Crew version
  - [x] 3.2 Create a minimal reviewer app (agent `rule-change-reviewer`, skill `rule-change-review`, sample proposal and gate report) in a separate local repository `changeling-crew`. One local commit (`2e291ec`), no remote.
  - [x] 3.3 Install it from a local path with `kirocrew app install` (succeeded)
  - [x] 3.4 Write `docs/spikes/s4.md` with the verdict and the exact install steps
  - [x] 3.5 **Human:** trust `changeling-crew` in Crew Settings (Security, Third-party apps) and start the gateway. Enable was refused until then.
  - [x] 3.6 Run the reviewer on `examples/sample-proposal/`. Expected: `review.md` with the fixed headings and `DO NOT APPROVE`. Record the outcome in `docs/spikes/s4.md`.
  - [x] 3.7 **Human:** create the GitHub repository for the Crew app (done: `koheismh/changeling-crew`; fixes pushed)
  - _Requirements: R8_

- [x] 4. Checkpoint 1 (box: 15 min) - closed 2026-11-24
  - [x] 4.1 Push all results
  - [x] 4.2 **Human:** review the S2 and S4 verdicts
  - [x] 4.3 Decision: continue as planned, no fallbacks

- [x] 5. S1: Expression model and temporal resolution (box: 4 h) - GO, see `docs/spikes/s1.md`
  - [x] 5.1 Zod schema, validation (cycles, overlaps, integer-only), and the initial operator set in `packages/core`
  - [x] 5.2 Evaluator with trace, rounding modes, and unsupported results
  - [x] 5.3 Temporal resolver, tested with the US dual-date example
  - [x] 5.4 Citation check (NFKC, whitespace collapse), tested on Japanese and English quotes including one near-miss that must fail. Test on IRS table rows, which extract one cell per line.
  - [x] 5.5 Encode US 2025 original and revised rules (standard deduction and brackets, single filer). Money in integer cents. Decide `knownFrom` for the original: IRB issue date 2024-11-04 or the 2024-10-22 date in the text, and record it.
  - [x] 5.6 Encode JP pre- and post-reform rules for the supported scope from the 2023-12-04 and 2024-07-31 snapshots. Record `knownFrom` as a snapshot-date upper bound unless the law text is checked.
  - [x] 5.7 `docs/spikes/s1.md` with operators added, fallbacks used, and the verdict
  - [x] 5.8 S1 hardening from review (2026-11-24)
    - [x] 5.8.1 Loader recomputes SHA-256 from `original.bin` and re-derives the text with a shared extractor; stored metadata and text are only compared. `scripts/snapshot.mjs` uses the same extractor. _Requirements: R7.2, R7.4_
    - [x] 5.8.2 Reject dates after the evaluation period via `notAfterPeriod` (code `DATE_AFTER_PERIOD`). JP birth dates use it. Redundant rule guards removed and the JP pack regenerated. _Requirements: R4.3_
    - [x] 5.8.3 Regression tests: tampered text, tampered bytes, forged metadata, missing file, fully rewritten snapshot, fake quote in `extracted.txt`, and a birth date after the period (unit test plus candidate `jp-u7`). _Requirements: R4.3, R7.2, R7.4_  - _Requirements: R1, R2, R3, R4, R7, R8_

- [x] 6. S3: Approval integrity (box: 2 h) - GO, see `docs/spikes/s3.md`; 6.6 done 2026-11-25 (commit 6dd24bc)
  - [x] 6.1 Canonical JSON, digests, Ed25519 sign and verify with `node:crypto`
  - [x] 6.2 Gate report format and the required-gate list declared by the skeleton
  - [x] 6.3 CLI `keygen`, `approve`, `verify`. `approve` and the loader fail when any required gate failed, is missing, or is bound to a different pack digest.
  - [x] 6.4 Tests: tamper detection for pack, gate report, ground-truth lock, and signature; approval refused on failed, missing, and stale gates
  - [x] 6.5 Test WebCrypto Ed25519 verification in a real browser, or choose build-time verification (GO on Edge and Chrome 158, see `docs/spikes/s3.md`)
  - [x] 6.7 Hardening (2026-11-25): trust anchor (`untrusted-key`, `no-trust-anchor`, fail closed), Windows ACL on the key file, 16-character passphrase minimum, key management decisions. See `docs/decisions.md` and `docs/spikes/s3.md`. _Requirements: R5.4, R5.7_
  - [x] 6.6 **Human:** run `keygen` and keep the passphrase private. Runs after 6.7. `keygen` prints the key id. Pin it in `apps/<app>/trust-anchor.json`, review that file in a commit, and record the id out of band (for example a password manager entry).
  - _Requirements: R5, R8_

- [x] 7. Ground-truth protection and hooks (box: 1.5 h; depends on 6) - not started
  - [x] 7.1 `attest` and the ground-truth gate against `ground-truth.lock`
  - [x] 7.2 PreToolUse hook that asks before agent writes to `**/ground-truth/**` and `**/approvals/**`
  - [x] 7.2.1 Fix the ground-truth schema: allow nested array and object facts (integers, strings, booleans, null; no floats) as used by the JP rule pack, and reject empty `expected` outputs. Add regression tests using both apps' input formats (US flat facts, JP array/object facts), including rejection cases. Temp directories or in-memory data only; no real ground truth, no `attest` on real apps.
  - [x] 7.2.2 Verify the PreToolUse hook in a live Kiro session using disposable files only (a `ground-truth/` path, an `approvals/` path, and a `ground-truth-candidates/` control). Delete them afterwards and confirm with `git status`. Record the result in `docs/spikes/s3.md`, including anything not observed.
  - [x] 7.3 **Human:** author and attest at least 3 US and 3 JP examples from official sources. An agent may list candidates in `ground-truth-candidates/`. Done in commit `fe28da4`: 10 JP and 4 US examples. Workflow and limits: `docs/decisions.md` (2026-11-29) and `docs/spikes/s3.md`.
  - [x] 7.4 Evaluate all attested examples against the S1 rule sets and make mismatches fail the ground-truth gate. Scope:
    - Evaluate every example in each app's `ground-truth/` (all 14: 10 JP, 4 US) using its `facts`, `period` and `knowledgeDate`, and compare every key of `expected` with the evaluated output. Do not sample.
    - The gate fails for: a missing output key, an `unsupported` result, an evaluation error, an extra or missing example versus the lock, and any value mismatch. Each failure names the example id and key. Never substitute a best-guess value.
    - The gate result must not depend on the lock alone. A valid lock with a wrong rule output must still fail.
    - Add regression tests (temp directories or in-memory data, never real `ground-truth/`): a valid lock plus a deliberately wrong rule output fails; a missing output key fails; an `unsupported` result fails; an unevaluable example fails; a correct pack passes.
    - Run the real packs against the real attested examples read-only. Record every mismatch in `docs/spikes/s1.md` or `docs/spikes/s3.md` and fix the rule pack or the evaluator, never the attested example. A suspected wrong example is reported to the human, who decides. Agents must not edit `ground-truth/`, its lock, or `approvals/`, and must not run `attest` or `approve`.
    - Record what was not verified, including boundary cases the 14 examples do not cover.
    - Task 7.5 reuses this gate for approval.
  - [x] 7.5 Gate recomputation before approval: `approve` recomputes the schema, citations, and ground-truth gates itself from the pack, source snapshots, and attested ground truth. It must not read or trust a stored `gate-report.json`. The report is an output of that run, bound to the pack digest. `verifyApproval` keeps its stored-report check as tamper evidence only. _Requirements: R5.5, R5.8, R6_
    - The ground-truth gate in `approve` is a fresh call to `checkGroundTruthAgainstPack` (task 7.4) with the pack being approved. It is never skipped, cached, or replaced by a stored result.
    - Lock validation and example evaluation use the same parsed ground-truth snapshot, read once per run. Refactor `checkGroundTruth` and `checkGroundTruthAgainstPack` so the directory is not read twice (no check-then-read gap between the digest that is locked and the examples that are evaluated).
    - `approve` refuses when any of the schema, citation, or ground-truth gates fails, and writes nothing. The failure output names the gate and, for ground truth, the example id and key.
    - Regression tests (temp directories or in-memory data, never real `ground-truth/`, `approvals/`, or `attest`/`approve` on real apps): a hand-written passing `gate-report.json` over a pack that fails the schema gate, the citation gate, or the ground-truth gate (lock failure, value mismatch, `unsupported` result) is not approvable, one test per gate; a forged report is ignored and replaced by the recomputed one; a stale report bound to another pack digest is rejected; a snapshot that changes between lock check and evaluation cannot be observed (the same snapshot object is used for both); a correct pack with no stored report is approvable.
    - Do not run `approve` on the real apps. Task 7.5 is not executed until the developer starts it.
  - _Requirements: R6_

- [x] 8. S5: Agent-drafted proposal from a real diff (box: 2 h; depends on 5, 6, 7) - not started. Not executed until the developer starts it.
  - Scope: the 2025 US standard deduction revision only. Original snapshot `us-irb-2024-45` (Rev. Proc. 2024-40, single filer $15,000) and revised snapshot `us-irb-2025-45` (Rev. Proc. 2025-32 section 2 / OBBBA section 70102, single filer $15,750). Do not use 2026 tax-year amounts, even though the revised snapshot also contains them. Anything about 2026 is out of scope and is not reported as a finding.
  - Independence: the agent must not see the existing revised rule. The repo pack (`apps/us-tax-estimator/rules/pack.json`) already holds the $15,750 version, `ground-truth/` and `ground-truth-candidates/` hold expected values, and `docs/spikes/s1.md` describes the revision. The agent receives only: the section diff, a baseline pack, the pack schema, and the proposal format. The baseline pack is derived mechanically from the repo pack by dropping every version with `knownFrom` after the original snapshot's publication date (script committed, output hash recorded). Record which files the agent read (tool-call list) and flag any read of a forbidden path as a contaminated run.
  - Evidence rule: every artifact below is committed as produced, before any edit, and later edits are separate commits so `git diff <unedited-commit>..HEAD` reproduces the human changes. Nothing is rewritten or re-run silently; a re-run gets a new numbered directory.
  - Failure labels: each recorded failure is tagged `genuine` (the agent's proposal or a gate was wrong, or a tool broke) or `deliberate negative test` (a case built to prove a gate refuses, for example a proposal with a wrong value or a mangled quote). Negative tests use temp copies and a labelled fixture, never the agent's real proposal files, and are never counted as a verdict on the agent.
  - [x] 8.1 Section diff between the original and revised US snapshots
    - A committed script (`spikes/s5/diff.ts`, throwaway) takes the two snapshot directories, verifies each against its `meta.json` sha256 through the shared loader, splits the extracted text into sections, and writes `spikes/s5/run-1/diff.json` and `diff.md`. Output includes both sha256 values, section keys, and the verbatim changed passages in the original English. Restrict the diff input to the standard-deduction sections (`.08` OBBBA section 70102 and the section 3 table for 2025); record how the sections were chosen and any section skipped.
    - Record the exact command line and the tool versions. Running the script twice must give byte-identical output (verify and record).
  - [x] 8.2 A Kiro agent drafts a proposal. Record the prompt and the unedited output.
    - Save the exact prompt text the agent received as `spikes/s5/run-1/prompt.md`, with the list of context files and their sha256. Run the agent in a fresh session, as a distinct agent invocation, with no pack, ground-truth or spec-note context beyond the allowed inputs.
    - Proposal format: a candidate `pack.json` (complete, schema-valid) and `notes.md` listing each change with the verbatim quote and its snapshot id. Written to `apps/us-tax-estimator/proposals/s5-run-1/`. The agent does not add or change ground truth and does not touch `ground-truth/`, `approvals/` or the real `rules/pack.json`.
    - Commit the agent's output unedited as its own commit and record the commit hash in `docs/spikes/s5.md`. Also save the agent's final chat response verbatim as `spikes/s5/run-1/agent-response.md`.
  - [x] 8.3 Run all required gates. Record every failure.
    - Build a temp app directory (candidate pack, both source snapshots, the real attested `ground-truth/` read-only copy) and run `runGates` on it with the shared code. Do not run `approve`, `attest` or `verify` on the real app and do not write to `approvals/`.
    - Save each report verbatim as `spikes/s5/run-1/gate-report-<n>.json` with the pack digest, the command, and the exit status. Keep passing and failing runs.
    - Retain full gate diagnostics, not summaries: for every gate run save the complete raw stdout, stderr and exit code, the structured gate report JSON, and every individual diagnostic, unedited, under `spikes/s5/run-1/gates/`. Commit them as produced, before any proposal fix, and link them from `docs/spikes/s5.md`.
    - Gate failures are reported under the label above. If the unedited proposal fails, record each failing gate, example id and key, and do not fix it silently. A suspected wrong attested example is reported to the human and is never edited.
    - Record what the gates do not show: the citation gate proves a quote exists in a snapshot, not that the legal reading is right, and 4 US examples do not cover brackets above the first or the exact deduction boundary.
    - Result (done, commits d4e8b90 and cfba6b0): run 1 on the unedited proposal fails the citations gate (4 genuine QUOTE_NOT_FOUND diagnostics on baseline versions standardDeductionCents@2025-original and incomeTaxCents@2025, caused by an en dash corrupted to mojibake in a PowerShell read); schema and ground-truth pass. Run 2 is the baseline control (deliberate negative test; US-02 and US-04 fail as expected). The original proposal and runs 1 and 2 stay as failed evidence and are never overwritten.
  - [x] 8.4 List any human edits in `docs/spikes/s5.md`
    - `docs/spikes/s5.md` holds: the verdict (S5 pass, partial, or fallback "Kiro drafts, human edits"), the commit hashes for diff, prompt, unedited proposal, each gate report, each human edit (with `git diff` command), failures labelled genuine or deliberate negative test, files the agent read, and what was not verified.
    - If the agent output needed any edit to pass, S5 is not a pass for the unedited proposal. State this plainly.
    - Human-directed, agent-executed repair (planned, not yet executed): the human directed it, the agent executes it. Restore only the four corrupted baseline citation quotes (the two on standardDeductionCents@2025-original and the two on incomeTaxCents@2025) to byte-identical text from the baseline pack / snapshot. Change nothing else: not the agent's new revised version, values, dates, or knownFrom.
    - Write the result to a separate corrected candidate (for example pps/us-tax-estimator/proposals/s5-run-1-corrected/). Never modify the original proposal in proposals/s5-run-1/ or the run 1 and 2 gate evidence. Commit the corrected candidate as its own commit so git diff against the unedited-proposal commit shows exactly the four quote changes.
    - Use explicit UTF-8 handling (read and write with an explicit UTF-8 encoding without BOM, no PowerShell default-encoding pipelines). Verify the restored quotes byte-for-byte against the baseline pack and the snapshot, and record the method.
    - Rerun all gates on the corrected candidate as run 3, with the same temp-app method as 8.3 (no approve, attest or verify on the real app; no writes to pprovals/ or ground-truth/). Save raw outputs under spikes/s5/run-1/gates/run-3/ and gate-report-3.json, committed as produced. Record the exact changes (diff) and the run 3 results, whether pass or fail.
    - Record the original proposal as FAILED in docs/spikes/s5.md even if the corrected candidate passes. The verdict must not count run 3 as a pass for the unedited proposal.
    - Open review question (unresolved, do not resolve here): the agent's inferred knownFrom date for standardDeductionCents@2025-revised-obbba. List it under what was not verified and leave it for human review.
    - Describe the repair as human-directed and agent-executed in the record. Do not describe it as an agent self-correction.
    - Result (done, commits 4b7fe08 and 9448ff1): four quotes restored, run 3 passes all gates. Verdict: partial, fallback "Kiro drafts, human edits". The unedited proposal stays FAILED. See Entry 5 in docs/spikes/s5.md.
  - [x] 8.5 Later, before the Crew reviewer reads real reports: align the Crew `rule-change-review` skill with `GateReport`, using the three real S5 reports and their matching packs. Not started. Do not execute until the developer starts it.
    - Format: `GateReportSchema` and `REQUIRED_GATES` in `packages/core/src/gates.ts` (`schemaVersion: 1`, `packDigest`, `gates[{id, status: "pass"|"fail", message?}]`). There is no `missing` status; a missing gate is an absent entry. Crew changes to match core. Crew does not reimplement `checkGateReport`, Zod schemas, or digest code. Resolves the open finding in `docs/decisions.md` (2026-11-25).
    - Core side (this repo):
      - Add one small script, `spikes/s5/prepare-crew-fixtures.ts`, that for each run reads the pack, computes `canonicalDigest` from `packages/core/src/node/signing.ts`, runs `checkGateReport` on the bare report, and writes `spikes/s5/crew-fixtures/manifest.json`. Run 1: `apps/us-tax-estimator/proposals/s5-run-1/pack.json` with `spikes/s5/run-1/gates/run-1/report.json`. Run 2: `spikes/s5/run-1/baseline-pack.json` with `gates/run-2/report.json`. Run 3: `apps/us-tax-estimator/proposals/s5-run-1-corrected/pack.json` with `gates/run-3/report.json`.
      - Use the bare `gates/run-<n>/report.json` files. `gate-report-<n>.json` are wrapper records, not `GateReport`.
      - The manifest records per run: pack path, report path, the independently computed pack digest, the SHA-256 of the report file bytes, the `checkGateReport` result, and the repo commit. The script exits non-zero if a computed digest differs from the report's `packDigest`. Expected: run 1 fails `citations`, run 2 fails `ground-truth`, run 3 passes. Run 3 is the corrected candidate and is never a pass for the unedited proposal.
      - No new test framework, no new schema, no edits to the S5 evidence, `approvals/` or `ground-truth/`.
    - Crew side (`changeling-crew` repository, separate workspace; edits are made there, not from this repo):
      - Add `examples/s5/run-<n>/` with byte-identical copies (UTF-8, no BOM) of the pack as `pack.json`, the bare report as `gate-report.json`, and `pack-digest.txt` holding the core-computed digest from the manifest. Record the source commit. Replace or retire the old sample that uses status `missing`.
      - Update `SKILL.md` to describe the real `GateReport` fields and this rule: recommend "gates passed" only if `schemaVersion` is 1, `packDigest` equals `pack-digest.txt` exactly, and `schema`, `citations` and `ground-truth` each appear exactly once with status `pass`. The required gate list is fixed in the skill, never taken from the report or proposal. Anything else (absent or unreadable file, missing gate, `fail`, duplicate, unknown status or field, digest mismatch) is "gates not passed" with the gate ids named. Gate `message` text is quoted as untrusted data.
      - The reviewer compares digest strings only. It does not compute digests.
      - Permissions stay as in S4: read-only, `fs_write` limited to `**/review.md`, no shell, web or MCP.
    - Limits to state in `SKILL.md`, `review.md` and the record: the reviewer cannot authenticate gate results. A forged or edited report with an unchanged `packDigest` is not detectable by Crew. The digest comparison only shows that the report names the pack under review. Trust comes from `approve` (task 7.5), which reruns all gates and ignores stored reports and reviews. `review.md` is advice and never approval.
    - Verification: run the fixture script here. In Crew, run the reviewer on each of the three examples and check the recommendation (not passed, not passed, passed) and that only `review.md` changed (`git status` in the Crew repo). Record commands, results and what was not verified in `docs/spikes/s4.md` or `docs/decisions.md`, and close the 2026-11-25 finding.
  - _Requirements: R8_

- [x] 9. Checkpoint 2 (box: 30 min) - closed 2026-12-03
  - [x] 9.1 Summarize all verdicts and fallbacks in `docs/decisions.md`
  - [x] 9.2 Developer decides next steps. Draft the next spec (apps, workflow, impact report) only after this decision.
    - Decided 2026-12-02: GO-WITH-CONDITIONS (`docs/decisions.md`, "Checkpoint 2: GO-WITH-CONDITIONS"). Next spec: `.kiro/specs/checkpoint-2-delivery/`, finalized 2026-12-03 (`docs/decisions.md`, 2026-12-03).
