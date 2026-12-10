# pmaster
<!-- updated: 2026-12-10 -->

A project template and workflow for building services with AI coding agents, where mechanical checks and separate judges replace most human approval steps.

Languages: English | [한국어](README.ko.md) | [中文](README.zh.md)

## What it is

pmaster gives a new or existing project a fixed way of working for an AI coding agent (Claude Code first). A person approves what to build and what counts as done. After that, scripts decide whether the work is done: `scripts/verify` runs the checks and the approved acceptance items, `scripts/audit-run` looks for weakened tests, and a separate judge agent reruns both on a clean copy. A mistake that repeats becomes a new check.

```mermaid
flowchart LR
  A[pmx-init or pmx-adopt] --> B[pmx-plan: intent and acceptance items]
  B -->|person approves| C[pmx-run: build on a feature branch]
  C --> D[scripts/verify and audit-run]
  D -->|NOT VERIFIED| C
  D -->|VERIFIED| E[judge agent reruns on a clean copy]
  E --> F[scripts/land]
  F -->|person approves or merges the PR| G[main]
```

Where a person is asked (the full table is in the `pmx-run` skill):

| Step | Person |
|---|---|
| Intent and acceptance items of a feature | always approves |
| Design, plan of a large change, hard-to-reverse decision | approves |
| Landing on main | approves, or merges the pull request |
| Removing tests, changing an approved acceptance item | reviews; verify keeps failing until then |
| Deploy, data deletion, outside messages | always; the guard blocks deploy commands |

## Quick start

1. Clone pmaster and check the tools with `scripts/doctor`. If only Java fails, you can still make a project without a backend (see Required tools).
2. Make a new project in another folder with `scripts/pmx-init` (terminal wizard) or `/pmx-start` in Claude Code (the same questions in conversation). Or connect an existing project with `scripts/pmx-init --adopt <repo>` or `/pmx-adopt`.
3. In the project run `npm ci` (with a frontend also `(cd frontend && npm ci)`) and `scripts/verify --all`. Plain `scripts/verify` checks only what changed since the merge-base, so on a fresh project it runs no checks. Then ask the agent for a feature; the agent follows `pmx-plan` and `pmx-run`.

```sh
git clone https://github.com/hyeon0208/pmaster.git && cd pmaster
git config core.hooksPath .githooks
scripts/doctor
scripts/pmx-init
```

![The scripts/pmx-init wizard](docs/assets/pmx-init.gif)

Without a terminal (an agent, CI), use `scripts/pmx-init --answers <file> --out <folder>`. The file is JSON with the wizard's keys, as in `scripts/test/fixtures/pmx-init/default.answers.json`; the `/pmx-start` skill explains each key. The same answers give the same project. A new project gets only the chosen stack, its skills (`SKILLS.md`) and checks, a first commit and git hooks.

Connecting an existing project previews by default; `--yes` writes pmaster's checks, hooks and skills on branch `chore/pmx-adopt` without touching the project's code (only `AGENTS.md`, `CLAUDE.md` and `.gitignore` get lines appended). The project's own test commands go to `checks` in `workflow.config.json`.

## Support

| Area | Supported | Experimental | Not yet |
|---|---|---|---|
| Backend | Kotlin + Spring Boot | — | NestJS |
| Frontend | React + Vite | Next.js | Next.js full stack |
| Git mode (`scripts/pmx-init --mode`) | `fast` (feature branch → `main`, no PR), `team` (feature branch → `dev` by PR), `custom` | — | — |
| Design step | AI-written HTML page, none | — | Pen |
| Project setup | `pmx-init` (new), `pmx-adopt` (existing) | — | `pmx-update` (resync) |
| Documents | English, Korean, Chinese | — | — |
| Commits and pushes | a person runs the commands `scripts/land` prints (default); the AI with `git.autoCommit`, `git.autoPush` | — | — |
| Parallel sessions (`scripts/pmx-session`) | tmux, Herdr | cmux (built from its docs, not run yet) | other terminals: the command to run is printed |

Next.js becomes supported after it has been used on a real project.

## Required tools

Run `scripts/doctor` to check them. It exits 1 when a required tool is missing or too old.

| Tool | Needed | Used for |
|---|---|---|
| git | required | branches, hooks, landing |
| Claude Code (`claude`) | required | the agent, its hooks and skills |
| Node.js (version in `frontend/.nvmrc`) | required | scripts, checks, frontend |
| Java (version in `backend/build.gradle.kts`) | required | backend build and tests |
| Docker | required | local database (`scripts/dev-up`) |
| GitHub CLI (`gh`) | required | pull requests, CI status |
| gitleaks | required | secret scanning in git hooks and CI |
| Playwright and its Chromium | optional | screenshots in the `verify` skill |

Java is needed only for a Spring Boot backend: if doctor reports it missing or too old, install the JDK it names or choose no backend. Terraform is needed when infra is Terraform; doctor does not check it.

`scripts/doctor` also checks that git uses the hooks in `.githooks/` (`git config core.hooksPath .githooks`).

## Layout

| Path | What it holds | In a new project |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md` | Rules for the agent | yes |
| `SKILLS.md`, `.claude/skills/` | Which skill to use for which work, and the skills | chosen skills |
| `.claude/agents/judge.md`, `.claude/settings.json` | Judge agent; guard and Stop hooks | yes |
| `workflow.config.json` | Branch strategy, landing, limits ([docs/configuration.md](docs/configuration.md)) | yes |
| `product/` | `PRODUCT.md` and one folder per feature (intent, acceptance items, progress) | empty |
| `PLAN.md`, `TASKS.md` | Approved technical decisions, task list | yes |
| `backend/`, `frontend/`, `infra/`, `frontend/design/` | Stack starting points | chosen ones |
| `scripts/`, `.githooks/`, `.github/` | verify, audit-run, land, doctor; git hooks; CI | yes |
| `docs/` | How it works, configuration, ADRs, reference code | yes |
| `templates/` | Other stacks (Next.js) | as `frontend/` when chosen |
| `examples/` | A demo project with one feature ([examples/README.md](examples/README.md)) | no |
| `docs/project/` | Development records of pmaster itself | no |

## How it works

See [docs/how-it-works.md](docs/how-it-works.md).

## Agents

Claude Code is the main target: the guard (PreToolUse hook), the Stop hook, the skills and the judge agent are Claude Code features. Other agents (Codex and so on) read `AGENTS.md` and get the same verdicts from `scripts/verify`, the git hooks and CI, but not the guard or the Stop hook.

## Limits

- The agent-side guard (a PreToolUse hook) reads commands as text. Writes made by code, such as `node -e`, `python -c` or a script file, get past it. The git hooks, CODEOWNERS, branch protection and CI are what enforce. In a repository without GitHub (no remote, no branch protection) only the guard, the git hooks and local `scripts/verify` apply.
- `.pmaster/state/` (repeat counters) is not in git, so only the guard protects it.
- No hook checks the move of a task to Completed in `TASKS.md`. pmx-run moves it only after VERIFIED, and CI runs verify again. With `git.autoCommit: false` (the default), nothing checks that a person runs the printed commits in order; CI reruns the red check on the commits that reach a pull request or main.
- Design and implementation screenshots are compared by the agent, not pixel by pixel.
- Removing tests or changing an approved acceptance item keeps verify failing even after a person agrees. The person merges with that check failing; there is no override yet.
- Hooks are registered in the root `.claude/settings.json`. A session started in a sub-folder (for example `examples/example-domain`) finds the skills and the judge agent but runs no hooks, so neither the guard nor the Stop hook applies. Start the session at the repository root and pass `--root <folder>`.
- An agent definition (such as `judge.md`) is read when the session starts. Changes to it apply from the next session.
- Skill and agent files are Markdown. verify does not check what they say; people review them.
- Self-correct groups mistakes by verify's failure signature. Lint and type errors that name an identifier get a different signature per identifier, so a repeat with different names is not counted as the same mistake.
- The mistake log (`.pmaster/mistakes.jsonl`) is not in git and not protected; deciding whether a mistake is already enforced and choosing the means is the agent's judgment. `scripts/prove-check` only shows that the new check catches the repro and passes on the base; whether it aims at the cause is for a person reviewing the `chore(correct)` commit.
## License

MIT. See [LICENSE](LICENSE).
