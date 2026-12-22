# CONTEXT.md — ProDucktive HQ (`producktive.in`)

## One-liner

A cozy pastel pixel/vector Duck Agent Office game where 5 duck stations process your daily streaks and Notion logs, roast weak fluff out loud with memes, match relevant proof to your target role in parallel, and print out a tailored Markdown resume reward.

## Real problem (for the judges)

Builders learn, code, and ship work every day, but their proof stays scattered across Notion notes and daily trackers. When it's time to apply for roles, you forget what you actually built and fall back on vague, buzzword-heavy resumes.

## The 5 Duck Stations

| Station | Duck Agent | Feature |
| :--- | :--- | :--- |
| **Inbox Desk** | **Sync Duck** | Notion / daily log import & 1-click "Load Demo Grind" |
| **Streak Desk** | **Grind Duck** | Daily streak combo meter; naps with 🤡 bubble on fluff |
| **3 Research Pods** | **Match Squad Ducks** | Parallel role-matching pods (*Fintech Backend*, *AI Startup*, *Non-Tech / Biz*, *Big Tech SWE*) |
| **Corner Desk** | **Roast Boss Duck** | Patrols the office, drops memes, roasts weak fluff aloud via TTS |
| **Printer Corner** | **Forge Duck** | Prints the tailored `.md` resume reward when proof hits target score |

## Core loop

1. **Wake up the office:** Click **Load Demo Grind** (default) or paste your own CV + Notion logs, and pick a **Target Role**.
2. **Route the receipts:** Click proof cards (or press `1`–`7`) to send them to the 3 parallel Match Squad pods before Roast Boss Duck's impatience fills.
   - **Strong match:** Green sparks, quack/crit SFX, streak combo +1, bullet queued for Forge Duck.
   - **Weak fluff:** Grind Duck naps (`SLACKING` + 🤡), gentle screen shake, meme card, live voice roast.
3. **Click any Duck:** Opens a clean Inspector Card with its live state (`IDLE`, `WALKING`, `WORKING`, `HANDOFF`, `SLACKING`), scanned log, and roast line.
4. **Win reward:** Forge Duck's pixel printer outputs the downloadable `.md` tailored resume.

## Stack

Vite 8 + React 19 + TypeScript, served by one Cloudflare Worker (`@cloudflare/vite-plugin` v1, `wrangler.jsonc`).
Workers AI via `env.AI`: Llama 3.3 70B (`/api/roast`) + Deepgram Aura-1 (`/api/tts`), with zero-network Demo Mode + browser `speechSynthesis` fallback and 3 bundled MP3 soundtracks (`bgm-lofi.mp3`, `bgm-rush.mp3`, `bgm-funk.mp3`).

## File map

| Path | What |
| :--- | :--- |
| `src/game/` | Pure office engine (`engine.ts`), contracts (`types.ts`), 4-role demo data (`demoData.ts`), Jukebox + SFX (`audio.ts`) |
| `src/components/` | `OfficeFloor.tsx`, `InspectorCard.tsx`, `MemePopup.tsx`, `OrigamiLoader.tsx` |
| `worker/index.ts` | Cloudflare Worker: `/api/roast` (Llama 3.3 70B) + `/api/tts` (Deepgram Aura-1) |
| `public/assets/ducks/` | 5 vector Duck Agent SVGs |
| `public/assets/audio/` | 3 bundled office MP3 soundtracks (`bgm-lofi.mp3`, `bgm-rush.mp3`, `bgm-funk.mp3`) |
| `public/assets/memes/` | Bundled pixel-art meme reaction cards |
