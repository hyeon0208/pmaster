---
name: pmx-interview
description: Planning step 1 for pmx-plan. Interviews the person one question at a time until the intent of a feature is clear (who, why, success, binding constraint, out of scope). Read by path from pmx-plan; a person may run /pmx-interview.
disable-model-invocation: true
---

# pmx-interview

Source: https://github.com/addyosmani/agent-skills/tree/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/interview-me · License: MIT (Copyright (c) 2025 Addy Osmani, see `THIRD_PARTY_NOTICES.md`) · Modified for pmaster: shortened; the result feeds `product/features/<slug>/intent.md` through pmx-plan instead of `docs/intent/`; links to other skills replaced by pmx-plan steps; skip rule added.

What people ask for and what they want differ. Find the gap before any intent, criteria or code exist.

## When to skip

pmx-plan decides. Skip only when the request already says **who** uses it, **why** now, and what **success** looks like. Then write one line the person can overturn: `인터뷰 생략: <reason>` (in `docsLanguage`). Never interview in a non-interactive run (CI, `claude -p`, loops); report the missing facts as a blocker.

## Steps

1. **Guess with a confidence number.** One sentence of what you think they want, and an honest confidence (0–100%). Below ~70%, add on the same line what is missing.
2. **One question at a time, with your guess.**

   ```
   Q: <one focused question>
   GUESS: <your answer and why>
   ```

   Wait for the answer before the next question. The third question often depends on the first. Sometimes guess in a direction you expect them to push back on, so a polite person does not just agree.
3. **Want vs. should want.** Answers like "scalable", "clean", "the standard way", "I should probably…" repeat what a good answer sounds like. Ask: "If you did not have to justify this to anyone, what would you actually want?"
4. **Check the edges.** Ask what is out of scope and what must never happen. Half of misalignment is silent disagreement about what is not being built.
5. **Stop rule.** You are done when you can predict their answers to the next three questions you would ask. If several rounds pass and you still cannot, say so: something basic is missing; offer to step back.
6. **Hand back.** Give pmx-plan the result in five lines: outcome, user, why now, success, constraint, out of scope. pmx-plan writes the intent draft; pmx-restate confirms it later.

## Do not

- Ask three or more questions in one message, or a question without your guess.
- Accept "whatever you think" as an answer: offer two concrete options instead.
- Accept a buzzword goal without asking what it means for them.
- Invent product terms. Describe a function in plain words and put a proposed term in parentheses, for example "flip a word card front to back to memorize it (word cards)". Use a term only after the person confirms it.
- Write intent, criteria or code before the interview ends.
