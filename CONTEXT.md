# CONTEXT.md — ProDucktive (`producktive.in`)

## One-liner

*"What do my AI agents do all day?"* — A cozy, sunlit 2D living office where multiple AI agents wander freely when idle, react in real time to tasks and a shared long-term Memory Vault, collaborate in parallel, and let you play fetch with the office dog.

## Real problem (for the judges)

Developers run multiple AI agents in separate black-box chats and terminals. You can't see what they're doing, and worse, they don't share memory — tell Agent 1 something, and Agent 2 has no idea.

## Core experience

1. **Living Autonomous Office (2D Canvas):** Warm honey-wood floor, Lounge (sofa + bookshelf), Glass Meeting Room with a glowing **Shared Memory Vault**, Kitchen espresso bar, Left & Right Work Desks, and a Courtyard Lawn with **Biscuit the Office Dog** (click anywhere on the lawn or press **Throw Ball** to play fetch!).
2. **6 Autonomous AI Agents:**
   - **Agent 1 (Listener)** — chats with you and auto-learns facts into the Shared Memory Vault.
   - **Agent 2 (Recaller)** — answers using memories Agent 1 just learned.
   - **Architect, Pragmatist & Critic (Parallel Council)** — sprint to their desks in parallel when you dispatch a Council prompt.
   - **Judge** — gathers in the glass Meeting Room to synthesize the best answer.
3. **Real-Time Reactions:** When idle, agents wander between the Lounge, Espresso Bar, Meeting Room, and desks. Whenever a task or memory event arrives, they sprint to work, carry glowing memory packets to/from the central Vault, and display floating white status pills.
4. **Click-to-Inspect Side Drawer:** Click any agent to see its role, live status, current task, timestamped activity log, and latest result.
5. **Live Shared Memory Vault:** Wired directly to the open Shared Memory Vault REST API (`GET /api/memories`, `POST /api/chat`, `POST /api/council`, `GET /api/memories/search`) with a 1-click **▶ Sample Flow** and clean offline fallback.

## Stack

Vite 8 + React 19 + TypeScript + HTML5 2D Canvas, served by Cloudflare Workers, plus 3 bundled MP3 office soundtracks (`bgm-lofi.mp3`, `bgm-rush.mp3`, `bgm-funk.mp3`).
