---
name: pmx-run
description: Take one task in this project from request to landed change. Use when asked to build a feature, fix a bug or refactor here ("기능 구현", "버그 고쳐", "리팩터링", "이 작업 진행해", a TASKS.md item). Picks the procedure for the task type, runs the stage skills (design-sync, be-feat, fe-feat, infra-check), gets an independent judge verdict, and lands the change per workflow.config.json.
---

# pmx-run

Machines decide when work is done: `scripts/verify` (verdict), `scripts/audit-run` (cheat check) and the `judge` agent (independent rerun). You never declare VERIFIED yourself and never loosen a check, criterion or config to get there.

## 0. Read the setup

- `workflow.config.json`: `branchStrategy` (main | gitflow), `mainAutoCommit`, `autoPush`, `stack`, `design`, `maxIterations`, `maxSameFailure`. Meanings: `docs/configuration.md`.
- Task type: feature, bug or refactor. Take it from the request; if it is not clear, ask once.
- Approval points (ask a person, record each one in progress.md, see 8):

  | When | Needs a person |
  |---|---|
  | intent and acceptance criteria | always |
  | plan of a large change | yes |
  | design (feature work only) | yes |
  | a hard-to-reverse decision: data model or migration, payments or auth, an outside API contract, a new library or cost | yes, each one, before you build on it |
  | landing on main | when `mainAutoCommit` is false (`scripts/land --to-main`); with gitflow the PR merge |
  | deploy, data deletion, outside messages | always (the guard blocks deploy commands) |
  | removing tests or changing/removing an approved acceptance item | always (verify fails until a person approves in review) |

## 1. Branch and task

- Never work on `main` or `dev`. From the base (`main`, or `dev` with gitflow): `git switch -c feat/<task-number>-<name>`.
- Move the task to `## In Progress` in `TASKS.md` with `-> feature: <slug>` and `-> commit: <message>`. While it is there the Stop hook runs verify before you can stop.

## 2. Procedure by type

**Feature**
1. Design gate: if the change touches a screen and `design` is not `none`, run the `design-sync` skill and get the design approved.
2. Write `product/features/<slug>/acceptance.json` (3 to 10 items) and tests that fail now. Commit both: `test: <feature> acceptance criteria`. This red commit must come before any implementation (verify checks it).
3. `be-feat` for backend changes, then `fe-feat` for screens, `infra-check` if `infra/` changes. Each stage passes its own check before the next starts.

**Bug**
1. Add a reproduction item: to the feature's existing `acceptance.json`, or a new `product/features/<bug-slug>/acceptance.json` with `"kind": "bug"` (1 item is allowed). Its test must fail now. Commit it first (red).
2. Fix, with the stage skill for the area.

**Refactor**
- No new acceptance items. Existing tests and acceptance items must pass unchanged, and the test count must not drop (verify fails if it does). Do not edit tests to make them pass.

## 3. Loop until VERIFIED

- Run `scripts/verify` (add `--root <path>` for another project folder). Fix what it reports and run it again.
- Write one progress.md line per iteration (format in the `verify` skill).
- If verify prints `STOP same-failure limit`, or the Stop hook stops blocking after `maxIterations`: stop. Add to progress.md what you assumed (premises) and what you tried, then ask a person. Do not change the check, the criteria or the config to get past it.
- INCONCLUSIVE: run `scripts/doctor` and report its output. Do not install or reconfigure tools unless asked.

## 4. Finish the change

1. With VERIFIED: move the task to `## Completed` in `TASKS.md`.
2. Docs: if behavior a user or contributor sees changed, update `README.md`, `README.ko.md`, `README.zh.md` (and `docs/how-it-works*.md` when it describes the change) together. `npm run check:docs` checks they stay in step.
3. Stage exactly the files of this change (`git add <files>`) and commit with the task's commit message.

## 5. Independent verdict

- Call the Agent tool with `subagent_type: judge` and pass: the repository path, the commit SHA, and the base ref (`main`, or `dev` with gitflow). Do not pass your own conclusions or evidence.
- NOT VERIFIED: move the task back to In Progress, fix, and repeat from 3. A judge failure you cannot reproduce is still a failure until you find why.
- Changed protected paths in the judge's report go into the PR or report as "needs human review".

## 6. Self-correct

- If `.claude/skills/pmx-correct/SKILL.md` exists, run that skill now. Otherwise add `- <date> self-correct: skipped (pmx-correct not installed)` to progress.md.

## 7. Land

- `scripts/land` (it reruns verify and audit-run and refuses if either fails, or if anything is unstaged).
  - main, `mainAutoCommit: true`: main fast-forwards to your branch (pushed when `autoPush` is true).
  - main, `mainAutoCommit: false`: main is unchanged. Ask the person to approve; on approval run `scripts/land --to-main`.
  - gitflow: your branch is pushed and a PR to `dev` is opened with the acceptance results. A person merges.
- Never run `git merge`, `gh pr merge`, a push to main/dev, or `--no-verify`. The guard blocks them; do not look for another way.

## 8. Report

- progress.md: one line per human approval, `- <date> approval: <what was approved>`, so the count can be checked (main with auto-commit off: intent + landing = 2; on: intent = 1; gitflow: intent + PR merge; one more for the design of a screen feature; one more for each hard-to-reverse decision).
- Final message: what changed and where, verify verdict and evidence path, judge verdict, how it landed (commit, main, or PR URL), what you could not check, remaining risks.
