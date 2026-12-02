// US federal tax estimator: wage form, "as known on" replay control, result, trace.
// Loads only the production pack embedded in site data. Evaluation runs in the browser.
import { render } from "preact";
import { useMemo, useState } from "preact/hooks";
import siteData from "virtual:site-data";
import "@shared/base.css";
import "./styles.css";
import { ApprovalBadge, BuildBanner, Disclaimer, SiteHeader } from "@shared/components.tsx";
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
    <section class="card us-result" aria-live="polite" aria-label="Result">
      <div class="row" style="justify-content:space-between">
        <h2 style="margin:0">Estimate</h2>
        <ApprovalBadge approval={siteData.approval} />
      </div>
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
            <table class="trace">
              <thead>
                <tr><th>Rule</th><th>Version</th><th>Known from</th><th class="num">Citations</th></tr>
              </thead>
              <tbody>
                {view.trace.map((t) => (
                  <tr key={`${t.ruleId}@${t.versionId}`}>
                    <td class="mono">{t.ruleId}</td>
                    <td class="mono">{t.versionId}</td>
                    <td>{t.knownFrom} <span class="muted small">({t.basis})</span></td>
                    <td class="num">{t.citations}</td>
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

function App() {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const view = useMemo(() => buildView(siteData.pack, siteData.outputs, form), [form]);
  const set = (p: Partial<FormState>) => setForm((f) => ({ ...f, ...p }));
  return (
    <>
      <BuildBanner mode={siteData.buildMode} />
      <SiteHeader title="US tax estimator" />
      <div class="us-hero">
        <div class="container">
          <h1>US federal tax estimator</h1>
          <p>Single wage earner, standard deduction and progressive brackets, tax year 2025. Move the "as known on" date to replay what the rules said before and after the July 4, 2025 law.</p>
        </div>
      </div>
      <main class="container stack">
        <div class="us-layout">
          <Form form={form} set={set} />
          <Result view={view} />
        </div>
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
    </>
  );
}

render(<App />, document.getElementById("app")!);
