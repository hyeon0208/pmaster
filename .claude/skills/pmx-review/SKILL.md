---
name: pmx-review
description: Review step for pmx-run, after scripts/verify first says VERIFIED and before the judge. Reviews the change on two separate axes, Standards (this project's rules and reference code) and Spec (the approved intent and acceptance items), in parallel sub-agents (one for a small feature). Read by path from pmx-run; a person may run /pmx-review.
disable-model-invocation: true
---

# pmx-review

Source: https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/engineering/code-review · License: MIT (Copyright (c) 2026 Matt Pocock, see `THIRD_PARTY_NOTICES.md`) · Modified for pmaster: the fixed point is the base branch; the spec is the feature's intent.md and acceptance.json; standards are AGENTS.md files and `docs/reference-code`; the issue-tracker setup is removed; findings are fixed and verify reruns instead of only being reported.

## 1. Fixed point and diff

The base is `git.mergeInto` in `workflow.config.json`. Diff: `git diff --merge-base <base>` plus untracked files (`git ls-files --others --exclude-standard`); commits: `git log <base>..HEAD --oneline` (empty when `git.autoCommit` is false; the diff is then the working tree). Check that the base resolves and the diff is not empty before going on.

## 2. Sources

- **Spec:** `product/features/<slug>/intent.md` and `acceptance.json` (and `implementation.md` if there is one). A refactor has no new spec: the Spec axis checks that behavior did not change.
- **Standards:** the root and folder `AGENTS.md`, the `docs/reference-code/<area>/<stack>/**/[CONTEXT]_guidelines.md` for this stack, and the smell baseline below. A documented project rule always wins over the baseline; skip anything lint, types or tests already enforce.

Smell baseline (Fowler, *Refactoring* ch. 3), always a judgement call, never a hard violation: Mysterious Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message Chains, Middle Man, Refused Bequest.

## 3. Two sub-agents in parallel (one for a small feature)

Start both at once, each with a fresh context (Agent tool), and give each the diff commands and commit list. A small feature (pmx-run 0): start one sub-agent with both briefs and both lists, and have it report under the two headings.

- **Standards:** the list of standards files and the smell baseline. Brief: "Report per file or hunk (a) each place the diff breaks a documented rule, citing file and rule; (b) baseline smells, named, with the hunk quoted. Separate hard violations from judgement calls. Under 400 words."
- **Spec:** the intent and acceptance paths. Brief: "Report (a) what the spec asked for that is missing or partial; (b) behavior nobody asked for (scope creep); (c) what looks implemented but wrong. Quote the spec line for each. Under 400 words."

## 4. Act

- Show the two reports under `## Standards` and `## Spec`. Do not merge or rerank them: a change can pass one axis and fail the other.
- Fix the real findings now (a missing requirement is a bug in this task), then run `scripts/verify` again. A finding that needs a plan change goes back to the person.
- Cross review (only if `crossReview.enabled`; skip a small change and say why in one line): run `scripts/cross-review code <slug>`, show it under `## Cross review`, check each point yourself (no majority vote), fix what you accept and fill the leader decision table in `cross-review.md` with accepted or rejected and the reason.
- Write one progress.md line: `- <date> review: standards <n> (<fixed>), spec <n> (<fixed>)`.
