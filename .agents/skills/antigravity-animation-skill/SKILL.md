---
name: antigravity-animation-skill
description: Motion, easing, and animation patterns for Cooked CV (floating low-poly islands, sky wind ribbons, origami loader, fighter lunge/knockback, screen shake, and bullet rewrites). Use when adding, tuning, or reviewing CSS or JS animations.
---

# Antigravity Animation Skill

Purposeful motion rules and ready-to-use presets for **Cooked CV**. Every animation must clarify state, give tactile feedback, or keep the world alive without slowing down the player.

## Core rules

1. **Animate compositor properties only:** prefer `transform` and `opacity`. Avoid animating `width`, `height`, `top`, `left`, or `box-shadow` in hot loops.
2. **Keep interactive feedback fast:** hits, card lifts, popups, and flashes stay `≤ 400ms`. Only the CV bullet rewrite reveal and ambient world loops run longer.
3. **Never block the next move:** players must be able to click the next proof card immediately without waiting for an animation to finish.
4. **Always respect reduced motion:** wrap shake, bounce, and ambient float loops in `@media (prefers-reduced-motion: reduce)` and fall back to simple fades or static states.
5. **Re-trigger cleanly:** bump a React `key` (like `shakeKey` / `critKey`) or toggle a class instead of writing brittle `setTimeout` animation chains.

## When to use which preset

| Moment | Preset | Duration |
| :--- | :--- | :--- |
| Floating boss island idle | `island-float` | `5s–7s` infinite, staggered per island |
| Sky wind ribbons drifting | `wind-drift` | `14s–22s` linear infinite |
| Loading live AI roast | `origami-tumble` + `shadow-pulse` | `1.1s` infinite |
| World-select `<` / `>` switch | `world-enter` | `320ms` ease-out |
| Hovering a proof card | `translateY(-4px)` | `120ms` ease-out |
| Critical hit / strong proof | `lunge-right` + `crit-pop` | `280ms–380ms` |
| Backfire / wrong card | `hurt-flash` + `screen-shake` | `300ms–320ms` |
| Rewritten CV bullet reveal | `fade-in` | `320ms` |
| Meme reaction popup | `pop-in` | `240ms` |

## References

- See [presets.md](references/presets.md) for copy-paste CSS custom properties, easing curves, `@keyframes`, and the `prefers-reduced-motion` guard.
