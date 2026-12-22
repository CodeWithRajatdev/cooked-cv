# CONTEXT.md — Cooked CV

## One-liner

A 90-second CV boss fight: an AI recruiter roasts your resume out loud, and you fight back by playing proof-of-work cards from your daily build log. Pick the right proof, the bullet rewrites itself. Pick fluff, you get roasted harder.

## Real problem (for the judges)

What we learn and build every day ends up scattered across Notion and notes apps. When it's time to apply, the resume falls back on buzzwords ("passionate", "scalable") instead of the specific proof we already have, and it gets rejected.

## Core loop (MVP)

1. **Pick a boss**: Fintech Backend / AI Startup / Big Tech SWE.
2. **Load a CV**: "Play Demo CV" (default) or paste CV text.
3. **Boss turn**: reads one weak bullet aloud (voice + subtitle + meme + SFX), hits Hireability HP.
4. **Player turn**: pick 1 of 6–8 proof cards from the build log (relevant / mismatched / fluff). Streak multiplier scales damage.
   - Relevant → CRITICAL HIT, bullet rewrites on screen.
   - Mismatched or fluff → counter-roast, HP loss.
5. **End**: HP 0 → rejection email screen. Boss HP 0 → "Fine. Shortlist." + rewritten CV to copy / download as Markdown.

## In scope / cut

| Keep | Cut (only revisit if core ships before 4:00 PM) |
| :--- | :--- |
| Demo CV + paste CV text | PDF upload |
| Demo "Notion dump" + paste bullet list | Notion OAuth / CSV parser |
| Streak as a damage multiplier | Daily habit dashboard |
| 1 LLM call per fight (strict JSON) | Multi-agent pipelines, chat |
| Server TTS with browser `speechSynthesis` fallback | Realtime WebRTC voice |

## Stack

Vite 8 + React 19 + TypeScript, served by one Cloudflare Worker (`@cloudflare/vite-plugin` pinned to v1, reads `wrangler.jsonc`). Workers AI via the `AI` binding (Llama 3.3 70B for roasts, Deepgram Aura for voice). Lint: oxlint. Details: `docs/adr/0001-intelligence-stack.md`.

Commands: `npm run dev`, `npm run build`, `npm run lint`, `npx wrangler types` (after editing `wrangler.jsonc`), `npx wrangler deploy`.

Dev needs `npx wrangler login` once: the AI binding always runs on Cloudflare, even locally.

## File map

| Path | What |
| :--- | :--- |
| `src/` | React app (UI only) |
| `worker/index.ts` | Worker: `/api/*` routes, the only place that calls AI |
| `public/assets/` | memes, sfx, pre-rendered demo voice |
| `wrangler.jsonc` | Worker config + AI binding |
| `worker-configuration.d.ts` | Generated `Env` types (don't edit) |

## Timeline (IST)

| Time | Milestone |
| :--- | :--- |
| 12:45–1:15 | Scaffold, repo public, assets folder, demo data JSON |
| 1:15–2:45 | Fight loop fully playable on demo data (no AI) |
| 2:45–3:45 | Live AI path: paste CV → JSON roast → TTS |
| 3:45–4:30 | Juice: SFX, shake, memes, end screens, Markdown export |
| 4:30 | **Feature freeze** |
| 4:30–5:15 | Deploy, playtest on a second device, fix bugs |
| 5:15–5:45 | Record 60–90s video |
| 5:45–6:00 | Devpost submit |
