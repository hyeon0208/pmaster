# Service wiki

<!-- pmaster:docs-guard --> (this mark turns on the docs guard and the docs check; keep it)

What this service does, how it works now and what was learned, one page per subject, for people and AI. When something changes, change its page in the same work; do not add a second page beside it. `index.md` lists every page. It is generated (`npm run docs:index`, and by the hook when the agent writes a page): never edit it by hand.

## Where a page goes

`docs/wiki/<kind>/<name>.md`, with no deeper folders. File name in English, lower case, words joined by `-`. Title and body in the project's `docsLanguage`.

| Folder | Holds |
|---|---|
| `policy/` | rules, exceptions, permissions, and what changed. The approved rule is in `product/PRODUCT.md`; when the two differ, that one is right |
| `features/` | what each feature does now, and what is planned |
| `screens/` | what each screen is for and how people move between them |
| `architecture/` | the system, its data and what it connects to |
| `operations/` | deploying, watching, handling failures |
| `decisions/` | what was chosen and why, in short, with links to the records in `docs/adr/` |
| `lessons/` | what went wrong and what not to do again |

`docs/wiki/overview.md` shows the whole service at a glance.

## Front matter

In this form only:

```markdown
---
description: How an order is reserved and paid, and what to keep to
paths:
  - backend/src/main/kotlin/**/order/**
---
# Orders and payment
```

- `description`: one line in `docsLanguage`, at most 150 characters, that says what the page answers. The index shows it.
- `paths`: only when changing some code needs this page read first. The docs guard hook then blocks a change to a matching file until the page is read in the session (and again after it changes). Each entry must match at least one file. Leave `paths` out when no code depends on the page.

## Writing a page

- Write a rule on one page only and link to it from the others.
- Say how things are now. Put what is not built yet under a heading of its own ("planned"), and what was not checked under another.
- For a decision, say whether a person or the AI made it.
- About 100 lines. Split a longer page by subject.
- Draw a flow with mermaid.
- End with where it came from: the paths of the plans, records or documents it was made from. For a document a person gave, its name and the date it was received: the original is in `docs/raw/`, which git ignores (`.claude/skills/pmx-wiki/SKILL.md`).
- No secrets, no personal data, and no details of a security problem that is not fixed.
- A last line such as `Compared with the code: 2026-12-30 (546e4e4046d6)` says that someone read the page against its code at that commit and it was still right. `node scripts/lib/wiki-check.mjs` prints the line and lists the pages whose code changed after them. Write it only after reading that code; `/pmx-wiki check` does the whole check.

`npm run check:docs` fails on a page in the wrong place, a link to a file that is not there, broken front matter, a path that matches nothing, a moved topic doc whose `paths` were left out, and an index that is out of date. The rest is up to whoever writes and reviews the page.
