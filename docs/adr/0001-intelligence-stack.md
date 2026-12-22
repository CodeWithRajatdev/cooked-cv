# ADR 0001 — Intelligence stack (LLM + voice)

**Status:** Accepted (12:50 PM). Cloudflare all-in, Workers Free plan, no card.

## What the AI actually has to do
1. **One LLM call per fight**: CV text + boss role + proof cards → strict JSON (`weakBullets[]` with roast lines, `cardScores[]` with fit + rewritten bullet). Needs reliable JSON and decent humor.
2. **TTS for ~5–8 short lines** per fight. Latency and voice character matter more than perfect quality.

## Key decision: demo mode needs no AI
The "Play Demo" fight uses pre-baked JSON and pre-rendered MP3s in `public/`. We generate those once, today, with the best model/voice we can get. Judges always get a working game, and rate limits or outages only affect the "paste your own CV" mode.

## Options

| | A. Cloudflare all-in (recommended) | B. OpenRouter + ElevenLabs | C. Zero-key |
| :--- | :--- | :--- | :--- |
| Hosting | Workers (static assets + API) | Vercel / Netlify functions | Any static host |
| LLM | Workers AI open model (Llama 3.3 70B class), JSON mode | OpenRouter, any model, `json_schema` | none (demo only) |
| TTS | Workers AI Deepgram Aura‑2 (`@cf/deepgram/aura-2-en`) | ElevenLabs Flash | `speechSynthesis` |
| Keys to manage | 0 in code (AI binding) | 2 secrets | 0 |
| Free tier | 10k neurons/day shared across LLM + TTS | OR `:free` models: 20 req/min, 50/day (1,000/day after $10 credit); EL ~10k chars/month | unlimited |
| Strengths | One platform, one deploy, built-in rate-limit binding | Best roast humor + best voice | Can't break |
| Risks | Open-model humor is weaker; neuron cap if a crowd plays | Two providers, free LLM tier too small for a demo crowd, needs a few $ | Robotic voice |

## Recommendation
- **Live path:** Option A. Fewest moving parts, no keys in our code, rate limiting built in.
- **Demo content:** generate the pre-baked roasts with the strongest model you have access to (OpenRouter paid model, Gemini, etc.) and record them with the best voice available. That's where judges hear quality.
- **Fallback everywhere:** browser `speechSynthesis` for voice, demo payload for roast.
- If you already have an OpenRouter key with credits, swap only the LLM call to OpenRouter and keep Aura‑2 for voice. The `RoastPayload` contract doesn't change.

## Free-tier budget (10,000 neurons/day, from Cloudflare pricing docs)

| Item | Neuron cost | Per fight (est.) | Fights/day on free |
| :--- | :--- | :--- | :--- |
| `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 26,668 / M in, 204,805 / M out | ~2.5k in + 0.8k out ≈ 230 | ~40 |
| `@cf/deepgram/aura-2-en` | 2,727 / 1k chars | 6 lines × 120 chars ≈ 2,000 | ~5 |
| `@cf/deepgram/aura-1` | 1,364 / 1k chars | ≈ 1,000 | ~10 |

TTS is the bottleneck. So:
- Demo fight audio is rendered **once** with Aura‑2 (~3.5k neurons, one-off) and shipped as MP3s.
- Live fights call Aura‑1. When the daily allocation runs out, the call fails and we fall back to `speechSynthesis`. Free plan can't overspend, it just stops.

## Consequences
- Frontend: Vite + React + TypeScript (static build served by the Worker). No Next.js needed.
- Server: one Worker with `/api/roast` and `/api/tts`.
- Requires a Cloudflare account + `wrangler` login before 1:15 PM.
