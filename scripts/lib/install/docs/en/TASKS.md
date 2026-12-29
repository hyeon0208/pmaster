# Tasks

Tasks from the approved `product/PRODUCT.md` and `PLAN.md`. Pick the skill from `SKILLS.md`. Keep the section headings and the `-> verify:` style fields in English: `scripts/verify` reads them. One task at a time in In Progress; while one is there, the Stop hook runs `scripts/verify` before the session can stop. `files:` lists the folders and files a task changes (comma-separated); `scripts/pmx-session plan` uses it with `depends:` to find tasks that may run in parallel. This list is on this computer only, one for all worktrees, and changes only through `scripts/pmx-task` (without arguments it lists its commands).

```md
- [ ] T-010 [backend] Add orders API -> depends: T-002 -> files: backend/orders/ -> verify: `scripts/verify` -> feature: orders -> skill: pmx-run -> commit: feat(be): orders API
```

## Planned

- [ ] T-001 [docs] Settle product policy and user flows -> verify: a person approves `product/PRODUCT.md`, then the expert guides are fitted to the service with `pmx-fit` -> commit: feat: product policy
- [ ] T-002 [docs] Plan the first feature with `pmx-plan` -> depends: T-001 -> verify: a person approves its `acceptance.json` -> skill: pmx-plan -> commit: test: first feature acceptance criteria
- [ ] T-003 [infra] Choose the provider and deploy method -> depends: T-001 -> verify: a person approves `PLAN.md` -> commit: feat: infrastructure plan <!-- if:infra -->

## In Progress

## Waiting for Merge

## Completed
