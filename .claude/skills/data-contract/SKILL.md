---
name: data-contract
description: Use when defining, changing, validating, reading, or publishing project JSON data shapes.
---

# Data contract guide

- Treat the source documents as the contract reference, with the TypeScript/Node and TracingInsights update in the project brief taking precedence over their older Python/Fast-F1 wording.
- Define runtime Zod schemas that mirror the documented JSON structures. Keep static types derived from or consistent with those schemas.
- Include and validate `schemaVersion`. Explain version or shape mismatches with a friendly, actionable error; do not silently coerce invalid data.
- Validate at both boundaries: pipeline output before publish and website input before use.
- Follow the documented layout: `data/index.json`, per-session `meta.json`, `result.json`, `recap_ar.json`, and duel JSON under `duel/`.
- Use stable, deterministic file naming and preserve the documented meaning of fields. Do not invent missing values.
- Keep each published file within the project's roughly 150 KB budget; measure actual output size, especially compressed duel files.
- Treat external JSON as untrusted. Distinguish missing values such as `"None"` from valid numbers and explain malformed input.
- Add focused fixture-based tests for invalid shapes and schema-version mismatches. Tests must not fetch the network.
