# Changeling Kit (working name)

Kiroween 2026, Skeleton Crew category. Outputs are demonstration estimates, not legal or tax advice.

## Purpose
A small TypeScript skeleton that keeps rule-based applications accurate when official rules change. Its reusable parts are the gates, build-time approval and the impact report formats, which sit in a reviewable change workflow:

source snapshot -> diff -> agent-drafted proposal -> deterministic gates -> human approval -> impact report

Status of each step: snapshot storage with hashes, gates, approval and the impact report are implemented in `packages/core` and `site/`. The diff and the agent-drafted proposal exist only as a one-time experiment (S5, US 2025 standard deduction): the diff is a throwaway spike script (`spikes/s5/diff.ts`, checked on two IRS bulletins), not reusable automation, and the production packs were not produced by this path. Reviews by the Kiro Crew reviewer are advice; only one of three reviewer runs went through the installed Crew app.

- `packages/core`: domain-neutral model, evaluator, temporal rules, sources, gates, cases, approval.
- `apps/jp-child-allowance`: Japan's October 2024 child allowance reform (eligibility, amounts, schedule changed).
- `apps/us-tax-estimator`: narrow federal estimate for one wage earner (standard deduction and brackets), tax year 2025.

Each app owns its facts schema, rule pack, sources, and UI. Evaluation takes `(facts, period, knowledgeDate)` and never reads the clock or network. Out-of-scope or unverified cases return `unsupported` with a reason code, never a guessed number.

## Before/after figures
Synthetic households (not real people) with expected values derived with ChatGPT's help and attested by the developer against official sources (spot-checked, not blind). The "as known on" control is a **historical replay**, not live detection.

| Case | Output | Before | After |
|---|---|---|---|
| JP-01 / JP-02 | Monthly child allowance | 35,000 JPY | 50,000 JPY |
| US-01 / US-02 | Federal income tax estimate | $3,961.50 | $3,871.50 |

Figures are never summed or combined across outputs, apps, or currencies. Other pairs (JP-03/04 to JP-09/10 and US-03/04) are in the impact report.

Checked on 2026-12-04 against the public site (see "Apps and deployment"): the landing page cards and the impact page show exactly these figures (35,000 to 50,000 yen per month; $3,961.50 to $3,871.50 per tax year), the impact page lists 5 JP pairs and 2 US pairs (the 14 attested examples), and each app opens on the old-rules example (default and `?preset=before`) and shows the new values with `?preset=after`. The check was made by the agent with a headless browser. The developer separately reported checking the public site (no details were given to the agent).

## Apps and deployment
- Landing page: <https://koheismh.github.io/kiroween-2026/>
- JP app: <https://koheismh.github.io/kiroween-2026/jp-child-allowance/>
- US app: <https://koheismh.github.io/kiroween-2026/us-tax-estimator/>
- Impact report: <https://koheismh.github.io/kiroween-2026/impact.html>
- Repository: <https://github.com/koheismh/kiroween-2026>
- Crew repository (review app and the S5 example reviews linked from the landing page): <https://github.com/koheismh/changeling-crew>

Deployed on 2026-12-04 by the developer with the GitHub Pages workflow: run #1, started by `koheismh` from `main` at commit `ba8808c`, conclusion success (<https://github.com/koheismh/kiroween-2026/actions/runs/47334173784>). The deployed pages embed `builtFrom` commit `ba8808c`. Commits after it change documentation only; the site shows the code of `ba8808c` until the workflow is run again.

## Quick start
Requires Node.js (LTS) and npm. Every script below is in the root `package.json`.
```
npm ci                 # install the locked dependencies
npm run typecheck      # tsc -b packages/core, then tsc -p tsconfig.web.json
npm test               # vitest run: unit tests and the RC_Suite (tests/rc/)
npm run test:rc        # only the release-critical tests
npm run dev            # landing page dev server (also dev:jp, dev:us); unapproved packs allowed, marked "Not approved by the developer"
npm run build:dev      # development build into dist-dev/ (never deploy this)
npm run build:release  # release build into dist/; exits 1 and leaves no dist/ unless both apps have a verified approval
```
Set `CHANGELING_TRUSTED_KEY_ID=<key id>` to pin the approver key from outside the repository; the build and `verify` then fail (`untrusted-key`) for any other key. Without it, `trust-anchor.json` in the repository is the only anchor.

### Developer commands (human only)
The CLI has no npm script. After `npm run typecheck` has built `packages/core/dist`, run it from the repository root with Node (entry point: `bin` in `packages/core/package.json`). Enter the passphrase at the hidden prompt; do not set `CHANGELING_PASSPHRASE`.
```
node packages/core/dist/node/bin.js attest  --app apps/jp-child-allowance
node packages/core/dist/node/bin.js keygen  --app apps/jp-child-allowance --key <path outside the repo>
node packages/core/dist/node/bin.js approve --app apps/jp-child-allowance --key <path outside the repo>
node packages/core/dist/node/bin.js verify  --app apps/jp-child-allowance
```
Repeat with `--app apps/us-tax-estimator`. Arguments follow `packages/core/src/node/cli.ts`: `keygen` refuses a key path inside a git repository; `approve` accepts `--at YYYY-MM-DD`; `verify` accepts `--trust-key-id <hex>`. The agent that wrote this section did not execute these commands (human-only).

## Reusing the kit for a third app
1. Create `apps/<id>/rules/pack.json` (schema: `packages/core/src/model.ts`; each rule version has `appliesFrom`, `knownFrom`, `knownFromBasis`, and citations with a verbatim quote and snapshot SHA-256) and `apps/<id>/sources/<snapshot-id>/` (`original.bin`, `extracted.txt`, `meta.json`) in the original language.
2. Add `ground-truth/` examples (the developer runs `attest`), `impact-pairs.json`, `outputs.json` (label, unit, scale, period per output) and `trust-anchor.json`.
3. Copy an existing `apps/<id>/web/` (`index.html`, `vite.config.ts` using `makeConfig`, `package.json`, `src/`, `evidence-text.json`). Keep a `FACT_INPUTS` list equal to the pack's scope facts (RC-6 checks this for the two current apps).
4. Register the id by hand in `site/build.ts` (`APP_IDS`), `site/src/view.ts` (`APP_TITLES`), `site/src/pairs.ts` and `site/src/copy.ts` (`REFORM_CARDS`, `REPLAY_HOW`). There is no plugin mechanism.
5. Run `npm test` and `npm run build:dev`; the developer then runs `approve` and `npm run build:release`.
Logic the pack cannot express goes into `packages/core` only if it is domain-neutral; otherwise record it in `docs/decisions.md`. Not verified: no third app has been built from this guide.

## Approval trust boundary
An approval is a valid Ed25519 signature over the canonical digests of the rule pack, the gate report, and the ground-truth lock. Canonical digests ignore formatting-only changes (whitespace, key order, line endings); content changes and unparseable files change the digest or fail. The loader recomputes the digests, then trusts the approver public key only if its key id (SHA-256 of the SPKI DER) matches a trust anchor: `apps/<app>/trust-anchor.json` (outside `approvals/`), an out-of-band key id given by the verifier (`--trust-key-id` or `CHANGELING_TRUSTED_KEY_ID` for `verify`; `CHANGELING_TRUSTED_KEY_ID` for the site build), or both. With no anchor it fails closed.

In plain terms: approval is the project developer's digital signature over the rule pack, the gate report and the ground-truth lock. It is not legal certification and not an endorsement by any government agency. The developer can sign their own work; the signature only detects later modification.

Verification happens **at build time**. Release builds refuse unapproved packs. Browser re-verification is deferred and not claimed.

This detects: silent modification of a pack, gate report, or lock after approval; edits by an agent that lacks the passphrase; and replacing the public key without also changing the anchor.
This does not defend against: a developer who controls both the key and the repository, or a single unreviewed commit that changes the public key, the anchor, and the approval record together. Review changes to `trust-anchor.json` and compare the key id with one you recorded elsewhere.
The approval digest does not cover `outputs.json`, `impact-pairs.json`, or `web/evidence-text.json`; those files are checked by build gates and tests, not by the signature.
Verifying a stored gate report shows it was not altered. It does not show the gates ran; `approve` recomputes the gates.

**Passphrase.** The protection of `approve` is the key passphrase, not secrecy of the key file. `approve` also accepts the passphrase from `CHANGELING_PASSPHRASE`: never set that variable persistently in your shell or profile, because any process (including an agent) that can read the key file and environment could then sign. Agents must never run `approve`, `attest`, or `keygen`. A guard hook asks before shell commands that mention them; it is a safeguard, not a security boundary. The classifier was tested with sample payloads only, not inside a real Kiro session. An earlier regex version was confirmed in Default mode only.

## How Kiro was used
- What worked: specs, steering and a path-guard hook organised the build. Kiro agents wrote most of the code and the 400+ tests, including the build-time approval gate, the evaluator extensions and both apps. A read-only review wave (semantic, red-team, honesty, translation) found a stale-`dist/` release bypass and several overclaims, which were fixed before release (`docs/spikes/checkpoint-2-delivery.md`). The Crew reviewer returned fixed-format advice for the S5 proposal.
- Spec, steering, hooks, and a specs-driven workflow drove the build; Kiro agents wrote most of the code and tests. The developer approved scope, reviewed, and runs `keygen`, `approve`, `attest`, and deploy.
- Ground-truth expected values were derived with ChatGPT's help, then attested by the human developer against official sources. The checks were spot checks, not blind. Agent-generated tests are not ground truth.
- Failed attempts, kept in the record (`docs/spikes/s5.md`): the unedited agent-drafted proposal for the US rule change **failed** the citations gate (4 `QUOTE_NOT_FOUND`, an en dash corrupted to mojibake by a PowerShell read). A later run passes all gates only after a human-directed repair of four quotes; that is not agent self-correction. The agent also inferred a `knownFrom` date (2025-11-03) that comes from no source text. The production US pack keeps the 2025-07-04 enactment date; the S5 proposals are historical experimental evidence.
- Kiro Crew (separate repository `koheismh/changeling-crew`) reviews proposals as advice only and is not a runtime dependency. Crew cannot authenticate gate reports. Only one of the S5 runs went through the installed Crew app; earlier prompt attempts and runs are recorded in `docs/spikes/s4.md` and `s5.md`, including failures.
- Independent review: `docs/spikes/checkpoint-2-review.md` (supplied by the developer, not re-verified by the agent).

## Disclaimers and prior art
Outputs are demonstration estimates, not legal or tax advice. Impact numbers come from synthetic cases. A citation check verifies that a quote exists in a snapshot, not its legal interpretation. English translations in the apps are labeled non-official.

Rule engines and AI-assisted rule maintenance are not new: see [OpenFisca](https://openfisca.org) and LexImpact. The claim here is limited to a small reusable change-control skeleton with machine-checked citations, approval verified at build time, and reuse in two distinct apps.

## Source snapshots and licensing
Source: Children and Families Agency (CFA, こども家庭庁), Japan, for the JP snapshots. The CFA content is used under the terms of the CFA copyright policy, <https://www.cfa.go.jp/copyright-policy>, with the source credited. The project's edits, English translations and calculations are the developer's work, not the agency's, and the translations are non-official. The developer has not yet checked that policy against this use, so no license version is named here. What the agent read, including the terms in force when the archived pages were published, is in `apps/NOTICE.md`.

Source: Internal Revenue Service, Internal Revenue Bulletins 2024-45 and 2025-45, for the US snapshots. The IRS says content created or maintained by federal employees in the course of their duties is not subject to copyright, and asks for credit (<https://www.irs.gov/about-irs/use-of-content-from-irsgov>). The agent read that statement. The developer has not recorded a check, and no bulletin item was checked one by one, so the IRS terms are still **not verified**. This project is not approved, endorsed or sponsored by the IRS or the Department of the Treasury, and uses none of their logos, seals or insignia.

**Project code and source content are separate.** The MIT license in the root `LICENSE` ("Copyright (c) 2026 koheismh") covers the project's own code and text. The developer reported on 2026-12-04 that MIT is final for this repository and for `changeling-crew` (the agent has no record of when it was decided; it read both `LICENSE` files, which carry the same standard MIT text, and GitHub detects MIT for both). It does not cover the source documents under `apps/*/sources/`, the quotations of them in rule packs and evidence text, or translations derived from them; those stay under the publishers' terms. Original-language sources are preserved unmodified. Open rights questions, none resolved: `docs/spikes/source-licensing-review.md`.

Retrieval times in each `meta.json` are UTC, and the "Retrieved" column shows the UTC date (2026-11-23 UTC is the morning of 2026-11-24 in Japan).

| Snapshot id | Role | Original URL | Retrieved | SHA-256 | Publisher |
|---|---|---|---|---|---|
| `jp-cfa-annai-20231204` | JP, before (Archive copy of 2023-12-04) | https://web.archive.org/web/20231204125125id_/https://www.cfa.go.jp/policies/kokoseido/jidouteate/annai/ | 2026-11-23 | `5ce93290fec8436a7e2da91654f0ac61a5bef6c6959e868b614137f52c92d9b1` | CFA (via web.archive.org) |
| `jp-cfa-mottoouen-20240731` | JP, intermediate (Archive copy of 2024-07-31) | https://web.archive.org/web/20240731141704id_/https://www.cfa.go.jp/policies/kokoseido/jidouteate/mottoouen | 2026-11-23 | `bda926d93724a5f378e1e5e6e817efdabdf26acfadb42d595a922a797e454fd0` | CFA (via web.archive.org) |
| `jp-cfa-mottoouen` | JP, current | https://www.cfa.go.jp/policies/kokoseido/jidouteate/mottoouen/ | 2026-11-23 | `35e2dca8fe67a9e54bcb8384fd2062b3eb22ba8be583994e846f8470056e9b67` | CFA |
| `us-irb-2024-45` | US, before | https://www.irs.gov/irb/2024-45_IRB | 2026-11-23 | `cef28b208f698990d7d437709b203c20070d1a84c20fc9e67a2f2a741bd97320` | IRS |
| `us-irb-2025-45` | US, after | https://www.irs.gov/irb/2025-45_IRB | 2026-11-23 | `990554f1113fcf41f9be878868cd8e9c2b9f14ae9c75e721c055568a9c703517` | IRS |

Roles are the agent's reading of the snapshot names; see each `meta.json`.

## Not verified
- Devpost rules, deadline, required fields, and `.kiro` requirements: the rules page returned HTTP 403 to the agent. See `docs/submission-checklist.md`; all items are `unverified`.
- Source rights, still open and not resolved by the MIT decision: the CFA policy and its license version, the terms of the archived pages, the Internet Archive terms, third-party material inside source pages, and the IRS statement. See `docs/spikes/source-licensing-review.md` and `apps/NOTICE.md`.
- Correctness beyond the 14 attested examples (10 JP, 4 US), for example JP age-edge months and US edge cases such as age 65+, dependents, other filing statuses.
- Browser-side approval verification (deferred).
- Approval: both production packs carry the developer's signature (commit b437fc3, 2026-12-04, key id `bfa63952de606a49...`), and `verify` and `npm run build:release` report `verified`. The agent did not create these records. This detects later modification only; it is not legal certification and is checked at build time, not in the browser. Any later pack edit needs a new `approve` by the developer.
- Firefox and Safari; guard hook in Autopilot and spec sub-agent sessions; passphrase strength and key backup.
- Crew repository: GitHub shows it public and MIT on 2026-12-04 (agent-observed; the developer has not confirmed visibility in the checklist). Its example packs under `examples/s5/` quote IRS bulletin text, and the origin of `assets/icon.png` was not checked.
- Public site: only headless Edge was used by the agent (desktop and phone sizes). The developer's own check is recorded as reported, without details.

## Known limitations
Full list with causes and status: `docs/spikes/checkpoint-2-delivery.md` (entry "Task 7.6 part 2").
- Build integrity: on Windows a locked `dist` file can leave stale output; evidence and impact builders re-read `pack.json` after verification; the landing bundle digest presence is not checked.
- Approval scope: `outputs.json`, `impact-pairs.json` and `web/evidence-text.json` are outside the signature.
- Guard hook: its matcher omits `control_pwsh_process`, and it can be bypassed (wildcards, trailing dot, parent-directory operations, string-built commands). It is a safeguard, not a boundary.
- Evidence views list every citation of a used rule version, and some translation items remain open.
- Browser-side signature re-verification is deferred.
- Not tested: Firefox, Safari, a real phone.

## Developer steps (status on 2026-12-04)
Done, according to the repository, GitHub, or the developer's report:
- `keygen`, `approve` and `attest` for both apps (commit b437fc3 holds the approval records). After any later pack edit, run `approve` again.
- `npm run build:release` succeeds with both apps `verified` (GitHub Actions run #1 built the release).
- Project license: MIT, final for this repository and for `changeling-crew` (the developer's decision, as reported).
- Deploy: the developer ran the GitHub Pages workflow; the site is public (see "Apps and deployment"). The developer reported checking the public site.

Open (not reported as done, so not marked done):
1. Read the official Kiroween 2026 rules and update `docs/submission-checklist.md`; every rules item there is still `unverified`.
2. Check the CFA policy, the IRS statement and the open questions in `docs/spikes/source-licensing-review.md`, then update the attribution if needed.
3. Confirm the trust-anchor key id against a copy kept elsewhere.
4. Record the demo video and complete the Devpost submission.

## Deploy
Upload only the contents of `dist/` produced by a successful `npm run build:release`, over HTTPS to any static host. Open the public URL afterwards and record the result in `docs/submission-checklist.md`.

**GitHub Pages workflow (used on 2026-12-04).** `.github/workflows/deploy-pages.yml` builds and publishes `dist/` to GitHub Pages at <https://koheismh.github.io/kiroween-2026/>. It has no automatic trigger: the developer starts it with Actions > "Deploy to GitHub Pages" > "Run workflow" (`workflow_dispatch`), and it runs only from `main`. It uses `npm ci` and `npm run build:release` on Node 26, so it refuses to publish unless both apps carry the developer's approval. It pins `CHANGELING_TRUSTED_KEY_ID` to the approved public key id (the same id as in `apps/*/trust-anchor.json`), uses no secret or private key, and uses only official `actions/*` actions pinned to commit SHAs. The build uses relative paths, so it works under the `/kiroween-2026/` sub-path.

Run #1 (2026-12-04, 12:25 to 12:26 UTC, `main` at `ba8808c`) succeeded and the site is live over HTTPS. The Pages source is "GitHub Actions" (the deployment ran). Whether the developer limited the `github-pages` environment to `main` was not checked; the workflow itself refuses other refs. To redeploy after a change, run the workflow again.
