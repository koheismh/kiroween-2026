// US federal tax estimator: wage form, "as known on" replay control, result, trace.
// Loads only the production pack embedded in site data. Evaluation runs in the browser.
import { render } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import siteData from "virtual:site-data";
import "@shared/base.css";
import "./styles.css";
import { ApprovalBadge, BuildBanner, Disclaimer, revealIfHidden, SiteFooter, SiteHeader, SourceAttribution } from "@shared/components.tsx";
import { buildBreakdown, type BreakdownView } from "./breakdown.ts";
import { LABEL_OFFICIAL, selectEvidence, type EvidenceItem } from "./evidence-view.ts";
import { APPROVAL_MEANING, NOT_APPROVED_NOTE } from "../../../../site/src/copy.ts";
import { parsePreset, initialForm, presetForm, type PresetName } from "./presets.ts";
import { DEFAULT_FORM, buildView, type FormState, type View } from "./view-model.ts";

const TAX_YEARS = ["2025", "2024", "2026"];
const FILING_STATUSES: [string, string][] = [
  ["single", "Single"],
  ["marriedFilingJointly", "Married filing jointly (not covered)"],
  ["headOfHousehold", "Head of household (not covered)"],
];

function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div class="check">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)} />
      <label for={id}>{label}</label>
    </div>
  );
}

function Form({ form, set }: { form: FormState; set: (p: Partial<FormState>) => void }) {
  return (
    <form class="card" onSubmit={(e) => e.preventDefault()} aria-label="Wage form">
      <h2 style="margin-top:0">Your wages</h2>
      <div class="field">
        <label for="wages">Wages for the year (whole US dollars)</label>
        <div class="dollar-field">
          <span class="prefix" aria-hidden="true">$</span>
          <input
            id="wages"
            inputMode="numeric"
            autocomplete="off"
            value={form.wagesDollars}
            onInput={(e) => set({ wagesDollars: (e.currentTarget as HTMLInputElement).value })}
          />
        </div>
        <div class="hint">Whole dollars only, for example 50,000. Converted to cents exactly before evaluation.</div>
      </div>
      <div class="field">
        <label for="filing">Filing status</label>
        <select id="filing" value={form.filingStatus} onChange={(e) => set({ filingStatus: (e.currentTarget as HTMLSelectElement).value })}>
          {FILING_STATUSES.map(([v, l]) => (
            <option value={v} key={v}>{l}</option>
          ))}
        </select>
        <div class="hint">Only a single filer is in scope. Other choices show why no number is given.</div>
      </div>
      <fieldset>
        <legend>Also tell us</legend>
        <Check id="age65" label="Age 65 or older" checked={form.age65OrOlder} onChange={(v) => set({ age65OrOlder: v })} />
        <Check id="blind" label="Blind" checked={form.blind} onChange={(v) => set({ blind: v })} />
        <Check id="dependent" label="Can be claimed as a dependent" checked={form.claimedAsDependent} onChange={(v) => set({ claimedAsDependent: v })} />
        <div class="hint">Estimates are given only when all three are unchecked.</div>
      </fieldset>
      <div class="field">
        <label for="year">Tax year</label>
        <select id="year" value={form.taxYear} onChange={(e) => set({ taxYear: (e.currentTarget as HTMLSelectElement).value })}>
          {TAX_YEARS.map((y) => (
            <option value={y} key={y}>{y === "2025" ? "2025" : `${y} (not covered)`}</option>
          ))}
        </select>
      </div>
      <fieldset class="replay">
        <legend>Historical replay</legend>
        <div class="field" style="margin-bottom:0">
          <label for="known">As known on</label>
          <input id="known" type="date" value={form.knowledgeDate} onInput={(e) => set({ knowledgeDate: (e.currentTarget as HTMLInputElement).value })} />
          <div class="hint">
            Uses only rule versions publicly known on this date. Try 2025-03-01 (before the July 4, 2025 law) and 2025-12-31.
          </div>
        </div>
      </fieldset>
    </form>
  );
}

function Result({ view }: { view: View }) {
  return (
    <section class="card us-result" id="result" aria-live="polite" aria-label="Result">
      <div class="row result-head">
        <h2 style="margin:0">Estimate</h2>
        <ApprovalBadge approval={siteData.approval} packDigest={siteData.packDigest}>
          <p>{APPROVAL_MEANING}</p>
        </ApprovalBadge>
      </div>
      {siteData.approval.status === "verified" ? null : <p class="small muted">{NOT_APPROVED_NOTE}</p>}
      <p class="result-meta small muted" style="margin-top:var(--space-2)">
        <span>Tax year {view.taxYear} (period {view.period})</span>
        <span>As known on {view.knowledgeDate || "no date"}</span>
      </p>
      <p><span class="badge info">{view.replayLabel}</span></p>

      {view.kind === "ok" ? (
        <>
          <div class="table-wrap">
            <table class="ledger">
              <thead>
                <tr><th>Item</th><th class="num">Amount (US dollars)</th></tr>
              </thead>
              <tbody>
                {view.rows.map((r, i) => (
                  <tr key={r.key} class={i === view.rows.length - 1 ? "total" : ""}>
                    <td>{r.label}<div class="small muted">{r.per}</div></td>
                    <td class="num amount" data-output={r.key}>{r.display}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {view.supersededNote && <p class="notice warn" style="margin-top:var(--space-3)">{view.supersededNote}</p>}
          <h3 style="margin-top:var(--space-4)">Trace: rule versions used</h3>
          <div class="table-wrap">
            <table class="trace stacked">
              <thead>
                <tr><th>Rule</th><th>Version</th><th>Known from</th><th class="num">Citations</th></tr>
              </thead>
              <tbody>
                {view.trace.map((t) => (
                  <tr key={`${t.ruleId}@${t.versionId}`}>
                    <td class="mono" data-label="Rule">{t.ruleId}</td>
                    <td class="mono" data-label="Version">{t.versionId}</td>
                    <td data-label="Known from">{t.knownFrom} <span class="muted small">({t.basis})</span></td>
                    <td class="num" data-label="Citations">{t.citations}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div class="notice danger" role="alert">
          <p class="none-shown">No estimate shown</p>
          <ul class="unsupported-list">
            {view.reasons.map((r, i) => (
              <li key={`${r.code}-${r.path ?? i}`}>
                {r.explanation} <span class="mono muted small">[{r.code}{r.path ? `: ${r.path}` : ""}]</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div style="margin-top:var(--space-4)"><Disclaimer /></div>
    </section>
  );
}

function Breakdown({ b }: { b: BreakdownView }) {
  if (b.kind !== "ok") return null;
  return (
    <section class="card breakdown" aria-label="Bracket breakdown">
      <h2 style="margin-top:0">Bracket breakdown</h2>
      <p class="small muted">
        Taxable income is ${b.taxableIncome} (wages minus the standard deduction). The split below comes from the rule pack's bracket table.
        Tax is the sum of each part times its rate, rounded once to the cent (half up), so per-bracket tax is not shown.
      </p>
      <ol class="bands">
        {b.bands.map((x) => (
          <li key={x.range} class={x.active ? "band active" : "band"}>
            <div class="band-head">
              <span class="band-rate">{x.rate}</span>
              <span class="band-range">{x.range}</span>
              <span class="band-amount">${x.inBand}</span>
            </div>
            <div class="band-bar" role="img" aria-label={`${x.rate} bracket holds ${x.permille / 10} percent of taxable income`}>
              <div class="band-fill" style={`width:${x.permille / 10}%`} />
            </div>
          </li>
        ))}
      </ol>
      <p class="band-total">
        <span>Total tax</span>
        <strong data-breakdown-total={b.totalCents}>USD {b.total}</strong>
      </p>
      <div class="notice warn">
        <strong>Rate schedule vs Tax Table.</strong> This estimator applies the Rev. Proc. rate schedule. Form 1040 requires the Tax Table
        below $100,000 of taxable income, so a filed return can differ by a few dollars. From the independent review, not verified
        against a snapshot.
      </div>
    </section>
  );
}

function EvidenceView({ items }: { items: EvidenceItem[] }) {
  return (
    <section class="card" aria-label="Evidence">
      <h2 style="margin-top:0">Evidence for this result</h2>
      <p class="small muted">One entry per citation of each rule version used above. The sources are in English, so no translation is needed.</p>
      {items.map((e) => (
        <details key={e.citationId} class="evidence">
          <summary>
            <span class="mono">{e.ruleVersion}</span> <span class="muted small">citation {e.citationId.split("#")[1]}</span>
          </summary>
          <dl>
            <dt>Source</dt>
            <dd>
              <a href={e.url} rel="noopener">{e.publisher}</a>
              <div class="small muted mono">snapshot {e.snapshotId}, SHA-256 {e.sha256}</div>
            </dd>
            <dt>{LABEL_OFFICIAL}</dt>
            <dd><blockquote>{e.quote}</blockquote><span class="badge ok">{e.checkLabel}</span></dd>
            <dt>{e.translationLabel}</dt>
            <dd>{e.translation}</dd>
            <dt>{e.interpretationLabel}</dt>
            <dd>{e.interpretation}</dd>
            <dt>Unresolved questions</dt>
            <dd>
              {e.unresolved.length === 0 ? "none recorded" : (
                <ul>{e.unresolved.map((u) => <li key={u}>{u}</li>)}</ul>
              )}
            </dd>
          </dl>
        </details>
      ))}
      <p class="small muted">The quote check shows that the text exists in the saved snapshot. It does not verify legal interpretation.</p>
    </section>
  );
}

function ExperimentNote() {
  return (
    <section class="card" aria-label="Historical experiment">
      <h2 style="margin-top:0">Historical experiment, not production</h2>
      <p>
        During development an AI agent drafted a change proposal for the 2025 standard deduction. The unedited proposal failed the
        project's citations gate and was corrected by a human. That proposal and its corrected candidate are kept in the repository as
        evidence of the workflow. They are not loaded by this page: the estimator above uses only the production pack embedded in this build (the badge states its approval status), and no
        date from the experiment is used as a production value.
      </p>
    </section>
  );
}

function App() {
  const [form, setForm] = useState<FormState>(() => initialForm(window.location.search, DEFAULT_FORM));
  const view = useMemo(() => buildView(siteData.pack, siteData.outputs, form), [form]);
  const breakdown = useMemo<BreakdownView>(() => (view.kind === "ok" ? buildBreakdown(siteData.pack, form) : { kind: "none" }), [view, form]);
  const evidence = useMemo(() => (view.kind === "ok" ? selectEvidence(siteData.evidence, view.trace) : []), [view]);
  const set = (p: Partial<FormState>) => setForm((f) => ({ ...f, ...p }));
  const applyPreset = (name: PresetName) => {
    const next = presetForm(name);
    if (next) {
      setForm(next);
      requestAnimationFrame(() => revealIfHidden("result"));
    }
  };
  // A landing-page link with ?preset= should show the changed number, not only the form.
  useEffect(() => {
    if (parsePreset(window.location.search)) requestAnimationFrame(() => revealIfHidden("result"));
  }, []);
  return (
    <>
      <BuildBanner mode={siteData.buildMode} />
      <SiteHeader title="US tax estimator" current="us" />
      <div class="us-hero">
        <div class="container">
          <h1>US federal tax estimator</h1>
          <p>Single wage earner, standard deduction and progressive brackets, tax year 2025. Move the "as known on" date to replay what the rules said before and after the July 4, 2025 law.</p>
        </div>
      </div>
      <main class="container stack">
        <section class="card try-it" aria-label="Try the 2025 change">
          <h2 style="margin-top:0">Try the 2025 standard deduction change</h2>
          <p>
            The standard deduction for single filers in 2025 rose from $15,000 to $15,750 under the law signed on July 4, 2025. This is a historical replay on a synthetic
            household.
          </p>
          <div class="row">
            <button type="button" class="btn" onClick={() => applyPreset("before")}>Old rules: known on 2025-06-30</button>
            <button type="button" class="btn" onClick={() => applyPreset("after")}>New rules: known on 2025-12-31</button>
          </div>
          <p class="hint">Each button loads the same example household. Only the "As known on" date changes which rules are used.</p>
          <details class="small">
            <summary>How the replay controls work</summary>
            <p class="hint">
              Each button fills in the same household from the project's attested example pair, at a date before or after the law. The tax year stays 2025; only the "As known on" date changes which rules are used. Move it to watch
              the answer switch between the old and the new rules.
            </p>
          </details>
        </section>
        <div class="us-layout">
          <Form form={form} set={set} />
          <Result view={view} />
        </div>
        <Breakdown b={breakdown} />
        {evidence.length > 0 && <EvidenceView items={evidence} />}
        <ExperimentNote />
        <section class="card">
          <h2 style="margin-top:0">Scope</h2>
          <ul>
            {siteData.pack.scope.assumptions?.map((a) => <li key={a}>{a}</li>)}
          </ul>
          <p class="small muted">
            Pack digest {siteData.packDigest}. Evaluated in your browser; nothing you enter is sent anywhere.
          </p>
        </section>
      </main>
      <SiteFooter mode={siteData.buildMode}>
        <SourceAttribution show="us" />
      </SiteFooter>
    </>
  );
}

render(<App />, document.getElementById("app")!);
