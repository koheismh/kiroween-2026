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
