---
name: f1-domain
description: Use when working with Formula 1 terminology, session comparisons, lap validity, or TracingInsights source fields.
---

# F1 domain guide

## Session and lap rules

- Qualifying is the default duel session. Use each driver's fastest valid lap across Q1, Q2, and Q3; label the qualifying segment.
- Practice, Qualifying, Sprint Qualifying, Sprint, and Race are distinct sessions. Do not compare laps across session types.
- A valid lap has a recorded lap time, is not deleted, has no pit-in or pit-out time, and is flagged accurate by the timing data.
- Select the lowest lap time among valid laps. If no valid lap exists, disable that driver with a clear reason.
- Treat the source as untrusted. Confirm the source representation before mapping flags or interpreting unfamiliar values.

## Observed TracingInsights JSON

- `laptimes.json` contains arrays such as `time`, `lap`, `compound`, `s1`-`s3`, `del`, `pin`, `pout`, and `qs`.
- Missing values may be the string `"None"`; treat them as missing data, not a number or valid measurement.
- `<lap>_tel.json` contains `tel.time`, `speed`, `throttle`, `brake`, `gear`, `distance`, `x`, and `y`.
- Do not assume undocumented units, flag meanings, or field guarantees. Validate actual payloads and report mismatches.

## Vocabulary

- A sector is one of the three official timed parts of a lap. A mini-sector is an equal-distance segment defined by this project.
- Telemetry is sampled car data over a lap. A stint is a run on one set of tyres; a compound is the tyre type.
- A deleted lap has been removed from the official timing result, commonly for a rules violation.
