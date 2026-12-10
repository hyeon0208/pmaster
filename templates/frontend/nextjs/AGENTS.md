# Frontend Instructions

## Scope

This package is a Next.js (App Router) and TypeScript frontend. It is an **experimental stack**: it stays out of the supported public v1 scope until it has been used in a real project. The first version is frontend only and calls a separate API such as Spring.

## Required Reading

Before a UI change, read `../product/PRODUCT.md`, `../PLAN.md`, `../TASKS.md`, the design page in `./design/<feature>/` and `docs/reference-code/frontend/nextjs/**/[CONTEXT]_guidelines.md` at the repository root. For Next.js APIs, first check the docs of the installed version as the block below says.

## Architecture

The layers are `app -> features -> platform -> shared`. Route files in `src/app` take the role of the react-vite pages layer (`src/pages` is not used: Next.js reserves it for the Pages Router). Fetch data in Server Components, and keep API calls and error normalization in `src/shared/api`.

## Enforced Rules

| Rule | Enforced by | Where |
|---|---|---|
| Dependency direction `app -> features -> platform -> shared`; another feature is imported only through its `index.ts` | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| No TODO or FIXME comments | `no-warning-comments`, `npm run lint` | `eslint.rules.js` |
| API types match the ones generated from `backend/openapi.json` | `npm run check:api` | `src/shared/api/schema.d.ts` |

`eslint-rules.test.ts` tests the rules against `eslint-fixtures/`.

## Expert View

Review your own screen as a senior product designer and frontend engineer would (viewpoint adapted from gstack's design review, see `THIRD_PARTY_NOTICES.md`):

- Every screen has one obvious next step and a clear first, second and third level; users scan, they do not read.
- Empty, error, loading and long-content states are part of the feature, not afterthoughts.
- Clickable things look clickable; conventions beat novelty; an element that does not earn its place is cut.
- Each viewport is designed on purpose (thumb reach, no hover on touch), and keyboard, screen reader and contrast work.

## Verification

Run the related tests and `npm run check`. Async Server Components are not tested with Vitest (Next.js testing guide), so keep them as thin loaders and test the display components and API functions.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
