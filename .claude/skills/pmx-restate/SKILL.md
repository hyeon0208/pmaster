---
name: pmx-restate
description: Planning step 4 for pmx-plan, always run right before approval. Explains the planned feature back in plain words so the person can catch a misunderstanding before criteria are fixed. Read by path from pmx-plan; a person may run /pmx-restate.
disable-model-invocation: true
---

# pmx-restate

Written for pmaster (the in-your-own-words approach of pstack; no text copied).

The person approves what they read, not what you meant. Before approval, say the feature back in your own plain words, as if to someone who has not seen the intent.

1. Write 5–10 short lines in `docsLanguage`, no jargon, no terms the person has not confirmed (explain a function and put a proposed term in parentheses):
   - what the user will be able to do, step by step, in the main flow;
   - what happens when it goes wrong (empty, error, not allowed);
   - what is not included;
   - how we will know it works (the success criteria, in everyday words);
   - what you decided alone (the "AI가 혼자 정한 것" list) and the hard-to-reverse decisions.
2. Ask: "제가 이해한 내용이 맞나요? 다르거나 빠진 줄을 알려 주세요."
3. If they correct anything, fix the intent first, then restate again. "Sounds good" or "whatever you think" is not a yes: ask which line they would change.
4. Only after an explicit yes, return to pmx-plan for the intent check and the one-page approval.
