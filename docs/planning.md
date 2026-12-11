# F1 Lap Duel project plan

## Purpose

F1 Lap Duel is a free, mobile-friendly site for comparing two Formula 1 drivers'
fastest valid laps. It should make the winner and where the gap changes around
the circuit clear within 30 seconds, while keeping the data and its limitations
traceable.

The site will show speed, throttle, brake, gear, delta time, and an SVG
mini-sector map. A separate race page will show verified race facts and an
Arabic recap generated once from those facts. The project is also a portfolio
piece: its data pipeline, tests, trade-offs, and run instructions should be
understandable to another developer.

## Current status

The project has completed setup Stages 0-7 and milestones M1 through M5, plus
the M6 code scope (metadata/social preview, heading-order fix, measured
Lighthouse 100/100/100, contrast and audit checks).
M1 selects each driver's fastest valid qualifying lap, resamples telemetry,
computes delta, and writes one project-owned JSON file. M2 finalizes the
versioned contract, adds mini-sectors, track coordinates, and official sector
times, and validates the complete output before the atomic write. M3 publishes
a validated session index and adds the first real frontend: a session list,
driver pickers, lap times, and speed/throttle/brake/gear charts built from
project-owned data. M4 adds the mini-sector SVG track map, delta chart,
official sector table, and one shared scrub marker linking map and charts.
M5 adds the Jolpica-backed race classification facts, a facts-only Arabic
template recap validated against a fixed name dictionary, and the RTL result
page. The owner chose the deterministic template over a model service, so no
API key or account is involved.

Deployment decision: Vercel free Hobby (native Next.js support, no code
changes). Remaining owner steps: connect the repo in the Vercel dashboard
with Root Directory `web/`, deploy, set `NEXT_PUBLIC_SITE_URL` to the
assigned domain, redeploy, and test on a phone. See
[milestones.md](./milestones.md) for completed work, acceptance criteria, and
the remaining sequence.

## V1 scope

### In scope

- Choose a prepared session and two drivers.
- Compare the fastest valid qualifying laps by default.
- Show speed, throttle, brake, and gear over lap distance.
- Show the time delta over the lap and a track map colored by mini-sector
  winner.
- Keep chart and map interaction linked, with clear text and numeric meaning
  that does not depend on color alone.
- Provide stable, shareable comparison URLs.
- Show a race result page and a facts-only Arabic recap with validation and a
  template fallback.
- Support mobile layouts, Arabic text direction, and accessible interaction.

### Out of scope for V1

Live timing, accounts, payments, betting or predictions, Race Replay, Strategy
Explorer, and extra languages are not part of this plan. Keep new ideas in
`docs/v2-ideas.md` only after that file is requested or approved.

## Architecture

```text
TracingInsights public JSON
          |
          | TypeScript/Node pipeline: fetch, validate, process
          v
Project-owned JSON in data/
          |
          | Next.js reads and validates local project data
          v
Lap Duel website
```

- **Source:** Download public JSON from the verified TracingInsights layout.
  The website must never request TracingInsights at runtime.
- **Pipeline:** Use TypeScript on Node.js. Do not use Python or Fast-F1; those
  references in the original Word documents are superseded by the project
  direction.
- **Processing:** Select valid laps, resample both laps on a shared 5-meter
  distance grid, calculate `delta = time_B - time_A` (positive means driver B
  is behind driver A), and split the lap into 25 equal-distance mini-sectors.
- **Storage:** Keep generated, project-owned JSON under `data/`. Validate before
  publishing, write atomically, and skip unchanged output. Keep downloaded
  source data in the ignored local cache.
- **Website:** Load only project-owned data and validate it at the website
  boundary. Keep charts LTR even when surrounding Arabic content is RTL.

## Data and comparison rules

- Qualifying is the default duel session. Use the fastest valid lap across Q1,
  Q2, and Q3.
- A valid lap has a time, is not deleted, has no pit-in or pit-out time, and is
  marked accurate by the timing data.
- Resample to the shorter lap's distance. Interpolate continuous channels;
  choose the nearest value for gear and brake.
- Reject a generated duel if its final telemetry delta differs from the
  official lap-time difference by more than 0.1 seconds.
- The planned mini-sector default is 25. A segment gap under 0.005 seconds is
  neutral.
- Do not invent missing facts or silently substitute values. Report source or
  schema mismatches clearly.

The versioned JSON contract, including track coordinates, mini-sectors, and
official sector times, is implemented and validated at the pipeline boundary.
The website schema mirror exists, but the web app does not load data yet; that
is M3 work. The session index (`data/index.json`) is deferred until the file
shape and multi-session selection rules are agreed.

## Engineering and cost constraints

- Keep the project at $0. Do not add a paid service, account, or dependency
  without asking first. Verify current free-tier terms before any hosted or
  generative service is selected.
- Use npm only. Do not add Docker or monorepo tooling.
- Keep network access out of tests; test processing with fixtures.
- Prefer small, typed changes and pure functions. Test the behavior being added.
- Keep generated files deterministic and safe to publish atomically.
- Do not commit secrets. Use ignored `.env.local` for local secrets and keep
  `.env.example` free of secret values.
- Do not use official Formula 1 logos or assets. Clearly state that the project
  is unofficial and not affiliated with Formula 1.
- Ask before pushing. In particular, do not introduce automation that pushes
  generated data without explicit approval.

## Delivery checkpoints

Work on one milestone at a time. At each checkpoint, report what changed, the
actual commands and results, known limitations, and the next milestone; then
stop for approval. A milestone is complete only when its required lint,
typecheck, and tests pass, its directly related documentation is current, and
the run instructions work.

For the detailed order and acceptance criteria, see
[milestones.md](./milestones.md). For commands that are runnable today, see the
[root README](../README.md).
