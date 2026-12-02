// Placeholder (lane C replaces the content). Renders the generated site data.
import { render } from "preact";
import siteData from "virtual:site-data";
import "@shared/base.css";
import { ApprovalBadge, BuildBanner, Disclaimer, SiteHeader } from "@shared/components.tsx";
import { FACT_INPUTS } from "./facts.ts";

function App() {
  return (
    <>
      <BuildBanner mode={siteData.buildMode} />
      <SiteHeader title="JP child allowance" />
      <main class="container stack">
        <h1>Japan child allowance estimator</h1>
        <p>
          <ApprovalBadge approval={siteData.approval} />
        </p>
        <p class="muted">
          Placeholder. Pack digest {siteData.packDigest}. Rule versions: {siteData.pack.rules.length}. Fact inputs: {FACT_INPUTS.length}.
        </p>
        <Disclaimer />
      </main>
    </>
  );
}

render(<App />, document.getElementById("app")!);
