// Evidence view: one entry per citation of each rule version used in the result.
import type { EvidenceEntry, RulePack } from "@changeling/core";
import { boundaryDisclosure, entriesForTrace, LABELS, safeHref, shortHash, textOrNotProvided } from "./evidence-view.ts";
import type { TraceKey } from "./evidence-view.ts";

function Field({ label, value, lang }: { label: string; value: string | null; lang?: string }) {
  const t = textOrNotProvided(value);
  return (
    <div class="ev-field">
      <div class="ev-label">{label}</div>
      <p class={t.provided ? "ev-text" : "ev-text muted not-provided"} lang={t.provided ? lang : undefined}>
        {t.text}
      </p>
    </div>
  );
}

function Entry({ e, index }: { e: EvidenceEntry; index: number }) {
  const href = safeHref(e.url);
  return (
    <article class="ev-entry" aria-label={`Evidence ${index + 1}`}>
      <p class="ev-source small">
        <span class="badge info">{LABELS.check}</span>{" "}
        {href ? (
          <a href={href} rel="noopener noreferrer">
            {e.publisher}
          </a>
        ) : (
          <span>{e.publisher}</span>
        )}
        {" · snapshot "}
        <code>{e.snapshotId}</code>
        {" · SHA-256 "}
        <code title={e.sha256}>{shortHash(e.sha256)}…</code>
      </p>
      <div class="ev-field">
        <div class="ev-label">{LABELS.quote}</div>
        <blockquote class="ev-quote" lang="ja">
          {e.quote}
        </blockquote>
      </div>
      <Field label={LABELS.translation} value={e.translation} lang="en" />
      <Field label={LABELS.interpretation} value={e.interpretation} lang="en" />
      <div class="ev-field">
        <div class="ev-label">{LABELS.unresolved}</div>
        {e.unresolved.length > 0 ? (
          <ul class="ev-unresolved">
            {e.unresolved.map((u, i) => (
              <li key={i}>{u}</li>
            ))}
          </ul>
        ) : (
          <p class="ev-text muted not-provided">not provided</p>
        )}
      </div>
    </article>
  );
}

export function BoundaryCaveats({ pack }: { pack: RulePack }) {
  const d = boundaryDisclosure(pack);
  return (
    <section class="card" aria-labelledby="caveat-h">
      <h2 id="caveat-h">Age rules and unverified months</h2>
      <p class="small">
        Some rules end a child's eligibility at "the first March 31 on or after the birthday" (<code>throughMarch31After</code>). The pack uses this for ages{" "}
        {d.marchAges.length > 0 ? d.marchAges.join(", ") : "none"}. The result for such a child depends on the birth date and the payment month together.
      </p>
      <div class="notice warn small">
        <strong>UNVERIFIED.</strong> {d.age3Unverified ? "The month in which a child moves from the under-3 amount to the age-3 amount is not verified. " : ""}
        The project did not check against the official sources which month the amount changes in for the age-3 step and for the March 31 ages above. No number is
        shown for those months. The result says "known unverified case" instead of a guess.
      </div>
    </section>
  );
}

export function EvidenceView({ trace, evidence, pack }: { trace: readonly TraceKey[]; evidence: readonly EvidenceEntry[]; pack: RulePack }) {
  const groups = entriesForTrace(trace, evidence);
  return (
    <>
      <section class="card" aria-labelledby="evidence-h">
        <h2 id="evidence-h">Evidence for this result</h2>
        <p class="small muted">
          One block per rule version used. The quote check only shows that the quote exists in the saved snapshot. It does not check legal interpretation. English
          text is not official. Original quotes are Japanese.
        </p>
        {groups.length === 0 ? <p class="muted">No rule versions were used.</p> : null}
        {groups.map((g) => (
          <details class="ev-group" key={g.ruleVersion}>
            <summary>
              <code>{g.ruleVersion}</code> <span class="muted small">({g.entries.length} {g.entries.length === 1 ? "citation" : "citations"})</span>
            </summary>
            {g.entries.length === 0 ? <p class="muted not-provided">not provided</p> : null}
            {g.entries.map((e, i) => (
              <Entry key={e.citationId} e={e} index={i} />
            ))}
          </details>
        ))}
      </section>
      <BoundaryCaveats pack={pack} />
    </>
  );
}
