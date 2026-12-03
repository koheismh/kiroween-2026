# Translation and evidence review (read-only)

Reviewer role: bilingual JA-EN legal-translation reviewer and evidence auditor.
Scope: `apps/jp-child-allowance` (18 citations), `apps/us-tax-estimator` (7 citations), evidence views, `site/src/view.ts` `workedExample`.
Method: every pack quote and every `evidence-text.json` entry compared with the saved snapshots (`sources/*/extracted.txt`). The quote check was not re-run. The 18 JP and 7 US citation ids match the keys of `evidence-text.json` one to one.
Not verified: legal interpretation, anything outside the snapshots (for example the real Rev. Proc. 2024-40 release date), and the rendered UI (code read only).
Editing `web/evidence-text.json` does not change the pack digest (`site/build/evidence.ts` header says so). Fixes to the text only are therefore not a re-approval trigger. Fixes to a pack quote or `knownFrom` are.

Summary: 2 release-blocking, 8 should-fix, 7 minor. Numbers, ages, months and dates in all JP translations are correct. All JP and US quotes support their rule values. The two release-blocking items are one mistranslation and one landing-page passage choice.

## Release-blocking

### RB-1 `monthlyAllowanceYen@post-2024-10#5`: reversed meaning in translation
- Quote: 児童の兄姉等（18歳に達する日以後の最初の3月31日を経過した後の22歳に達する日以後の最初の3月31日までの間にあって親等に経済的負担のある子をいいます。以下同じ。）について監護に相当する世話等をし、その生計費を負担している方（「監護相当・生計費の負担についての確認書」等の提出が必要となります。）
- Current: "Elder siblings etc. (children who are past the first March 31 after reaching 18, up to the first March 31 on or after reaching 22, and who are an economic burden on their parents etc.; the same below). The person must provide care equivalent to custody for them and bear their living costs (a "confirmation of care equivalent to custody and bearing of living costs" or similar must be submitted)."
- Problems: 親等に経済的負担のある子 means children for whom the parent or other carer bears the financial burden. "An economic burden on their parents" reverses the party and reads as pejorative. "The person must provide care" adds a requirement. The Japanese describes who the person is (a person who does and bears these things), inside the list of people who newly need to apply. The translation also drops that frame.
- Suggested: "People who provide care equivalent to custody for, and bear the living costs of, a child's elder siblings etc. (the same below: children for whom their parents etc. bear a financial burden, who are past the first March 31 after turning 18 and up to the first March 31 on or after turning 22). A \"confirmation of care equivalent to custody and bearing of living costs\" or similar must be submitted."
- Context to add in `interpretation` or `unresolved`: the quote sits in the list "People who newly need to apply after the reform". The pack uses it only to define which 18-22 siblings count for third-child ranking.
- The pack value is fine. This is a translation-text fix only.

### RB-2 Landing worked example, JP: picks the under-3 amount line for a household of children aged 11, 8, 5
- `site/src/view.ts` `workedExample`. The lead figure is JP-01-02 (35,000 to 50,000 yen). Snapshot behind "after": `jp-cfa-mottoouen-20240731`.
- Score is +2 when the rule version starts with `monthlyAllowanceYen@`, and +1 when the translation matches `/yen|\$|dollar/`. `post-2024-10#2` (under 3) and `#3` (age 3 to high school) both score 3. `reduce` keeps the first, so `#2` is shown.
- Shown: 3歳未満 15,000円（第3子以降は30,000円） / "Under 3 years old: 15,000 yen (30,000 yen from the third child onward)". No child in the household is under 3. The correct passage for 10,000 + 10,000 + 30,000 = 50,000 is `#3`: 3歳以上高校生年代まで 10,000円（第3子以降は30,000円）.
- Why release-blocking: the quote shown first on the front page does not support the 50,000 figure beside it. Judges cannot read the Japanese.
- Fix: break ties toward the band that contains the example's children, or add a per-pair `evidenceHint` (citation id) in the impact pair. Do not make the choice by array order. Related test: `site/src/view.test.ts`.

## Should-fix

### SF-1 Landing worked example, US: shows a header sentence with no number
- Lead figure: US-01-02, `incomeTaxCents` (3,961.50 to 3,871.50 dollars; I recomputed both from Table 3 and the deduction, they are right). After-snapshot `us-irb-2025-45` holds only `standardDeductionCents@2025-revised#0..#2`.
- The `score` regex tests `e.translation ?? e.quote`. The US translation is the string "not applicable, source is English", which is non-null, so the quote is never tested. All three score 0 and `#0` is shown: "Section 63(c)(7) as amended by the OBBBA provides the standard deduction amounts under § 63(c)(2) for any taxable year beginning in 2025 as follows:". It has no number.
- Fix: treat a "not applicable" translation as null in `score`, so `#1` ($15,750) wins. Also say on the page that the tax figure changed because of the deduction: the shown quote is for the deduction, not the tax.

### SF-2 Evidence views show every citation of each rule version, whatever the result used
- `apps/jp-child-allowance/web/src/evidence-view.ts` `entriesForTrace` and `apps/us-tax-estimator/web/src/evidence-view.ts` `selectEvidence` filter by rule version only.
- US is fine in practice: each version has 2 or 3 citations, all relevant. A replay before 2025-07-04 shows only the original version.
- JP shows, for example for one 16-year-old in post-2024 months, the under-3 line, the third-child note and the elder-sibling quote (`#5`). For a pre-2024 household below the income limit it shows the 5,000 yen special-benefit quote. The page says "One block per rule version used", which is accurate, but a reader may think each quote was applied.
- Suggested: keep as is and change the heading text to "All citations for the rule versions used", or filter by trace branch. Branch filtering is more work and not needed for correctness.

### SF-3 `monthlyAllowanceYen@post-2024-10`: no citation states that the income test was dropped for the 5,000-yen band
- The post rule has no income test. `#6` (people over the cap who receive neither benefit must now apply) supports removal of the cap only by inference. The translation and interpretation say so correctly.
- Nothing quoted covers households between the old limit and the old cap, who got 5,000 yen and now get the full amount. The 2024 page is silent on 所得制限, so the 2024 snapshot does not support this by quote. Evidence is only attested example JP-04 (cap case).
- Suggested: add to `unresolved` of `#6`: "Removal of the lower income limit (the 5,000-yen band) is not stated in the snapshot." Check whether any attested example covers that band. Do not present as source-stated.

### SF-4 `incomeLimitYen@2023-12#0` and `incomeCapYen@2023-12#0`: column reading is unquoted, though the snapshot states it
- The quote starts at "0人" and omits the header row. The snapshot has: 扶養親族等の数 ①所得制限限度額 ②所得上限限度額 / 所得制限限度額（万円） 収入額の目安（万円） 所得上限限度額（万円） 収入額の目安（万円）. I checked it: column 1 is the limit (622 gives 6,220,000), column 3 is the cap (858 gives 8,580,000), 622 + 38 = 660 matches the 38万 step in the snapshot, and the pack tables match all six rows.
- The unresolved texts ("Which column ... is the project's reading") understate this. The reading is stated in the snapshot, just not in the cited quote.
- Suggested: extend the quote with the header row and the line "扶養親族等の数に応じて、限度額（所得額ベース）は、1人につき38万円…を加算した額となります" (needs a pack edit and re-approval; do it only if time allows). Otherwise change the unresolved text to "Header row is in the snapshot but not in the quote".

### SF-5 `monthlyAllowanceYen@pre-2024-10#4`: unresolved claim is wrong, the snapshot says per child
- Current unresolved: "Whether the 5,000 yen is paid per child or per household is read by the project as per child. The quote does not state this."
- Snapshot, income-limit section: 特例給付（児童1人当たり月額一律5,000円）. The snapshot does state per child; the cited quote does not.
- Suggested: "The cited sentence does not say per child; the income-limit section of the same snapshot says 児童1人当たり月額一律5,000円."

### SF-6 US `standardDeductionCents@2025-revised#2`: enactment quote is from another document in the bulletin
- Quote: "The OBBBA was signed into law on July 4, 2025." It exists (IRB 2025-45, section 3 "Transitional guidance" of a notice on § 6050AA reporting), not in Rev. Proc. 2025-32. The sentence is correct and supports knownFrom 2025-07-04 as a date. It does not say the standard deduction changed on that date.
- Better support in the same snapshot, Rev. Proc. 2025-32: "Section 70102 of the OBBBA amends § 63(c)(7) ... increased to $15,750 for single individuals ...". Neither sentence gives the effective-date link on its own; the pair does.
- Suggested: add to `unresolved`: "The enactment sentence is from a different notice in the same bulletin; its context is § 6050AA reporting." Optionally replace or add the §70102 sentence (pack edit).

### SF-7 US `incomeTaxCents@2025` knownFrom 2024-11-04 with basis "publication"
- Snapshot: IRB 2024-45 is dated November 4, 2024 (found in the text). The unresolved note in `standardDeductionCents@2025-original#0` says the date "appears to be" the Monday of week 45. The snapshot text does state it, so the hedge can go.
- The basis says "publication", but this is the bulletin date, which is later than the Rev. Proc. release. I believe the Rev. Proc. was released earlier (October 2024); unverified, not in the snapshot. Compare JP, which uses "snapshot-upper-bound".
- Suggested: rename the basis to "bulletin-date-upper-bound" or say so in the unresolved text. Replays between the real release and 2024-11-04 would be wrong (conservatively).

### SF-8 US `incomeTaxCents@2025#0`: unresolved says "not checked", but the 2025-45 snapshot supports it in part
- IRB 2025-45 says Section 70101 of the OBBBA makes the existing seven rates (10, 12, 22, 24, 32, 35, 37%) permanent. That supports unchanged rates, not unchanged bracket thresholds. The thresholds are not in the 2025-45 snapshot (no "Not over $11,925").
- Suggested: say "rates are confirmed unchanged in IRB 2025-45; thresholds are not checked there".

## Minor

- M-1 `incomeLimitYen@2023-12#0` / `incomeCapYen@2023-12#0` translation: `0人` becomes "0" (no "persons"); four unlabeled numbers are shown. Add a bracketed, labeled project note "[snapshot headers: income limit, salary guide, income cap, salary guide; units of 10,000 yen]". The translation otherwise matches: 103万円 as 1.03 million yen, 同一生計配偶者 as same-livelihood spouse, 施設入所等児童 as children in facilities.
- M-2 `incomeCapYen@2023-12#1`: "figure marked ②" is correct. Unresolved says the ② column is the project's reading; the snapshot header says ②所得上限限度額.
- M-3 `monthlyAllowanceYen@pre-2024-10#2` and `#3`: "小学校修了前" and "中学生" are translated literally, which is right. The interpretation turns them into March 31 after the 12th and 15th birthdays. Only the 15th is in a quote (`#0`). Add to unresolved that "after the 12th birthday" is the project's reading of 小学校修了前.
- M-4 `paymentsPerYear@pre-2024-10#0` translation: "the allowance up to the previous month is paid for each" is awkward. Suggested: "In principle, the allowance is paid each year in June, October and February, covering the months up to the previous month in each case." (Count 3 is right; the snapshot example says the June payment covers February to May, 4 months.)
- M-5 `paymentsPerYear@post-2024-10#0` translation is correct (even months, two months each). Optional: add "(for example, the June payment covers April and May)", which the snapshot has.
- M-6 `児童手当等` is translated "child allowance etc." in `incomeCapYen#1` and `pre-2024-10#4`. The snapshot defines it as the child allowance and the special benefit together. Add to the interpretation.
- M-7 The pre-2024 versions have `appliesFrom` 2023-12-01 (the pack scope start), which is not in any source. Post-2024 `appliesFrom` 2024-10-01 is supported by `post-2024-10#0`. The end of the pre version is supported by 現行制度（令和6年9月まで） in the 2024 snapshot, which is not cited. Fine for the replay model; mention in a decision-log note if asked.

## Checked and correct (no change)

| Citation id | Result |
|---|---|
| `incomeLimitYen@2023-12#0` | All 24 numbers match the snapshot and the pack table (6,220,000 to 8,120,000). Translation correct apart from M-1. |
| `incomeCapYen@2023-12#0` | Same table; cap 8,580,000 to 10,480,000 matches column 3. |
| `incomeCapYen@2023-12#1` | 令和4年10月支給分 = October 2022, correct. Meaning correct. |
| `monthlyAllowanceYen@pre-2024-10#0` | 15th birthday, first March 31 after: correct. |
| `...pre-2024-10#1` | Under 3, 15,000: correct. Supports pack. |
| `...pre-2024-10#2` | 10,000 / third child 15,000: correct. Pack: elementary band 15,000 for the third child. Matches. |
| `...pre-2024-10#3` | Junior high 10,000: correct. |
| `...pre-2024-10#4` | 5,000 between limit and cap: correct; pack uses `gte limit` and `lt cap`. |
| `...pre-2024-10#5` | Third child counted up to 18 (first March 31 after 18th birthday): correct. |
| `...post-2024-10#0` | October Reiwa 6 (2024): correct. "Will change": correct. |
| `...post-2024-10#1` | 0 to first March 31 on or after reaching 18: correct. |
| `...post-2024-10#2`, `#3` | 15,000 / 30,000 and 10,000 / 30,000: correct. Pack: third child 30,000 in both bands. |
| `...post-2024-10#4` | Third child counted from the oldest among the child and elder siblings etc.: correct. Pack counts only older ones within 18, or within 22 and `supported`. |
| `...post-2024-10#6` | Translation correct (see SF-3 for relevance). |
| `paymentsPerYear@pre-2024-10#0` | June, October, February = 3. Correct. |
| `paymentsPerYear@post-2024-10#0` | Even months = 6. Correct. |
| US `standardDeductionCents@2025-original#0/#1` | $15,000 for unmarried individuals in IRB 2024-45, 1,500,000 cents. Correct. |
| US `standardDeductionCents@2025-revised#0/#1` | $15,750 for unmarried individuals in IRB 2025-45, 1,575,000 cents. Correct (the separate-returns row also says $15,750, the quote includes the row label, so it is unique). |
| US `incomeTaxCents@2025#0/#1` | Table 3 rates and thresholds match the pack bands: 1,192,500; 4,847,500; 10,335,000; 19,730,000; 25,052,500; 62,635,000 cents and 10/12/22/24/32/35/37%. |

## Labeling in the UI
- JP `web/src/evidence.tsx` + `evidence-view.ts`: quote labeled "Official source text" (`lang="ja"`), translation "Non-official translation", interpretation "Project interpretation, not verified by the citation check", plus the check label "Quote exists in snapshot", and a card-level note "English text is not official". No translation is shown unlabeled. A missing translation shows "not provided".
- US `web/src/evidence-view.ts`: English source shows label "translation" with "not applicable, source is English". That is accurate and not mislabeled as non-official.
- Landing `site/src/main.tsx` lines 137, 154, 162: "non-official" is stated for the translation and for the interpretation. The "English text is non-official" sentence is on the page for JP. OK.
- Wording nit: JP interpretation texts state project readings as "The pack pays ..." (fine) but a few start with a legal-sounding statement, for example "Before October 2024 a household at or above the income cap gets nothing" (`incomeCapYen#1`). It is supported by the quote.

## Relevance of knownFrom and dates
- JP `knownFrom` 2023-12-04 and 2024-07-31 are the Wayback capture dates of the two snapshots, labeled `snapshot-upper-bound`. Both are honest upper bounds. The page content for the reform (October 2024) was probably public earlier. Replays between earlier announcements and 2024-07-31 will show "known unverified", not a wrong number.
- US `knownFrom` 2025-07-04 (enactment) is supported by `#2`. See SF-6 for context. 2024-11-04 see SF-7.
