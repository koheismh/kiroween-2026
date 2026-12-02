# Design Document

## Overview

This design turns the two rule packs into two static Vite + Preact apps, a landing page, a build-time approval gate, and a pure impact-report function. It reuses existing tested code (`evaluate`, `verifyApp`, `verifyCitations`, `checkGateReport`) and adds no schema change. Review findings are used as evidence only and are not re-verified here (`docs/spikes/checkpoint-2-review.md`).

Key decisions:

| Decision | Choice | Reason |
|---|---|---|
| Production US pack | Keep S1 pack, `knownFrom` 2025-07-04 (enactment). S5 candidate stays experimental evidence. | Developer decision, recorded in `docs/decisions.md`. |
| Approval at build | Build script calls `verifyApp` per app and writes an Approval_Status into site data. Failure with a record present exits nonzero. No record gives `not-approved`. | Reuses tested code. The site can be built before the Developer runs `approve`. |
| Browser re-verification | Optional. `verifyPayloadWeb` checks only a signature over a payload, so the site claims "verified at build time" unless a fuller check is added and tested in Node against `verifyApproval`. | Time. Review blocker 2 notes that `webverify.ts` does not recompute digests. |
| Translations | App-side file `apps/<app>/web/evidence-text.json`, keyed by citation id. Not under `rules/`, so the pack digest does not change. | Citation schema has no translation field. A schema change forces a gate rerun. |
| Impact report | Pure function in `packages/core/src/impact.ts`. The cases come from app-side Synthetic_Case files. | Domain-neutral core, no clock, no network. |
| Layout | `apps/<app>/web/` per app (own UI), shared `site/` for landing page and build scripts. | Product steering layout. Apps share only `packages/core`. |

## Architecture

```mermaid
flowchart LR
  P[apps/*/rules/pack.json] --> B[site build script]
  A[apps/*/approvals] --> V[verifyApp]
  V --> B
  S[apps/*/sources] --> C[verifyCitations on evidence quotes]
  C --> B
  T[apps/*/web/evidence-text.json] --> B
  K[apps/*/web/synthetic-cases.json] --> I[buildImpactReport]
  P --> I
  I --> B
  B --> D[dist: static files]
  D --> JP[JP_App]
  D --> US[US_App]
  D --> L[Landing_Page + Impact_Report page]
```

The build script runs in Node. It never reads private keys and never runs `approve`, `attest`, or `keygen`. The apps run `evaluate` in the browser on the pack embedded in site data.

## Components and Interfaces

### `packages/core/src/impact.ts` (new, pure)

```ts
export interface ImpactCase { id: string; facts: Facts; period: string; verified: boolean; unverifiedReason?: string }
export interface ImpactRow { id: string; before: EvalResult; after: EvalResult; deltas: Record<string, number>; status: "changed" | "unchanged" | "unsupported" }
export interface ImpactReport {
  label: "historical replay"; casesLabel: "synthetic cases";
  knowledgeDates: { before: string; after: string };
  verifiedCount: number; unverifiedCount: number;
  rows: ImpactRow[];               // verified only
  unverified: { id: string; reason: string }[];
  totals: Record<string, { sum: number; changed: number }>; // verified only
}
export function buildImpactReport(pack: RulePack, cases: ImpactCase[], dates: { before: string; after: string }): ImpactReport;
```

A case with `verified: false`, or whose evaluation is `unsupported`, goes to `unverified` and never into `totals`. A row where `before` differs from `after` is labeled "correct at the time, superseded" in the UI, never "error". Cases come from `ground-truth-candidates/candidates.json` and new Synthetic_Case files. Candidates are not ground truth and are used here only as labeled synthetic cases.

### Site build (`site/build.ts`)

1. For each app, call `verifyApp`. Map the result to `verified` (with key id and pack digest), `not-approved` (record missing), or `failed` (exit nonzero, name app and code).
2. For each Evidence_Entry, run the quote check with the same normalization as `verifyCitations`. Fail the build on a mismatch.
3. Build the Impact_Report with `buildImpactReport`, recompute with an independent loop over `evaluate`, and fail if any number differs.
4. Emit `site-data.json` (packs, statuses, evidence, impact) and run Vite.

### Apps

- `apps/jp-child-allowance/web`: household editor with a list of children (birth date, supported flag), period and "as known on" date controls, result, trace, evidence view, unsupported reasons. The age-3 boundary month result is labeled `unverified`.
- `apps/us-tax-estimator/web`: wage form (tax year, filing status, wages), period and "as known on" date controls, a bracket-by-bracket breakdown, result, trace, evidence view. A caveat states the rate schedule vs Tax Table difference.
- Both: a view-model function `toView(result, status)` (pure, in each app) that formats money with a currency label, and shows "Demonstration estimate, not legal or tax advice", the knowledge date, the period, and "Not approved by the developer" when the status is `not-approved`.

### Evidence_View

`buildEvidence(pack, trace, evidenceText)` returns one Evidence_Entry per rule version in the trace: snapshot id and SHA-256 from the citation, original URL and publisher from the snapshot `meta.json`, quote (labeled "official source text"), translation (labeled "non-official translation"), interpretation (labeled "project interpretation, not verified by the citation check"), and unresolved questions. Missing text is rendered "not provided".

### Path_Guard

`.kiro/hooks/guard-protected-paths.mjs` gains a second pattern, `/\b(attest|approve|keygen)\b/i`, applied to the serialized tool input. The `ground-truth-candidates` exclusion stays. Tests in `.kiro/hooks/guard-protected-paths.test.ts` feed payloads to the script.

### Documents

README rewrite (purpose, URLs, quick start, trust boundary with the passphrase wording, honest Kiro usage including the S5 and Crew failures, disclaimers, prior art, fallback statement, not-verified list), snapshot attribution with a license note covering `apps/*/sources/**`, and the landing page in `site/`. `docs/submission-checklist.md` tracks the Developer's rule review with `unverified` status.

## Data Models

- `SiteData`: `{ apps: { id, pack, approval: { status, keyId?, packDigest?, code? }, evidence: EvidenceEntry[] }[], impact: ImpactReport[], builtFrom: { commit } }`. No date from the system clock is embedded.
- `EvidenceEntry`: `{ citationId, snapshotId, sha256, url, publisher, quote, translation | null, interpretation | null, unresolved: string[] }`.
- `evidence-text.json`: `{ [citationId]: { translation?: string, interpretation?: string, unresolved?: string[] } }`.
- Impact case files: `{ id, facts, period, verified, unverifiedReason?, source }`, labeled synthetic.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: View matches evaluator

For any pack, facts, period, and knowledge date, the app view-model shows the same output values (or the same unsupported reason code) as `evaluate` returns for the same inputs, and a view of an `unsupported` result contains no numeric result field.

**Validates: Requirements 3.3, 3.4, 3.8, 3.9**

### Property 2: Tampered packs fail approval

For any approved app directory and any single-byte change to its pack file, `verifyApp` returns a failure.

**Validates: Requirements 4.1, 4.3, 4.9**

### Property 3: Evidence entries follow the trace

For any evaluation trace, the Evidence_View contains exactly one entry per rule version in the trace, and every entry whose translation or interpretation is absent from the text file shows "not provided" for that field.

**Validates: Requirements 6.1, 6.9**

### Property 4: Impact totals use verified cases only

For any list of cases with mixed verified flags, the report totals and counts equal those computed over the verified, supported subset alone, and `verifiedCount + unverifiedCount` equals the number of cases.

**Validates: Requirements 7.3, 7.4, 7.5, 7.6**

### Property 5: Impact report is deterministic and order independent

For any list of cases and any permutation of it, `buildImpactReport` returns equal totals, and calling it twice on the same input returns equal reports.

**Validates: Requirements 7.8, 7.9, 14.1**

### Property 6: Impact rows match the evaluator

For any verified case, the row's `before` and `after` equal `evaluate` at the two knowledge dates, `deltas` equal their difference per output key, and a row is `changed` exactly when some delta is nonzero.

**Validates: Requirements 7.1, 7.3, 7.10, 14.6**

### Property 7: Guard asks on protected input

For any tool input object that contains, in any field, a `ground-truth` or `approvals` path segment or the word `attest`, `approve`, or `keygen`, the Path_Guard returns `ask`. For any input whose only protected-looking text is `ground-truth-candidates`, it returns no decision.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

## Error Handling

| Condition | Behavior |
|---|---|
| `verifyApp` failure with a record present | Build exits nonzero, prints app and failure code. |
| No approval record | Status `not-approved`. The apps show "Not approved by the developer". |
| Evidence quote not found in snapshot | Build exits nonzero, names the citation id. |
| Impact number differs from recomputation | Build exits nonzero. |
| Unsupported or missing facts | App shows reason code and plain-English text, no number. |
| Browser lacks `crypto.subtle` | If browser verification exists, show the build-time status and say browser verification did not run. |

## Testing Strategy

Property-based testing applies to the pure layers (view-model, impact report, evidence builder, tamper check, hook script). It does not apply to UI rendering, README and landing-page content, deployment, or the Developer steps; those use example tests, a build smoke test, and manual checks by the Developer.

- Library: `fast-check` with Vitest (one new dev dependency, justified by seven properties). Each property is a single test with at least 100 runs, tagged `Feature: checkpoint-2-delivery, Property N: <title>`.
- Example tests: build exits nonzero on a failing `verifyApp` in a temp app directory, `not-approved` when no record exists, quote mismatch fails the build, landing page has no third-party request (static check), pack and S5 files unchanged (`git diff --quiet` on named paths).
- Not tested: Autopilot mode and sub-agent sessions for the hook, Firefox and Safari, deployment. The Records say so.
- The Agent does not run `approve`, `attest`, or `keygen`. Tests use a temporary key in a temp directory.
- Fallback: if apps are not running on approved packs by Dec 3, 23:00 JST, the build keeps steps 1 to 4 of the site build, ships a generated static impact page, and the README says so.
