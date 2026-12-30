---
name: pmx-review
description: The one review of pmx-run, at two stages: the plan before approval (from pmx-plan, before grilling) and the code review after scripts/verify first says VERIFIED, before the judge (where CI judges: after the tests of the change pass). 1 to 5 independent reviewers, each an expert persona, every perspective covered, outside models where they answer and Claude sub-agents in every other seat, one of them looking at the work from a fresh start. Read by path from pmx-plan and pmx-run; a person may run /pmx-review.
disable-model-invocation: true
---

# pmx-review

Source: https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/engineering/code-review · License: MIT (Copyright (c) 2026 Matt Pocock, see `THIRD_PARTY_NOTICES.md`) · Modified for pmaster: the fixed point is the base branch; the spec is the feature's intent.md and acceptance.json; standards are AGENTS.md files and `docs/reference-code`; the issue-tracker setup is removed; findings are fixed and verify reruns instead of only being reported; one review for plans and code with 1 to 5 reviewers (review-unify).

## 0. Stage and number

| Called as | Stage |
|---|---|
| from `pmx-plan` step 2a, `/pmx-review 기획` (plan) | plan: `intent.md`, `acceptance.json`, `implementation.md` |
| from `pmx-run` after the first VERIFIED (where CI judges: once the acceptance commands and the tests of the change pass), `/pmx-review 코드` (code) | code: the change against `git.mergeInto` and the spec |
| `/pmx-review` alone | the script picks: the In Progress task's feature, plan before its approval line, code after |

The number of reviewers is the range the person named (pmx-run 1, which does not ask: the last `- <date> reviewers: <range>` line in progress.md), else `review.reviewers` in `workflow.config.json`. Inside it the size decides: tiny 1, small 2, normal 3, large 4, large with a screen 5. When neither names a number (`reviewers: default` is none), 1 reviewer whatever the size, and for risky work 2, or 3 when it is large. For the plan stage you pick the size from the intent and say it in one line the person can overturn (`검토자 2명: 작은 기능`, in `docsLanguage`); for code the script measures the whole diff. `/pmx-review 코드 4명` means `--reviewers 4`. A number the person gives always wins, for risky work too.

Risky work: code that decides or blocks a merge (the autonomous runner, guard, verify, land, CI settings), login, permissions, payment, secret values, the database. The script sees it in the paths of the changed files; at the plan stage in the `files:` of the In Progress task, so fill that field first. When the work is risky and no path says so (a permission check inside `UserService.kt`), add `- <date> risky: <why>` to the feature's progress.md before the review. The line can add reviewers (when nobody set a number) and gives security the second seat, also with a number the person set; the record's `Reviewers:` line says why the work counted as risky.

## 1. Run the lineup

`scripts/review <plan|code> <slug> [--size tiny|small|normal|large] [--reviewers N|N-M]`. It:

- splits every perspective over the reviewers (bugs, fresh start, goal and policy, rules and structure, security and data, tests, and screens when a screen changes); reviewer i leads the i-th, so with fewer reviewers each takes more. For risky work security comes second and leads the second seat. Each seat reviews as the persona of its lead perspective (senior developer, chief architect, PM, tech lead, security engineer, QA engineer, UX designer).
- gives seats to outside models when `crossReview.enabled` (after the secret check; a code review's bugs seat stays Claude, it runs the code, and so does the seat with security of risky work, at both stages). A code review of risky work with two seats keeps the ordinary order while an outside model can be called (a valid entry, its key is there, the person did not leave it out): Claude then has bugs and security, the model the other seat. A model with no key, over its limit, failing or timing out is replaced by Claude, and the lineup table says `replaced <model>: <why>`. A secret in the material sends nothing and every seat goes to Claude.
- gives one seat to the person's Codex when they chose it for this project (`scripts/review subscription`, pmx-run 1), after the models of `crossReview` and only with two or more reviewers. When the person chose not to use Codex, a Codex in `crossReview` is not called either.
- may wait two minutes for an outside model, or longer: give the Bash call a timeout of 5 minutes.
- appends the record (lineup, outside opinions, decision tables) to `product/features/<slug>/cross-review.md` and prints a brief for every Claude seat.

## 2. Claude seats

Start every printed brief at once, each as its own sub-agent (Agent tool) with a fresh context. Give it the brief only: never your conclusions or other reviewers' opinions. A reviewer runs only the tests that touch the change (the brief says so), never the whole suite or `scripts/verify`. The structure seat also uses the smell baseline below; the goal seat quotes the spec line for each point.

Smell baseline (Fowler, *Refactoring* ch. 3), always a judgement call, never a hard violation: Mysterious Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message Chains, Middle Man, Refused Bequest. A documented project rule always wins over the baseline; skip anything lint, types or tests already enforce.

## 3. Act

- Check every point yourself (no majority vote) and fill the leader decision table in `cross-review.md`: accepted or rejected, with the reason.
- Fresh start (two or more reviewers): its alternatives are not fixes. For each, pick one of keep, change now or next task, with the reason, in the fresh start table. Do not rebuild the work for every alternative.
- What you leave unfixed, an alternative or a finding: write it in `TASKS.md` only when it really happens in normal use (seen, or you can name the ordinary step where it happens), with one sentence that says when and what harm it does. Rare cases, matters of taste and other designs stay in `cross-review.md`. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. This is for what an AI leaves over; what a person asked for is always a task.
- Plan stage: fix in the plan what the plan answers, without asking. What needs the person's decision joins the grilling questions (`pmx-grill`, or the one round of a small feature) with your recommended answer. In autonomous work, those questions go to `scripts/pmx-auto decide` instead. The leader decisions go into the one-page summary.
- Code stage: do the refactoring that `pmx-tdd` left for this step, and fix the real findings now (a missing requirement is a bug in this task), then run `scripts/verify` again (where CI judges, pmx-run 0: the tests of the change, and the same reviewers read the fixes again, pmx-run 5; keep their agent ids). A finding that needs a plan change goes back to the person.
- Write one progress.md line: `- <date> review: <plan|code> <n> reviewers, <findings> findings (<fixed> fixed)`.

Autonomous work: the runner reviews each commit itself with the same lineup and the range approved on the start screen; the leader does not run the code stage, so it refactors when its checks pass, before it ends. The leader runs the plan stage, and during the run `scripts/review` uses the range approved on the start screen, whatever `--reviewers` or progress.md say.
