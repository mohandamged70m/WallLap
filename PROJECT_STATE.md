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
  validates the contract, and writes atomic JSON under `data/`.
- **Website:** Next.js 16 App Router, React 19, Tailwind 4, Vitest. Currently a
  placeholder page; the website copy of the duel schema lives in
  `web/lib/contract.ts`.
- **Data flow:** TracingInsights → `pipeline/src/process.ts` → validated
  `data/2024/monaco/duel/NOR-VER-Q.json` → (M3) website.
- **No monorepo tooling**; run commands inside `pipeline/` or `web/`.

## Current status

| Work | Status |
| --- | --- |
| Setup Stages 0–7 | Complete |
| M0 Foundation, M1 Pipeline core | Complete |
| M2 Contract and mini-sectors | Complete |
| M3 Frontend core | Not started (next) |
| M4 Track map and linked interaction | Not started |
| M5 Arabic recap and result page | Not started |
| M6 Polish and launch | Not started |

- M1 and M2 are merged into `main` and `main` is pushed to `origin/main`.
  The feature branches `feat/m1-pipeline-core` and
  `feat/m2-contract-minisectors` are retained on the remote.
- Remote history note: `origin/main` had already merged the M1 pull request
  (#1) before the local merge, so the local branch was synchronized with it
  before pushing. No content conflicts occurred.
- Current branch: `main`.
- The web page is still a placeholder; no charts, map, recap, or data loading.

## What works

- Valid-lap selection across Q1–Q3 with deleted/pit/accuracy checks
  (`pipeline/src/source.ts`).
- 5 m resampling, linear continuous channels, nearest gear/brake, delta and
  sanity guard (`pipeline/src/processing.ts`).
- 25 equal-distance mini-sectors; absolute `gap`, `winner` `"A"`/`"B"`/`null`,
  neutral under 0.005 s (`computeMiniSectors` in `processing.ts`).
- Versioned strict Zod contract (`schemaVersion: 1`) in
  `pipeline/src/contract.ts`, mirrored in `web/lib/contract.ts`; output is
  validated before the atomic write.
- Generated data includes session, drivers (code, team, lap, segment, lap time,
  compound), distance, channels, delta, track x/y, mini-sectors, and official
  sector times (`data/2024/monaco/duel/NOR-VER-Q.json`).
- Atomic, idempotent storage (`pipeline/src/storage.ts`).
- Placeholder homepage with disclaimer, dark tokens, responsive layout, and
  reduced-motion handling (`web/app/page.tsx`, `web/app/globals.css`).
- Docs hygiene: `docs/v2-ideas.md` and `.env.example` now exist; `web/README.md`
  lists all scripts.

## Verified snapshot (2026-12-11)

Commands were run with `npm.cmd` because this Windows shell blocks `npm.ps1`;
Node 24.21.0, npm 12.2.1.

- Pipeline `npm test`: 26 tests passed in 4 files.
- Pipeline `npm run lint` / `npm run typecheck`: passed.
- Web `npm test`: 4 tests passed in 2 files.
- Web `npm run lint` / `npm run typecheck` / `npm run build`: passed; `/` and
  `/_not-found` are static.
- `npm run process` (existing local cache, no fresh network fetch): NOR Q3 lap
  26 (70.542 s), VER Q3 lap 24 (70.567 s), 657 points, 25 mini-sectors (5
  neutral). Final telemetry delta -0.029 s vs official +0.025 s = 0.054 s error,
  below the 0.1 s limit.
- Output size: 185,373 bytes, 52,747 bytes gzip at zlib level 9. A second run
  reported `Unchanged`.
- Not yet measured: Lighthouse, deployed behavior, cold-cache network run.

## Duel contract v1 (top level)

`schemaVersion` (literal 1), `session`, `stepMeters`, `drivers.A/B`, `distance`,
`channels.A/B`, `delta`, `track.{x,y}`, `miniSectors[]`, `officialSectors.A/B`.
All arrays must match the distance length; mini-sectors must start at 0, stay
contiguous, and end at the final distance; official sectors must sum to the lap
time within 0.01 s. Both schemas are strict, so an unmirrored new field fails a
test.

## Known limitations and risks

- The shared grid ends at the shorter telemetry distance. The final delta can
  flip sign versus the official lap delta (currently -0.029 vs +0.025 s). The
  0.1 s guard passes, but do not over-interpret the last part of the lap.
- TracingInsights is unofficial and may change; the cache is ignored and
  validated, but a fresh network run was not performed in this session.
- Team colors are not in the source payload, so no colors were invented. A
  documented team-color mapping and contrast check are still needed before the
  map/charts.
- `data/index.json`, `meta.json`, `result.json`, and `recap_ar.json` do not
  exist yet. The session index is deliberately deferred until the shape and
  multi-session rules are agreed.
- The contract is duplicated between `pipeline/src/contract.ts` and
  `web/lib/contract.ts`. Tests catch drift against the generated file, but there
  is no single shared package.
- The Word documents in `docs/` still describe Python/Fast-F1, Colab, and a
  Gemini-in-CI setup. The implemented direction is TypeScript/Node +
  TracingInsights; treat the Word docs as historical except for business rules.
- No `engines` field or `.nvmrc` pins Node; README records Node 24/npm 12 as the
  exercised environment.
- `main` is now the integration branch. Keep the full pipeline and web gate
  suite green before merging further work.

## Suggested next steps

1. **M3 frontend core:** load the validated file server-side, build the driver
   pickers from a prepared list, and render speed/throttle/brake/gear and delta
   charts. Decide on a chart approach first; adding a dependency needs approval.
2. **Decide the session index contract** (`data/index.json`) before generating
   more sessions, then add a second prepared session to prove the shape.
3. **Add the team-color mapping** with contrast checks; keep charts LTR and never
   rely on color alone.
4. **Verify a cold-cache network run** and record the real source-to-output
   behavior without the local cache.
5. **Keep `main` green:** run both gate suites before the next merge and decide
   whether M3 lands through a small pull request (matching PR #1) or direct
   commits on `main`.

## Where to look

- `README.md` — product, commands, verification snapshot, decisions.
- `docs/milestones.md` — milestone status and acceptance criteria.
- `docs/planning.md` — scope, architecture, rules.
- `pipeline/src/contract.ts` — canonical duel schema.
- `pipeline/src/process.ts` — end-to-end generation.
- `pipeline/src/source.ts` — source schemas and lap selection.
- `pipeline/src/processing.ts` — grid, resampling, delta, mini-sectors.
- `web/lib/contract.ts` — website schema mirror.
- `.claude/skills/*/SKILL.md` — area-specific playbooks.
