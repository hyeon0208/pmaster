# Frontend Instructions

Before you start, read `docs/experts/frontend.md` and, if it is there, `product/experts/frontend.md` (paths from the project root), and work from that viewpoint.

## Scope

This package owns the user interface of the approved frontend profile. The default profile is React, Vite and TypeScript.

## Required Reading

Before a UI change, read `../product/PRODUCT.md`, `../PLAN.md`, the task (`scripts/pmx-task show <task>`), the screens of the task on the design canvas (`./design/index.html`; designed before it: `./design/<feature>/`) and the matching `../docs/reference-code/frontend/react-vite/**/[CONTEXT]_guidelines.md`.

## Architecture

Manage server state with the chosen server state tool and selection state inside a screen with local state. Add global state only when several screens really share it. API calls and error normalization live in the shared API boundary.

## Enforced Rules

| Rule | Enforced by | Where |
|---|---|---|
| Dependency direction `app -> pages -> features -> integrations -> shared`; another feature is imported only through its `index.ts` | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| No TODO or FIXME comments | `no-warning-comments`, `npm run lint` | `eslint.rules.js` |
| API types match the ones generated from `backend/openapi.json` | `npm run check:api` | `src/shared/api/schema.d.ts` |

`eslint-rules.test.ts` tests the rules against `eslint-fixtures/`.

## Design and Accessibility

Use the layout, states, spacing and component structure of the approved design as the implementation baseline. Do not add product UI, tokens or animations of your own. Touch targets are at least 44x44px, and a selected state is never shown by color alone. Spell out loading, error, disabled and empty states.

## Service-specific Extensions

Per-service platform SDKs, routing, state tools and API contracts follow `../PLAN.md`. When a service needs a shared instruction changed, record it in that document first.

## Verification

Run the related tests and `npm run check`.
