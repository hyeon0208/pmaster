# How it works
<!-- updated: 2026-12-10 -->

Languages: English | [한국어](how-it-works.ko.md) | [中文](how-it-works.zh.md)

## Flow

A project starts from `scripts/pmx-init` or `/pmx-start` (an existing one is connected with `scripts/pmx-init --adopt`, whose `checks` replace the default backend and frontend checks): answers go to `pmx-init.answers.json` and `workflow.config.json`. Each feature is planned with `pmx-plan` (intent and acceptance criteria approved by a person), then built through `pmx-run`, which picks stage skills from `SKILLS.md`. When the work splits into tasks, `scripts/pmx-session plan` shows which may run at the same time (no depends between them, no shared files, different features); a person picks parallel or one after another, and `scripts/pmx-session open` gives each parallel task its own worktree and a new terminal session that starts from a short handoff file.

## Checks and verify

`scripts/verify` gives one verdict: VERIFIED (exit 0), NOT VERIFIED (1) or INCONCLUSIVE (2, a tool problem or a flaky pass). It compares the working tree with the merge-base of the base branch (`git.mergeInto`: `main`, or `dev` in team mode) and runs:

| What | Fails when |
|---|---|
| Checks for the changed paths (backend tests, frontend checks, root script tests, config and docs checks, reference versions, Terraform, secrets); `--all` runs every check | a check fails |
| Acceptance items of the task in progress (`product/features/<feature>/acceptance.json`) | an item's `verify` command fails |
| Red check | a new item already passed at the commit that added it; uncommitted (`git.autoCommit` false): it passed without an earlier verify run that saw it fail with the same tests (criteria and tests come before the code) |
| Approved criteria | an item on the base was changed or removed |
| Test count | a test file has fewer tests or more skips than at the base |

Results and logs go to `.pmaster/evidence/<feature>/<run>/`. `scripts/audit-run` separately looks for assertions removed from tests, empty checks such as `expect(1).toBe(1)`, and changed protected paths. CI runs both again on every pull request.

The Stop hook blocks the agent from stopping while verify fails, up to `maxIterations` times. When the same failure repeats `maxSameFailure` times, the agent stops and records its attempts in `progress.md`.

## Agents and judges

Self-correct: `scripts/verify` records each failure in the main checkout's `.pmaster/mistakes.jsonl`, one line per task and failure signature (not during the red phase, not on detached HEAD or in CI; INCONCLUSIVE and flaky runs are not mistakes, but a STOP is recorded). When the same signature fails in `selfCorrect.threshold` different tasks, or a person states a rule to keep, the `pmx-correct` skill (pmx-run section 6, after the feature commit and the judge) turns it into a check or one guidance line. A new check is proven with `scripts/prove-check` (passes on the base, the repro alone passes, together they fail). Protected changes stay a patch a person applies with `! git apply`; the guard blocks the agent from applying them. The change lands as a separate `chore(correct)` commit, which the judge checks again.

## Configuration

See [configuration.md](configuration.md).
