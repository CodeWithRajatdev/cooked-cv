---
name: workflow
description: Incremental execution and git checkpoint rules for Cooked CV. Use for any multi-step coding session, commits, or before risky changes.
---

# Workflow & Version Control

## One change at a time
- One feature or fix per iteration. Finish, verify, commit, then move on.
- Smallest blast radius: touch only the files the task needs.

## Git checkpoints
- Commit **after every verified milestone** and **before every risky change** (provider swap, big refactor, dependency add).
- Message format: `feat: card hand + playCard`, `fix: HP below zero`, `chore: add sfx assets`. Short, specific.
- Repo must be **public on GitHub** and created after 11:45 AM IST Dec 22 2026. Push at least every milestone so there's a backup.
- `.env*` is gitignored from the first commit.

## Milestones worth a commit
1. Scaffold runs locally.
2. Fight playable on demo data.
3. Live roast via API.
4. TTS + fallback.
5. End screens + export.
6. Deployed URL works.

## Transparency
- When asked, explain the file map: page entry, engine, API routes, assets.
- Keep terminal commands minimal and readable.
- Before submission, run a fresh-context review pass (new agent session) with the `clean-code` skill.
