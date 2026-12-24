---
name: pmx-tdd
description: Test step for pmx-run. The approved acceptance items are the outer loop; this is the inner red-green loop that turns each item into tests worth keeping. Read by path from pmx-run, be-feat and fe-feat; a person may run /pmx-tdd.
disable-model-invocation: true
---

# pmx-tdd

Source: https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/engineering/tdd · License: MIT (Copyright (c) 2026 Matt Pocock, see `THIRD_PARTY_NOTICES.md`) · Modified for pmaster: acceptance criteria are the outer loop and TDD the inner loop; seams are agreed through the plan approval instead of a separate question; references point at pmaster files (`docs/reference-code`, `pmx-architecture`, `pmx-review`); `GLOSSARY.md` is `product/GLOSSARY.md` together with the intent's terms section.

Before you start, read `docs/experts/qa.md` and, if it is there, `product/experts/qa.md` (the same expert for this service), and work from that viewpoint.

## Two loops

- **Outer:** each item in the approved `product/features/<slug>/acceptance.json`. Its `verify` command fails before the change (the red commit, or the red run `scripts/verify` records when `git.autoCommit` is false) and passes after. `scripts/verify` decides.
- **Inner:** red → green, one small slice at a time, until the outer item passes.

Read the testing guide in `docs/reference-code/<area>/<stack>/` first; it is the source for test style (Kotest `BehaviorSpec`, vitest and so on). Use the terms in the intent's terms section for test names, and `product/GLOSSARY.md` for the rest.

## Seams: where tests go

A **seam** is the public interface where you observe behavior without reaching inside. Tests live at seams, never against internals. The seams are the ones the approved intent and acceptance items name (an API endpoint, a screen state, a use case). If a test needs a seam the plan did not agree, stop and ask the person; that is a plan change. When the shape of the interface itself is in question, read `.claude/skills/pmx-architecture/SKILL.md`.

## A good test

Tests verify behavior through public interfaces, not implementation details. It reads like a spec ("a user can check out with a valid cart") and survives refactors. Examples: [tests.md](tests.md). Mocking: [mocking.md](mocking.md).

## Anti-patterns

- **Implementation-coupled:** mocks your own collaborators, tests private methods, or checks through a side channel (querying the database instead of the interface). It breaks on refactor when behavior did not change.
- **Tautological:** the expected value is computed the way the code computes it, so it can never disagree. Expected values come from an independent source: a literal, a worked example, the acceptance item.
- **Horizontal slicing:** all tests first, then all code. Work in vertical slices: one test → minimal code → repeat. (The acceptance red step is the exception: one failing test per acceptance item, written before implementation, because verify checks it.)

## Rules of the loop

- Red before green: the failing test first, then only enough code to pass.
- One seam, one test, one minimal implementation per cycle. No speculative features.
- Refactoring is not part of the loop; it comes after the checks pass, in the review step (`pmx-review`).
- Never delete or weaken an assertion to get green; `scripts/audit-run` reports it.
