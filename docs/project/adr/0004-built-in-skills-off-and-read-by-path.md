# 0004. Built-in skills are off and read by path; folder skill folders are for the user's own skills

- Status: accepted (skill-chain, 2026-12-10)

## Context

Every model-invocable skill puts its description in every request. Many descriptions crowd the context, and similar ones make the model pick the wrong skill. Experiments with Claude Code 2.1.341 (skill-chain plan, S1–S4):

- A skill with `disable-model-invocation: true` is not shown to the model, and a Skill tool call to it is refused. Reading its `SKILL.md` and following it works.
- A session started at the root loads only the root `.claude/skills/`, even after it edits files in a sub-folder. A session started in `frontend/design/` loads the skills of that folder, `frontend/` and the root.
- Root hooks do not run in a session started in a sub-folder.

## Decision

- Only the entry skills stay on: `pmx-run` in every project, plus `pmx-start` and `pmx-adopt` in pmaster. Every other built-in skill has `disable-model-invocation: true`, and the chain reads it with `Read .claude/skills/<name>/SKILL.md`. A person can still run it with `/<name>`.
- Built-in skills stay in the root `.claude/skills/` (ADR 0001). Moving them into folders gains nothing, because the chain reads them by path, and a root session would not see them.
- A folder's `.claude/skills/` (for example `frontend/design/.claude/skills/`) is where a user adds skills for that area. They load when a session starts in that folder.

## Consequences

- The model sees one pmaster skill description in a project.
- The `pmx-run` description must catch planning-only, bug and refactor requests; a trigger test checks it.
- Sub-folder sessions still run no root hooks (README Limits).
