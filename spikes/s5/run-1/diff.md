# S5 run-1: section diff (US standard deduction, 2025)

Historical replay of two published IRS documents. Original text, English. Not live detection.

## Command and tools

```
node spikes/s5/diff.ts apps/us-tax-estimator/sources/us-irb-2024-45 apps/us-tax-estimator/sources/us-irb-2025-45 spikes/s5/run-1
```

- node v26.13.1
- typescript 7.0.2
- loader: `loadSnapshot` from `packages/core/dist/node/snapshots.js` (recomputes sha256 of `original.bin`, compares with `meta.json`, re-derives the text)

## Snapshots

- original `us-irb-2024-45` (Rev. Proc. 2024-40) sha256 `cef28b208f698990d7d437709b203c20070d1a84c20fc9e67a2f2a741bd97320`
- revised `us-irb-2025-45` (Rev. Proc. 2025-32) sha256 `990554f1113fcf41f9be878868cd8e9c2b9f14ae9c75e721c055568a9c703517`

## How sections were chosen

Sections split by headings (`SECTION n.` and `.nn` items) inside a region cut from each snapshot by anchor lines. Selected by explicit key after reading both tables of contents: original 2.15 (Standard Deduction); revised 2.08 (OBBBA section 70102) and 3.01 (2025 table that removes 2.15(1)). Each selection is checked by content (see script `need` calls).

The revised region ends before 'SECTION 4. 2026 ADJUSTED ITEMS', so no 2026 text is part of the diff input.

- original region: extracted.txt lines 1252-1681; selected key 2.15 (lines 1443-1456); 63 other sections in region skipped
- revised region: extracted.txt lines 604-636; selected keys 2.08 (lines 612-612) and 3.01 (lines 622-633); 18 other sections in region skipped
- skipped within selected: original 2.15(2) dependent and 2.15(3) aged/blind (not restated in the selected revised sections)
- full skipped key lists are in `diff.json`

## D1 changed: original 2.15(1) vs revised 3.01

### Hunk 1

Original (us-irb-2024-45):

```text
 (1) In general . For taxable years beginning in 2025, the standard deduction amounts under § 63(c)(2) are as follows:
```

Revised (us-irb-2025-45):

```text
 .01 Removal of Section 2.15(1) of Rev. Proc. 2024-40. Section 63(c)(7) as amended by the OBBBA provides the standard deduction amounts under § 63(c)(2) for any taxable year beginning in 2025 as follows:
```

### Hunk 2

Context:

```text
 Married Individuals Filing Joint Returns and Surviving Spouses (§ 1(j)(2)(A)) 
```

Original (us-irb-2024-45):

```text
 $30,000 
```

Revised (us-irb-2025-45):

```text
 $31,500 
```

### Hunk 3

Context:

```text
 Heads of Households (§ 1(j)(2)(B)) 
```

Original (us-irb-2024-45):

```text
 $22,500 
```

Revised (us-irb-2025-45):

```text
 $23,625 
```

### Hunk 4

Context:

```text
 Unmarried Individuals (other than Surviving Spouses and Heads of Households) (§ 1(j)(2)(C)) 
```

Original (us-irb-2024-45):

```text
 $15,000 
```

Revised (us-irb-2025-45):

```text
 $15,750 
```

### Hunk 5

Context:

```text
 Married Individuals Filing Separate Returns (§ 1(j)(2)(D)) 
```

Original (us-irb-2024-45):

```text
 $15,000 
```

Revised (us-irb-2025-45):

```text
 $15,750 
 Accordingly, section 2.15(1) of Rev. Proc. 2024-40 is removed.
```

## D2 added: revised 2.08 (no counterpart in the original)

```text
 .08 Section 70102 of the OBBBA amends § 63(c)(7) to make the temporary increases of the basic standard deduction amounts provided in § 63(c)(2) that were effective for taxable years beginning after December 31, 2017, and before January 1, 2026, permanent, and further increased the base amounts. As a result, § 63(c)(7) as amended by the OBBBA provides that, for taxable years beginning after December 31, 2024, the basic standard deduction amounts provided in § 63(c)(2) are increased to $15,750 for single individuals and married individuals filing separate returns; $23,625 for heads of households; and $31,500 for married individuals filing a joint return and surviving spouses. These amounts are adjusted for inflation for taxable years beginning after 2025. See section 3 of this revenue procedure for removal of section 2.15(1) of Rev. Proc. 2024-40.
```

