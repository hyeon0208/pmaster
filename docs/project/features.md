# Features

What each pmaster feature added, why, and what came out. In build order; the numbers are the pull requests.

| Feature | What | Why | Result |
|---|---|---|---|
| verify-loop (#1) | `scripts/verify`, Stop hook, one CI verify job, `examples/example-domain` pilot | An agent saying "done" is not evidence; completion needs a check the agent did not write | Only VERIFIED counts as done, locally and in CI |
| reference-code (#2) | `docs/reference-code/<area>/<stack>/`, version check in verify, experimental Next.js | Conventions live in one place the agent reads before coding | Build file versions fail verify when they drift from the reference |
| agent-flow (#3) | Guard hook, `judge` agent, `audit-run`, `scripts/land` | The author of a change should not be the one who approves it | Commits and landing happen only after VERIFIED, a passing audit and an independent verdict |
| self-correct (#4, #5) | Mistake log, `scripts/mistakes due`, `pmx-correct`, `scripts/prove-check` | The same mistake should not need the same correction twice | Repeats and stated rules become proven checks or guidance lines |
| pmx-init (#6) | Wizard and installer | Starting a project should give only the chosen stacks and skills, with hooks on | New projects verify on their first commit |
| pmx-adopt (#7) | `scripts/pmx-init --adopt` | Existing projects need the same checks without a rewrite | Only added lines in `AGENTS.md`, `CLAUDE.md`, `.gitignore`; existing code untouched |
| fewer-interventions (#8, #9) | `mainLanding: pr`, CI wait in `pmx-run` | People should approve outcomes, not every step | `main` moves only when a person merges a green pull request |
| oss-docs | Three-language docs, stricter `check-docs`, English rule files, `check-private` | A public release needs docs anyone can follow and no private data | v1.0.0 |
| reference-en (#11) | Reference guides in English, Korean kept as `*.ko.md` | Contributors outside Korea read the conventions too | `check-docs` compares each `.ko.md` with its English base |
| docker-terraform | `compose.yaml` + `compose.override.yaml`, Terraform modules and environments | One command should start the whole app, and environments should differ only in values | `docker compose up` for dev, `scripts/compose-deploy` for deploy; `infra/environments/dev/` and `prod/` |
| git-modes (#14) | One `git` block (`mode`, `mergeInto`, `needPR`, `autoCommit`, `autoPush`), `scripts/pmx-init --mode` | People should read one setting and know who commits, pushes and merges | By default the AI neither commits nor pushes; `scripts/land` prints the commands |
| skill-chain (#13, #15) | `pmx-run` as the only visible skill, planning chain, plan gate, stage line, duplicate-skill check | Many skill descriptions pollute the context, and code should wait for an approved intent | Stage skills are read by path; code outside `product/` is blocked until approval |
| parallel-sessions (#17) | `scripts/pmx-session plan/open/results`, terminals in `scripts/lib/terminals/` | Independent tasks can run at once without stepping on each other | Worktree and new tmux, Herdr or cmux session per task, commit commands gathered at the end |
| cross-review (#16) | `scripts/cross-review`, `scripts/pmx-config cross-review` | One model's judgment can miss what another sees | Off by default; reviewers do not see each other and the main model decides point by point |
| review-unify | `pmx-review` for plans and code, `scripts/review`, `scripts/lib/review/lineup.mjs`, `review.reviewers` | Reviews were split in two places and went to zero reviewers when outside keys failed | A min-max range set once at the start, the size picks inside it, every perspective covered by an expert persona, a fresh-start seat, Claude fills any seat an outside model cannot; autonomous work uses the same range for its merge gate |
| one-reviewer-default | `riskyPath` in `scripts/lib/review/lineup.mjs`, the `risky:` line in progress.md, `reviewers: default` | Small work waited for several reviewers | Without a number from the person 1 reviewer, 2 or 3 for risky work; the person's number always wins (`docs/adr/0022`) |
| docs-guard (#18) | Docs guard hook, generated `docs/INDEX.md`, one-page `PLAN.md` | Doc bodies in `CLAUDE.md` fill the context; the needed ones should be read when a change needs them | A change is blocked until its required docs are read in the session |
| ai-docs-english | The `*.ko.md` reference guides are gone; `check-docs` refuses a translation in pmaster's `docs/reference-code/` | Only the AI reads those guides, and it reads the English ones; every change had to be written twice | One English file per guide; translations of README, how-it-works and documents stay |
