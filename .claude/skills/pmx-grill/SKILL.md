---
name: pmx-grill
description: Planning step 3 for pmx-plan. Stress-tests an intent draft in rounds of numbered questions with recommended answers, until every decision branch is settled. Read by path from pmx-plan; a person may run /pmx-grill.
disable-model-invocation: true
---

# pmx-grill

Source: https://github.com/mattpocock/skills/tree/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/productivity/grilling · License: MIT (Copyright (c) 2026 Matt Pocock, see `THIRD_PARTY_NOTICES.md`) · Modified for pmaster: works on `product/features/<slug>/intent.md`; small items get a default marked (추정) instead of a question; hard-to-reverse decisions are always asked; answers go into the intent.

Question the intent draft until you and the person share one understanding. Treat it as a **decision tree**: each decision branches into the decisions that hang off it.

## Rounds

- The **frontier** is every decision whose prerequisites are settled: what you can ask now without guessing at answers you have not heard. Ask the whole frontier in one round, numbered, each with your recommended answer. Then wait.

  ```
  ❓ **Q1** - **<title>**: <question, with the choices>

  ➡️ <recommended answer>
  ```

- Word each question so "yes" accepts your recommendation.
- After each round, recompute the frontier. A question that depends on another open question belongs to a later round.
- Review findings (`pmx-review` plan stage, in `cross-review.md`): a finding the plan can answer is fixed in the intent without a question; a finding that needs the person's decision joins this round as a numbered question with your recommended answer. There is no separate review question.
- Facts are your job: look them up in the code, `product/PRODUCT.md`, `PLAN.md`, `docs/` (a sub-agent for wide searches). Never ask the person for a fact you can find. Decisions are theirs.
- Low-impact items (a label, a default sort): do not ask. Pick a default, mark it `(추정)` and list it under "AI가 혼자 정한 것" in the intent. Hard-to-reverse items (data model, auth, payments, an outside contract, cost, a new library) are always asked, one by one.

## Done

The frontier is empty: every branch visited, every fact looked up, nothing silently assumed. Write the answers into the intent's decisions section, then return to pmx-plan. Do not build on it until the person confirms the shared understanding (pmx-restate does that next).
