# Checkpoint 2 review (2026-12-02)

Status: independent review, Claude Opus session, supplied by the developer; findings not independently re-verified by this agent. The text below is saved verbatim. Dispositions are in `docs/decisions.md` (entry "Checkpoint 2: GO-WITH-CONDITIONS") and `.kiro/specs/checkpoint-2-delivery/`.

---

I'm giving this **GO-WITH-CONDITIONS**, but the repository isn't submittable today. The core is sound and backed by evidence: the model, evaluator, temporal resolver, gates, approval and ground truth all check out. The product itself doesn't exist yet: there's no UI, no impact report, no approval record and no usable README. The risk is the build-out time (about 43 hours to the internal deadline), not the architecture. It's a GO only if you freeze scope today and meet the conditions at the end; otherwise it's a NO-GO.

**How I checked:** I read the spec, the decision log, the S1–S5 records, all of `packages/core/src`, both rule packs, the 14 attested examples, the hook and the `changeling-crew` repo. Typecheck is clean and all 157 tests in 17 files pass. I also ran read-only probes from temporary scripts, which I deleted afterwards: `runGates` and `verifyApp` on both real apps, boundary evaluations, hook payload tests and Crew fixture hashes. `git status` shows only your two existing uncommitted spec edits. I didn't run `attest` or `approve`.

## Release blockers (all verified unless marked)
1. **No applications exist.** There is no `apps/*/web`, UI, build or deployment, and the current spec explicitly excluded UI. Right now the two "apps" are two rule packs plus tests. That is the configuration-only variant your product brief rules out.
2. **Approval isn't enforced when an app loads the pack.** Only the CLI `verify` calls `verifyApp`. `webverify.ts` checks a signature over a payload. It doesn't recompute the pack, gate-report or lock digests, the key id, the trust anchor, or the gate report.
3. **No approval records exist.** `verifyApp` returns "approval record is missing" for both apps. The gates recompute green on both today (JP pack digest `17d81499…`, US `8d63a533…`), so `approve` should succeed. Any later pack edit invalidates it, so run it last.
4. **No impact report.** Nothing in the code produces "historical replay" or "correct at the time, superseded" output (checked with grep). That's the last step of the advertised pipeline.
5. **The public README is a stub with a false statement.** I checked it on GitHub: it says gate recomputation in `approve` is "planned, task 7.5", but that's implemented and tested. It has no description, run instructions, URLs, Kiro-usage write-up, or mention of the Crew app.
6. **Licensing gap.** The public repo redistributes CFA snapshots under Public Data License 1.0 without the attribution that S2 said belongs in the README. The root MIT `LICENSE` doesn't exclude `apps/*/sources/**`.
7. **The submission rules are unverified (assumption).** The rules page returned HTTP 403 to me too. A search snippet confirms the deadline (Dec 4, 2:00 pm PT = Dec 5, 07:00 JST) and the "built during the submission period" rule; your first commit is 2026-11-20, so that's fine. Video, URL and write-up requirements are assumed from past editions. Please read the rules today.

## High-impact gaps (not blocking)
- **A. The agent guard has a hole.**
  - The PreToolUse hook doesn't prompt for the `attest` or `approve` CLI commands, because their command text has no `ground-truth/` or `approvals/` segment. I tested this with sample payloads.
  - `attest` needs no secret, so an agent can re-lock the ground truth without any prompt.
  - `approve` accepts `CHANGELING_PASSPHRASE` from the environment, which agent shells inherit, and the key file is readable by the same OS user by design.
  - The README says an agent "that lacks the private key" can't approve. The real protection is the passphrase.
  - Fix: add `attest|approve|keygen` to the hook regex, correct the README wording, and warn against setting the variable persistently. The signature still covers the lock digest, so this is a guard gap, not a forgery path.
- **B. The US pack needs a decision before approval.**
  - The committed `rules/pack.json` has a revised version (knownFrom 2025-07-04, enactment, with a citation) that was written in S1 with full knowledge of the change.
  - The S5 candidate (knownFrom 2025-11-03, an upper bound) is the one that came through the workflow.
  - From the resolver logic, they disagree for knowledge dates 2025-07-04 to 2025-11-02. I verified the committed pack switches on 2025-07-04.
  - Pick one and say how it was produced.
- **C. Crew integration only works on hand-copied fixtures.**
  - The fixtures are byte-identical to the core evidence and the digests match.
  - No kit command produces the reviewer's input (`gate-report.json`, `pack-digest.txt`) for a proposal. Spike scripts did that, and the files were copied between repos by hand.
  - The reviewer gets no snapshot text, so its interpretation check is always "not checked". It runs through the installed Crew app only on run 3, and that's per your report.
  - For the bonus prize: turn `spikes/s5/run-gates.ts` into a CLI command that writes this input into the proposal directory, include the cited snapshot extracts, and show one installed-app review in the demo. The run-3 review already flagged item B, which is good demo material.
- **D. The JP app needs English for judges.** All quotes are Japanese, and the strict citation schema has no translation field. Keep labeled, non-official English in an app-side file. Changing the schema now would mean rerunning the gates.
- **E. Caveats the UI must state.**
  - The US tax comes from the Rev. Proc. rate schedule. Form 1040 requires the Tax Table below $100,000 of taxable income, so the S1 example of $3,961.50 would be about $3,965 there. This is from my general knowledge, not checked against a snapshot.
  - The JP age-3 boundary month returns a number even though the pack lists it as unverified, which conflicts with "never a best-guess number". At minimum, label it.
  - The Japanese "first March 31 after an age" date rule (`throughMarch31After`) sits inside the supposedly domain-neutral core. Disclose it rather than refactoring now.
- **F. Spec cleanup (judges will read `.kiro`).**
  - `tasks.md` has garbled Japanese on line 19.
  - Two control characters (BEL) replaced the "a" in `apps/` and `approvals/` on lines 108 and 110.
  - Tasks 7, 8 and 8.5 are checked off but still say "not started".
  - The ticked task 9.1 isn't committed yet.

Minor issues, worth fixing only if trivial:
- The unknown-fact check uses `in`, so an extra fact named `toString` is silently ignored instead of returning `UNKNOWN_FACT` (verified).
- The approval payload has no `appId`, and both apps share one key.
- The CLI's approval date is UTC.

## Verified strengths
- **Skeleton reuse is real at the engine level.** One evaluator runs both packs with no app-specific code.
- **Temporal resolution behaves as specified at the boundaries I probed.**
  - US: knowledge dated 2025-07-03 returns the old deduction, and 2025-07-04 returns the revised one.
  - JP: October 2024 with knowledge from 2024-07-30 uses the old rules.
  - A knowledge date before any version returns `NO_RULE_FOR_PERIOD`.
  - The US top bracket edge reproduces the IRS figure of $188,769.75.
- **Out-of-scope inputs return reason codes, never numbers.**
- **The approval tests cover the tampering cases.** Tampering, stale reports, failed gates, key substitution and a missing trust anchor are all tested, and `approve` recomputes the gates itself.
- **The S5 records are honest and reproducible.** I closed one open item: the two restored table-row quotes match only after whitespace normalization, because table cells sit on separate lines in `extracted.txt`. That's expected, not a defect.

**Not verified by me:** the submission and bonus-prize rules; events you reported (the live hook prompt, the installed Crew run 3, the ground-truth workflow); legal correctness beyond the 14 examples; whether the Crew repo is publicly reachable (my fetch timed out); Ed25519 in Firefox and Safari.

## Conditions for GO
1. **Today:** read the rules, decide item B, and write the next spec with at most 8 tasks covering steps 2–5. Commit the pending 9.1 edit.
2. **Two Vite + Preact apps with distinct UIs:** a JP household-and-children editor, and a US wage form with a bracket breakdown. Each shows the result, trace, citations, unsupported reasons, and an "as known on" control labeled historical replay.
3. **Approval check:** the build fails unless `verifyApp` passes, using the existing tested code. Add browser re-verification with WebCrypto, tested in Node against `verifyApproval`. If that slips, claim "verified at build time" only.
4. **Impact report:** a pure core function over the synthetic candidate cases at two knowledge dates, labeled as synthetic and as historical replay.
5. **Fixes:** item A, attribution plus a license note for the snapshots, and a README rewrite covering purpose, URLs, quick start, trust boundary, honest Kiro usage (including the S5 and Crew failures), disclaimers and prior art.
6. **Your steps:** run `approve` on both apps after the last pack edit, deploy, and record the video.
7. **Only if 2–5 are done by Dec 3 evening:** items C and F.

**Fallback:** if both apps aren't running locally on approved packs by Dec 3, 23:00 JST, ship build-time verification only and a generated static impact page. Keep the Crew review as recorded output, and say all of this in the README.
