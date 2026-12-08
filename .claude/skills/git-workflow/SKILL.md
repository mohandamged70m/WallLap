---
name: git-workflow
description: Use when preparing branches, commits, pull requests, or other project Git workflow changes.
---

# Git workflow guide

- Use one branch per milestone and keep commits small and focused.
- Write conventional commit messages, such as `feat: add resampling` or `fix: delta sign`.
- Make small pull requests even when working alone; include a checklist and explain verification.
- Do not push without explicit user approval. Ask before any action that publishes repository changes.
- Never commit secrets, local caches, or machine-specific files. Keep `.env.local` ignored and `.env.example` free of values.
- Preserve unrelated existing work. Inspect status and diffs before editing or committing.
- Do not amend commits unless explicitly requested.
