---
name: verify-debug
description: Debugging protocol and the mandatory verification gate for Cooked CV. Use for any bug or error, and before claiming any task is done.
---

# Debugging & Verification

## Debug protocol
1. **Locate**: read the exact error, stack trace, network tab, and the files involved. No guessing.
2. **Root cause**: trace how state actually flows (engine → UI, client → API → provider). No band-aids that hide the symptom.
3. **Fix minimally**, then re-run the exact failing scenario.

## Verification gate (run before saying "done")
1. Start the real app (`dev` server or deployed URL).
2. Play it like a judge:
   - Demo fight: win once, lose once.
   - Paste a different CV and a different boss: confirm roasts and card scores change (not hardcoded).
   - Kill the network / break the key: confirm offline roast + `speechSynthesis` fallback kicks in.
3. Check the math: damage × streak multiplier matches what the HP bar shows; HP never goes below 0 or above max.
4. Report concrete proof (command output, what was clicked, what appeared) and any known gaps.

## Project checklist (reuse every milestone)
- [ ] `tsc --noEmit` and lint pass
- [ ] Demo fight playable start → end with no console errors
- [ ] Live AI fight works with a pasted CV
- [ ] Voice plays after the start click; mute works
- [ ] Works on a second browser / phone width

## Pre-completion gate
- [ ] Only task-relevant files changed
- [ ] No new deps without reason, no dead code
- [ ] No `any`/junk comments/deep nesting
- [ ] Boundaries intact (no game rules in UI, no keys in client)
- [ ] UI responsive, states handled
- [ ] No exposed secrets; API route rate-limited
- [ ] Actually run and tested
- [ ] Handoff: what changed, how verified, open edges (1–5 lines)
