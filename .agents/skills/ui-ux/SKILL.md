---
name: ui-ux
description: Visual direction, interface quality, and motion rules for Cooked CV. Use when building screens, components, styling, animations, memes, or sound.
---

# UI/UX Craft

## Bans
- No purple-blue SaaS gradients, generic hero sections, or default-font-on-white.
- No fixed pixel layouts that break on a laptop vs. projector vs. phone. Use flex/grid, `clamp()`, relative units.

## Stage 1 — Direction
- Identity: **courtroom / fighting-game HUD meets meme soundboard**. Dark background, one loud accent (e.g. hazard yellow or ketchup red), chunky display font for HP/hits, mono font for CV text.
- Focal points per screen: boss + HP bar top, CV bullet center, card hand bottom. One thing should obviously be clickable at any moment.
- Memes are reactions, not wallpaper: one popup per event, then gone.

## Stage 2 — Interface quality
- Readable at demo distance: CV text ≥ 16px, HP numbers big.
- Keyboard: cards selectable with 1–8 keys, Enter to confirm. Visible focus states.
- States for every async step: loading ("recruiter is reading your CV..."), error (falls back to offline roast), empty paste (disabled button + hint).
- Audio needs a user click to start (browser autoplay rules). The "Start fight" button is that click.
- Mute toggle always visible.

## Stage 3 — Motion with purpose
- Allowed: hit-stop + screen shake on damage, HP bar drain, bullet strike-through → rewrite, card lift on hover, CRIT flash.
- Keep each animation ≤ 400ms except the bullet rewrite. Respect `prefers-reduced-motion` (drop shake, keep fades).
- Remove any animation that delays the next player action.
