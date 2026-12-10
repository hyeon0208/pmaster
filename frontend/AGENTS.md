# Frontend Instructions

## Scope

This package owns the user interface of the approved frontend profile. The default profile is React, Vite and TypeScript.

## Required Reading

Before a UI change, read `../product/PRODUCT.md`, `../PLAN.md`, `../TASKS.md`, the design page in `./design/<feature>/` and the matching `../docs/reference-code/frontend/react-vite/**/[CONTEXT]_guidelines.md`.

## Architecture

Manage server state with the chosen server state tool and selection state inside a screen with local state. Add global state only when several screens really share it. API calls and error normalization live in the shared API boundary.

## Enforced Rules

| Rule | Enforced by | Where |
|---|---|---|
| Dependency direction `app -> pages -> features -> platform -> shared`; another feature is imported only through its `index.ts` | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| No TODO or FIXME comments | `no-warning-comments`, `npm run lint` | `eslint.rules.js` |
| API types match the ones generated from `backend/openapi.json` | `npm run check:api` | `src/shared/api/schema.d.ts` |

`eslint-rules.test.ts` tests the rules against `eslint-fixtures/`.

## Design and Accessibility

Use the layout, states, spacing and component structure of the design page as the implementation baseline. Do not add product UI, tokens or animations of your own. Touch targets are at least 44x44px, and a selected state is never shown by color alone. Spell out loading, error, disabled and empty states.

## Service-specific Extensions

Per-service platform SDKs, routing, state tools and API contracts follow `../PLAN.md`. When a service needs a shared instruction changed, record it in that document first.

## Expert View

Review your own screen as a senior product designer and frontend engineer would (viewpoint adapted from gstack's design review, see `THIRD_PARTY_NOTICES.md`):

- Every screen has one obvious next step and a clear first, second and third level; users scan, they do not read.
- Empty, error, loading and long-content states are part of the feature, not afterthoughts.
- Clickable things look clickable; conventions beat novelty; an element that does not earn its place is cut.
- Each viewport is designed on purpose (thumb reach, no hover on touch), and keyboard, screen reader and contrast work.

## Verification

Run the related tests and `npm run check`.
