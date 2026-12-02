# Submission Checklist

Status vocabulary: `unverified` means nobody has checked the item against the official Rules_Page. The Agent never marks an item `verified`. Only the Developer may change a status, and must keep the earlier `unverified` entry in the history section at the end of this file.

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

| Item | Status | Note |
|---|---|---|
| Project code license (root `LICENSE`) | open item for the Developer | The Developer must confirm the chosen license is final (Requirement 9.8). |
| Snapshot `jp-cfa-annai-20231204` (publisher: Children and Families Agency, via web.archive.org) | license unverified | No terms statement recorded. CFA copyright policy: `https://www.cfa.go.jp/copyright-policy` (not checked by the Agent). |
| Snapshot `jp-cfa-mottoouen` (CFA) | license unverified | Same as above. |
| Snapshot `jp-cfa-mottoouen-20240731` (CFA, via web.archive.org) | license unverified | Same as above. |
| Snapshot `us-irb-2024-45` (IRS) | license unverified | IRS licence statement not verified. |
| Snapshot `us-irb-2025-45` (IRS) | license unverified | IRS licence statement not verified. |

## Crew repository visibility

| Item | Status |
|---|---|
| `koheismh/changeling-crew` is public, so the landing page links to Crew `review.md` files (commit `f52cf21`) work | unverified. Developer must confirm. |

## Independent review

`docs/spikes/checkpoint-2-review.md`: supplied by the Developer, not re-verified by the Agent.

## Deployment check (Developer)

| Item | Status |
|---|---|
| Deployed only the output of a successful `npm run build:release` (`dist/`), over HTTPS | unverified |
| Public URL opened after deployment; result recorded here | unverified |
| Demo video recorded | unverified |

## History

No earlier entries. Created 2026-12-03 with every item `unverified`.
