# Project state — F1 Lap Duel

Last updated: 2026-12-11. Read this file first, then `README.md` and
`docs/milestones.md`.

## Purpose

A free, mobile-friendly site that compares two Formula 1 drivers' fastest valid
qualifying laps and shows where the time gap changes around the circuit. The
target audience is F1 fans, including Arabic readers, and the project doubles as
a data-engineering portfolio piece. An Arabic race recap and result page are
planned, generated once from validated facts. The site is unofficial and not
affiliated with Formula 1.

## Stack and architecture

- **Pipeline:** TypeScript on Node, `tsx`, Zod 4, Vitest. Fetches public
  TracingInsights JSON, caches it in the ignored `pipeline/.cache/`, selects
  valid laps, resamples on a 5 m grid, computes delta and 25 mini-sectors,
  validates the duel contract, writes atomic JSON under `data/`, then upserts
  and validates the session index.
- **Website:** Next.js 16 App Router, React 19, Tailwind 4, Vitest. Loads only
  project-owned JSON, lists prepared sessions, and renders lap times plus four
  inline SVG telemetry charts. No chart dependency was added.
- **Data flow:** TracingInsights → `pipeline/src/process.ts` → validated
  `data/index.json` + `data/2024/monaco/duel/NOR-VER-Q.json` → website.
- **No monorepo tooling**; run commands inside `pipeline/` or `web/`.

## Current status

| Work | Status |
| --- | --- |
| Setup Stages 0–7 | Complete |
| M0 Foundation, M1 Pipeline core | Complete |
| M2 Contract and mini-sectors | Complete |
| M3 Frontend core | Complete |
| M4 Track map and linked interaction | Complete |
| M5 Arabic recap and result page | Complete |
| M6 Polish and launch | Complete; Vercel deployment pending owner repo connection |

- M1, M2, M3, and M4 are merged into `main` and `main` is pushed to
  `origin/main`. The feature branches `feat/m1-pipeline-core`,
  `feat/m2-contract-minisectors`, `feat/m3-frontend-core`, and
  `feat/m4-track-map` are retained on the remote.
- M3 was merged locally into `main` without a pull request (merge commit
  `efb67b8`) and pushed with the branch. M4 starts next on its own branch.
- Remote history note: `origin/main` had already merged the M1 pull request
  (#1) before the local merge, so the local branch was synchronized with it
  before pushing. No content conflicts occurred.
- M4 was merged locally into `main` without a pull request (merge commit
  `de12b07`) and pushed with its branch, following the M3 pattern.
- M5 was merged into `main` via GitHub pull request #2 (merge commit
  `25b0696`); the local merge commit had an identical tree and was replaced
  by the remote PR merge. Decisions recorded during M5: Jolpica for
  classification facts; deterministic Arabic template recap (no model/API
  key), chosen over a Gemini free-tier integration.
- M6 was merged locally into `main` (`1cf7d1c`) and pushed. Deployment
  decision: **Vercel free Hobby**. Remaining step is the owner's: connect
  `mohandamged70m/WallLap` in the Vercel dashboard with Root Directory
  `web/`, deploy, then set `NEXT_PUBLIC_SITE_URL` to the assigned domain and
  redeploy. The pipeline package is not needed at deploy time; committed
  `data/` JSON is read at build. Send the live URL back to record it in the
  README and test on a phone.
- The homepage, `/duel/2024-monaco-q`, and `/race/2024-monaco-q` now load real
  generated data, including track map, delta chart, linked scrubbing, race
  classification, and the Arabic recap.

## What works

- Valid-lap selection across Q1–Q3 with deleted/pit/accuracy checks
  (`pipeline/src/source.ts`).
- 5 m resampling, linear continuous channels, nearest gear/brake, delta and
  sanity guard (`pipeline/src/processing.ts`).
- 25 equal-distance mini-sectors; absolute `gap`, `winner` `"A"`/`"B"`/`null`,
  neutral under 0.005 s (`computeMiniSectors` in `processing.ts`).
- Versioned strict Zod contracts (`schemaVersion: 1`) for the duel and session
  index in `pipeline/src/contract.ts`, mirrored in `web/lib/contract.ts`. The
  pipeline validates before each atomic write.
- `process` upserts `data/index.json` deterministically, keeps sessions sorted,
  and refuses to overwrite a corrupt index (`pipeline/src/session-index.ts`).
- Generated data includes session, drivers (code, team, lap, segment, lap time,
  compound), distance, channels, delta, track x/y, mini-sectors, and official
  sector times (`data/2024/monaco/duel/NOR-VER-Q.json`).
- Atomic, idempotent storage (`pipeline/src/storage.ts`); `.gitattributes`
  keeps generated JSON at LF so a second run reports `Unchanged`.
- Website data loading validates both files, rejects paths outside `data/`,
  checks that the index and duel agree about the drivers, and shows a recovery
  message for missing, corrupt, or mismatched data (`web/lib/data.ts`).
- Homepage session list (`/`), session navigation, driver pickers, lap times,
  official gap, and speed/throttle/brake/gear charts (`web/app`,
  `web/components`). Charts are LTR, label their axes, use solid/dashed lines as
  well as color, and provide sampled data tables in `<details>`.
- SVG track map colored by mini-sector winner (solid/dashed/gray-dotted, gap
  opacity, winner+gap table), delta chart re-signed to the displayed order
  with a zero line, and an official sector table (`TrackMap`, `DeltaChart`,
  `OfficialSectors` in `web/components/comparison.tsx`).
- One shared scrub state (`scrubIndex`) drives pointer/touch scrubbing on the
  map and every chart plus a keyboard range slider; marker, cursors, active
  sector, and readout stay synchronized (`scrubHandler` in
  `comparison.tsx`; geometry in `web/lib/chart.ts`).
- Race classification facts fetched from Jolpica (free, no key), cached,
  validated, and normalized to `data/2024/monaco/race/result.json`
  (`pipeline/src/results.ts`); the shared fetcher retries transient
  403/429/5xx responses with backoff.
- Facts-only Arabic template recap (`data/2024/monaco/race/recap_ar.json`,
  159 words, 3 paragraphs) from a fixed name dictionary, with every name and
  number validated against the facts (`pipeline/src/arabic-names.ts`,
  `pipeline/src/recap.ts`). No model service or API key.
- `/race/[slug]` result page: LTR classification table plus RTL Arabic recap,
  linked from the duel page (`web/app/race`, `web/components/race-result.tsx`).
- M6 polish: per-page metadata titles/descriptions, Open Graph/Twitter cards
  with a generated 1200x630 preview (`web/app/opengraph-image.tsx`),
  sequential heading order (Lighthouse accessibility 100 on all pages), and a
  real screenshot in `docs/assets/`.
- Post-M6 premium redesign (on `feat/premium-ui-redesign`): carbon-black
  broadcast system — broadcaster red for the first displayed driver, silver
  dashed for the second, square corners, hairline-ruled flat sections,
  condensed display type, mono numerals, custom square scrubber thumb, and a
  winner-highlighted classification table. All interactive hooks, tests, and
  Lighthouse 100s preserved; contrast re-measured (accent text 5.6:1, muted
  7.9:1+).
- Shared dark tokens, responsive layout, visible focus, a skip link, and
  reduced-motion handling (`web/app/globals.css`).

## Verified snapshot (2026-12-11)

Commands were run with `npm.cmd` because this Windows shell blocks `npm.ps1`;
Node 24.21.0, npm 12.2.1.

- Pipeline `npm test`: 44 tests passed in 7 files.
- Pipeline `npm run lint` / `npm run typecheck`: passed.
- Web `npm test`: 42 tests passed in 6 files.
- Web `npm run lint` / `npm run typecheck` / `npm run build`: passed. `/` and
  `/duel/2024-monaco-q` are prerendered; unknown slugs return 404.
- Browser check (production build, real Chromium): slider, chart pointer, and
  track-map pointer all move one shared marker — cursors on all five charts,
  track marker, active mini-sector, and text readout stay in sync; no console
  errors.
- `npm run process` (existing local cache, no fresh network fetch): NOR Q3 lap
  26 (70.542 s), VER Q3 lap 24 (70.567 s), 657 points, 25 mini-sectors (5
  neutral). Final telemetry delta -0.029 s vs official +0.025 s = 0.054 s error,
  below the 0.1 s limit.
- Duel size: 185,373 bytes, 52,747 bytes gzip at zlib level 9. A second run
  reported `Unchanged` for both the duel and the index.
- Rendered production duel page: 244,485 bytes, 82,455 bytes gzip, including
  the track-map paths, sampled tables, and serialized client props. Rendered
  race page: 30,515 bytes, 6,204 bytes gzip; browser-verified RTL recap with
  20 classification rows and no console errors.
- Lighthouse (production build, desktop form factor; performance not
  emulated by the tool): home, duel, and race pages all score 100
  accessibility / 100 best-practices / 100 SEO after the M6 heading-order fix.
- Contrast measured from tokens: primary 15.5:1, muted 9.7:1, blue 9.2:1,
  amber 7.3:1 on their backgrounds (all ≥ AA for normal text).
- `npm audit` re-run in M6: 0 vulnerabilities in both packages.
- Not yet measured: Lighthouse performance, mobile form factor, deployed
  behavior, cold-cache network run.

## Contracts v1

**Duel:** `schemaVersion` (literal 1), `session`, `stepMeters`, `drivers.A/B`,
`distance`, `channels.A/B`, `delta`, `track.{x,y}`, `miniSectors[]`,
`officialSectors.A/B`. All arrays must match the distance length; mini-sectors
must start at 0, stay contiguous, and end at the final distance; official
sectors must sum to the lap time within 0.01 s.

**Index:** `schemaVersion` (literal 1) and sorted `sessions[]`. Each entry has
`year`, `event` (lowercase slug), `eventName`, `type` (uppercase), `sessionName`,
two `drivers`, and a `duelPath` inside `data/`. Duplicate sessions, duplicate
paths, duplicate drivers, unsafe slugs, and traversal paths are rejected.

Both schemas are strict, so an unmirrored new field fails a test on each side.

## Known limitations and risks

- The shared grid ends at the shorter telemetry distance. The final delta can
  flip sign versus the official lap delta (currently -0.029 vs +0.025 s). The
  0.1 s guard passes, but do not over-interpret the last part of the lap.
- The comparison view supports exactly two drivers per session. The index
  contract allows more, but `loadDuel` rejects anything other than two until the
  UI handles all pairs.
- Team colors are not built; the map and charts use first/second display
  colors with line-style and text cues. The chart Y/X labels shrink on very
  narrow screens; the sampled tables remain readable alternatives.
- The website copy of both contracts is duplicated in `web/lib/contract.ts`.
  Tests catch drift against the generated files, but there is no shared package.
- `"use cache"` gives build-time data a 15-minute revalidation window. If data is
  regenerated while a dev/production server is running, restart or rebuild to be
  certain the new file is used.
- The pipeline writes the duel and then the index. If the index write fails, a
  valid but unlisted duel remains; the next run repairs it. There is no
  cross-file transaction.
- TracingInsights is unofficial and may change; the cache is ignored and
  validated, but a fresh network run was not performed in this session.
- Team colors are not in the source payload, so no colors were invented. A
  documented team-color mapping and contrast check are still needed before any
  team-color work.
- `result.json` and `recap_ar.json` exist under
  `data/2024/monaco/race/`; `meta.json` still does not exist.
- Jolpica intermittently returned 403s during M5 development. The pipeline
  retries transient failures with backoff and caches successes, but a cold
  run can still fail if Jolpica keeps rejecting requests; rerun `process`.
- The Word documents in `docs/` still describe Python/Fast-F1, Colab, and a
  Gemini-in-CI setup. The implemented direction is TypeScript/Node +
  TracingInsights; treat the Word docs as historical except for business rules.
- No `engines` field or `.nvmrc` pins Node; README records Node 24/npm 12 as the
  exercised environment.
- `main` is the integration branch. Keep both gate suites green before merging
  further work.

## Suggested next steps

1. **Deploy on Vercel (owner action):** connect the repo with Root Directory
   `web/`, deploy the default Next.js build, set `NEXT_PUBLIC_SITE_URL` to
   the assigned domain, redeploy, then test on a phone. M6 code is landed on
   `main`.
2. **Decide the team-color mapping** with contrast checks; never rely on color
   alone.
3. **Add a second prepared session** to prove the index and picker shapes beyond
   one event.
4. **Verify a cold-cache network run** and record the real source-to-output
   behavior without the local cache.
5. **M5 is landed** via PR #2. **M6 is landed** via local merge `1cf7d1c`;
   deployment on Vercel is the only remaining step.

## Where to look

- `README.md` — product, commands, verification snapshot, decisions.
- `docs/milestones.md` — milestone status and acceptance criteria.
- `docs/planning.md` — scope, architecture, rules.
- `pipeline/src/contract.ts` — canonical duel and index schemas.
- `pipeline/src/process.ts` — end-to-end generation.
- `pipeline/src/session-index.ts` — index upsert and corruption guard.
- `pipeline/src/source.ts` — source schemas and lap selection.
- `pipeline/src/processing.ts` — grid, resampling, delta, mini-sectors.
- `web/lib/data.ts` — validated loaders and error messages.
- `web/lib/chart.ts` — SVG geometry and sampled rows.
- `web/components/comparison.tsx` — driver pickers and charts.
- `web/app/duel/[slug]/page.tsx` — prerendered duel route.
- `.claude/skills/*/SKILL.md` — area-specific playbooks.
