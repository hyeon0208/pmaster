# How it works
<!-- updated: 2026-12-03 -->

Languages: English | [한국어](how-it-works.ko.md) | [中文](how-it-works.zh.md)

> Filled in as features land.

## Flow

## Checks and verify

## Agents and judges

Self-correct: `scripts/verify` records each failure in the main checkout's `.pmaster/mistakes.jsonl`, one line per task and failure signature (not during the red phase, not on detached HEAD or in CI; INCONCLUSIVE and flaky runs are not mistakes, but a STOP is recorded). When the same signature fails in `selfCorrect.threshold` different tasks, or a person states a rule to keep, the `pmx-correct` skill (pmx-run section 6, after the feature commit and the judge) turns it into a check or one guidance line. A new check is proven with `scripts/prove-check` (passes on the base, the repro alone passes, together they fail). Protected changes stay a patch a person applies with `! git apply`; the guard blocks the agent from applying them. The change lands as a separate `chore(correct)` commit, which the judge checks again.

## Configuration

See [configuration.md](configuration.md).
