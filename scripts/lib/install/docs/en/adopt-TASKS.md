# Tasks

Split the approved `product/PRODUCT.md` and `PLAN.md` into tasks. Pick skills from `SKILLS.md`. Section headings and field names like `-> verify:` stay English because `scripts/verify` reads them. Keep at most one task In Progress; while one is there, the Stop hook runs `scripts/verify` before the session ends.

## Planned

- [ ] T-001 [docs] Settle the product policy (draft made from the existing README and planning documents) -> verify: a person approves `product/PRODUCT.md`, then the expert guides are fitted to the service with `pmx-fit` -> commit: feat: product policy
- [ ] T-002 [docs] Settle the reference that points at the existing code -> verify: a person approves `docs/reference-code/`, `npm run check:docs` -> commit: feat: reference code
- [ ] T-003 [docs] Pick what to fix from "Differences from pmaster" in `PLAN.md` -> verify: a person marks the picked items in `PLAN.md` -> commit: one commit per picked item
- [ ] T-004 [docs] Make the first wiki pages from the code and docs (`/pmx-wiki start`) -> depends: T-001 -> verify: a person picks the pages and approves them, `npm run check:docs` -> skill: pmx-wiki -> commit: docs: first wiki pages <!-- if:wiki -->

## In Progress

## Completed
