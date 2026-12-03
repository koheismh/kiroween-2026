# Design Document

## Overview

This design turns the two rule packs into two static Vite + Preact apps, a landing page, a build-time approval gate with separate development and release modes, and a pure impact-report function over attested before/after pairs. It reuses existing tested code (`evaluate`, `verifyApproval`, `readApprovalInputs`, `verifyCitations`, `checkGateReport`, `canonicalDigest`, `readGroundTruthSnapshot`). It adds one optional scope field for date facts (`unverifiedMonths`) and one evaluator rule, both domain-neutral, so that known unverified cases return no number. Citations are unchanged. Review findings are used as evidence only and are not re-verified here (`docs/spikes/checkpoint-2-review.md`).

Key decisions:

| Decision | Choice | Reason |
|---|---|---|
| Production US pack | Keep S1 pack, `knownFrom` 2025-07-04 (enactment). S5 candidate stays experimental evidence. | Developer decision, recorded in `docs/decisions.md`. |
| Build modes | Development_Build allows `not-approved` and `failed` packs, with "Development build" on every page and "Not approved by the developer" next to every result. Release_Build requires `verified` for both apps, deletes any old release output first, and writes output only on success. | Developer directive 2026-12-03. Agents can work before the Developer approves; nothing unapproved can be deployed by accident. |
| Verification point | Build time only. Browser re-verification is deferred. The site claims "verified at build time". | Developer directive 2026-12-03. `verifyPayloadWeb` checks a signature only; a full browser check is not needed for the release. |
| Shipped pack | The build reads each app's files once (`readApprovalInputs`, record, key, anchor), runs `verifyApproval` on those parsed objects, and embeds the same pack object in site data. | Removes a gap between the verified pack and the shipped pack. |
| Tamper semantics | Digests are Canonical_Digests. Content changes fail, formatting-only changes pass, unparseable files fail. Tests and README say exactly this. | The earlier "any byte" wording was wrong for canonical JSON. |
| Known unverified cases | Date facts gain `unverifiedMonths`; the evaluator adds the `snapshot-upper-bound` rule. Both return `UNVERIFIED_CASE`. The JP pack declares its months as data. | Developer directive: suppress numbers for cases the records list as unverified, without app-side rule logic. |
| Impact report | Pure `buildImpactReport` over Impact_Pairs (attested examples with equal facts). The build fails if a value differs from the attested `expected`. No money sums or averages; counts only. | Developer directive: both results need recorded source checks; never combine outputs or currencies. |
| Output units | `apps/<app>/outputs.json` (Output_Metadata), outside `rules/`. | Display data must not change the pack digest. |
| US breakdown | `explainBands` in `packages/core` evaluates the `bands` input through the evaluator and returns per-band rows. | No app-side tax logic. |
| Translations | `apps/<app>/web/evidence-text.json`, keyed by citation id, outside `rules/`. | Citation schema has no translation field. |
| Crew in the workflow | Static landing-page step quoting the three existing S5 `review.md` recommendation lines, linked at Crew commit `f52cf21`. | Developer directive: visible, no new integration code. |
| Layout | `apps/<app>/web/` per app, `site/` for the landing page, impact page, and build orchestrator, `tests/rc/` for the RC_Suite. | Apps share only `packages/core`. |
| Parallel work | Lanes with fixed file ownership, local branches in git worktrees outside the workspace, merged by the integrator at checkpoints (tasks.md, "Execution plan"). Needs the Developer's OK under the git-workflow steering; fallback is one working tree where lanes do not commit. | Speed without concurrent edits to shared files. |

## Architecture

```mermaid
flowchart LR
  P[apps/*/rules/pack.json] --> R[read once]
  A[apps/*/approvals + trust-anchor.json] --> R
  G[apps/*/gate-report.json + ground-truth.lock] --> R
  R --> V[verifyApproval]
  V -->|release: both verified, else exit 1| B[site/build.ts]
  V -->|development: any status| B
  S[apps/*/sources] --> C[quote check, verifyCitations normalization]
  C --> B
  T[apps/*/web/evidence-text.json] --> B
  O[apps/*/outputs.json] --> B
  K[apps/*/impact-pairs.json + ground-truth/] --> I[buildImpactReport]
  R --> I
  I --> B
  B -->|development| DD[dist-dev/]
  B -->|release| D[dist/]
  D --> JP[JP_App]
  D --> US[US_App]
  D --> L[Landing_Page + Impact_Report page]
```

The build runs in Node. It never reads private keys and never runs `approve`, `attest`, or `keygen`. The apps run `evaluate` in the browser on the pack embedded in site data.

## Components and Interfaces

### Known unverified cases (`packages/core`, model and evaluator)

Date fact scope, new optional field:

```ts
unverifiedMonths?: { afterYears: number; firstOnOrAfter?: string /* "MM-DD" */ }[]
```

For a date value D and the evaluation period P, the target month is:
- without `firstOnOrAfter`: the year-month of D's `afterYears`-th anniversary, (D.year + afterYears)-D.month;
- with `firstOnOrAfter` = MM-DD: the year-month of the first MM-DD on or after that anniversary, which is (D.year + afterYears)-MM if D's MM-DD is on or before MM-DD, else (D.year + afterYears + 1)-MM.

If P's year-month equals a target month, `normalizeFacts` adds `{ code: "UNVERIFIED_CASE", path, message }`. Only months are compared, so February 29 needs no special case.

JP pack declaration on `children.item.birthDate`: `[{ "afterYears": 3 }, { "afterYears": 12, "firstOnOrAfter": "03-31" }, { "afterYears": 15, "firstOnOrAfter": "03-31" }, { "afterYears": 18, "firstOnOrAfter": "03-31" }, { "afterYears": 22, "firstOnOrAfter": "03-31" }]`. A pack test checks that every `throughMarch31After` age in the JP pack has an entry.

Evaluator rule (case c): in `evalRule`, after `resolveVersion` returns version V, if another version W of the same rule covers the period, has `knownFromBasis` `snapshot-upper-bound`, and has `knownFrom` after the knowledge date, stop with `UNVERIFIED_CASE` and the rule id. If no version qualifies, `NO_RULE_FOR_PERIOD` stays as today.

Effect checked by reasoning while writing this design, to be confirmed by tests: none of the 14 attested examples falls in a target month or in a case (c) window (all periods are 2024-09-01, 2024-10-01, or 2025-12-31). Agent-suggested candidates that do (for example `jp-12-replay-before-reform-known`) are updated to expect `UNVERIFIED_CASE`.

### `explainBands` (`packages/core`, evaluator)

```ts
export function explainBands(pack: RulePack, input: EvalInput, ruleId: string):
  | { kind: "ok"; input: number; rows: { from: number; to: number | null; bps: number; amountInBand: number }[]; total: number }
  | { kind: "unsupported"; reasons: Reason[] };
```

It resolves the rule version, evaluates the `bands` expression's `input` through the evaluator (same scope checks and temporal rules), and returns the amount of the input in each band. `total` equals the rule's own result. The US_App shows per-band amounts and rates and the evaluator total; it does not add rounded per-band tax figures.

### `packages/core/src/impact.ts` (pure)

```ts
export interface ImpactSide {
  exampleId: string; sourceId: string; locator: string; attester: string;
  period: string; knowledgeDate: string;
  facts: Record<string, unknown>; expected: Record<string, FactValue>;
}
export interface ImpactPairInput { id: string; title: string; before: ImpactSide; after: ImpactSide }
export interface ImpactRow {
  pairId: string; output: string; before: number; after: number; delta: number;
  kind: "correct-at-the-time-superseded" | "rule-change-between-periods";
  beforeRef: { exampleId: string; sourceId: string; locator: string };
  afterRef: { exampleId: string; sourceId: string; locator: string };
}
export interface ImpactReport {
  appId: string;
  labels: ["historical replay", "synthetic cases (invented households; expected values derived with ChatGPT's help, attested by the developer against official sources, spot-checked, not blind)"];
  rows: ImpactRow[];                                            // one per pair and compared output key
  counts: Record<string, { changed: number; unchanged: number }>; // per output key; the only aggregate
}
export type ImpactFailure =
  | { kind: "facts-differ"; pairId: string }
  | { kind: "unsupported"; pairId: string; side: "before" | "after"; reasons: string[] }
  | { kind: "value-mismatch"; pairId: string; side: "before" | "after"; output: string; expected: FactValue; actual: Scalar }
  | { kind: "non-integer-output"; pairId: string; output: string };
export function buildImpactReport(pack: RulePack, pairs: ImpactPairInput[]):
  { ok: true; report: ImpactReport } | { ok: false; failures: ImpactFailure[] };
```

Facts are compared with `canonicalize`. The compared outputs are the keys present in both `expected` objects. `kind` is `correct-at-the-time-superseded` when both periods are equal and the after knowledge date is later, otherwise `rule-change-between-periods`. Rows are sorted by pair id and output key, so the result does not depend on input order. There is no field for sums, averages, or cross-output totals.

The node layer (`site/build/impact.ts`) reads `impact-pairs.json` (`[{ id, title, before: "<example id>", after: "<example id>" }]`), takes the examples from one `readGroundTruthSnapshot` read, fails if the lock check fails or an id is missing, builds `ImpactSide` values, calls `buildImpactReport`, recomputes every row with a separate loop over `evaluate`, and fails on any difference or on an output key without Output_Metadata.

### Site data contract (`packages/core/src/site-data.ts`, types only)

```ts
export type BuildMode = "development" | "release";
export interface ApprovalInfo { status: "verified" | "not-approved" | "failed"; keyId?: string; packDigest?: string; code?: string; detail?: string }
export interface OutputMeta { label: string; unit: "JPY" | "USD" | "count"; scale: number; per: string }
export interface EvidenceEntry { citationId: string; ruleVersion: string; snapshotId: string; sha256: string; url: string; publisher: string; quote: string; translation: string | null; interpretation: string | null; unresolved: string[] }
export interface AppSiteData {
  appId: string; buildMode: BuildMode; approval: ApprovalInfo;
  pack: RulePack; packDigest: string; outputs: Record<string, OutputMeta>;
  evidence: EvidenceEntry[]; impact: ImpactReport; builtFrom: { commit: string };
}
```

No date from the system clock is embedded. `citationId` is `<ruleId>@<versionId>#<index>`.

### Site build (`site/build.ts` and `site/build/*.ts`)

`node site/build.ts --mode development|release`. Modules have separate owners so they can be built in parallel:

1. `site/build/approval.ts`: per app, read the inputs once, run `verifyApproval`, map to `ApprovalInfo` (record missing gives `not-approved`; any other failure gives `failed` with the code). In release mode, collect failures for both apps, print each app with status and code, and exit 1 before any output is written.
2. `site/build/evidence.ts`: build one Evidence_Entry per citation, with URL and publisher from the snapshot `meta.json`; check every quote with `verifyCitations` normalization; fail on a mismatch; render missing translation or interpretation as `null` (the apps show "not provided").
3. `site/build/impact.ts`: as above.
4. `site/build.ts`: write `AppSiteData` per app into a generated directory (gitignored), then run Vite for the landing page and both apps. Development output goes to `dist-dev/`, release output to `dist/`. A release build deletes `dist/` first and builds into a temporary directory that is renamed to `dist/` only after every step passed.

### Apps

- Every scope fact has a visible input, registered in `apps/<app>/web/src/facts.ts` as `FACT_INPUTS` (paths such as `children[].birthDate`). RC-6 compares it with `pack.scope.facts`.
- `apps/jp-child-allowance/web`: household editor (`recipientIncomeYen`, `dependents`, children list with `birthDate` and `supported`), evaluation month, "as known on" date, result, trace, evidence view, unsupported reasons in plain English including `UNVERIFIED_CASE`.
- `apps/us-tax-estimator/web`: wage form (`wagesCents` as whole dollars, `filingStatus`, `age65OrOlder`, `blind`, `claimedAsDependent`), tax year 2025, "as known on" date, breakdown from `explainBands`, result, trace, evidence view, rate schedule vs Tax Table caveat. Loads only the production pack.
- Both: a pure view-model per app formats values with Output_Metadata, and shows the disclaimer, the knowledge date, the period, the build mode, and the approval label. A view of an `unsupported` result has no numeric field.

### Evidence_View

Selects the Evidence_Entries whose `ruleVersion` appears in the result trace. Labels: "official source text", "non-official translation", "project interpretation, not verified by the citation check", and "quote exists in snapshot" for the check.

### Landing page and impact page (`site/`)

- First screen: concrete before/after figures from Impact_Pairs, one line of household facts each, each in its own currency and period, for example JP-01 to JP-02 (three children, monthly allowance 35,000 to 50,000 yen per month) and US-01 to US-02 (single filer, 50,000 dollars wages, tax 3,961.50 to 3,871.50 dollars for tax year 2025). Figures come from site data, never typed by hand. Then links to both apps.
- Workflow: snapshot, diff, agent-drafted proposal (S5 run 1 failed the citations gate), deterministic gates, "Crew review (advice, not approval)" with the three existing S5 recommendation lines and their provenance, human approval, impact report.
- Approval status per app, honesty statements, Kiro usage disclosure, prior art, attribution footer.
- Impact page: all rows, grouped by app and output key, with source references, the counts, and the comparison kind labels. No totals.

### Path_Guard

The script classifies each call (implemented in 71a9cfc, same rules as Requirement 8). File tools (write, append, replace, delete, move): ask only when a path field names a `ground-truth` or `approvals` segment, the trust anchor, or an approver key file; content fields (`text`, `oldStr`, `newStr`, `content`) are never inspected. Shell tools (`execute_pwsh`, `execute_bash`, or any input with a `command` field when the tool name is unknown): ask when any field other than `description` or `explanation` references `CHANGELING_PASSPHRASE` or the approver private key; ask when the command mentions `attest`, `approve`, `keygen`, the CLI entry point, or a protected path, unless every command segment is an allowlisted read-only inspection or test/build command with no redirection, subshell, script block, or wrapper; ask for any command it cannot parse (fail closed). Input that names only `ground-truth-candidates` gets no decision. Tests run the script with payloads (`scripts/guard-protected-paths.test.ts`).

### Documents

README rewrite (purpose; first, the same before/after figures and links as the landing page; quick start for `npm run dev` and `npm run build:release`; trust boundary with canonical digests and the passphrase wording; honest Kiro usage including the S5 and Crew failures; disclaimers; prior art; fallback statement; not-verified list; Developer steps). Snapshot attribution and a license note covering `apps/*/sources/**`. `docs/submission-checklist.md` tracks the Developer's rule review with `unverified` status.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: View matches evaluator
For any pack, facts, period, and knowledge date, the app view-model shows the same output values (or the same unsupported reason codes) as `evaluate`, and a view of an `unsupported` result contains no numeric field.
**Validates: Requirements 3.3, 3.4, 3.8, 3.9, 16.5**

### Property 2: Content changes fail approval, formatting does not
For any approved app directory: any change to the parsed content of the pack, gate report, or lock makes the verifier fail and name `pack-digest`, `gate-digest`, or `gt-lock`; an unparseable file fails; a formatting-only rewrite (indentation, key order, line endings, `1.5e6` for `1500000`, `\u00a7` for `§`) passes.
**Validates: Requirements 4.1, 4.3, 4.9**

### Property 3: Evidence entries follow the trace
For any trace, the Evidence_View has exactly the entries of the rule versions in the trace, and a missing translation or interpretation shows "not provided".
**Validates: Requirements 6.1, 6.9**

### Property 4: Impact rows equal attested values
For any accepted Impact_Pair, each row's before and after values equal both the evaluator result and the attested `expected` value, and `delta = after - before`. A pair with differing facts, an `unsupported` side, or a mismatch makes the build fail.
**Validates: Requirements 7.1, 7.3, 7.4, 7.10**

### Property 5: Impact report is deterministic and order independent
For any pair list and any permutation of it, `buildImpactReport` returns an equal report, and two calls on the same input return equal reports.
**Validates: Requirements 7.8, 7.9, 14.1**

### Property 6: No cross-unit aggregation
The report type has no sum or average fields; every row carries one output key of one app; counts are per output key only.
**Validates: Requirements 7.5, 7.6, 10.14**

### Property 7: Guard asks on protected input
For any file-tool call whose path field names a `ground-truth` or `approvals` segment, the trust anchor, or an approver key file, the guard returns `ask`. For any shell input with a passphrase or private-key reference in a field other than `description` or `explanation`, and for any shell command that mentions `attest`, `approve`, `keygen`, the CLI entry point, or a protected path and is not entirely allowlisted read-only or test/build segments (or cannot be parsed), it returns `ask`. For input whose only protected-looking text is `ground-truth-candidates`, for file-tool content fields that mention the command words, and for allowlisted read-only and test/build shell commands, it returns no decision.
**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

### Property 8: Known unverified cases have no number
For any facts whose evaluation month is a declared target month, and for any knowledge date inside a case (c) window, `evaluate` returns `unsupported` with `UNVERIFIED_CASE` and no values. For any input outside those cases, the result is unchanged from before the change.
**Validates: Requirements 16.1, 16.2, 16.4, 16.7**

### Property 9: Release requires both approvals
A Release_Build succeeds only if both apps are `verified`; otherwise it exits nonzero, names each failing app, and leaves no `dist/`. A Development_Build succeeds with any status and marks every page. The pack in site data has the Canonical_Digest that was verified.
**Validates: Requirements 4.3, 4.4, 4.13, 4.14, 11.8**

### Property 10: Every scope fact is a visible input
For each app, `FACT_INPUTS` equals the fact paths of `pack.scope.facts`, and the view-model passes no value that is not in `FACT_INPUTS`.
**Validates: Requirements 3.1, 3.2, 3.13**

## RC_Suite (required, focused)

Black-box tests in `tests/rc/`, written from this spec by a lane that does not implement the features, run by `npm run test:rc`. Temp directories and temporary keys only. Never real `approvals/`, `ground-truth/`, `attest`, or `approve`.

| Id | Checks | Property |
|---|---|---|
| RC-1 | Release refusal: one app `not-approved`, one app `failed` (pack content changed after a temp approval), both `verified` (temp key, temp copies of both real apps). Refusal names app, status, and code, and leaves no `dist/`. | 9 |
| RC-2 | Development build with unapproved apps succeeds; site data marks `development`; output is in `dist-dev/`. | 9 |
| RC-3 | Canonical tamper alignment for pack, gate report, and lock, including formatting-only rewrites that pass. | 2 |
| RC-4 | Shipped pack digest equals the verified digest; the US site data pack equals `apps/us-tax-estimator/rules/pack.json`; no file under `proposals/` is read by the build. | 9 |
| RC-5 | `UNVERIFIED_CASE` for (a) a child whose third birthday is in the period month, including a birthday on the 1st, (b) each window-closing March for ages 12, 15, 18, 22, (c) JP period 2024-10-01 with knowledge 2024-07-30; US-01 to US-04 inputs unchanged; all 14 attested examples pass. | 8 |
| RC-6 | `FACT_INPUTS` equals the scope facts for both apps. | 10 |
| RC-7 | Impact: a non-attested id, differing facts, an `unsupported` side, and an expected-value mismatch each fail; the real pairs produce the attested values; no row mixes apps or outputs. | 4, 5, 6 |
| RC-8 | A displayed quote that is not in its snapshot fails the build. | 3 |
| RC-9 | Guard payloads for criteria 8.1 to 8.4, including `node ... approve --app x` and a file write whose text mentions `approve`. | 7 |
| RC-10 | `git diff --quiet <spec-start commit> -- <S5_Evidence paths> apps/us-tax-estimator/rules/pack.json`; the production pack keeps `2025-revised` with `knownFrom` 2025-07-04 and basis `enactment`. | none |

Lanes also write unit tests for their own modules. `fast-check` may be used for Properties 2, 5, and 8; table-driven tests are acceptable.

## Error Handling

| Condition | Behavior |
|---|---|
| Release_Build with an app not `verified` | Exit 1 before output; print each app, status, and code; no `dist/`. |
| Development_Build with an app not `verified` | Build succeeds; "Development build" on every page; "Not approved by the developer" or "Approval check failed: <code>" next to every result. |
| Evidence quote not found in snapshot | Build exits nonzero, names the citation id. |
| Impact pair invalid or number differs from recomputation | Build exits nonzero, names the pair and output. |
| Output key without Output_Metadata | Build exits nonzero. |
| Unsupported, missing, or `UNVERIFIED_CASE` | App shows reason code and plain-English text, no number. |

## Testing Strategy

- RC_Suite as above, required at the checkpoint that introduces each test and at every later checkpoint.
- Unit tests per lane for new core functions, build modules, and view-models.
- UI smoke at checkpoints CP2 and CP3: headless Edge or Chrome (as in `spikes/s3/browser-verify.mjs`) loads each built page at width 360 with `--dump-dom`; the check looks for the key labels and an error marker the pages set on `window.onerror`. A static scan of built assets finds no request URL to a third-party host (links are allowed).
- Not tested: Autopilot mode and sub-agent sessions for the hook, Firefox and Safari, deployment, browser-side verification (deferred). The Records say so.
- The Agent does not run `approve`, `attest`, or `keygen`. Tests sign temp copies with temporary keys through library functions.
- Fallback: if both apps are not running on approved packs by Dec 3, 23:00 JST, ship the release build with build-time verification and a generated static impact page, and the README says so.
