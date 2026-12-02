// Landing page placeholder (lane E replaces the content). Reads the generated site index.
import { render } from "preact";
import siteIndex from "virtual:site-index";
import "@shared/base.css";
import { ApprovalBadge, BuildBanner, Disclaimer, SiteHeader } from "@shared/components.tsx";

function App() {
  return (
    <>
      <BuildBanner mode={siteIndex.buildMode} />
      <SiteHeader title="Landing page (placeholder)" home="./">
        <nav>
          <a href="./impact.html">Impact report</a>
        </nav>
      </SiteHeader>
      <main class="container stack">
        <h1>Changeling Kit</h1>
        <p>Placeholder landing page. Content is added by a later task.</p>
        <div class="grid">
          {siteIndex.apps.map((app) => (
            <section class="card" key={app.appId}>
              <h2>{app.appId}</h2>
              <p>
                <ApprovalBadge approval={app.approval} />
              </p>
              <a class="btn" href={`./${app.appId}/`}>
                Open app
              </a>
            </section>
          ))}
        </div>
        <Disclaimer />
      </main>
    </>
  );
}

render(<App />, document.getElementById("app")!);
