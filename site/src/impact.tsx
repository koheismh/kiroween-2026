// Impact page: rows, counts and comparison kinds per app. No totals, no cross-app or cross-currency figures.
import { render } from "preact";
import siteIndex from "virtual:site-index";
import "@shared/base.css";
import "./landing.css";
import { BuildBanner, SiteFooter, SiteHeader } from "@shared/components.tsx";
import { appTitle, CFA_COPYRIGHT_URL, formatDelta, formatValue, groupByOutput, KIND_LABEL } from "./view.ts";
import { pairTitle } from "./pairs.ts";
import type { AppSiteData } from "@changeling/core";

const REPLAY_PAIRS: Record<string, string> = {
  "jp-child-allowance": "Snapshots used: CFA 2023-12-04 (before) and CFA 2024-07-31 (after).",
  "us-tax-estimator": "Snapshots used: IRS IRB 2024-45 (before) and IRB 2025-45 (after).",
};

function AppImpact({ app }: { app: AppSiteData }) {
  const groups = groupByOutput(app);
  const t = appTitle(app.appId);
  return (
    <section class="stack" id={app.appId}>
      <h2>{t.name}</h2>
      <p class="small muted">
        {REPLAY_PAIRS[app.appId] ?? ""} <a href={`./${app.appId}/`}>Open the app</a>
      </p>
      {groups.length === 0 && <p class="notice warn">No impact rows in this build.</p>}
      {groups.map((g) => {
        const counts = app.impact.counts[g.output];
        const meta = g.meta;
        return (
          <div class="card" key={g.output}>
            <h3>
              {meta?.label ?? g.output}
              {meta ? <span class="muted small"> ({meta.per})</span> : null}
            </h3>
            {counts && (
              <p class="small">
                Pairs changed: <strong>{counts.changed}</strong>, unchanged: <strong>{counts.unchanged}</strong>
              </p>
            )}
            <div class="table-wrap">
              <table class="stacked">
                <thead>
                  <tr>
                    <th>Household</th>
                    <th class="num">Before</th>
                    <th class="num">After</th>
                    <th class="num">Difference</th>
                    <th>Comparison</th>
                    <th>Sources</th>
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map((r) => (
                    <tr key={`${r.pairId}-${r.output}`}>
                      <td data-label="Household">
                        {pairTitle(r.pairId)}
                        <span class="small muted">{r.pairId}</span>
                      </td>
                      <td class="num" data-label="Before">{meta ? formatValue(r.before, meta) : r.before}</td>
                      <td class="num" data-label="After">{meta ? formatValue(r.after, meta) : r.after}</td>
                      <td data-label="Difference" class={`num ${r.delta > 0 ? "pos" : r.delta < 0 ? "neg" : ""}`}>
                        {meta ? formatDelta(r.delta, meta) : r.delta}
                      </td>
                      <td data-label="Comparison">
                        <span class="badge info">{KIND_LABEL[r.kind]}</span>
                      </td>
                      <td class="small" data-label="Sources">
                        <details>
                          <summary>Sources</summary>
                          <span>
                            Before: {r.beforeRef.exampleId}, {r.beforeRef.sourceId}, {r.beforeRef.locator}
                          </span>
                          <span>
                            After: {r.afterRef.exampleId}, {r.afterRef.sourceId}, {r.afterRef.locator}
                          </span>
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function App() {
  return (
    <>
      <BuildBanner mode={siteIndex.buildMode} />
      <SiteHeader title="Impact report" home="./" current="impact" />

      <main class="container stack">
        <h1>Impact report</h1>
        <p class="lead-plain">
          What each rule change did to example households: the same household under the earlier rules and under the later rules.
        </p>
        <div class="row">
          <span class="badge warn">historical replay</span>
          <span class="badge info">synthetic cases</span>
        </div>
        <p class="notice small">
          The households are invented. Expected values were derived with ChatGPT's help, then attested by the developer against
          official sources (spot-checked, not blind). Nothing is summed across rows, apps or currencies. This is a replay of real
          snapshots, not live detection.
        </p>
        {siteIndex.apps.length > 1 && (
          <nav class="jump row small" aria-label="Jump to an app">
            <span class="muted">Jump to:</span>
            {siteIndex.apps.map((a) => (
              <a href={`#${a.appId}`} key={a.appId}>
                {appTitle(a.appId).name}
              </a>
            ))}
          </nav>
        )}
        <details class="fold">
          <summary>How to read this page</summary>
          <p>
            Values keep their own unit and currency, and the rule pack used is each app's production pack. The only aggregate is a
            count of changed and unchanged pairs per output. "Correct at the time, superseded" means the earlier answer was right
            under the rules then known; it is not an error.
          </p>
        </details>
        {siteIndex.apps.length === 0 && <p class="notice warn">No app data in this build.</p>}
        {siteIndex.apps.map((app) => (
          <AppImpact app={app} key={app.appId} />
        ))}
      </main>
      <SiteFooter mode={siteIndex.buildMode}>
        <p class="small">
          Source: Children and Families Agency (Japan); see its <a href={CFA_COPYRIGHT_URL}>copyright policy</a> (terms not yet
          confirmed by the developer). US figures: IRS Internal Revenue Bulletins (licence statement not verified).
        </p>
      </SiteFooter>
    </>
  );
}

render(<App />, document.getElementById("app")!);
