# 0001. Skills and hooks live in the root .claude/

- Status: accepted (2026-12-01)

## Context

Claude Code loads `.claude/skills/` and `.claude/settings.json` only from the folder the session starts in. A session started at the repository root does not load `backend/.claude/` (experiments 4a–4d in [docs/wiki/architecture/claude-code-behavior.md](../../wiki/architecture/claude-code-behavior.md), Korean).

## Decision

Every skill lives in the root `.claude/skills/` with a folder prefix (`be-`, `fe-`, `design-`), and every safety hook lives in the root `.claude/settings.json`.

## Consequences

- One session at the root sees all skills and hooks.
- A session started in a sub-folder runs no hooks; the README lists this under Limits.
