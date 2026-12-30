# pmaster
<!-- updated: 2026-12-29 -->

A way of working for AI coding agents (Claude Code first) that checks the AI understood what you meant before it builds, decides "done" from evidence instead of the AI's word, and keeps few skills in the agent's context.

Languages: English | [한국어](README.ko.md) | [中文](README.zh.md)

You use it as a project template: start a new project from it, or connect it to one you already have. You then ask for features in plain words; pmaster's skills and hooks take the request through planning, tests, checks and an independent verdict, and stop at the points where a person must decide.

## Why

- **The bottleneck moved.** Agents write code fast. What goes wrong is that they build something other than what you meant, and you find out late. pmaster makes the agent show its understanding (draft, questions, a plain restatement, a one-page summary) and a hook blocks code until your approval is recorded (a first layer; see Limits).
- **"Done" from the agent is not evidence.** Completion is decided by `scripts/verify` against acceptance items you approved, `scripts/audit-run` (weakened tests), and a second run of both with the base branch's own scripts: in CI where work goes through pull requests, by a separate judge agent elsewhere.
- **More skills do not make an agent smarter.** Every skill the model can call puts its description into every request; many similar ones crowd the context and the model picks the wrong one. pmaster keeps one entry skill on and reads the rest only when a step needs them.

| | Prompting directly | Piling up skills | pmaster |
|---|---|---|---|
| Did the AI understand the intent? | you notice after the code is written | depends on which skill fires | restated and approved before any code; code is blocked until then |
| Who says it is done? | the agent | the agent | `scripts/verify`, `audit-run`, rerun by CI or a judge agent |
| Always in the context | your prompt | every skill description | `AGENTS.md`, one entry skill, a list of docs and a one-line stage |
| A repeated mistake | corrected again by hand | maybe another skill | turned into a check (`pmx-correct`) |

## Quick start

Needs git, Claude Code, Node.js, Docker, GitHub CLI and gitleaks; Java only for a Spring Boot backend (see Required tools).

```sh
git clone https://github.com/hyeon0208/pmaster.git && cd pmaster
git config core.hooksPath .githooks
scripts/doctor
scripts/pmx-init
```

1. Run the `git config` line yourself: the guard blocks an agent from changing hook settings. `scripts/doctor` lists missing tools and exits 1 if one is required. If only Java fails (it names the version it needs), you can still make a project without a backend.
2. `scripts/pmx-init` shows one question per screen with your progress, the answers so far and what each choice means. It asks the document language, service name, size, setup (screens and server apart, server only or screens only), stacks, folder structure, Git mode and folder; for a screen stack it shows the folders you get, and on the last screen you can change any answer. Then it makes a new project with only what you chose, a first commit and git hooks. In Claude Code, `/pmx-start` asks the same questions in conversation.
   For an existing project, run `scripts/pmx-init --adopt <repo>` (a preview), then add `--yes` to write pmaster's checks, hooks and skills on branch `chore/pmx-adopt` (or use `/pmx-adopt`). The project's code is not changed; only `AGENTS.md`, `CLAUDE.md` and `.gitignore` get lines appended, and its test commands go to `checks` in `workflow.config.json`. A repository without a GitHub `origin` needs an answers file with `githubOwner` (the CODEOWNERS owner): print the draft with `--print-answers`, add the key, and pass it with `--answers <file>`. A project with its own root `package.json` (a Next.js app at the top, for example) keeps it and its lock unchanged. Every Next.js, React + Vite and Spring Boot app is found wherever it is and proposed as `apps` (folder, stack, roles) with its own `check` or `test` command; correct the list before you add `--yes`. What adopt cannot decide, such as an app of another stack, is listed under `To check`. In a connected project only pmaster's own scripts and `scripts/lib/` are protected, so the app's other `scripts/` files stay editable. `--yes` stages the files without committing. Then a person reviews and commits them, turns on the hooks with `git config core.hooksPath .githooks`, runs `npm ci && scripts/verify --all`, and merges `chore/pmx-adopt` into `main`.
3. In the project: `npm ci` (with a frontend also `(cd web && npm ci)`), then `scripts/verify --all`. Plain `scripts/verify` checks only what changed since the base branch, so on a fresh project it runs no checks. To put the project on GitHub, run `scripts/pmx-config github` in a terminal and pick private or public: it makes the repository, uploads `main` after a secret scan and sets the protection rule. In a project that is on GitHub already it only sets the rule.
4. Start your first feature: open `claude` in the project folder and ask in your own words, for example "add a coupon to the cart". The `pmx-run` skill picks it up and starts planning: it asks questions in rounds with recommended answers, restates the plan, and shows a one-page summary with acceptance items for you to approve. Code starts after that.

![The scripts/pmx-init wizard](docs/assets/pmx-init.gif)

Without a terminal (an agent, CI), use `scripts/pmx-init --answers <file> --out <folder>`. The file is JSON with the wizard's keys, as in `scripts/test/fixtures/pmx-init/default.answers.json`; `githubOwner` is required, and `"none"` turns off backend, frontend, design or infra; the `/pmx-start` skill explains each key. The same answers give the same project.

Later, to take a newer pmaster release into a connected project, type `/pmx-update` in it (or run `scripts/pmx-update`, a preview). It lists what the release changes: pmaster files replaced, added or deleted, files your project changed (kept unless you choose the new one or a merge), settings added to `workflow.config.json`, and changes that weaken a safety check at the top (found by the script, such as a dropped CI step, or stated by the release). Once a release key is registered, a release tag it did not sign is refused. You apply it yourself in a terminal outside Claude Code (the script refuses `--yes` inside it); it writes on a new branch `chore/pmx-update-<version>` in a worktree beside the project (your checkout stays as it is until you merge) and runs `scripts/verify` there. Projects record their pmaster files in `.pmaster/installed.json`; one connected before that record existed is updated from a pmaster clone with `scripts/pmx-update --project <path>`.

## What happens to one feature

```mermaid
flowchart LR
  A[request in plain words] --> B[pmx-run]
  B --> C[planning: questions, intent, restate, one-page summary]
  C -->|person approves| D[failing tests first]
  D --> E[build in small test-first steps]
  E --> F[scripts/verify]
  F -->|NOT VERIFIED| E
  F -->|VERIFIED| G[pmx-review, then CI or a judge agent with the base's checks]
  G --> H[scripts/land prints commits and merge command]
  H -->|person runs them or merges the PR| I[main or dev]
```

Where a person is asked (the full table is in the `pmx-run` skill):

| Step | Person |
|---|---|
| Intent and acceptance items of a feature | always approves |
| Design, plan of a large change, hard-to-reverse decision | approves |
| Commits and pushes | runs the commands `scripts/land` prints (default). `scripts/pmx-config ai` asks how far the AI may go: show commands, commit, up to a pull request, or up to overnight merging |
| Merging into `main` or `dev` | always: runs the printed merge command, or merges the pull request |
| Removing tests, changing an approved acceptance item | reviews; verify keeps failing until then |
| Deploy, data deletion, outside messages | always; the guard blocks deploy commands |

## Six ideas and what enforces them

Rules that matter are checks or hooks, not sentences in `AGENTS.md`; the text keeps only what needs judgment. The full table of rules and what enforces each is "Enforced Rules" in [AGENTS.md](AGENTS.md).

| Idea | What it means | Enforced by |
|---|---|---|
| Intent first | the AI's understanding is checked by a person before it builds | `pmx-plan` chain (interview when the goal is unclear, grilling, restate, intent check, one-page approval); the plan gate hook blocks code outside `product/` until approval is recorded, then the code of the apps with screens until the design is approved, and again when the approved design changes |
| Done from evidence | tests first; no verdict and evidence, no "done" | `scripts/verify` (red check, approved criteria, test count), `scripts/audit-run`, the CI job `Verify (base checks)` or the `judge` agent, the Stop hook |
| Structure over text | rules are lint, types and scripts | guard hook (protected paths, workflow bypasses), git hooks, CI, `npm run check:*` |
| Few skills | only what the current step needs is in the context | see the next section |
| The flow moves without knowing commands | one entry skill and hooks open the next step; a new session shows where the work stopped and "resume" (or "이어서 해줘", "接着做") picks it up there, in the `docsLanguage` of the project | `pmx-run`, the stage line on every prompt, `/pmx-status` (`scripts/pmx-status`), the Stop hook |
| Mistakes become structure | a repeat becomes a check, not another reminder | `.pmaster/mistakes.jsonl`, `scripts/mistakes`, `pmx-correct`, `scripts/prove-check` |

## Too many skills pollute the context

What the model always sees is kept small, in one place each:

- **One entry skill on.** In a project only `pmx-run` is model-invocable (in pmaster also `pmx-start` and `pmx-adopt`). The stage skills (planning, TDD, review, backend, frontend, infra, verify) have `disable-model-invocation: true`; `pmx-run` reads them by path when a step needs one. A person can still run one with `/<name>`. Why: [ADR 0004](docs/project/adr/0004-built-in-skills-off-and-read-by-path.md).
- **Your own skills go where they are used.** A skill you add for screens goes in `web/.claude/skills/` (for design pages, `design/.claude/skills/`) and loads only in a session started in that folder; such a session runs no hooks (see Limits). The design step also reads the ones for design pages from a session started at the root.
- **Duplicates are reported.** `npm run check:skills` compares descriptions across the project, your user skills and your plugins, and recommends one skill to keep (nothing is merged). A SessionStart hook runs it when the set of skills changes.
- **Docs are listed, not loaded.** No `CLAUDE.md` imports a doc body. A session starts with one line per doc; the docs guard hook makes the agent read the docs a change needs (the feature's intent, the topics that cover the code) before it may edit. `/pmx-ask <question>` answers from the docs and names the doc and line. Give a document with `/pmx-wiki` and it is filed into the wiki after you approve the plan.
- **Stack knowledge lives in one place**, `docs/reference-code/`, and only the folder for the project's stack is read.
- **Not yet:** measuring each skill and removing the ones that no longer help is planned as a separate feature. Today, `scripts/eval-skills` only checks by hand that `pmx-run` is called for change requests and not for questions.

## Support

| Area | Supported | Experimental | Not yet |
|---|---|---|---|
| Backend | Kotlin + Spring Boot | — | NestJS |
| Frontend | React + Vite | Next.js | Next.js full stack |
| Git mode (`scripts/pmx-init --mode`) | `fast` (feature branch → `main`, no PR), `team` (feature branch → `dev` by PR), `custom` | — | — |
| Design step | AI-written HTML page, none | — | Pen |
| Project setup | `pmx-init` (new), `pmx-adopt` (existing) | `pmx-update` (a newer pmaster release) | — |
| Documents | English, Korean, Chinese | — | — |
| Commits and pushes | a person runs the commands `scripts/land` prints (default); the AI, as far as `scripts/pmx-config ai` lets it | — | — |
| Parallel sessions (`scripts/pmx-session`) | — | tmux, Herdr, cmux | other terminals: the command to run is printed |
| Reviews by other models in `pmx-review` (`scripts/review`; `scripts/cross-review` sends to all at once; off by default, Claude fills any seat a model cannot) | — | Gemini, OpenRouter, Groq, Codex CLI (also with your ChatGPT subscription, asked once per project), OpenAI-compatible | — |

Next.js becomes supported after it has been used on a real project. What "experimental" means for sessions and cross review is under Limits.

## Required tools

Run `scripts/doctor` to check them. It exits 1 when a required tool is missing or too old.

| Tool | Needed | Used for |
|---|---|---|
| git | required | branches, hooks, landing |
| Claude Code (`claude`) | required | the agent, its hooks and skills |
| Codex CLI (`codex`, checked with 0.163.0) | optional | the same flow in Codex; one more reviewer in Claude Code |
| Node.js (version in `frontend/.nvmrc`) | required | scripts, checks, frontend |
| Java (version in `backend/build.gradle.kts`) | required | backend build and tests |
| Docker | required | running the app locally with `compose.yaml` (`scripts/dev-up`) |
| GitHub CLI (`gh`) | required | pull requests, CI status |
| gitleaks | required | secret scanning in git hooks, CI and cross review |
| Playwright and its Chromium | optional | screenshots in the `verify` skill |

Java is needed only for a Spring Boot backend: if doctor reports it missing or too old, install the JDK it names or choose no backend. `scripts/verify` itself does not need Docker. Terraform is needed when infra is Terraform; doctor does not check it.

`scripts/doctor` also checks that git uses the hooks in `.githooks/` (`git config core.hooksPath .githooks`).

## Layout

| Path | What it holds | In a new project |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md` | Rules for the agent (`CLAUDE.md` is one line, `@AGENTS.md`); each area folder has its own | yes |
| `SKILLS.md`, `.claude/skills/` | Which skill to use for which work, and the skills | chosen skills |
| `.claude/agents/judge.md`, `.claude/settings.json` | Judge agent; hooks | yes |
| `workflow.config.json` | Git mode, sessions, cross review, limits ([docs/pmaster/configuration.md](docs/pmaster/configuration.md)) | yes |
| `product/` | `PRODUCT.md` (policy), `GLOSSARY.md` (the words of the service and their code names) and one folder per feature: intent, acceptance items, progress, implementation plan, cross review | empty |
| `PLAN.md`, `TASKS.md` | Chosen stack and hosting, task list | yes |
| `docs/wiki/`, `docs/adr/` | The service wiki with its generated index (how things work now), and why they were chosen | yes |
| `backend/`, `frontend/`, `infra/`, `frontend/design/` | Stack starting points | chosen ones, with `frontend/` as `web/` and `frontend/design/` as `design/` |
| `compose.yaml`, `compose.override.yaml` | App, database and frontend (deploy-safe), dev-only additions | with a backend |
| `scripts/`, `.githooks/`, `.github/` | verify, audit-run, land, doctor and the hooks' code; git hooks; CI | yes |
| `docs/pmaster/` | How to use pmaster: what to say or type, how it works, settings, the files it makes | yes, in the project's language |
| `docs/reference-code/`, `docs/experts/` | Conventions of each stack, viewpoints for the stages | chosen ones |
| `templates/` | Other stacks (Next.js) | as `web/` when chosen |
| `examples/` | A demo project with one feature ([examples/README.md](examples/README.md)) | no |
| `docs/project/` | Early decisions of pmaster itself | no |
| `THIRD_PARTY_NOTICES.md` | Licenses of the skills taken from other projects | yes |

## How it works

The hooks, planning steps, skills, documents, git modes and verify in detail: [docs/pmaster/how-it-works.md](docs/pmaster/how-it-works.md). What to say or type for what you want: [docs/pmaster/README.md](docs/pmaster/README.md).

## For contributors: where to change what

Start with [CONTRIBUTING.md](CONTRIBUTING.md) (setup, the checks a pull request must pass, protected paths). Why things are the way they are: [what each feature added and why](docs/wiki/features/built-features.md) (in Korean) and the decisions in [docs/project/adr/](docs/project/adr/).

| To change | Look at |
|---|---|
| Support a new terminal for parallel sessions | one file `scripts/lib/terminals/<name>.mjs` exporting `name`, `order`, `detect(env)` and `open(ctx)`, tests in `scripts/test/parallel-sessions.test.mjs` |
| Add a setting | `workflow.schema.json` and the table in `docs/pmaster/configuration.md` in the same change; `npm run check:config` |
| A hook (what is blocked, when) | `.claude/settings.json` and its file in `scripts/lib/` (`guard.mjs`, `plan-gate.mjs`, `docs-guard.mjs`, `stage-line.mjs`, `skills-hook.mjs`, `stop-hook.mjs`) |
| What verify checks | `scripts/lib/verify/` |
| A built-in skill | `.claude/skills/<name>/SKILL.md`, its row in `SKILLS.md`, and `BUILTIN` in `scripts/check-skills.mjs` |
| The judge | `.claude/agents/judge.md` |
| A stack's conventions | `docs/reference-code/<area>/<stack>/` (English only) |
| What a new project gets | `scripts/lib/install/` |
| README or `docs/pmaster/` | the English file first, then `.ko.md` and `.zh.md`; `npm run check:docs` |

`.claude/`, `.github/`, `.githooks/`, `scripts/`, `workflow.*.json`, `.gitleaks.toml` and `.gitleaksignore` are protected: Claude Code shows the agent's edit and asks you, and where it cannot ask, the agent prepares a patch and you apply it. The agent's file tools (Read, Grep, Edit, Write) do not open `.env` files (`.env.example` stays open; Bash commands are not stopped); a `.env` file the project commits on purpose goes in `committedEnvFiles` and only a person commits it.

## Agents

Claude Code is the main target. Codex CLI works too: open the project with `codex`, trust the hooks of `.codex/hooks.json` once in `/hooks` (again after each change of that file), and the same guard, plan gate, docs guard, stage line and Stop hook run there, with the same skills and judge. Without that trust Codex leaves the hooks out in silence, and `scripts/verify` refuses. What differs is in `docs/pmaster/how-it-works.md`. Other agents read `AGENTS.md` and get the same verdicts from `scripts/verify`, the git hooks and CI, but no hooks.

## Limits

- The agent-side hooks (guard, plan gate, docs guard) read tool calls and commands as text. The guard also sees shell file commands (`sed -i`, `cp`, `mv`, `rm`) and MCP tool paths on protected paths, but not writes made by code, such as `node -e`, `python -c` or a script file. Autonomous work is kept from stopping or deleting other services' Docker containers and volumes in the same way: a `docker` command inside a script, or one that changes the data in a volume, gets past the guard, so back up a database you cannot lose. The plan gate and the docs guard see only the file tools (Edit, Write), shell redirects (`>`) and `tee`: a change through `sed -i`, `cp`, `mv`, `rm`, code or an MCP tool gets past them. The git hooks, CODEOWNERS, branch protection and CI are what enforce. In a repository without GitHub (no remote, no branch protection) only the hooks, the git hooks and local `scripts/verify` apply.
- An Edit or Write of a protected source file is not blocked but put to Claude Code's permission prompt, where the person reads the diff and answers; modes with no prompt keep it blocked and a person runs `! git apply`. No approval record is kept, so the agent cannot fake one.
- The plan gate works only while a feature task is In Progress in `TASKS.md` (pmx-run puts it there first). It checks that an approval line is recorded; the agent writes that line after a person approves, so it records approval, it does not prove it. The same holds for a design: its line carries a key of the drafts, so a later change is noticed, but not a change of a file outside the design folder that a draft loads. Screen code in a folder that is not in `apps` stays open.
- `.pmaster/state/` (repeat counters, red runs, docs read) is not in git, so only the guard protects it.
- No hook checks the move of a task to Completed in `TASKS.md`. pmx-run moves it only after VERIFIED, and CI runs verify again. With `git.autoCommit: false` (the default), nothing checks that a person runs the printed commits in order; CI reruns the red check on the commits that reach a pull request or main.
- Design and implementation screenshots are compared by the agent, not pixel by pixel.
- Removing tests or changing an approved acceptance item keeps verify failing even after a person agrees. The person merges with that check failing; there is no override yet.
- `pmx-init --adopt` leaves a root `package.json` and its lock as they are. It reads the npm scripts `check` and `test` and `./gradlew test`; other commands (pnpm, yarn, Maven, another language) go in `checks` of the answers by hand. The preview lists every refused file.
- Hooks are registered in the root `.claude/settings.json`. A session started in a sub-folder (for example `examples/example-domain`) finds the skills and the judge agent but runs no hooks. Start the session at the repository root and pass `--root <folder>`.
- An agent definition (such as `judge.md`) is read when the session starts. Changes to it apply from the next session.
- Skill and agent files are Markdown. verify does not check what they say; people review them.
- Self-correct groups mistakes by verify's failure signature. Lint and type errors that name an identifier get a different signature per identifier, so a repeat with different names is not counted as the same mistake.
- The mistake log (`.pmaster/mistakes.jsonl`) is not in git and not protected; deciding whether a mistake is already enforced and choosing the means is the agent's judgment. `scripts/prove-check` only shows that the new check catches the repro and passes on the base; whether it aims at the cause is for a person reviewing the `chore(correct)` commit.
- Parallel sessions: tmux and Herdr windows were opened once during development; cmux follows its docs and has not been run. The automated tests use fake terminal programs.
- Cross review has been tested only against a local fake server and fake `codex` and `claude` commands, not real outside APIs. The hooks in Codex were checked with the real Codex CLI 0.163.0 on macOS against a local fake model server, for both ways its models call tools, not in a session with a real model. Free tiers may train on what is sent, and so may a personal ChatGPT account unless its "Improve the model for everyone" setting is off. That Codex cannot read your other files during a review was checked with its own sandbox command on macOS only, without a real review.
- Skills are not yet measured or removed automatically (see "Too many skills pollute the context").

## License

MIT. See [LICENSE](LICENSE). Skills taken from other projects keep their licenses: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
