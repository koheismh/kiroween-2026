# Proposal s5-run-1: standard deduction, single filer, tax year 2025

Draft by an agent. The legal reading is not verified. A human must review it.

## Change 1: `standardDeductionCents` @ `2025-revised-obbba` (new version)

- Old value (`2025-original`, unchanged): 1500000 cents ($15,000).
- New value: 1575000 cents ($15,750).
- Supporting quote (snapshot `us-irb-2025-45`, diff passage D2, revised section 2.08):
  "are increased to $15,750 for single individuals and married individuals filing separate returns"
- Second quote (snapshot `us-irb-2025-45`, diff passage D1 hunk 5, revised section 3.01):
  "Accordingly, section 2.15(1) of Rev. Proc. 2024-40 is removed."
  It shows the original 2.15(1) table is superseded.
- The old $15,000 is in the diff for "Unmarried Individuals (other than Surviving Spouses and Heads of Households)" (original 2.15(1), snapshot `us-irb-2024-45`). The baseline already cites it.
- The two quotes were chosen to avoid the section sign, which appears garbled (`Â§`) in the diff text.

### Dates
- `appliesFrom` 2025-01-01, `appliesTo` 2025-12-31: same period as the original version. D2 says the amounts apply "for taxable years beginning after December 31, 2024", and D1 says "for any taxable year beginning in 2025". The scope is 2025 only.
- `knownFrom` 2025-11-03, `knownFromBasis` `snapshot-upper-bound`. **Assumption.** The diff gives no publication or enactment date. The baseline's `knownFrom` 2024-11-04 for snapshot `us-irb-2024-45` appears to be the Monday of Internal Revenue Bulletin week 45. I assumed the same pattern for `us-irb-2025-45` (Monday 2025-11-03). This is an inference from the snapshot id, not from a source text. The real release of Rev. Proc. 2025-32 may be earlier. I chose the later date because it never claims knowledge earlier than the snapshot supports. Basis `snapshot-upper-bound` was used because the date is a bound from the snapshot id, not a stated publication date.
- Because `knownFrom` differs from the original (2024-11-04), the two versions do not trigger the same-knownFrom overlap check.

### Not changed
- `2025-original` and `incomeTaxCents@2025` are copied from the baseline unchanged. `incomeTaxCents` refers to `standardDeductionCents` by `ref`, so it picks up the new version under a later knowledge date without edits.
- The `scope` block is unchanged. The diff does not require it.

## Unsure
- The `knownFrom` date (see above). It needs a human check against the official release date.
- Whether `incomeTaxCents@2025` (tax rate tables from the original source) is still current under the revised source. I did not look at it. The diff covers only the standard deduction sections, and the revised source has a rate-table section (2.01) that was not in my input.
- Whether the verbatim quotes match the snapshots. I copied them from the diff only. I did not run the citation check.

## Not done
- Did not change other filing statuses, the dependent limit, or the aged/blind amounts.
- Did not use 2026 amounts.
- Did not add ground truth or tests, and did not touch the real rules, approvals, or ground-truth.
- Did not check the pack against the repository's gates. Schema validation only.
