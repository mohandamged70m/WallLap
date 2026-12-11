# F1 Lap Duel

**Compare two Formula 1 drivers' fastest valid laps and see where the gap changes around the circuit.**

> **Unofficial project. Not affiliated with Formula 1.** This is an independent fan and portfolio project. It does not use official Formula 1 logos or assets.

Repository: [mohandamged70m/WallLap](https://github.com/mohandamged70m/WallLap)
Live demo: not deployed yet.

Screenshot: not included yet; the current web page is a placeholder.

## Project status

This repository is an early, working scaffold. The website currently shows a responsive placeholder homepage. The TypeScript pipeline now selects valid qualifying laps, resamples telemetry, computes delta time, checks the final delta against official lap times, and writes one project-owned duel JSON file.

| Area | Status |
| --- | --- |
| Pipeline source probe | Runs for 2024 Monaco Grand Prix qualifying, drivers NOR and VER |
| Pipeline core | M1 implemented; full contract validation and mini-sectors remain for M2 |
| Pipeline tests | 11 fixture-based tests across lap selection, resampling, delta, and atomic writes |
| Generated project data | One M1 duel file at `data/2024/monaco/duel/NOR-VER-Q.json` |
| Web app | Next.js placeholder homepage with project title and disclaimer |
| Telemetry and delta charts | Planned; not implemented |
| Mini-sector track map and linked hover | Planned; not implemented |
| Arabic recap and race results | Planned; not implemented |
| Deployment and Lighthouse measurements | Not set up or measured |

The Stage 5 `probe` remains an exploration command. The M1 `process` command applies the documented valid-lap rules, resamples both telemetry sets, computes and checks delta, then atomically writes the configured duel JSON. The output is not yet a complete data contract: track coordinates, mini-sectors, official sector results, session indexing, and full output-schema validation remain for later milestones.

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
pipeline/  ───── M1 duel output ─────►  data/ project-owned JSON
                                             │
                                             │ read and validate
                                             ▼
                                      web/ Next.js site
```

`pipeline/src/process.ts` writes the first duel file to `data/` using the configured 2024 Monaco qualifying session. Downloaded source JSON is cached in the ignored `pipeline/.cache/` directory. The web app is still a placeholder and does not load session data. The finished site must not call TracingInsights at runtime.

### Main folders

| Path | Purpose |
| --- | --- |
| `pipeline/` | TypeScript/Node source fetching and processing |
| `web/` | Next.js App Router website |
| `data/` | Project-owned generated JSON; currently contains the M1 Monaco duel file |
| `docs/` | Product requirements, business rules, execution plan, and knowledge map |
| `.claude/skills/` | Focused project playbooks for engineering and design work |

## Data source and comparison rules

The pipeline uses public JSON published by TracingInsights. The tested path layout is:

```text
https://raw.githubusercontent.com/TracingInsights/<year>/main/<Event Name>/<Session>/<DRIVER>/laptimes.json
https://raw.githubusercontent.com/TracingInsights/<year>/main/<Event Name>/<Session>/<DRIVER>/<lap>_tel.json
```

For example, the current probe reads the 2024 Monaco Grand Prix qualifying data for NOR and VER. The website is designed to consume only the processed files produced by this project.

Observed source fields include:

- `laptimes.json`: arrays such as `time`, `lap`, `compound`, `s1`-`s3`, `del`, `pin`, `pout`, `iacc`, and `qs`. TracingInsights maps `iacc` from `IsAccurate`, `del` from `Deleted`, and `pin`/`pout` from pit-in/out times.
- `<lap>_tel.json`: `tel.time`, `speed`, `throttle`, `brake`, `gear`, `distance`, `x`, and `y`.
- Missing values may appear as the string `"None"`; that is missing data, not a numeric value.

Source data is untrusted input. The completed pipeline and website will validate their respective boundaries and report shape mismatches instead of silently inventing or substituting values.

The documented comparison rules for the completed pipeline are:

1. Use the fastest valid lap across qualifying rounds Q1, Q2, and Q3.
2. A valid lap must have a time, not be deleted, have no pit-in or pit-out time, and be flagged accurate by timing data.
3. Resample both laps on a shared 5-meter distance grid, ending at the shorter lap. Interpolate continuous channels and use nearest values for gear and brake.
4. Compute `delta = time_B - time_A`. Positive means driver B is behind driver A.
5. Split the circuit into 25 mini-sectors by default. A segment gap under 0.005 seconds is neutral.
6. Validate the output before publishing it atomically; never publish partial data.

The M1 process command implements rules 1-4 and the 0.1-second final-delta sanity check. Mini-sectors and full contract validation remain in M2.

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

Open `http://localhost:3000`. The current page is a placeholder, not a duel viewer.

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
| `web/` | `npm test` | Runs Vitest tests, including a server-rendered homepage check |
| `web/` | `npm run dev` | Starts the Next.js development server |

Both packages provide `lint`, `typecheck`, and `test` scripts. The pipeline uses TypeScript 6.0.3 to stay within the declared support range of TypeScript-ESLint. The web package also contains `npm run build` and `npm start`; these have not been verified yet.

### Verification snapshot

Checks run during Stage 7 and M1:

- Pipeline `npm run lint`: passed.
- Pipeline `npm run typecheck`: passed.
- Pipeline `npm test`: 11 tests passed across 3 test files.
- Web `npm run lint`: passed.
- Web `npm run typecheck`: passed.
- Web `npm test`: 1 test passed; the test checks rendered page landmarks, telemetry label, project name, and disclaimer.
- Pipeline `npm run process`: selected NOR Q3 lap 26 (70.542 s) and VER Q3 lap 24 (70.567 s); resampled 657 points, with 0.054 s final-delta error against the 0.1 s limit.
- M1 duel JSON size: 147,945 bytes uncompressed and 40,507 bytes gzip-compressed, within the 150 KiB compressed target. A second run reported `Unchanged` and preserved the file hash.
- Local homepage response: HTTP 200, with the project name and disclaimer present.
- `npm audit` in both package directories: 0 vulnerabilities at the time of this check. This is a point-in-time result, not a guarantee about future installs.

Lighthouse performance and accessibility scores have not been measured.

## Design and engineering decisions

### Compute once, serve project-owned data

Formula 1 sessions are historical data, so the intended pipeline fetches and processes them ahead of time. This avoids a live dependency on the source provider when a visitor opens the site and keeps the production website lightweight.

### Use a shared distance grid

Two cars' telemetry samples do not necessarily occur at the same distances. Resampling onto the same grid makes channel and delta comparisons meaningful. M1 uses the documented 5-meter interval and stops at the shorter lap distance; the generated file currently has 657 aligned points.

### Keep tests offline

Network requests belong in the exploratory probe or the pipeline run, not unit tests. Tests should use small fixtures so they are repeatable and do not fail when a source URL is unavailable.

### Validate the recap

The planned Arabic recap receives a facts-only JSON input. Names and numbers will be validated against those facts; generation will retry once and then use a facts-based template. Recaps are generated in the pipeline, not on page visits.

### Measure before claiming

The target is a fast mobile experience and roughly 150 KB compressed per comparison file. Actual file sizes, Lighthouse scores, and broader data coverage have not been measured yet.

## Arabic recap and secrets

The recap is a planned feature, not currently connected to Gemini. When it is implemented:

- Send only validated facts to the model.
- Use a repository-owned Arabic name dictionary.
- Target 120-180 words in three short paragraphs, with no unsupported causes or speculation.
- Validate names and numbers, retry once, and fall back to a facts-based template.
- Record the model identifier and prompt version.
- Read API keys from local environment configuration. Never commit `.env.local` or a real key; keep `.env.example` free of secrets.

No paid service or account is part of the current scaffold. Check the current free-tier terms before choosing any external service.

## Roadmap

The v1 roadmap follows the project execution plan:

1. **Pipeline core (M1):** complete; selects valid laps, resamples telemetry, computes delta, checks the lap-time difference, and writes one duel JSON file.
2. **Mini-sectors and contract:** complete the versioned JSON schema, mini-sector results, fixture tests, and safe session publishing.
3. **Frontend core:** load prepared data, add session and driver selection, and render telemetry and delta charts.
4. **Track map and linked interaction:** draw the SVG track, color mini-sectors, and synchronize chart/map hover or touch scrubbing.
5. **Recap and result page:** generate and validate the Arabic recap from race facts, with the template fallback.
6. **Polish and launch:** refine responsive and accessible states, measure performance, and complete portfolio documentation.

Ideas outside v1, such as Race Replay or Strategy Explorer, belong in `docs/v2-ideas.md` and require approval before implementation.

## Project documents

- [Project plan](./docs/planning.md)
- [Milestones and acceptance criteria](./docs/milestones.md)
- [Overview and PRD](./docs/01-Overview-and-PRD.docx)
- [Business Logic and Data Contract](./docs/02-Business-Logic-and-Data-Contract.docx)
- [Execution Plan and Starter Checklist](./docs/03-Execution-Plan-and-Starter-Checklist.docx)
- [Knowledge Map and Portfolio Plan](./docs/04-Knowledge-Map-and-Portfolio-Plan.docx)

The Word documents contain some earlier Python/Fast-F1 planning. The current project direction is TypeScript on Node using TracingInsights public JSON; do not add Python or Fast-F1.

## Credits and disclaimer

Data source: public JSON files published by **TracingInsights**. This project is unofficial, independently made, and **not affiliated with Formula 1**. It uses no official Formula 1 logos or assets.
