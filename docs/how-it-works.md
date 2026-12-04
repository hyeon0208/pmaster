# How it works
<!-- updated: 2026-12-04 -->

Languages: English | [한국어](how-it-works.ko.md) | [中文](how-it-works.zh.md)

> Filled in as features land.

## Flow

A project starts from `scripts/pmx-init` or `/pmx-start` (an existing one is connected with `scripts/pmx-init --adopt`, whose `checks` replace the default backend and frontend checks): answers go to `pmx-init.answers.json` and `workflow.config.json`. Each feature is planned with `pmx-plan` (intent and acceptance criteria approved by a person), then built through `pmx-run`, which picks stage skills from `SKILLS.md`.

## Checks and verify

## Agents and judges

Self-correct: `scripts/verify` records each failure in the main checkout's `.pmaster/mistakes.jsonl`, one line per task and failure signature (not during the red phase, not on detached HEAD or in CI; INCONCLUSIVE and flaky runs are not mistakes, but a STOP is recorded). When the same signature fails in `selfCorrect.threshold` different tasks, or a person states a rule to keep, the `pmx-correct` skill (pmx-run section 6, after the feature commit and the judge) turns it into a check or one guidance line. A new check is proven with `scripts/prove-check` (passes on the base, the repro alone passes, together they fail). Protected changes stay a patch a person applies with `! git apply`; the guard blocks the agent from applying them. The change lands as a separate `chore(correct)` commit, which the judge checks again.

## Configuration

See [configuration.md](configuration.md).
