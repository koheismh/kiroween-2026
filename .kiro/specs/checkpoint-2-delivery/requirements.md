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
- Nonessential hardening and browser verification may be deferred if the schedule requires it, and each deferral is recorded.
- Review items C (Crew CLI command) and F (spec cleanup) and the minor issues (`toString` unknown-fact check, `appId` in the approval payload, UTC approval date) are out of scope unless time remains after the core tasks.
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
- **Approval_Verifier**: The code that recomputes pack, gate report, and ground-truth lock digests and checks the signature against the trust anchor (`verifyApproval` and `verifyPayloadWeb` in `packages/core`).
- **Delivery_Build**: The command that builds the Delivery_Site from the repository.
- **Approval_Status**: One of `verified`, `not-approved`, or `failed`, computed for each app by the Approval_Verifier.
- **Evidence_View**: The part of each app that shows, for a result, the supporting evidence for each rule that contributed to the result.
- **Evidence_Entry**: One record in the Evidence_View with these fields: source link, original-language quote, non-official English translation, interpretation, and unresolved questions.
- **Synthetic_Case**: A case whose facts are invented for demonstration. Impact numbers come only from Synthetic_Cases.
- **Verified_Case**: A Synthetic_Case or attested example whose expected result has a recorded check against an official source and whose input is inside the declared scope.
- **Unverified_Case**: A case that is out of declared scope, evaluates to `unsupported`, or lacks a recorded source check.
- **Impact_Report**: A report that compares results under the old and new rules for a set of Synthetic_Cases, labeled "historical replay".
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

1. THE JP_App SHALL accept the facts of the JP rule pack: evaluation period, knowledge date, and children with birth date and per-child supported flag.
2. THE US_App SHALL accept the facts of the US rule pack: tax year, filing status, wages in whole currency units, evaluation period, and knowledge date.
3. WHEN a visitor submits facts inside the declared scope, THE app SHALL display the computed values and a trace of the rule versions that produced them.
4. IF submitted facts are outside the declared scope or a required fact is missing, THEN THE app SHALL display the `unsupported` reason code and a plain-English explanation, and SHALL NOT display a numeric result.
5. THE JP_App and THE US_App SHALL each own a separate facts schema, rule pack, source directory, and user interface, and SHALL share only code from `packages/core`.
6. THE app SHALL display money values as integers in the smallest currency unit converted to a formatted amount with an explicit currency label (yen for JP, US dollars for US).
7. THE app SHALL display the label "Demonstration estimate, not legal or tax advice" next to every result.
8. WHEN a visitor changes the knowledge date, THE app SHALL re-evaluate using only rule versions whose `knownFrom` is on or before that date.
9. WHEN a visitor changes the evaluation period or knowledge date, THE app SHALL display a result that is identical to the result the evaluator returns for the same inputs in a Node test.
10. THE apps SHALL display these caveats: the US_App computes tax from the Rev. Proc. rate schedule while Form 1040 requires the Tax Table below 100,000 dollars of taxable income, so results can differ by a few dollars (from the review, not checked against a snapshot); the JP_App labels a result for the age-3 boundary month "unverified"; the `throughMarch31After` date rule is Japan-specific logic that lives in `packages/core`.
11. THE JP_App SHALL provide a household and children editor and THE US_App SHALL provide a wage form with a bracket-by-bracket breakdown.
12. THE app SHALL label the knowledge date control "as known on" and SHALL label results computed from it "historical replay".

### Requirement 4: Build-time approval verification

**User Story:** As a developer, I want the build to verify approval, so that a modified or unapproved pack cannot ship unnoticed.

#### Acceptance Criteria

1. WHEN the Delivery_Build runs, THE Approval_Verifier SHALL recompute the digests of the pack, the gate report, and the ground-truth lock for each app and check the signature against the trust anchor of that app.
2. WHEN the Delivery_Build runs, THE Approval_Verifier SHALL write an Approval_Status for each app into the built site data.
3. IF the Approval_Verifier returns a failure for an app that has an approval record, THEN THE Delivery_Build SHALL exit with a nonzero status and name the app and the failure code.
4. IF an app has no approval record, THEN THE Approval_Status of that app SHALL be `not-approved` and THE app SHALL display the text "Not approved by the developer" next to every result.
5. WHEN the Approval_Status of an app is `verified`, THE app SHALL display the approver key id and the pack digest.
6. THE Delivery_Build SHALL NOT run `approve`, `attest`, or `keygen`.
7. THE Delivery_Build SHALL NOT read or write any private key.
8. WHEN the Developer runs `approve` on an app, THE Delivery_Build SHALL report `verified` for that app without any code change.
9. FOR ALL pack files that differ in any byte from the approved pack, THE Approval_Verifier SHALL return a failure (tamper detection property).
10. WHERE the Developer has not yet run `approve`, THE README SHALL list `approve` on both apps, after the last pack edit, as a Developer step.
11. WHERE browser-side re-verification with WebCrypto is implemented, THE test suite SHALL test it in Node against `verifyApproval`, and WHERE it is not implemented, THE Delivery_Site SHALL claim only "verified at build time".
12. THE README SHALL state the trust boundary: the approval detects silent modification and agent edits, and does not defend against a developer who controls both the key and the repository.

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
6. THE Evidence_Entry SHALL list the unresolved questions already recorded in the records. These include for the US pack: the inferred nature of any `snapshot-upper-bound` date, and the unchecked dependency of `incomeTaxCents` on the changed deduction beyond the attested examples. These include for the JP pack: the income cap removal inferred from the page, the age-3 step month, twins, April 1 births, and the age-edge months.
7. THE Evidence_Entry quote text SHALL be generated from the citation quote in the pack, and THE Delivery_Build SHALL fail if any displayed quote is not a substring match of its snapshot under the normalization used by `verifyCitations`.
8. THE Evidence_Entry translation and interpretation text SHALL be stored in a file separate from the rule pack, outside `rules/`, so that adding translation does not change the pack digest.
9. IF an Evidence_Entry has no translation or no interpretation text, THEN THE Evidence_View SHALL display the field as "not provided" and SHALL NOT omit the field.
10. THE Delivery_Site SHALL display the quote check as "quote exists in snapshot" and SHALL NOT describe the check as verification of legal interpretation.

### Requirement 7: Impact report

**User Story:** As a judge, I want to see how many cases change when the rules change, so that I understand why change control matters.

#### Acceptance Criteria

1. THE Impact_Report SHALL be computed by the evaluator from the old and new rule versions of the same pack for a fixed list of Synthetic_Cases stored in the repository.
2. THE Impact_Report SHALL be labeled "historical replay" and "synthetic cases".
3. THE Impact_Report SHALL, for each Verified_Case, show the old result, the new result, and the difference for each output key.
4. THE Impact_Report SHALL compute all counts, sums, and averages only from Verified_Cases.
5. THE Impact_Report SHALL list each Unverified_Case separately with its reason code or the missing check, and SHALL NOT include any Unverified_Case in a numeric total.
6. THE Impact_Report SHALL show the number of Verified_Cases and the number of Unverified_Cases next to every numeric total.
7. THE Impact_Report SHALL state the replay pairs used: JP snapshots 2023-12-04 and 2024-07-31; US IRB 2024-45 and IRB 2025-45.
8. FOR ALL lists of Synthetic_Cases, the Impact_Report totals SHALL be independent of the order of the cases (confluence property).
9. FOR ALL cases, evaluating the same case twice with the same facts, period, and knowledge date SHALL produce equal results (determinism property).
10. WHEN the Impact_Report is built, THE Delivery_Build SHALL fail if a number in the report differs from the number recomputed by the Node evaluator for the same inputs.
11. THE Impact_Report SHALL NOT describe any replay as live detection.

### Requirement 8: Close the Path_Guard gap

**User Story:** As a developer, I want the guard to prompt before agents run the human-only CLI commands, so that the guard matches the documented trust boundary.

#### Acceptance Criteria

1. THE Path_Guard SHALL return `ask` for any call to a tool in its matcher whose input names a `ground-truth` or `approvals` path segment.
2. THE Path_Guard SHALL return `ask` for any shell tool call whose command text contains the word `attest`, `approve`, or `keygen`.
3. THE Path_Guard SHALL NOT return `ask` for a call whose input names only `ground-truth-candidates`.
4. FOR ALL tool inputs that contain a protected path segment or one of the three command words in any field of the input object, THE Path_Guard SHALL return `ask` (field-independence property).
5. WHEN the Path_Guard changes, THE repository SHALL include automated tests that run the script with sample payloads for each of the criteria 1 to 4.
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
4. THE Landing_Page SHALL link to the JP_App, the US_App, the repository, and the Impact_Report.
5. THE Landing_Page SHALL show one worked example for each app that states the old result, the new result, and the source quote with its non-official translation.
6. THE Landing_Page SHALL state that the skeleton is reused by two applications with different countries, domains, and calculation shapes.
7. THE Landing_Page SHALL state that outputs are demonstration estimates and not legal or tax advice.
8. THE Landing_Page SHALL state that replays use real historical snapshots, that impact numbers come from synthetic cases, and that no live monitoring exists.
9. THE Landing_Page SHALL NOT claim novelty for rule engines or AI-assisted rule maintenance, and SHALL name OpenFisca and LexImpact as existing work.
10. THE Landing_Page SHALL disclose how Kiro was used, including the S5 failed first proposal and the human edits to four quotes, and SHALL disclose that ground truth was derived with ChatGPT from official snapshots and attested by the Developer after targeted checks, and was not blind.
11. THE Landing_Page SHALL show the Approval_Status of each app.
12. THE Landing_Page SHALL render its main content without JavaScript errors and without any network request to a third party.
13. THE Landing_Page SHALL be readable at a viewport width of 360 pixels without horizontal scrolling.

### Requirement 11: Public deployment

**User Story:** As a developer, I want a public static deployment, so that judges can open the apps without installing anything.

#### Acceptance Criteria

1. THE Delivery_Build SHALL produce static files only, with no server-side code and no database.
2. WHEN a visitor loads the Delivery_Site, THE Delivery_Site SHALL evaluate rules in the browser without a network request to a backend.
3. THE Delivery_Build SHALL be runnable with one documented npm command from a clean checkout after `npm ci`.
4. THE Delivery_Build SHALL produce byte-identical output for identical repository content and tool versions, apart from the files whose build metadata the README lists.
5. THE Delivery_Site SHALL be served over HTTPS so that `crypto.subtle` is available for the browser-side signature check.
6. THE README SHALL document the deploy steps and the public URL once the Developer has deployed.
7. THE Delivery_Build task list SHALL assign the deployment to the Developer, and SHALL NOT include any automatic deploy step.
8. WHERE browser-side verification cannot run in a browser, THE Delivery_Site SHALL display the build-time Approval_Status and SHALL state that browser-side verification did not run.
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
2. THE spec SHALL cover these review items: release blockers 1 to 6 (apps, build-time approval, impact report, README, license attribution), gap A (Requirement 8), gap B (resolved, Requirement 2), gap D (Requirement 6), and gap E (Requirement 3 criterion 10).
3. THE spec SHALL NOT cover review items C and F or the minor issues unless the Developer later adds them, and the task list SHALL list them as out of scope.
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
4. IF the schedule requires deferral, THEN THE task list SHALL defer only nonessential hardening and browser verification, and SHALL NOT defer Requirement 4, Requirement 5, Requirement 12, or Requirement 14.
5. WHEN a deferral is made, THE Agent SHALL add a Record that names the deferred item, the reason, the date, and what remains unverified.
6. THE task list SHALL mark each Developer-only step (approve, attest, keygen, deploy, Rules_Page review, license choice, video recording) as a Developer step.
7. WHEN a task changes a file under `apps/*/rules/`, `packages/core/`, or `.kiro/hooks/`, THE task SHALL include a Record entry with the verification command and its outcome, and the items not verified.
8. IF both apps are not running locally on approved packs by Dec 3, 23:00 JST, THEN THE project SHALL ship build-time verification only and a generated static impact page, SHALL keep the Crew review as recorded output, and THE README SHALL state this.
9. THE Agent SHALL stage files by name and SHALL NOT commit private keys, passphrases, tokens, or `.env` files.
