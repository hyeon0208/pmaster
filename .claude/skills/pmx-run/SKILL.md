---
name: pmx-run
description: The entry point for any change to this project. Use when asked to build or change a feature, only plan or spec one without code, fix a bug, refactor, or continue a TASKS.md item ("기능 구현", "기획만", "기능 정의", "버그 고쳐", "리팩터링", "이 작업 진행해", "이어서 해줘"). Load it first, before searching or reading code for such a request, even when the code may not exist yet. Picks the procedure for the task type, reads the built-in stage skills by path (planning, design, TDD, backend, frontend, infra, review, verify), gets an independent judge verdict, and lands the change per workflow.config.json. Not for questions or explanations that change no files.
---

# pmx-run

In Codex (`CODEX_THREAD_ID` is set in your shell) read `.claude/skills/pmx-run/codex.md` first: what stands for the Claude Code tools named here, and which commands run outside the sandbox.

Built-in stage skills are off (`disable-model-invocation: true`), so the Skill tool refuses them: to run one, Read `.claude/skills/<name>/SKILL.md` and follow it. A person may also start one with `/<name>`.

Machines decide when work is done: `scripts/verify` (verdict), `scripts/audit-run` (cheat check) and the `judge` agent (independent rerun). You never declare VERIFIED yourself and never loosen a check, criterion or config to get there.

## 0. Read the setup

- `workflow.config.json`: `git` (`mode` fast | team | custom, `mergeInto` main | dev, `needPR`, `autoCommit`, `autoPush`; no block = fast), `apps` (an older project has `stack`; `node scripts/lib/apps.mjs` shows where each app is in both), `design`, `maxIterations`, `maxSameFailure`, `selfCorrect`. Meanings: `docs/pmaster/configuration.md`.
- `git.autoCommit` false (the default): you never commit; you show the commit messages and commands and a person runs them. `git.autoPush` false: you never push or open a pull request. The guard blocks both. Nobody but a person merges into `main` or `dev`.
- Who judges: **CI judges** when `git.needPR`, `git.autoCommit` and `git.autoPush` are all true and a workflow in `.github/workflows/` has the job `Verify (base checks)` (it runs the base branch's own `scripts/verify` and `scripts/audit-run` on the pull request). Then there is no local full verify and no judge agent; the reviewers read the fixes again instead (section 5). In every other project the `judge` agent stays. The steps below say "CI judges" where they differ.
- Task type: feature, bug or refactor. Take it from the request; if it is not clear, ask once.
- Small feature: changes one screen or one place on the server (not both), no new table, API, outside service or library, no hard-to-reverse decision, nothing to split into parallel sessions. If all hold, say `작은 기능: <reason>` in one line (in `docsLanguage`) that the person can overturn, and write it in progress.md once pmx-plan has made the feature folder. Bugs and refactors have no small lane; "small change" elsewhere means a small feature. A small feature skips the interview, grilling and restating (`pmx-plan`), and the design step unless a new screen appears (`design-sync`); its reviews (`pmx-review`) still run, with the count its size gives inside the person's range. The one-page approval with acceptance items, failing tests first, verify, the judge and land stay.
- Approval points (ask a person, record each one in progress.md, see 8):

  | When | Needs a person |
  |---|---|
  | intent and acceptance criteria | always |
  | plan of a large change | yes |
  | design (feature work only; a small feature only for a new screen) | yes |
  | a hard-to-reverse decision: data model or migration, payments or auth, an outside API contract, a new library or cost | yes, each one, before you build on it |
  | commits | when `git.autoCommit` is false: a person runs the commit commands `scripts/land` prints |
  | pushing the feature branch and opening its pull request | when `git.autoPush` is false: a person runs the printed command |
  | merging into `git.mergeInto` | always: a person runs the printed merge command, or merges the pull request (`git.needPR`) |
  | deploy, data deletion, outside messages | always (the guard blocks deploy commands) |
  | removing tests or changing/removing an approved acceptance item | always (verify fails until a person approves in review) |

## 1. Branch and task

- Never work on `main` or `dev`. Every task gets a feature branch, in every mode. From the base (`git.mergeInto`): `git switch -c feat/<task-number>-<name>`.
- Branch from the base itself, never from another feature branch: a stacked pull request merged out of order drops the change above it. If a failure outside your task blocks your pull request's CI, fix it as a separate task on this same branch (see 7).
- Move the task to `## In Progress` in `TASKS.md` with `-> feature: <slug>` and `-> commit: <message>`. While it is there the Stop hook runs verify before you can stop (not where CI judges).
- Reviewer range, once per task: when the request names it (`검토 2-4`), use it; otherwise ask one question with AskUserQuestion, options [추천 (<review.reviewers of workflow.config.json; when it is not set: 1명, 위험한 작업은 2~3명>)] [1-2] [2-3] [3-5] (the person may type another, such as `2-4`). Once the feature folder exists, write `- <date> task: <task id> (feature|bug|refactor|other)` in its progress.md, with the one kind that fits (where this task's records start; `/pmx-status` and resume read only from there). `other` is work that changes no behavior: documents, a plan without code, chores. `scripts/verify` asks a finished `feature` or `bug` for its wiki line (section 4). Then record the range as `- <date> reviewers: <range> (by <person>)`; every `pmx-review` of the task uses it. When the person picks 추천 and `review.reviewers` is not set, record `- <date> reviewers: default (by <person>)`, never a number: a number would also hold for risky work. When the work is risky (pmx-review 0 lists what) and no path of the changed files says so, also add `- <date> risky: <why>`.
- The person's Codex (their ChatGPT subscription) as one more reviewer, once per project: run `scripts/review subscription` before you ask for the range. When it prints a question, put it in the same AskUserQuestion call as the range (on its own when the request already names the range), every text exactly as printed. The hook saves the answer and tells the person; you never write it. When it prints `no question`, go on. To change the answer: `scripts/review subscription --again`.
- Read the docs this task needs before changing anything, with the Read tool on the whole file, and show the person one line listing them (`읽은 문서: …` in `docsLanguage`): the feature's `intent.md`, `acceptance.json` and `progress.md`; the wiki pages and topics in `docs/wiki/index.md` that are about what you will change, and every one whose `paths` cover the code; `PLAN.md` when you choose technology or change `infra/`, compose or dependency files; `product/PRODUCT.md` when planning. The docs guard hook blocks a change until its required docs are read in this session, and again after a doc changes or the conversation is compacted. Decision records (`docs/adr/`) are read when you need the why or change a decision; they are never required. Put the wiki pages this task will change in its `files:`.

## Split work and open sessions

When the approved plan (`implementation.md`, or the person's request) leaves two or more tasks:

1. Write each task in `TASKS.md` with `-> depends:` and `-> files:` (the folders and files it changes, comma-separated). `pmx-plan` 9a says how to cut a large change into pieces.
2. Run `scripts/pmx-session plan <task...>`. Tasks in one round have no depends between them, no overlapping files (`TASKS.md` and `CHANGELOG.md` do not count) and different features (one feature shares one `acceptance.json`); a task that needs one neither listed nor done waits. A `files` entry that is not a plain relative path counts as overlapping everything. Before any code, show the person all it prints: each task with its files, what can run at the same time and what waits, and the merge order with the reasons. Add your recommendation and ask: parallel (a worktree per task of the round) or one after another. Only a clear yes to parallel opens sessions; any other answer, or none, means one after another. With `git.autoMerge` true show the same but do not offer parallel (the guard lets you open no session): go one after another, and say that the person can type `/pmx-auto <tasks>` to have the tasks of one round made at the same time (at most `auto.parallel`, 2 by default) and merged one by one. A yes to the split is not an approval to merge. Never run in parallel what it keeps apart.
3. One after another: do the tasks here, in the merge order, each on its own branch (section 1). A task that needs one not merged yet waits for that merge.
4. Parallel: `scripts/pmx-session open <task> --model <your model id>` for each task of the round (your own model, so the new session does not start on the default one). It makes `../<project>-<task>` on `feat/<task>-<feature>` from `git.mergeInto` (its `origin/` copy when the local branch is behind it), prepares node_modules (up to 8 minutes: give the Bash call a timeout of 600000 ms and open one task per call; when it says the install failed, the handoff tells the new session to run it again), moves the feature's uncommitted plan folder there, writes `.pmaster/handoff.md` (task, folder, documents to read first) and starts `claude` with one short prompt in a new tmux, Herdr or cmux session. The new session keeps the person's permission settings: never add permission flags or settings. With `sessions.newTerminal` false or an unknown terminal it prints the command: give it to the person. Windows stay open when claude ends unless `sessions.closeWhenDone` is true. Do not work on those tasks here. When pmx-plan 9a cut the work, move the big work's folder into the worktree of the first task of the merge order. A later round starts once the person has merged what it depends on into `git.mergeInto`.
5. When the person says the sessions are done, run `scripts/pmx-session results` here and show every task's commit commands together in one message (section 7), with the merge order it prints. Without `git.needPR` the merges run in this folder in that order (uncommitted `TASKS.md` set aside, first branch merged, each next one rebased in its folder and verified again before its merge), not with land's merge command, which fails in a session folder and for the second branch. A task with no result is still running: say so, do not guess.
6. With `git.needPR`, whenever pull requests of these tasks are open (parallel or one after another), run `scripts/pmx-session prs <task...>` and show its list in its order: link, what changes, check results, why it has that place. Say what `Not listed:` names, but never as something to merge. The person merges one at a time; after each merge put the next branch on the new base, land it again (section 7) and run `prs` again.

Judging, searching and reviewing need only a result: use the Agent tool, not a new session.

## Resume

When the person says "이어서 해줘" (or the like), the prompt hook adds a `pmaster resume:` note computed from the records (`scripts/lib/status.mjs`; the person sees the same with `/pmx-status`). The hook knows only a few phrasings: when the person asks to resume in other words and no such note is in context, run `scripts/pmx-status resume` and use its output as the note. Follow it instead of guessing from the files:

1. Uncommitted files listed: show the list to the person first and keep them. No `git stash`, `checkout`, `restore`, `clean` or `reset`.
2. On `main`, `dev` or the base: say so first and propose switching to the task's feature branch (section 1) before any change.
3. Do not ask again what progress.md already records (approvals, reviewer range, decisions). The gates (plan gate, guard, verify) still check them.
4. Read the docs section 1 names, then go on from the step the note gives (`Resume at:`). Stage 멈춤 (stopped): do not retry; write the premises and attempts and ask a person (section 3).

## 2. Procedure by type

`<skill>` below means: Read `.claude/skills/<skill>/SKILL.md` and follow it.

**Planning only** (the person wants a plan, spec or acceptance criteria and no code)
1. `pmx-plan`.
2. Once it is approved, write what was approved on the page of its subject in the service wiki, `docs/wiki/`, under a heading "planned", or make that page: short, with a link to the feature's `intent.md`, and without `paths`, since there is no code yet. Not in a project without `docs/wiki/README.md`.
3. Stop and report the files. No branch work beyond the plan files and that page, no tests, no code.

**Feature**
1. If `product/features/<slug>/acceptance.json` is not there or not approved, run `pmx-plan` (interview, intent and acceptance draft, plan review, grilling, restating — interview, grilling and restating skipped for a small feature —, intent check, one-page approval, and `implementation.md` for a large change). Code outside `product/` is blocked until the approval is recorded.
2. Design gate: if the change touches a screen and `design` is not `none`, run `design-sync` and get the design approved (a small feature that adds no new screen skips it with a `design:` line, see `design-sync`). The plan gate blocks the code of every screen app, tests too, until the design is approved or that line is there, and again when the approved drafts change.
2a. Terms: copy the confirmed terms of the approved intent that `product/GLOSSARY.md` does not have into it, on this task's branch, so they land with the first commit of the task. When the file is missing, make it: a title and a table with the head row of the intent's terms, in `docsLanguage`. A row a person agreed to change is changed. Skip this when a `Glossary:` line under the table names another task, and in autonomous work, where no person confirmed the terms.
3. Write tests that fail now against the approved criteria (`pmx-tdd`: the acceptance items are the outer loop). Red before any implementation (verify checks it): with `git.autoCommit` true commit both, `test: <feature> acceptance criteria`; with false run `scripts/verify` and see the new items fail (verify records that run in `.pmaster/state/red.json`). Tests edited after that run must still fail without the implementation (verify reruns them that way).
4. Before shaping new modules or interfaces, read `pmx-architecture`. Then `be-feat` for backend changes, `fe-feat` for screens, `infra-check` if `infra/` changes, each in `pmx-tdd` red-green steps. Each stage passes its own check before the next starts. Refactoring waits for the review below, when the checks pass.

**Bug**
1. Add a reproduction item: to the feature's existing `acceptance.json`, or a new `product/features/<bug-slug>/acceptance.json` with `"kind": "bug"` (1 item is allowed), approved by a person like any criteria; record it as `- <date> approved: acceptance (bug, <n> items) by <person>` in that feature's progress.md. Its test must fail now. Red first, as in Feature 3 (commit it, or with `git.autoCommit` false see it fail in `scripts/verify`).
2. Fix, with the stage skill for the area, in `pmx-tdd` steps.

**Refactor**
- No new acceptance items. Existing tests and acceptance items must pass unchanged, and the test count must not drop (verify fails if it does). Do not edit tests to make them pass. Read `pmx-architecture` for the target shape.

**A document to file in the wiki** (a person gives one: "위키에 정리해줘"): `pmx-wiki` from its start, in place of sections 1 to 3 here; it comes back to section 4.

**Every type**: when `scripts/verify` first says VERIFIED, run `pmx-review` (code stage) on the change before the judge (section 5), fix what it finds that is real, and run verify again. CI judges: do this as soon as the feature's acceptance commands and the tests of what you changed pass, and after the fixes run those again, not the full verify; keep the reviewers, they read the fixes again in section 5. Features also get its plan stage inside `pmx-plan`.

## 3. Loop until VERIFIED

- Run `scripts/verify` (add `--root <path>` for another project folder). Fix what it reports and run it again. CI judges: run the `verify` commands of the feature's acceptance items and the test files of what you changed instead. CI runs the full verify on the pull request; the Stop hook does not run it there.
- Write one progress.md line per iteration (format in `.claude/skills/verify/SKILL.md`).
- When the same failure comes back, doubt your premises before trying another fix: write down what you assumed and check each assumption.
- verify records each failure in the mistake log by itself and prints `mistake m-… recorded`. After you fix it, add why it happened: `scripts/mistakes note <id> --cause "<one line>"`.
- If verify prints `STOP same-failure limit`, or the Stop hook stops blocking after `maxIterations`: stop. Add to progress.md what you assumed (premises) and what you tried, then ask a person. Do not change the check, the criteria or the config to get past it. Do not run pmx-correct on a STOP.
- INCONCLUSIVE: run `scripts/doctor` and report its output. Do not install or reconfigure tools unless asked. A row that says `timed out` is not a tool problem: verify cut a command that hung. Look at the process it names (the check's log has the whole list); the code or the environment may be the cause.

## 4. Finish the change

1. With VERIFIED (CI judges: with those tests passing and the review's findings fixed): move the task to `## Completed` in `TASKS.md`. If the project has a design canvas (`index.html` in the design folder), run `node scripts/lib/design-canvas.mjs apply <task>` right after: the task's new drafts become the current screens and land with the code (`check:docs` fails while they are left). It does nothing for a task without drafts.
2. Docs: if behavior a user or contributor sees changed, update `README.md`, `README.ko.md`, `README.zh.md` (and in pmaster itself the docs in `docs/pmaster/` that describe the change, in all three languages; in every other project that folder is pmaster's: do not edit it) together. `npm run check:docs` checks they stay in step.
   - Project docs, before landing: if policy, data or a flow changed, update its page in the service wiki, `docs/wiki/`, or write one when there is none (rules: `docs/wiki/README.md`; keep its mermaid diagram current; what stood there as planned and is built now moves to how things are). A topic doc that covers it and was not moved to the wiki yet (`docs/topics/`) is updated where it is. A project without `docs/wiki/README.md` keeps docs its own way: update them there. Move the intent's decisions section and its ⚠ hard-to-reverse decisions into new records in `docs/adr/` (one per decision, never edit an accepted one: write a new record and mark the old `Superseded by NNNN`). If a technology choice changed, change its row in `PLAN.md` and link the record. `docs/wiki/index.md` is rebuilt by the hook (or `npm run docs:index`); `npm run check:docs` fails when it is stale. When two tasks each added a page and the index conflicts, run `npm run docs:index` again instead of merging it by hand.
   - Which pages changed, for a feature or a bug: under this task's `task:` line in progress.md write `- <date> wiki: <page>, <page>` with the pages this change updated, from the project's top folder (`docs/wiki/`, `docs/adr/`, `docs/topics/`, `product/PRODUCT.md`, `product/GLOSSARY.md`), or `- <date> wiki: none, <why no page had to change>`. The reason may become public: no secrets, no personal data, no details of a security problem that is not fixed. Then, with the task under `## Completed`, run `node scripts/lib/verify/wiki-record.mjs`: it is what `scripts/verify` checks, alone. Fix what it calls `fail` and what it notes. A project that keeps docs its own way needs no such line.
3. `git.autoCommit` true: stage exactly the files of this change (`git add <files>`) and commit with the task's commit message (`git commit`, not `scripts/land`: land pushes or opens the pull request before the judge or the re-review). A correction a person already applied (section "When a person corrects you") is not part of this commit. `git.autoCommit` false: commit nothing; the judge looks at the working tree.

## 5. Independent verdict

**CI judges** (section 0): do section 6 now, before this: anything changed after the re-review makes its record void. Then, on the committed change:

- Continue the same reviewers of the code stage (SendMessage; a seat an outside model had goes to a new Claude sub-agent with its findings) with the diff since they read it and your decision for each finding. They read the code themselves and say, for each finding, fixed or still open, and anything the fixes broke. With no finding and no change since the review there is nothing to read again; record CLEAR all the same.
- A critical point is left: do not open a pull request. Fix it and send it to them again. After three rounds without an end, stop and ask the person.
- Record `- <date> re-review: <CLEAR|OPEN> (<key>)` in progress.md, the key from `scripts/pmx-status judge-key <feature>`, and commit that line (no feature's progress.md is part of the key). Every task needs `-> feature: <slug>` for this, also a refactor or a chore: `scripts/land --ci` refuses a completed task without it. `/pmx-status`, resume and `scripts/land --ci` count CLEAR only while the content is what the reviewers read.

**Every other project**:

- Call the Agent tool with `subagent_type: judge` and pass: the repository path, the commit SHA (or "the working tree" when `git.autoCommit` is false), and the base ref (`git.mergeInto`). Do not pass your own conclusions or evidence.
- Right after the verdict, before changing anything else, run `scripts/pmx-status judge-key <feature>` and record `- <date> judge: <VERIFIED|NOT VERIFIED|INCONCLUSIVE> (<that key>)` in progress.md. The key (`content:<hash>`) is a hash of every file in the repository as it is now (committed or not, ignored files left out), apart from the feature's progress.md, so it holds both when the judge saw a commit and when it saw the working tree (`git.autoCommit` false), and still holds after exactly that content is committed. `/pmx-status` and resume count a VERIFIED line only while the content is still what was judged.
- NOT VERIFIED: record each failing signature the judge reports, `scripts/mistakes add --origin judge --class "<signature>" --task <root>#<task id> --root <root>` (the task is already Completed, so name it; a failure verify already recorded for the task is not added twice). Then move the task back to In Progress, fix, and repeat from 3. A judge failure you cannot reproduce is still a failure until you find why.
- Changed protected paths in the judge's report go into the PR or report as "needs human review".

## 6. Self-correct

- If `.claude/skills/pmx-correct/SKILL.md` exists, Read it and follow it now (it writes `self-correct: nothing due` when there is nothing to do). Otherwise add `- <date> self-correct: skipped (pmx-correct not installed)` to progress.md.
- `git.autoCommit` true: commit the progress.md lines this section wrote: with the `chore(correct): …` commit when there is one, otherwise `git commit -m "chore: <feature> progress" <progress.md>`. `scripts/land` refuses a dirty tree. `git.autoCommit` false: leave them in the working tree; `scripts/land` puts them in the commands it prints.
- If it made a correction, call the judge again (as in 5) before landing. (CI judges: section 5 comes after this one.)

## 7. Land

- With `git.needPR`, first write the pull request's text in `.pmaster/pr/<task>.md` (not in git) from the project's pull request template and pass it: `scripts/land [--ci] --body .pmaster/pr/<task>.md`. land stops before the checks when it is missing, not filled in or may hold a secret. For a later push to an open pull request leave `--body` out and its text stays; when what it says changed, update the file and pass it again (this also replaces what a person changed there).
- CI judges: `scripts/land --ci` pushes the branch and opens the pull request without a local verify. It refuses a dirty tree, content without its `re-review: CLEAR`, and a branch that conflicts with the latest base (it names the files).
- `scripts/land` (every other project) reruns verify and audit-run and stops if either fails. It never merges into `main` or `dev`.
  - `git.autoCommit` false: it commits nothing and prints the commands for a person: the `test:` commit with the criteria and tests (first, alone, so CI's red check passes), the change commit with the task's message, then the merge (`git switch <mergeInto> && git merge --ff-only <branch>`) or, with `git.needPR`, the push and `gh pr create` with your text and the results folded under it as the body. Show them to the person in the final message, all tasks' commands together when several ran in parallel.
  - `git.autoCommit` true: it refuses anything unstaged, commits the staged change (with nothing staged it lands HEAD), then: with `git.needPR` and `git.autoPush` it pushes the branch and opens the pull request to `git.mergeInto`; otherwise it prints the push, pull request or merge command for a person.
- A pull request is done when its CI passes, not when it opens (when a person opened it, ask them to tell you, then wait the same way). Wait: `gh pr checks <url> --watch`: every check, not only the required ones (`Verify (base checks)` is not required). Right after the pull request opens, gh may say "no checks reported" and exit non-zero: wait a little and run it again; that is not a failure.
  - Passed: ask the person to merge (that is the landing approval).
  - Only `Verify (base checks)` failed: the base's own scripts reject this change. When the task rightly changes the checks (a new config key the old schema refuses, for example), say so with the failing lines and let the person decide; do not ask for the merge as if it had passed. Otherwise it is a failure like any other.
  - CI judges and CI failed because of this task: also record each failing signature, `scripts/mistakes add --origin judge --class "<signature>" --task <root>#<task id> --root <root>`; CI records none by itself.
  - Failed: read the failing log (`gh run view <run-id> --log-failed`) and find the cause before you change anything. Caused by this task: move it back to In Progress and repeat from 3, then land again (the same pull request updates; CI judges: after another re-review). Outside this task (an existing flaky test, for example): propose a separate bug task to the person, with the cause you measured. On approval, move the current task to Completed, put the new one In Progress with its own `product/features/<bug-slug>/` and red commit on this same branch, and go from 2. Its criteria approval is one more approval.
  - A check that failed and then passed on a rerun has not passed. Do not rerun jobs to get a green result.
- Never run `git merge`, `gh pr merge`, a push to main/dev, or `--no-verify`, nor `git commit`/`git push`/`gh pr create` when `git.autoCommit`/`git.autoPush` is false. The guard blocks them; do not look for another way.

## When a person corrects you

- Fix the code now, then record the correction in their words: `scripts/mistakes add --source user --rule "<what they said>" --scope task|rule|candidate|style --root <root>`. `task`: only for this task. `rule`: to keep from now on. `candidate`: might be a rule. `style`: a code style point.
- `rule`: follow `.claude/skills/pmx-correct/SKILL.md` now to prepare the patch and proof in `.pmaster/corrections/<id>/`; it is applied and committed in section 6, after the feature commit.
- `candidate` or `style`: ask once in the report, "규칙으로 만들까요?" or "레퍼런스 코드에 반영(수정 또는 추가)할까요?". On approval change `docs/reference-code` (and prepare a lint patch when lint can enforce it).

## 8. Report

- progress.md: one line per human approval, `- <date> approval: <what was approved>`, so the count can be checked (intent + the merge into `git.mergeInto` = 2; the commits and pushes a person runs from land's commands are part of that merge, not extra approvals; one more for the design of a screen feature, unless a small feature skipped it; one more for each hard-to-reverse decision; one more for the criteria of each separate task a CI failure needed).
- Final message: what changed and where, verify verdict and evidence path, judge verdict (CI judges: the re-review and both CI checks), how it landed (the commands for the person, commit, or PR URL), what you could not check, remaining risks, and self-correct: what was resolved, and any patch waiting for `! git apply` with its command.
