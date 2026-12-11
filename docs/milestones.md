# F1 Lap Duel milestones

This file tracks delivery status and acceptance criteria. The original Word
documents include Python/Fast-F1 tasks; those tasks are replaced by the
approved TypeScript/Node and TracingInsights direction. No week-by-week dates
are promised.

## Status

| Work | Status | Notes |
| --- | --- | --- |
| Setup Stages 0-7 | Complete | Repository, project guidance, skills, pipeline and web scaffolds, and package quality gates are in place. |
| M0 - Foundation | Complete | Completed using the approved Node/TypeScript stack, not Colab or Python. |
| M1 - Pipeline core | Complete | One deterministic Monaco qualifying duel is generated and checked. |
| M2 - Contract and mini-sectors | Complete | Versioned contract, mini-sectors, track coordinates, and output validation are in place. |
| M3 - Frontend core | Complete | The site lists prepared sessions, validates published data, and renders lap times plus four telemetry charts. |
| M4 - Track map and linked interaction | Complete | SVG mini-sector track map, delta chart, official sector table, and one shared scrub state across map and charts. |
| M5 - Race recap and result page | Complete | Jolpica classification facts, validated result file, facts-only Arabic template recap, and RTL result page. |
| M6 - Polish and launch | Complete; Vercel deployment pending owner repo connection | Lighthouse 100/100/100 on all pages, contrast measured, metadata/social preview added; Vercel chosen. |

## Setup Stages 0-7 - Complete

- Confirmed the local Node.js/npm environment and created the project structure.
- Added repository instructions, the detailed README, and project skill guides.
- Created the TypeScript/Node pipeline with source probing and fixture tests.
- Created the Next.js web scaffold and its unofficial-project disclaimer.
- Added lint, typecheck, and test commands to both packages.

The web page is still a placeholder; completing its scaffold did not complete
the frontend milestones.

## M0 - Foundation - Complete

The initial repository, learning setup, and first pipeline probe are in place.
The originally suggested Python, Pandas, Colab, and Fast-F1 work was replaced by
the project's approved Node.js, TypeScript, and TracingInsights workflow.

## M1 - Pipeline core - Complete

Implemented on branch `feat/m1-pipeline-core`, commit `98e7761`.

- Select each driver's fastest valid qualifying lap across Q1-Q3.
- Resample continuous telemetry and nearest-sample gear/brake on a shared
  5-meter grid ending at the shorter lap.
- Calculate delta as driver B time minus driver A time.
- Reject output when the final delta differs from the official lap-time
  difference by more than 0.1 seconds.
- Cache validated source JSON locally, ignore the cache, and write project data
  atomically and idempotently.
- Add offline tests for lap selection, schema shape, resampling, delta, and
  atomic storage.
- Generate `data/2024/monaco/duel/NOR-VER-Q.json`.

**Verified result:** NOR Q3 lap 26 (70.542 s), VER Q3 lap 24 (70.567 s), 657
resampled points, and 0.054 s final-delta error against the 0.1 s limit. The
file is 147,945 bytes uncompressed and 40,507 bytes gzip-compressed. A repeated
run left the file unchanged.

**Not included in M1:** the full website contract, track coordinates,
mini-sectors, official sector results, session index, and website data loading.
The generated file is an intermediate, not a finished website data file.

## M2 - Contract and mini-sectors - Complete

Implemented on branch `feat/m2-contract-minisectors`.

- Added a versioned Zod duel contract (`schemaVersion: 1`) in
  `pipeline/src/contract.ts`, mirrored in `web/lib/contract.ts`. The pipeline
  validates the complete object before the atomic write.
- The generated file now includes `track` (resampled x/y), 25 equal-distance
  `miniSectors` with a winner and an absolute gap, `officialSectors`, and the
  source-verified `team` strings.
- Mini-sector rule: equal-distance segments, lower elapsed time wins, and a gap
  under 0.005 seconds is neutral. Five of the 25 segments are neutral for the
  current duel.
- The source schema now validates `s1`-`s3` and `team`, and reports a clear
  error when the fastest valid lap has no official sector times.
- Team colors are not present in the TracingInsights payload, so no color was
  invented; team color selection remains a UI decision that needs an approved
  mapping and a contrast check.
- The session index was deferred at M2 and is implemented in M3; see below.
- Tests: 26 pipeline tests in 4 files and 4 web tests in 2 files, including
  validation of the generated file against the website schema and a strict
  unknown-field check that fails when the two schemas drift.
- Regenerated `data/2024/monaco/duel/NOR-VER-Q.json`: 185,373 bytes,
  52,747 bytes gzip at zlib level 9, 657 points, 25 mini-sectors.
- **Known limitation:** the shared grid ends at the shorter telemetry distance,
  so the final telemetry delta (-0.029 s) can differ in sign from the official
  lap-time delta (+0.025 s). The 0.054 s difference still passes the 0.1 s
  guard, but the end-of-lap position should not be over-interpreted.

### Acceptance criteria

- Define and document the versioned duel JSON shape, including `schemaVersion`,
  session and driver metadata, aligned distance/channel arrays, delta, track
  coordinates, mini-sectors, and verified official sector times.
- Add a typed Zod schema and validate data before atomic publication. The web
  package must validate the same contract when it loads data.
- Compute 25 equal-distance mini-sectors by default. Record each segment's
  winner and time gap; treat a gap under 0.005 seconds as neutral.
- Use verified team/color data if included; handle same-team colors without
  relying on color alone to explain a result.
- Produce a session index only after the published-file shape and selection
  rules are agreed.
- Add focused offline tests for the contract and mini-sector edge cases.
- Measure generated output and keep each comparison near the PRD target of
  150 KiB compressed or less.
- Preserve deterministic, atomic, idempotent output and leave existing valid
  data untouched if processing or validation fails.

The execution-plan document proposes a manually triggered GitHub Action and
three initial sessions. The event/session set must be verified before choosing
it, and any workflow that commits or pushes generated data requires explicit
approval. Neither automation nor additional sessions are implemented yet.

## M3 - Frontend core - Complete

Implemented on branch `feat/m3-frontend-core`.

- Added a strict, versioned session-index contract in
  `pipeline/src/contract.ts` with the same mirror in `web/lib/contract.ts`.
  Duplicate sessions, duplicate drivers, and duel paths outside `data/` are
  rejected.
- `process` now upserts `data/index.json` after writing the validated duel. It
  refuses to overwrite a corrupt index, keeps entries sorted, and reports
  `Unchanged` when the index is already current.
- The website loads only project-owned JSON. Missing files, invalid JSON, shape
  mismatches, and index/duel driver disagreements produce a visible recovery
  message instead of an empty page. Build-time reads use Next's `"use cache"`
  boundary so the routes remain prerenderable.
- The homepage lists prepared sessions from the index. `/duel/[slug]` renders
  lap times, the official gap, keyboard-accessible driver pickers, and four SVG
  charts (speed, throttle, brake, gear) with sampled data tables as text
  alternatives.
- Charts stay left-to-right, use solid and dashed lines in addition to color,
  and add no chart dependency. The delta chart, track map, and linked
  interaction remain for M4.
- The source extraction script confirms the displayed units: speed is km/h,
  throttle is 0-100, brake is a 0/1 flag, and gear is the gear number.
- Tests cover data loading and errors, chart geometry, session and comparison
  rendering, both contracts, and index upsert/idempotency.

**Verified result:** 35 pipeline tests in 5 files and 25 web tests in 5 files;
both packages pass lint and typecheck; `next build` passes with `/` and
`/duel/2024-monaco-q` prerendered. The generated duel remains 657 points and 25
mini-sectors (5 neutral), with the documented -0.029 s versus +0.025 s
end-of-lap difference.

**Not included in M3:** the delta chart, track map, linked chart/map
interaction, team colors, Arabic recap, and deployment.

## M4 - Track map and linked interaction - Complete

Implemented on branch `feat/m4-track-map`.

- Built a responsive SVG track map from the validated `track.x/y` coordinates,
  projecting all 657 samples into the viewBox with flipped Y and one path per
  mini-sector (`buildTrackMap` in `web/lib/chart.ts`).
- Mini-sectors are colored by the faster driver (solid blue for the first
  displayed driver, dashed amber for the second, gray dotted for level
  sectors), with opacity scaled by gap and the winner/gap also stated in a
  data table. Color is never the only explanation.
- Added the delta chart. The pipeline delta (`timeB - timeA`) is displayed
  relative to the chosen driver order, so a positive value always means the
  first displayed driver is ahead, including after a swap.
- Shared one scrub state across the track map, delta chart, and all four
  telemetry charts: pointer hover/drag on any chart or the map, plus a
  keyboard-accessible range slider with a text readout naming the distance,
  delta standing, and active mini-sector. Touch dragging works with vertical
  page scroll preserved (`touch-action: pan-y`).
- Added the official sector table (S1/S2/S3 and lap total per driver) from the
  validated `officialSectors` data.
- All new geometry is pure and unit-tested: track projection, segment paths,
  nearest-sample/sector lookup, symmetric delta domain, and delta formatting.

**Verified result:** 32 web tests in 5 files; lint and typecheck pass; `next
build` passes with `/` and `/duel/2024-monaco-q` prerendered. The rendered
duel page was checked in a real browser: slider, chart pointer, and map
pointer all move one shared marker (cursors on all five charts, track marker,
active sector highlight, readout), with no console errors. Rendered page:
244,031 bytes, 82,230 bytes gzip.

**Not included in M4:** team colors (still using first/second display
colors), the Arabic recap and race result page (M5), deployment and
Lighthouse measurements (M6).

## M5 - Race recap and result page - Complete

Implemented on branch `feat/m5-recap-result`.

- Verified the public race-result sources before building. TracingInsights
  publishes Race laps/telemetry but no classification; deriving finishing
  order from laps would be fragile (lapped cars, lap-0 retirements). The
  pipeline therefore reads classification facts from the free Jolpica
  Ergast-compatible API (no key), caches responses like other sources, and
  validates/normalizes them into a strict result contract
  (`pipeline/src/results.ts`). Gaps are parsed only for finishers; the
  winner's total time and raw status strings are preserved.
- `process` now also writes `data/2024/monaco/race/result.json` (20 entries
  for Monaco 2024: Leclerc won from pole, four retirements) after the duel
  and index, using the same atomic writes.
- The Arabic recap is generated once in the pipeline from those facts only,
  using a fixed repository-owned name dictionary
  (`pipeline/src/arabic-names.ts`; missing entries are hard errors).
- Generation decision: the project owner chose a deterministic facts-based
  Arabic template (`generator: "template"`, `templateVersion: 1`) instead of
  a model service. No API key, account, or paid service is involved. Every
  number and name in the output is validated against the facts and
  dictionary (`validateRecap`); unsupported content fails the run instead of
  being published. The generated Monaco recap is 159 words in three
  paragraphs.
- The website adds `/race/[slug]`: the full classification table (LTR) and
  the Arabic recap in an RTL `lang="ar"` block, linked from the duel page.
  Both files are validated by the mirrored web contracts, and path
  derivation from the duel path plus event agreement are checked at load.

**Verified result:** 44 pipeline tests in 7 files and 42 web tests in 6
files; both packages pass lint and typecheck; `npm run process` writes then
reports `Unchanged` for duel, index, result, and recap; `next build`
prerenders `/race/2024-monaco-q` (30,515 bytes, 6,204 bytes gzip). The race
page was checked in a real browser: 20 classification rows, RTL recap with
correctly embedded numbers, no console errors. Jolpica intermittently
returned 403 during development; the shared fetcher now retries transient
403/429/5xx responses with backoff, and caching makes later runs offline.

**Not included in M5:** model-generated prose (rejected by decision in
favor of the deterministic template), a second prepared event, deployment,
and Lighthouse measurements (M6).

## M6 - Polish and launch - Complete (Vercel deployment pending owner action)

Implemented on branch `feat/m6-polish-launch`. The code scope below is done
and measured; the hosting decision is presented to the project owner and can
only be executed with their hosting account.

- Responsive layouts, error/empty states, visible focus, skip link, and
  reduced-motion handling were already in place from M3/M4 and were rechecked
  in the browser during M6.
- Measured Lighthouse on the production build (desktop form factor; the
  browser tool does not run performance emulation): home 100 accessibility /
  100 best-practices / 100 SEO; duel and race pages initially 98 accessibility
  due to heading order, fixed by promoting chart/card headings from `h3` to
  `h2`, after which all three pages score 100/100/100 with no failures.
- Measured text contrast of the design tokens: primary text 15.5:1 (page) and
  14.1:1 (card), muted text 9.7:1 / 8.8:1, signal blue 9.2:1 / 8.4:1, signal
  amber 7.3:1 on cards — all above WCAG AA for normal text, most AAA. Charts
  and the track map never rely on color alone (line style, labels, tables).
- Added metadata: site title template, per-page titles/descriptions for duel
  and race routes via `generateMetadata`, Open Graph/Twitter cards, and a
  generated 1200x630 social preview image (`app/opengraph-image.tsx`).
  `NEXT_PUBLIC_SITE_URL` (documented in `.env.example`) sets absolute OG URLs
  once deployed; until then Next warns and falls back to localhost.
- Ran the full gates in both packages (lint, typecheck, tests) and a fresh
  `npm audit`: 0 vulnerabilities in pipeline and web.
- Added a real production screenshot to the README (`docs/assets/`).
- Deployment decision (owner, M6 completion): **Vercel free Hobby** — native
  Next.js support for Cache Components/PPR with no code changes. Remaining
  owner steps: connect `mohandamged70m/WallLap` in the Vercel dashboard with
  Root Directory `web/` (the repo-root `data/` JSON is read at build, so the
  full repo clone is required), deploy, set `NEXT_PUBLIC_SITE_URL` to the
  assigned domain, redeploy, and test on a phone. The agent cannot access the
  owner's hosting account.

## Definition of done for each milestone

- The milestone's acceptance criteria are met without implementing later
  milestone work.
- Relevant lint, typecheck, and tests pass; tests do not depend on network
  access.
- Generated data passes its schema and size checks, where applicable.
- Documentation and run instructions reflect the actual implementation.
- No secrets, ignored caches, or partial output are included.
- Results and limitations are reported, then work pauses for approval before
  the next milestone.
