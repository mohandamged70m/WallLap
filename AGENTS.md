# F1 Lap Duel project instructions

## Project brief

Build a free, mobile-friendly site that compares two drivers' fastest valid laps in a Formula 1 session. Show speed, throttle, brake, gear, delta time, and an SVG mini-sector track map. Provide an Arabic race recap generated once from validated facts.

The TypeScript/Node pipeline downloads public JSON from TracingInsights and writes project-owned JSON. The website reads only that processed project data; it must not depend on TracingInsights at runtime.

## Commands

Use npm only. Commands become runnable as the package scaffolds arrive; do not assume a script exists before its package is created.

- Pipeline tests, after Stage 5: from `pipeline/`, run `npm test`.
- Pipeline processing, after M2: from `pipeline/`, run `npm run process` to fetch/cache the configured public data and write the validated duel JSON under `data/`.
- Web development server, after Stage 6: from `web/`, run `npm run dev`.
- Quality gates, after Stage 7: from each package, run `npm run lint`, `npm run typecheck`, and `npm test`.

Do not install packages or tools without approval. Do not use Docker or monorepo tooling.

## Conventions

- Keep changes small, typed, and scoped to the current milestone. Prefer pure functions and focused tests.
- Keep network access out of tests; use fixtures. Validate data at both pipeline output and website input.
- Compare like with like: qualifying is the default duel session, and use each driver's fastest valid lap.
- Follow the data rules in the source documents and the TypeScript/Node and TracingInsights update in the project brief; do not add Python or Fast-F1.
- Keep generated files deterministic, idempotent, and safe to publish atomically. Never publish partial output.
- Keep charts in LTR even when surrounding Arabic text is RTL. Do not rely on color alone to explain a winner.
- Use `.env.local` for local secrets, keep it ignored, and maintain a committed `.env.example` without secret values.
- Use conventional commit messages and small, milestone-focused changes. Ask before pushing.

## Guardrails

- Stay within the PRD's v1 MoSCoW scope. Put new ideas in `docs/v2-ideas.md`; do not implement them as part of v1 without approval.
- Preserve the $0 budget. Do not add a paid service, account, or dependency without asking first.
- Never invent F1 facts, measurements, URLs, or library APIs. Verify uncertain details with a command or ask.
- Treat source data as untrusted input. Validate its shape, explain mismatches clearly, and never silently substitute invented values.
- Arabic recaps must use facts-only input, validated names and numbers, one retry, then a facts-based template fallback. Keep API keys out of source control.
- Do not use official Formula 1 logos or assets. Make the unofficial, unaffiliated status clear.
- Do not commit secrets. Never push without approval.
- Work on one stage at a time; stop at each requested approval checkpoint.

## Definition of done

- The requested behavior or stage deliverable is implemented and verified with the smallest relevant checks.
- Available lint, typecheck, and test commands pass; if a gate is not available yet, say so rather than claiming it passed.
- No secrets are present, directly related documentation is current, and run instructions are documented.
- Report real command output and any limitations before calling the stage complete.

## Skill index

Skills live in .claude/skills/*/SKILL.md; read the relevant skill before working on that area.

- `f1-domain` — F1 terminology, sessions, and data questions.
- `data-contract` — JSON shapes, schemas, versioning, and validation.
- `pipeline-dev` — TypeScript pipeline, source fetching, processing, and tests.
- `frontend-dataviz` — telemetry charts, delta chart, track map, and shared interaction.
- `ui-design-system` — visual tokens, color, typography, and motion.
- `ux-principles` — screen flows, responsive behavior, and states.
- `accessibility-rtl` — accessibility and Arabic/RTL content.
- `arabic-recap` — facts-grounded Arabic recap generation and validation.
- `teaching-mode` — explanations and self-checks in project guidance.
- `git-workflow` — branches, conventional commits, and pull requests.
- `portfolio-readme` — project documentation and portfolio presentation.
- `definition-of-done` — completion and quality-gate checklist.
