---
name: system-design
description: Architecture and module-boundary rules for Cooked CV. Use when adding files, folders, API routes, state, or wiring the AI/TTS layer.
---

# System Design & Architecture

## Layers (keep them separate)

```
UI components  →  game engine (pure TS)  →  content source
                                               ├─ demo data (static JSON + audio)
                                               └─ AI client → /api/roast, /api/tts (server)
```

- **Game engine** is pure functions over a typed `FightState` (HP, turn, hand, streak, log). No DOM, no fetch. Easy to test, easy to reason about.
- **UI** renders state and dispatches actions. No game rules inside components.
- **Content source** returns the same `RoastPayload` type whether it came from demo JSON or the LLM. The engine never knows which.
- **Server routes** are the only place that holds keys or talks to providers.

## Contracts first
- Define `RoastPayload`, `ProofCard`, `FightState` in one `types.ts` before writing logic.
- Validate LLM output against the schema at the server boundary. Invalid → retry once → fall back to demo payload. Never pass half-parsed JSON to the UI.

## Structure rules
- Group by feature, not by file type, once a feature has 3+ files.
- Don't split one concept across many tiny files. A 150-line `engine.ts` beats six 25-line wrappers.
- Predictable entry points: one page, one engine module, one API folder, one `public/assets` folder (`memes/`, `sfx/`, `voice/`).

## Refactors
- Audit first, edit second: list the problem, the fix, and the single highest-impact change. Confirm before touching code.
