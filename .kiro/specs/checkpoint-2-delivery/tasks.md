# Implementation Plan: Checkpoint 2 Delivery

## Overview

Seven top-level tasks in priority order: two usable apps, build-time approval verification, impact reporting, English landing page and README, public deployment (Developer step). Local completion target is Dec 3, 23:00 JST. Public release is Dec 4. Internal deadline is Dec 4 evening. The Developer-only steps are listed in the Developer Checklist below and are not Agent tasks. The Agent never runs `approve`, `attest`, or `keygen`, and never deploys. Review findings come from `docs/spikes/checkpoint-2-review.md` and are not re-verified.

## Tasks

- [ ] 1. Record the decision and commit pending work
  - [ ] 1.1 Review the `docs/decisions.md` entry "Checkpoint 2: GO-WITH-CONDITIONS" and `docs/spikes/checkpoint-2-review.md` and the `core-model-and-feasibility` task status diff, then commit them by file name with a `docs:` message
    - Report any unusual diff content (such as garbled characters) without fixing it
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 13.1, 15.8_
  - [ ] 1.2 Create `docs/submission-checklist.md`
    - List each item of Requirement 12.2 as `unverified` with "Developer must verify against the Rules_Page"
    - Record the 403 finding, the retrieved snippet facts with source URLs, the 2025-edition caveat, the dates, the license item, and the Independent_Review as `supplied, not re-verified`
    - Mark no item `verified`
    - _Requirements: 9.5, 9.8, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.9, 13.5_

- [ ] 2. Add the impact report and fix the Path_Guard
  - [ ] 2.1 Implement `packages/core/src/impact.ts` and export it from `packages/core/src/index.ts`
    - Implement `buildImpactReport` as specified in the design; unverified and unsupported cases go to `unverified` and never into totals
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.11, 14.1_
  - [ ]* 2.2 Write property tests for the impact report with `fast-check`
    - **Property 4: Impact totals use verified cases only**
    - **Property 5: Impact report is deterministic and order independent**
    - **Property 6: Impact rows match the evaluator**
    - **Validates: Requirements 7.1, 7.3, 7.4, 7.5, 7.6, 7.8, 7.9, 14.6**
  - [ ] 2.3 Extend `.kiro/hooks/guard-protected-paths.mjs` with the `attest|approve|keygen` pattern
    - Keep the `ground-truth-candidates` exclusion
    - _Requirements: 8.1, 8.2, 8.3_
  - [ ]* 2.4 Write property and example tests for the guard in `.kiro/hooks/guard-protected-paths.test.ts`
    - **Property 7: Guard asks on protected input**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**
  - [ ] 2.5 Add a Record to `docs/spikes/checkpoint-2-delivery.md` for the guard and core changes
    - State the verification commands and outcomes, the modes and tools tested, and those not tested
    - _Requirements: 8.7, 15.7_

- [ ] 3. Build the site pipeline with approval verification and evidence
  - [ ] 3.1 Set up `site/` with Vite and Preact, and add root npm scripts `build:site` and `test`
    - Add `vite`, `preact`, `@preact/preset-vite`, `fast-check` as dependencies
    - Output static files only, no network request to a third party
    - _Requirements: 11.1, 11.2, 11.3, 11.4_
  - [ ] 3.2 Implement `site/build.ts` approval gate
    - Call `verifyApp` per app, write Approval_Status (`verified`, `not-approved`, `failed`) into `site-data.json`, exit nonzero on `failed`
    - Do not read private keys and do not run `approve`, `attest`, or `keygen`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.6, 4.7, 4.8_
  - [ ]* 3.3 Write tests for the approval gate
    - **Property 2: Tampered packs fail approval**, using a temporary key and temp app directory
    - Example tests for `not-approved` and the nonzero exit
    - **Validates: Requirements 4.3, 4.4, 4.9**
  - [ ] 3.4 Implement `buildEvidence` and the quote check in the build
    - Read `apps/<app>/web/evidence-text.json`; fail the build on a quote that is not found; render missing fields as "not provided"
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7, 6.8, 6.9, 6.10, 9.6, 9.7_
  - [ ]* 3.5 Write property test for evidence entries
    - **Property 3: Evidence entries follow the trace**
    - **Validates: Requirements 6.1, 6.9**
  - [ ] 3.6 Implement impact generation in the build, with the independent recomputation check
    - Load Synthetic_Case files, run `buildImpactReport` at two knowledge dates per pack, fail on any mismatch
    - _Requirements: 7.7, 7.10, 14.1, 14.2, 14.3_

- [ ] 4. Build the JP_App
  - [ ] 4.1 Create `apps/jp-child-allowance/web` with the household and children editor
    - Facts, period, "as known on" control labeled historical replay, result, trace, unsupported reasons, approval label, disclaimer
    - Label the age-3 boundary month `unverified`; disclose that `throughMarch31After` is Japan-specific logic in `packages/core`
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.10, 3.11, 3.12, 4.4, 4.5, 14.5, 14.6_
  - [ ] 4.2 Write `apps/jp-child-allowance/web/evidence-text.json` and the Synthetic_Case file
    - Labeled non-official English translations and interpretations; unresolved questions from the records
    - _Requirements: 6.2, 6.6, 9.7_
  - [ ]* 4.3 Write the view-model property test
    - **Property 1: View matches evaluator**
    - **Validates: Requirements 3.3, 3.4, 3.8, 3.9**

- [ ] 5. Build the US_App
  - [ ] 5.1 Create `apps/us-tax-estimator/web` with the wage form and bracket-by-bracket breakdown
    - Facts, period, "as known on" control labeled historical replay, result, trace, unsupported reasons, approval label, disclaimer
    - Load only `rules/pack.json`; label S5 material "historical experiment, not production"
    - Caveat: rate schedule vs Tax Table
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 2.6, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.10, 3.11, 3.12, 4.4, 4.5, 14.5, 14.6_
  - [ ] 5.2 Write `apps/us-tax-estimator/web/evidence-text.json` and the Synthetic_Case file
    - _Requirements: 6.2, 6.6, 9.7_
  - [ ]* 5.3 Write the view-model property test for the US_App
    - **Property 1: View matches evaluator**
    - **Validates: Requirements 3.3, 3.4, 3.8, 3.9**
  - [ ]* 5.4 Write example tests that the S5_Evidence files are unchanged and no `proposals/` file is loaded
    - _Requirements: 2.3, 2.4_

- [ ] 6. Write the landing page, impact page, README, and attribution
  - [ ] 6.1 Build the English Landing_Page and the Impact_Report page in `site/`
    - Problem, workflow, worked example per app with quote and non-official translation, reuse statement, approval status, Kiro-usage disclosure, prior art (OpenFisca, LexImpact), disclaimers, "historical replay" and "synthetic cases" labels; Crew output labeled "advice, not approval"
    - Readable at 360 px, no third-party requests
    - _Requirements: 5.4, 5.5, 7.2, 7.7, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11, 10.12, 10.13_
  - [ ] 6.2 Rewrite `README.md`
    - Purpose, URLs (placeholder until the Developer deploys), quick start, trust boundary and passphrase wording, honest Kiro usage including the S5 and Crew failures, disclaimers, prior art, not-verified list, fallback statement, `approve` as a Developer step, deploy steps
    - Remove the false "planned, task 7.5" statement
    - _Requirements: 4.10, 4.12, 5.3, 8.6, 11.6, 14.7, 14.8, 15.6_
  - [ ] 6.3 Add snapshot attribution and a license note for `apps/*/sources/**`
    - Snapshot table with id, role, URL, retrieval date, SHA-256, publisher; "Source: Children and Families Agency" with the copyright policy link; IRS licence not verified; note that the root LICENSE does not cover snapshots
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.8_

- [ ] 7. Checkpoint: local completion (Dec 3, 23:00 JST)
  - Run `npm run typecheck`, `npm test`, and `npm run build:site`; ensure all tests pass, ask the user if questions arise.
  - If both apps are not running locally on approved packs, apply the fallback: build-time verification only and a generated static impact page, and state it in the README.
  - Add a Record to `docs/spikes/checkpoint-2-delivery.md` with the commands, outcomes, deferrals, and what was not verified; commit and push by file name.
  - _Requirements: 11.8, 14.1, 15.2, 15.3, 15.4, 15.5, 15.7, 15.8_

## Developer Checklist (not Agent tasks)

- Read the official 2026 rules (`https://kiroween.devpost.com/rules`) and update `docs/submission-checklist.md` with verified values and dates. Confirm repository, `.kiro`, license, and video requirements.
- Choose the project code license if the root `LICENSE` is not final.
- After the last pack edit, run `approve` on both apps. Do not leave `CHANGELING_PASSPHRASE` set in the shell afterwards.
- Run `npm run build:site` and confirm both apps report `verified`.
- Deploy the static site over HTTPS, open the public URL, and record the result in the checklist.
- Record the demo video.
- Decide whether to extend the schedule for the out-of-scope items.

## Out of Scope

- Review item C (Crew CLI command, snapshot extracts for the reviewer) and item F (spec cleanup of `core-model-and-feasibility`), unless time remains after task 7.
- Minor issues: `toString` unknown-fact check, `appId` in the approval payload, UTC approval date.
- Browser WebCrypto re-verification beyond the build-time status, unless time remains. If skipped, the site claims "verified at build time" only.

## Notes

- Tasks marked with `*` are optional test sub-tasks.
- Each task references requirements for traceability.
- Property tests use `fast-check` with at least 100 runs and a tag `Feature: checkpoint-2-delivery, Property N: <title>`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "2.1", "2.3", "3.1"] },
    { "id": 1, "tasks": ["2.2", "2.4", "3.2", "3.4"] },
    { "id": 2, "tasks": ["2.5", "3.3", "3.5", "3.6"] },
    { "id": 3, "tasks": ["4.1", "5.1"] },
    { "id": 4, "tasks": ["4.2", "5.2"] },
    { "id": 5, "tasks": ["4.3", "5.3", "5.4"] },
    { "id": 6, "tasks": ["6.1", "6.2", "6.3"] },
    { "id": 7, "tasks": ["7"] }
  ]
}
```
