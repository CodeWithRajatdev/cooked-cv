# AGENTS.md — Cooked CV

Always-on rules for any agent working in this repo. Read `CONTEXT.md` for the product, scope, and stack.
Detailed playbooks live in `.agents/skills/*/SKILL.md` and load on demand.

## Hard deadline

LARPATHON submission closes **6:00 PM IST, Dec 22 2026**. Every decision trades polish for "playable and deployed".
Feature freeze at **4:30 PM**. After that, only bug fixes, deploy, and the demo video.

## Skill router

| Task | Load these skills |
| :--- | :--- |
| New feature, vague ask, scope question | `planning`, `system-design` |
| Any code write or edit | `clean-code` (always) |
| Screens, components, CSS, animation, SFX/memes | `ui-ux` |
| API route, LLM/TTS call, env vars, deploy | `security`, `system-design` |
| Bug, error, "it doesn't work" | `verify-debug` |
| README, Devpost text, in-game copy | `copy-writing` |
| Committing, branching, milestones | `workflow` |
| Before saying "done" | `verify-debug` → Pre-completion gate |

## Non-negotiables

1. The **demo path works with zero network calls** (pre-baked roast JSON + audio). AI is an upgrade, never a dependency.
2. No API keys in client code or git history. All AI calls go through our server route.
3. No new dependency without checking the platform/stdlib first. Justify each one in the commit message.
4. Don't touch files outside the current task. One feature per commit.
5. Never claim done without running it in a browser and exercising the real flow.
6. Roasts target CV content only (buzzwords, missing metrics, vague claims). Never identity, names, schools, gender, age, nationality, or any protected trait.
