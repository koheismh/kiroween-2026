---
inclusion: always
---

# Product: Changeling Kit (working name)

## Purpose
A lean TypeScript skeleton that keeps rule-based applications accurate when official rules change. Its core is a reviewable change workflow:

source snapshot -> diff -> agent-drafted proposal -> deterministic gates -> human approval -> impact report

## Context
- Kiroween 2026, Skeleton Crew category: a lean template plus two distinct applications built from it. Secondary target: the Best Kiro Crew App bonus prize.
- Submission deadline: Dec 5, 07:00 JST. Internal deadline: Dec 4, evening JST.
- Judges are international. The value must be clear without knowledge of Japanese law.
- The rules page could not be fetched by the agent (HTTP 403). The developer must verify all Devpost compliance items against the official rules (deadline, fields, repository and `.kiro` requirements, license, video). Agents never mark them verified.

## Delivery priorities (Checkpoint 2: GO-WITH-CONDITIONS, 2026-12-02)
In order: (1) two distinct usable apps, JP household/children editor and US wage form, each with result, trace, citations, unsupported reasons and an "as known on" control labeled historical replay; every scope fact is a visible input, and known unverified cases show no number; (2) build-time approval verification: a release build requires a verified approval for both apps, and only development builds may run unapproved packs (marked "Not approved by the developer"); browser re-verification is deferred; (3) impact reporting over attested before/after pairs (synthetic households with source-checked results), never combining different outputs or currencies; (4) English landing page that leads with concrete before/after figures and links to both apps, and shows the existing S5 Crew reviews as advice; (5) public static deployment by the developer. Also: evidence review for humans (original quote plus labeled non-official English), source attribution and licensing, and Devpost compliance checked by the developer.
- Dates (JST): local completion Dec 3 23:00, public release Dec 4, internal deadline Dec 4 evening, submission Dec 5 07:00.
- Fallback: if both apps are not running on approved packs by Dec 3 23:00, ship build-time verification only and a generated static impact page, and say so in the README.
- Developer-only: `approve` (after the last pack edit), `attest`, `keygen`, deploy, video, rules review.
- The production US pack keeps the 2025-07-04 enactment date. S5 proposals are historical experimental evidence.
- Detail: `.kiro/specs/checkpoint-2-delivery/`.

## Applications
1. `jp-child-allowance`: Japan's October 2024 child allowance reform. Eligibility, amounts, and payment schedule changed.
2. `us-tax-estimator`: narrowly scoped federal estimator for a single wage earner. Standard deduction and progressive brackets only. Tax year 2025 rules changed after publication (standard deduction for single filers: $15,000 to $15,750).

The apps are distinct (different country, domain, and calculation shape). They are not configuration-only variants. Each owns its facts schema, rule pack, sources, and UI. The skeleton owns everything domain-neutral.

## Honesty rules
- Every replay uses real historical snapshots and is labeled "historical replay". Never present it as live detection.
- Do not claim novelty for rule engines or AI-assisted rule maintenance. OpenFisca and LexImpact exist. The claim is a small reusable change-control skeleton with machine-checked citations, approval verified at build time (release builds refuse unapproved packs), and proof of reuse in two apps.
- Impact numbers come from synthetic cases and are labeled so.
- Disclose how Kiro was actually used, including human edits and failed attempts.
- Outputs are demonstration estimates, not legal or tax advice.

## Out of scope
Live crawling or monitoring, runtime LLM calls, accounts or databases, real user data, a general rule DSL or authoring UI, auto-merge or auto-deploy, translation pipelines, and full coverage of either domain.
