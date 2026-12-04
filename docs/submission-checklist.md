# Submission Checklist

Status vocabulary: `unverified` means nobody has checked the item against the official Rules_Page. The Agent never marks an item `verified`. Only the Developer may change a status, and must keep the earlier `unverified` entry in the history section at the end of this file.

Two further labels (added 2026-12-04) record what the Agent was told or saw, without claiming a check against an official source: `Developer-reported` means the Developer told the Agent, with no log or detail; `Agent-observed` means the Agent fetched or ran something on the stated date (the method is named). Neither label is `verified`. The Rules_Page items (rows 1 to 11 below) have no report and stay `unverified`.

## Blockers

Rule: any item still `unverified` on Dec 4 at 12:00 JST is moved to this section as a blocker. Currently no item has been moved. All items below are `unverified`.

## Finding: the rules page was not read (2026-12-03)

The Kiroween 2026 rules page (`https://kiroween.devpost.com/rules`) and the main page (`https://kiroween.devpost.com/`) returned HTTP 403 to the Agent. Their content was not read. Nothing in this file comes from the rules page.

## Required items (Developer must verify against the Rules_Page)

Every row: status `unverified`. Action: Developer must verify against the Rules_Page (`https://kiroween.devpost.com/rules`).

| # | Item | Status | Verified value | Verified on |
|---|---|---|---|---|
| 1 | Submission deadline and timezone | unverified | | |
| 2 | Required Devpost fields | unverified | | |
| 3 | Repository visibility and URL requirements | unverified | | |
| 4 | `.kiro` directory requirements | unverified | | |
| 5 | Open source license requirement | unverified | | |
| 6 | Demo video requirements (length, language, hosting) | unverified | | |
| 7 | Text description requirements | unverified | | |
| 8 | Category selection (Skeleton Crew) and any bonus prize (Best Kiro Crew App) | unverified | | |
| 9 | Requirement to show Kiro usage | unverified | | |
| 10 | Eligibility and team rules | unverified | | |
| 11 | File or screenshot requirements | unverified | | |

## Schedule (as given by the Developer)

Status of all dates: `unverified against Rules_Page`.

| Milestone | Date (JST) | Status |
|---|---|---|
| Local completion | Dec 3, 23:00 | unverified against Rules_Page |
| Public release | Dec 4 | unverified against Rules_Page |
| Internal deadline | Dec 4, evening | unverified against Rules_Page |
| Submission deadline | Dec 5, 07:00 | unverified against Rules_Page |

## Facts retrieved by the Agent (from search snippets, not the rules page)

- The Kiroween 2026 main page snippet names prizes of $100,000 and options such as Kiro Crew, specs, hooks, steering, powers, and MCP. Source: `https://kiroween.devpost.com/`. Label: from search snippet, not the rules page.
- A dev.to article names four categories, including Skeleton Crew. Source: `https://dev.to/leethone/kiroween-2026-frankenmcp-stitches-mcp-servers-into-one-monster-h5a`. Label: from search snippet, not the rules page.

## 2025-edition caveat

The description "two distinct applications from your foundation" comes from the 2025 edition page `https://kiroween-2025.devpost.com/`. It is not confirmed for 2026.

## License items
Agent notes added 2026-12-04 from `docs/spikes/source-licensing-review.md` and `apps/NOTICE.md`. The Agent read the public pages named there. No status below was changed to verified, and only the Developer may do that. The notes are not legal advice and not a grant of permission.
| Item | Status | Note |
|---|---|---|
| Project code license (root `LICENSE`) | Developer-reported: MIT is final (2026-12-04), for this repository and for `koheismh/changeling-crew` | Agent-observed 2026-12-04: both `LICENSE` files (raw files on `main`) are the same standard MIT text, "Copyright (c) 2026 koheismh", and the GitHub API reports `MIT` for both repositories. Requirement 9.8 is met for both. The Devpost rule on licensing (row 5 above) is still `unverified`. The MIT license covers project code and original text only. It does not cover source snapshots, quotations of them in rule packs and evidence text, or translations derived from them (see `apps/NOTICE.md`). |
| Snapshot `jp-cfa-annai-20231204` (publisher: Children and Families Agency, via web.archive.org) | license unverified | Agent read the current CFA policy (it names PDL 1.0 as the default terms) and the archived policy pages nearest to 2023-12-04 and 2024-07-31 (Standard Terms of Use 2.0, which also asked for a reference date). Which terms govern this archived page is not established. Contains the CFA logo (excluded from the terms) by URL only. |
| Snapshot `jp-cfa-mottoouen` (CFA) | license unverified | Page as it stood at retrieval. Current policy as above. Two illustrations and two PDF links are referenced by URL only; their rights holders are not stated on the page. |
| Snapshot `jp-cfa-mottoouen-20240731` (CFA, via web.archive.org) | license unverified | Archived page. Nearest archived policy (2024-07-15) shows Standard Terms 2.0. Two illustrations and the CFA logo are referenced by URL only. |
| Snapshot `us-irb-2024-45` (IRS) | license unverified | Agent read the IRS statement: content created or maintained by federal employees in their duties is not subject to copyright, credit requested, copyrighted or linked material needs the holder's permission, no use of Treasury or IRS insignia that suggests endorsement. It is a statement about copyright status, not a license, and the bulletin items were not checked one by one. Saved HTML embeds Font Awesome Free icons (CC BY 4.0 per its page, attribution comments kept). |
| Snapshot `us-irb-2025-45` (IRS) | license unverified | Same as `us-irb-2024-45`. |
### Source rights: checks only the Developer can mark verified
Every row: status `unverified`. Details and reasons: `docs/spikes/source-licensing-review.md`, "Unresolved rights issues".
| # | Check | Status | Verified value | Verified on |
|---|---|---|---|---|
| L1 | Read the CFA copyright policy (`https://www.cfa.go.jp/copyright-policy`) and PDL 1.0 yourself; decide whether README and site may name the license version (Requirement 9.2) | unverified | | |
| L2 | Decide which terms govern the two archived CFA pages (Standard Terms 2.0 at publication, PDL 1.0 now), or keep the credit line that satisfies both | unverified | | |
| L3 | Read the Internet Archive's terms of use for copying archived pages | unverified | | |
| L4 | Decide whether quotations and translations of CFA text inside the MIT repository need their own terms line, or ask the CFA | unverified | | |
| L5 | Confirm the footer "(c) Children and Families Agency, Government of Japan" is an ownership line and not a different license | unverified | | |
| L6 | Read the IRS statement (`https://www.irs.gov/about-irs/use-of-content-from-irsgov`) and confirm it covers the two bulletins used | unverified | | |
| L7 | Confirm the Devpost rules on licensing and third-party content (Required item 5 above) | unverified | | |
| L8 | Confirm the site footers and README credit lines are acceptable, then remove "The developer's rights review of these sources is not finished" only when this review is finished (the site is public with that line since 2026-12-04) | unverified | | |
| L9 | `changeling-crew`: the IRS bulletin text quoted in `examples/s5/run-*/pack.json`, and the origin of `assets/icon.png` (not inspected by the Agent) | unverified | | |
## Crew repository visibility

| Item | Status |
|---|---|
| `koheismh/changeling-crew` is public, so the landing page links to Crew `review.md` files (commit `f52cf21`) work | Agent-observed 2026-12-04: the GitHub API reports `visibility: public`, `private: false`, license MIT; the repository page and the three `review.md` links (commit `f52cf21`, runs 1 to 3) returned HTTP 200 without sign-in. The Developer's own confirmation is still pending. |

## Independent review

`docs/spikes/checkpoint-2-review.md`: supplied by the Developer, not re-verified by the Agent.

## Deployment check (Developer)

| Item | Status |
|---|---|
| GitHub Pages workflow `.github/workflows/deploy-pages.yml` (added 2026-12-04 by the Agent; manual `workflow_dispatch`, main only) | Agent-observed 2026-12-04 (GitHub API): run #1 started by `koheismh` via `workflow_dispatch` on `main` at commit `ba8808c`, 12:25:54 to 12:26:34 UTC, conclusion `success` (<https://github.com/koheismh/kiroween-2026/actions/runs/47334173784>). The Pages source is "GitHub Actions" (the deployment ran). Whether the `github-pages` environment is limited to `main` was not checked. |
| Deployed only the output of a successful `npm run build:release` (`dist/`), over HTTPS | Developer-reported: deployed with the workflow. Agent-observed 2026-12-04: the workflow file runs `npm run build:release` and uploads only `dist`; the deployed bundles embed `builtFrom` `ba8808c` (the run's commit); all four pages load over `https://` with no foreign requests. The Developer has not recorded a check of "only dist/". |
| Public URL opened after deployment; result recorded here | Developer-reported: the Developer opened and checked the public site (no details, browsers or pages were given to the Agent). Agent-observed 2026-12-04 (headless Edge, 1366 and 390 px, <https://koheismh.github.io/kiroween-2026/>): all four pages HTTP 200 and rendered, no console errors, no horizontal overflow, no build banner, footer "Release build"; the in-site links (23 across the four pages) 200; landing figures 35,000 to 50,000 yen and $3,961.50 to $3,871.50 equal the README; impact page shows 5 JP and 2 US pairs; presets give the same values; approval details show key `bfa63952...` and pack fingerprints `1a95d8e4...` (JP) and `8d63a533...` (US), equal to the approval records; 20 URLs tested (every URL in the README, every external link on the four pages, and the repository and `LICENSE` pages) all returned HTTP 200 (status only, not content). |
| Demo video recorded | unverified |

## History

No earlier entries. Created 2026-12-03 with every item `unverified`.
2026-12-04: the Agent expanded the notes in "License items" and added the rows L1 to L8, all `unverified`. No status was changed to verified. Replaced note text of the snapshot rows: "No terms statement recorded. CFA copyright policy: `https://www.cfa.go.jp/copyright-policy` (not checked by the Agent)" (CFA rows) and "IRS licence statement not verified" (IRS rows).
2026-12-04 (after the deployment): the Agent recorded, without changing any item to `verified`: the Developer's reported public-site check and final MIT decision for both repositories (`Developer-reported`); the Agent's own observations of the workflow run, the public site, the two `LICENSE` files and the Crew repository (`Agent-observed`); and row L9. Earlier text replaced in this file: the project license row said "open item for the Developer"; the Crew repository row said "unverified. Developer must confirm."; the three deployment rows said "not run; unverified" and "unverified". Rules_Page rows 1 to 11, the schedule rows, the demo video row and L1 to L8 are unchanged and still `unverified`.
