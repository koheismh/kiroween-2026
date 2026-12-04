# Source Notice

Agent draft of 2026-12-04, written from public pages the agent read on that date. The developer has not reviewed it. It is not legal advice and not a grant of permission. Details, method and open questions: `docs/spikes/source-licensing-review.md`.

## 1. Project code and source content are separate
- **Project code** is under the MIT license in the root `LICENSE` ("Copyright (c) 2026 koheismh"). The developer reported on 2026-12-04 that MIT is final for this repository and for the separate `changeling-crew` repository. The agent read both `LICENSE` files: the same standard MIT text, and GitHub detects MIT for both. The decision covers code and the project's own text only. It does not settle the source rights below.
- **Source content** belongs to its publishers and stays under their terms (sections 3 and 4). The MIT license does not cover:
  - the snapshots under `apps/*/sources/` (`original.bin`, `extracted.txt`);
  - quotations of those texts in rule pack citations (`apps/*/rules/pack.json`) and in `apps/*/web/evidence-text.json`;
  - translations, summaries and interpretations derived from them. They are the developer's work but adapt the source, so they cannot carry wider rights than the source terms give.
- The same boundary applies in the `changeling-crew` repository: its `examples/s5/run-*/pack.json` files quote IRS bulletin text, and its MIT license does not widen the IRS terms. Its `assets/icon.png` was not inspected, so its origin is unchecked.
- Snapshots keep the original language (Japanese for JP, English for US). English text elsewhere is a non-official explanation. Outputs of the apps are demonstration estimates, not legal or tax advice.

## 2. Snapshots
Hashes and URLs are in the root `README.md` and each `meta.json`. Retrieval times in `meta.json` are UTC (2026-11-23T23:37Z to 23:40Z, which is the morning of 2026-11-24 in Japan).

| Id | Publisher | What it is | Terms in force when published (as the agent read them) |
|---|---|---|---|
| `jp-cfa-annai-20231204` | CFA | Internet Archive copy of the 2023-12-04 page | Government Standard Terms of Use 2.0 |
| `jp-cfa-mottoouen-20240731` | CFA | Internet Archive copy of the 2024-07-31 page | Standard Terms 2.0 (nearest archived policy is 2024-07-15) |
| `jp-cfa-mottoouen` | CFA | Page as it stood at retrieval | Public Data License 1.0 (PDL 1.0), per the current policy |
| `us-irb-2024-45`, `us-irb-2025-45` | IRS | Internal Revenue Bulletins | IRS statement in section 4 |

## 3. Japan: Children and Families Agency (こども家庭庁)
Credit used on the site footers and in the README: "Source: Children and Families Agency (こども家庭庁), Government of Japan", the date saved, the copyright policy link, and a statement that this project edited and translated the content and that the English is non-official. Every quote on the site also shows its publisher and page URL. Policy: <https://www.cfa.go.jp/copyright-policy>.
- **Current policy (read 2026-12-04):** content is under PDL 1.0 unless a rights notice says otherwise; copyright belongs to the agency unless stated. PDL 1.0 (<https://www.digital.go.jp/resources/open_data/public_data_license_v1.0>) allows copying, translation and adaptation, including commercial use, and is stated to be compatible with CC BY 4.0.
- **Conditions that apply to this project:** credit the source; say when content was edited or processed and by whom, and do not present it as unprocessed government information; clear third-party rights yourself; logos, symbol marks and character designs are outside the terms; individual laws may restrict some content; no liability, and content may change without notice; Japanese law and the court at the publisher's location.
- **Earlier terms:** the archived policy pages nearest to the two archived snapshots show Standard Terms 2.0 (CC BY 4.0 compatible), which also asked for the date the content was referenced. The credit line therefore includes the date saved.
- **Not established:** which terms govern the two archived pages today; the Internet Archive's own terms; whether the agency's page contains third-party material it did not mark. The footer line "(c) Children and Families Agency, Government of Japan" is read as an ownership line, not a different license (unconfirmed).
- **Not used:** the agency's logo, page images or page layout. The saved HTML names them by URL only.

## 4. United States: Internal Revenue Service
Credit: "Source: Internal Revenue Service, Internal Revenue Bulletins 2024-45 and 2025-45", with URLs and the date saved. Statement read 2026-12-04: <https://www.irs.gov/about-irs/use-of-content-from-irsgov>.
- The IRS says content created or maintained by federal employees in the course of their duties is not subject to copyright and may be freely copied, and asks for credit. Copyrighted material on the site or behind a link needs the holder's permission.
- It forbids using Treasury or IRS symbols, emblems, seals or insignia where this could suggest approval, endorsement or sponsorship. This project uses none and is not approved, endorsed or sponsored by the IRS or the Department of the Treasury.
- This is a statement about copyright status, not a license. The statement does not name the bulletins; no bulletin item was checked individually.
- The saved HTML also contains Font Awesome Free icons (CC BY 4.0 per <https://fontawesome.com/license/free>, with attribution comments in the files, kept because the files are unmodified), and references to Google Tag Manager and AddToAny scripts. The scripts were never run by this project.

## 5. Open rights issues
Not resolved; none of these is marked verified.
1. The developer has not checked the CFA policy or PDL 1.0 against this use, so README and site do not name a license version (Requirement 9.2).
2. Governing terms of the two archived pages; Internet Archive terms.
3. Unmarked third-party material inside CFA pages; each IRS bulletin item.
4. Status of translations and quotations inside the MIT-licensed repositories (the MIT decision does not answer it).
5. Devpost rules on licensing and third-party content (never read; HTTP 403).
6. Origin of the Crew repository's `assets/icon.png`; the IRS text quoted in its example packs.

The site is public at <https://koheismh.github.io/kiroween-2026/> since 2026-12-04. Its footers carry the credits and the line that the developer's rights review is not finished; that line stays until the review is.
