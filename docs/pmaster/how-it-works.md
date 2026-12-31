# How it works
<!-- updated: 2026-12-31 -->

Languages: English | [한국어](how-it-works.ko.md) | [中文](how-it-works.zh.md)

## Flow

A project starts from `scripts/pmx-init` (an existing one is connected with `scripts/pmx-init --adopt`, whose `checks` replace the default backend and frontend checks): answers go to `pmx-init.answers.json` and `workflow.config.json`. Every change request goes through the `pmx-run` skill, which picks the procedure for the task type (feature, planning only, bug, refactor) and reads the stage skills listed in `SKILLS.md`. A large change is cut into pieces before any code, each one task and one pull request that can be merged alone. `scripts/pmx-session plan` shows the files of each piece, which may run at the same time (no depends between them, no shared files, different features) and the order to merge them in. A person picks parallel or one after another; without a clear yes, and where `git.autoMerge` is on, they are done one after another. For parallel work `scripts/pmx-session open` gives each parallel task its own worktree and a new terminal session that starts from a short handoff file. `scripts/pmx-session prs` lists the open pull requests of the tasks in merge order: link, what changes, check results and why each has its place.

## Planning

A feature is planned in `product/features/<slug>/` before any code, in a fixed order:

1. Interview (`pmx-interview`) only when who uses it, why, and what success is are unclear; otherwise one line says why it was skipped, so a person can overturn it.
2. Intent draft (`intent.md`).
3. Grilling (`pmx-grill`): questions in rounds, each with a recommended answer.
4. Restate (`pmx-restate`): the plan explained back in plain words, always, right before approval.
5. Intent check: a decision list (data, platform, cost and privacy, operations, screens); only items the intent does not answer are asked. The intent lists what the AI assumed on its own and each hard-to-reverse decision with options, reason and cost of change.
6. One-page approval: the summary at the top of `intent.md` with `acceptance.json` (3–10 items, each with the command that proves it).

A large change (backend and frontend together, a new table or API, or work that can be split) also gets an approved `implementation.md`. Until the approval line is in `progress.md`, the plan gate blocks writes outside `product/`, `TASKS.md` and `.pmaster/`. After that a feature with screens gets its design approved: until then the plan gate blocks the code of the apps with screens and leaves the design folder open. The approval line has a key of the drafts, so when they change the code is blocked again until the new drafts are approved. A bug, a small feature without a new screen and a project with `design: none` have no design step.

## Hooks

Registered in `.claude/settings.json`; the code is in `scripts/lib/`.

| Event | File | What it does | Blocks |
|---|---|---|---|
| PreToolUse | `guard.mjs` | Protected paths, workflow bypasses, commits and pushes when `git.autoCommit` / `git.autoPush` are off, deploy commands; in autonomous work also Docker commands that stop or delete what is not its own | yes |
| PreToolUse | `plan-gate.mjs` | Code outside `product/` while the feature in progress has no recorded approval; code of the apps with screens while its design is not approved or changed after the approval | yes |
| PreToolUse, PostToolUse | `docs-guard.mjs` | Blocks a change whose required docs were not read in this session (or changed since), judged from the session's own transcript; rebuilds `docs/wiki/index.md` when a doc it is made from is written | yes |
| UserPromptSubmit | `stage-line.mjs` | One line with the stage of the task in progress, computed from the records (`status.mjs`), and the three lines a last answer starts with (done or waiting, what you do, whether the window can be closed); answers `/pmx-status` itself (the task list, no model); in the `docsLanguage` words; on "resume" (or "이어서 해줘", "接着做") adds where to resume, the recorded approvals and the uncommitted files | only `/pmx-status`, to answer it |
| Stop | `stop-hook.mjs` | Runs `scripts/verify` while a task is In Progress and blocks the stop on failure, up to `maxIterations` times | yes |
| SessionStart | `skills-hook.mjs`, `docs-guard.mjs` | Reports duplicate skills when the set changed; shows the task in progress (or waiting to land), its stage and next step; where work goes through pull requests, names your open ones whose CI failed (asks `gh`, 5 seconds at most; says nothing when it cannot tell); after a compaction, tells the model the stage and which skill and files to read again; lists the docs (one line each; of the wiki, the pages code needs read first) and says to answer questions the way `pmx-ask` does | no |

## In Codex

`.codex/hooks.json` runs the same checks when the project is open in Codex CLI. `scripts/lib/codex/hook.mjs` gives Codex's calls (shell, `apply_patch`, MCP) to the guard, the plan gate and the docs guard; the stage line and the Stop hook are the same files as above. `$pmx-run` and `$pmx-status` stand for the commands with a slash.

| What | In Codex |
|---|---|
| Turning the checks on | You trust the hooks in `/hooks`, again after each change of `.codex/hooks.json`. Codex leaves out hooks nobody trusted without saying so. `scripts/verify` and `scripts/land` then refuse, and `AGENTS.md` tells the AI to change nothing |
| Edits of protected files | Blocked, since Codex cannot ask you about one edit. The AI writes a patch in `.pmaster/patches/` and you run `git apply` |
| Docs that have to be read | Judged from the output of the shell commands in the session's record |
| Shell calls from a script (how most of Codex's models call tools) | The AI has to write the folder out plainly in the script; otherwise the call is blocked and it is told how |
| Checks that do not finish in 45 seconds | The call is blocked |
| Shells that take more input (`tty`), `apply_patch` typed in the shell, `.env` files in the shell | Blocked |
| `git commit`, `scripts/verify`, `scripts/review` | Codex's sandbox does not let them work, so the AI asks you to run them outside it |
| Reviewers | Codex sub-agents. Your logged-in Claude takes one seat only after you turn it on (`docs/pmaster/configuration.md`) |
| Not there | `/pmx-auto`, parallel sessions, `/pmx-start`, `/pmx-adopt`, `/pmx-update` |

A project that keeps a `.codex/hooks.json` of its own has to add pmaster's hooks to it; until then pmaster's checks do not run in Codex.

## Skills

Only `pmx-run` is model-invocable. The stage skills have `disable-model-invocation: true`, so their descriptions do not fill the context; `pmx-run` reads `.claude/skills/<name>/SKILL.md` when a step needs it, and a person can run one with `/<name>`. Skills you add go in the folder they are for (for example the design folder's `.claude/skills/`) and load in a session started there. `npm run check:skills` reports skills that do the same job and recommends one to keep.

## Documents

| Document | Holds |
|---|---|
| `product/PRODUCT.md` | what the product does and its rules (policy source) |
| `product/GLOSSARY.md` | the words of the service and their code names, only ones a person confirmed |
| `PLAN.md` | what was chosen: stack, versions, hosting, one row each |
| `docs/wiki/<kind>/<name>.md` | the service wiki, one page per subject: policy, features, screens, architecture, operations, decisions, lessons; `paths` in its front matter name the code that needs it read first |
| `docs/topics/<name>.md` | how a part works now, for what was not moved to the wiki yet (only in projects from before the wiki) |
| `docs/adr/NNNN-<title>.md` | why something was chosen; not edited, replaced by a new record |
| `docs/wiki/index.md` | generated list of every page and decision, and where policy, glossary, screens and plans are (`npm run docs:index`); `/pmx-ask <question>` answers from it |
| `docs/raw/` | originals of documents a person gave to file in the wiki; not in git. `/pmx-wiki <file or text>` (or "file this in the wiki") shows new pages, changed pages and conflicts, and writes after the approval. `/pmx-wiki start` makes the first pages of a service that is already there from its code and docs: it lists them, a person picks. `/pmx-wiki check` shows what contradicts, what may be older than its code (`node scripts/lib/wiki-check.mjs`), broken links and subjects without a page; a broken link also fails `npm run check:docs` |
| `docs/pmaster/` | how to use pmaster, apart from the docs of the service; an update of pmaster brings it up to date |
| `TASKS.md` | what to do next |
| `product/features/<slug>/progress.md` | the record of one feature: attempts, approvals, stops |

Every document and file pmaster makes and uses, with who writes it, when it is read, whether it is in Git and when it is deleted: [documents.md](documents.md).

## Checks and verify

`scripts/verify` gives one verdict: VERIFIED (exit 0), NOT VERIFIED (1) or INCONCLUSIVE (2, a tool problem, a flaky pass, a timeout or no base to compare with). It compares the working tree with the merge-base of the base branch (`git.mergeInto`: `main`, or `dev` in team mode; its `origin/` copy when the local branch is behind it) and runs:

| What | Fails when |
|---|---|
| Checks for the changed paths (backend tests, frontend checks, root script tests, config and docs checks, reference versions, Terraform, secrets); `--all` runs every check | a check fails |
| Acceptance items of the task in progress (`product/features/<feature>/acceptance.json`) | an item's `verify` command fails |
| Red check | a new item already passed at the commit that added it; uncommitted (`git.autoCommit` false): it passed without an earlier verify run that saw it fail with the same tests (criteria and tests come before the code) |
| Approved criteria | an item on the base was changed or removed |
| Task numbers in `TASKS.md` | the change puts a number on a second task line; one already so on the base is only a note |
| Wiki record of a task that the change finishes | a feature or bug task does not say in its `progress.md` which wiki pages changed (`wiki: <page>, <page>`, pages that exist and that this change changed) or why none (`wiki: none, <reason>`). A `task:` line without a kind is only a note; a project without pmaster's docs check is not looked at. Alone, in a moment: `node scripts/lib/verify/wiki-record.mjs` |
| Test count | a test file has fewer tests or more skips than at the base; a test inside a string or a comment does not count |

When no base branch has a commit in common with the work (a clone with a cut history, no `main` or `dev` here), the committed changes cannot be compared. The checks still run and a failure is still NOT VERIFIED, but without one the verdict is INCONCLUSIVE, and the report says how to get the base: `git fetch --unshallow`, fetching or creating the branch, or `--base <branch or commit>` for one run. The Stop hook and `scripts/land` need the branch itself: when it has another name on origin, `git remote set-head origin -a` tells git which it is. Only a repository without any commit is judged without a base. `scripts/prove-check` proves nothing in that case either.

A command that hangs is cut with every process it started: after its limit (40 minutes, for a check as for an acceptance item), or after 5 minutes in which none of its processes used any CPU or printed. It is not run again, and the report, `result.json` and the log name the processes that were still running. While verify runs, `running.json` in the run folder says which command is running and since when (the one that started first, with the names of the rest in `others`).

Acceptance items run one after another unless `verify.parallel` in `workflow.config.json` says how many may run at once; the items in `verify.alone` still run with nothing beside them. Each is judged the same way, and the results keep the order of the files. In pmaster itself, an item that only names tests the script test suite has just passed takes that result instead of running them again; a new item, a skipped or missing test, any other command, and a change to `package.json`, `.npmrc` or the suite's reporter are always run.

Failed tests are named by their file (or class) and name, in the report and in the failure signature, from what the test tool wrote for machines: node's test runner, vitest, Playwright and Gradle. Every command gets an empty folder in the variable `PMX_TEST_REPORTS`, and verify reads the JUnit XML (`*.xml`) that a tool writes right in it, then removes it. Gradle needs nothing: its own results are read when this command wrote them. An acceptance item that is a plain `node --test …` gets a second reporter from verify; its exit code and output stay the same. Without a report the names are picked from the output, as a guess. The settings of a new project's vitest and Playwright have this; in a connected project add it to yours:

```ts
const reports = process.env.PMX_TEST_REPORTS
// vitest, in "test"
...(reports && { reporters: ['default', ...(process.env.GITHUB_ACTIONS === 'true' ? ['github-actions'] : []), 'junit'], outputFile: { junit: `${reports}/vitest-${Date.now()}.xml` } }),
// Playwright
reporter: [['list'], ...(reports ? [['junit', { outputFile: `${reports}/playwright-${process.pid}.xml` }] as const] : [])],
```

Results and logs go to `.pmaster/evidence/<feature>/<run>/`; each feature keeps its newest runs (5, or `maxSameFailure` if larger) and its last pass, and runs older than 30 days are deleted. `scripts/audit-run` separately looks for assertions removed from tests or put inside a string or a comment there, empty checks such as `expect(1).toBe(1)`, and changed protected paths. CI runs both again on every pull request.

The Stop hook blocks the agent from stopping while verify fails, up to `maxIterations` times (not the leader of autonomous work that ends with `BLOCKED`: its task is held, never merged). Where CI judges the pull requests, the Stop hook runs no verify: CI runs all of it before the merge. When the newest verify run found exactly this content VERIFIED, on the same commit and against the same base, the hook allows the stop without running it again, whoever started that run and with whatever environment variables. Claude Code waits 20 minutes for the hook (its `timeout` in `.claude/settings.json`), so a minute before that the hook ends verify and blocks the stop: the agent then runs verify itself in the background, and its VERIFIED counts at the next stop. When the same failure repeats `maxSameFailure` times in a row (counted from the results of earlier runs), the agent stops and records its attempts in `progress.md`. A failure that prints nothing to tell its cause by (for example a command piped into `grep -q`) counts as `<name>: no output`, stops only at twice that number, and makes no mistake-log line.

## Landing and git modes

Every task gets a feature branch from `git.mergeInto`. `fast`: the branch goes to `main` without a pull request. `team`: it goes to `dev` by pull request, and `main` moves when a person releases. `custom`: your own values. By default the AI neither commits nor pushes: `scripts/land` verifies the working tree and prints the commits (criteria and tests first, then the change) and the merge or pull request command for a person to run. How far the AI may go (show commands, commit, up to a pull request, up to overnight merging) is one question a person answers with `scripts/pmx-config ai`; the mode is switched with `scripts/pmx-init --mode <mode>`. A person puts the project on GitHub and sets the protection rule of `main` with `scripts/pmx-config github`.

## Agents and judges

Judge: where the agent opens pull requests (`git.needPR`, `autoCommit`, `autoPush`) and the workflow has the job `Verify (base checks)`, CI judges: that job runs the base branch's `scripts/verify` and `scripts/audit-run` on the pull request, next to the pull request's own. There is no local full verify then; the same reviewers read the fixes again before `scripts/land --ci` opens the pull request. The AI does not wait for CI in the window: it looks that the checks started and nothing conflicts, and says it is waiting. The job is not a required check, so a change that rightly alters the checks can still be merged by a person. Everywhere else, after VERIFIED and the `pmx-review` step, the `judge` agent checks out the change and the base branch in clean worktrees and runs the base branch's `scripts/verify` and `scripts/audit-run` against it, without trusting the author's evidence. Uncommitted work is copied in and its new criteria are rerun with only the criteria and tests.

Reviews (`pmx-review`, `scripts/review`): the same review runs on the plan before approval (before grilling) and on the code after the first VERIFIED (before the judge). Nobody is asked for the number of reviewers. A person can say a range (`검토 2-4`, "2-4 reviewers") or set `review.reviewers` in the config; inside it the size of the work picks 1 to 5 reviewers. Without one, 1 reviewer looks at the work, and 2 or 3 at risky work: code that decides or blocks a merge, login, permissions, payment, secret values, the database. The changed paths show it, or a `risky:` line in the feature's progress.md; a number the person set always wins. Every perspective (bugs, fresh start, goal and policy, rules and structure, security and data, tests, screens when a screen changes) is assigned to someone, each reviewer as an expert persona, so fewer reviewers take more each. For risky work the second reviewer looks at security first, and security never goes to an outside model; only a code review by two reviewers, one of them an outside model, keeps security with the first one, Claude. One reviewer leads "if we started from scratch today", which gives alternatives the main model keeps, changes now or leaves for a next task. With `crossReview.enabled`, configured models take seats after a gitleaks scan; a model with no key, over its limit or failing is replaced by a Claude sub-agent and the record says why, so a review never ends with zero reviewers. A person with a ChatGPT subscription can also let their Codex take one seat: `scripts/review subscription` makes the question, `pmx-run` asks it once per project at the start of a task, and nothing goes to OpenAI before a yes. Reviewers do not see each other, and the main model decides point by point (no majority vote) in `product/features/<slug>/cross-review.md`. In planning, points that need the person join the grilling questions. Autonomous work uses the same range and lineup for each commit, and its leader runs the plan review with the range approved on the start screen; the start screen also says when the person's Codex takes a seat. Set models up in a terminal with `scripts/pmx-config cross-review`.

Self-correct: `scripts/verify` records each failure in the main checkout's `.pmaster/mistakes.jsonl`, one line per task and failure signature (not during the red phase, not on detached HEAD or in CI; INCONCLUSIVE and flaky runs are not mistakes, but a STOP is recorded). When the same signature fails in `selfCorrect.threshold` different tasks, or a person states a rule to keep, the `pmx-correct` skill (pmx-run section 6, after the feature commit and the judge) turns it into a check or one guidance line. A new check is proven with `scripts/prove-check` (passes on the base, the repro alone passes, together they fail). Protected changes stay a patch a person applies with `! git apply`; the guard blocks the agent from applying them. The change lands as a separate `chore(correct)` commit, which the judge checks again.

## Configuration

See [configuration.md](configuration.md).
