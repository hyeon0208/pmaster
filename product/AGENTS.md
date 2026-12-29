# Product Instructions

Before you start, read `docs/experts/planner.md` and, if it is there, `product/experts/planner.md` (paths from the project root), and work from that viewpoint.

- `PRODUCT.md` is the source of product policy. Do not repeat policy in code, the task list or other rules; point to it.
- Each feature lives in `features/<slug>/`: `intent.md` (what and why), `acceptance.json` (criteria only: 3 to 10 items for a feature, 1 to 10 for a bug with the reproduction first), and its progress record (log and approvals), which `scripts/pmx-task note` writes and `scripts/pmx-task show <task>` prints.
- A person approves intent and acceptance criteria before tests or code are written. Follow `.claude/skills/pmx-plan/SKILL.md`.
- Write a criterion so a command can decide it (`verify`). If only a person can judge it, say so in the item.
