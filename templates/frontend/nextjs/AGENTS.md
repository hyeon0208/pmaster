# Frontend Instructions

Before you start, read `docs/experts/frontend.md` and, if it is there, `product/experts/frontend.md` (paths from the project root), and work from that viewpoint.

## Scope

This package is a Next.js (App Router) and TypeScript frontend. It is an **experimental stack**: it stays out of the supported public v1 scope until it has been used in a real project. The first version is frontend only and calls a separate API such as Spring.

## Required Reading

Before a UI change, read `../product/PRODUCT.md`, `../PLAN.md`, `../TASKS.md`, the screens of the task on the design canvas (`./design/index.html`; designed before it: `./design/<feature>/`) and `docs/reference-code/frontend/nextjs/**/[CONTEXT]_guidelines.md` at the repository root. For Next.js APIs, first check the docs of the installed version as the block below says.

## Architecture

| Folder | Holds |
|---|---|
| `src/app` | Ways in: pages, layouts and `api/…/route.ts` |
| `src/components/<feature>`, `src/components/ui` | Screens of a feature, and what several features use |
| `src/server/<feature>` | `*-actions.ts` (requests from our screens), `*-service.ts` (rules and permission), `*-repository.ts` (database) |
| `src/server/db`, `auth`, `integrations` | Server code that several features use, such as the API client |
| `src/schemas` | Input rules and types that screens and server share |
| `src/lib` | Small tools; browser adapters in `src/lib/browser` |
| `src/test` | Test setup and helpers |

A page reads data through a service and passes it to components. A feature has the same name in `components` and `server`. The first guide says which way in to use.

## Enforced Rules

| Rule | Enforced by | Where |
|---|---|---|
| `components` imports from `server` only `*-actions.ts` | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| A repository is called only by a service of its own feature | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| `app` does not import a repository or `server/db` | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| An action imports from `server` only services, other actions and `server/auth` (not its repository) | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| `server/db` is imported only by repositories and `server/auth`, never by an action or a service there | `boundaries/dependencies`, `npm run lint` | `eslint.rules.js` |
| Code in `src` is in one of the folders above | `no-restricted-syntax`, `npm run lint` | `eslint.rules.js` |
| Every `server` file has `import 'server-only'`; `'use server'` is only in `*-actions.ts` | `no-restricted-syntax`, `npm run lint`; `npm run build` when browser code imports one | `eslint.rules.js` |
| No TODO or FIXME comments | `no-warning-comments`, `npm run lint` | `eslint.rules.js` |
| API types match the ones generated from `backend/openapi.json` | `npm run check:api` | `src/schemas/api-schema.d.ts` |

`eslint-rules.test.ts` tests the rules against `eslint-fixtures/`.

## Design and Accessibility

Use the layout, states, spacing and component structure of the approved design as the implementation baseline. Do not add product UI, tokens or animations of your own. Touch targets are at least 44x44px, and a selected state is never shown by color alone. Spell out loading, error, disabled and empty states.

## Verification

Run the related tests and `npm run check`. Async Server Components are not tested with Vitest (Next.js testing guide), so keep them as thin loaders in `page.tsx` and test the components and services.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
