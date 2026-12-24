# Topic docs

<!-- pmaster:docs-guard --> (this mark turns on the docs guard and the docs check; keep it)

A topic doc says how one part of the project works **now**: policy details, data model, concurrency, auth, deployment, integrations. When the behavior changes, change the doc. Why it was chosen goes in a decision record (`docs/adr/`); link to it.

- File name: English, `<name>.md` in lower case with `-` (suggested: `policy.md`, `data-model.md`, `concurrency.md`, `auth.md`, `deployment.md`, `integrations.md`). Title and body in the project's `docsLanguage`.
- Draw the flow with mermaid.
- Front matter, in this form only:

```markdown
---
description: Read when changing how orders are reserved or paid.
paths:
  - backend/src/main/kotlin/**/order/**
  - frontend/src/features/order/**
---
# Order concurrency
```

`description` (English) starts with "Read when" and says when to read it. `paths` lists the code that needs this doc read first: the docs guard hook blocks a change to a matching file until the doc is read in the session (and again after the doc changes or the conversation is compacted). Each entry must match at least one file.

`docs/INDEX.md` lists every topic and decision record, and says where the policy, glossary, screen designs and feature plans are. It is generated (`npm run docs:index`, and by the hook when the agent writes a doc); `npm run check:docs` fails when it is out of date.
