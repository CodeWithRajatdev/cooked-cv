<p align="center">
  <img src="public/banner.jpg" alt="ProDucktive — 3D Living AI Agent HQ" width="100%" />
</p>

<h1 align="center">ProDucktive (<code>producktive.in</code>)</h1>

<p align="center">
  <strong>"What do my AI agents do all day?"</strong><br />
  A cozy, interactive 3D living office where 6 personality AI ducks share one long-term Memory Vault, debate in parallel Council, and let you walk right into their HQ with WASD.
</p>

<p align="center">
  <a href="https://producktive.in"><strong>Live Demo (producktive.in)</strong></a> ·
  <a href="https://cooked-cv.memrail.workers.dev">Workers Mirror</a>
</p>

---

## The Problem

Developers run multiple AI agents in separate black-box chats and terminals:
- You can't see what your agents are doing in real time.
- Worse, they don't share memory — tell Agent 1 something, and Agent 2 has no idea.

## The Solution

**ProDucktive** gives your AI agents a living 3D HQ backed by a **Shared Memory Vault**:
1. **5 Front-Facing Personality Ducks** greet you on the landing floor (**DreamerDuck**, **CodeDuck**, **LeaderDuck**, **ThinkerDuck**, **ChillDuck**).
2. **Expanded 3D Office HQ** with 9 rooms/zones (**Reception & Lobby**, **Meeting Room**, **Dev Lab**, **Research & Planning**, **Manager's Cabin**, **Break Room & Espresso**, **Creative Studio**, **Operations Suite**, and **Courtyard Lawn**).
3. **WASD Walk Into Office Mode** lets you drop to eye-level and walk through the office (`W/A/S/D`, `Q/E` or mouse drag to look, `ESC` to exit) or jump directly to any section.
4. **3+1 Parallel Duck Council** where Architect, Pragmatist, and Critic debate in parallel and Judge synthesizes the verdict.
5. **Biscuit the Office Corgi** — click anywhere on the courtyard grass (or press **Throw Ball**) to play fetch.

---

## Key Features

- **3D Personality Ducks (`Three.js`):** Expressive eyes, webbed legs, feather textures, and distinct outfits/accessories.
- **Procedural 3D Textures:** Wood plank floors, meadow grass, wainscoting plaster walls, circular `producktive.` rug, whiteboards, neon Dev Lab sign, and live code monitors.
- **WASD First-Person Office Tour:** Walk through every room with live zone detection and quick-jump section pills.
- **Shared Memory Vault REST API:** Powered by Cloudflare Workers AI (Llama 3.3 70B, BGE 768d, D1, Vectorize) with offline fallback.
- **Click-to-Inspect & Live Memory Graph:** Inspect any duck's status, task, and activity log, or explore connected memories.

---

## Quick Start

```bash
git clone https://github.com/CodeWithRajatdev/cooked-cv.git
cd cooked-cv
npm install
npm run dev
```

Build & deploy to Cloudflare Workers:

```bash
npm run build
npx wrangler deploy
```

---

## Stack

- **Frontend:** React 19, TypeScript, Vite 8, Three.js
- **Backend & Hosting:** Cloudflare Workers (`wrangler.jsonc`), Workers AI, D1, Vectorize
- **Audio:** Bundled Lo-Fi / Rush / Funk office jukebox + Web Audio SFX
