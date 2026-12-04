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
  "The kit keeps a copy of each official source, checks every rule edit with fixed code, and lets a release ship only after a human signs the rules.",
  "Below, the same household is calculated under the old rules and the new rules.",
];

/** Short, visible version of APPROVAL_MEANING. The full sentence stays one click away. */
export const APPROVAL_SHORT =
  "Approved means the developer digitally signed the rules, the results of the automatic checks and the human-checked example answers. This site checked the signature when it was built. It is not legal certification.";

/** Plain-English summary of the workflow for first-time visitors. The detailed seven steps follow it. */
export const HOW_IT_WORKS: readonly { title: string; text: string; tone?: "human" | "advice" }[] = [
  { title: "Save the official source", text: "Each version of the official page is kept in its original language with a fingerprint, so old and new text can be compared." },
  { title: "Draft the rule change", text: "An AI agent (or a person) proposes the edit to the calculator's rules and quotes the official text behind it." },
  { title: "Check it with fixed code", text: "Every quote must appear in the saved source, and the rules must reproduce example answers checked by a human. No AI takes part in these checks." },
  { title: "A human signs", text: "The developer signs the rules and the check results. A release build refuses rules without a valid signature.", tone: "human" },
  { title: "Show the impact", text: "Example households are calculated under the old and the new rules, side by side, each in its own currency." },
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

/** How to replay in each app. The two apps change for different reasons, so the instructions differ. */
export const REPLAY_HOW = {
  "jp-child-allowance":
    "Japan: the payment month decides which rules apply. Change the payment month between 2024-09 (old rules) and 2024-10 (new rules). The \"as known on\" date only decides whether the saved official page was already available: with payment month 2024-10, a date before 2024-07-31 shows no number.",
  "us-tax-estimator":
    "United States: the tax year stays 2025. Change the \"as known on\" date between 2025-03-01 (before the July 4, 2025 law, $15,000 deduction) and 2025-12-31 (after, $15,750).",
} as const;

/** Honest account of the one full workflow run (S5). Shown on the landing page outside any fold. */
export const S5_STORY = {
  heading: "The one full run, including the failure",
  steps: [
    "An AI agent drafted a rule change for the 2025 US standard deduction from a text diff of two IRS bulletins. The unedited proposal failed the citations gate: four quotes were damaged by a text-encoding error, so they were not found in the saved source.",
    "A human directed the repair of those four quotes. A script restored them from the baseline pack. The agent did not fix itself.",
    "The corrected candidate then passed all three automatic checks.",
    "A reviewer agent gave advice on each stage (below). Advice is not approval, and the reviewer cannot authenticate gate reports.",
  ],
  note: "This was a historical experiment, not production. The production US pack was written earlier and keeps the July 4, 2025 date. The diff step exists only as a throwaway script (spikes/s5/diff.ts), checked on those two bulletins; it is not part of the reusable kit. The Japan pack never went through this workflow.",
} as const;

/** Landing link to an app with a replay preset selected. Only the two known names are produced. */
export function presetHref(appId: string, preset: "before" | "after"): string {
  return `./${appId}/?preset=${preset}`;
}
