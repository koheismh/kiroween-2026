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
## 2026-12-03 Task 7.6 part 2: judge comprehension and close-out
### Comprehension changes (from `docs/spikes/checkpoint-2-delivery-reviews/honesty-and-judge.md`, J1 to J8)
- Landing page: one-sentence introduction and three short "why it matters" lines at the top (`site/src/copy.ts`, J1). Jargon is glossed or replaced: gates ("automatic checks"), ground-truth lock, rule pack, Kiro Crew ("an AI review assistant in a separate repository"), jidō teate, SHA-256 ("fingerprint"), plus a collapsed glossary (J4).
- One reform card per app inside the before/after figure cards, in normal-size text: JP (income limit no longer applies, flagged as inferred; eligibility to high school age; higher third-child amount; payments every two months; from October 2024) and US (2025 standard deduction for single filers $15,000 to $15,750, law signed July 4, 2025). Each says "Historical replay on a synthetic household". Statements follow `evidence-text.json` (J2).
- Replay presets: each app has "Before the change is known" and "After the change is known" buttons, and reads `?preset=before|after` on load (unknown values ignored). The household, period and knowledge date come from the attested examples of pairs JP-01-02 and US-01-02 (read-only imports of `impact-pairs.json` and the ground-truth files); no expected output is stored in code. Landing cards link to each preset. A hint tells the judge to move "as known on" (J6, J8). Buttons renamed "Try the Japan/US example".
- Approval meaning (one sentence, `APPROVAL_MEANING`): developer's digital signature over pack, gate report and ground-truth lock; not legal certification, not a government endorsement; the developer can sign their own work; detects later modification only. Shown on the landing approval section, in the workflow step, in both apps (helper text and tooltip), and in the README trust boundary (J3). Non-approved builds add "This build is not approved, so the signature has not been checked."
- Layout: workflow section collapsed in `<details>`, order now approval, apps, worked examples, workflow, glossary, honesty. Impact page: lead shortened, extra explanation and per-row Sources collapsed (J5, J7).
- Also: JP replay hint now says saved-page dates are upper bounds (S6); US "approved production pack" wording already replaced by "production pack embedded in this build" (S1); "proof of reuse" became "evidence of reuse" (M2); "Archived source" became "Source page" (M3).
- Tests: `apps/*/web/src/presets.test.ts` (each preset evaluates to the same values as `buildImpactData` rows for JP-01-02 and US-01-02; unknown `preset` values fall back) and `site/src/copy.test.ts`.
### Checks
- `npm run typecheck` exit 0. `npm test`: 46 files, 400 tests passed. `npm run test:rc`: 11 files, 115 passed. `npm run build:dev`: exit 0, both apps `not-approved`. `npm run build:release`: exit 1, refused (`no-record` for both apps); `dist/` and `.build-tmp-release/` absent.
- 360 px check: headless Edge via playwright-core in `%TEMP%\pwrev` (outside the repo), against `dist-dev`. No horizontal overflow (scrollWidth equals clientWidth) at 360 and 1280 px on landing, impact, both apps, and both apps with `?preset=` (including an unknown value). No page errors. In the browser, JP buttons gave 35,000 yen then 50,000 yen, US buttons gave $15,000.00 / $3,961.50 then $15,750.00 / $3,871.50, `?preset=after` loaded the JP after state. Screenshot not looked at by a human.
### Deferred limitations (not fixed here)
- S3: on Windows a locked `dist` file can make the delete fail with EPERM and leave stale output.
- S4: `outputs.json`, `evidence-text.json` and `impact-pairs.json` are outside the approval digest.
- Evidence and impact builders re-read `pack.json` after verification.
- The landing bundle is not checked for the presence of a pack digest (only the two app bundles are).
- The guard hook matcher omits `control_pwsh_process`.
- Guard bypasses: wildcards, trailing dot, `>nul\..`, parent-directory operations, string-built commands.
- Evidence views list every citation of a used rule version.
- Remaining translation should-fix items (SF-1, SF-3 to SF-8 above).
- `requirements.md` 7.2 still has the old ground-truth wording; this is the developer's call.
- Browser WebCrypto re-verification is deferred.
- Not verified: Firefox, Safari, a real phone, keyboard and screen-reader use.
### Status
- CP3: waiting for the developer's `approve` of both apps. Then run `npm run build:release`. Task 7.6 is not marked complete.

## 2026-12-03 Task 7.6 part 3: final review fixes (no new functionality)
### Findings and dispositions
| Finding | Cause | Disposition | Status |
|---|---|---|---|
| JP replay instructions said to move "as known on" to switch rules | JP rules are selected by payment month; the knowledge date only gates whether a saved page counts as known | JP app, landing and presets now say: change payment month 2024-09 vs 2024-10; "as known on" before 2024-07-31 with month 2024-10 gives no number. US copy says the tax year stays 2025 and only "as known on" switches. Buttons renamed (JP by payment month, US by knowledge date) | fixed; verified in browser (35,000 then 50,000 yen; `UNVERIFIED_CASE` at 2024-07-30) |
| JP income labels unclear | Field is the "income" column of the limit table (pack values 6,220,000 etc.), not gross salary, and applies only before October 2024 | Labels and hints now say so; "no longer applies from October 2024" is marked inferred | fixed (label text only; pack untouched) |
| Tables unreadable ("Versio n") | Body `overflow-wrap:anywhere` broke words inside narrow cells | Table cells break only between words, tables have a minimum width and scroll inside their wrapper; impact tables render as labeled cards below 48rem | fixed; headless Edge at 1280 and 360 px: no page overflow, no tall header cells |
| Landing order | Reform details sat above figures | In each card: figures, app links, then reform details | fixed |
| S5 failure and repair not prominent | Only in a fold and a footer bullet | New always-visible section "The one full run, including the failure": agent proposal failed citations gate, human-directed repair of four quotes (script restored them), corrected candidate passed, reviewer advice; says it was not agent self-correction | fixed |
| Diff claim | Landing and README implied a kit diff step | Diff is a throwaway spike script checked on two IRS bulletins; README and landing say so, and that the production packs and the JP pack did not go through the workflow | fixed |
| Crew claim | Runs 1 and 2 were labeled as Crew | Cards now say runs 1 and 2 used kiro-cli with a copied agent, not the installed Crew app; only run 3 did (as reported by the developer) | fixed |
| Strikethrough on "before" figure | `.figure .old` line-through suggested an error | Removed; "Old rules" and "New rules" tags added | fixed |
| README | Thin on usage and CLI | Quick start lists every script (checked against `package.json`), developer CLI command block (checked against `cli.ts` and the `bin` field), third-app guide, "what worked" bullet | fixed; CLI commands not executed (human-only); third-app guide not followed for a real app |
| Timed fallback (Dec 3 23:00) stale | Superseded by the release gate | Removed from `product.md`, spec requirements, design, tasks and README | fixed. Older entries in `docs/decisions.md` (2026-12-02) remain as history; see the superseding entry there |
### Checks
- `npm run typecheck` exit 0. `npm test`: 46 files, 400 passed. `npm run test:rc`: 11 files, 115 passed. `npm run build:dev` exit 0 (both `not-approved`). `npm run build:release` exit 1, refused (`no-record` for both), no `dist/`. Release build with real approvals NOT verified: needs the Developer's `approve`.
- Browser (headless Edge via playwright-core in `%TEMP%\pwrev`, `dist-dev`): landing, impact, JP (`?preset=after`) and US (`?preset=before`) at 1280 and 360 px: no page errors, no third-party requests, no horizontal overflow, no line-through text. Screenshots viewed for the landing page (1280) and impact page (360).
- NOT verified: Firefox, Safari, a real phone, keyboard and screen reader; the release-state strings; legal accuracy of the new JP income-label wording (it follows the pack and `evidence-text.json`).
### Status
Fixes done. Task 7.6 stays open: CP3 needs the Developer's `approve` on both apps, then `npm run build:release`. Developer-only items (approve, attest, keygen, deploy, video, Devpost rules check, licence choice) are not done.
## 2026-12-04 Task 7.6 part 4: last human visual-review fixes (no new functionality)
### Findings and dispositions
| Finding | Cause | Disposition | Status |
|---|---|---|---|
| US estimate amounts (cents) cut off, needed horizontal scroll | Shared `table { min-width: 34rem }` (544 px) applied to the two-column ledger inside `.table-wrap { overflow-x: auto }`; at 1280 the card is 490 px wide, at 360 it is 294 px | `.ledger { min-width: 0 }`; at max 40rem narrower cell padding, amount font 1.05rem and `white-space: normal` so only the "USD" prefix can wrap, never the number (`apps/us-tax-estimator/web/src/styles.css`). The trace table keeps its scroll wrapper by design | fixed |
| JP checkbox "Aged 18 to 22 and financially supported" suggested age is entered | The pack counts an older sibling if still within the age-18 window, or within the age-22 window and `supported`; both ages come from `birthDate`. `supported` is the only separate input | Label is now "Financially supported by the recipient"; hint says age is calculated from the birth date, not entered separately, and the box matters only for ages 18 to 22. `evidence-text.json` interpretation updated to match | fixed |
| Diff overclaim | README opening and landing lead still read as if snapshot comparison were part of the kit | README and landing now say the reusable parts are gates, approval and report formats; the diff is a throwaway spike script (`spikes/s5/diff.ts`) checked on two IRS bulletins, not reusable automation. Earlier spec and spike records left as history | fixed |
| Impact page did not mark the inferred JP income-cap removal | Pair title for JP-03-04 said "income cap removed" without the marking used in the JP app and landing | Title in `apps/jp-child-allowance/impact-pairs.json` now ends "(inferred from the official page, not stated in those words)". No numbers changed | fixed |
### Checks
- `npm run typecheck` exit 0. `npm test`: 46 files, 400 passed. `npm run test:rc`: 11 files, 115 passed. `npm run build:dev` exit 0 (both `not-approved`).
- Headless Edge on `dist-dev` (`.scratch/final-fix.cjs`): US ledger `scrollWidth == clientWidth` at 1280 (490) and 360 (294) for wages 50,000 (`USD 3,871.50`) and 1,234,567 (`USD 407,982.54`); no amount clipped. Before the fix the ledger was 544 wide and clipped at 360. JP default `¥20,000 per month` and impact rows 35,000 to 50,000 yen and 25,000 to 50,000 yen unchanged; impact JP-03-04 title shows the inferred marking.
- NOT verified: Firefox, Safari, a real phone; JP wording against the legal text (it follows the pack logic only); release build (still waits for the developer's `approve`).
### Status
Fixes done. Task 7.6 stays open.

## 2026-12-04 First-visitor UX polish (UI only; no rule, approval or calculation changes)
### What changed
- Same four-item navigation (Home, Japan Child Allowance, US Income Tax, Impact Report) on every page, from one shared `SiteHeader`; pill style, current page highlighted, 2x2 grid below 48rem.
- Landing: three labeled destination tiles right after the introduction; figures show "Old rules" and "New rules" above each value; the long replay instructions moved into "How to replay each change yourself"; new "How it works" section (five plain steps) before the detailed seven-step workflow; snapshot and citation IDs in "Technical references"; approval section shortened (see `docs/decisions.md`, same date).
- Apps: "Try" cards keep the preset buttons and a one-line hint; the full explanation is in "How the replay controls work". After a preset button or a `?preset=` link, the result scrolls into view only if it is off screen (mobile). JP trace uses labeled rows so the side column needs no horizontal scroll; US trace stacks below 48rem.
- Impact page: plain lead sentence, short badges with the synthetic-case disclosure as a notice, jump links, "Open the app" per section.
- Footer on all four pages: disclaimer and build mode.
### Checks
- `npm run typecheck` exit 0. `npm run build:release` and `npm run build:dev` exit 0 (both apps `verified`).
- Headless Edge 26 over the DevTools protocol (scripts kept outside the repository), release `dist/` at 1366x860 and 390x844, dev `dist-dev/` at both sizes: no horizontal overflow and no console errors on any page; four nav items on every page; all nav, tile, preset and jump links return 200; release shows no banner and footer "Release build."; dev shows the "Development build" banner and footer on every page.
- Same run, interactions: JP presets give ¥35,000 and ¥50,000 per month, US presets give USD 3,961.50 and USD 3,871.50 (standard deduction 15,000.00 and 15,750.00), equal to the landing figures from the attested pair; on 390 px the result is at the top of the viewport after a preset click and after a `?preset=` link; unsupported inputs (JP known-on 2024-07-01 with payment month 2024-10, US married filing jointly) show no number. Verification details show the full key ID and the 64-character pack digest for both apps.
- `npm test`: 46 files, 396 passed, 5 failed. The 5 failures are RC-1 (4) and RC-2 (1). They expect the repository's apps to be `not-approved`, but both have been approved since commit b437fc3. The same 5 failed on commit b437fc3 with no UI changes (`npx vitest run tests/rc/rc-1.test.ts tests/rc/rc-2.test.ts` with the working tree stashed, earlier the same day). Two Path_Guard failures seen in an earlier full run (a 5 s timeout and a property counterexample) did not recur. Not investigated further.
- NOT verified: Firefox, Safari, a real phone, screen readers, keyboard-only navigation beyond focus styles.
## 2026-12-04 Kiroween visual identity (styling only)
### What changed
- Shared tokens in `site/shared/base.css`: night-navy frame (`--c-night` #0c1029), violet primary #5b3fd6, pumpkin ember #f2a03d used only on dark backgrounds or as decoration. Header and footer are night navy with a violet-to-ember edge; the brand mark and favicon are violet.
- Landing hero: night gradient with a faint cobweb, a star tile and, from 62rem, a crescent moon with three bats placed outside the text column (inline SVG data URIs, no network requests). Destination tiles get an ember edge; landing section headings get a small ember mark; the numbered workflow steps are joined by a dashed spine. Eyebrow now reads "Changeling Kit · Kiroween 2026 · Skeleton Crew".
- Apps stay light and plain: JP keeps the violet primary, US moves from teal to an indigo "midnight ledger" with a starry hero. Result cards and preset cards get an accent edge. US inactive tax brackets are dimmed with color instead of 55% opacity (opacity dropped the range text to 2.58:1). The US trace table no longer cuts off its Citations column.
### Checks
- `npm run typecheck` exit 0; `npm run build:release` and `npm run build:dev` exit 0 (both `verified`).
- Headless Edge on release `dist/`, 1366x860 and 390x844: no horizontal overflow, no console errors, no banner, footer "Release build."; four nav items and all links return 200; presets and `?preset=` links still give ¥35,000 / ¥50,000 and USD 3,961.50 / USD 3,871.50; unsupported inputs show no number; verification details show the key ID and the 64-character digest.
- Contrast script (WCAG ratio of every visible text element against its alpha-blended background, opacity included, with all details opened; hero backgrounds are checked against their lightest tone): 0 failures on all four pages at both sizes (175 to 200 elements per page). First run found 10 failures in the US bracket list, fixed as described above.
- US trace table at 1366, 1024, 900 and 390 px: fits without scrolling.
- Dev `dist-dev/`: "Development build" banner on all four pages at both sizes.
- `npm test`: 396 passed, the same 5 RC-1/RC-2 failures as before (they expect unapproved apps).
- NOT verified: Firefox, Safari, real devices, Windows high-contrast mode, colour-blind simulation.
## 2026-12-04 RC-1 and RC-2 failures after the real approvals: fixed in the test fixture
- Cause: `tests/rc/build-sandbox.ts` copies `apps/<id>/` as is. Since commit b437fc3 the copy includes the developer's real `approvals/approval.json` and `gate-report.json`, so "unapproved" sandboxes were verified: RC-1 (4 tests) and RC-2 (1 test) failed, as recorded in the two entries above.
- Fix (tests only): `Sandbox.create({ unapproved: true })` deletes the sandbox copies of the approval record and gate report, which is the repository state before b437fc3 (public key and trust anchor present, no record). The deletion refuses any path outside the `.build-tmp-rc-*` sandbox. RC-1, RC-2 and RC-8 sandboxes now start unapproved explicitly; RC-8's header already said development mode needs no approval. Tests that need a verified app still call `sb.approve()` with a temporary key. No assertion or negative control was removed or weakened.
- Added: an RC-1 fixture test (no record and no gate report in the sandbox; pack and trust anchor still present), an RC-2 precondition check, and an `afterAll` in RC-1 and RC-2 that compares a read-only snapshot of the real approval record, public key, gate report, trust anchor, pack and lock before and after the file.
- Checks: `npx vitest run tests/rc` 11 files, 116 passed. Mutation check: with the sandbox cleanup disabled through a temporary switch (reverted before commit), the fixture test, "both apps not-approved" and the RC-2 suite failed as expected. `npm test` 46 files, 402 passed. `git hash-object` of both real `approval.json`, both `gate-report.json` and both `pack.json` identical before and after the full run; no `.build-tmp-*` folder left. `npm run build:release` exit 0, both apps `verified`.
- Not changed: real approval records, rule packs, ground truth, keys, verification code.
## 2026-12-04 Both apps open on the "before" demo preset by default (UI only)
- Change: `initialForm` in both `presets.ts` files now returns the attested "before" example (JP-01, US-01 of the pairs JP-01-02 and US-01-02) when the URL has no recognized `?preset=before|after`; an unrecognized value such as `?preset=nope` is treated as no preset. `DEFAULT_FORM` is used only if the pair data cannot be turned into a form. The household still comes from the existing ground-truth files through `presetForm`; nothing is hardcoded. The scroll-to-result after a preset link now fires only for a recognized preset (it fired for any `preset` parameter), so a default load does not scroll.
- Tests: the old assertion "unknown preset gives DEFAULT_FORM" encoded the replaced behavior. It is now "no preset or an unrecognized value gives the before example" (`""`, `"?"`, `"?x=1"`, `"?preset="`, `?preset=nope`, `BEFORE`, `__proto__`) plus "explicit before and after are kept" in both apps. The existing tests that evaluate both presets against the impact report are unchanged.
- Checks: `npm test` 46 files, 404 passed; `npm run typecheck` and `npm run build:release` exit 0 (both `verified`). Headless Edge on the release `dist/` (1366 and 390 px): with no query JP shows ¥35,000 per month, 3 payments a year (payment month 2024-09, as known on 2024-09-30) and US shows deduction USD 15,000.00 and tax USD 3,961.50 (known on 2025-06-30); `?preset=after` gives ¥50,000, 6 a year and USD 15,750.00 / USD 3,871.50; `?preset=nope` equals the default; editing wages (80000 gives USD 9,214.00) and income, and the "New rules" buttons from the default state, still work; no console errors; a default load does not scroll.
- Not changed: rule packs, approval records, ground truth, calculation code, view models. Not verified: Firefox, Safari, real devices.
## 2026-12-04 Task 7.6 part 5 and CP3: local completion closed
Closes the "Status" line of part 2 ("CP3: waiting for the developer's `approve`"). This entry changes that status; earlier entries are kept as written.
### Production approvals (checked, not created, by the agent)
- Both apps have a developer-signed approval: commit b437fc3 "chore: approve both production rule packs", author koheismh, 2026-12-04. Records: `apps/*/approvals/approval.json`, `approvedAt` 2026-12-04, approver key id `bfa63952de606a49...` (same key for both, pinned by `apps/*/trust-anchor.json`), pack digests `1a95d8e4756a73fb...` (JP) and `8d63a533996c6470...` (US).
- Check run by the agent (read-only): `node packages/core/dist/node/bin.js verify --app apps/jp-child-allowance` and `... --app apps/us-tax-estimator`: both `OK: approved 2026-12-04 by key bfa63952de606a49`, exit 0. The build reports `verified` for both apps.
- `git diff --name-only b437fc3 HEAD` over `apps/*/approvals`, `apps/*/ground-truth`, `apps/*/sources`, `apps/*/trust-anchor.json`, `apps/*/rules`, `apps/*/gate-report.json`, `packages/core/src`, `.kiro/hooks`: no changes. The approved packs are the shipped packs. `CHANGELING_PASSPHRASE` is not set in this environment; no key, passphrase or `.env` file is tracked (the only search hits are fake payloads in `scripts/guard-protected-paths.test.ts`).
- Agent did not run `approve`, `attest` or `keygen`. Trust boundary unchanged: this detects silent modification, not a developer who controls both key and repository.
### Commands and results (2026-12-04, HEAD 1cef160)
- `npm run typecheck`: exit 0.
- `npm test`: 46 files, 404 tests passed.
- `npm run test:rc`: 11 files, 116 passed (RC_Suite green; the RC-1, RC-2 and RC-8 sandboxes now start unapproved explicitly, see the entry "RC-1 and RC-2 failures after the real approvals").
- `npm run build:release`: exit 0, `jp-child-allowance: verified`, `us-tax-estimator: verified`, output in `dist/`. `npm run build:dev`: exit 0, both `verified`. No `.build-tmp-*` folder left.
- Rendered release pages (headless Edge 158.0.4370.45 over the DevTools protocol, scripts kept outside the repository; an earlier entry on this date says "Edge 26", which was wrong, the version had not been checked): all four pages load only same-origin files (5, 4, 4 and 4 requests, 0 foreign), no console errors, no horizontal overflow at 1366 and 390 px. The landing figures are ¥35,000 to ¥50,000 per month and $3,961.50 to $3,871.50 per tax year, equal to the attested pairs.
### Developer's browser verification (as reported)
- The developer reported that they checked the site in a browser and made visual-review findings, which were fixed in part 4 (commit 34363b7: US ledger overflow, JP support label, diff wording, inferred-case marking). The developer also reported a final browser verification of the working site. No log, screenshots, browser names or versions, or page list were given to the agent. This is recorded as the developer's report, not independently verified. The agent's own checks are the headless Edge runs above and in earlier entries.
### Developer-requested improvements after the approval (UI only; no pack, approval, ground-truth or calculation change)
- 7d37d8d: build-mode banner hidden in release builds (development keeps it; the footer names the build mode on every page).
- 233cb06: shared four-item navigation, three destination tiles on the landing page, plain "Approved by the developer" label with key ID and pack digest under "Verification details", progressive disclosure of replay and approval text, result scrolled into view after a preset on small screens, readable traces.
- e70fb7a: Kiroween visual identity (night navy and violet; contrast check of every visible text element found 10 failures, fixed; 0 failures at the end).
- 7731c36: RC-1, RC-2 and RC-8 test sandboxes start unapproved explicitly.
- 1cef160: both apps open on the "before" attested example when the URL has no recognized preset.
- Each change has its own entry in this file or in `docs/decisions.md` with checks and what was not verified.
### Completion criteria of task 7.6
| Criterion | Result |
|---|---|
| Fixes by file owner; RC_Suite and full tests green | met: 116 and 404 tests passed |
| `build:release` green with both apps `verified` | met: exit 0 |
| If a pack changed, the developer re-approves first | no pack changed after approval (diff above) |
| No timed fallback; README says so while unapproved | superseded: both approved, README updated |
| Record with commands, outcomes, deferrals, what was not verified | this entry and parts 1 to 4 |
| Commit and push by file name | done at this entry's commit |
### Deferrals and remaining limitations
- Deferred (unchanged, listed in part 2 and in the README "Known limitations"): browser WebCrypto re-verification; `outputs.json`, `impact-pairs.json` and `web/evidence-text.json` outside the signature; guard hook matcher omits `control_pwsh_process` and can be bypassed; stale `dist` on a locked Windows file; evidence views list every citation of a used rule version; open translation items (SF-1, SF-3 to SF-8).
- Not verified: correctness beyond the 14 attested examples (10 JP, 4 US) and the JP age-edge months; the JP `knownFrom` snapshot-date upper bound; legal interpretation (the quote check only shows the text exists in the snapshot); Firefox, Safari, real phones, keyboard-only and screen-reader use, Windows high-contrast mode; the guard hook in a real Autopilot or sub-agent session; the independent review file `docs/spikes/checkpoint-2-review.md` (supplied by the developer).
- Open developer-only items (not agent tasks, not closed here): read the official Devpost rules and update `docs/submission-checklist.md` (every item still `unverified`); confirm that `koheismh/changeling-crew` is public; choose the project `LICENSE`; confirm the CFA terms and the IRS licence statement; deploy `dist/` over HTTPS and open the public URL; record the video; fill the README URLs (`TODO`); the README figure re-check marked `TODO(Developer)`. Internal deadline Dec 4 evening JST, submission Dec 5 07:00 JST.
### Status
- Task 7.6 and top-level task 7: closed 2026-12-04. The CP3 target was 2026-12-03 23:00 JST; the checkpoint closed about 20 hours after it, because the developer's `approve` came on Dec 4 and the UI work followed.
## 2026-12-04 Source attribution and licensing review: checks and one flaky test
- Commands: `npm run typecheck` exit 0; `npm run build:release` exit 0, both apps `verified`; `npm test` 46 files, 405 tests passed (new test: credit lines name both publishers, no license version, no permission claim). Headless Edge on the release pages at 1366 and 390 px: each page footer shows the credit (landing and impact both sources, JP app the CFA credit, US app the IRS credit), links resolve to the CFA policy, the IRS statement and `apps/NOTICE.md`, no horizontal overflow, no console errors; contrast check of every visible text element: 0 failures on all eight page/size runs.
- Flaky test: in one full run `scripts/guard-protected-paths.test.ts` "8.1: asks for protected path segments in every matcher tool" timed out (5,044 ms against the 5,000 ms default). It passed alone (13 of 13) and in the next full run. The same test timed out once before in an earlier full run. Cause not investigated (the test starts many hook processes; the machine was loaded). Not fixed here; the test file belongs to the guard lane.
- A first README edit in this session replaced every "S" in the file through a wrong array index and mangled the Japanese text through the shell's encoding; it was caught from the diff before any commit and the file was restored from git (`git restore README.md`, only that uncommitted edit lost) and redone with the edit tool. Non-ASCII text is now written only with the edit tools.
- Protected files: no change under `apps/*/approvals`, `ground-truth`, `sources`, `trust-anchor.json`, `rules`, `gate-report.json`, `packages/core/src` or `.kiro/hooks`.
## 2026-12-04 GitHub Pages workflow: checks before commit (workflow not run)
- Structure (21 checks with a YAML parser, script kept outside the repository): `workflow_dispatch` is the only trigger; top-level permissions `contents: read`; the build job has no write permission; the deploy job has exactly `pages: write` and `id-token: write`; main-only guard in both jobs; every action is an `actions/*` action pinned to a 40-character SHA; Node 26 with npm cache; `npm ci` before `npm run build:release`; the pinned key id equals the approved key id; no `secrets.` reference and no key or passphrase text outside comments; `persist-credentials: false`; only `dist` is uploaded.
- Clean checkout (a `git clone` of HEAD 55c16d8 into a temp folder with `core.autocrlf=false`, then `npm ci`, 118 packages, 14 s): `npm run build:release` with the pinned key exits 0, both apps `verified`, 15 files in `dist/`, no `.build-tmp-release`. With a wrong pinned key (64 times "a") the build exits 1 with `untrusted-key` for both apps and leaves no `dist/`.
- Base path: the clean-checkout `dist/` was served only under `/kiroween-2026/` (everything else returned 404 and was logged; directory URLs without a trailing slash redirect, as on Pages). At 1366 and 390 px all four pages loaded 2 to 4 resources each, all 200 and under the prefix; the page icon resolves under the prefix; 23 in-site links return 200; clicks through the navigation land on the right pages; presets give JP 35,000 / 50,000 yen and US USD 3,961.50 / 3,871.50; no console errors, no horizontal overflow, no release banner. Of 128 logged requests none was outside the prefix and none returned 404. The built HTML and CSS contain no root-absolute path (Vite `base: "./"`).
- Workflow step "Check the release output", run with its real script in Git's bash (GNU grep 3.0): passes on the real output; fails (exit 1, with the intended message) for an injected root-absolute `href`, a root-absolute script `src`, a missing `impact.html`, and a leftover `.build-tmp-release`.
- Reproducibility: the clean-checkout build and my earlier working-tree build differ only in the embedded `builtFrom.commit` (the working-tree build ran one commit earlier). The build embeds `git rev-parse --short HEAD`, so a CI build shows the deployed commit; `actions/checkout` provides the `.git` directory it needs.
- Lockfile: `package-lock.json` (lockfileVersion 3) records the linux-x64 builds of the bundler (rolldown), the native TypeScript compiler and lightningcss; Node 26 satisfies the engines of vite 8.4.1, rolldown 1.3.4 and vitest 5.1.1.
- NOT verified: a run on GitHub; the Ubuntu runner (the clean-checkout build ran on Windows; WSL did not respond); that `setup-node` resolves "26" on the runner; the Pages service and its settings (Pages source, environment branch rule); the public URL; the actions' inputs against a live run. The workflow is committed but was not triggered.
## 2026-12-04 Public site check after the GitHub Pages deployment
- Method: headless Edge 158.0.4370.45 over the DevTools protocol against <https://koheismh.github.io/kiroween-2026/> at 1366x860 and 390x844 (script kept outside the repository); `Invoke-WebRequest` for every URL in the README and on the pages; the GitHub API (`api.github.com`) for the workflow run, both repositories and the Crew file list; raw `LICENSE` files on `main`.
- Deployment: run #1 `Deploy to GitHub Pages`, event `workflow_dispatch`, actor `koheismh`, branch `main`, head `ba8808c`, 2026-12-04 12:25:54 to 12:26:34 UTC, conclusion `success`. The deployed JavaScript carries `builtFrom:{commit:"ba8808c"}`.
- Pages: `/`, `/jp-child-allowance/`, `/us-tax-estimator/`, `/impact.html` each returned 200 over HTTPS and rendered; 2 to 4 resources each, all 200, none from another origin; no console errors; no horizontal overflow; no build banner; footer "Release build. Approval status was checked when this site was built."; badge "Approved by the developer" on the landing page (2) and on each app; the four navigation items on every page. In-site links: 9, 4, 4 and 6 (landing, JP, US, impact), all 200 under `/kiroween-2026/`.
- README figures against the public site: landing cards show Japan 35,000 yen to 50,000 yen (+15,000 yen, per month) and US $3,961.50 to $3,871.50 (-$90.00, per tax year), equal to the README table. The impact page lists JP pairs 01-02, 03-04, 05-06, 07-08, 09-10 and US pairs 01-02, 03-04 (14 examples). Apps: default and `?preset=before` give JP 35,000 yen (payment month 2024-09, as known on 2024-09-30) and US USD 15,000.00 / USD 3,961.50 (known on 2025-06-30); `?preset=after` gives JP 50,000 yen (2024-10) and US USD 15,750.00 / USD 3,871.50 (2025-12-31). Approval details show key `bfa63952de606a49...` and pack fingerprints `1a95d8e4756a73fb...` (JP) and `8d63a533996c6470...` (US), equal to the approval records.
- README correction found by this check: the README said "Other pairs (JP-09/10, US-03/04)", which omitted JP-03/04, 05/06 and 07/08; it now names JP-03/04 to JP-09/10 and US-03/04.
- Links: 20 URLs (every README URL, every external link on the four pages, the repository, `NOTICE.md` and both `LICENSE` pages) returned HTTP 200. This is status only; content of the CFA, IRS and archive pages was not compared with the snapshots.
- Not verified: the "new rules" and "old rules" buttons and the nav clicks on the public site (tested on the release build and under a `/kiroween-2026/` prefix before deployment, not again on the public site); Firefox, Safari, real phones, screen readers; the `github-pages` environment branch rule; the developer's own public-site check (reported, no details).
- Not changed: application code, rule packs, approval records, ground truth, snapshots, the workflow file.