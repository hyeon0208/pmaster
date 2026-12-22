# Claude Instructions

@AGENTS.md

`AGENTS.md` is the rule source. This file adds only how to use Claude Code features here; do not copy rules into it.

- Skills: pick one from the table in `SKILLS.md`; they live in `.claude/skills/`. Only `pmx-run` (and in pmaster `pmx-start`, `pmx-adopt`) is model-invocable; the rest have `disable-model-invocation: true` and are read by path.
- Hooks (`.claude/settings.json`): the PreToolUse guard blocks writes to protected paths and workflow bypasses; the Stop hook runs `scripts/verify` while a task is In Progress, except where CI judges.
- Judge: the `judge` agent (`.claude/agents/judge.md`) gives the independent verdict that `pmx-run` asks for in projects where CI does not judge.
