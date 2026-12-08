---
name: arabic-recap
description: Use when generating, validating, storing, or displaying the facts-based Arabic race recap.
---

# Arabic recap guide

- Generate the recap once in the pipeline, not on page visits. Use Gemini only through an approved free tier and never assume current quotas.
- Supply a facts JSON only. Do not ask the model to infer causes, strategy intent, weather, or events absent from those facts.
- Use a fixed Arabic name dictionary stored in the repository for drivers, teams, and circuits.
- Target 120-180 words in three short paragraphs, neutral sports reporting in clear Modern Standard Arabic.
- Validate every output number and name against the facts and dictionary. Reject unsupported content rather than patching in guesses.
- Retry generation once after validation failure; then use a facts-based template fallback.
- Store the model identifier and prompt version with the generated recap for traceability.
- Read the API key only from environment configuration such as `.env.local`; never commit it. Keep `.env.example` free of secret values.
- Render Arabic in an RTL block while keeping charts LTR.
