# Checkpoint 2 delivery: record

## 2026-12-03: CP1a and CP1 integrator checks (task 7.2)

- Working-copy fallback: all work was done in a single working tree on `main`, with no lane branches (the tasks.md fallback). "Merge" therefore means verifying the integrated state at `71a9cfc` plus the uncommitted spec edits of this task.
- Requirement 8 aligned with the implemented Path_Guard classifier (`71a9cfc`, `docs/decisions.md` 2026-12-03, `docs/spikes/s3.md` 2026-12-03). Criteria 8.1 to 8.4 rewritten: ask for protected file-tool paths, passphrase or private-key references, human-only CLI words or protected paths in shell commands that are not allowlisted read-only or test/build commands, and ambiguous commands; allow allowlisted inspection and test/build; ignore content fields of file tools. `validate_spec_format` on `requirements.md`: no issues. Not updated: the "Path_Guard" paragraph and Property 7 text in `design.md` still describe the earlier "command words trigger ask" behavior (open item).

### Commands and outcomes (verified, run on this date)

| Command | Outcome |
| --- | --- |
| `git diff --name-only cc48fe4..HEAD` filtered by a regex variable against `apps/*/approvals/`, `apps/*/ground-truth/`, `apps/*/sources/`, `apps/*/trust-anchor.json`, `apps/us-tax-estimator/rules/pack.json`, `apps/us-tax-estimator/proposals/s5-run-1/`, `.../s5-run-1-corrected/`, `spikes/s5/`, `docs/spikes/s5.md` | 89 files changed in range, 0 protected hits. The S5 path list comes from the spec glossary, because design.md names no S5 paths. |
| `npm run typecheck` | exit 0 |
| `npm test` | exit 0, 41 files, 381 tests passed |
| `npm run test:rc` | exit 0, 9 files, 110 tests passed |
| `npm run build:dev` | exit 0, wrote `dist-dev`, both apps `not-approved` |
| `npm run build:release` | exit 1, "Release build refused. Every app must be verified", `jp-child-allowance: not-approved (no-record)`, `us-tax-estimator: not-approved (no-record)`. `dist/` does not exist afterwards. |
| Read-only `runGates(appDir)` from `packages/core/dist/node/gate-run.js` for both apps | schema, citations, ground-truth all `pass` for both apps; nothing written (`git status` unchanged) |

- JP pack digest after task 2.1 (canonical digest, from `runGates`): `1a95d8e4756a73fb8f96cba055c180a3b6f26653eb2445428e4eb7333ec69909`. Last commit touching `apps/jp-child-allowance/rules/pack.json`: `cca49fc`. US pack digest, for reference: `8d63a533996c64707d70822db560bc3f1c87f0b1c564bcf2cadd5fb98e72b73a`.
- Pack freeze: the JP pack must not change unless a review finds a correctness defect. Any change requires the developer to re-run `approve` for that app.

### Findings and failures

- Stale `dist/` defect: RC-1 and RC-8 showed that a refused or failed release build could leave an older `dist/` in place. Fixed in `2b529ca` (the release build removes `dist/` at its start). Verified now: the refused build leaves no `dist/`.
- Path_Guard false positives: the guard asked for read-only inspection, searches, docs edits that mention approve/attest/keygen, and test runs, which blocked unattended work. Replaced by an explicit classifier in `71a9cfc`. Fail-closed behavior kept for ambiguous commands.
- Sub-agent timeouts: four attempts hit the 1-hour limit: two attempts of task 6.1, one attempt of task 7.1, and one cancelled attempt of task 7.2.
- Node 26 strip-types build fix: `ImpactBuildError` used a TypeScript parameter property, which strip-only Node cannot run. Fixed in `befddd7`.

### Not verified

- Real browser behavior of the built apps and landing page (no browser run in this task).
- 360 px viewport layout (Requirement 10.13).
- The Path_Guard hook inside a real Kiro session (tested only by running the script with sample payloads).
- Approval: both apps are `not-approved (no-record)`. `approve` is a developer step and was not run.
- Status: CP1a and CP1 agent-side checks pass. Release build refusal is the expected state until the developer runs `approve`.

## 2026-12-03 CP1 entry (task 7.3, integrator)
- Wave 2 work is integrated in the single tree on main. Nothing changed after fca2564 except design.md (Path_Guard section and Property 7 aligned with the 71a9cfc classifier and Requirement 8) and spec status files, so the 7.2 results above stand. 	est:rc and uild:release were not re-run (verified by git diff --stat fca2564 HEAD being empty before these edits).
- RC suite: green (110 tests, from 7.2).
- 
pm run build:release refuses with both apps 
ot-approved (no-record). This is the expected state before the developer runs pprove.
- NOT verified: the "then reports verified for both apps" part of task 7.3. It is blocked on the developer's pprove step. pprove, ttest, and keygen were not run.
- alidate_spec_format on design.md reports one error, a missing "Data Models" section. It is not caused by this edit and was not changed.
- The JP and US packs are frozen from here. Any pack change requires the developer to re-run pprove for that app.
- Status: CP1 agent-side checks done; approval pending.

## 2026-12-03 CP2 entry (task 7.4, integrator): browser UI smoke
- Method: `npm run build:dev`, served `dist-dev/` with a 10-line Node static server on 127.0.0.1:4793 (stopped afterwards). Driven by `playwright-core` 1.65.2 installed in a temp directory outside the repo, launching installed Microsoft Edge 158.0.4370.45 headless. 360x800 used real device emulation (`isMobile`, viewport 360x800); 1280x900 as desktop. The earlier `--screenshot --window-size` attempt is superseded. Screenshots are in `.scratch/cp2/` (`.scratch/` is gitignored, not committed).
- Pages checked at 360 and 1280 px: landing, impact, JP app, US app. Console errors, page errors, failed requests, non-local requests, document horizontal overflow, widest elements.
- Findings, all pages: 0 page errors, 0 failed requests, 0 requests to a non-local origin (only plain anchors link out). One console "404" per browser session is the automatic `/favicon.ico` request; the site ships no favicon (not fixed, cosmetic). Every page shows the development-build label and the apps show "Not approved by the developer" (expected for `build:dev`).
- Defect found and fixed: the US app at 360 px. The document laid out 436 px wide (cards 420 px) and the browser widened the layout viewport, so the page scrolled sideways. Cause: `.us-layout` single-column grid track used the default `auto` minimum, so the nowrap trace table forced it wider. Fix: `grid-template-columns: minmax(0, 1fr)` in `apps/us-tax-estimator/web/src/styles.css` (commit e1fead1). After the fix, document width is 360 px. The trace table is wider than the screen but scrolls inside its own wrapper. My first overflow check compared against the widened `innerWidth` and missed this; the check now uses the emulated width.
- JP interaction (360 px): default shows 20,000 yen per month, 6 payments; changing a child's birth date changes the amount (25,000 yen for a child under 3) and the evidence list; birth 2021-11-15 in 2024-11 shows `UNVERIFIED_CASE` with no number and no evidence; changing "as known on" to 2023-12-05 for payment month 2024-05 switches evidence to the pre-2024-10 versions; changing payment month to 2024-09 gives 3 payments per year, 2024-11 gives 6. A known date of 2023-12-05 with payment month 2024-11 also shows `UNVERIFIED_CASE`, which matches the pack's no-number rule for that case; I did not check that against the source.
- US interaction (360 px): wages 50000 gives standard deduction USD 15,750.00, tax USD 3,871.50, taxable income 34,250.00, a bracket breakdown and evidence for `standardDeductionCents@2025-revised`. "As known on" 2025-03-01 gives USD 15,000.00, tax USD 3,961.50, the "Correct at the time, superseded" label, "historical replay" text, and evidence for `@2025-original`. No JS errors.
- Process error: my `npm init -y --prefix <temp>` rewrote the repo `package.json` (added about 80 lines of fields). I caught it in `git status` and restored it with `git checkout -- package.json` before any commit. No dependency was added.
- Checks after the fix: `npm test` 41 files, 381 tests passed; `npm run build:dev` succeeded.
- NOT verified: Firefox, Safari, a real phone or touch scrolling, widths between 360 and 1280, the release build (`build:release` still needs the developer's `approve`), keyboard and screen reader use, visual quality beyond the screenshots (not reviewed by a human).
- Status: CP2 browser smoke done, one layout defect fixed.

## 2026-12-03 Review wave entry (task 7.5, integrator)
- Reviewers (four, all read-only, no reviewer edited a file or ran approve/attest/keygen): (1) `semantic_reviewer` on `cc48fe4..HEAD`; (2) red-team worker trying to get a release `dist/` from unapproved or altered packs, in a temp copy of the repo with a temporary key; (3) honesty and first-time-judge worker, headless Edge at 1280 and 360 px against the dev build; (4) translation and evidence-relevance worker (JP quotes against the saved snapshots).
- Model selection could not be set from the orchestrator, so "Opus where available" was NOT verifiable; the model each reviewer used is unknown.
- Review files: copied unchanged to `docs/spikes/checkpoint-2-delivery-reviews/` (`semantic.md`, `redteam.md`, `honesty-and-judge.md`, `translation-evidence.md`; each under 40 KB). Screenshots and page text stay in gitignored `.scratch/review/`.
- Verdicts: semantic APPROVED for the release gate with should-fix items; red-team found 1 release-blocking bypass (R1) and 4 should-fix; honesty found 2 release-blocking text items; translation found 2 release-blocking items.
### Fixed as release-blocking
- R1 stale `dist/` after a `tsc` failure: fixed in c9dc0f2 (`build:release` runs `site/clean-release.ts` before `tsc`), covered by rc-1b.
- Text fixes in 51b0613: CFA licence wording (no compliance claim, no licence version named), landing workflow overclaim (only the US 2025 change ran the full workflow, result partial), ground-truth wording (derived with ChatGPT's help, spot-checked, not blind), guard hook test statement (sample payloads only), worked-example passage relevance, JP `post-2024-10#5` translation, US app "approved" wording, JP replay hint (saved-page dates are upper bounds).
- This commit: the core `ImpactReport.labels` string in `packages/core/src/impact.ts` still said "results checked against official sources". It now uses the 51b0613 wording (expected values derived with ChatGPT's help, attested by the developer against official sources, spot-checked, not blind). Mirrored in the `site/src/view.test.ts` fixture and in `design.md`. No test asserted the old string. `requirements.md` 7.2 and the Synthetic_Case definition still carry the old wording; not changed, because acceptance criteria are the Developer's to change. Grep of `site/`, `apps/*/web`, `README.md` found no other "checked against official sources".
- This commit: README trust boundary now states in one sentence that `outputs.json`, `impact-pairs.json` and `web/evidence-text.json` are outside the approval digest (S4; it was not stated before).
### Deferred, should-fix, for the Developer to triage
- S1 `build:release` ignores `CHANGELING_TRUSTED_KEY_ID` (`readTrustAnchors` called without the second argument); a self-approved pack with a replaced anchor passes.
- S2 Vite re-reads `site/generated/*.json` after verification; needs a concurrent writer (embedded digest differed from the approved one in the red-team test). Evidence and impact builders also re-read `pack.json`.
- S3 on Windows a locked `dist` file makes the delete fail with EPERM and leaves stale output (exit code is non-zero).
- S4 `outputs.json`, `evidence-text.json`, `impact-pairs.json` are outside the approval digest (changed `scale` or forged translation built fine; deleted `impact-pairs.json` fails closed).
- Hook matcher omits `control_pwsh_process`.
- Guard bypasses: wildcards (`ground-t*`), trailing dot, `>nul\..\..`, parent-directory operations (`Remove-Item apps\...`, `git restore`, `git apply`), string-built commands.
- Evidence views list every citation of a used rule version, not only those the result used.
- Judge comprehension: no one-line project definition on the first screen (J1), cause of change in small grey text (J2), "approved" and digest undefined (J3), jargon (J4), long workflow section (J5), apps open into forms without a "try this" (J6), long impact page at 360 px (J7), no call to action (J8). Also honesty items A3 (JP-03-04 title says "income cap removed", an inference), README "How Kiro was used" lists only S5 failures, and steering "refuses any pack that has been modified" versus canonical digests (Developer edit).
- Remaining translation should-fix: SF-1 US worked-example passage has no number, SF-3 no quote for removal of the 5,000-yen band, SF-4 income table header not in the quote, SF-5 "per child" unresolved text is wrong (snapshot says per child), SF-6 US enactment quote comes from a different notice, SF-7 US `knownFrom` 2024-11-04 basis label "publication" is the bulletin date, SF-8 US rates confirmed unchanged but thresholds not.
### Minor
- Duplicate JSON keys and `0.0` floats pass the pack check (same parsed value); gate report is tamper-checked, not re-run; `kind` heuristic in impact rows; orphan keys in `evidence-text.json` are ignored; missing-record status can mask an unparseable file; US view-model throws on missing metadata; `breakdown.ts` comment says $11,925.01; "proof of reuse" wording; "Archived source" link text for a live IRS URL; no favicon; raw `UNVERIFIED_CASE` code in result card; README `TODO` markers; translation wording nits M-1 to M-7.
### Checks after the fixes
- `npm run typecheck`: exit 0.
- `npm test`: 42 files, 384 tests passed.
- `npm run test:rc`: 10 files, 111 tests passed.
- `npm run build:dev`: exit 0, both apps `not-approved`.
- `npm run build:release`: exit 1, refused, both apps `not-approved (no-record)`; `dist/` and `.build-tmp-release/` absent afterwards. This is the expected state before the Developer runs `approve`.
### NOT verified
- Firefox, Safari, a real phone; keyboard and screen-reader use; visual quality (screenshots not looked at by a human).
- Legal accuracy of the JP and US rules; licence terms of CFA and IRS.
- The release build with real approvals (blocked on the Developer's `approve`).
- Reviewer model identity. Reviewer claims were not independently re-run, except that the 7.5 fixes above passed the checks listed.
- Status: review wave done; deferred items wait for Developer triage; task 7.6 not started.

## 2026-12-03 Task 7.6 part 1: build integrity (S1, S2)
- S1 fix: `site/build.ts` reads `CHANGELING_TRUSTED_KEY_ID` (core `TRUSTED_KEY_ID_ENV`, same as CLI `verify`; empty means unset) and `checkApproval` passes it to core `readTrustAnchors(dir, id)`. Different key id: `failed (untrusted-key)`; release refuses, development marks the app failed. Without the variable the repo `trust-anchor.json` is the only anchor (release does not require the variable). README quick start and trust boundary updated; the unimplemented "web build constant" mention was removed from the README.
- S2 fix: `site/build.ts` serializes the verified objects once and hands that text to the Vite plugin in memory (`globalThis[Symbol.for("changeling.siteData")]`); the plugin reads `site/generated/*.json` only when no in-memory data is present (dev server, `--data-only`). Release also checks after Vite that each app bundle contains the verified `approval.packDigest` string and that the digest of the in-memory pack equals it; otherwise it deletes the temp output and fails. This post-build check matches a string; it does not recompute the digest of the pack parsed from the bundle.
- Tests: `tests/rc/rc-11.test.ts` (different id refuses, no `dist/`; development marks `untrusted-key`; matching id releases; a preload that rewrites every `"packDigest"` in `site/generated/` after `all.json` is written does not reach `dist/`). Negative control: with the in-memory branch disabled, the S2 test failed (verified once by hand, then restored).
- Finding: existing RC build tests without an explicit timeout hit the 5 s Vitest default when a fifth build-heavy file runs in parallel. `tests/rc/build-sandbox.ts` now sets `testTimeout` 300 s (builds already had a 240 s spawn timeout). No assertion changed.
- Checks: `npm run test:rc` 11 files, 115 passed; `npm test` 43 files, 388 passed; `npm run build:dev` exit 0 (both `not-approved`); `npm run build:release` exit 1, refused (`no-record`), `dist/` and `.build-tmp-release/` absent.
- NOT verified / not done: evidence and impact builders still re-read `pack.json` from disk after verification (red-team note under S2); a concurrent writer could change evidence or impact rows, not the embedded pack. Not changed in this task. S3 and S4 untouched.
