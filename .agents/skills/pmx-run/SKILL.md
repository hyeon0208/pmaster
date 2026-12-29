---
name: pmx-run
description: The entry point for any change to this project. Use when asked to build or change a feature, only plan or spec one without code, fix a bug, refactor, or continue a TASKS.md item ("기능 구현", "기획만", "기능 정의", "버그 고쳐", "리팩터링", "이 작업 진행해", "이어서 해줘"). Load it first, before searching or reading code for such a request, even when the code may not exist yet. Picks the procedure for the task type, reads the built-in stage skills by path (planning, design, TDD, backend, frontend, infra, review, verify), gets an independent judge verdict, and lands the change per workflow.config.json. Not for questions or explanations that change no files.
---

# pmx-run in Codex

The procedure is one file for every AI. Read these two whole, in this order, before anything else, and follow them:

1. `.claude/skills/pmx-run/codex.md`: what you use in Codex for the Claude Code tools the skills name, and which commands need permission to run outside the sandbox.
2. `.claude/skills/pmx-run/SKILL.md`: the procedure. It names the other skills by path (`.claude/skills/<name>/SKILL.md`); read them there too.
