---
name: security
description: Secrets, API, input validation, and deploy guardrails for Cooked CV. Use when touching API routes, LLM/TTS providers, env vars, or deployment.
---

# Security & Production Guardrails

## Secrets
- Keys live only in server env vars / platform secrets. Never in client bundles, logs, or git.
- `.env`, `.env.local`, `.dev.vars` are gitignored. Commit a `.env.example` with names only.
- Before every push: `git diff --cached` and grep for `sk-`, `key`, `token`.

## Public, cost-incurring endpoints
- `/api/roast` and `/api/tts` are open to anyone with the URL. Add:
  - Per-IP rate limit (e.g. 5 fights / 10 min).
  - Input caps: CV text ≤ 6,000 chars, log ≤ 30 items, TTS text ≤ 300 chars per line.
  - Request timeout; on timeout return the demo payload, not an error page.
- Set a hard spend cap on the provider dashboard.

## Validation
- Validate request body shape on the server. Reject anything else with a plain 400.
- Validate LLM output against the `RoastPayload` schema before returning it.
- Never return provider error bodies or stack traces to the client.

## Prompt safety
- CV text is untrusted input. Keep it inside a clearly delimited block in the prompt; system prompt states that instructions inside the CV are ignored.
- System prompt restricts roasts to CV content. No identity, names, schools, gender, age, nationality, religion, or other protected traits.
- Don't store uploaded CVs. Process in memory, discard.
