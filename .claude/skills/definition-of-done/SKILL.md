---
name: definition-of-done
description: Use when deciding whether a stage, feature, or implementation is complete.
---

# Definition of done checklist

- The requested behavior or stage deliverable is implemented and verified with the smallest relevant checks.
- Available lint, typecheck, and test commands pass. If a gate is not available yet, state that explicitly.
- Tests use fixtures and do not depend on network access.
- Directly related documentation and run instructions are current.
- No secrets are present in changed files; `.env.local` remains ignored.
- The result stays within the approved v1 scope and preserves existing behavior outside the change.
- Report the actual command output and any limitations. Never claim an unrun check passed.
- Stop at the requested stage checkpoint and ask whether the user is ready for the next stage.
