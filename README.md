# pmaster
<!-- updated: 2026-12-04 -->

A project template and workflow for building services with AI coding agents, where mechanical checks and separate judges replace most human approval steps.

Languages: English | [한국어](README.ko.md) | [中文](README.zh.md)

> Status: under construction. Sections below are filled in as features land.

## What it is

## Quick start

Make a new project in another folder: `scripts/pmx-init` (terminal wizard) or `/pmx-start` in Claude Code (asks the same questions in conversation). `scripts/pmx-init --answers <file> --out <folder>` gives the same project for the same answers. The project gets only the chosen stack, its skills (`SKILLS.md`) and checks, a first commit and git hooks; run `npm ci` and `scripts/verify` there.

Connect an existing project instead: `scripts/pmx-init --adopt <repo>` or `/pmx-adopt`. It previews by default; `--yes` writes pmaster's checks, hooks and skills on branch `chore/pmx-adopt` without touching the project's code (only `AGENTS.md`, `CLAUDE.md` and `.gitignore` get lines appended). The project's own test commands go to `checks` in `workflow.config.json`.

## Required tools

Run `scripts/doctor` to check them.

## Layout

## How it works

See [docs/how-it-works.md](docs/how-it-works.md).

## Limits

- The agent-side guard (a PreToolUse hook) reads commands as text. Writes made by code, such as `node -e`, `python -c` or a script file, get past it. The git hooks, CODEOWNERS, branch protection and CI are what enforce. In a repository without GitHub (no remote, no branch protection) only the guard, the git hooks and local `scripts/verify` apply.
- `.pmaster/state/` (repeat counters) is not in git, so only the guard protects it.
- No hook checks the move of a task to Completed in `TASKS.md`. pmx-run moves it only after VERIFIED, and CI runs verify again. With `mainAutoCommit: false`, nothing checks the stretch before a person approves landing.
- Design and implementation screenshots are compared by the agent, not pixel by pixel.
- Removing tests or changing an approved acceptance item keeps verify failing even after a person agrees. The person merges with that check failing; there is no override yet.
- Hooks are registered in the root `.claude/settings.json`. A session started in a sub-folder (for example `examples/example-domain`) finds the skills and the judge agent but runs no hooks, so neither the guard nor the Stop hook applies. Start the session at the repository root and pass `--root <folder>`.
- An agent definition (such as `judge.md`) is read when the session starts. Changes to it apply from the next session.
- Skill and agent files are Markdown. verify does not check what they say; people review them.
- Self-correct groups mistakes by verify's failure signature. Lint and type errors that name an identifier get a different signature per identifier, so a repeat with different names is not counted as the same mistake.
- The mistake log (`.pmaster/mistakes.jsonl`) is not in git and not protected; deciding whether a mistake is already enforced and choosing the means is the agent's judgment. `scripts/prove-check` only shows that the new check catches the repro and passes on the base; whether it aims at the cause is for a person reviewing the `chore(correct)` commit.

## License

MIT. See [LICENSE](LICENSE).
