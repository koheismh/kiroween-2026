// Landing page. Reads the generated site index; shows placeholders when data is empty.
import { render } from "preact";
import siteIndex from "virtual:site-index";
import "@shared/base.css";
import "./landing.css";
import { ApprovalBadge, BuildBanner, SiteFooter, SiteHeader } from "@shared/components.tsx";
import {
  appTitle,
  CFA_COPYRIGHT_URL,
  CREW_REVIEWS,
  leadFigures,
  REPO_URL,
  workedExample,
  type Figure,
  type WorkedExample,
} from "./view.ts";
import { pairTitle } from "./pairs.ts";
import {
  APPROVAL_MEANING,
  APPROVAL_SHORT,
  GLOSSARY,
  HOW_IT_WORKS,
  INTRO_SENTENCE,
  NOT_APPROVED_NOTE,
  presetHref,
  REFORM_CARDS,
  REPLAY_HOW,
  S5_STORY,
  WHY_LINES,
} from "./copy.ts";

const apps = siteIndex.apps;
const figures = leadFigures(apps);
const figureFor = (appId: string): Figure | undefined => figures.find((f) => f.appId === appId);

/** The three destinations a first-time visitor needs, with the same names as the header navigation. */
const DESTINATIONS = [
  { href: "./jp-child-allowance/", title: "Japan Child Allowance", sub: "Household calculator, October 2024 reform" },
  { href: "./us-tax-estimator/", title: "US Income Tax", sub: "Wage tax estimate, 2025 deduction change" },
  { href: "./impact.html", title: "Impact Report", sub: "Every before/after example household" },
];

function FigureCard({ appId }: { appId: string }) {
  const fig = figureFor(appId);
  const t = appTitle(appId);
  const reform = REFORM_CARDS.find((c) => c.appId === appId);
  if (!fig) {
    return (
      <div class="card figure-card empty">
        <div class="app-name">{t.name}</div>
        <p class="muted small">Before/after figure not available in this build.</p>
      </div>
    );
  }
  return (
    <div class="card figure-card">
      <div class="app-name">{t.name}</div>
      <p class="household">Household: {pairTitle(fig.row.pairId)}</p>
      <div class="figure" aria-label={`${fig.meta.label} before and after`}>
        <div class="fig-side">
          <span class="tag">Old rules</span>
          <span class="value old">{fig.before}</span>
        </div>
        <span class="arrow" aria-hidden="true">→</span>
        <div class="fig-side">
          <span class="tag">New rules</span>
          <span class="value">{fig.after}</span>
        </div>
      </div>
      <div class="unit">
        {fig.meta.label}, {fig.meta.per}. <span class="delta">Change: {fig.delta}</span>
      </div>
      <div class="row figure-actions">
        <a class="btn" href={presetHref(appId, "before")}>
          Open with the old rules
        </a>
        <a class="btn secondary-on-card" href={presetHref(appId, "after")}>
          Open with the new rules
        </a>
      </div>
      <p class="reform-note">{reform ? reform.note : "Synthetic case, historical replay."}</p>
      {reform && (
        <div class="reform">
          <h2 class="reform-h">{reform.heading}</h2>
          <ul class="reform-list">
            {reform.changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p class="reform-when">{reform.when}</p>
        </div>
      )}
    </div>
  );
}

function Hero() {
  return (
    <section class="hero">
      <div class="container">
        <div class="eyebrow">Changeling Kit · Kiroween 2026 · Skeleton Crew</div>
        <h1>When official rules change, rule-based apps quietly become wrong.</h1>
        <p class="lead intro">{INTRO_SENTENCE}</p>
        <ul class="why">
          {WHY_LINES.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <nav class="cta-row" aria-label="Open the demos">
          {DESTINATIONS.map((d) => (
            <a class="cta" href={d.href} key={d.href}>
              <span class="cta-title">{d.title}</span>
              <span class="cta-sub">{d.sub}</span>
            </a>
          ))}
        </nav>
        <p class="repo-link">
          <a href={REPO_URL}>Source code on GitHub</a>
        </p>
        <div class="grid figures">
          {["jp-child-allowance", "us-tax-estimator"].map((id) => (
            <FigureCard appId={id} key={id} />
          ))}
        </div>
        <details class="hero-fold">
          <summary>How to replay each change yourself</summary>
          <ul>
            <li>{REPLAY_HOW["jp-child-allowance"]}</li>
            <li>{REPLAY_HOW["us-tax-estimator"]}</li>
          </ul>
        </details>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section class="stack" id="how-it-works">
      <h2>How it works</h2>
      <p class="section-lead">Agents draft, fixed code checks, a human decides.</p>
      <ol class="steps how">
        {HOW_IT_WORKS.map((s) => (
          <li key={s.title} class={s.tone ?? ""}>
            <strong>{s.title}.</strong> {s.text}
          </li>
        ))}
      </ol>
      <p class="small muted">
        The full seven-step workflow, including what is and is not reusable, is <a href="#workflow">further down this page</a>.
      </p>
    </section>
  );
}

function Experiment() {
  return (
    <section class="stack s5">
      <h2>{S5_STORY.heading}</h2>
      <div class="notice warn">
        <ol class="steps-plain">
          {S5_STORY.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p class="small">{S5_STORY.note}</p>
      </div>
      <div class="stack small">
        {CREW_REVIEWS.map((r) => (
          <div class="card" key={r.run}>
            <div>
              <strong>Reviewer run {r.run} (advice, not approval):</strong> <code>{r.recommendation}</code>
            </div>
            <div class="muted">{r.summary}</div>
            <div class="muted">
              {r.provenance} <a href={r.url}>review.md at commit f52cf21</a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Workflow() {
  return (
    <section class="stack" id="workflow">
      <h2>The change workflow in detail</h2>
      <p class="section-lead">
        This is the reviewable path the kit is built around: agents draft, fixed code checks, a human decides. The reusable parts are the gates, the approval check and the impact report formats. Snapshot comparison and drafting were not built as reusable tools. The production packs were
        built in spike S1. Only the US 2025 standard deduction change ran through the full workflow, as a historical experiment (S5,
        result: partial).
      </p>
      <details class="fold">
      <summary>Show the seven steps</summary>
      <ol class="steps">
        <li>
          <strong>Source snapshot.</strong> The official document is saved in its original language with a fingerprint (SHA-256 hash).
        </li>
        <li>
          <strong>Diff.</strong> A new snapshot is compared with the old one. Here this was a throwaway spike script (not part of the kit and not reusable automation), checked on two IRS bulletins only.
        </li>
        <li>
          <strong>Agent-drafted proposal.</strong> An agent proposes a rule-pack change with quotes from the source.
        </li>
        <li>
          <strong>Automatic checks (gates).</strong> Schema, citation (quote exists in snapshot) and ground-truth checks (the rules
          reproduce human-checked example answers). No model is involved.
        </li>
        <li class="advice">
          <strong>Crew review (advice, not approval).</strong> Kiro Crew, an AI review assistant in a separate repository, reads the
          proposal and the gate report. It cannot authenticate gate reports. Only one reviewer run went through the installed Crew app (see above). This step is a <em>historical experiment, not production</em>.
        </li>
        <li class="human">
          <strong>Human approval.</strong> {APPROVAL_MEANING} Release builds refuse packs without a valid signature.
        </li>
        <li>
          <strong>Impact report.</strong> Attested before/after households show what the change did, per output and in its own unit.
        </li>
      </ol>
      </details>
    </section>
  );
}

function Worked() {
  const examples = apps.map((a) => workedExample(a, figureFor(a.appId))).filter((x): x is WorkedExample => x !== undefined);
  if (examples.length === 0) return null;
  return (
    <section class="stack">
      <h2>Worked examples: the official text behind each number</h2>
      <p class="section-lead">
        One attested before/after pair per app, with a passage from the official snapshot behind the new rule. The quote is in the
        original language. The English text is a non-official translation.
      </p>
      <div class="two-col">
        {examples.map((ex) => (
          <div class="card" key={ex.figure.appId}>
            <h3>{appTitle(ex.figure.appId).name}</h3>
            <p class="small muted">{pairTitle(ex.figure.row.pairId)}</p>
            <p>
              Old result: <strong>{ex.figure.before}</strong>. New result: <strong>{ex.figure.after}</strong> ({ex.figure.meta.label},{" "}
              {ex.figure.meta.per}). Synthetic case.
            </p>
            <p class="small muted">Official source passage ({ex.publisher}):</p>
            <blockquote class="quote">{ex.quote}</blockquote>
            {ex.translation ? (
              <>
                <p class="small muted">Non-official English translation:</p>
                <blockquote class="quote">{ex.translation}</blockquote>
              </>
            ) : (
              <p class="small muted">The source is in English; no translation is needed.</p>
            )}
            {ex.interpretation && (
              <p class="small">
                <strong>Project interpretation (non-official):</strong> {ex.interpretation}
              </p>
            )}
            <p class="small muted">
              The check confirms the quote exists in the snapshot. It does not verify legal interpretation.{" "}
              <a href={ex.url}>Source page</a>
            </p>
            <details class="small">
              <summary>Technical references</summary>
              <p class="muted">
                Snapshot <code>{ex.snapshotId}</code>, rule citation <code>{ex.citationId}</code>.
              </p>
            </details>
          </div>
        ))}
      </div>
    </section>
  );
}

function Approval() {
  return (
    <section class="stack">
      <h2>Approval status</h2>
      <p class="section-lead">
        {APPROVAL_SHORT} Your browser does not re-check it.
        {apps.some((a) => a.approval.status !== "verified") ? ` ${NOT_APPROVED_NOTE}` : ""}
      </p>
      <div class="grid">
        {apps.length === 0 && <p class="muted">No app data in this build.</p>}
        {apps.map((app) => (
          <div class="card" key={app.appId}>
            <h3>{appTitle(app.appId).name}</h3>
            <ApprovalBadge approval={app.approval} packDigest={app.packDigest} />
          </div>
        ))}
      </div>
      <details class="fold">
        <summary>What approval means, and what it does not</summary>
        <p class="notice">{APPROVAL_MEANING}</p>
      </details>
    </section>
  );
}

function Reuse() {
  return (
    <section class="stack">
      <h2>One kit, two different apps</h2>
      <div class="two-col">
        {["jp-child-allowance", "us-tax-estimator"].map((id) => (
          <div class="card" key={id}>
            <h3>{appTitle(id).name}</h3>
            <p>{appTitle(id).blurb}</p>
            <a href={`./${id}/`}>Open the app</a>
          </div>
        ))}
      </div>
      <p>
        The two apps differ in country, domain and calculation shape. The kit owns the domain-neutral parts: rule model, temporal
        evaluation, source snapshots, gates, and approval.
      </p>
    </section>
  );
}

function Glossary() {
  return (
    <section class="stack">
      <details class="fold">
        <summary>Plain-English glossary</summary>
        <dl class="glossary">
          {GLOSSARY.map((g) => (
            <div key={g.term}>
              <dt>{g.term}</dt>
              <dd>{g.meaning}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}

function Honesty() {
  return (
    <section class="stack">
      <h2>What this is, and is not</h2>
      <ul>
        <li>Replays use real historical snapshots. They are not live detection; there is no live monitoring.</li>
        <li>
          Impact numbers come from synthetic households (invented). Expected values were derived with ChatGPT's help, then attested
          by the developer against official sources (spot-checked, not blind).
        </li>
        <li>Outputs are demonstration estimates, not legal or tax advice.</li>
        <li>
          Rule engines and AI-assisted rule maintenance are not new. <a href="https://openfisca.org">OpenFisca</a> and LexImpact
          already exist. This is a small reusable change-control skeleton with machine-checked quotes, approval verified at build
          time, and evidence of reuse in two apps.
        </li>
        <li>
          A quote check verifies that a quote exists in a snapshot. It does not verify legal interpretation. English translations are
          labeled non-official.
        </li>
        <li>
          Kiro use: a Kiro agent drafted the first US proposal (an experiment, not the production pack). The unedited proposal failed
          the citations gate: four copied quotes were corrupted (text-encoding damage). After that, the developer directed an edit
          of those four quotes, which an agent script carried out by restoring them from the baseline pack. The corrected candidate
          then passed all three gates. It was not an agent self-correction, so the experiment counts as partial.
        </li>
        <li>
          Ground-truth examples were derived with ChatGPT's help from official snapshots, then attested by the developer after
          spot checks. The process was not blind.
        </li>
      </ul>
    </section>
  );
}

function App() {
  return (
    <>
      <BuildBanner mode={siteIndex.buildMode} />
      <SiteHeader title="Rule-change control skeleton" home="./" current="home" />
      <Hero />
      <main class="container stack">
        <HowItWorks />
        <Reuse />
        <Worked />
        <Approval />
        <Experiment />
        <Workflow />
        <Honesty />
        <Glossary />
      </main>
      <SiteFooter mode={siteIndex.buildMode}>
        <p class="small">
          Source: Children and Families Agency (Japan); see its <a href={CFA_COPYRIGHT_URL}>copyright policy</a>. The developer has
          not yet confirmed that the CFA terms cover this use. US figures come from IRS Internal Revenue Bulletins; the IRS
          licence statement has not been verified.
        </p>
      </SiteFooter>
    </>
  );
}

render(<App />, document.getElementById("app")!);
