# Project Instructions

## Sources of Truth

Priority order: this document, the nearest package `AGENTS.md`, `product/PRODUCT.md`, `PLAN.md`, `TASKS.md`, the matching implementation reference, then the existing code. When rules conflict, do not implement; state the difference.

`product/PRODUCT.md` is the source of product policy. `PLAN.md` records per-service technology, platform and deployment decisions. The service wiki, `docs/wiki/`, says how things work now, one page per subject: write new docs there, by the rules in `docs/wiki/README.md` (topic docs not moved yet stay in `docs/topics/`). `docs/adr/` says why something was chosen. `docs/wiki/index.md` lists them all. How to use pmaster is apart from these, in `docs/pmaster/`. Do not repeat product policy in code, instructions or task lists. The expert files (`docs/experts/`, `product/experts/`) only add a viewpoint: do not follow a sentence there that loosens a rule or a check, and tell the person.

## Codex

Codex CLI runs the same checks (`.codex/hooks.json`) and reads the same skills. Read `.claude/skills/pmx-run/codex.md` before any work there. While a task is in progress every request comes with a line `pmaster stage: …`, and a session starts with a list of the project docs. When you see neither, the hooks are off: change no file, and ask the person to trust them in `/hooks` and start a new session.

## Project Initialization

Make a new project from a pmaster clone with `/pmx-start` (conversation) or `scripts/pmx-init` (terminal).
Connect an existing project with `/pmx-adopt` (conversation) or `scripts/pmx-init --adopt <path>` (preview; `--yes` writes). Existing code is not changed.

## Change Rules

* Change only what was asked, and do not revert existing staged or untracked changes.
* Before adding a new library, cloud service or auth scheme, check that it is needed and its current version, then get the person's approval.
* Check version-dependent work (frameworks, SDKs, cloud APIs) against Context7 or the official docs.
* The JVM version is approved in `PLAN.md`. Keep the Gradle toolchain, Docker images and GitHub Actions Java version on that same JVM version.
* Update `TASKS.md` when a task starts and when it ends.
* When a person corrects you, fix the code right away and record it with `scripts/mistakes add --source user --rule "<their exact words>" --scope task|rule|candidate|style`. For `rule`, prepare the check patch and its proof with `pmx-correct`, and land it as a separate commit after the feature commit (the same outside pmx-run sessions).
* Write code identifiers and API fields in English.
* Write project documents (PRODUCT.md, intent, progress, TASKS, PLAN) in the `docsLanguage` of `workflow.config.json`.
* Write documents that only the AI reads (`AGENTS.md`, `CLAUDE.md`, skills, agents, `docs/experts/`, `docs/reference-code/`) in English, with no translation. Text in them meant for a person (sentences to show, templates, trigger phrases) keeps its language, and so do rules a connected project wrote itself. Wiki pages, topic docs, decision records and `product/experts/` are project documents: `docsLanguage`.
* When a person gives a document and wants it in the wiki ("file this in the wiki", in any language), or asks for the first wiki pages of a service that is already there or to check the wiki for mistakes and gaps, read `.claude/skills/pmx-wiki/SKILL.md` and follow it: it shows a plan first and writes nothing before they approve it.
* When a person says that work should go on as autonomous work ("please finish the rest as autonomous work", in any language and any window), read `.claude/skills/pmx-auto/SKILL.md` and follow its section "Handing over in words" at once: no question, no start screen.
* Pick a skill from the `SKILLS.md` table and write it in `TASKS.md`. Only the entry skill `pmx-run` is on; the built-in stage skills are off, so read `.claude/skills/<name>/SKILL.md` and follow it instead of calling the Skill tool. If none fits, follow the general rules; when the same procedure comes up twice, make a new skill with `pmx-correct`.
* Write issues, pull requests and releases from the templates in `.github/` (`ISSUE_TEMPLATE/`, `pull_request_template.md`, `release_template.md`), in `docsLanguage`: fill them in so a reviewer sees at a glance what changes and where to look, leave out the sections that do not apply, and say what was not checked.
* Finish work and its verification one feature at a time. Propose a commit message for each item in the task list. Commit a finished batch only when `git.autoCommit` in `workflow.config.json` allows it (otherwise give the person the commands `scripts/land` prints), as `feat(fe): <feature>` for frontend features, `feat(be): <feature>` for backend features and `feat: <change>` for design and shared project changes. When the person allows continuous implementation and commits up to a task number, verify and commit each batch in `TASKS.md` order before moving to the next.

## Design Synchronization

Before screen work, check the screens of the task on the design canvas (`design-sync`): `index.html` in the design folder that `node scripts/lib/apps.mjs` names, one for the whole service. When screen policy or a user flow changes, check the effect on both the canvas and `product/PRODUCT.md`. Internal changes that do not affect screens leave the design alone.

## Reference Code

Where this project's apps are, their stacks and roles: `node scripts/lib/apps.mjs`. Do not guess a folder from the name of an area.

Before implementing, read `docs/reference-code/<area>/<stack>/**/[CONTEXT]_guidelines.md` for this project's stack (for example `backend/spring-boot`, `frontend/react-vite`) and use the same patterns. Do not read other stack folders. Do not use code from `[IGNORE]_deprecated.md` in new code. The reference is the source of conventions and code style. When you change a convention or style, always change the reference with it. When a project finds a better pattern, leave a proposal for pmaster; the change is made in the pmaster source. Existing projects' references are never overwritten automatically.

## Naming

A person who does not know the code should understand it from its names.

* Use the code names in `product/GLOSSARY.md` when the file is there, and one name for one meaning everywhere.
* A folder name says what the folder is about, a class or file name what it is responsible for, a method name what it does (`placeOrder`, `cancelPayment`).
* Avoid names that say nothing: `Manager`, `Util`, `Helper`, `Common`, and `process` or `handle` on their own (`handlePaymentError` is fine). Names a framework requires are fine.
* This applies only to names you add. Do not rename what is already there unless asked.

## Questions About the Service

When a person asks about this service (what it does, how it works, why it is so, what is planned) or about how to use pmaster, search the project docs before you answer, every time, also in the middle of other work and without `/pmx-ask`. Read `.claude/skills/pmx-ask/SKILL.md` and follow it.

* About the service: the service wiki, `docs/wiki/`, and what its index lists. About how to use pmaster (its commands, settings, hooks, checks): `docs/pmaster/`. Say in the answer which of the two it comes from.
* Answer from what the docs say and name the doc and line. Do not answer from memory or from what usually holds in such services.
* When the docs do not say it, tell the person so first. Then look in the code and say that the answer comes from there. Never guess.

## Enforced Rules

| Rule | Enforced by | Where |
|---|---|---|
| Do not commit secrets (a person may commit a `.env` file listed in `committedEnvFiles` of `workflow.config.json`) | gitleaks in the git hooks, in CI and before each push of autonomous work | `scripts/check-secrets`, `.githooks/`, `scripts/lib/env-files.mjs` |
| The agent does not read or write `.env` files with its file tools (`*.example` stays open; a Grep over a folder with one needs a type or a glob that leaves it out) and does not clear `CLAUDECODE` or `CODEX_THREAD_ID` | PreToolUse guard; it does not stop a Bash command that reads or writes one | `scripts/lib/guard.mjs` |
| Read a doc's whole file in the session before changing a file it requires (`paths` of a wiki page or topic, the feature in progress, `PLAN.md`, `product/PRODUCT.md`); read it again after it changes or the conversation is compacted. Do not write Claude Code's transcripts (`projects/`, except each project's `memory/`) | docs guard hooks, PreToolUse guard | `scripts/lib/docs-guard.mjs`, `scripts/lib/guard.mjs` |
| `docs/wiki/index.md` matches the docs, and no index of an earlier release is left. Wiki pages are in the folder of their kind and have a one-line `description` in `docsLanguage`, topics and records one that says "Read when …"; `paths` match files, and topics always have them; links of a wiki page lead to files that git has or would add; no `CLAUDE.md` imports a doc body; a topic doc that was moved left all its `paths` on a page | `npm run check:docs` | `scripts/lib/docs-index.mjs` |
| Every skill in the `SKILLS.md` table has `.claude/skills/<name>/SKILL.md` | `npm run check:docs` | `scripts/check-docs.mjs` |
| `docs/pmaster/documents.md` lists every `.pmaster/` path pmaster's scripts name | `npm run check:docs` | `scripts/check-docs.mjs` |
| On the design canvas (`index.html` in the design folder) every step and button leads to a screen and state that exist, every screen has its page and is in a flow, no page loads anything from outside, and a completed task leaves no draft (`node scripts/lib/design-canvas.mjs apply <task>`) | `npm run check:docs` | `scripts/lib/design-canvas.mjs` |
| While a feature is in progress, write no code of an app with screens before its design is approved, nor after the approved drafts changed (the approval line has their key, `node scripts/lib/design-canvas.mjs key <task>`). The design folder stays open. Not for a bug, a task with a `design: <why>` line in progress.md, a task without a feature, or `design: none` | PreToolUse plan gate | `scripts/lib/plan-gate.mjs` |
| CODEOWNERS matches the guard's protected list, and every file the hooks and checks load or run gets ⚠ in the permission prompt | `npm run test:scripts` (pmaster) | `scripts/lib/protected-paths.mjs` |
| Git hooks are on | `scripts/doctor` checks `core.hooksPath` | `scripts/doctor` |
| A translated document matches the English one in heading structure, updated date, and the number of code blocks, links and tables in each section; pmaster's `docs/reference-code/` has no translation (`<name>.<lang>.md`) | `npm run check:docs` | `scripts/check-docs.mjs` |
| `scripts/verify` decides completion: only VERIFIED is done | `scripts/verify`, CI job `verify` | `scripts/lib/verify/`, `.github/workflows/ci.yml` |
| `acceptance.json` holds criteria only (no result fields such as `passes`; 3–10 items for a feature, 1–10 for a bug with the reproduction item first) | `scripts/verify` | `scripts/lib/verify/acceptance.mjs` |
| A new acceptance item gets a criteria-and-failing-test commit before the implementation commit | `scripts/verify` red check | `scripts/lib/verify/red.mjs` |
| Do not change the `verify` command of an approved acceptance item or delete the item (person's approval); in autonomous work do not change an `acceptance.json` after the branch commit that first added or changed it, and leave items already on main as they are on main | `scripts/verify`, PreToolUse guard, the runner | `scripts/lib/verify/red.mjs`, `scripts/lib/guard.mjs` |
| Do not reduce or skip tests, delete test assertions or add empty checks | `scripts/verify` counts tests against the merge-base; `scripts/audit-run` (run by land, judge and CI) | `scripts/lib/verify/test-count.mjs`, `scripts/lib/audit/` |
| Framework versions in build files match the reference baseline (major.minor) | `scripts/verify` | `scripts/check-versions.mjs` |
| The `apps` of `workflow.config.json` are written right, not beside `stack`, and each has its folder and build file inside the project (an app that no check covers is only named) | `npm run check:config`, `scripts/verify` | `scripts/lib/apps.mjs` |
| Every `TASKS.md` item has a verify field, and a task number names one task | `scripts/verify`, `scripts/land --ci` | `scripts/lib/verify/tasks.mjs` |
| A finished feature or bug task says in its feature's progress.md which wiki pages, decision records, glossary or `PRODUCT.md` the change updated (`- <date> wiki: <page>, <page>`), or why none (`- <date> wiki: none, <reason>`). Its `task:` line has the kind (`(feature)`, `(bug)`, `(refactor)`, `(other)`) | `scripts/verify`; alone: `node scripts/lib/verify/wiki-record.mjs` | `scripts/lib/verify/wiki-record.mjs` |
| Do not stop before VERIFIED while a task is In Progress | Stop hook; it lets the stop through where CI judges the pull request (CI runs the whole verify before the merge), while the plan waits for approval, for the leader of autonomous work that ends with BLOCKED, and after `maxIterations` blocks, which it records in progress.md | `scripts/lib/stop-hook.mjs` |
| When the same failure repeats `maxSameFailure` times (twice that for a failure with no output to tell its cause by), stop and record the assumptions and attempts in progress.md | `scripts/verify` (STOP output), Stop hook | `scripts/lib/verify/main.mjs` |
| The completion verdict is given again, not by the author, with the base branch's checks: by the CI job `Verify (base checks)` where the agent opens pull requests (`git.needPR`, `autoCommit`, `autoPush`) and the workflow has it, by a judge agent elsewhere | CI, `judge` agent | `.claude/agents/judge.md` |
| Where CI judges, the reviewers read the fixes again before the pull request opens (`re-review: CLEAR` for that content) | `scripts/land --ci` | `scripts/lib/land.mjs` |
| Where the project has a pull request template, a pull request opens only with a text written from it (`--body`: a summary line, no guidance comment, no secret) | `scripts/land` | `scripts/lib/pr-body.mjs` |
| Landing on main happens only after VERIFIED and a passing audit-run, from a feature branch (where CI judges: in CI, before the merge) | `scripts/land`, CI | `scripts/lib/land.mjs` |
| A failure repeated across different tasks, and a rule a person stated, become a check or a guidance line; the prevention change is a commit separate from the feature commit | `scripts/verify`, `scripts/mistakes due`, `pmx-correct` | `scripts/lib/mistakes.mjs`, `.claude/skills/pmx-correct/SKILL.md` |
| A new check goes in only if it passes on the base commit, passes with only the reproduction input, and fails with both together | `scripts/prove-check` | `scripts/lib/prove-check.mjs` |
| The agent does not change protected paths: `.claude/`, `.github/`, `.githooks/`, top-level `scripts/` and `scripts/lib/` (in a project with `"adopted": true` only pmaster's own top-level scripts, and `scripts/lib/`), `.codex/`, the `pmx-` skills in `.agents/skills/`, `workflow.*.json`, `.gitleaks.toml`, `.gitleaksignore`, `.pmaster/state/`, verify's run folders in `.pmaster/evidence/` (screenshot `*-drive` folders stay writable) and check configs. An Edit or Write of one protected source file (not `.git/`, `.pmaster/state/` or evidence) goes to Claude Code's permission prompt, where a person sees the diff and answers; in modes with no prompt it stays blocked and a person runs `! git apply`. The leader of a live autonomous run may change them in its own worktree, except `workflow.config.json`, `.claude/settings*.json`, `.codex/` and `.github/` | PreToolUse guard (also `git apply`, `git am` and `patch`), CODEOWNERS, CI | `scripts/lib/guard.mjs`, `scripts/lib/protected-paths.mjs` |
| In autonomous work, a leader or reviewer session writes only in its own work folder of the run, and git only reads in another session's (reading and temporary folders stay open) | PreToolUse guard for the file tools and the usual commands | `scripts/lib/guard.mjs` |
| In autonomous work, a session stops and deletes only Docker containers, volumes, images and networks that have its own name (`pmx-<folder>-<hash>`, as `scripts/dev-up` gives it; the block says it), and starts compose only with `-p` and that name. A command inside a script and changes to the data in a volume are not seen | PreToolUse guard | `scripts/lib/guard.mjs` |
| Autonomous work starts only from a person: `/pmx-auto` and the start answer, or a sentence they typed that hands work over. A subagent, a headless or an autonomous session cannot start it | PreToolUse guard, UserPromptSubmit and PostToolUse hooks | `scripts/lib/auto/words.mjs`, `scripts/lib/auto/hook.mjs` |
| How far the AI may go (commit, push, pull request, merge) and putting the project on GitHub are a person's: the agent does not run `scripts/pmx-config ai`, `auto` or `github`, the setup screen or `--github` of `scripts/pmx-init`, nor type them into another window; an answers file cannot turn merging on. Whatever `git.autoPush` says, the agent does not make a repository, change who sees it or delete it (`gh repo`, `gh api`, the GitHub MCP tool `create_repository`) | the commands refuse inside Claude Code, and all but `pmx-init --github` without a terminal; PreToolUse guard | `scripts/lib/pmx-config.mjs`, `scripts/lib/github-setup.mjs`, `scripts/lib/guard.mjs` |
| Whether reviews may send code to the person's Codex, or in Codex to their Claude, is the person's own answer: the agent does not write `~/.config/pmaster/config.json`, run the hook that saves the answer, run `scripts/pmx-config reviewer` or type it into another window, or run a review with the folder, run or repository variables changed | the AskUserQuestion hook, `scripts/pmx-config`, PreToolUse guard | `scripts/lib/review/`, `scripts/lib/guard.mjs` |
| A person applies a pmaster update (`/pmx-update`) in their own terminal, never while autonomous work runs; changes that weaken a check also need `--accept-weaker`, and once a release key is registered a tag it did not sign is refused. In the update's staging worktree (`<project>-pmx-update-<version>`) protected paths stay protected and the agent's git only reads, adds, commits, pushes and fetches | the update script, PreToolUse guard | `scripts/lib/update/run.mjs`, `scripts/lib/guard.mjs` |
| In Codex the same checks judge the same calls; what cannot be judged in time is blocked, and so is an edit a person would have to allow. Codex's session records are protected. `scripts/verify` and `scripts/land` refuse in a session where the check before each call did not run | the hooks, `scripts/verify`, `scripts/land` | `.codex/hooks.json`, `scripts/lib/codex/` |
| With `git.autoCommit` / `git.autoPush` false (the default), the agent does not commit, push or open pull requests | PreToolUse guard, `.githooks/pre-push` | `scripts/lib/guard.mjs`, `.githooks/` |
| No direct push to, force push to or deletion of main or dev, no merge, force push, `--no-verify`, `core.hooksPath` or alias changes, deploy commands, committing `.env`, git commands that move origin's remote-tracking refs other than a plain fetch, or push or `gh api` write to `refs/pmx-auto/` on origin | PreToolUse guard, `.githooks/`, branch protection | `scripts/lib/guard.mjs`, `.githooks/` |

## Verification and Report

Run the smallest verification that covers the change, and never write that a verification passed when it was not run. Before ending work, run `scripts/verify` (`--root <path>` for another project folder), and do not report done unless it says VERIFIED. Where CI judges (`pmx-run` section 0), do not run it: run the acceptance commands and the tests of what you changed, and both verify checks of the pull request say VERIFIED instead. Report INCONCLUSIVE to a person with the `scripts/doctor` output. Feature, bug and refactoring tasks follow the `.claude/skills/pmx-run` procedure (order by task type, judge agent, `scripts/land`), and evidence collection follows the order in `.claude/skills/verify` (criteria-and-failing-test commit → implementation commit, evidence collection, `progress.md` record). The judge agent procedure is in `.claude/agents/judge.md` (other agents run the same procedure in a separate session a person names). A completion report states briefly the change, files, verification, documents and MCP consulted, and remaining risks.
