# ProDucktive (`producktive.in`)

**"What do my AI agents do all day?"** — A cozy, sunlit 2D living office where multiple AI agents wander freely when idle, react in real time to tasks and a shared long-term Memory Vault, collaborate in parallel, and let you play fetch with the office dog.

Built for **LARPATHON (Dec 22, 2026)**.

## Play Live
- **Live Game:** https://cooked-cv.memrail.workers.dev
- **Shared Memory Vault API:** Powered by `https://unified-memory.memrail.workers.dev` (Cloudflare Workers AI · Llama 3.3 70B · BGE 768d · D1 · Vectorize)

## How to Play
1. **Watch the living office:** 6 autonomous agents (*Agent 1*, *Agent 2*, *Architect*, *Pragmatist*, *Critic*, and *Judge*) stroll between the Lounge sofa, Espresso Bar, Glass Meeting Room, and their desks when idle.
2. **Run a live multi-agent flow:** Click **▶ Sample Flow** (or use the Command Bar) to tell **Agent 1** a fact. Watch Agent 1 walk to its desk, extract structured facts, and send a glowing packet to the central **Shared Memory Vault** — then watch **Agent 2** immediately recall it, or dispatch the **3+1 Council** to watch 3 agents work in parallel.
3. **Inspect & Play Fetch:** Click any agent to open its live Side Inspector (task, status, timestamped activity log, latest result). Click anywhere on the green courtyard lawn (or hit **🎾 Throw Ball**) to play fetch with **Biscuit** the office dog, and switch office music tracks (`Lo-Fi` / `Rush` / `Funk`) in the Jukebox.

## Run Locally
```bash
npm install
npm run dev
```

## Stack
- Vite 8 + React 19 + TypeScript + HTML5 2D Canvas
- Cloudflare Workers static asset + API hosting (`wrangler.jsonc`)
- Live Shared Memory Vault REST integration (`GET /api/memories`, `POST /api/chat`, `POST /api/council`)
