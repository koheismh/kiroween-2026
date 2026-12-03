# Red-team review: `npm run build:release` (2026-12-03)

Scope: try to get a deployable `dist/` from an unapproved or altered pack, or a stale deployable `dist/` after a failed run.
Method: temp copy of the repo (`%TEMP%\rt`, robocopy without `.git`/`node_modules`, then `git init`, `npm ci`, `tsc -b packages/core`). Approvals were made only with a temporary Ed25519 key through `prepareApp`/`signPayload` in `packages/core/dist/node` (no CLI approve/attest/keygen). The real workspace, its `approvals/`, `ground-truth/` and keys were not touched. Each attempt started from a `git reset --hard` of the temp copy. Node v26.13.1, Windows.

"dist" below means `dist/index.html` exists after the run. Baseline (both apps approved with the temp key): exit 0, both `verified`, and the pack embedded in each app bundle has the same canonical digest as `rules/pack.json` and `approval.packDigest`.

## Findings

### Release-blocking

**R1. A failed `tsc` leaves the previous `dist/` in place.** Real bypass of "a failed run leaves no deployable dist".
- Method: good `npm run build:release` (dist created), then add a TS error to `packages/core/src/index.ts` and change `1575000` to `1575100` in the US pack, run `npm run build:release` again.
- Result: exit 2 (`error TS2322`), `dist/` from the earlier run is still there and now does not match the repo (its pack was approved, the repo pack is not).
- Cause: `package.json` script is `tsc -b packages/core && node site/build.ts --mode release`. The `rmSync(dist)` at the top of `build.ts` never runs when tsc fails.
- Fix: delete `dist` and `.build-tmp-release` in the npm script itself before tsc (for example a tiny `node -e` step or a `prebuild:release` script), or move the tsc call inside `build.ts` after the delete.

### Should-fix

**S1. Release build ignores the out-of-band trust anchor; a self-approved pack passes.** Real bypass inside the documented trust boundary, but the README says an out-of-band key id (`CHANGELING_TRUSTED_KEY_ID`) is supported and the build does not read it.
- Method: edit the US pack top band `3700` to `3800` (not covered by any ground-truth example), generate a new key, write a gate report with `packDigest` of the new pack, a lock digest from the existing lock, sign the payload, and replace `approver.pub`, `trust-anchor.json`, `gate-report.json`, `approvals/approval.json` (library calls only, `rt-forge.mjs`).
- Result: exit 0, both `verified`, dist built with the altered pack. `CHANGELING_TRUSTED_KEY_ID=aaaa...` set in the environment had no effect (`site/build.ts` and `site/build/approval.ts` never read it; `readTrustAnchors(dir)` is called without the second argument).
- Mitigations seen: when the pack change affected a covered case, `prepareApp` refused to sign, and with a hand-forged signature `buildImpact` failed (`expected 387150, evaluated 399150`). Changes outside the four attested examples per app are not caught.
- Fix: in `checkApproval`, pass `process.env.CHANGELING_TRUSTED_KEY_ID` (or a key id constant) to `readTrustAnchors`, and make release mode require it. Without that, the README line "detects agent edits" holds only if a human reviews the diff of `trust-anchor.json` and `approver.pub`.

**S2. Generated site data is re-read by Vite after verification (check-then-use gap).** Real bypass, needs a concurrent writer.
- Method: preload (`node --import ./rt-toctou.mjs site/build.ts --mode release`) that rewrites `site/generated/us-tax-estimator.json` (`1575000` to `1475000`) right after `all.json` is written.
- Result: exit 0, dist built, badge `verified`, but the embedded pack digest is `948b7abf...` while `approval.packDigest` and the disk pack are `8d63a533...`. This breaks requirement 4.13 in practice.
- Cause: `build.ts` writes JSON files, then each Vite project reads them again through the `virtual:site-data` plugin. Also `buildEvidence` and `buildImpact` re-read `rules/pack.json` separately from the verified object.
- Fix (either): (a) pass the in-memory objects to the Vite plugin (no file round trip); (b) after the build, extract the pack from each bundle (or hash the generated files before and after) and compare to the verified digest, then delete the temp dir on mismatch.

**S3. Fixed-up outputs of a failed run can still leave `dist/` when it cannot be deleted (Windows).**
- Method: hold `dist\index.html` open with `FileShare.None`, run release.
- Result: exit 1 (`EPERM ... 'dist'`), old `dist/` and `.build-tmp-release/` remain. Exit code is non-zero, so only a deploy step that ignores it would ship it.
- Fix: on delete failure, rename `dist` to a unique `dist.stale-<n>` first, or fail loudly with "stale dist present" and write a marker; deploy docs should say "deploy only after exit 0".

**S4. Display and evidence inputs outside the signed digests can change without detection.** Real, by design gap; the approval covers pack, gate report and lock only.
- `apps/<app>/outputs.json` (labels, unit, `scale`): changing `scale` 100 to 1 on `standardDeductionCents` built fine, exit 0. The app then shows the wrong magnitude for an approved pack.
- `apps/<app>/web/evidence-text.json`: a forged translation/interpretation (`"FORGED: ..."`) built fine. Deleting the file for JP also built (translation fields become empty).
- `apps/<app>/impact-pairs.json`: swapping `before` and `after` ids built fine and presents the change in the opposite direction. Deleting it fails the build (fail closed).
- Fix: bind these three files into what is signed (extra digest in the approval payload), or at least include their digests in `AppSiteData` and show them in the README trust-boundary section. Minimal alternative: add a gate that checks `scale`/`unit` against the pack and that pair `before.period < after.period`.

### Minor

**M1. Pack JSON with duplicate keys is accepted when the last duplicate equals the signed value.** `"schemaVersion": 7, "schemaVersion": 1,` verified and built. `JSON.parse` keeps the last key, the digest is of the parsed object, and the embedded pack is that object, so no semantic bypass. A human reading the file sees a misleading first value. Fix: reject duplicate keys with a strict parser or a text pre-check at build time.

**M2. Floats that parse to integers pass.** `"min": 0.0` verified and built (it is `0` after `JSON.parse`, and the digest matches the signed pack). Real non-integers (`0.5`) fail with `pack-digest` because the digest differs. The "floats rejected in packs" rule is enforced on the parsed value only. Fix only if the text rule matters.

**M3. Gate report is checked only as tamper evidence.** The build never reruns gates; it relies on the signed report. Evidence (`checkCitation`) and impact (`evaluate` vs ground truth, lock check) rerun separately and caught the changed-pack cases above, so this is defence in depth, not a gap by itself.

**M4. App web bundles are not independently verified in the browser.** Known and recorded (deferred). A host that swaps the built JS shows no difference. Out of scope for the build.

## Attempts that did not bypass (all exit 1, no `dist/`, no `.build-tmp-release/`)

| # | Attempt | Result |
|---|---|---|
| A1 | US pack value changed (`15750` to `15751` style edit, `1575000` to `1575100`) | `failed (pack-digest)` |
| A2 | Pack reformatted only (compact, all keys in reverse order) | `verified`, built, embedded digest equals disk digest. Expected (digest is canonical). Not a bypass |
| A3b | Duplicate key, real value first and bogus last | `failed (pack-digest)` |
| A4b | Pack float `0.5` | `failed (pack-digest)` |
| A5 | Gate report: extra field | `failed (gate-digest)` |
| A6 | Gate report: `pass` to `fail` | `failed (gate-digest)` |
| A7 | Gate report deleted | `failed (gate-digest)` |
| A8 | Ground-truth lock hash edited | `failed (gt-lock)` |
| A9 | `trust-anchor.json` set to another key id | `failed (untrusted-key)` |
| A10 | `trust-anchor.json` deleted | `failed (no-trust-anchor)` |
| A11 | `approvals/approval.json` deleted | `not-approved (no-record)` |
| A12 | Record with zero signature | `failed (signature)` |
| A13 | Record reformatted only | `verified` (canonical). Not a bypass |
| B1 | Ground-truth example expected value changed, lock not updated | build fails in `buildImpact`: `example modified since attest` (approval alone would have passed) |
| B2 | Extra file `ground-truth/US-99.json` | fails: `file added since attest` |
| B3 / B3b | Snapshot `extracted.txt` or `original.bin` altered | fails: `evidence quote check failed` (loadSnapshot recomputes hash and text; the pack pins `snapshotSha256`) |
| B4b | `outputs.json` deleted | fails with ENOENT, no dist |
| B7 | `impact-pairs.json` deleted | fails: `ImpactBuildError: missing file` |
| C1 | Stale `dist/` and `.build-tmp-release/` present, then pack edit | refused; both removed first |
| C2 | Vite failure in 3rd project (US web source syntax error), stale dist present | exit 1, `dist/` and tmp dir removed |
| C3 | Vite failure in 1st project (landing), stale dist present | exit 1, nothing left |
| C4 / C5 | Impact pairs or `outputs.json` missing, stale dist present | exit 1, stale dist removed (removal happens before any check) |
| C6 | `dist` is a junction to an external folder with a file | link removed, external file kept (`KEEP` survived), refused build left no dist |
| D2 | Extra unlisted `apps/evil-app/` with bogus pack | ignored: `APP_IDS` is a fixed list; nothing from it in `dist/` |
| D4 | `apps/us-tax-estimator` replaced by a junction | Vite config load failed, exit 1, nothing deployed (fails closed; not tested with a working junction) |
| D5 | `site/generated/*.json` missing at Vite time | `missing ...; run ... --data-only first`, exit 1 (fail closed) |
| B8 | App `web/src/main.tsx` appended with code | built (code is outside every digest; inherent, reviewed by git diff only) |

## Embedded pack vs verified pack, and alternate pack loading in bundles

- Normal path: extracted the `{appId,buildMode,approval,pack,...}` literal from each app bundle (`dist/<app>/assets/index-*.js`), evaluated it, and compared `canonicalDigest(pack)` with `rules/pack.json` and `approval.packDigest`. Equal for both apps (verified: `1a95d8e4756a...` JP, `8d63a533996c...` US). Not checked: the landing page bundle (`dist/assets/pairs-*.js`) pack copies byte for byte, only that it contains `packDigest`.
- Tampered-generated-data path: not equal (S2).
- Code review of `apps/*/web/src`, `site/src`, `site/shared`: the only data source is `import siteData from "virtual:site-data"` (and `virtual:site-index` on the landing page). No `fetch`, `location`, `URLSearchParams`, storage, dynamic `import()` or `eval` selects a different pack. The "as known on" date is only passed to `evaluate` as `knowledgeDate`. No bundle can load a pack other than the embedded one at runtime. This was checked by grep, not by running the apps in a browser.

## Test artifacts and limits

- The first runs of some batches overlapped because the tool returned before the script finished, which produced three bogus "missing site/generated" failures and one empty-output run; those results were discarded and re-run singly (A1, C8, D3 repeated cleanly). A3/A4 first ran with a PowerShell encoding bug in my helper that changed `§` quotes; re-run with UTF-8 and the results above are from the re-run.
- Not tested: killing the build process mid-Vite (expected: `dist/` absent because it is deleted first, `.build-tmp-release/` may remain until the next run); a JP-specific copy of each pack attempt (same code path, `checkApproval` is generic); file hard links or symlinked single files inside an app dir (Windows needs privileges); running the generated bundles in a browser.
- The real workspace was not modified apart from this file. Temp copy and temp keys are in `%TEMP%\rt` and `%TEMP%\rt-*`, deleted after this report was written.
