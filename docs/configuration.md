# Configuration (`workflow.config.json`)

Checked by `npm run check:config` against [`workflow.schema.json`](../workflow.schema.json). Unknown keys and wrong types fail.

When a feature adds a key, it updates the schema and this table in the same change.

`$schema` only points editors at the schema for completion, descriptions and warnings, so it is not listed below.

Old keys `branchStrategy`, `mainAutoCommit`, `mainLanding` and `autoPush` (before git-modes) fail `check:config`, which prints the `git` block that behaves the same and the `scripts/pmx-init --mode` command to switch.

| Key | Type | Default | Owner feature | Meaning |
|---|---|---|---|---|
| `maxIterations` | integer ≥ 1 | 3 | verify-loop | Times in a row the Stop hook may block a stop on a failed `scripts/verify`; then it allows the stop and records the cause in `progress.md` |
| `maxSameFailure` | integer ≥ 1 | 3 | agent-flow | Times the same failure signature (check or acceptance id plus first error line, numbers removed) may repeat before the agent stops and records the attempts in `progress.md`. The count starts again when more acceptance items pass |
| `git.mode` | `fast`, `team` or `custom` | `fast` | git-modes | Preset name. `fast`: feature branch → `main`, no pull request. `team` (gitflow): feature branch → `dev` by pull request; `main` moves when a person releases. In both the AI does not commit or push. `custom`: the four values below are yours. The values decide what happens; when they differ from the preset, `check:config` says it is custom (a note, not a failure). No `git` block behaves like `fast`. Switch with `scripts/pmx-init --mode <mode>` (in a project too; `custom` keeps the current values) |
| `git.mergeInto` | `main` or `dev` | `main` | git-modes | The branch finished work is merged into; feature branches start from it and verify compares with it. Every task gets its own feature branch. Merging is always a person: the command `scripts/land` prints, or a pull request |
| `git.needPR` | boolean | `false` | git-modes | `true`: work reaches `mergeInto` only through a pull request a person merges (`pmx-init --github` makes GitHub require it). `false`: a person runs `git merge --ff-only` and pushes; pre-push allows that fast-forward push of `mergeInto` (never a force push, never the other of `main`/`dev`) |
| `git.autoCommit` | boolean | `false` | git-modes | `false`: the AI never commits (the guard blocks `git commit`, `cherry-pick`, `revert`, `am`). `scripts/land` verifies the working tree and prints the commits for a person: criteria and tests first (`test: <feature> acceptance criteria`), then the change. verify checks red from its own recorded failing run (`.pmaster/state/red.json`, with test file hashes; changed tests are rerun without the implementation and must fail there). `true`: the AI commits on the feature branch |
| `git.autoPush` | boolean | `false` | git-modes | `true`: the AI pushes the feature branch and, with `needPR`, opens the pull request. `false`: it prints the command (the guard blocks `git push` and `gh pr create`). Never `main` or `dev`. No effect while `autoCommit` is false |
| `sessions.newTerminal` | boolean | `true` | parallel-sessions | `true`: `scripts/pmx-session open <task>` starts `claude` in a new terminal session (tmux, Herdr, cmux) in the task's worktree. `false`, or a terminal it does not know: it prints the command to run instead |
| `sessions.closeWhenDone` | boolean | `false` | parallel-sessions | `false`: the session's window stays when `claude` ends, since it may hold something important. `true`: it closes |
| `design` | `ai` or `none` | `ai` | agent-flow | Design step before screen features. `ai`: HTML page the agent writes. `pen` is not supported yet |
| `docsLanguage` | `en`, `ko` or `zh` | `en` | pmx-init | Language of the project documents (PRODUCT.md, intent, progress, TASKS, PLAN). Rule files (AGENTS.md) and skills stay as shipped. `TASKS.md` headings and field names stay English because `scripts/verify` reads them |
| `selfCorrect.threshold` | integer ≥ 2 | 2 | self-correct | Distinct tasks of one root that fail with the same signature before `pmx-correct` turns it into a check or a guidance line (`scripts/mistakes due`) |
| `selfCorrect.userThreshold` | integer ≥ 1 | 1 | self-correct | Times a person states a rule to keep before `pmx-correct` acts on it |
| `selfCorrect.autoApply` | boolean | `true` | self-correct | Apply unprotected corrections directly. Protected ones (scripts, lint, Konsist, skills) are always a patch a person applies with `! git apply` |
| `checks` | array of `{name, cwd, command, paths, needs?}` | — | pmx-adopt | The project's own test and check commands for an existing project (`scripts/pmx-init --adopt` drafts them). When set, `scripts/verify` runs these instead of `backend-test`, `frontend-check` and `frontend-check-api`: each runs `command` in `cwd` when a changed path matches `paths` (`dir/` = that folder, otherwise the exact path), and always with `--all`. `needs` lists commands that must exist; `npm` also needs `node_modules` in `cwd`. Root checks, `reference-versions`, Terraform and secrets are unchanged |
| `stack.backend`, `stack.frontend` | string | — | agent-flow | Stack names that pick the reference folder. Must match the build files; `scripts/verify` fails on a mismatch |
