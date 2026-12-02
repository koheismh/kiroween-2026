// Impact page placeholder (lane E replaces the content). Reads the generated site index.
import { render } from "preact";
import siteIndex from "virtual:site-index";
import "@shared/base.css";
import { BuildBanner, Disclaimer, SiteHeader } from "@shared/components.tsx";

function App() {
  return (
    <>
      <BuildBanner mode={siteIndex.buildMode} />
      <SiteHeader title="Impact report (placeholder)" home="./" />
      <main class="container stack">
        <h1>Impact report</h1>
        <p class="muted">Historical replay. Synthetic cases (invented households; results checked against official sources).</p>
        {siteIndex.apps.map((app) => (
          <section class="card" key={app.appId}>
            <h2>{app.appId}</h2>
            <p>{app.impact.rows.length} rows (placeholder).</p>
          </section>
        ))}
        <Disclaimer />
      </main>
    </>
  );
}

render(<App />, document.getElementById("app")!);
