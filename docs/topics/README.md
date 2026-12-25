# Topic docs

<!-- pmaster:docs-guard --> (this mark turns on the docs guard and the docs check; keep it)

Write new docs in the service wiki, by the rules in `docs/wiki/README.md`. This folder holds the docs that were not moved there yet: each says how one part of the project works **now**, so change it when the behavior changes. Why it was chosen goes in a decision record (`docs/adr/`); link to it.

They are checked and read as before. Front matter, in this form only:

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

When you move one to the wiki, take every `paths` entry along: `npm run check:docs` fails while a file that an entry named is on no page (compared with the commit your branch started from). `docs/wiki/index.md` lists the topics that are left here.
