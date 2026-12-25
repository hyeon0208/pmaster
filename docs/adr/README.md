# Decision records

One decision per file, `NNNN-<english-title>.md` (for example `0003-read-memo-from-db.md`). Title and body in the project's `docsLanguage`. A record is not edited after it is accepted: when the decision changes, write a new record and add `Superseded by NNNN` to the old one.

Each record has: date, context, options with pros and cons, the choice, and why. Product policy is not repeated; link to `product/PRODUCT.md`. Wiki pages (`docs/wiki/`; topic docs, `docs/topics/`, where they are not moved yet) describe how things work now and link here for the why. `docs/wiki/decisions/` sums the records up.

Front matter, in this form only:

```markdown
---
description: Read when you wonder why memos are read from the database, or want to change it.
---
# 0003 메모는 DB에서 읽는다
```

`description` (English) starts with "Read when". Decision records are listed in `docs/wiki/index.md` but never required before a change.
