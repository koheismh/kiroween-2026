// Small Preact components shared by the landing page, the impact page, and both apps.
import type { ApprovalInfo, BuildMode } from "@changeling/core";
import type { ComponentChildren } from "preact";
import { approvalLabel, buildModeLabel, DISCLAIMER } from "./labels.ts";

export function BuildBanner({ mode }: { mode: BuildMode }) {
  return (
    <div class={`build-banner ${mode}`} role="status">
      {buildModeLabel(mode)}
    </div>
  );
}

export function ApprovalBadge({ approval }: { approval: ApprovalInfo }) {
  const l = approvalLabel(approval);
  return <span class={`badge ${l.tone}`}>{l.text}</span>;
}

export function Disclaimer() {
  return <p class="small muted">{DISCLAIMER}</p>;
}

export function SiteHeader({ title, home = "../", children }: { title: string; home?: string; children?: ComponentChildren }) {
  return (
    <header class="site-header">
      <div class="container">
        <a class="brand" href={home}>
          Changeling Kit
        </a>
        <span class="muted">{title}</span>
        {children}
      </div>
    </header>
  );
}
