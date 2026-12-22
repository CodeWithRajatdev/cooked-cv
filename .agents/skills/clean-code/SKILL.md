---
name: clean-code
description: No-slop, no-overengineering rules. Apply on every code write, edit, or review in Cooked CV.
---

# Clean Code (No Slop, No Over-Engineering)

## Before adding anything
1. **Does it need to exist?** YAGNI. No speculative config, plugin systems, or "future-proof" abstractions.
2. **Does it already exist?** Reuse the existing helper/component.
3. **Can the platform do it?** Prefer native: `fetch`, `speechSynthesis`, `Audio`, CSS animations, `navigator.clipboard`, `Blob` downloads. A library needs a reason in the commit message.

## Strip from every diff
- Comments that narrate the next line.
- `try/catch` around trusted internal code, and `catch (e) { console.error(e); throw e }`.
- `any`, `as unknown as`, `@ts-ignore`, non-null `!` used to silence the compiler.
- Nested `if/else` pyramids → early returns or a lookup table (e.g. `memeTag → asset`).
- Unused imports, dead variables, leftover `console.log`.

## Style
- Boring and direct beats clever. No identity wrappers or pass-through helpers.
- Explicit types at boundaries (API payloads, engine state). Avoid optional fields unless truly optional.
- No silent fallbacks that hide bugs. The one allowed fallback is the AI → demo payload path, and it must be visible (a small "offline roast" badge).
- Name things after the game: `dealDamage`, `playCard`, `bossTurn`, not `handleData2`.

## Minimal diff
- Change only what the task needs. No drive-by reformatting.
- Run the typechecker/linter (`tsc --noEmit`, project lint) before every commit.
