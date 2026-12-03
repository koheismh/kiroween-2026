# Implementation Plan: Checkpoint 2 Delivery

## Overview

Seven top-level tasks in priority order: two usable apps, build-time approval verification, impact reporting, English landing page and README, public deployment (Developer step). Local completion target is Dec 3, 23:00 JST. Public release is Dec 4. Internal deadline is Dec 4 evening. The Developer-only steps are listed in the Developer Checklist below and are not Agent tasks. The Agent never runs `approve`, `attest`, or `keygen`, and never deploys. Review findings come from `docs/spikes/checkpoint-2-review.md` and are not re-verified.

Finalized 2026-12-03 with the Developer's refinements (requirements.md, Introduction). Tests marked RC belong to the required RC_Suite. Tasks marked `*` are optional.

## Tasks

- [x] 1. Records, submission checklist, scaffold, and guard (checkpoint CP0)
  - [x] 1.1 Record the Checkpoint 2 decision and save the review
    - Done in `e5b8220` (decision entry, review saved, task 9.1 status) and `14ec5a4` (this spec, steering). No unusual content found: an apparent garbling seen in a PowerShell display was checked with Node and is not in the file.
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 13.1, 15.8_
  - [x] 1.2 Create `docs/submission-checklist.md` (lane K)
    - List each item of Requirement 12.2 as `unverified` with "Developer must verify against the Rules_Page"
    - Record the 403 finding, the retrieved snippet facts with source URLs, the 2025-edition caveat, the dates, the license item, the Crew repository visibility item, and the Independent_Review as `supplied, not re-verified`
    - Mark no item `verified`
    - _Requirements: 9.5, 9.8, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.9, 13.5_
  - [x] 1.3 Core contracts (integrator, CP0a; the first commit of this delivery)
    - `packages/core/src/site-data.ts` (types from the design), `packages/core/src/impact.ts` (types and a `buildImpactReport` stub that returns a typed failure), exports in `packages/core/src/index.ts`
    - `apps/<app>/impact-pairs.json` (JP-01/02, 03/04, 05/06, 07/08, 09/10; US-01/02, 03/04, with titles) and `apps/<app>/outputs.json` (Output_Metadata for `monthlyAllowanceYen`, `paymentsPerYear`, `standardDeductionCents`, `incomeTaxCents`)
    - Done when `npm run typecheck` and `npm test` pass
    - _Requirements: 7.1, 7.6_
  - [x] 1.4 Web scaffold (lane S, CP1a; the only lane that edits root package and config files)
    - Add `vite`, `preact`, `@preact/preset-vite`, `fast-check`; workspaces for `site` and `apps/*/web`; scripts `dev`, `build:dev`, `build:release`, `test`, `test:rc`, and a `typecheck` that covers the web projects; Vitest config that collects `tests/rc/`, `site/`, `apps/*/web/`, and `scripts/`; web tsconfig (Preact JSX)
    - `site/build.ts` orchestrator with `--mode development|release` and stub modules `site/build/approval.ts`, `evidence.ts`, `impact.ts`; generated site data gitignored; `dist-dev/` and `dist/` outputs
    - Skeletons: `site/` landing and impact pages, `apps/<app>/web/` with `index.html`, `src/main.tsx` placeholder that renders site data, `src/facts.ts` exporting an empty `FACT_INPUTS`, `evidence-text.json` as `{}`
    - Done when typecheck and tests pass, `npm run build:dev` emits placeholder pages marked "Development build" and "Not approved by the developer", and `npm run build:release` exits nonzero naming both apps as `not-approved`
    - _Requirements: 4.2, 4.3, 4.4, 4.14, 11.1, 11.2, 11.3, 11.4_
  - [x] 1.5 Path_Guard command words (lane G)
    - Extend `.kiro/hooks/guard-protected-paths.mjs`: for shell tools, `ask` when the input contains `attest`, `approve`, or `keygen` as a word; keep the path-segment check unchanged and the `ground-truth-candidates` exclusion
    - RC-9 in `scripts/guard-protected-paths.test.ts`; confirm it is in the `npm test` file list after CP1a
    - Report for the Record: modes and tools tested and not tested (Requirement 8.7)
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.7, 15.7_

- [x] 2. Core: known unverified cases, band explanation, impact pairs, canonical tamper tests
  - [x] 2.1 `UNVERIFIED_CASE` (lane A1)
    - `unverifiedMonths` on date facts in `model.ts` and `normalizeFacts`; the `snapshot-upper-bound` rule in `evalRule`; both as in the design
    - Declare the JP months in `apps/jp-child-allowance/rules/pack.json` (the only pack edit in this delivery); add a pack test that every `throughMarch31After` age has an entry
    - Update agent-suggested candidates that now return `UNVERIFIED_CASE`; never edit `ground-truth/`
    - Run the gates read-only on both real apps (`runGates`); report the new JP pack digest
    - Unit tests for both mechanisms, including a birthday on the 1st, February 29, and a version that is not `snapshot-upper-bound`
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.7, 14.4, 15.7_
  - [x] 2.2 `explainBands` (lane A1)
    - Domain-neutral, in `evaluator.ts`; `total` equals the rule result; unsupported inputs return reasons
    - Unit tests on the US pack at the first bracket, a middle bracket, the top edge (taxable 626,350 dollars), and wages at the standard deduction
    - _Requirements: 3.11_
  - [x] 2.3 `buildImpactReport` (lane A2)
    - Implement over `ImpactPairInput` as in the design; no sum or average fields; rows sorted; comparison kind per pair
    - Unit tests for each failure kind and for the comparison kinds
    - _Requirements: 7.1, 7.3, 7.4, 7.5, 7.8, 7.9, 7.11, 7.12, 14.1_
  - [x] 2.4 Canonical tamper alignment (lane A3; tests only unless a defect is found)
    - New test file next to `approval.test.ts` (do not rewrite the existing tests): RC-3 for pack, gate report, and lock in a temp approved app with a temporary key
    - If a test exposes a defect, report it; fix only in `approval.ts` or `approval-files.ts`
    - _Requirements: 4.1, 4.3, 4.9, 4.12_

- [x] 3. Build pipeline: release gate, evidence, impact data
  - [x] 3.1 Approval gate with development and release modes (lane B1; owns `site/build.ts` and `site/build/approval.ts`)
    - Read each app's inputs once, run `verifyApproval`, map to `ApprovalInfo`; release exits 1 before output when either app is not `verified`; development continues and marks pages; embed the verified pack object; temp output renamed to `dist/` only on success
    - Unit tests for the mapping and the refusal message
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.13, 4.14, 11.8_
  - [x] 3.2 Evidence builder and quote check (lane B2; owns `site/build/evidence.ts`)
    - One Evidence_Entry per citation with URL and publisher from `meta.json`; fail on a quote not found under `verifyCitations` normalization; missing text as `null`
    - Unit tests including a quote mismatch (feeds RC-8)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7, 6.8, 6.9, 6.10, 9.6, 9.7_
  - [x] 3.3 Impact data in the build (lane A2, after CP1a; owns `site/build/impact.ts`)
    - Read `impact-pairs.json` and one ground-truth snapshot; fail on lock failure, unknown id, invalid pair, value mismatch, missing Output_Metadata, or a recomputation difference
    - _Requirements: 7.1, 7.4, 7.6, 7.7, 7.10, 14.1, 14.2, 14.3_

- [x] 4. JP_App (lane C)
  - [x] 4.1 Inputs, evaluation, and result (wave 2)
    - Household editor for every scope fact, evaluation month, "as known on" control labeled historical replay; result, trace, approval and build-mode labels, disclaimer; unsupported reasons in plain English, including `UNVERIFIED_CASE` with its record; no number for any unsupported result
    - `FACT_INPUTS` complete; view-model unit tests (Property 1)
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.12, 3.13, 4.4, 4.5, 14.5, 14.6, 16.5_
  - [x] 4.2 Evidence view, translations, and caveats (wave 3)
    - `apps/jp-child-allowance/web/evidence-text.json`: labeled non-official English translations and interpretations; unresolved questions from the records
    - Evidence view per the design; `throughMarch31After` disclosure
    - _Requirements: 3.10, 6.1, 6.2, 6.4, 6.5, 6.6, 6.9, 9.7_

- [x] 5. US_App (lane D)
  - [x] 5.1 Inputs, evaluation, and result (wave 2)
    - Wage form for every scope fact (whole dollars converted with integer arithmetic), tax year 2025, "as known on" control labeled historical replay; result, trace, labels, disclaimer, unsupported reasons; loads only the production pack
    - `FACT_INPUTS` complete; view-model unit tests (Property 1); a unit test for the dollar-to-cent conversion
    - _Requirements: 2.1, 2.2, 2.3, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.12, 3.13, 4.4, 4.5, 14.5, 14.6_
  - [x] 5.2 Breakdown, evidence view, translations, and caveats (wave 3)
    - Bracket breakdown from `explainBands`; evidence view; `evidence-text.json`; rate schedule vs Tax Table caveat; S5 material, if shown, labeled "historical experiment, not production" without the S5 `knownFrom` as a production value
    - _Requirements: 2.5, 2.6, 3.10, 3.11, 6.1, 6.2, 6.6, 9.7_

- [x] 6. Landing page, impact page, README, and attribution (lane E)
  - [x] 6.1 README, attribution, and page structure (wave 2)
    - Rewrite `README.md`: same before/after figures and app links first (placeholders until CP1 data exists), quick start, trust boundary with canonical digests and the passphrase wording, honest Kiro usage including the S5 and Crew failures, disclaimers, prior art, not-verified list, Developer steps, deploy steps naming `dist/`; remove the false "planned, task 7.5" statement
    - Snapshot table and attribution; license note for `apps/*/sources/**`
    - Landing and impact page structure in `site/` against the site data contract
    - _Requirements: 4.10, 4.11, 4.12, 5.3, 8.6, 9.1, 9.2, 9.3, 9.4, 9.5, 9.8, 11.6, 11.8, 14.7, 14.8, 15.6_
  - [x] 6.2 Landing lead, workflow with Crew reviews, and impact page (wave 3)
    - First screen: before/after money figures from site data and links to both apps; workflow including "Crew review (advice, not approval)" from the existing S5 reviews with provenance and links at Crew commit `f52cf21`; approval status; honesty statements; impact page with rows, counts, and comparison kinds, no totals
    - Read the three Crew `review.md` files with the file-read tool only
    - _Requirements: 2.5, 5.4, 5.5, 7.2, 7.5, 7.7, 7.12, 10.1 to 10.16_

- [ ] 7. RC_Suite, integration checkpoints, independent review, and local completion
  - [x] 7.1 Write the RC_Suite from the spec (lane R1; does not implement features; wave 1 for RC-3, RC-5, RC-7, RC-10; wave 2 for RC-1, RC-2, RC-4, RC-6, RC-8)
    - Black-box tests in `tests/rc/` against the contracts in the design; temp directories and temporary keys only
    - _Requirements: 15.10, 4.9, 7.4, 16.1, 3.13, 2.4_
  - [x] 7.2 CP1a: merge wave 1 (integrator)
    - Protected-path diff check per lane; merge S, G, K, A3, A2, A1, R1 in that order; typecheck, tests, `build:dev`, `build:release` (expected refusal), gates read-only; Record; push
    - Pack freeze: after this merge the JP pack must not change unless a review finds a correctness defect
    - _Requirements: 15.7, 15.10, 15.11_
  - [x] 7.3 CP1: merge wave 2 (integrator)
    - Merge B1, B2, A2 (3.3), C (4.1), D (5.1), E (6.1), R1 (wave 2 tests); RC_Suite green; `build:release` refuses until the Developer approves, then reports `verified` for both apps; Record; push
    - _Requirements: 4.8, 15.10, 15.11_
  - [x] 7.4 CP2: merge wave 3 (integrator)
    - Merge C (4.2), D (5.2), E (6.2); RC_Suite green; UI smoke at 360 px in headless Edge or Chrome; third-party request scan; Record; push
    - _Requirements: 10.12, 10.13, 11.2, 15.10_
  - [x] 7.5 Independent review wave (parallel, read-only)
    - `semantic_reviewer` on the delivery diff; a red-team agent that tries to make a release build pass with unapproved or altered packs in temp copies; an honesty reviewer for site and README text against the records and steering; a translation reviewer for the JP quotes; `validation` once at the end
    - Findings go to the integrator; no reviewer edits files
    - _Requirements: 13.4, 14.7_
  - [-] 7.6 Fix pass and CP3 local completion (Dec 3, 23:00 JST)
    - Fixes by file owner in parallel; RC_Suite and full tests green; `build:release` green with both apps `verified`; if a pack changed, the Developer re-approves first
    - No timed fallback (removed 2026-12-03): the release build requires both apps `verified`; until the Developer approves, say in the README that it is not yet approved
    - Record with commands, outcomes, deferrals, and what was not verified; commit and push by file name
    - _Requirements: 11.8, 14.1, 15.2, 15.3, 15.4, 15.5, 15.7, 15.8, 15.10_

## Execution plan

### Lanes and file ownership

Each lane edits only the files below. Everything else is read-only for that lane. Protected for every Agent: `apps/*/approvals/`, `apps/*/ground-truth/`, `apps/*/sources/`, `apps/*/trust-anchor.json`, `apps/us-tax-estimator/rules/pack.json`, and the S5_Evidence.

| Lane | Tasks | Owns |
|---|---|---|
| INT (integrator, main session) | 1.3, 7.2 to 7.6 merges | root `package.json` and `package-lock.json` after CP1a, `packages/core/src/index.ts`, `packages/core/src/site-data.ts`, `apps/*/impact-pairs.json`, `apps/*/outputs.json`, `.kiro/specs/`, `.kiro/steering/`, `docs/decisions.md`, `docs/spikes/checkpoint-2-delivery.md` |
| S | 1.4 | root `package.json`, `package-lock.json`, `vitest.config.ts`, `tsconfig*.json`, `.gitignore`, skeleton files in `site/` and `apps/*/web/` (ownership passes to B1, B2, A2, C, D, E at CP1a) |
| G | 1.5 | `.kiro/hooks/guard-protected-paths.mjs`, `scripts/guard-protected-paths.test.ts` |
| K | 1.2 | `docs/submission-checklist.md` |
| A1 | 2.1, 2.2 | `packages/core/src/model.ts`, `evaluator.ts`, `dates.ts`, their new tests, `apps/jp-child-allowance/rules/pack.json`, `apps/*/ground-truth-candidates/candidates.json`, `apps/jp-child-allowance/rules/pack.test.ts` |
| A2 | 2.3, 3.3 | `packages/core/src/impact.ts`, `impact.test.ts`, `site/build/impact.ts` and its test |
| A3 | 2.4 | a new `packages/core/src/node/approval-canonical.test.ts`; `approval.ts` and `approval-files.ts` only to fix a found defect |
| B1 | 3.1 | `site/build.ts`, `site/build/approval.ts` and its test |
| B2 | 3.2 | `site/build/evidence.ts` and its test |
| C | 4.1, 4.2 | `apps/jp-child-allowance/web/**` |
| D | 5.1, 5.2 | `apps/us-tax-estimator/web/**` |
| E | 6.1, 6.2 | `README.md`, `site/src/**`, `site/*.html` |
| R1 | 7.1 | `tests/rc/**` |

No lane adds or changes dependencies after CP1a. A lane that needs a change outside its files reports it to the integrator instead of making it.

### Waves and checkpoints

| Step | Runs in parallel | Ends with |
|---|---|---|
| CP0a | INT alone (1.3) | core contracts on `main`, pushed |
| Wave 1 | S, G, K, A1, A2 (2.3), A3, R1 (core RC tests) | CP1a merge (7.2), pack freeze; the Developer may approve both apps from here |
| Wave 2 | B1, B2, A2 (3.3), C (4.1), D (5.1), E (6.1), R1 (build RC tests) | CP1 merge (7.3) |
| Wave 3 | C (4.2), D (5.2), E (6.2) | CP2 merge (7.4) |
| Review | 7.5 reviewers, read-only | findings triaged by INT |
| Fix | owners in parallel | CP3 (7.6) |

Merge order inside a checkpoint is fixed (see 7.2 and 7.3). The integrator runs typecheck and the affected tests after each merge, and the full suite and RC_Suite after the last merge of each checkpoint.

### Working copies

- Preferred (needs the Developer's OK, because the git-workflow steering says to work on `main` unless the Developer asks for a branch): one git worktree per lane outside the workspace, on a local branch `lane/<id>` created from `main` at the start of each wave, never pushed. Each lane runs `npm ci` in its worktree. The integrator merges with `git merge --no-ff` and removes the worktree after the merge.
- Fallback: one working tree. Lanes do not commit, do not run the full suite or a build, and run only their own tests. The integrator commits each lane's files by name at the checkpoint. This is slower and shares build output, so waves are smaller.

### Rules for every lane agent

- Edit only owned files. Stage by file name. Commit on the lane branch at the end of each sub-task.
- Read protected files only with the file-read tool. Do not put a protected path segment or the words `attest`, `approve`, or `keygen` into shell commands, so the guard does not stop an unattended session.
- Never run `approve`, `attest`, or `keygen`. Tests use temporary keys through library functions.
- Keep each dispatch to about 45 minutes of work. A lane that cannot finish reports what is done and what is left.
- Final report, short: files changed, commands run with results, what was not verified, questions for the integrator.

## Developer Checklist (not Agent tasks)

- Now: allow or refuse lane branches in worktrees (Execution plan). Make sure `CHANGELING_PASSPHRASE` is not set in the environment that Kiro and its agents inherit.
- Read the official 2026 rules (`https://kiroween.devpost.com/rules`) and update `docs/submission-checklist.md` with verified values and dates. Confirm repository, `.kiro`, license, and video requirements.
- Confirm that `koheismh/changeling-crew` is public, so that the landing page links work.
- Choose the project code license if the root `LICENSE` is not final.
- After CP1a (pack freeze): run `approve` on both apps and commit the records. Re-run it only if a pack changes later.
- At CP3: run `npm run build:release` and confirm both apps report `verified`.
- Deploy only the `dist/` output of a successful release build, over HTTPS; open the public URL and record the result in the checklist.
- Record the demo video.
- Decide whether to extend the schedule for the out-of-scope items.

## Out of Scope

- Review item C's Crew CLI command and snapshot extracts for the reviewer (the Crew review is shown from existing S5 evidence instead), and item F (spec cleanup of `core-model-and-feasibility`).
- Minor issues: `toString` unknown-fact check, `appId` in the approval payload, UTC approval date.
- Browser WebCrypto re-verification (deferred; the site claims "verified at build time" only).

## Notes

- Each task references requirements for traceability.
- RC tests are required. Other property tests may use `fast-check` with at least 100 runs and a tag `Feature: checkpoint-2-delivery, Property N: <title>`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "name": "CP0a", "tasks": ["1.3"] },
    { "id": 1, "name": "wave 1", "tasks": ["1.2", "1.4", "1.5", "2.1", "2.2", "2.3", "2.4", "7.1"] },
    { "id": 2, "name": "CP1a", "tasks": ["7.2"] },
    { "id": 3, "name": "wave 2", "tasks": ["3.1", "3.2", "3.3", "4.1", "5.1", "6.1", "7.1"] },
    { "id": 4, "name": "CP1", "tasks": ["7.3"] },
    { "id": 5, "name": "wave 3", "tasks": ["4.2", "5.2", "6.2"] },
    { "id": 6, "name": "CP2", "tasks": ["7.4"] },
    { "id": 7, "name": "review", "tasks": ["7.5"] },
    { "id": 8, "name": "fix and CP3", "tasks": ["7.6"] }
  ]
}
```
