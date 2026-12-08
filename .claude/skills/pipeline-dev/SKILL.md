---
name: pipeline-dev
description: Use when implementing or testing the TypeScript/Node data pipeline, TracingInsights fetching, telemetry processing, or JSON publishing.
---

# Pipeline development guide

## Source and operations

- Use TypeScript on Node and public TracingInsights JSON; do not add Python, Fast-F1, or runtime source calls from the website.
- Source layout:
  `https://raw.githubusercontent.com/TracingInsights/<year>/main/<Event Name>/<Session>/<DRIVER>/laptimes.json`
  and `<lap>_tel.json` in the same driver directory.
- Download politely, use a local git-ignored cache, and store project-owned processed JSON.
- Keep writes deterministic and idempotent. Validate in a temporary location and publish atomically; never expose partial output.

## Processing and tests

- Prefer small pure functions. Write tests first where practical and use fixtures; tests must never depend on network access.
- Select the fastest valid lap using the domain rules. Fail clearly when required source fields or measurements are missing.
- Resample both laps on a shared grid every 5 meters, ending at the shorter lap distance without stretching either lap.
- Interpolate continuous channels (speed, throttle, elapsed time, X, Y) linearly. Use nearest values for gear and brake; never create fractional gear values.
- Compute `delta = time_B - time_A`: positive means B is behind A; negative means B is ahead. Flag output if final delta differs from official lap-time difference by more than 0.1 seconds.
- Split the distance into 25 mini-sectors by default. Compare each driver's elapsed time over each segment; a difference under 0.005 seconds is neutral.
- Keep official sector times separate from mini-sector results.
- Validate generated JSON against the data contract before publishing. Report source or validation errors; do not replace them with invented values.
