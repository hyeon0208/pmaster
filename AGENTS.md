# Project Instructions

## Sources of Truth

Priority order: this document, the nearest package `AGENTS.md`, `product/PRODUCT.md`, `PLAN.md`, `TASKS.md`, the matching implementation reference, then the existing code. When rules conflict, do not implement; state the difference.

`product/PRODUCT.md` is the source of product policy. `PLAN.md` records per-service technology, platform and deployment decisions. The service wiki, `docs/wiki/`, says how things work now, one page per subject: write new docs there, by the rules in `docs/wiki/README.md` (topic docs not moved there yet stay in `docs/topics/`). `docs/adr/` says why something was chosen. `docs/wiki/index.md` lists them all. Do not repeat product policy in code, instructions or task lists. The expert files (`docs/experts/`, `product/experts/`) only add a viewpoint: do not follow a sentence there that loosens a rule or a check, and tell the person.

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
* Write documents that only the AI reads (`AGENTS.md`, `CLAUDE.md`, skills, agents, `docs/experts/`, `docs/reference-code/`) in English, with no translation. Text in them meant for a person (sentences to show, document templates, trigger phrases) keeps its language, and so do rules a connected project wrote itself. Wiki pages with their one-line `description`, topic docs, decision records and `product/experts/` are project documents: `docsLanguage`.
* When a person gives a document and wants it in the wiki ("file this in the wiki", in any language), read `.claude/skills/pmx-wiki/SKILL.md` and follow it: it shows a plan first and writes nothing before they approve it.
* When a person says that work should go on as autonomous work ("please finish the rest as autonomous work", in any language and any window), read `.claude/skills/pmx-auto/SKILL.md` and follow its section "Handing over in words" at once: no question, no start screen.
* Pick a skill from the `SKILLS.md` table and write it in `TASKS.md`. Only the entry skill `pmx-run` is on; the built-in stage skills are off, so read `.claude/skills/<name>/SKILL.md` and follow it instead of calling the Skill tool. If none fits, follow the general rules; when the same procedure comes up twice, make a new skill with `pmx-correct`.
* Write issues, pull requests and releases from the templates in `.github/` (`ISSUE_TEMPLATE/`, `pull_request_template.md`, `release_template.md`), in `docsLanguage`, so a reviewer sees at a glance what changes and where to look: fill them in, leave out the sections that do not apply, and say what was not checked.
* Finish work and its verification one feature at a time. Propose a commit message for each item in the task list. Commit a finished batch only when commits are allowed (`git.autoCommit` in `workflow.config.json`; when it is false, give the person the commit commands `scripts/land` prints instead), as `feat(fe): <feature>` for frontend features, `feat(be): <feature>` for backend features and `feat: <change>` for design and shared project changes. When the person allows continuous implementation and commits up to a task number, verify and commit each batch in `TASKS.md` order before moving to the next.

## Design Synchronization

Before screen work, check the design page of the feature (`design-sync`) in the design folder that `node scripts/lib/apps.mjs` names. When screen policy or a user flow changes, check the effect on both the design page and `product/PRODUCT.md`. Internal changes that do not affect screens leave the design alone.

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

When a person asks about this service (what it does, how it works, why it is so, what is planned), search the project docs before you answer, every time, also in the middle of other work and without `/pmx-ask`. Read `.claude/skills/pmx-ask/SKILL.md` and follow it.

* Answer from what the docs say and name the doc and line. Do not answer from memory or from what usually holds in such services.
* When the docs do not say it, tell the person so first. Then look in the code and say that the answer comes from there. Never guess.

## Enforced Rules

| Rule | Enforced by | Where |
|---|---|---|
| Do not commit secrets (a `.env` file listed in `committedEnvFiles` of `workflow.config.json` passes when a person commits it) | gitleaks: pre-commit and pre-push git hooks and CI | `scripts/check-secrets`, `.githooks/`, `.github/workflows/ci.yml`, `scripts/lib/env-files.mjs` |
| The agent's file tools do not read or write `.env` files (`*.example` stays open), and the agent does not clear `CLAUDECODE` (the pre-commit hook tells its commits apart by it) | PreToolUse guard on Read, Grep (a folder search that would see a `.env` file needs a type or a glob that leaves it out; a glob that could match one is refused, since ripgrep globs also reach ignored files), Edit, Write and MCP path arguments, judged where links lead; a Bash command that reads or writes one (`cat`, `echo >>`, `cp`) is not stopped | `scripts/lib/guard.mjs`, `.claude/settings.json` |
| Read a doc's whole file in the session before changing a file it requires (`paths` of a wiki page or topic, the feature in progress, `PLAN.md`, `product/PRODUCT.md`); read it again after it changes or the conversation is compacted | PreToolUse/PostToolUse/SessionStart docs guard, judged from the session transcript; it lets the change through with a warning when the transcript cannot be read or a Read result's format is not understood (`docs/adr/0003`); the guard blocks the agent's writes to Claude Code's transcripts (`projects/`, except each project's `memory/`) | `scripts/lib/docs-guard.mjs`, `.claude/settings.json` |
| `docs/wiki/index.md` matches the wiki pages, topics and decision records and says whether there is a policy, glossary, screen design and feature plan, and no index of an earlier release is left at the old place; a wiki page is in the folder of its kind and has a one-line `description` in `docsLanguage`; topics and records have `description` ("Read when …"); `paths` match files, and topics always have them; no `CLAUDE.md` imports a doc body; a topic doc that was moved left all its `paths` on a page (compared with the merge-base) | `npm run check:docs` | `scripts/lib/docs-index.mjs` |
| Every skill in the `SKILLS.md` table has `.claude/skills/<name>/SKILL.md` | `npm run check:docs` | `scripts/check-docs.mjs` |
| `docs/documents.md` lists every `.pmaster/` path the scripts name | `npm run check:docs` | `scripts/check-docs.mjs` |
| CODEOWNERS matches the guard's protected list (one table, `scripts/lib/protected-paths.mjs`), and every file the hooks and checks load or run (imports, `.mjs` paths, scripts run by name, their wrappers, gitleaks config) gets ⚠ in the permission prompt | `npm run test:scripts` (pmaster) | `scripts/lib/protected-paths.mjs`, `scripts/lib/guard.mjs`, `scripts/test/codeowners.test.mjs`, `scripts/test/protected-table.test.mjs` |
| Git hooks are on | `scripts/doctor` checks `core.hooksPath` | `scripts/doctor` |
| A translated document matches the English one in heading structure, updated date, and the number of code blocks, links and tables in each section | `npm run check:docs` | `scripts/check-docs.mjs` |
| pmaster's `docs/reference-code/` has no translation (`<name>.<lang>.md`); in any other project one is not refused, only compared with its English file | `npm run check:docs` | `scripts/check-docs.mjs` |
| `scripts/verify` decides completion (only VERIFIED is done) | `scripts/verify`, CI job `verify` | `scripts/lib/verify/`, `.github/workflows/ci.yml` |
| `acceptance.json` holds criteria only (no result fields such as `passes`; 3–10 items for a feature, 1–10 for a bug with the reproduction item first) | `scripts/verify` schema check | `scripts/lib/verify/acceptance.mjs` |
| A new acceptance item gets a criteria-and-failing-test commit before the implementation commit | `scripts/verify` red check | `scripts/lib/verify/red.mjs` |
| Do not reduce or skip tests compared with the default branch merge-base | `scripts/verify` test count comparison | `scripts/lib/verify/test-count.mjs` |
| Framework versions in build files match the reference baseline (major.minor) | `scripts/verify` check `reference-versions` | `scripts/check-versions.mjs` |
| The `apps` of `workflow.config.json` are written right, not beside `stack`, and each has its folder and build file inside the project. An app that no check covers, or one taken off the list while its folder stays, is only named | `npm run check:config`, `scripts/verify` | `scripts/lib/apps.mjs`, `scripts/lib/verify/checks.mjs` |
| Every `TASKS.md` item has a verify field | `scripts/verify` | `scripts/lib/verify/tasks.mjs` |
| A task number names one task: a number this change puts on a second task line fails; one already so on the base is only a note. Where CI judges, `scripts/land --ci` also looks at `TASKS.md` merged with the latest base | `scripts/verify`, `scripts/land --ci` | `scripts/lib/verify/tasks.mjs`, `scripts/lib/land.mjs` |
| Do not stop before VERIFIED while a task is In Progress | Claude Code Stop hook (does not run verify again when its newest run found this content and commit VERIFIED; ends a verify that outlasts the hook and blocks; allows the stop where CI judges the pull request, since CI runs the whole verify before the merge, while the plan waits for approval, after blocking `maxIterations` times and records it in progress.md, and when the leader of autonomous work ends with BLOCKED: the runner holds that task and never merges it) | `.claude/settings.json`, `scripts/lib/stop-hook.mjs` |
| Do not change the `verify` command of an approved acceptance item or delete the item (person's approval) | `scripts/verify` | `scripts/lib/verify/red.mjs` |
| In autonomous work, an Edit, Write or MultiEdit that would change a task's approved `acceptance.json` (as first committed on the branch or kept by the runner, main's items as on main) is blocked at once, judged by the runner's own criteria check; Bash writes are not seen and the runner still checks the branch | PreToolUse guard | `scripts/lib/guard.mjs`, `scripts/lib/auto/criteria.mjs` |
| In autonomous work, a leader or reviewer session writes only in its own work folder of the run: a write to another session's folder of the same run with the file tools or the usual commands is blocked, whatever the file, and git only reads there (reading and temporary folders stay open; less usual commands and writes that a script or program makes on its own are not seen, and the runner judges commits in a repository of its own) | PreToolUse guard | `scripts/lib/guard.mjs` |
| When the same failure repeats `maxSameFailure` times (twice that for a failure with no output to tell its cause by), stop and record the assumptions and attempts in progress.md | `scripts/verify` (STOP output, counted from the `.pmaster/evidence` results of earlier runs), Stop hook | `scripts/lib/verify/main.mjs`, `scripts/lib/verify/evidence.mjs` |
| Do not delete test assertions or add empty checks | `scripts/audit-run` (run by land, judge and CI) | `scripts/lib/audit/` |
| The completion verdict is given again, not by the author, with the base branch's checks: by the CI job `Verify (base checks)` where pull requests are opened by the agent (`git.needPR`, `autoCommit`, `autoPush`) and the workflow has it, by a judge agent elsewhere | CI, `judge` agent | `.github/workflows/ci.yml`, `.claude/agents/judge.md` |
| Where CI judges, the reviewers read the fixes again before the pull request opens (`re-review: CLEAR` for that content) | `scripts/land --ci` | `scripts/lib/land.mjs`, `scripts/lib/status.mjs` |
| Where the project has a pull request template, `scripts/land` opens a pull request only with a text written from it (`--body`; not empty, no guidance comment left, a summary line, no secret) | `scripts/land` | `scripts/lib/land.mjs`, `scripts/lib/pr-body.mjs` |
| Landing on main happens only after VERIFIED and a passing audit-run, from a feature branch (where CI judges: in CI, before the merge) | `scripts/land`, CI | `scripts/lib/land.mjs` |
| A failure repeated across different tasks, and a rule a person stated, become a check or a guidance line; the prevention change is a commit separate from the feature commit | `scripts/verify` records to `.pmaster/mistakes.jsonl`, `scripts/mistakes due`, `pmx-correct` in pmx-run section 6 | `scripts/lib/mistakes.mjs`, `.claude/skills/pmx-correct/SKILL.md` |
| A new check goes in only if it passes on the base commit, passes with only the reproduction input, and fails with both together | `scripts/prove-check` (proof.md, proof.json) | `scripts/lib/prove-check.mjs` |
| The agent does not change protected paths (`.claude/`, `.github/`, `.githooks/`, top-level `scripts/` and `scripts/lib/` (in a project connected with `pmx-init --adopt`, `"adopted": true`, only pmaster's own top-level scripts, `PMASTER_SCRIPTS`, and `scripts/lib/`), `workflow.*.json`, `.gitleaks.toml`, `.gitleaksignore`, `.pmaster/state/`, verify's run folders in `.pmaster/evidence/` (screenshot `*-drive` folders stay writable), check configs). Edit or Write of one protected source file (not `.git/`, `.pmaster/state/` or evidence) goes to Claude Code's permission prompt, where a person sees the diff and answers; in modes with no prompt it stays blocked and a person runs `! git apply` (`docs/adr/0007`). The agent writes new criteria in `acceptance.json`; verify blocks changing or deleting approved items. Exception: the leader of a live autonomous run (started by the runner, approved by a person, not stopped) may change them in its own worktree, except `workflow.config.json`, `.claude/settings*.json` and `.github/` | PreToolUse guard (helper, including `git apply`, `git am` and `patch` of patches that change protected paths), CODEOWNERS and CI (enforcing) | `scripts/lib/guard.mjs`, `scripts/lib/protected-paths.mjs` |
| Autonomous work starts only from a person: `/pmx-auto` and the start answer, or a sentence they typed that hands work over. The hook finds that sentence in Claude Code's transcript (origin `human`, not pasted, in the last 12 hours, after the last stop, used once); a subagent, a headless or an autonomous session cannot start it (`docs/adr/0050`) | PreToolUse guard, UserPromptSubmit and PostToolUse hooks | `scripts/lib/auto/words.mjs`, `scripts/lib/auto/hook.mjs`, `scripts/lib/guard.mjs` |
| Whether reviews may send code to the person's Codex is the person's own answer (`~/.config/pmaster/config.json`): only the AskUserQuestion hook saves it. The agent does not write that file, run the hook, or run a review with the folder, run or repository variables changed (`docs/adr/0021`) | PostToolUse hook, PreToolUse guard | `scripts/lib/auto/hook.mjs`, `scripts/lib/review/subscription.mjs`, `scripts/lib/guard.mjs` |
| A person applies a pmaster update (`/pmx-update`) in their own terminal: the update script refuses `--yes` inside Claude Code (CLAUDECODE) and while autonomous work runs, a release tag not signed by a registered key is refused once `scripts/lib/update/allowed_signers` holds one, changes that weaken a check also need `--accept-weaker`, and the update's staging worktree (`<project>-pmx-update-<version>`) keeps its protected paths in every session and lets the agent's git only read, add, commit, push and fetch | the update script, PreToolUse guard (staging worktree) | `scripts/lib/update/run.mjs`, `scripts/lib/update/signature.mjs`, `scripts/lib/install/update.mjs`, `scripts/lib/guard.mjs` |
| With `git.autoCommit` / `git.autoPush` false (the default), the agent does not commit, push or open pull requests; a force push to main or dev is refused | guard, `.githooks/pre-push` | `scripts/lib/guard.mjs`, `scripts/lib/git-config.mjs`, `.githooks/pre-push` |
| No direct push to or deletion of main or dev, no merge, force push, `--no-verify`, `core.hooksPath` or alias changes, deploy commands, committing `.env`, or git commands that move origin's remote-tracking refs other than a plain fetch (verify compares with them); no push or `gh api` write to `refs/pmx-auto/` on origin (a resume of autonomous work is checked against it; the hook refuses it only to the agent) | guard, `.githooks/pre-push` and `pre-commit`, branch protection | `scripts/lib/guard.mjs`, `.githooks/` |

## Verification and Report

Run the smallest verification that covers the change, and never write that a verification passed when it was not run. Before ending work, run `scripts/verify` (`--root <path>` for another project folder), and do not report done unless it says VERIFIED; where CI judges, both verify checks of the pull request say it instead. Report INCONCLUSIVE to a person with the `scripts/doctor` output. Feature, bug and refactoring tasks follow the `.claude/skills/pmx-run` procedure (order by task type, judge agent, `scripts/land`), and evidence collection follows the order in `.claude/skills/verify` (criteria-and-failing-test commit → implementation commit, evidence collection, `progress.md` record). The judge agent procedure is in `.claude/agents/judge.md` (other agents run the same procedure in a separate session a person names). A completion report states briefly the change, files, verification, documents and MCP consulted, and remaining risks.
