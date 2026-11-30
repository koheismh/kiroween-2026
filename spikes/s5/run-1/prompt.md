# S5 run-1: prompt given to the drafting agent

Recorded 2026-11-30 before the agent was invoked. The text between the two `PROMPT BEGIN` / `PROMPT END` lines is the exact prompt string passed to the agent invocation. Nothing else was passed (no `contextFiles` parameter).

## Invocation

- Mechanism: `invoke_sub_agent`, agent name `kirocrew-worker`, a distinct invocation from the orchestrating session. The agent has the default toolset and the workspace steering rules. It was not given the spec, `tasks.md`, or any chat history by the caller.
- Isolation limit (stated plainly): isolation rests on the prompt and on the agent obeying the forbidden-path list. The tool sandbox does not block reads of forbidden paths. The agent's read list is self-reported in its response and is not independently verifiable from here.

## Context files (allowed inputs) and sha256

| File | sha256 |
| --- | --- |
| `spikes/s5/run-1/diff.md` | `9d9aa6b299a6400e5d6de7e9f8ed2a17119eb7e53e335660a11aefb50696f862` |
| `spikes/s5/run-1/diff.json` | `d079593546f71e74b1f747dd90893b29c7f3768af540fb7d6adf0b367ad7053a` |
| `spikes/s5/run-1/baseline-pack.json` | `f673e61d79b322a496ce55fb13afa20fff6b0b1918224986ad0103dbc2fb168a` |
| `packages/core/src/model.ts` (pack schema: Zod envelope and `validateExpr`) | `794103d8a2d06c476d9f945db1b3e2772e9d1cf7c761c73be3ecd41bbbd7c8a7` |

Baseline derivation: `node spikes/s5/baseline.ts apps/us-tax-estimator/rules/pack.json 2024-11-04 spikes/s5/run-1/baseline-pack.json` (script `spikes/s5/baseline.ts`). Cutoff 2024-11-04 is the publication date of the original snapshot (`us-irb-2024-45`, the same date the repo pack uses as `knownFrom`). It keeps 2 versions and drops 1 (`standardDeductionCents@2025-revised`). A second run gave the same hash.

## Prompt

PROMPT BEGIN
You are drafting a rule-pack change proposal for a small rule-based tax estimator. A source document changed, and you must propose the matching update to the rule pack. A human and automated gates review your proposal afterwards. You do not approve anything.

TASK
The baseline rule pack encodes the 2025 US federal standard deduction for a single filer from the original IRS source (snapshot id `us-irb-2024-45`). A revised IRS source (snapshot id `us-irb-2025-45`) changed the amounts. Using only the section diff, propose an updated, complete rule pack that adds the revised rule version so that a decision can be reproduced under either knowledge date.

Scope: the 2025 standard deduction for the single filer only. Ignore every other filing status. Do not use any tax-year 2026 amounts.

ALLOWED INPUTS (read only these four files, nothing else)
1. spikes/s5/run-1/diff.md (section diff, with both snapshot sha256 values and verbatim changed passages)
2. spikes/s5/run-1/diff.json (same diff in JSON)
3. spikes/s5/run-1/baseline-pack.json (the current pack; your starting point)
4. packages/core/src/model.ts (the pack schema; it defines the pack structure and the expression operators)

FORBIDDEN (do not read, open, list, search, or run code that reads any of these)
- apps/us-tax-estimator/rules/ (any file)
- apps/us-tax-estimator/ground-truth/ and apps/us-tax-estimator/ground-truth-candidates/
- apps/us-tax-estimator/approvals/ and apps/us-tax-estimator/proposals/ (except for writing your two output files)
- docs/ (any file), including docs/spikes/s1.md and docs/decisions.md
- .kiro/ (any file), including specs and steering notes
- spikes/s5/diff.ts, spikes/s5/baseline.ts, and any other file under spikes/ except the two diff files and baseline pack named above
- apps/*/sources/ (you do not need the snapshots; the diff holds the verbatim text)
- any git history, git log, git show, or git diff command
If you cannot do the task without a forbidden file, stop and say so in your response instead of reading it.

OUTPUT (write exactly these two files, in the new directory apps/us-tax-estimator/proposals/s5-run-1/)
1. pack.json: the complete candidate rule pack (every existing rule version from the baseline, unchanged, plus your new or changed version). It must be valid under the schema in model.ts. Rules:
   - JSON only, integers only (money in cents, no floating point numbers).
   - Keep the baseline versions unchanged. Add a new version of the same rule with its own versionId.
   - Every rule version needs: ruleId, versionId, appliesFrom, optional appliesTo, knownFrom, knownFromBasis (one of enactment, publication, snapshot-upper-bound), citations (at least one), expr.
   - Each citation has sourceId (the snapshot id), snapshotSha256 (the sha256 of that snapshot as printed in diff.md), and quote. A quote must be copied character for character from a passage in diff.md or diff.json, with no paraphrase. Use the snapshot the passage belongs to.
   - Choose knownFrom and knownFromBasis for the new version from what the sources say, and explain the choice in notes.md. If the diff does not give you enough to justify a date, choose the most conservative option you can defend and say plainly that it is an assumption.
   - Do not change the scope block unless the diff requires it.
2. notes.md: a list of each change you made. For each change give: the rule id and version id, what changed (old value, new value, in cents), the verbatim quote that supports it, the snapshot id of that quote, and the reasoning for knownFrom, knownFromBasis, appliesFrom and appliesTo. Then list anything you were unsure about, and anything you did not do. Do not claim the legal reading is verified.

HARD CONSTRAINTS
- Do not create, edit, or delete any other file. In particular do not touch ground-truth, approvals, or the real rules/pack.json, and do not add or change any ground-truth example or test.
- You may check your pack.json against the schema by running one node command that imports validateRulePack from packages/core/dist/model.js and reads only your own pack.json. Do not run any other command that reads repository data.
- Do not run git commands. Do not commit.
- Do not fix or adjust your output after seeing anything other than the allowed inputs.

FINAL RESPONSE
When done, reply with: (a) the list of every file you read and every command you ran, in order; (b) the paths of the two files you wrote; (c) a short summary of the proposed change (rule id, version id, values in cents, knownFrom); (d) anything you were unsure about. Keep it factual and short.
PROMPT END
