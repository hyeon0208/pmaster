# Documents and files
<!-- updated: 2026-12-31 -->
<!-- pmaster:documents -->

Languages: English | [한국어](documents.ko.md) | [中文](documents.zh.md)

Every document and file pmaster makes and uses: where it lives, who writes it, when it is read, whether it is in Git and when it is deleted. Records that keep intent (plans, criteria, decisions) are never deleted; only records that grow without end are pruned. State files are made by the scripts and hooks: do not edit them by hand. `npm run check:docs` fails when a script names a `.pmaster/` file that is not in this guide.

## Plans and policy

| What | Where | Who writes it | When it is read | In Git | When it is deleted |
|---|---|---|---|---|---|
| Product policy | `product/PRODUCT.md` | AI drafts, a person approves | when planning a feature | yes | never |
| Glossary (term, code name, plain meaning) | `product/GLOSSARY.md` | AI, only terms a person confirmed, after the plan is approved | when planning, naming something and reviewing code | yes | never |
| Technology and platform choices | `PLAN.md` | AI drafts, a person approves | when choosing technology or changing `infra/`, compose or dependency files | yes | never |
| Task list | `TASKS.md` | AI, when a task starts and ends | at the start of every task, and by `/pmx-status`, the prompt hook and the session-start hook (also the TASKS.md of local task branches, to find the task from `main`) | yes | never (lines move to Completed) |
| Project summary | `README.md`, `README.ko.md`, `README.zh.md` | AI, with the change | by people | yes | never |
| Issue, pull request and release templates | `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`, `.github/release_template.md` | pmaster (a project's own stay) | when an issue, a pull request or a release is written | yes | never |

## Instructions for the AI

| What | Where | Who writes it | When it is read | In Git | When it is deleted |
|---|---|---|---|---|---|
| Project rules | `AGENTS.md` (and a folder's own `AGENTS.md`) | a person; a correction adds a rule row | every session | yes | never |
| Claude Code entry | `CLAUDE.md` | a person | every session (it imports `AGENTS.md`) | yes | never |
| Skill table | `SKILLS.md` | a person | when picking a skill | yes | never |
| Skills and the judge | `.claude/skills/<name>/SKILL.md`, `.claude/agents/<name>.md` | a person (protected) | when the step runs | yes | never |
| The same for Codex | `.agents/skills/pmx-run/SKILL.md`, `.codex/agents/judge.toml`, `.claude/skills/pmx-run/codex.md` | a person (protected) | by Codex; the first two only name the files above | yes | never |
| Expert guides | `docs/experts/<expert>.md` | pmaster | when a stage starts (its skill names the guide) | yes | never |
| Fitted expert sentences | `product/experts/<expert>.md` | AI proposes, a person approves (`pmx-fit`) | next to the expert guide | yes | never |
| Reference code | `docs/reference-code/<area>/<stack>/` | a person | before implementing | yes | never |

## Feature documents

| What | Where | Who writes it | When it is read | In Git | When it is deleted |
|---|---|---|---|---|---|
| Feature plan | `product/features/<feature>/intent.md` | AI writes, a person approves | when building that feature | yes | never |
| Acceptance criteria | `product/features/<feature>/acceptance.json` | AI writes, a person approves (changing an approved item needs a person) | by `scripts/verify` on every run | yes | never |
| Implementation plan | `product/features/<feature>/implementation.md`, `plan.md` | AI | while building a large change | yes | never |
| Progress record | `product/features/<feature>/progress.md` | AI, verify and the Stop hook (append only); pmx-run adds a `task: <id> (<kind>)` line when a task starts (`feature`, `bug`, `refactor` or `other`), a `wiki:` line with the wiki pages a finished feature or bug changed, or why none, and a `judge: <verdict> (<judge key>)` line after the judge, or `re-review: <CLEAR\|OPEN> (<key>)` where CI judges | when continuing the feature, and by `/pmx-status` and resume for the stage (dated record lines only) | yes | never |
| Review record | `product/features/<feature>/cross-review.md` | `scripts/review` and reviewers | when fixing review findings | yes | never |
| Decision questions (autonomous work) | `product/features/<feature>/questions.md` | the autonomous leader | by the reviewers of `scripts/pmx-auto decide` | yes | never |
| Design canvas | `index.html` and `screens/` in the design folder (`node scripts/lib/apps.mjs` names it): every screen of the service in the order a user presses through them. Designs from before the canvas: `<feature>/` there | AI, a person approves | before screen work | yes | never (a draft becomes the current screen when its task is done) |

## Project docs

| What | Where | Who writes it | When it is read | In Git | When it is deleted |
|---|---|---|---|---|---|
| Wiki page (what the service does and how it works now, by subject) | `docs/wiki/<kind>/<name>.md`, `docs/wiki/overview.md` | AI, kept up to date | to answer a question or plan a change; before changing the code under its `paths`, if it has any (the docs guard blocks until it is read) | yes | never (edited as it changes) |
| Rules for wiki pages | `docs/wiki/README.md` | pmaster | before writing a page | yes | never |
| Originals of documents filed in the wiki | `docs/raw/<date>-<name>` | AI copies them after the plan is approved (`pmx-wiki`), or a person | when the pages are compared with them | no (gitignored) | by a person; they are gone with the folder, so keep your own |
| Topic doc (how a part works now, not moved to the wiki yet; only in projects from before the wiki) | `docs/topics/<name>.md` | AI, kept up to date | before changing the code under its `paths` (the docs guard blocks until it is read) | yes | never (edited as it changes) |
| Decision record (why) | `docs/adr/NNNN-<title>.md` | AI, a person approves | when you need the why or change a decision | yes | never (superseded by a new record) |
| Wiki index | `docs/wiki/index.md` | `npm run docs:index` and the docs guard | first, when a question is asked or a change is planned | yes | rebuilt |
| How to use pmaster (what to say or type, how it works, settings, this guide) | `docs/pmaster/` | pmaster | when asking how to use pmaster | yes | never; an update of pmaster replaces them |

## Settings

| What | Where | Who writes it | When it is read | In Git | When it is deleted |
|---|---|---|---|---|---|
| Workflow settings | `workflow.config.json` (schema `workflow.schema.json`) | a person (protected) | by every script and hook | yes | never |
| Hooks and permissions | `.claude/settings.json` | a person (protected) | by Claude Code | yes | never |
| Hooks for Codex | `.codex/hooks.json` | a person (protected) | by Codex, once you trust them in `/hooks` | yes | never |
| Code owners of protected paths | `.github/CODEOWNERS` | generated from `scripts/lib/guard.mjs` | by GitHub | yes | never |

## Records and state

Everything under `.pmaster/` is made by the scripts and hooks, is not in Git (gitignored) apart from `.pmaster/installed.json`, and is not edited by hand. Worktrees share `.pmaster/mistakes.jsonl` of the main checkout.

| What | Where | Who writes it | When it is read | In Git | When it is deleted |
|---|---|---|---|---|---|
| Check evidence (result, logs and `verify.pid`, `running.json` of each verify run) | `.pmaster/evidence/<feature>/<run>/` | `scripts/verify` (the guard blocks the agent from writing, copying, linking, unpacking or deleting anything in `.pmaster/evidence`, its feature folders and run folders, also through a symlink; like every guard rule it is a first layer that a script writing files itself, such as `node -e`, gets past) | by people, `scripts/land`, verify itself for the same-failure count (each result carries the count on in `streak`, so removed runs do not lower it), and `/pmx-status`, the prompt hook and the session-start hook (the last run of the current branch) | no | each verify run keeps per feature the newest 5 runs (at least `maxSameFailure`) and the last pass; runs older than 30 days go, except that last pass. Finished runs are counted at once; only folders without a result (a verify still running, screenshots being taken) are spared for 10 minutes |
| Screenshots and API calls | `.pmaster/evidence/<feature>/<time>-drive/` | AI (the `verify` and `design-sync` skills) | by people | no | pruned like the runs above |
| Mistake log | `.pmaster/mistakes.jsonl` | `scripts/verify`, `scripts/mistakes` | by `pmx-correct` (`scripts/mistakes due`) | no | resolved or already-enforced lines 90 days after they were resolved; the rest stays |
| Correction patches | `.pmaster/corrections/<id>/` | `pmx-correct` | by a person applying the patch | no | by hand |
| Changes of protected files made in Codex | `.pmaster/patches/<name>.patch` | AI, in Codex | by a person applying the patch | no | by hand |
| Red record | `.pmaster/state/red.json` | `scripts/verify` (merged under a lock) | by verify's red check, and by `/pmx-status` and the hooks for the 테스트 먼저 stage | no | never (small) |
| Last VERIFIED commit and content | `.pmaster/state/last-verified.json` | `scripts/verify` | by the Stop hook, which does not verify the same content again | no | overwritten; removed when a later verify is not VERIFIED |
| Stop hook count | `.pmaster/state/stop-hook.json`, `.pmaster/state/stop-hook.log` | the Stop hook | by the Stop hook | no | overwritten; the log only grows when a stop is allowed with no feature |
| Same-failure note without a feature | `.pmaster/state/same-failure.log` | `scripts/verify` | by people | no | by hand |
| Write locks | `<file>.lock/` beside `.pmaster/state/red.json` and `.pmaster/mistakes.jsonl` | `scripts/lib/state-file.mjs` | by the next writer of that file | no | right after each write (a lock older than 10 seconds is removed) |
| Skill fingerprint | `.pmaster/state/skills-hash` | the SessionStart hook | by the SessionStart hook | no | overwritten |
| That you were told about Claude as a reviewer in Codex | `.pmaster/state/claude-reviewer-told` | `scripts/review` in Codex | by the next `scripts/review` | no | never (empty) |
| Trace that the hooks ran in a Codex session | `pmaster/codex/<session>` in the git folder all worktrees share | the check before each call in Codex | by `scripts/verify` and `scripts/land` in that session | no | by hand (one line each) |
| pmaster release record (version, commit, source, hash of each pmaster file and block) | `.pmaster/installed.json` | `scripts/pmx-init`, `scripts/pmx-init --adopt`, `scripts/pmx-update` | by `scripts/pmx-update` and the SessionStart hook | yes (added with `git add -f`) | never; each update rewrites it |
| Newest release check | `.pmaster/state/update-check.json` | the SessionStart hook (at most once a day) | by the SessionStart hook | no | overwritten |
| Local app state | `.pmaster/state/dev-up/` | `scripts/dev-up` | by `scripts/dev-up --down` | no | when stopped |
| Parallel sessions | `.pmaster/sessions`, `.pmaster/handoff.md`, `.pmaster/session-result.md`, `.pmaster/before-merge.patch` | `scripts/pmx-session` | by the new session and `scripts/pmx-session results` | no | when the sessions are merged |
| Pull request text | `.pmaster/pr/<task>.md` | AI, from the template | by `scripts/land --body` and the autonomous runner | no | by hand |
| Private names (pmaster only) | `.pmaster/private-names.txt` | a person | by `scripts/check-private.mjs` | no | by hand |
| Earlier versions (no longer used) | `.pmaster/state/attempts.json`, `.pmaster/state/docs-read/` | nothing now: the same-failure count comes from the evidence and doc reads from the session transcript | never | no | removed by the next verify run and session start |

## Autonomous work

| What | Where | Who writes it | When it is read | In Git | When it is deleted |
|---|---|---|---|---|---|
| Run state and approval | `~/.pmaster/auto/<repo>/` | `scripts/pmx-auto` and its hooks | by the runner | no | by the runner |
| The sentence and the task list of work handed over in words | `~/.pmaster/auto/<repo>/handover/<list>.json`; when used words were said and when the last stop was: `used-words.json`, `last-stop.json` | the guard's hook, `scripts/pmx-auto handover`, a stop | by `scripts/pmx-auto handover` | no | `handover/<list>.json` when it is read; the other two stay |
| Work that waits behind a run, and work that was not started after all with its reason | `~/.pmaster/auto/<repo>/queue/`, `~/.pmaster/auto/<repo>/not-started.json` | `scripts/pmx-auto handover`, the runner | by the runner that finishes, and by `/pmx-auto status` | no | an entry when it is taken or autonomous work is stopped; the reasons at the next start |
| State a stopped run goes on from | `~/.pmaster/auto/<repo>/runs/<run>/sealed/`; its hash on origin at `refs/pmx-auto/<run>` | the runner, at each save | by the runner on `/pmx-auto resume` | no (the ref holds only the hash) | when the run is done; the ref of a stopped run when this computer starts a new one |
| Logs of frozen checks that did not pass | `~/.pmaster/auto/<repo>/runs/<run>/checks/` | the runner | by the leader that fixes them, and by a person (the report names the folder) | no | with the run (the 10 newest stay); the last 6 of a task |
| Repository the runner fetches, pushes and calls `gh` from, with the git settings of the start | `~/.pmaster/auto/<repo>/origin/` | the runner, at the start of a run | by the runner; only you can read the settings | no | when the run ends or stops |
| Git settings, marks and git hooks from before the steps at work began | `~/.pmaster/auto/<repo>/runs/<run>/git-before.jsonl`, `~/.pmaster/auto/<repo>/runs/<run>/git-hooks-before.jsonl` | the runner | by the runner on `/pmx-auto resume`, and by a person who undoes a change; only you can read it | no | with the run (the 10 newest stay) |
| Origin's address, the git settings and the git hooks from the start of a run (only a hash of those that are just told) | `~/.pmaster/auto/<repo>/runs/<run>/git-start.json` | the runner, at the start of a run | by the runner on `/pmx-auto resume`, and by a person who undoes a change; only you can read it | no | when the run is done |
| Repositories that commits are judged in | `~/.pmaster/auto/<repo>/runs/<run>/git/<task>-…/` | the runner, again each round | by the runner; the checks and reviewers borrow its objects | no | when the task ends |
| Run worktrees and frozen tools | `~/.pmaster/auto-work/<repo>/<run>/` | the runner | by the leader and reviewers | no | after the run |
| Morning report | `.pmaster/auto/<date>/report.md` | the runner | by a person after the run | no | by hand |
