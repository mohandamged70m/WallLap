# F1 Lap Duel

**Compare two Formula 1 drivers' fastest valid laps and see where the gap changes around the circuit.**

> **Unofficial project. Not affiliated with Formula 1.** This is an independent fan and portfolio project. It does not use official Formula 1 logos or assets.

Repository: [mohandamged70m/WallLap](https://github.com/mohandamged70m/WallLap)
Live demo: deployment chosen (Vercel free Hobby) — pending connecting this repo in the Vercel dashboard with Root Directory `web/`, then setting `NEXT_PUBLIC_SITE_URL` to the assigned domain so social-preview URLs resolve absolutely. The URL will be recorded here once live.

![F1 Lap Duel comparison page: NOR vs VER at the 2024 Monaco Grand Prix qualifying, lap times 1:10.542 and 1:10.567](docs/assets/duel-comparison.jpg)

## Project status

This repository now has a working pipeline and comparison view. The TypeScript pipeline selects valid qualifying laps, resamples telemetry, computes delta time and 25 mini-sectors, validates the versioned duel and session-index contracts, checks the final delta against official lap times, and writes project-owned JSON. The Next.js site reads only that JSON: it lists prepared sessions and renders lap times, driver pickers, a mini-sector track map, a delta chart, official sector times, and speed/throttle/brake/gear charts with sampled data tables. One shared scrub marker links the map and every chart.

| Area | Status |
| --- | --- |
| Pipeline source probe | Runs for 2024 Monaco Grand Prix qualifying, drivers NOR and VER |
| Pipeline core | M4 implemented: versioned contracts, track coordinates, mini-sectors, official sectors, session index, and pre-publish validation |
| Pipeline tests | 44 fixture-based tests across lap selection, resampling, delta, mini-sectors, contracts, index updates, race results, recap generation, and atomic writes |
| Generated project data | `data/index.json` plus one duel file at `data/2024/monaco/duel/NOR-VER-Q.json` |
| Website data loading | Validates the published index and duel; explains missing or invalid data with a recovery message |
| Comparison view | Session list, driver pickers, lap times, official gap, track map, delta chart, official sectors, and four SVG telemetry charts |
| Delta chart | Implemented: cumulative delta relative to the displayed driver order, with a zero line and sign legend |
| Mini-sector track map and linked scrubbing | Implemented: 25 colored sectors plus one shared marker across map and all charts |
| Race result page | Implemented: 20-entry classification from validated Jolpica facts |
| Arabic recap | Implemented: deterministic facts-only template (159 words for Monaco 2024), validated names/numbers, RTL block |
| Deployment | Not deployed yet; hosting decision pending owner input (site is deploy-ready) |
| Lighthouse (accessibility / best-practices / SEO) | 100 / 100 / 100 on home, duel, and race pages (desktop; performance not emulated by the tool) |

The Stage 5 `probe` remains an exploration command. The `process` command applies the documented valid-lap rules, resamples both telemetry sets, computes delta and mini-sectors, validates the full duel contract, writes the duel atomically, then upserts the session index. The site does not call TracingInsights at runtime.

## Product goal

Lap Duel is intended to help a fan understand who was faster and where, without requiring expert telemetry software. A user will choose a prepared session and two drivers, then see:

- The fastest valid lap for each driver.
- Speed, throttle, brake, and gear over lap distance.
- A delta-time line showing how the gap changes.
- An SVG circuit map colored by mini-sector winner, with a neutral treatment for ties.
- An Arabic race recap generated once from validated facts.
- A stable, shareable URL for a comparison.

Qualifying is the default duel session because it compares one-lap pace. The race session is intended for the race result and recap page. Live timing, accounts, payments, predictions, and replay are outside v1 scope.

## Current architecture

The intended design is a small, static-data pipeline: download public source files once, validate and process them, then have the site read only project-owned JSON.

```text
TracingInsights public JSON
        │
        │ one-time fetch and processing
        ▼
pipeline/  ── validated duel JSON ──►  data/ project-owned JSON
                                             │
                                             │ read and validate
                                             ▼
                                      web/ Next.js site
```

`pipeline/src/process.ts` writes the contract-validated duel file and the session index to `data/` using the configured 2024 Monaco qualifying session. Downloaded source JSON is cached in the ignored `pipeline/.cache/` directory. The web app loads and validates only the published index and duel files. The finished site must not call TracingInsights at runtime.

### Main folders

| Path | Purpose |
| --- | --- |
| `pipeline/` | TypeScript/Node source fetching and processing |
| `web/` | Next.js App Router website |
| `data/` | Project-owned generated JSON: the session index and one Monaco duel file |
| `docs/` | Product requirements, business rules, execution plan, and knowledge map |
| `.claude/skills/` | Focused project playbooks for engineering and design work |

## Data source and comparison rules

The pipeline uses public JSON published by TracingInsights. The tested path layout is:

```text
https://raw.githubusercontent.com/TracingInsights/<year>/main/<Event Name>/<Session>/<DRIVER>/laptimes.json
https://raw.githubusercontent.com/TracingInsights/<year>/main/<Event Name>/<Session>/<DRIVER>/<lap>_tel.json
```

For example, the current probe reads the 2024 Monaco Grand Prix qualifying data for NOR and VER. The website is designed to consume only the processed files produced by this project.

Race classification facts (finishing order, grid, laps, status, points, gaps, fastest laps) come from the free Jolpica Ergast-compatible API (`https://api.jolpi.ca/ergast/f1/<year>/<round>/results.json`, round resolved from the season list by race name). Responses are cached in the ignored pipeline cache and normalized into `data/<year>/<event>/race/result.json`. TracingInsights publishes no classification, and deriving one from lap files would be fragile for lapped cars and early retirements.

Observed source fields include:

- `laptimes.json`: arrays such as `time`, `lap`, `compound`, `s1`-`s3`, `del`, `pin`, `pout`, `iacc`, and `qs`. TracingInsights maps `iacc` from `IsAccurate`, `del` from `Deleted`, and `pin`/`pout` from pit-in/out times.
- `<lap>_tel.json`: `tel.time`, `speed`, `throttle`, `brake`, `gear`, `distance`, `x`, and `y`. The source extraction script converts speed from km/h to m/s for acceleration work, so the stored `speed` is km/h; `throttle` is 0-100, `brake` is a 0/1 flag, and `gear` is the gear number.
- Missing values may appear as the string `"None"`; that is missing data, not a numeric value.

Source data is untrusted input. The completed pipeline and website will validate their respective boundaries and report shape mismatches instead of silently inventing or substituting values.

The documented comparison rules for the completed pipeline are:

1. Use the fastest valid lap across qualifying rounds Q1, Q2, and Q3.
2. A valid lap must have a time, not be deleted, have no pit-in or pit-out time, and be flagged accurate by timing data.
3. Resample both laps on a shared 5-meter distance grid, ending at the shorter lap. Interpolate continuous channels and use nearest values for gear and brake.
4. Compute `delta = time_B - time_A`. Positive means driver B is behind driver A.
5. Split the circuit into 25 equal-distance mini-sectors by default. A segment gap under 0.005 seconds is neutral.
6. Validate the output before publishing it atomically; never publish partial data.

The `process` command implements all six rules. The mini-sector `gap` is the absolute elapsed-time difference; `winner` carries the direction and `null` marks a neutral segment. The same run upserts the session entry into `data/index.json`, so prepared sessions can be listed without scanning the filesystem at request time.

## Local setup

Requirements: Node.js, npm, and Git. The project was initially exercised with Node.js 24 and npm 12 on Windows; other environments have not yet been verified.

Clone the repository:

```bash
git clone https://github.com/mohandamged70m/WallLap.git
cd WallLap
```

Install and test the pipeline:

```bash
cd pipeline
npm ci
npm run lint
npm run typecheck
npm test
```

Run the probe separately when you want to check the live TracingInsights source. This command needs network access and uses the event and drivers configured in `src/config.ts`:

```bash
npm run probe
```

Generate the configured project-owned duel JSON. This command uses network access on the first run, caches validated source JSON in `pipeline/.cache/`, and writes the result under `data/`:

```bash
npm run process
```

The current configured output is `data/2024/monaco/duel/NOR-VER-Q.json`. Remove the ignored `pipeline/.cache/` directory if you need to fetch the source files again.

Run the website in a second terminal:

```bash
cd web
npm ci
npm run lint
npm run typecheck
npm test
npm run dev
```

Open `http://localhost:3000`. The homepage lists the prepared sessions; open the Monaco comparison to see the driver pickers and telemetry charts. Run the pipeline first when `data/index.json` is missing.

## Available checks

Run package commands from that package's directory. There is no root-level workspace or monorepo tooling.

| Package | Command | What it does |
| --- | --- | --- |
| `pipeline/` | `npm run lint` | Checks pipeline source and tests with ESLint and TypeScript-ESLint recommended rules |
| `pipeline/` | `npm run typecheck` | Type-checks pipeline source and tests without emitting files |
| `pipeline/` | `npm test` | Runs Vitest tests; tests use local fixtures and do not fetch the network |
| `pipeline/` | `npm run probe` | Fetches the configured live source data and prints a probe summary |
| `pipeline/` | `npm run process` | Processes the configured qualifying duel and atomically writes project-owned JSON |
| `web/` | `npm run lint` | Runs ESLint |
| `web/` | `npm run typecheck` | Runs the TypeScript compiler without emitting files |
| `web/` | `npm test` | Runs Vitest tests for data loading, chart geometry, session listing, comparison rendering, and both generated-data contracts |
| `web/` | `npm run dev` | Starts the Next.js development server |
| `web/` | `npm run build` | Creates a production build |

Both packages provide `lint`, `typecheck`, and `test` scripts. The pipeline uses TypeScript 6.0.3 to stay within the declared support range of TypeScript-ESLint. `web` also provides `npm start` for a built production server.

### Verification snapshot

Checks run during M6 unless noted, using the existing local source cache rather than a fresh network fetch (the first M5 run fetched Jolpica season and results responses, which are now cached):

- Pipeline `npm run lint`: passed.
- Pipeline `npm run typecheck`: passed.
- Pipeline `npm test`: 44 tests passed across 7 test files.
- Web `npm run lint`: passed.
- Web `npm run typecheck`: passed.
- Web `npm test`: 42 tests passed across 6 files; they cover the contracts (duel, index, result, recap), data loading, session listing, chart and track geometry, and the comparison and race-result markup.
- Web `npm run build`: passed. `/` and `/duel/2024-monaco-q` are prerendered; `/duel/[slug]` has a static shell and a dynamic fallback that calls `notFound()` for unknown sessions.
- Pipeline `npm run process`: selected NOR Q3 lap 26 (70.542 s) and VER Q3 lap 24 (70.567 s), resampled 657 points, produced 25 mini-sectors (5 neutral), and reported a final telemetry delta of -0.029 s against an official +0.025 s (0.054 s error, below the 0.1 s limit). It wrote `data/2024/monaco/duel/NOR-VER-Q.json`, then `data/index.json`, then the race result (`data/2024/monaco/race/result.json`, winner LEC) and the Arabic recap (`recap_ar.json`). A second run reported `Unchanged` for all four files.
- Duel JSON size: 185,373 bytes uncompressed and 52,747 bytes gzip at zlib level 9, within the 150 KiB compressed target. A second run reported `Unchanged` for both files.
- Browser check (production build): the range slider, chart pointer, and track-map pointer all move one shared marker across the map, delta chart, and four telemetry charts, with the active mini-sector highlighted and no console errors. Rendered duel page: 244,485 bytes, 82,455 bytes gzip. The race page (`/race/2024-monaco-q`, 30,515 bytes / 6,204 bytes gzip) shows all 20 classification rows and the Arabic recap in a computed RTL block with numbers embedded correctly.
- Lighthouse (production build, desktop form factor; performance is not emulated by the measuring tool): home, duel, and race pages all score 100 accessibility / 100 best-practices / 100 SEO after fixing a heading-order issue on the duel and race pages. Per-page titles now use the site template (for example, "NOR vs VER — 2024 Monaco Grand Prix Qualifying | F1 Lap Duel"), and `/opengraph-image` serves a generated 1200x630 PNG.
- Text contrast measured from the design tokens: primary text 15.5:1 on the page background, muted text 9.7:1, signal blue 9.2:1, signal amber 7.3:1 on cards — all above WCAG AA for normal text.
- `npm audit` re-run in M6: 0 vulnerabilities in both `pipeline/` and `web/`. This is a point-in-time result, not a guarantee about future installs.

The final-delta sign can flip when the two telemetry sets stop a few meters apart; the 0.1 s guard tolerates it, but the very end of the lap should not be over-interpreted. Lighthouse performance and accessibility scores have not been measured.

## Design and engineering decisions

### Compute once, serve project-owned data

Formula 1 sessions are historical data, so the intended pipeline fetches and processes them ahead of time. This avoids a live dependency on the source provider when a visitor opens the site and keeps the production website lightweight.

### Use a shared distance grid

Two cars' telemetry samples do not necessarily occur at the same distances. Resampling onto the same grid makes channel and delta comparisons meaningful. The pipeline uses the documented 5-meter interval and stops at the shorter lap distance; the generated file currently has 657 aligned points.

### Keep mini-sector meaning explicit

`miniSectors` stores equal-distance segments with `start`, `end`, `winner` (`"A"`, `"B"`, or `null` for a tie), and an absolute `gap` in seconds. The winner carries the direction, so the UI can scale color intensity from a non-negative gap without inferring a sign.

### Draw charts with the existing stack

M3/M4 use inline SVG paths, native selects, a native range slider, and sampled `<details>` data tables instead of adding a chart package. This keeps the $0 budget and avoids a hydration-heavy dependency. Charts are labelled, keep a left-to-right direction, distinguish drivers with line style as well as color, and share one scrub state so the map marker, chart cursors, and readout always describe the same distance. The displayed delta is re-signed to the chosen driver order, so "positive" always means the first displayed driver is ahead.

### Keep tests offline

Network requests belong in the exploratory probe or the pipeline run, not unit tests. Tests should use small fixtures so they are repeatable and do not fail when a source URL is unavailable.

### Validate the recap

The Arabic recap receives validated race facts only. Names come from a fixed repository dictionary and every number is checked against the facts before anything is published; generation happens in the pipeline, not on page visits. The project owner chose a deterministic template generator over a model service for M5 (see below), so no API key is involved.

### Take classification facts from Jolpica

TracingInsights is the telemetry source, but it publishes no race classification. Deriving finishing order from `session_laptimes.json` would be fragile for lapped cars and lap-0 retirements, so classification facts come from the free Jolpica Ergast-compatible API (no key), are cached like other sources, and are normalized into the strict result contract. Jolpica intermittently returned 403s during development; the shared fetcher retries transient 403/429/5xx responses with backoff.

### Measure before claiming

The target is a fast mobile experience and roughly 150 KB compressed per comparison file. The current duel file is 52,747 bytes gzip, the rendered duel page is 82,455 bytes gzip, and the race page is 6,204 bytes gzip. Lighthouse accessibility/best-practices/SEO measure 100 on all pages (M6); performance emulation and broader data coverage are still unmeasured.

## Arabic recap and secrets

The recap is implemented as a deterministic facts-based template in the pipeline (`generator: "template"`, `templateVersion: 1`):

- Facts come only from the validated classification (`result.json`).
- Driver, constructor, and event names come from the fixed repository dictionary in `pipeline/src/arabic-names.ts`; a missing name fails the run instead of inventing a transliteration.
- Output is three paragraphs targeting 120-180 words (Monaco 2024: 159 words), neutral Modern Standard Arabic, with no causes or speculation.
- Every number and name is validated against the facts before publishing; unsupported content fails the pipeline run.
- The generated `recap_ar.json` is stored next to the result file and rendered in an RTL block; charts remain LTR.

A model-generated variant was considered for M5 and deliberately not adopted: Gemini's free tier exists but needs an account/API key and has limited rates. No paid service, account, or API key is part of the project, and `.env.example` needs no secret values. Any future provider still requires approval and current-terms verification before use.

## Roadmap

The v1 roadmap follows the project execution plan:

1. **Pipeline core (M1):** complete; selects valid laps, resamples telemetry, computes delta, checks the lap-time difference, and writes one duel JSON file.
2. **Mini-sectors and contract (M2):** complete; versioned schema, track coordinates, mini-sector results, official sectors, output validation, and website schema mirror.
3. **Frontend core (M3):** complete; the site lists prepared sessions, validates the published index and duel, offers driver pickers, and renders lap times plus speed/throttle/brake/gear charts.
4. **Track map and linked interaction (M4):** complete; SVG track colored by mini-sector, delta chart, official sector table, and one shared scrub marker across map and charts.
5. **Recap and result page (M5):** complete; Jolpica classification facts, validated result file, facts-only Arabic template recap, and RTL result page.
6. **Polish and launch (M6):** code complete; Lighthouse 100/100/100 on all pages, contrast measured, metadata and social preview added, fresh audits clean. Remaining: the owner hosting/deployment decision, then on-phone testing of the deployed site.

Ideas outside v1, such as Race Replay or Strategy Explorer, belong in `docs/v2-ideas.md` and require approval before implementation.

## Project documents

- [Project plan](./docs/planning.md)
- [Milestones and acceptance criteria](./docs/milestones.md)
- [Version 2 ideas](./docs/v2-ideas.md)
- [Overview and PRD](./docs/01-Overview-and-PRD.docx)
- [Business Logic and Data Contract](./docs/02-Business-Logic-and-Data-Contract.docx)
- [Execution Plan and Starter Checklist](./docs/03-Execution-Plan-and-Starter-Checklist.docx)
- [Knowledge Map and Portfolio Plan](./docs/04-Knowledge-Map-and-Portfolio-Plan.docx)

The Word documents contain some earlier Python/Fast-F1 planning. The current project direction is TypeScript on Node using TracingInsights public JSON; do not add Python or Fast-F1.

## Credits and disclaimer

Data source: public JSON files published by **TracingInsights**. This project is unofficial, independently made, and **not affiliated with Formula 1**. It uses no official Formula 1 logos or assets.
