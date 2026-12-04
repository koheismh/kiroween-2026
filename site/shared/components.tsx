// Small Preact components shared by the landing page, the impact page, and both apps.
import type { ApprovalInfo, BuildMode } from "@changeling/core";
import type { ComponentChildren } from "preact";
import { approvalDetail, approvalLabel, buildModeLabel, DISCLAIMER, SOURCE_CREDIT, SOURCE_LINKS } from "./labels.ts";

// Shown only in development builds. Release builds render nothing; the footer still names the build mode.
export function BuildBanner({ mode }: { mode: BuildMode }) {
  if (mode === "release") return null;
  return (
    <div class={`build-banner ${mode}`} role="status">
      {buildModeLabel(mode)}
    </div>
  );
}

/**
 * Plain-English approval badge. The build-time verification details (key ID, pack fingerprint, what the
 * signature covers) sit in an expandable section so they stay one click away without crowding the page.
 */
export function ApprovalBadge({ approval, packDigest, children }: { approval: ApprovalInfo; packDigest?: string; children?: ComponentChildren }) {
  const l = approvalLabel(approval);
  return (
    <div class="approval">
      <span class={`badge ${l.tone}`}>{l.text}</span>
      <details class="approval-details">
        <summary>Verification details</summary>
        <div class="approval-panel small">
          <p>{approvalDetail(approval)}</p>
          {approval.keyId && (
            <p>
              Signing key ID: <code class="digest">{approval.keyId}</code>
            </p>
          )}
          {packDigest && (
            <p>
              Rule pack fingerprint (SHA-256): <code class="digest">{packDigest}</code>
            </p>
          )}
          {children}
        </div>
      </details>
    </div>
  );
}

export function Disclaimer() {
  return <p class="small muted">{DISCLAIMER}</p>;
}

/** Source credit for the page: the Japan source, the US source, or both. Policy links are the publishers' own pages. */
export function SourceAttribution({ show }: { show: "jp" | "us" | "both" }) {
  return (
    <div class="source-credit small">
      {show !== "us" && (
        <p>
          <strong>{SOURCE_CREDIT.jp.lead}</strong> {SOURCE_CREDIT.jp.detail} <a href={SOURCE_LINKS.cfaPolicy}>CFA copyright policy</a>.
        </p>
      )}
      {show !== "jp" && (
        <p>
          <strong>{SOURCE_CREDIT.us.lead}</strong> {SOURCE_CREDIT.us.detail} <a href={SOURCE_LINKS.irsUse}>IRS statement on use of content</a>.
        </p>
      )}
      <p>
        {SOURCE_CREDIT.review} <a href={SOURCE_LINKS.notice}>Source notice</a>.
      </p>
    </div>
  );
}

/** Footer for every page: disclaimer, page-specific notes, and the build mode (Requirement 4.14). */
export function SiteFooter({ mode, children }: { mode: BuildMode; children?: ComponentChildren }) {
  return (
    <footer class="site-footer">
      <div class="container">
        <Disclaimer />
        {children}
        <p class="small build-info">{buildModeLabel(mode)}. Approval status was checked when this site was built.</p>
      </div>
    </footer>
  );
}

const NAV: { id: string; label: string; path: string }[] = [
  { id: "home", label: "Home", path: "" },
  { id: "jp", label: "Japan Child Allowance", path: "jp-child-allowance/" },
  { id: "us", label: "US Income Tax", path: "us-tax-estimator/" },
  { id: "impact", label: "Impact Report", path: "impact.html" },
];

// `home` is the relative path to the site root ("./" on top-level pages, "../" on app pages).
export function SiteHeader({ title, home = "../", current }: { title: string; home?: string; current?: "home" | "jp" | "us" | "impact" }) {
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
        <span class="muted page-title">{title}</span>
        <nav class="main-nav" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.id} href={`${home}${n.path}`} aria-current={n.id === current ? "page" : undefined}>
              {n.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

/**
 * Scrolls an element into view only when it is off screen. Used after a preset button so the changed
 * result is visible on small screens, where the result sits below the form.
 */
export function revealIfHidden(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top;
  if (top >= 0 && top < window.innerHeight - 160) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}
