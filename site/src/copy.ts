// Plain-English copy shared by the landing page, the impact page and both apps.
// Keep each statement traceable to the records (docs/decisions.md, evidence-text.json, impact-pairs.json).

/** What "approved" means anywhere it is shown. One sentence. */
export const APPROVAL_MEANING =
  "Approval is the project developer's digital signature over the rule pack, the gate report (results of the automatic checks) and the ground-truth lock (a fingerprint of the human-checked example answers); it is not legal certification and not an endorsement by any government agency, and because the developer can sign their own work, it only detects later modification.";

/** Extra line shown next to a development or unapproved build. */
export const NOT_APPROVED_NOTE = "This build is not approved, so the signature has not been checked.";

export const INTRO_SENTENCE =
  "A small toolkit that keeps calculators correct when government rules change, shown on two real 2024–2025 rule changes.";

export const WHY_LINES: readonly string[] = [
  "A calculator that follows a law keeps showing a confident number after the law changes, so nobody notices it is wrong.",
  "The kit saves the official source, compares versions, checks every rule edit with fixed code, and asks a human to sign before release.",
  "Below, the same household is calculated under the old rules and the new rules.",
];

export interface ReformCard {
  appId: string;
  heading: string;
  /** Each line is one statement about what changed. */
  changes: readonly string[];
  when: string;
  note: string;
}

/** Reform explanations, one per app. Statements follow evidence-text.json and the pack records. */
export const REFORM_CARDS: readonly ReformCard[] = [
  {
    appId: "jp-child-allowance",
    heading: "What changed in Japan: the October 2024 child allowance reform",
    changes: [
      "The income limit no longer applies (inferred from the official page, not stated in those words).",
      "Eligibility extends from junior high age to high school age (to the first March 31 after the 18th birthday).",
      "A higher amount for the third child onward: 30,000 yen a month.",
      "Payments move from three times a year to every two months (six times a year).",
    ],
    when: "From the payment for October 2024.",
    note: "Historical replay on a synthetic household, using saved official pages from the Children and Families Agency.",
  },
  {
    appId: "us-tax-estimator",
    heading: "What changed in the United States: the 2025 standard deduction",
    changes: [
      "The 2025 standard deduction for single filers rose from $15,000 to $15,750.",
      "The law signed on July 4, 2025 amended the amount that the IRS had published in 2024.",
    ],
    when: "Known from July 4, 2025, for tax year 2025.",
    note: "Historical replay on a synthetic household, using saved IRS bulletins.",
  },
];

export interface Gloss {
  term: string;
  meaning: string;
}

export const GLOSSARY: readonly Gloss[] = [
  { term: "Rule pack", meaning: "The file that holds a calculator's rules, each with the official quote it rests on." },
  { term: "Gates", meaning: "Automatic checks run by fixed code: the file is well formed, each quote exists in the saved source, and the rules reproduce the example answers." },
  { term: "Ground truth", meaning: "Example answers checked by a human against the official source. The lock is a fingerprint that shows if they change." },
  { term: "Historical replay", meaning: "Recalculating with only the rules that were publicly known on a past date. It is not live monitoring." },
  { term: "Kiro Crew", meaning: "An AI review assistant in a separate repository. Its reviews here are advice, not approval." },
  { term: "Jidō teate", meaning: "Japanese for child allowance: a government payment each month for each child." },
  { term: "Synthetic household", meaning: "An invented household used for examples. No real person's data is used." },
];

/** Landing link to an app with a replay preset selected. Only the two known names are produced. */
export function presetHref(appId: string, preset: "before" | "after"): string {
  return `./${appId}/?preset=${preset}`;
}
