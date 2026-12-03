# Checkpoint-2 delivery: build-time approval gate, evidence/impact data, unverified-case handling, and a mention-triggered Path_Guard

Range reviewed: `git diff cc48fe4..HEAD` (92 files). Read in full: `site/build.ts`, `site/build/{approval,evidence,impact}.ts`, `packages/core/src/impact.ts`, the evaluator/model diff, `.kiro/hooks/guard-protected-paths.{mjs,json}`, both app `view-model.ts`, `dollars.ts`, `breakdown.ts`, `site/src/view.ts`, `site/shared/labels.ts`. Not read line by line: tests under `tests/rc/`, `*.test.ts`, CSS and `main.tsx` layout. Tests and the build were not run. The approve, attest and keygen CLI commands were not run. The guard script was exercised only with synthetic JSON on stdin (no file written).

The release gate does what the spec says. A release build runs `verifyApproval` on both apps before any other work and exits 1 unless both are `verified`. It deletes any old `dist/` first, builds into a temp directory, and renames it only after every step passes. Evidence quotes are re-checked against hash-verified snapshots. Impact rows are recomputed through `evaluate` and compared. Both view-models return no numeric field for unsupported results, and money formatting is integer-only. I found no release-blocking defect in the build or the view-models. The weaker part is Path_Guard, which only fires when a command or path literally mentions a protected word. Several plain bypasses get through, and one tool is not covered by the hook matcher.

Watch for: (1) the hook matcher omits `control_pwsh_process` (likely); (2) Path_Guard allows wildcard, trailing-dot, parent-directory and `>nul\..` forms that reach `ground-truth/` and `approvals/` without a prompt (confirmed by running the script); (3) evidence and impact data are re-read from disk outside the digest-checked pack (confirmed, race only); (4) `outputs.json`, `evidence-text.json` and `impact-pairs.json` are outside the approval digest (confirmed by design, but the displayed units and scale are unapproved).

**Verdict**: APPROVED for the release gate and data path (no release-blocking finding). The Path_Guard findings are should-fix, because the signature and load-time digest are the enforcement and the guard is documented as a rail. NEEDS_CHANGES applies only if the README or video presents the guard as preventing agent writes or CLI runs.

## High-level view

The release gate is sound. Approval is checked first, the checked pack object is the one embedded in the site data, and a refused or failed release leaves no `dist/`. Both apps currently lack `approvals/approval.json` and `gate-report.json`, so `build:release` will refuse until the developer runs approve. That is expected, and the JP pack changed in `cca49fc` (Dec 3), so approve must come after that.

Evidence and impact are built by separate readers that reload `pack.json` and the ground-truth snapshot. Within one build the values agree with the verified pack unless a file changes mid-build. Their outputs are cross-checked (quote against hash-verified snapshot, impact against an independent `evaluate` loop), which is the right shape.

Unverified-case handling is fail-closed. A date fact in a listed month, or a later `snapshot-upper-bound` version that may already have been knowable, returns `UNVERIFIED_CASE`, and neither view-model renders a number for it. `explainBands` reuses `evaluate` for scope and temporal rules, then splits the same input, so it cannot show a breakdown for a case `evaluate` refuses.

Path_Guard classifies by mention. If a shell command mentions none of a protected path, the words attest/approve/keygen, or the CLI entry, it is not asked about. That design leaves destructive parent-directory operations, shell wildcards, Windows path normalization and a tool outside the matcher uncovered.

<details>
<summary>Issues (11)</summary>

1. **[should-fix] Hook matcher omits `control_pwsh_process`** — add it, and the other shell and write tool names the host exposes, to `matcher` in `guard-protected-paths.json:8`. The classifier already fails closed for unknown names, but it never runs for tools outside the matcher.
2. **[should-fix] Wildcard and Windows-normalized paths bypass PROT** — `ground-t*`, `appr?vals`, and `ground-truth.` (trailing dot, which Win32 strips) are allowed. Make PROT match prefix wildcards (`ground-`, `approv`) and add `.` and ` ` to `LA`.
3. **[should-fix] `>nul\..\..\` hides a write target from the redirect check** — `stripBenign` removes `>nul` and leaves the remaining path as a plain argument, so `Get-Content a >nul\..\..\apps\...\approvals\x` is classified as a clean read. Require the benign target to end at whitespace or end of input.
4. **[should-fix] Parent-directory and VCS operations are not asked about** — `Remove-Item apps\jp-child-allowance -Recurse -Force`, `git restore --source=HEAD~3 apps`, `git apply .scratch/p.diff` all return no prompt. Either ask on destructive verbs (Remove-Item, Move-Item, Copy-Item, `git restore|checkout|apply|stash|clean|reset|merge`) that target `apps/`, or say plainly in the README that these are uncovered.
5. **[should-fix] CLI run without the literal word `approve` is allowed** — `cd packages/core/dist/node; node cli.js ("app"+"rove")` is allowed because `CLI` needs the `node/cli` path and `WORD` needs the literal word. The `cwd` parameter can supply the directory. This is the documented "obfuscated" limit, but the README should not claim more than that.
6. **[should-fix] Evidence and impact re-read inputs outside the verified pack** — `site/build/evidence.ts:104` (`loadPack`) and `site/build/impact.ts:101,109` (`validateRulePack(readJsonFile(...))`, `readGroundTruthSnapshot`) read the files again after `checkApproval`. Pass the verified `pack` into both builders, or compare `canonicalDigest` of the re-read pack to the verified digest.
7. **[should-fix] Display metadata is unapproved** — `outputs.json` (unit, scale), `evidence-text.json` (translations, interpretations) and `impact-pairs.json` (titles, pairing) sit outside the digest. Changing `scale` after approval changes every displayed amount without invalidating approval. State this in the README trust boundary, or add a build check.
8. **[minor] Impact row `kind` is a heuristic** — `packages/core/src/impact.ts:101` labels a pair "correct-at-the-time-superseded" only when periods are equal and the after knowledge date is later. A pair with equal periods and equal or reversed knowledge dates, or `after.period < before.period`, is labeled "rule-change-between-periods". Expected keys present on only one side are dropped without a failure (line 109).
9. **[minor] Orphan evidence text keys are ignored** — `site/build/evidence.ts:39` does not fail when `evidence-text.json` has a key matching no citation id, so a renamed rule leaves silently stale translation text.
10. **[minor] Missing-record status can hide other failures** — `site/build/approval.ts:25,39`: when the record is missing and another file is unparseable, status becomes `not-approved` (`no-record`) instead of `failed`. Release still refuses either way.
11. **[minor] View-model edge cases** — US `view-model.ts:123,140` throws on a missing output value or metadata, which would crash the render instead of showing an unsupported view. JP `viewOf` silently skips an undefined output and can return `ok` with fewer rows than expected. `breakdown.ts:47` prints `$11,925.00 to ...` while its comment says `$11,925.01`.

</details>

<details>
<summary>Details</summary>

### Release gate in site/build.ts and site/build/approval.ts

`checkApproval` reads the approval inputs once, runs `verifyApproval` with the pinned trust anchor and the committed public key, and returns the parsed pack that was digest-checked. `build.ts:49` runs it for both apps via `Promise.all`; a release then calls `releaseFailures` and `process.exit(1)` before any file is written (`build.ts:51-57`). `dist/` and `.build-tmp-release` are removed at the start of a release run (`build.ts:41-46`), the build goes to the temp directory, and `renameSync` runs last, so a refused, failed or partially built release leaves no deployable directory. The embedded `pack` and `packDigest` in site data come from the same verified object (`build.ts:64-72`). The development build still writes `dist-dev/` and labels the app via `approvalLabel` ("Not approved by the developer"). I found no path that produces `dist/` without both apps `verified`.

Confirmed state: `apps/*/approvals/` holds only `approver.pub`, and neither app has `gate-report.json`. `npm run build:release` therefore refuses today. This is expected until the developer runs approve after the last pack edit.

Gap (issue 10): `recordMissing` (approval.ts:25) is computed from the record only. If the record is missing and, say, `gate-report.json` is unparseable, the `unparseable.length > 0` branch fires first and the mapped status is still `not-approved`. Release is refused in both cases, so this is a labeling problem only.

### Evidence and impact re-read their inputs

`buildEvidence(app)` calls `loadPack(app.dir)` (evidence.ts:104) and `buildImpact(app)` calls `validateRulePack(readJsonFile(join(appDir,"rules","pack.json")))` (impact.ts:101), then reads ground truth separately (impact.ts:109). `build.ts:71-72` invokes them after approval, inside the per-app loop. The spec's one-read intent (approval.ts header, Requirement 4.13) holds for the embedded pack but not for these two. A file edited between the approval check and these reads would yield evidence and impact figures from a pack that was not the verified one, while the embedded pack stays verified. This needs a concurrent writer to matter, so it is should-fix, not blocking. The fix is to pass `checked[i].pack` into both functions.

The quote check itself is correct. `loadSnapshot` recomputes the SHA-256 of `original.bin`, re-derives the text and compares `extracted.txt`. `checkCitation` compares the cited hash, enforces a minimum of 8 normalized characters, and does an NFKC whitespace-normalized substring test. It proves the quote exists in the snapshot and nothing about legal reading, which the module header says.

Display metadata (issue 7): the design states `outputs.json` and `evidence-text.json` live outside `rules/` so they do not change the pack digest (design.md:18-20). The consequence is that unit, scale, translation and interpretation text can change after approval with no failure. `impact-pairs.json` is safer: pairs reference locked ground-truth ids, `checkGroundTruthSnapshot` verifies the lock, and `buildImpact` recomputes each row through `evaluate`, so a changed pairing cannot invent a number. A changed `scale` would change how every number is displayed. I did not check whether the README trust-boundary text mentions this (unverified).

### Impact report in packages/core/src/impact.ts

Each side is evaluated with `outputs` set to the attested keys, and any `unsupported` result, throw, or value mismatch fails the whole report; no partial report is returned. Outputs must be safe integers. Aggregates are a changed/unchanged count per output key, never a sum, so currencies and units cannot be combined. `site/src/view.ts` groups rows per output key and formats with integer arithmetic and the unit from `outputs.json`.

Minor (issue 8): `kind` is derived from period equality and knowledge date order only. A pair with the same period and the same knowledge date, or with `after.period` earlier than `before.period`, gets "rule-change-between-periods". Only keys present in both `expected` objects become rows, so an attested output on one side is dropped silently. Both are visible in the label or count, not in a number, so they do not affect correctness of figures.

### UNVERIFIED_CASE and explainBands in evaluator.ts and model.ts

`unverifiedTargetMonth` compares year-month only. With `firstOnOrAfter` it returns the month of the first MM-DD on or after the anniversary, so leap days need no special case. It is only applied when `period` is an ISO date, and `checkScalar` returns `bad("UNVERIFIED_CASE", ...)` after the other date checks. The schema is `.strict()` and requires integer `afterYears >= 0`, and the JP pack lists ages 3, 12, 15, 18 and 22.

Case (c) in `evalRule` (evaluator.ts:246): after a version `v` resolves, any other version of the same rule with `knownFromBasis === "snapshot-upper-bound"`, `knownFrom > knowledgeDate`, and covering the period returns `UNVERIFIED_CASE`. This makes the 2024-10 JP version's snapshot date (2024-07-31) not read as a hard "known on" date. The check runs only for rules the evaluation actually reaches. The US pack uses `publication` and `enactment` bases, so the US "correct at the time, superseded" path is unaffected, and the US `supersededNote` still works.

`explainBands` calls `evaluate` first and returns its `unsupported` result unchanged, so scope, UNVERIFIED_CASE and temporal rules apply. It then resolves the same version, re-evaluates the input expression in a fresh context, applies the same `Math.max(0, ...)` clamp as the `bands` operator, and returns `total` from `evaluate`, not recomputed. The US breakdown is only built when the main view is `ok` (`main.tsx:241`).

### UNVERIFIED reasons in the two view-models

JP `evaluateForm` builds facts from raw form text, validates the knowledge date with `isIsoDate`, and passes everything else to `evaluate`; `viewOf` returns `{kind:"unsupported", reasons}` with no output array for unsupported results. US `buildView` turns unparseable wages into `WAGES_NOT_WHOLE_DOLLARS` or `WAGES_TOO_LARGE` before evaluating, and leaves an empty field out so the evaluator reports `MISSING_FACT`. `parseWholeDollars` builds cents by appending `00` to the digit string and rejects non-safe integers; no floating-point parsing. Both formatters use integer division and modulo only.

Edge cases (issue 11): US `buildView` and `formatRow` throw `Error` for a missing value or missing output metadata (view-model.ts:123, 140). That cannot happen when the evaluator and `outputs.json` are consistent, but it would crash the render rather than show an unsupported view. JP `viewOf` skips an undefined output, so a rules change that removes an output would render an `ok` view with fewer rows.

### Path_Guard classifier in .kiro/hooks/guard-protected-paths.mjs

The classifier first asks on the passphrase variable or private key. Otherwise a shell command is classified only when it mentions a protected path (`PROT`), one of attest/approve/keygen (`WORD`), or a CLI entry (`CLI`); in that case it is allowed only if every parsed segment is allowlisted read-only or test/build with no redirect, subshell or brace. A command that mentions none of the three returns null (line 165). File tools are checked on path-bearing fields only.

I ran the script on synthetic payloads. Results:

```
ASK    fs_write  apps/x/approvals/record.json
ASK    node packages/core/dist/node/cli.js verify ...        (verify is not human-only; false positive)
ASK    npm run approve / git -C apps/x/approvals checkout .
ALLOW  Set-Content -Path apps\jp-child-allowance\ground-t*\JP-01.json -Value x
ALLOW  fs_write path apps\jp-child-allowance\ground-truth.\JP-11.json
ALLOW  Get-Content a >nul\..\..\apps\jp-child-allowance\approvals\record.json
ALLOW  Remove-Item apps\*\appr?vals\* -Recurse
ALLOW  Remove-Item apps\jp-child-allowance -Recurse -Force
ALLOW  git restore --source=HEAD~3 apps
ALLOW  git apply .scratch/p.diff
ALLOW  cd packages/core/dist/node; node cli.js ("app"+"rove")
```

The cases that matter:

- Matcher (issue 1, `guard-protected-paths.json:8`): `fs_write|fs_append|str_replace|delete_file|execute_pwsh|execute_bash|smart_relocate`. The tool schema in this session also exposes `control_pwsh_process`, and the host may expose others. When driven directly the script asks for `control_pwsh_process` payloads (confirmed), but the hook is never invoked for it (likely; I could not confirm what `control_pwsh_process` executes).
- Wildcards and trailing dot (issue 2): `PROT` requires the literal segment `ground-truth` or `approvals` followed by a character in `LA` (line 37), and `.` and space are not in it. PowerShell expands `ground-t*` for existing files, and Win32 strips a trailing dot, so both reach the real directory (the wildcard write is likely; the trailing-dot write is likely but I did not write a file to check).
- `>nul\..` (issue 3): `stripBenign` (line 100) removes `>nul` when the next character is not `[a-z0-9._]`; `\` is allowed, so the rest of the path becomes an argument and the command reads as a clean read-only segment. Whether PowerShell resolves `nul\..\x` to a file in the current directory is possible but not confirmed.
- Parent-directory operations (issue 4): nothing in the command mentions a protected name, so `classifyShell` returns null at line 165. This is the main structural gap.
- CLI without the literal word (issue 5): requires obfuscation. The header lists it as a known limit.

For the human-only CLI, the confirmed asks cover the normal invocations: any of attest/approve/keygen as a word, the `node/cli.*` path, the `changeling` bin name, and the passphrase variable. A CLI run needs the passphrase and the private key, and those references trigger an ask. The enforcement remains the signature plus the loader digest check. A false positive: `verify` is asked about only because it shares the CLI entry.

### Tests and coverage

`scripts/guard-protected-paths.test.ts` (305 lines), `site/build/approval.test.ts`, `site/build/evidence.test.ts`, `site/build/impact.test.ts`, `packages/core/src/{unverified,explain-bands,impact}.test.ts`, `approval-canonical.test.ts` and `tests/rc/rc-1..10` were added. I did not read them or run them. Not tested, from what I could observe: the guard bypasses above; evidence or impact reading from the verified pack; a release run where `evidence-text.json` has orphan keys; a US view-model crash path.

</details>

<details>
<summary>File map</summary>

Full diff: `git diff cc48fe4..HEAD`.

- `site/build.ts`: build orchestrator, approval gate, release temp-dir rename
- `site/build/approval.ts`: maps `verifyApproval` to `ApprovalInfo`, refusal text
- `site/build/evidence.ts`: evidence entries with quote and hash check
- `site/build/impact.ts`: impact data with lock check and independent recomputation
- `packages/core/src/impact.ts`: `buildImpactReport` over attested pairs
- `packages/core/src/evaluator.ts`, `model.ts`: `UNVERIFIED_CASE`, `unverifiedMonths`, `explainBands`
- `packages/core/src/site-data.ts`: site data contract types
- `.kiro/hooks/guard-protected-paths.{mjs,json}`: Path_Guard classifier and matcher
- `apps/jp-child-allowance/rules/pack.json`: adds `unverifiedMonths` to the birth-date fact
- `apps/*/web/src/*`: view-models, evidence views, UI
- `site/src`, `site/shared`: landing and impact pages, labels
- `tests/rc/*`, `scripts/guard-protected-paths.test.ts`, package tests: release-critical and unit tests
- `README.md`, `docs/*`, `.kiro/specs/checkpoint-2-delivery/*`: records and spec

</details>
