// Landing page. Reads the generated site index; shows placeholders when data is empty.
import { render } from "preact";
import siteIndex from "virtual:site-index";
import "@shared/base.css";
import "./landing.css";
import { ApprovalBadge, BuildBanner, Disclaimer, SiteHeader } from "@shared/components.tsx";
import { appTitle, CFA_COPYRIGHT_URL, CREW_REVIEWS, leadFigures, REPO_URL, type Figure } from "./view.ts";
import { pairTitle } from "./pairs.ts";

const apps = siteIndex.apps;
const figures = leadFigures(apps);
const figureFor = (appId: string): Figure | undefined => figures.find((f) => f.appId === appId);

function FigureCard({ appId }: { appId: string }) {
  const fig = figureFor(appId);
  const t = appTitle(appId);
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
      <p class="small muted">{pairTitle(fig.row.pairId)}</p>
      <div class="figure" aria-label={`${fig.meta.label} before and after`}>
        <span class="value old">{fig.before}</span>
        <span class="arrow" aria-hidden="true">→</span>
        <span class="value">{fig.after}</span>
      </div>
      <div class="unit">
        {fig.meta.label}, {fig.meta.per}. <span class="delta">{fig.delta}</span>
      </div>
      <p class="small muted">Synthetic case, historical replay.</p>
    </div>
  );
}

function Hero() {
  return (
    <section class="hero">
      <div class="container">
        <div class="eyebrow">Changeling Kit</div>
        <h1>When official rules change, rule-based apps quietly become wrong.</h1>
        <p class="lead">
          Same household, same facts, different answer after the rules changed. Two apps built on one small change-control kit show
          what moved and why.
        </p>
        <div class="grid">
          {["jp-child-allowance", "us-tax-estimator"].map((id) => (
            <FigureCard appId={id} key={id} />
          ))}
        </div>
        <div class="cta-row">
          {["jp-child-allowance", "us-tax-estimator"].map((id) => (
            <a class="btn" href={`./${id}/`} key={id}>
              Open: {appTitle(id).name}
            </a>
          ))}
          <a class="btn secondary" href="./impact.html">Impact report</a>
          <a class="btn secondary" href={REPO_URL}>Repository</a>
        </div>
      </div>
    </section>
  );
}

function Workflow() {
  return (
    <section class="stack">
      <h2>The change workflow</h2>
      <p class="section-lead">
        Every rule change goes through the same reviewable path. Agents draft; deterministic code checks; a human decides.
      </p>
      <ol class="steps">
        <li>
          <strong>Source snapshot.</strong> The official document is saved in its original language with a SHA-256 hash.
        </li>
        <li>
          <strong>Diff.</strong> A new snapshot is compared with the old one to find what changed.
        </li>
        <li>
          <strong>Agent-drafted proposal.</strong> An agent proposes a rule-pack change with quotes from the source.
        </li>
        <li>
          <strong>Deterministic gates.</strong> Schema, citation (quote exists in snapshot) and ground-truth checks. No model is involved.
        </li>
        <li class="advice">
          <strong>Crew review (advice, not approval).</strong> A reviewer agent reads the proposal and the gate report. It cannot
          authenticate gate reports. This step is a <em>historical experiment, not production</em>.
          <div class="stack small" style="margin-top: 0.5rem">
            {CREW_REVIEWS.map((r) => (
              <div class="card" key={r.run}>
                <div>
                  <strong>Run {r.run}:</strong> <code>{r.recommendation}</code>
                </div>
                <div class="muted">{r.summary}</div>
                <div class="muted">
                  {r.provenance} <a href={r.url}>review.md at commit f52cf21</a>
                </div>
              </div>
            ))}
          </div>
        </li>
        <li class="human">
          <strong>Human approval.</strong> The developer signs the pack, the gate report and the ground-truth lock. Release builds
          refuse packs without a valid signature.
        </li>
        <li>
          <strong>Impact report.</strong> Attested before/after households show what the change did, per output and in its own unit.
        </li>
      </ol>
    </section>
  );
}

function Approval() {
  return (
    <section class="stack">
      <h2>Approval status</h2>
      <p class="section-lead">Checked when the site was built. The browser does not re-verify signatures.</p>
      <div class="grid">
        {apps.length === 0 && <p class="muted">No app data in this build.</p>}
        {apps.map((app) => (
          <div class="card" key={app.appId}>
            <h3>{appTitle(app.appId).name}</h3>
            <p>
              <ApprovalBadge approval={app.approval} />
            </p>
            <p class="small muted">Pack digest: {app.packDigest ? <code>{app.packDigest.slice(0, 16)}…</code> : "n/a"}</p>
          </div>
        ))}
      </div>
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

function Honesty() {
  return (
    <section class="stack">
      <h2>What this is, and is not</h2>
      <ul>
        <li>Replays use real historical snapshots. They are not live detection; there is no live monitoring.</li>
        <li>Impact numbers come from synthetic households (invented), with results checked against official sources.</li>
        <li>Outputs are demonstration estimates, not legal or tax advice.</li>
        <li>
          Rule engines and AI-assisted rule maintenance are not new. <a href="https://openfisca.org">OpenFisca</a> and LexImpact
          already exist. This is a small reusable change-control skeleton with machine-checked quotes, approval verified at build
          time, and proof of reuse in two apps.
        </li>
        <li>
          A quote check verifies that a quote exists in a snapshot. It does not verify legal interpretation. English translations are
          labeled non-official.
        </li>
        <li>
          Kiro use: an agent drafted the first US proposal and it failed the citation gate; the developer edited four quotes by hand.
          Ground-truth examples were derived with ChatGPT from official snapshots, then attested by the developer after targeted
          checks. They were not blind.
        </li>
      </ul>
    </section>
  );
}

function App() {
  return (
    <>
      <BuildBanner mode={siteIndex.buildMode} />
      <SiteHeader title="Rule-change control skeleton" home="./">
        <nav>
          <a href="./jp-child-allowance/">Japan app</a>
          <a href="./us-tax-estimator/">US app</a>
          <a href="./impact.html">Impact report</a>
        </nav>
      </SiteHeader>
      <Hero />
      <main class="container stack">
        <Workflow />
        <Approval />
        <Reuse />
        <Honesty />
      </main>
      <footer class="site-footer">
        <div class="container">
          <Disclaimer />
          <p class="small">
            Source: Children and Families Agency (Japan), used under the <a href={CFA_COPYRIGHT_URL}>CFA copyright policy</a>. US
            figures come from IRS Internal Revenue Bulletins; the IRS licence statement has not been verified.
          </p>
        </div>
      </footer>
    </>
  );
}

render(<App />, document.getElementById("app")!);
