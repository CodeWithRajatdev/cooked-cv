---
name: planning
description: Scope and requirement discipline for Cooked CV. Use when starting a feature, when a request is vague, or when deciding whether something belongs in the MVP.
---

# Planning & Scope

## Ask before guessing
- If a request is ambiguous, ask 1–3 short questions. Pair every question with a recommended default so the answer can be "yes".
- Don't invent requirements. `CONTEXT.md` is the source of truth for scope.

## Four checks before building a feature
1. **Goal**: which step of the core loop does this serve? If none, it's out.
2. **Usage**: what does the player click/see, start to end?
3. **Data**: what types and state does it add? Write the type first.
4. **Edges**: empty input, huge input, API failure, slow network. What does the player see in each?

## MVP rule
- The fight loop must be playable on demo data before any AI work starts.
- New idea mid-build → add it to the "Cut" column in `CONTEXT.md`, don't build it.
- After 4:30 PM IST nothing new gets built. Bugs, deploy, video only.

## Keep context fresh
- Update `CONTEXT.md` file map after scaffolding and after any new top-level folder.
- Record any stack/provider decision as a short ADR in `docs/adr/NNNN-title.md` (context, decision, consequences; 10 lines max).
