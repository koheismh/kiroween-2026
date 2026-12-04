// JP household editor. Evaluates in the browser with the core's pure evaluator on the embedded pack.
import { render } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import siteData from "virtual:site-data";
import "@shared/base.css";
import "./app.css";
import { ApprovalBadge, BuildBanner, revealIfHidden, SiteFooter, SiteHeader, SourceAttribution } from "@shared/components.tsx";
import { approvalLabel } from "@shared/labels.ts";
import { BoundaryCaveats, EvidenceView } from "./evidence.tsx";
import { APPROVAL_MEANING, NOT_APPROVED_NOTE } from "../../../../site/src/copy.ts";
import { parsePreset, initialForm, presetForm } from "./presets.ts";
import type { PresetName } from "./presets.ts";
import { DEFAULT_FORM, evaluateForm, FIELD_PATH, reasonsAt } from "./view-model.ts";
import type { FormState, ResultView } from "./view-model.ts";

const period = siteData.pack.scope.period;
const MAX_CHILDREN = (() => {
  const c = siteData.pack.scope.facts["children"];
  return c && c.type === "array" ? c.maxItems : 6;
})();
const DEP = (() => {
  const d = siteData.pack.scope.facts["dependents"];
  return d && d.type === "integer" ? { min: d.min ?? 0, max: d.max ?? 5 } : { min: 0, max: 5 };
})();
const monthOf = (d: string | undefined) => (d ? d.slice(0, 7) : undefined);

function FieldErrors({ view, path }: { view: ResultView; path: string }) {
  const rs = reasonsAt(view, path);
  if (rs.length === 0) return null;
  return (
    <p class="field-error" id={`err-${path.replace(/\W+/g, "-")}`}>
      {rs.map((r) => r.title).join(" ")}
    </p>
  );
}
const errId = (view: ResultView, path: string) => (reasonsAt(view, path).length ? `err-${path.replace(/\W+/g, "-")}` : undefined);

function ResultCard({ view }: { view: ResultView }) {
  const label = approvalLabel(siteData.approval);
  return (
    <section class="card result" id="result" aria-live="polite" aria-labelledby="result-h">
      <h2 id="result-h">Result</h2>
      {view.kind === "ok" ? (
        <>
          {view.outputs.map((o) => (
            <div class="metric" key={o.id}>
              <div class="metric-label">{o.label}</div>
              <div class={o.id === "monthlyAllowanceYen" ? "metric-value big" : "metric-value"}>
                {o.display} <span class="metric-per">{o.per}</span>
              </div>
            </div>
          ))}
        </>
      ) : (
        <div class="notice warn" role="alert">
          <strong>No number is shown.</strong>
          <ul class="reasons">
            {view.reasons.map((r, i) => (
              <li key={i}>
                <div>
                  <span class="badge warn">{r.code}</span> <strong>{r.title}</strong>
                </div>
                <div class="small">{r.explanation}</div>
                <div class="small muted">
                  {r.path ? <code>{r.path}</code> : null} {r.detail}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p class={`approval-line ${label.tone}`}>{label.text}</p>
    </section>
  );
}

function Trace({ view }: { view: ResultView }) {
  if (view.kind !== "ok") return null;
  return (
    <section class="card" aria-labelledby="trace-h">
      <h2 id="trace-h">Trace: rule versions used</h2>
      <div class="table-wrap">
        <table class="stacked-always">
          <thead>
            <tr>
              <th>Rule</th>
              <th>Version</th>
              <th>Known from</th>
              <th>Basis</th>
              <th class="num">Citations</th>
            </tr>
          </thead>
          <tbody>
            {view.trace.map((t, i) => (
              <tr key={i}>
                <td data-label="Rule">
                  <code>{t.ruleId}</code>
                </td>
                <td data-label="Version">{t.versionId}</td>
                <td data-label="Known from">{t.knownFrom}</td>
                <td data-label="Basis">{t.knownFromBasis}</td>
                <td class="num" data-label="Citations">{t.citationCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="small muted">"snapshot-upper-bound" means the date is the date of the saved official page, not proof of the earliest publication.</p>
    </section>
  );
}

function App() {
  const [form, setForm] = useState<FormState>(() => initialForm(window.location.search, DEFAULT_FORM));
  const { view } = useMemo(() => evaluateForm(siteData.pack, siteData.outputs, form), [form]);
  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));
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
  const setChild = (i: number, patch: Partial<FormState["children"][number]>) =>
    setForm((f) => ({ ...f, children: f.children.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));

  return (
    <>
      <BuildBanner mode={siteData.buildMode} />
      <SiteHeader title="Japan child allowance" current="jp" />
      <main class="container stack">
        <div>
          <h1>Japan child allowance estimator</h1>
          <p class="muted">
            Child allowance (jidō teate, a Japanese government payment each month for each child) for one household, before and after the October 2024 reform. Change any input and the result updates.
          </p>
          <ApprovalBadge approval={siteData.approval} packDigest={siteData.packDigest}>
            <p>{APPROVAL_MEANING}</p>
          </ApprovalBadge>
          {siteData.approval.status === "verified" ? null : <p class="small muted">{NOT_APPROVED_NOTE}</p>}
        </div>

        <section class="card try-it" aria-labelledby="try-h">
          <h2 id="try-h">Try the October 2024 reform</h2>
          <p>
            From October 2024 the income limit no longer applies, eligibility reaches high school age, the third child onward gets a higher amount, and payments come
            every two months. This is a historical replay on a synthetic household.
          </p>
          <div class="row">
            <button type="button" class="btn" onClick={() => applyPreset("before")}>
              Old rules: September 2024 payment
            </button>
            <button type="button" class="btn" onClick={() => applyPreset("after")}>
              New rules: October 2024 payment
            </button>
          </div>
          <p class="hint">Each button loads the same example household. The payment month decides which rules apply.</p>
          <details class="small">
            <summary>How the replay controls work</summary>
            <p class="hint">
              Each button fills in the same household from the project's attested example pair. To switch between the old and the new rules, change the payment month between 2024-09 and 2024-10. The "As known on" date does not switch the rules; it only decides whether the saved official page was already available (payment month 2024-10 with a date before 2024-07-31 gives no number).
            </p>
          </details>
        </section>

        <div class="layout">
          <form class="stack" onSubmit={(e) => e.preventDefault()} aria-label="Household">
            <fieldset>
              <legend>Payment month and rules</legend>
              <div class="field">
                <label for="period">Payment month</label>
                <input
                  id="period"
                  type="month"
                  value={form.periodMonth}
                  min={monthOf(period?.min)}
                  max={monthOf(period?.max)}
                  aria-describedby={`hint-period ${errId(view, FIELD_PATH.period) ?? ""}`.trim()}
                  aria-invalid={reasonsAt(view, FIELD_PATH.period).length > 0}
                  onInput={(e) => set({ periodMonth: e.currentTarget.value })}
                />
                <div class="hint" id="hint-period">
                  Supported: {monthOf(period?.min)} to {monthOf(period?.max)}. Age is measured on the 1st of this month. This month decides which rules apply: 2024-09 and earlier use the old rules, 2024-10 and later the new rules.
                </div>
                <FieldErrors view={view} path={FIELD_PATH.period} />
              </div>
              <div class="field replay">
                <label for="known">As known on (historical replay)</label>
                <input
                  id="known"
                  type="date"
                  value={form.knowledgeDate}
                  aria-describedby={`hint-known ${errId(view, FIELD_PATH.knowledge) ?? ""}`.trim()}
                  aria-invalid={reasonsAt(view, FIELD_PATH.knowledge).length > 0}
                  onInput={(e) => set({ knowledgeDate: e.currentTarget.value })}
                />
                <div class="hint" id="hint-known">
                  Historical replay: uses the rules whose saved official page is dated on or before this date. Saved-page dates are upper bounds on the real publication date. It is not live detection.
                </div>
                <FieldErrors view={view} path={FIELD_PATH.knowledge} />
              </div>
            </fieldset>

            <fieldset>
              <legend>Household</legend>
              <div class="field">
                <label for="income">Recipient income, after deductions (yen per year)</label>
                <input
                  id="income"
                  type="text"
                  inputmode="numeric"
                  autocomplete="off"
                  value={form.recipientIncomeYen}
                  aria-describedby={`hint-income ${errId(view, FIELD_PATH.income) ?? ""}`.trim()}
                  aria-invalid={reasonsAt(view, FIELD_PATH.income).length > 0}
                  onInput={(e) => set({ recipientIncomeYen: e.currentTarget.value })}
                />
                <div class="hint" id="hint-income">The "income" column of the official limit table (not gross salary, which the table lists separately). Used only for payment months before October 2024; from October 2024 the income limit no longer applies (inferred from the official page). Whole yen.</div>
                <FieldErrors view={view} path={FIELD_PATH.income} />
              </div>
              <div class="field">
                <label for="deps">Dependents for the income limit (before October 2024)</label>
                <select
                  id="deps"
                  value={form.dependents}
                  aria-describedby={`hint-deps ${errId(view, FIELD_PATH.dependents) ?? ""}`.trim()}
                  onChange={(e) => set({ dependents: e.currentTarget.value })}
                >
                  {Array.from({ length: DEP.max - DEP.min + 1 }, (_, i) => DEP.min + i).map((n) => (
                    <option key={n} value={String(n)}>
                      {n}
                    </option>
                  ))}
                </select>
                <div class="hint" id="hint-deps">Spouse and dependents counted in the official table, 0 to {DEP.max}. Not used from October 2024.</div>
                <FieldErrors view={view} path={FIELD_PATH.dependents} />
              </div>
            </fieldset>

            <fieldset>
              <legend>Children</legend>
              {form.children.length === 0 ? <p class="muted">No children added.</p> : null}
              {form.children.map((c, i) => (
                <div class="child" key={i}>
                  <h3>Child {i + 1}</h3>
                  <div class="field">
                    <label for={`birth-${i}`}>Birth date</label>
                    <input
                      id={`birth-${i}`}
                      type="date"
                      value={c.birthDate}
                      aria-describedby={errId(view, FIELD_PATH.birth(i))}
                      aria-invalid={reasonsAt(view, FIELD_PATH.birth(i)).length > 0}
                      onInput={(e) => setChild(i, { birthDate: e.currentTarget.value })}
                    />
                    <FieldErrors view={view} path={FIELD_PATH.birth(i)} />
                  </div>
                  <div class="field check">
                    <label for={`sup-${i}`}>
                      <input id={`sup-${i}`} type="checkbox" checked={c.supported} onChange={(e) => setChild(i, { supported: e.currentTarget.checked })} />
                      Financially supported by the recipient
                    </label>
                    <div class="hint">Age is calculated from the birth date above, not entered separately. This box only matters for a child aged 18 to 22 (after the high school age window). If checked, that child counts toward the "third child or later" step from October 2024.</div>
                  </div>
                  <button type="button" class="btn secondary" onClick={() => setForm((f) => ({ ...f, children: f.children.filter((_, j) => j !== i) }))}>
                    Remove child {i + 1}
                  </button>
                </div>
              ))}
              <FieldErrors view={view} path="children" />
              <button
                type="button"
                class="btn secondary"
                disabled={form.children.length >= MAX_CHILDREN}
                onClick={() => setForm((f) => ({ ...f, children: [...f.children, { birthDate: "", supported: false }] }))}
              >
                Add a child
              </button>
              {form.children.length >= MAX_CHILDREN ? <span class="small muted"> Up to {MAX_CHILDREN} children.</span> : null}
            </fieldset>
          </form>

          <div class="stack side">
            <ResultCard view={view} />
            <div class="notice small">
              <strong>Period:</strong> {form.periodMonth || "none"} &middot; <strong>As known on:</strong> {form.knowledgeDate || "none"} (historical replay)
            </div>
            <Trace view={view} />
          </div>
        </div>

        <div class="stack">
          {view.kind === "ok" ? <EvidenceView trace={view.trace} evidence={siteData.evidence} pack={siteData.pack} /> : <BoundaryCaveats pack={siteData.pack} />}
        </div>

      </main>
      <SiteFooter mode={siteData.buildMode}>
        <SourceAttribution show="jp" />
      </SiteFooter>
    </>
  );
}

render(<App />, document.getElementById("app")!);
