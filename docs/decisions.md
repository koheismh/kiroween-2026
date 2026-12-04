# Decision Log

Short entries. Newest last. Format: date, decision, reason, consequence.

## 2026-11-24: Environment
- Node.js LTS (v26.13.1) was not installed. Installed with `winget install OpenJS.NodeJS.LTS`.
- Crew app lives in a separate repository (`changeling-crew`, provisional). This repository defines only the file formats it consumes and produces.

## 2026-11-24: S2 and S4 results
- S2 GO. JP replay pair: Wayback 2023-12-04 (before) and 2024-07-31 (after). US pair: IRB 2024-45 and IRB 2025-45. JP `knownFrom` is bounded by snapshot dates until the law text is checked. See docs/spikes/s2.md.
- S4 partial. App installs from a local path. Enabling needs a human trust grant and the reviewer has not run yet. The reviewer cannot be sandboxed to one file, so integrity relies on gates and signatures, not on the reviewer. See docs/spikes/s4.md.
- Crew app repo is local only (`changeling-crew`). The GitHub CLI is not installed, so the remote must be created by the developer.
- US money is integer cents because IRS tables contain cents.


## 2026-11-24: Reviewer agent configuration (design change)
- Replaced `tools: [@kirocrew-core]` with `fs_read` and `fs_write` restricted to `**/review.md` (auto-approve scope), no shell, web, or MCP. The first config had no file tools. See docs/spikes/s4.md entry 2.
- Proposal format must reference repo-relative snapshot paths so the reviewer can check quotes and dates.
- Crew reinstall revokes the per-app trust grant. Prefer the dashboard update action over uninstall and install.
- Integrity is still carried by gates and signed approval, not by the reviewer.
- Added steering `records.md`: significant failures, findings, design changes, and verification results are recorded concisely and committed at checkpoints.


## 2026-11-24: Checkpoint 1 closed
- Decision: continue as planned. S2 GO (sources approved by the developer). S4 GO (Crew reviewer verified through Crew). No fallbacks applied.
- Design addition (from the Crew review): rule versions carry `knownFromBasis` (`enactment`, `publication`, `snapshot-upper-bound`). Added to the S1 schema.
- Crew remains outside the runtime; its reviews are advice, not gates.


## 2026-11-24: S1 result
- S1 GO on expressiveness. One operator added (`period`). No fallback. Correctness is unchecked until the human attests ground truth (task 7.3). See docs/spikes/s1.md.
- Old rule versions are open-ended. A newer version supersedes them only from its `knownFrom`. This makes replay before a reform was known return the old rules.
- Boundary cases the sources do not settle (April 1 births, twins, age-3 boundary month) are excluded by scope or listed as unverified. They are not guessed.
- Weakness to disclose: nested JSON rules are hard to read in review and needed a generator script.


## 2026-11-24: S1 hardening
- Snapshot loading no longer trusts `meta.json` or `extracted.txt`: hash is recomputed, text is re-derived with a shared extractor. See docs/spikes/s1.md entry 2.
- Inputs that a rule would otherwise ignore silently (birth date after the period) are rejected by scope with `DATE_AFTER_PERIOD`.


## 2026-11-25: Approver trust anchor, key management, key file protection
- Finding: `verifyApproval` trusted `approvals/approver.pub` from the repo, so a self-consistent key swap with a valid re-sign passed. Decision: the key id must equal a trust anchor (`apps/<app>/trust-anchor.json`, outside `approvals/`, and/or an out-of-band id via `--trust-key-id`, `CHANGELING_TRUSTED_KEY_ID`, or a web build constant). Failures: `untrusted-key`, and `no-trust-anchor` when none is configured (fail closed). Threat model: design.md "Trust anchor and threat model" and README.
- Decision: one approver key for both apps, one anchor file per app. Private key outside the repo, backed up offline. Rotation or revocation is a new reviewed anchor commit plus re-running `approve`.
- Finding: Node exports the encrypted key with PBKDF2 at 2048 iterations. Node cannot change it. Mitigation: 16-character passphrase minimum. Open: a scrypt wrapper if stronger protection is wanted. `mode: 0o600` is a no-op on NTFS, so `keygen` applies an `icacls` ACL and refuses if it fails. Measurements: docs/spikes/s3.md.
- Task 7.5 added: `approve` recomputes gates itself and ignores stored reports.

## 2026-11-25: Gate report format vs the Crew sample (open, for integration)
- Status: CLOSED 2026-12-01 (task 8.5). Crew changed to match core `GateReport`. See the entry "Crew reviewer aligned with GateReport (task 8.5)" below. Original finding kept as written:
- Fact: no Crew gate-report format is specified in this repo's spec, design, steering, or docs. design.md only says Crew "reads proposal and gate-report files". The only evidence is `docs/spikes/s4.md`, which says the Crew sample `gate-report.json` has the required gate `ground-truth` with status `missing`.
- Difference (from that evidence): the implemented `GateReport` (`packages/core/src/gates.ts`, `schemaVersion: 1`, `packDigest`, `gates[{id, status: "pass"|"fail", message?}]`, strict) has no `missing` status. A missing gate is an absent entry, and the strict schema rejects a `missing` status as malformed.
- Not verified: the sample file itself lives in the separate `changeling-crew` repository, outside this workspace, and was not read. Whether it has `schemaVersion` or `packDigest`, and its field names, are unknown. No format is invented here.
- Next: task 8a in tasks.md. When integrating, read the sample, then change one side (preferably the sample, since the skeleton format is enforced by the loader) and record it.
## 2026-11-25: Ground-truth lock and gate (task 7.1)
- Decision: `ground-truth/ground-truth.lock` is `{schemaVersion:1, files:{<name>: sha256 of canonical example JSON}}`. Canonical digests make formatting-only edits (whitespace, key order, line endings) neutral. Every other entry in `ground-truth/` (non-JSON file, subdirectory) is flagged, so nothing can be added unlocked. `attest` refuses invalid examples, duplicate ids, floats, and an empty directory. The gate only reads `ground-truth/`, never `ground-truth-candidates/`.
- Not done here: the gate checks integrity only. Running the rule pack against the examples is task 7.4/7.5.
- Finding (unverified cause): `acl.test.ts` timed out at 5000 ms once in a full `npm test` run (about 73 s, machine under load, `icacls` call) and passed when run alone. Treat as flaky under load. Not changed.

## 2026-11-26: Out-of-band fix attempt failed (before task 7.3)
- Event: a request to fix the ground-truth schema (array/object facts, empty `expected`) and verify the hook live was not a spec task. `spec-task-execution` refused it because it only runs staged tasks. The fallback `kirocrew-worker` timed out after 3600000 ms with no result.
- Verified: afterwards `git status` showed no changes (HEAD `4139ace`, in sync with origin) and no stray test files.
- Decision: track the work as tasks 7.2a (schema fix and regression tests) and 7.2b (live hook verification), run individually before 7.3. Status: open.

## 2026-11-26: Task tools accept numeric-only task IDs

- Finding: `task_get` and `task_update` returned "not found" for IDs with a letter suffix (`7.2a`, `7.2b`, `8a`). Verified: both calls failed on 7.2a. The status `[~]` on 7.2a was left by the failed out-of-band attempt and is reset to `[ ]`.
- Decision: renamed 7.2a to 7.2.1, 7.2b to 7.2.2, and 8a to 8.5 (under task 8). Use numeric-only IDs (`N`, `N.M`, `N.M.K`) from now on.
- Verification: `task_get` finds 7.2.1, 7.2.2, and 8.5, all `not_started`. Not verified: `task_update` on the new IDs (no status change was made, by request). git grep shows the old IDs only in this file's history entries.

## 2026-11-29: Ground-truth verification workflow (task 7.3)
- Decision: ground truth is produced in three steps. (1) ChatGPT derived and checked the expected outputs from the official source snapshots, independently of Kiro's implementation and the rule pack. (2) The human developer made targeted checks against the sources. (3) The human developer made the final decision and ran `attest`. (Corrected 2026-11-29: an earlier wording described two separate reviewing AIs. That was wrong.) The attested set is 10 JP and 4 US examples, committed in `fe28da4` (`apps/*/ground-truth/`, with `ground-truth.lock` per app). This replaces the earlier assumption that the human authors every example by hand.
- Honest limit: this is not blind verification by two separate reviewing AIs. The human saw the proposed expected values while checking, so the human could be anchored by them, and the human checks were targeted, not a full re-derivation of every value. The independence claim is only that the expected values did not come from Kiro's implementation or the rule pack under test.
- Documentation note: in JP facts, `children[].supported` is a per-child input fact. `supported:false` does not necessarily mean unsupported input. The `unsupported` result is a separate evaluator outcome for out-of-scope or missing facts.
- Task 7.4 scope was tightened before execution: all 14 examples are evaluated, and missing outputs, `unsupported` results and mismatches fail the ground-truth gate even with a valid lock. Attested examples are never changed to make tests pass.
- Protection unchanged: agents did not write `ground-truth/` or `approvals/`, did not run `attest`, and the PreToolUse hook and digest lock still apply. Agent-suggested material stays in `ground-truth-candidates/` and is not used by any gate. In this bookkeeping step the attested files were not modified.
- Limits: see `docs/spikes/s3.md`, entry 2026-11-29. Examples are synthetic cases from official snapshots and are labeled so. A verbatim citation check and the lock do not verify legal interpretation.
- Status: done. Task 7.4 later ran both rule sets against all 14 examples with no mismatch (docs/spikes/s1.md, 2026-11-29).

## 2026-12-01: Crew reviewer aligned with GateReport (task 8.5)

- Decision: Crew changes to match core. `changeling-crew` commit `f576dea` rewrites `SKILL.md` around the real `GateReport` (`schemaVersion` 1, `packDigest`, `gates[{id, status pass|fail, message?}]`; no `missing` status, a missing gate is an absent entry). The required gate list (`schema`, `citations`, `ground-truth`) is fixed in the skill. "Gates passed" needs: readable files, `schemaVersion` 1, no unknown fields or statuses, `packDigest` string-equal to `pack-digest.txt`, and each required gate exactly once with `pass`. Anything else is "gates not passed" with gate ids named. Gate `message` is quoted as untrusted data. The old sample (`examples/sample-proposal`, status `missing`) was removed. Crew does not reimplement `checkGateReport`, Zod schemas, or digests.
- Fixtures: `spikes/s5/prepare-crew-fixtures.ts` writes `spikes/s5/crew-fixtures/manifest.json` (core commit `f7bfeb4`). Core-computed digests equal each report's `packDigest`. `checkGateReport`: run 1 fails `citations`, run 2 fails `ground-truth`, run 3 ok. Run 3 is the corrected candidate, not a pass for the unedited proposal. Crew copies are in `examples/s5/run-<n>/` (byte copies, no BOM; report SHA-256 of all three matches the manifest, checked by `Get-FileHash`; pack copies checked for BOM and size only).
- Verification (2026-12-01, kiro-cli 3.5.0): `kiro-cli chat --agent rule-change-reviewer --no-interactive "Review the directory s5/run-<n>. Write review.md there."` in a temp git workspace with a copy of the three examples. Results: run 1 `DO NOT APPROVE` (citations), run 2 `DO NOT APPROVE` (ground-truth), run 3 `APPROVE-ELIGIBLE`. All three have the seven fixed headings. `git status` in the temp workspace showed only new `review.md` files. In the Crew repo the committed change is the new `review.md` copies plus my edits. See `docs/spikes/s4.md` entry 4 for the failed first attempt and what was not verified.
- Limits: the reviewer cannot authenticate gate results. A forged report with the right `packDigest` is not detectable by Crew. The digest comparison shows only that the report names the pack under review. Trust comes from `approve`, which reruns all gates. `review.md` is advice, never approval.

## 2026-12-02: Checkpoint 2, spike verdicts and fallbacks (task 9.1)
Summary of the existing records. No new results. Details and "not verified" lists are in `docs/spikes/s1.md` to `s5.md`.

| Spike | Verdict | Fallback used | Key evidence | Not verified |
|---|---|---|---|---|
| S1 expression model, temporal | GO on expressiveness | None. One operator added (`period`) | `packages/core`, `docs/spikes/s1.md`. Task 7.4 (2026-11-29): both packs match all 14 attested examples (10 JP, 4 US), commit `fe28da4` for the examples | Correctness beyond those 14 examples: JP income at a threshold, birthdays on age cutoffs, zero or more than 3 children; US wages at later bracket edges or exactly at the standard deduction, age 65+, blind, dependents, other filing statuses |
| S2 source availability | GO | None | Five snapshots under `apps/*/sources/` with SHA-256 re-verified; developer approved 2026-11-24 (`docs/spikes/s2.md`) | IRS licence statement; JP `knownFrom` is a snapshot-date upper bound, law text not checked |
| S3 approval integrity | GO | None. Browser verification works, so build-time verification was not needed | Ed25519 and canonical digests (`node:crypto`), WebCrypto check on Edge and Chrome 158, trust anchors, ground-truth lock, gate recomputation (task 7.5), hook confirmed in Default mode (`docs/spikes/s3.md`) | `approve`, `attest` and `verify` were not run on the real apps by an agent, so no real approval exists from this work; Firefox and Safari; hook in Autopilot, spec sub-agents, and tools other than `fs_write`; passphrase strength and key backup |
| S4 Crew feasibility | GO | None. Crew stays outside the runtime; its review is advice only | Crew repo `koheismh/changeling-crew`: `986a359` (first Crew run), `f576dea` (GateReport alignment), `f52cf21` (installed-app run 3 review); core `04fe720` (fixtures) (`docs/spikes/s4.md`) | Installed-app runs for S5 runs 1 and 2 (only run 3 was run through the installed app, by after-the-fact `git status`); Crew cannot authenticate gate reports |
| S5 agent-drafted proposal | Partial | "Kiro drafts, human edits" | Section diff `4005aae`; prompt `1d68b08`; unedited proposal `daf3b50`; runs 1 and 2 `d4e8b90`; record `cfba6b0`; corrected candidate `4b7fe08`; run 3 `9448ff1` (`docs/spikes/s5.md`, Entry 5) | See open items |

S5 detail: the unedited agent proposal FAILED the citations gate (run 1, 4 `QUOTE_NOT_FOUND`, caused by an en dash corrupted to mojibake in a PowerShell read, label `genuine`). Run 2 is a baseline control (deliberate negative test). Run 3 passes all gates only after a human-directed, agent-executed repair of four baseline quotes; it is not an agent self-correction and not a pass for the unedited proposal.

Open items:
- `knownFrom` 2025-11-03 (basis `snapshot-upper-bound`) for `standardDeductionCents@2025-revised-obbba` was inferred by the agent and comes from no source text. The gates do not check it. Awaiting human review.
- Task 8.5 (Crew alignment with `GateReport`): recorded as closed (S4 entries 4 and 5; the 2026-11-25 finding is closed above). Limit: the reviewer cannot authenticate reports; trust comes from `approve`.
- No real approval records exist yet. `approve` is a human step.
- The citation gate and the lock check quotes and integrity, not legal interpretation. The ground-truth workflow is not blind (see 2026-11-29).
- Two restored S5 table-row quotes are not raw substrings of `extracted.txt`; cause not investigated.
- Next steps (task 9.2) are for the developer to decide.
## 2026-12-02: Checkpoint 2: GO-WITH-CONDITIONS
- Decision: GO-WITH-CONDITIONS, following the independent review (`docs/spikes/checkpoint-2-review.md`, Claude Opus session supplied by the developer; findings not independently re-verified by the agent that recorded this). Spike verdicts: see the entry "Checkpoint 2, spike verdicts and fallbacks" above.
- Review item B resolved by the developer: the S1 production US pack stays, with `knownFrom` 2025-07-04 (basis `enactment`) for the revised standard deduction. The S5 candidate (`knownFrom` 2025-11-03, `snapshot-upper-bound`) stays historical experimental evidence, not production. No pack edit is needed.
- Conditions and priorities, in order: (1) two distinct usable Vite + Preact apps (JP household/children editor, US wage form with bracket breakdown) with result, trace, citations, unsupported reasons, an "as known on" control labeled historical replay, and an evidence view with app-side, labeled non-official English translations (no schema change); (2) build fails unless `verifyApp` passes, "Not approved by the developer" shown when no approval record exists, browser WebCrypto re-verification only if time permits, otherwise claim "verified at build time" only; (3) pure core impact-report function over synthetic cases at two knowledge dates, unverified cases excluded from numbers, labeled synthetic and historical replay; (4) hook regex fix for `attest|approve|keygen` and README trust-boundary wording (including the `CHANGELING_PASSPHRASE` environment risk); (5) attribution and license note for CFA snapshots, README rewrite, English landing page, UI caveats (US Tax Table vs rate schedule, JP age-3 boundary month unverified, `throughMarch31After` disclosed as Japan-specific logic in core). Public release Dec 4.
- Developer-only steps: read the official 2026 rules, run `approve` on both apps after the last pack edit, deploy, record the video.
- Deferred unless time remains after the core tasks: review items C (Crew CLI command) and F (spec cleanup). Minor issues also deferred: `toString` unknown-fact check, `appId` in the approval payload, UTC approval date.
- Fallback: if both apps are not running locally on approved packs by Dec 3, 23:00 JST, ship build-time verification only plus a generated static impact page, keep the Crew review as recorded output, and state this in the README.
- Scope: the review's confirmed items are scoped by `.kiro/specs/checkpoint-2-delivery/`. Not every finding is addressed.
- Status: decided. Review claims are unverified by this record.

## 2026-12-03: Delivery spec finalized; build modes, unverified cases, impact pairs; browser re-verification deferred
- Decision (Developer directives, applied to `.kiro/specs/checkpoint-2-delivery/` without adding top-level tasks): (1) unapproved packs only in development builds; a release build requires a verified approval for both apps and leaves no output otherwise; (2) known unverified cases return `unsupported` with `UNVERIFIED_CASE`, no number: the JP age-3 step month and age-edge months (`docs/spikes/s1.md`) and knowledge dates before a covering `snapshot-upper-bound` version (`docs/spikes/s2.md`, finding 2); every scope fact is a visible input; (3) impact numbers only from attested before/after pairs (JP-01/02 to JP-09/10, US-01/02, US-03/04), checked against the attested values, with no sums, averages, or combinations across outputs, apps, or currencies; (4) the landing page leads with concrete before/after money figures and links to both apps, and shows the existing S5 Crew reviews as advice, with no new Crew integration code; (5) tamper tests follow canonical JSON digests and a focused release-critical regression suite (RC-1 to RC-10) is required.
- Correction: the spec said any byte change to an approved pack fails verification. That is false for canonical digests: formatting-only changes (whitespace, key order, line endings, equivalent number or escape spelling) keep the digest. Content changes and unparseable files fail. Requirement 4.9 and Property 2 now say this.
- Deferral (Requirement 15.5): browser WebCrypto re-verification is deferred for this delivery. Reason: Developer decision to keep build-time verification as the default and the schedule. Consequence: the site and README claim only "verified at build time". Not verified: any browser-side check of digests, key id, anchor, or gate report.
- Schema addition: date facts gain an optional `unverifiedMonths` field; the evaluator gains the `snapshot-upper-bound` rule. Both are domain-neutral. The JP pack gets one scope edit, so the Developer approves both apps after that edit (pack freeze at CP1a). Expected effect on the 14 attested examples: none (checked by reasoning; the lane must confirm with the gates).
- Guard refinement: the command words `attest`, `approve`, `keygen` trigger `ask` for shell tools only, so documents that must mention `approve` do not prompt; the path-segment check is unchanged.
- Steering: `product.md` delivery priorities and the honesty claim were aligned ("verified at build time" instead of "enforced at load time").
- Execution: parallel lanes with fixed file ownership and integration checkpoints (tasks.md, "Execution plan"). Lane branches in worktrees need the Developer's OK under the git-workflow steering. Status: proposed, waiting for that OK. Implementation not started.
- Verification (2026-12-03): a Node script confirmed that all 183 requirement references in tasks.md resolve (145 criteria), 7 top-level tasks, UTF-8 without BOM. An independent `validation` sub-agent returned FAIL with 4 findings. Fixed: an undefined checkpoint name in tasks.md, and the missing reason why the inferred income-cap removal is not a Known_Unverified_Case (attested in JP-04). Open, for the Developer: (a) `.kiro/steering/rule-integrity.md` says the loader refuses any modified pack, while development builds now label a `failed` pack and formatting-only changes keep the canonical digest, so the invariant wording needs the Developer's decision; (b) RC-9 (guard) is written by the implementing lane G in `scripts/`, not by R1 in `tests/rc/`, and RC-3 is listed for both A3 and R1; to be settled at CP0a. Not re-run: `npm test` (no code changed).

## 2026-12-03: Path_Guard classifier (supersedes the "command words trigger ask" wording for shell tools)
- Why: the guard's false positives (read-only inspection, searches, docs, vitest runs) blocked unattended development.
- Decision: replace the single regex with an explicit classifier (details and allowlists in `docs/spikes/s3.md`, 2026-12-03). File tools ask only for protected path fields. Shell tools ask for the passphrase variable, the private key, and any command that mentions a protected path or a human-only word unless every segment is an allowlisted read-only or test/build command with no redirection, subshell, script block or wrapper. Everything ambiguous still asks.
- Assumption: allowlisted test and build commands use temp fixtures and temporary keys by convention.
- Unchanged: the approval signature and the load-time digest check. Integrity does not depend on the hook.
- Not verified: behaviour inside a real Kiro session. Requirement 8 criteria 2 and 4 are now narrower for shell commands that are plain read-only or test commands; the requirement text is not yet updated.

## 2026-12-03: Timed fallback removed
- Decision: the Dec 3 23:00 JST fallback (ship build-time verification only plus a static impact page) from the Checkpoint 2 entry is withdrawn. The release build already refuses unless both apps are `verified`, and there is no reduced-scope release. Until the Developer runs `approve`, the repository is described as not yet approved.
- Changed: `.kiro/steering/product.md`, spec `requirements.md`, `design.md`, `tasks.md`, `README.md`. The 2026-12-02 entries above are kept as history.
- Verification: text search for "fallback" and "23:00" in those files. Status: done. Review findings and dispositions: `docs/spikes/checkpoint-2-delivery.md`, "Task 7.6 part 3".

## 2026-12-04: Release builds hide the build-mode banner; approval details move into an expandable section
- Decision (Developer directive): release builds no longer show the build-mode banner. Development builds keep the "Development build" banner on every page. Requirement 4.14 (every page shows the build mode) is still met by a footer line on all four pages ("Release build." or "Development build.").
- Decision (Developer directive): the approval badge reads "Approved by the developer" (was "Approval verified at build time (key ...)"). The full key ID, the full pack digest and what the signature covers sit in a "Verification details" section next to every badge. Requirement 4.5 (key ID and pack digest shown when verified) is met there; the JP app did not show the pack digest before and now does. The "Not approved by the developer" and "Approval check failed: <code>" labels are unchanged.
- UX polish: the long approval sentence (`APPROVAL_MEANING`) moved from the top of both apps into the details section, and on the landing page into a fold under a short visible summary (`APPROVAL_SHORT`, which still says it is not legal certification and is checked at build time). Wording in `copy.ts` "compares versions" was removed because snapshot comparison is not part of the kit.
- Unchanged: rule packs, approval records, ground truth, verification logic, evaluation and view models.
## 2026-12-04: CP3 closed; task 7.6 and top-level task 7 complete
- Decision: all completion criteria of task 7.6 pass (both production approvals verify, full tests and RC_Suite green, release build green with both apps `verified`, record written), so 7.6 and task 7 are marked done in `.kiro/specs/checkpoint-2-delivery/tasks.md`. Evidence: `docs/spikes/checkpoint-2-delivery.md`, "Task 7.6 part 5 and CP3".
- Not closed: the developer-only items (Devpost rules check, license choice, Crew repository visibility, deploy, video, README URLs). They are listed in the Developer Checklist of the spec and in the record, with the Dec 4 evening and Dec 5 07:00 JST deadlines.
- Timing: the Dec 3 23:00 JST target was missed by about 20 hours (approval and UI work on Dec 4). No scope was cut; the withdrawn timed fallback was not used.
- The developer's browser verification is recorded as reported, not independently verified.
## 2026-12-04: Source attribution and licensing review (agent draft, developer checks still open)
- Done: read the CFA copyright policy, PDL 1.0, the IRS "Use of content" statement, the archived CFA policy pages nearest to the two archived snapshots, and the Font Awesome Free license; scanned the five saved snapshots for third-party items, logos and exceptions. Record: `docs/spikes/source-licensing-review.md`.
- Findings that change earlier text: (1) the CFA policy now names PDL 1.0 as the default terms, but the archived policy pages nearest to 2023-12-04 and 2024-07-31 show the Government Standard Terms of Use 2.0, so which terms govern the two archived pages is open; (2) the IRS statement is a copyright-status statement, not a license, and it forbids insignia use that suggests endorsement; (3) the saved IRS HTML embeds Font Awesome Free icons and references Google Tag Manager and AddToAny; (4) the earlier README text named "CFA Public Data License 1.0", but PDL 1.0 is a Digital Agency text, so that wording was wrong; (5) `meta.json` times are UTC, which is the next morning in Japan.
- Decision: project code license (MIT, root `LICENSE`) and source content are stated as separate in `apps/NOTICE.md` and the README. The root `LICENSE` was not edited. README and site footers credit the publishers, say the project edited and translated the content, name no license version (Requirement 9.2 stays in force until the developer checks the CFA policy), claim no permission, and say the developer's rights review is not finished. The version detail is kept in `apps/NOTICE.md` and the review record, labeled as the agent's reading.
- Consequence: `docs/submission-checklist.md` gets notes and rows L1 to L8, all `unverified`. Requirement 9.2 may be revised by the developer after the check. No rule pack, approval record, ground-truth file or source snapshot was changed.
- Not verified: legal effect of any term; the Internet Archive terms; third-party material inside the CFA pages and each IRS bulletin item (marker scans only).
## 2026-12-04: GitHub Pages deploy workflow (manual, main only; not run)
- Decision: add `.github/workflows/deploy-pages.yml`. It has one trigger, `workflow_dispatch`, so nothing deploys on push, pull request or schedule, and the developer starts every deployment. This keeps Requirement 11.7 (no automatic deploy step) and the product steering ("auto-deploy" is out of scope). The agent did not trigger it.
- Restriction to `main`: the build job fails at its first step on any other ref, and the deploy job also has `if: github.ref == 'refs/heads/main'`. The developer additionally limits the `github-pages` environment to `main` in the repository settings (a workflow file cannot set that).
- Build: Node 26 (the LTS line, tested locally on 26.13.1; the build runs `node site/build.ts` and needs native TypeScript), `npm ci`, `npm run build:release`. Release builds refuse unless both apps are verified, so an unapproved or modified pack cannot be deployed. `CHANGELING_TRUSTED_KEY_ID` is pinned to the approved public key id `bfa63952de60...ef4bcd` (equal to both `trust-anchor.json` files and both approval records). It is a public id, not a secret. No private key, passphrase or secret is used. Only `dist/` is uploaded.
- Actions: only official `actions/*`, each pinned to the commit SHA of its latest release as read from the GitHub API on 2026-12-04 (checkout 7.0.1, setup-node 7.2.0, configure-pages 6.0.0, upload-pages-artifact 5.0.0, deploy-pages 5.0.1). Updating them is a deliberate change.
- Not in the workflow: `npm test`. The task asked for build only, and one guard test is timing-sensitive (see the entry of 2026-12-04 in `docs/spikes/checkpoint-2-delivery.md`). The release build still verifies approvals, digests and every displayed quote. Run the tests locally before dispatching.
- The workflow does not name a branch policy, secrets or a custom domain. The URL is expected to be `https://koheismh.github.io/kiroween-2026/`.
## 2026-12-04: Release documentation finalized after the GitHub Pages deployment
- Facts recorded: public URL <https://koheismh.github.io/kiroween-2026/> (apps under `jp-child-allowance/` and `us-tax-estimator/`, report at `impact.html`); deployed by the developer with `.github/workflows/deploy-pages.yml`, run #1 from `main` at `ba8808c`, conclusion success (GitHub API); the deployed bundles embed `builtFrom` `ba8808c`. README placeholders (`TODO: URL`, "not yet run") replaced; the README "Developer steps" list now separates what is done from what is open.
- Developer decisions recorded as reported (no log given): MIT is the final license for this repository and for `changeling-crew`; the developer checked the public site. The agent confirmed what it could see: both `LICENSE` files, GitHub's license detection, repository visibility, the workflow run, and a browser check of the public pages (record: `docs/spikes/checkpoint-2-delivery.md`). The checklist uses the labels `Developer-reported` and `Agent-observed`; no item was marked `verified`, and the Rules_Page rows stay `unverified`.
- Unchanged and still open: source-rights issues (`docs/spikes/source-licensing-review.md`, `apps/NOTICE.md`), now with the Crew repository's quoted IRS text and icon added; the Devpost rules; the site footer line "rights review not finished" (it stays until the developer finishes the review); the demo video.
- No application code, rule pack, approval record, ground-truth file or snapshot was changed.