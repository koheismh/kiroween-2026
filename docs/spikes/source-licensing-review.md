# Source attribution and licensing review (agent draft)

Date: 2026-12-04. Author: the agent. Status: draft for the developer. Nothing here is verified by the developer, is legal advice, or grants permission. Developer-only checks in `docs/submission-checklist.md` stay `unverified`.

## What was read
| Document | URL | Read on | Result |
|---|---|---|---|
| CFA copyright policy (current) | https://www.cfa.go.jp/copyright-policy | 2026-12-04 | Read on the second attempt (first fetch timed out). |
| Public Data License v1.0 (PDL 1.0), Digital Agency | https://www.digital.go.jp/resources/open_data/public_data_license_v1.0 | 2026-12-04 | Read in full. The page says the terms were set on Reiwa 6-07-05 (2024-07-05). |
| IRS "Use of content from IRS.gov" | https://www.irs.gov/about-irs/use-of-content-from-irsgov | 2026-12-04 | Read on the second attempt. |
| CFA copyright policy, archived, nearest to 2023-12-04 | web.archive.org capture 20231209074335 | 2026-12-04 | Read. Closest capture reported by the archive's availability API, not the exact day. |
| CFA copyright policy, archived, nearest to 2024-07-31 | web.archive.org capture 20240715103952 | 2026-12-04 | Read. Closest capture, 16 days before 2024-07-31. |
| Font Awesome Free license | https://fontawesome.com/license/free | 2026-12-04 | Read (the saved IRS pages embed its icons). |

Not read: the Internet Archive's terms of use; the CFA page "important information" link target beyond what the policy page itself printed; any license of the third-party scripts referenced in the saved HTML.

## Findings: Japan (CFA)
1. Current policy: content on the CFA site and social accounts is under PDL 1.0 unless a rights notice says otherwise, and copyright belongs to the agency unless stated. PDL 1.0 allows copying, public transmission, translation and adaptation, including commercial use, and says it is compatible with CC BY 4.0.
2. Conditions that matter here: credit the source (agency and page URL); when edited or processed, say so and say who did it, and do not present processed information as if the government published it unprocessed; third-party rights inside the content are the user's responsibility; logos, symbol marks and character designs are outside the terms (the CFA asks for an application to use its logo); individual laws may restrict some content; the publisher accepts no liability and may change content without notice; Japanese law applies with the court at the publisher's location as exclusive first-instance court. Numbers and simple tables or graphs are stated not to be protected by copyright.
3. The extracted text of the current CFA policy page numbers its items 1, 2 and 4. Item 3 (which in PDL 1.0 section 1.3 covers restrictions by individual laws) did not appear in the extract. Whether the page omits it was not established.
4. Historical terms: the archived policy pages nearest to the two archived snapshots show the Government Standard Terms of Use, version 2.0 (set 2023-01-23, CC BY 4.0 compatible). They require the source credit to include the date the content was referenced, and an edit statement. PDL 1.0 (2024-07-05) replaced them. The 2024-07-15 capture still shows version 2.0; whether the policy changed between 2024-07-15 and 2024-07-31 was not established.
5. The saved pages: the 2023-12-04 capture has no copyright line in its footer, only a link to the policy. The 2024-07-31 capture and the current page show "(c) Children and Families Agency, Government of Japan". The agent reads this as an ownership line, not a different license. This reading is unconfirmed.

## Findings: United States (IRS)
- The IRS says content created or maintained by federal employees in the course of their duties is not subject to copyright and may be freely copied, and asks for credit. It adds that if copyrighted material appears on the site or behind a link, the holder must be consulted.
- It prohibits using Treasury or IRS symbols, emblems, seals, insignia or colorable imitations where this could suggest approval, endorsement, sponsorship or association (it cites 18 U.S.C. 701, 31 U.S.C. 333 and 31 C.F.R. Part 37).
- This is a statement about copyright status, not a license. The checklist and README wording "IRS licence statement" is imprecise. The statement does not name Internal Revenue Bulletins, and the agent did not check each bulletin item.

## Inspection of the five saved snapshots
Method: PowerShell regex scans of `original.bin` (HTML) for images, scripts, iframes, media, PDF links, copyright and license words, credit words (Japanese and English), linked hosts. Read-only; no protected file was changed. A scan finds markers; it is not a full read, so "none found" is not "none exist".

| Snapshot | Terms in force at publication (as read) | Page markup found | Third-party or excluded items |
|---|---|---|---|
| `jp-cfa-annai-20231204` (archive copy) | Standard Terms 2.0 | 2 images (CFA logo svg, Instagram icon), 14 scripts, 13 inline svg, no iframes, no PDF links; footer has policy link only | CFA logo (excluded from the terms); social-media icon. No credit or reprint words found. |
| `jp-cfa-mottoouen-20240731` (archive copy) | Standard Terms 2.0 (capture 2024-07-15 as nearest) | 3 images (CFA logo, two illustrations), 3 scripts, no iframes, no PDF links | CFA logo; two page illustrations whose rights holder is not stated. No credit words found. |
| `jp-cfa-mottoouen` (current at retrieval) | PDL 1.0 per the current policy | 2 images (logo, one illustration), 4 scripts, 2 PDF links, no iframes | CFA logo; one illustration; analytics script references (`gov_userinsight_tag.js`, a Digital Agency analytics host); links to YouTube, Facebook, LINE, note. No credit words found. |
| `us-irb-2024-45` | IRS statement above | 7 images (IRS logo and interface icons), 6 scripts, 1 iframe (Google Tag Manager noscript), 7 inline svg | Inline Font Awesome Free icons, with comments "Font Awesome Free 6.x ... Copyright 2024/2025 Fonticons, Inc."; Google tag scripts; AddToAny script; IRS logo. |
| `us-irb-2025-45` | IRS statement above | Same chrome as 2024-45 | Same as above. |

- Saved files are HTML only. Images, scripts and logos are referenced by URL and not saved; nothing was executed by this project.
- The archive copies were fetched with the `id_` form; no archive.org markers were found inside them.
- The site shows none of these logos, images or page chrome. It shows quotations, non-official translations, project interpretations and calculated figures, each with publisher and URL (`dist/` contains no logo or original file).
- Bulletin text: 153,000 and 94,000 characters. Searched for "reprinted", "with permission", "public domain", "trademark"; no hits. Not read end to end.

## Where project code and source content are kept apart
- Project code: MIT, root `LICENSE`, "Copyright (c) 2026 koheismh". The developer's final choice is still an open checklist item (Requirement 9.8).
- Source content: owned by the publishers, under their terms. MIT does not cover `apps/*/sources/`, quotations of the source texts (rule pack citations, evidence text), or translations and summaries derived from them. Those files sit inside an MIT repository; the boundary is stated in `apps/NOTICE.md` but the LICENSE file itself was not edited (developer's decision).

## Drafts applied in this change
- `apps/NOTICE.md` rewritten, `README.md` section "Source snapshots and licensing" and the "Not verified" list updated, footers of all four pages (shared `SourceAttribution`), new rows and notes in `docs/submission-checklist.md` (no status changed to verified).
- README and site do not name PDL 1.0 or any license version, because Requirement 9.2 forbids it until the developer has checked the policy page. The CFA's own credit example (agency, page URL) does not require naming it. `apps/NOTICE.md` and this record do report what the agent read, labeled as such.
- Credit lines used: agency name (Japanese and English), the policy link, the date saved (UTC), the statement that this project edited and translated the content and that the English is non-official, no endorsement, no logo. The older Standard Terms required a reference date, so the date is included; PDL 1.0 and the CFA page require saying who edited, which the line does.

## Unresolved rights issues (none resolved by this review)
1. The developer has not checked the CFA policy or PDL 1.0 against this use. Until then Requirement 9.2 keeps the version out of README and site.
2. Which terms govern the two archived pages (2.0 at publication, PDL 1.0 now) is not established. The credit line is written to satisfy both as read.
3. The Internet Archive's terms of use were not read; any condition on copying archived pages is unchecked.
4. The CFA does not mark third-party material inside its pages, and PDL 1.0 puts clearance on the user. Two illustrations and the page text were not cleared; the project uses no image, but quoted text could include third-party text. Not checked.
5. The footer "(c)" reading (ownership line, not a different license) is unconfirmed.
6. Translations and quotations are adaptations of CFA text. The MIT license cannot widen what the CFA terms allow. Whether to state a separate terms line for `web/evidence-text.json` and pack citations is the developer's call.
7. PDL 1.0 chooses Japanese law and a Japanese court; not assessed for this project.
8. IRS: each bulletin item was not checked for third-party material; the seal and insignia rule means site wording must never suggest IRS approval.
9. Font Awesome Free icons (CC BY 4.0 per its page) sit inside the saved IRS HTML. The attribution comments are kept because the files are unmodified; the terms were read, not confirmed by the developer.
10. The saved HTML references tracking scripts; the repository keeps them as inert text.
11. The Devpost rules (license, third-party content, open source requirement) were never read (HTTP 403 earlier); developer-only.
12. Retrieval times in `meta.json` are UTC (2026-11-23T23:37Z to 23:40Z), which is 2026-11-24 morning in JST. README and site say "UTC".

## Not verified
Anything in this record about legal effect. The agent read public pages and compared them with what the repository does; it is not a legal review.

## Update 2026-12-04, after the deployment
- The developer deployed the site (GitHub Pages run #1, commit `ba8808c`) and reported checking it. The developer also decided that MIT is final for this repository and for `changeling-crew`. The agent read both `LICENSE` files (same standard MIT text, "Copyright (c) 2026 koheismh"); the GitHub API reports MIT for both and `visibility: public`.
- None of the unresolved issues above changed. The MIT decision answers which license the project code uses (Requirement 9.8). It does not answer issues 1 to 6 and 8 to 11. In particular, MIT cannot widen what the CFA or the IRS terms allow for quoted source text and translations (issue 6), and the site has been public since 2026-12-04 with the footer line that the developer's rights review is not finished.
- New issue 13: the `changeling-crew` repository (public, MIT) holds `examples/s5/run-1` to `run-3` with `pack.json` files that quote IRS bulletin text, and `assets/icon.png`. The agent read `run-3/review.md` and listed the repository files; it did not open every file or check where the icon came from. The IRS statement (federal-employee content is not subject to copyright) is the relevant text for the quotes, with the same limits as issue 8.
- Still not read: the Devpost rules (HTTP 403 earlier), which may add conditions on licensing and third-party content (issue 11).