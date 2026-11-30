The pack passes `validateRulePack`, but the baseline quotes I copied may have lost their original encoding.

**Encoding risk:** I read the allowed files with PowerShell `Get-Content`, which may have misdecoded `§` as `Â§`. I copied the baseline citation quotes exactly as displayed. If the real files contain `§`, the unchanged `2025-original` and `incomeTaxCents@2025` quotes in my `pack.json` differ from the baseline. A human should diff my `pack.json` against `baseline-pack.json` at the byte level. My two new quotes avoid `§` and `–`, so they are not affected.

**(a) Files read and commands run, in order**
1. `work_brief` (tool call). It failed with an identity error ("not reachable"), so I treated your message as the whole task. It did not read the repository.
2. `Get-Content` on `spikes/s5/run-1/diff.md`.
3. `Get-Content` on `spikes/s5/run-1/diff.json`.
4. `Get-Content` on `spikes/s5/run-1/baseline-pack.json`.
5. `Get-Content` on `packages/core/src/model.ts`.
6. Two file writes (below).
7. One `node -e` command that imports `validateRulePack` from `packages/core/dist/model.js` and reads only my `pack.json`. The result was `{"ok":true}`.

**(b) Files written**
- `apps/us-tax-estimator/proposals/s5-run-1/pack.json`
- `apps/us-tax-estimator/proposals/s5-run-1/notes.md`

**(c) Proposed change**
- Rule `standardDeductionCents`, new version `2025-revised-obbba`.
- The value goes from 1500000 to 1575000 cents ($15,000 to $15,750) for the single filer.
- It applies from 2025-01-01 to 2025-12-31.
- `knownFrom` is 2025-11-03 with basis `snapshot-upper-bound`.
- It cites `us-irb-2025-45` (sha256 `990554f1…3517`) twice:
  - "are increased to $15,750 for single individuals and married individuals filing separate returns"
  - "Accordingly, section 2.15(1) of Rev. Proc. 2024-40 is removed."
- I did not change `2025-original`, `incomeTaxCents@2025`, or the scope block, apart from the possible encoding issue above.

**(d) Unsure**
- **`knownFrom` is an assumption.** The diff gives no date. I inferred 2025-11-03 from the snapshot id and the baseline's 2024-11-04 for `us-irb-2024-45`, which looks like the Monday of bulletin week 45. The real release may be earlier. I picked the later date so the pack never claims earlier knowledge than the snapshot supports.
- **`incomeTaxCents@2025` may be out of date.** The revised source has a rate-table section (2.01) that was not in my inputs, so I could not check whether those tax rate tables still hold.
- **Quotes not checked against snapshots.** I copied them from the diff only and did not run the citation check.
- **Legal reading not verified.** Schema validation is the only check I ran.
