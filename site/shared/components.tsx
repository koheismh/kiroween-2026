// Small Preact components shared by the landing page, the impact page, and both apps.
import type { ApprovalInfo, BuildMode } from "@changeling/core";
import type { ComponentChildren } from "preact";
import { approvalLabel, buildModeLabel, DISCLAIMER } from "./labels.ts";

// Shown only in development builds. Release builds render nothing.
export function BuildBanner({ mode }: { mode: BuildMode }) {
  if (mode === "release") return null;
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
          <svg class="brand-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
            <path d="M16 2 28 6.5V15c0 7.5-5.2 12.8-12 15C9.2 27.8 4 22.5 4 15V6.5Z" fill="var(--c-primary)" />
            <path
              d="M9.5 16.5 13.5 20.5 22 11.5M16.5 11.5H22.5V17.5"
              fill="none"
              stroke="var(--c-surface)"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          Changeling Kit
        </a>
        <span class="muted">{title}</span>
        {children}
      </div>
    </header>
  );
}
