# F1 Lap Duel web

This folder contains the Next.js App Router frontend.

From `web/`, run:

- `npm run dev` to start the local development server.
- `npm run lint` to run ESLint.
- `npm run typecheck` to type-check without emitting files.
- `npm test` to run the Vitest tests.
- `npm run build` to create a production build.
- `npm start` to serve that build.

The site reads only published JSON from the repository-level `data/` folder.
Run `npm run process` in `pipeline/` before `dev` or `build` so
`data/index.json` and the referenced duel files exist.

## Routes

- `/` lists prepared sessions from `data/index.json`.
- `/duel/[slug]` validates and renders one duel. Slugs are built from the year,
  event slug, and session type, for example `2024-monaco-q`.
- `/race/[slug]` validates and renders the race classification plus the Arabic
  recap for the same event. Race files are derived from the duel path
  (`{year}/{event}/race/result.json` and `recap_ar.json`).

`lib/contract.ts` is the website copy of the versioned duel and session-index
schemas. Keep it in sync with `pipeline/src/contract.ts`. The tests validate both
generated files against it and reject unknown fields, so drift fails a test.

`lib/data.ts` loads the files, rejects paths outside `data/`, checks that the
index and duel agree about the drivers, and converts failures into readable
recovery messages. Its build-time reads use Next's `"use cache"` boundary.

`lib/chart.ts` builds SVG paths and sampled table rows, plus the track-map
projection (flipped Y, one path per mini-sector), nearest-sample/sector
lookup, a symmetric delta domain, and delta formatting. The comparison view
uses native selects, a native range slider, and inline SVG rather than a
chart dependency. Charts stay left-to-right, use solid and dashed lines in
addition to color, and include collapsible data tables as text alternatives.

The comparison view shares one scrub index across the track map, delta
chart, and telemetry charts: hover or drag on any of them, or use the
slider, and the map marker, chart cursors, active mini-sector, and readout
move together. The displayed delta is re-signed to the chosen driver order
so positive always means the first displayed driver is ahead.
