# Requirements Document

## Introduction

This spec covers delivery after Checkpoint 2. The developer's decision is GO-WITH-CONDITIONS. The spikes S1 to S5 are finished (`docs/spikes/s1.md` to `s5.md`). The remaining work turns the spike results into two usable static web apps, a public English landing page, and a submission-ready repository.

Priorities, in order:

1. Two distinct usable apps: `jp-child-allowance` and `us-tax-estimator`.
2. Build-time approval verification.
3. Impact reporting.
4. A compelling English landing page.
5. Public deployment.

Schedule (JST): local completion by Dec 3, 23:00. Public release on Dec 4. Internal deadline Dec 4 evening. Submission deadline Dec 5, 07:00.

Decisions carried in from Checkpoint 2:

- The S1 production US pack stays, with the July 4, 2025 enactment date for the revised standard deduction. The S5 proposals stay as historical experimental evidence and are not production.
- Human-only approval and the deterministic runtime stay unchanged.
- Build-time verification is the default. Browser re-verification is deferred (decided 2026-12-03, recorded in `docs/decisions.md`). Other nonessential hardening may be deferred if the schedule requires it, and each deferral is recorded.
- Review items C (Crew CLI command) and F (spec cleanup) and the minor issues (`toString` unknown-fact check, `appId` in the approval payload, UTC approval date) are out of scope unless time remains after the core tasks. The Crew review is shown from existing S5 evidence instead (Requirement 10).

Refinements by the Developer (2026-12-03), applied without adding top-level tasks:

- Unapproved packs are allowed only in development builds. A release build requires a verified approval for both apps (Requirement 4).
- Known unverified cases return no number, and every required input fact is visible in the apps (Requirements 3 and 16).
- The impact report uses only before/after pairs whose two results both have a recorded source check, and never combines different outputs or currencies (Requirement 7).
- The landing page leads with concrete before/after money figures and links to both apps, and shows the existing S5 Crew reviews in the workflow (Requirement 10).
- Tamper tests follow the canonical JSON digest, and focused release-critical regression tests are required (Requirements 4 and 15).
- Fallback: if both apps are not running locally on approved packs by Dec 3, 23:00 JST, the project ships build-time verification only and a generated static impact page, keeps the Crew review as recorded output, and states this in the README.
- The product steering out-of-scope list still applies: live crawling or monitoring, runtime LLM calls, accounts or databases, real user data, a general rule DSL or authoring UI, auto-merge or auto-deploy, translation pipelines, and full coverage of either domain.

Facts found while reading the records (for the reader of this spec):

- `docs/decisions.md` holds the Checkpoint 2 verdict table (2026-12-02) but does not yet state the GO-WITH-CONDITIONS decision or its conditions. Requirement 1 closes that gap.
- No real approval record exists. `approve` and `attest` were never run by an agent, and they remain human steps.
- The Kiroween 2026 rules page (`https://kiroween.devpost.com/rules`) and the main page returned HTTP 403 to the agent again while this spec was written. The page content was not read. Requirement 12 handles this.
- The independent review was supplied and is saved verbatim at `docs/spikes/checkpoint-2-review.md`. It was written by a separate Claude Opus session and its findings were not independently re-verified by the agent writing this spec. This spec covers only the findings the Developer scoped in (Requirement 13).
- The "CLI guard gap" is the review's item A: the PreToolUse hook regex does not match the `attest`, `approve`, or `keygen` CLI commands, and the README says an agent "that lacks the private key" cannot approve although the real protection is the passphrase, which `approve` also accepts from the `CHANGELING_PASSPHRASE` environment variable. Requirement 8 covers this.

## Glossary

- **Developer**: The human owner of the repository. The only actor who runs `approve`, `attest`, and `keygen`, and who deploys.
- **Agent**: Any Kiro or Crew agent working in this repository.
- **Delivery_Site**: The static website that contains the Landing_Page, the JP_App, and the US_App.
- **Landing_Page**: The English entry page of the Delivery_Site.
- **JP_App**: The static web app for `apps/jp-child-allowance`.
- **US_App**: The static web app for `apps/us-tax-estimator`.
- **Production_US_Pack**: `apps/us-tax-estimator/rules/pack.json`, the S1 pack, whose revised standard deduction version has `knownFrom` 2025-07-04 and basis `enactment`.
- **S5_Evidence**: The S5 artifacts: `apps/us-tax-estimator/proposals/s5-run-1/`, `apps/us-tax-estimator/proposals/s5-run-1-corrected/`, `spikes/s5/`, and `docs/spikes/s5.md`.
- **Approval_Verifier**: The build-time code that recomputes the canonical pack, gate report, and ground-truth lock digests and checks the signature against the trust anchor (`verifyApp` and `verifyApproval` in `packages/core`). `verifyPayloadWeb` is not part of it in this delivery (browser re-verification is deferred).
- **Delivery_Build**: The command that builds the Delivery_Site from the repository, in one of two modes: Development_Build or Release_Build.
- **Development_Build**: `npm run dev` or `npm run build:dev`. Allows packs whose Approval_Status is `not-approved` or `failed`, and marks every page "Development build". Its output directory is separate from the release output and is never deployed.
- **Release_Build**: `npm run build:release`. Succeeds only when the Approval_Status of both apps is `verified`. Its output is the only output the Developer deploys.
- **Approval_Status**: One of `verified`, `not-approved`, or `failed`, computed for each app by the Approval_Verifier.
- **Canonical_Digest**: SHA-256 over the canonical JSON of a parsed file (object keys sorted, no whitespace, integers only), as computed by `canonicalDigest` in `packages/core/src/node/signing.ts`. A change to the parsed content changes it. A formatting-only change (whitespace, key order, line endings, equivalent number or escape spelling) does not.
- **Evidence_View**: The part of each app that shows, for a result, the supporting evidence for each rule that contributed to the result.
- **Evidence_Entry**: One record in the Evidence_View with these fields: source link, original-language quote, non-official English translation, interpretation, and unresolved questions.
- **Synthetic_Case**: A case whose facts are invented for demonstration. The 14 attested examples are Synthetic_Cases whose expected results were checked against official sources. Impact numbers come only from Synthetic_Cases.
- **Impact_Pair**: Two attested ground-truth examples of one app, `before` and `after`, whose facts have equal Canonical_Digests, listed in `apps/<app>/impact-pairs.json`. Both results have a recorded source check: the example's `sourceId`, `locator`, `attester`, and an `expected` value for every compared output. The pairs are JP-01/JP-02, JP-03/JP-04, JP-05/JP-06, JP-07/JP-08, JP-09/JP-10, US-01/US-02, and US-03/US-04.
- **Known_Unverified_Case**: An input whose result depends on a reading that the records list as not settled by the sources. The list is fixed in Requirement 16.
- **Output_Metadata**: Per-app display data for each output key (label, unit or currency, minor-unit scale, and period such as "per month" or "per tax year"), stored in `apps/<app>/outputs.json`, outside `rules/`.
- **Impact_Report**: A report that compares the before and after results of each Impact_Pair, labeled "historical replay" and "synthetic cases".
- **RC_Suite**: The focused release-critical regression tests listed in the design (RC-1 to RC-10), run by `npm run test:rc` and included in `npm test`.
- **Path_Guard**: The PreToolUse hook `.kiro/hooks/guard-protected-paths.json` and its script `.kiro/hooks/guard-protected-paths.mjs`.
- **Record**: A dated entry in `docs/spikes/<id>.md` or `docs/decisions.md`, as required by the records steering.
- **Submission_Checklist**: A document at `docs/submission-checklist.md` that lists each official submission requirement with a verification status.
- **Rules_Page**: The official Kiroween 2026 rules page on Devpost.
- **Independent_Review**: The review saved at `docs/spikes/checkpoint-2-review.md` (Claude Opus session, supplied by the Developer, not independently re-verified by the Agent).

## Requirements

### Requirement 1: Record the Checkpoint 2 decision

**User Story:** As a developer, I want the GO-WITH-CONDITIONS decision and its conditions recorded, so that later readers and judges see what was decided and why.

#### Acceptance Criteria

1. WHEN this spec is approved, THE Delivery_Build task list SHALL include a task that adds a Record to `docs/decisions.md` titled "Checkpoint 2: GO-WITH-CONDITIONS".
2. THE Record SHALL state these conditions: keep the Production_US_Pack with the 2025-07-04 enactment date; preserve the S5_Evidence as experimental and not production; keep the five priorities in the stated order; preserve human-only approval; preserve the deterministic runtime.
3. THE Record SHALL list the items that may be deferred (nonessential hardening and browser verification) and the schedule dates.
4. THE Record SHALL link to the Checkpoint 2 verdict table entry dated 2026-12-02.

### Requirement 2: Production US pack and S5 evidence

**User Story:** As a developer, I want the production US pack kept and the S5 results preserved, so that the product stays accurate and the experiment stays honest.

#### Acceptance Criteria

1. THE US_App SHALL load only the Production_US_Pack as its rule pack.
2. THE Production_US_Pack SHALL contain the version `standardDeductionCents@2025-revised` with `knownFrom` 2025-07-04 and `knownFromBasis` `enactment`.
3. THE Delivery_Site SHALL NOT load any file under `proposals/` as a rule pack.
4. THE repository SHALL retain every file of the S5_Evidence unchanged from its state at the start of this spec.
5. WHERE the Delivery_Site presents the S5_Evidence, THE Delivery_Site SHALL label the S5_Evidence "historical experiment, not production" and state that the unedited agent proposal failed the citations gate.
6. IF the Production_US_Pack differs from the S5 corrected candidate in the revised deduction version, THEN THE Evidence_View SHALL NOT present the S5 `knownFrom` value 2025-11-03 as a production value.

### Requirement 3: Two distinct usable apps

**User Story:** As a visitor, I want to enter facts and get an estimate from each app, so that I can see the skeleton working in two different domains.

#### Acceptance Criteria

1. THE JP_App SHALL show a visible input for every fact in the JP pack scope: `recipientIncomeYen`, `dependents`, and, for each child, `birthDate` and `supported`. It SHALL also show the evaluation month (period) and the knowledge date.
2. THE US_App SHALL show a visible input for every fact in the US pack scope: `wagesCents` (entered as whole US dollars and converted to cents with integer arithmetic), `filingStatus`, `age65OrOlder`, `blind`, and `claimedAsDependent`. It SHALL also show the evaluation period (tax year 2025) and the knowledge date.
3. WHEN a visitor submits facts inside the declared scope, THE app SHALL display the computed values and a trace of the rule versions that produced them.
4. IF submitted facts are outside the declared scope or a required fact is missing, THEN THE app SHALL display the `unsupported` reason code and a plain-English explanation, and SHALL NOT display a numeric result.
5. THE JP_App and THE US_App SHALL each own a separate facts schema, rule pack, source directory, and user interface, and SHALL share only code from `packages/core`.
6. THE app SHALL display money values as integers in the smallest currency unit converted to a formatted amount with an explicit currency label (yen for JP, US dollars for US).
7. THE app SHALL display the label "Demonstration estimate, not legal or tax advice" next to every result.
8. WHEN a visitor changes the knowledge date, THE app SHALL re-evaluate using only rule versions whose `knownFrom` is on or before that date.
9. WHEN a visitor changes the evaluation period or knowledge date, THE app SHALL display a result that is identical to the result the evaluator returns for the same inputs in a Node test.
10. THE apps SHALL display these caveats: the US_App computes tax from the Rev. Proc. rate schedule while Form 1040 requires the Tax Table below 100,000 dollars of taxable income, so results can differ by a few dollars (from the review, not checked against a snapshot); the `throughMarch31After` date rule is Japan-specific logic that lives in `packages/core`. Known_Unverified_Cases show no number (Requirement 16).
11. THE JP_App SHALL provide a household and children editor and THE US_App SHALL provide a wage form with a bracket-by-bracket breakdown. The breakdown SHALL come from a domain-neutral function in `packages/core` that reads the pack's `bands` expression, and SHALL NOT be computed by app-side rule logic.
12. THE app SHALL label the knowledge date control "as known on" and SHALL label results computed from it "historical replay".
13. THE app SHALL pass to `evaluate` only values that come from visible inputs. The set of inputs SHALL equal the set of facts in `pack.scope.facts`, including list item facts, and a test SHALL check this against the pack. An input MAY offer values outside the declared scope so that the visitor can see an `unsupported` result. Default values SHALL be inside the declared scope.

### Requirement 4: Build-time approval verification

**User Story:** As a developer, I want the build to verify approval, so that a modified or unapproved pack cannot ship unnoticed.

#### Acceptance Criteria

1. WHEN the Delivery_Build runs, THE Approval_Verifier SHALL recompute the digests of the pack, the gate report, and the ground-truth lock for each app and check the signature against the trust anchor of that app.
2. WHEN the Delivery_Build runs, THE Approval_Verifier SHALL write an Approval_Status for each app into the built site data.
3. IF the Approval_Status of either app is not `verified` in a Release_Build, THEN THE Release_Build SHALL exit with a nonzero status, name each failing app with its status and failure code, and leave no release output.
4. IN a Development_Build, an app whose Approval_Status is `not-approved` or `failed` SHALL still build. THE app SHALL display "Not approved by the developer" (or "Approval check failed: <code>") next to every result, and every page SHALL display "Development build".
5. WHEN the Approval_Status of an app is `verified`, THE app SHALL display the approver key id and the pack digest.
6. THE Delivery_Build SHALL NOT run `approve`, `attest`, or `keygen`.
7. THE Delivery_Build SHALL NOT read or write any private key.
8. WHEN the Developer runs `approve` on an app, THE Delivery_Build SHALL report `verified` for that app without any code change.
9. FOR ALL changes to the parsed content of the pack, the gate report, or the ground-truth lock after approval, THE Approval_Verifier SHALL return a failure that names the changed artifact (`pack-digest`, `gate-digest`, or `gt-lock`), and an unparseable file SHALL fail. A formatting-only change SHALL NOT fail, because the digests are Canonical_Digests. The tests and the README SHALL state this behavior and SHALL NOT claim that any byte change is detected.
10. WHERE the Developer has not yet run `approve`, THE README SHALL list `approve` on both apps, after the last pack edit, as a Developer step.
11. Browser-side re-verification is deferred in this delivery. THE Delivery_Site SHALL claim only "verified at build time" and SHALL NOT claim that the browser verifies the approval.
12. THE README SHALL state the trust boundary: the approval detects silent modification and agent edits, and does not defend against a developer who controls both the key and the repository.
13. THE pack embedded in the built site data SHALL be the same parsed object whose Canonical_Digest the Approval_Verifier checked, read once, so the shipped pack cannot differ from the verified pack.
14. THE Delivery_Site SHALL show on every page whether it is a Development_Build or a Release_Build.

### Requirement 5: Human-only approval and attestation

**User Story:** As a developer, I want approval and attestation to stay human-only, so that no agent can create a correctness claim.

#### Acceptance Criteria

1. THE Agent SHALL NOT create or edit any file under `approvals/` or `ground-truth/`, any approver key, or any approval digest.
2. THE Agent SHALL NOT run the `approve`, `attest`, or `keygen` commands.
3. WHEN the Delivery_Build reports `not-approved` for an app, THE spec task list SHALL include a Developer step that names the command to run, and no Agent step that performs it.
4. THE Landing_Page SHALL describe approval as a human signature over the pack, the gate report, and the ground-truth lock, and SHALL NOT describe approval as an automated or agent decision.
5. WHERE the Crew reviewer output is displayed, THE Delivery_Site SHALL label the output "advice, not approval".

### Requirement 6: Evidence review for humans

**User Story:** As a reviewer or judge without knowledge of Japanese law, I want to see the evidence behind each result, so that I can check the rules without reading raw JSON.

#### Acceptance Criteria

1. WHEN an app displays a result, THE Evidence_View SHALL list one Evidence_Entry for each rule version that contributed to the result.
2. THE Evidence_Entry SHALL contain a source link, the quote in the original language, a non-official English translation, an interpretation, and a list of unresolved questions.
3. THE source link SHALL name the snapshot id and the snapshot SHA-256 recorded in the pack citation, and SHALL link to the original public URL recorded in the snapshot `meta.json`.
4. THE Evidence_Entry SHALL label the original-language quote "official source text" and the English translation "non-official translation".
5. THE Evidence_Entry SHALL label the interpretation "project interpretation, not verified by the citation check".
6. THE Evidence_Entry SHALL list the unresolved questions already recorded in the records. These include for the US pack: the inferred nature of any `snapshot-upper-bound` date, and the unchecked dependency of `incomeTaxCents` on the changed deduction beyond the attested examples. These include for the JP pack: the income cap removal inferred from the page (attested in JP-04), the age-3 step month, twins, April 1 births, and the age-edge months. The entry SHALL say that results in the age-3 step month and the age-edge months are not shown (Requirement 16).
7. THE Evidence_Entry quote text SHALL be generated from the citation quote in the pack, and THE Delivery_Build SHALL fail if any displayed quote is not a substring match of its snapshot under the normalization used by `verifyCitations`.
8. THE Evidence_Entry translation and interpretation text SHALL be stored in a file separate from the rule pack, outside `rules/`, so that adding translation does not change the pack digest.
9. IF an Evidence_Entry has no translation or no interpretation text, THEN THE Evidence_View SHALL display the field as "not provided" and SHALL NOT omit the field.
10. THE Delivery_Site SHALL display the quote check as "quote exists in snapshot" and SHALL NOT describe the check as verification of legal interpretation.

### Requirement 7: Impact report

**User Story:** As a judge, I want concrete before/after results for the same household, each backed by a source check, so that I understand what the rule change did and why change control matters.

#### Acceptance Criteria

1. THE Impact_Report SHALL be computed by the evaluator from each app's production pack for the Impact_Pairs listed in `apps/<app>/impact-pairs.json`.
2. THE Impact_Report SHALL be labeled "historical replay" and "synthetic cases (invented households; results checked against official sources)".
3. FOR each Impact_Pair and each output key present in both `expected` objects, THE Impact_Report SHALL show the before value, the after value, and the difference in that output's own unit and currency from Output_Metadata, with the `sourceId` and `locator` of each side.
4. THE Delivery_Build SHALL fail if an Impact_Pair names an example that is not in the locked ground-truth set, if the facts of the two examples have different Canonical_Digests, if either side evaluates to `unsupported`, or if an evaluated value differs from the attested `expected` value.
5. THE Impact_Report SHALL NOT sum, average, or otherwise combine values of different output keys, different apps, or different currencies, and SHALL NOT sum or average money values across pairs. Aggregates SHALL be limited to counts of pairs per output key (changed, unchanged).
6. THE Delivery_Build SHALL fail if an output key in an Impact_Pair has no Output_Metadata.
7. THE Impact_Report SHALL state the replay pairs used: JP snapshots 2023-12-04 and 2024-07-31; US IRB 2024-45 and IRB 2025-45.
8. FOR ALL orderings of the pair list, the Impact_Report rows (as a set) and counts SHALL be equal (order independence).
9. FOR ALL pairs, evaluating the same inputs twice SHALL produce equal results (determinism).
10. WHEN the Impact_Report is built, THE Delivery_Build SHALL fail if a number in the report differs from the number recomputed by the Node evaluator for the same inputs.
11. THE Impact_Report SHALL NOT describe any replay as live detection.
12. THE Impact_Report SHALL label each pair by comparison kind: same period with a later knowledge date is "correct at the time, superseded"; different periods is "rule change between periods". No pair SHALL be labeled an error.

### Requirement 8: Close the Path_Guard gap

**User Story:** As a developer, I want the guard to prompt before agents run the human-only CLI commands, so that the guard matches the documented trust boundary.

#### Acceptance Criteria

1. THE Path_Guard SHALL return `ask` for any file tool call (write, append, replace, delete, move) whose path field names a `ground-truth` or `approvals` path segment, the trust anchor, or an approver key file.
2. THE Path_Guard SHALL return `ask` for any shell tool call that references the `CHANGELING_PASSPHRASE` variable or the approver private key, and for any shell tool call that mentions `attest`, `approve`, `keygen`, the CLI entry point, or a protected path unless every command segment is an allowlisted read-only inspection command or an allowlisted test/build command, without redirection, subshell, script block or wrapper. THE Path_Guard SHALL return `ask` for any ambiguous shell command that it cannot parse (fail closed).
3. THE Path_Guard SHALL NOT return `ask` for a call whose input names only `ground-truth-candidates`.
4. THE Path_Guard SHALL NOT return `ask` for the content fields of file tools (`text`, `oldStr`, `newStr`, `content`) or for allowlisted read-only and test/build shell commands, so that documents and code that mention `approve` can be written and tests can run without a prompt. FOR ALL shell tool inputs that contain a passphrase or private-key reference in any field other than `description` or `explanation`, THE Path_Guard SHALL return `ask` (field-independence property).
5. WHEN the Path_Guard changes, THE repository SHALL include automated tests that run the script with sample payloads for each of the criteria 1 to 4. The tests SHALL live outside dot-directories (for example `scripts/guard-protected-paths.test.ts`) and SHALL appear in the `npm test` file list.
6. THE README SHALL state that the protection of `approve` is the key passphrase, SHALL NOT state that an agent is stopped merely because it lacks the private key file, and SHALL warn against setting `CHANGELING_PASSPHRASE` persistently in the shell environment.
7. THE Record for this change SHALL state which modes and tools were tested and which were not tested, including Autopilot mode, spec sub-agent sessions, and each tool in the matcher.
### Requirement 9: Source attribution and licensing

**User Story:** As a developer, I want correct attribution of official sources, so that the public site respects the source terms.

#### Acceptance Criteria

1. THE README and THE Landing_Page footer SHALL contain the attribution "Source: Children and Families Agency" for the JP snapshots and the link to the CFA copyright policy.
2. THE README SHALL state that the CFA content is used under the terms of the CFA copyright policy at `https://www.cfa.go.jp/copyright-policy`, and SHALL NOT name a license version unless the Developer has checked the page.
3. THE README SHALL list each committed snapshot with id, role, original URL, retrieval date, SHA-256, and publisher.
4. THE README SHALL state that the IRS licence statement was not verified, until the Developer records a check.
5. IF a committed snapshot has no license or terms statement recorded, THEN THE Submission_Checklist SHALL list the snapshot as "license unverified".
6. THE Delivery_Site SHALL show the original publisher and original URL for every quote displayed.
7. THE Delivery_Site SHALL label every English translation of an official source text "non-official translation".
8. THE repository SHALL contain a LICENSE file for the project code that the Developer chose, and WHERE the Developer has not chosen a license, THE Submission_Checklist SHALL list the license as an open item for the Developer.

### Requirement 10: English landing page

**User Story:** As an international judge, I want a clear English landing page, so that I understand the value without knowledge of Japanese law.

#### Acceptance Criteria

1. THE Landing_Page SHALL be written in English.
2. THE Landing_Page SHALL state the problem in plain terms: official rules change after publication, and rule-based apps become wrong.
3. THE Landing_Page SHALL show the change workflow: source snapshot, diff, agent-drafted proposal, deterministic gates, human approval, impact report.
4. THE Landing_Page SHALL link to the JP_App, the US_App, the repository, and the Impact_Report. The links to both apps SHALL appear in the first screen, directly after the impact figures of criterion 14.
5. THE Landing_Page SHALL show one worked example for each app, taken from an Impact_Pair, that states the old result, the new result, and the source quote with its non-official translation.
6. THE Landing_Page SHALL state that the skeleton is reused by two applications with different countries, domains, and calculation shapes.
7. THE Landing_Page SHALL state that outputs are demonstration estimates and not legal or tax advice.
8. THE Landing_Page SHALL state that replays use real historical snapshots, that impact numbers come from synthetic cases, and that no live monitoring exists.
9. THE Landing_Page SHALL NOT claim novelty for rule engines or AI-assisted rule maintenance, and SHALL name OpenFisca and LexImpact as existing work.
10. THE Landing_Page SHALL disclose how Kiro was used, including the S5 failed first proposal and the human edits to four quotes, and SHALL disclose that ground truth was derived with ChatGPT from official snapshots and attested by the Developer after targeted checks, and was not blind.
11. THE Landing_Page SHALL show the Approval_Status of each app.
12. THE Landing_Page SHALL render its main content without JavaScript errors and without any network request to a third party.
13. THE Landing_Page SHALL be readable at a viewport width of 360 pixels without horizontal scrolling.
14. THE Landing_Page SHALL open with concrete before/after money figures from Impact_Pairs, at least one per app, each in its own currency and period (for example yen per month for JP, US dollars per tax year for US), with the household facts in one line. No figure SHALL combine the two apps or two currencies.
15. THE change workflow on the Landing_Page SHALL include a step "Crew review (advice, not approval)" that shows the existing S5 Crew reviews: run 1 `DO NOT APPROVE` (citations gate failed on the unedited proposal), run 2 `DO NOT APPROVE` (ground-truth gate failed on the baseline, a deliberate negative control), and run 3 `APPROVE-ELIGIBLE` (the human-corrected candidate). Each item SHALL quote the recommendation line verbatim, link to `examples/s5/run-<n>/review.md` in `koheismh/changeling-crew` at commit `f52cf21`, and state its provenance: runs 1 and 2 ran through `kiro-cli` with a copied agent, and run 3 ran through the installed Crew app as reported by the Developer.
16. THE Crew step SHALL be labeled "historical experiment, not production" and SHALL state that the reviewer cannot authenticate gate reports. No new Crew integration code, command, or bundle format SHALL be built for it.

### Requirement 11: Public deployment

**User Story:** As a developer, I want a public static deployment, so that judges can open the apps without installing anything.

#### Acceptance Criteria

1. THE Delivery_Build SHALL produce static files only, with no server-side code and no database.
2. WHEN a visitor loads the Delivery_Site, THE Delivery_Site SHALL evaluate rules in the browser without a network request to a backend.
3. THE Delivery_Build SHALL be runnable with one documented npm command from a clean checkout after `npm ci`.
4. THE Delivery_Build SHALL produce byte-identical output for identical repository content and tool versions, apart from the files whose build metadata the README lists.
5. THE Delivery_Site SHALL be served over HTTPS.
6. THE README SHALL document the deploy steps and the public URL once the Developer has deployed.
7. THE Delivery_Build task list SHALL assign the deployment to the Developer, and SHALL NOT include any automatic deploy step.
8. THE Developer SHALL deploy only the output of a successful Release_Build. The README deploy steps SHALL say so and SHALL name the release output directory.
9. THE Developer SHALL open the public URL after deployment and record the result in the Submission_Checklist.

### Requirement 12: Official 2026 submission requirements

**User Story:** As a developer, I want the official submission requirements tracked without assumptions, so that the submission is not rejected for a missed rule.

#### Acceptance Criteria

1. THE Submission_Checklist SHALL state that the Rules_Page and the Kiroween main page returned HTTP 403 to the Agent and that their content was not read.
2. THE Submission_Checklist SHALL list each item below as "Developer must verify against the Rules_Page", with the status `unverified`: the submission deadline and timezone; required Devpost fields; repository visibility and URL requirements; the `.kiro` directory requirements; the open source license requirement; demo video requirements (length, language, hosting); the text description requirements; the category selection for Skeleton Crew and any bonus prize; the requirement to show Kiro usage; the eligibility and team rules; and the file or screenshot requirements.
3. THE Submission_Checklist SHALL cite only content that the Agent retrieved, and SHALL include the retrieved source URL beside each cited statement.
4. THE Submission_Checklist SHALL record these retrieved facts with source URLs and the label "from search snippet, not the rules page": the Kiroween 2026 main page snippet at `https://kiroween.devpost.com/` names prizes of $100,000 and options such as Kiro Crew, specs, hooks, steering, powers, and MCP; the dev.to article `https://dev.to/leethone/kiroween-2026-frankenmcp-stitches-mcp-servers-into-one-monster-h5a` names four categories including Skeleton Crew.
5. THE Submission_Checklist SHALL state that the description "two distinct applications from your foundation" comes from the 2025 edition page `https://kiroween-2025.devpost.com/` and is not confirmed for 2026.
6. THE Submission_Checklist SHALL keep the internal deadline Dec 4 evening JST and the submission deadline Dec 5, 07:00 JST as the schedule given by the Developer, with the status `unverified against Rules_Page`.
7. WHEN the Developer has read the Rules_Page, THE Developer SHALL update each item with the verified value and the date, and THE Submission_Checklist SHALL keep the earlier `unverified` entries in history.
8. IF any item remains `unverified` on Dec 4 at 12:00 JST, THEN THE Submission_Checklist SHALL show the item at the top of the file as a blocker.
9. THE Agent SHALL NOT mark any Submission_Checklist item `verified`.

### Requirement 13: Use the independent review as scoped evidence

**User Story:** As a developer, I want the review used as evidence without expanding scope, so that the schedule holds.

#### Acceptance Criteria

1. THE repository SHALL contain the Independent_Review saved verbatim at `docs/spikes/checkpoint-2-review.md` with a heading that labels it as supplied by the Developer and not independently re-verified by the Agent.
2. THE spec SHALL cover these review items: release blockers 1 to 6 (apps, build-time approval, impact report, README, license attribution), gap A (Requirement 8), gap B (resolved, Requirement 2), gap D (Requirement 6), and gap E (Requirement 3 criterion 10 and Requirement 16).
3. THE spec SHALL NOT cover review item C's Crew CLI command, review item F, or the minor issues unless the Developer later adds them, and the task list SHALL list them as out of scope. The Crew review is made visible from existing S5 evidence instead (Requirement 10 criteria 15 and 16).
4. WHEN the Agent cites a finding of the Independent_Review, THE Agent SHALL state that the finding is from the review and not re-verified.
5. THE Submission_Checklist SHALL list the Independent_Review as supplied, not re-verified.
### Requirement 14: Deterministic runtime and honesty

**User Story:** As a judge, I want the runtime to be deterministic and honest about its limits, so that results can be trusted and reproduced.

#### Acceptance Criteria

1. THE evaluator, THE Approval_Verifier, and THE Impact_Report computation SHALL NOT read the system clock, the network, or randomness.
2. THE Delivery_Site SHALL NOT call a language model at runtime.
3. THE Delivery_Site SHALL NOT use accounts, a database, or real user data, and SHALL NOT send entered facts to any server.
4. WHEN an input is out of scope or a fact is missing, THE evaluator SHALL return `unsupported` with a reason code, and SHALL NOT return a best-guess number.
5. THE Delivery_Site SHALL display the knowledge date and the evaluation period used for each result.
6. IF a displayed result was correct under the knowledge at the time and was later superseded, THEN THE app SHALL label the result "correct at the time, superseded" and SHALL NOT label the result an error.
7. THE README SHALL list what is not verified, including: correctness beyond the 14 attested examples; boundary cases named in `docs/spikes/s1.md` and `docs/spikes/s3.md`; the JP `knownFrom` snapshot-date upper bound; Firefox and Safari verification; and the IRS licence statement.
8. THE README SHALL state that the project does not claim novelty for rule engines or AI-assisted rule maintenance.

### Requirement 15: Schedule and deferrals

**User Story:** As a developer, I want a schedule with a defined deferral order, so that the highest priorities ship first.

#### Acceptance Criteria

1. THE task list SHALL contain at most eight numbered top-level tasks.
2. THE task list SHALL order work by the priorities in the Introduction, with a checkpoint task for local completion by Dec 3, 23:00 JST.
3. THE task list SHALL place the public release on Dec 4 and keep Dec 4 evening JST as the internal deadline.
4. IF the schedule requires deferral, THEN THE task list SHALL defer only nonessential hardening (browser verification is already deferred), and SHALL NOT defer Requirement 4, Requirement 5, Requirement 12, Requirement 14, Requirement 16, or the RC_Suite.
5. WHEN a deferral is made, THE Agent SHALL add a Record that names the deferred item, the reason, the date, and what remains unverified.
6. THE task list SHALL mark each Developer-only step (approve, attest, keygen, deploy, Rules_Page review, license choice, video recording, confirming that `koheismh/changeling-crew` is public) as a Developer step.
7. WHEN a task changes a file under `apps/*/rules/`, `packages/core/`, or `.kiro/hooks/`, THE task SHALL include a Record entry with the verification command and its outcome, and the items not verified.
8. IF both apps are not running locally on approved packs by Dec 3, 23:00 JST, THEN THE project SHALL ship build-time verification only and a generated static impact page, SHALL keep the Crew review as recorded output, and THE README SHALL state this.
9. THE Agent SHALL stage files by name and SHALL NOT commit private keys, passphrases, tokens, or `.env` files.
10. THE RC_Suite SHALL be required, not optional, and SHALL pass at every integration checkpoint after the checkpoint that introduces each test. Other tests MAY be optional.
11. WHEN tasks run in parallel, each Agent SHALL edit only the files its lane owns (tasks.md, "Execution plan"). Only the integrator SHALL edit shared files (root package files, `packages/core/src/index.ts`, `.kiro/specs/`, `.kiro/steering/`, `docs/decisions.md`, and the delivery Record). `.kiro/hooks/` belongs to the guard lane. Before each merge, the integrator SHALL check that the lane's diff touches no path under `apps/*/approvals/`, `apps/*/ground-truth/`, `apps/*/sources/`, `apps/*/trust-anchor.json`, the Production_US_Pack, or the S5_Evidence.

### Requirement 16: Known unverified cases return no number

**User Story:** As a visitor, I want no number where the project knows its reading of the source is unverified, so that I am never shown a guess.

#### Acceptance Criteria

1. FOR every Known_Unverified_Case, THE evaluator SHALL return `unsupported` with reason code `UNVERIFIED_CASE` and the fact path or rule id, and SHALL return no output value.
2. THE Known_Unverified_Cases SHALL be exactly the cases below. The records also list the removal of the JP income cap after the reform as inferred (`docs/spikes/s1.md`); it is not a Known_Unverified_Case because the Developer's attestation of JP-04 (income 10,000,000 yen, 10,000 yen per month after the reform) is a recorded source check in the sense of criterion 8. The cases:
   - (a) JP: the evaluation month is the month of a child's third birthday (the age-3 step month, `docs/spikes/s1.md`).
   - (b) JP: the evaluation month is the March in which an age window used by the JP pack closes for a child, that is the month of the first March 31 on or after the 12th, 15th, 18th, or 22nd birthday (the age-edge months, `docs/spikes/s1.md`).
   - (c) Any app: the temporal resolver selects a version for the period while another version of the same rule covers the period, has `knownFromBasis` `snapshot-upper-bound`, and has a `knownFrom` after the knowledge date (`docs/spikes/s2.md`, finding 2: the snapshot date is only an upper bound, so the newer rule may already have been knowable).
3. THE cases (a) and (b) SHALL be declared as data in the JP pack scope, and THE mechanism in `packages/core` SHALL be domain-neutral. No app code SHALL decide whether a case is unverified.
4. AFTER the change, all 14 attested examples SHALL still pass the ground-truth gate, both packs SHALL pass the schema and citation gates, and no file under `ground-truth/` SHALL change.
5. WHEN the evaluator returns `UNVERIFIED_CASE`, THE app SHALL show the reason in plain English with the record it comes from, and SHALL show no number.
6. THE Impact_Report SHALL contain no Known_Unverified_Case.
7. THE Production_US_Pack has no `snapshot-upper-bound` version, so case (c) SHALL NOT change any US result. A test SHALL check this for the US-01 to US-04 inputs.
8. Adding a case to this list SHALL require a Record. Removing a case SHALL require a source check recorded by the Developer.
