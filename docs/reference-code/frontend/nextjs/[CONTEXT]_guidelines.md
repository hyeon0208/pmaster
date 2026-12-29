# Next.js Stack Context
<!-- updated: 2026-12-29 -->

- Baseline: Next.js 16.4, React 19.3 (checked 2026-12-01, source https://nextjs.org/docs/app/guides/ai-agents, https://www.npmjs.com/package/next)

**Experimental stack.** It is not in the public v1 supported scope until the user has used it on a real project. The skeleton for a new project, `templates/frontend/nextjs/`, has screens only and reads a separate API such as Spring on the server. Follow `server/` for all server code: Route Handlers, Server Actions and data read on the server.

`scripts/verify` compares the `next` and `react` versions declared in `package.json` with the baseline above, down to major.minor. When you raise a version, check that the guides below still hold for it, then update the baseline line.

For Next.js APIs, check the docs of the installed version first (`node_modules/next/dist/docs/`, included since 16.2), not memory. `next dev` rewrites a managed block in `AGENTS.md`; do not remove that block.

Comments say only why (an outside constraint, the reason for a bug workaround). Do not write comments that describe what the code does (review rule). Lint blocks TODO and FIXME.

## Our structure

These folders and names are our choice, not Next.js rules. A new project starts with them. An app that already had its own layout keeps it. There is one sub-guide per folder.

```text
src/app/                       ways in: (app)/orders/page.tsx, api/orders/route.ts
src/components/orders/         order screens: order-list.tsx, order-form.tsx
src/components/ui/             buttons and dialogs that several features use
src/server/orders/             order-actions.ts, order-service.ts, order-repository.ts
src/server/db/ auth/ integrations/   server code that several features use
src/schemas/order-schema.ts    input rules and types, for screens and server
src/lib/                       small tools, such as date formatting
src/test/                      test setup and helpers
```

| File | Job | Names in it |
|---|---|---|
| `app/api/orders/route.ts` | Controller: takes a request to an address | `GET`, `POST` (set by Next.js) |
| `order-actions.ts` | Takes what our own screens send to create, change or delete | `placeOrderAction` |
| `order-service.ts` | Rules and permission | `placeOrder` |
| `order-repository.ts` | Reads and saves in the database | `findOrderById` |
| `order-list.tsx` | Screen | `OrderList` |

- A feature has the same name in `components` and `server`. File names are lowercase with `-`.
- Import from another folder with `@/`, such as `@/server/orders/order-service`, straight from the file. No `index.ts` that exports other files again: with a service and an action in one, a screen that needs only the action breaks the build.
- A separate API server is called in `server/integrations/api-client.ts`, and the feature's service calls that. Without a database there is no repository file.
- The types generated from `backend/openapi.json` are in `schemas/api-schema.d.ts`. Give the ones a screen needs a name in the feature's own schema file, such as `schemas/health-schema.ts`.

Lint stops these:

1. `components` imports from `server` only `*-actions.ts`, not even a type from another file.
2. A repository is called only by a service of its own feature. Another feature calls that service.
3. `app` imports from `server` only services, actions and `server/auth`, never a repository or `server/db`.
4. An action imports from `server` only services, other actions and `server/auth` (not its repository), as a `route.ts` does. A helper it needs goes in `lib`, `schemas` or a service.
5. `server/db` is imported only by repositories and `server/auth`, not even a type from it. Actions and services inside `server/auth` may not either.
6. Every file in `server` has `import 'server-only'`, and `'use server'` is only in `*-actions.ts`.
7. Code in `src` is in one of the folders above.

Lint sees only imports, not whether a service checks permission: a review looks at that. Keep in `server/auth` only sign-in and session code, since actions and `app` may call it. Do not export the database client or a repository function again from `server/auth`, a repository or a service.

`server-only` stops the build only for code that runs in the browser (`'use client'`). A component without it can import a service and still build, so rule 1 is needed as well.

## Ways in

| Case | Way in |
|---|---|
| Our screen reads data again in the browser (search as you type, load more) | `app/api/orders/route.ts` |
| The response itself matters, such as a file download | `app/api/…/route.ts` |
| A call from elsewhere: a mobile app, a payment company's notice | `app/api/…/route.ts` |
| Our screen creates, changes or deletes | `order-actions.ts` (the default) |
| A page reads data when it first opens | `page.tsx` calls the service, with no `route.ts` between |

- Every way in goes to the service, and the service to the repository. `route.ts` is a controller for our own screens and for others alike. It holds no rules.
- Creating, changing and deleting work through `route.ts` too. So that one feature is not built in two ways, our screens use the action; when others need the same change, add a `route.ts` that calls the same service. This is our convention, not a Next.js rule.
- Anyone can call a `route.ts` or an action from outside. Both check their input, and the service checks permission.

## What Next.js says

| Rule or advice | Source |
|---|---|
| Files such as `page`, `layout` and `route`, and groups such as `(app)`, have a fixed meaning. How to divide the other folders is left to the project | https://nextjs.org/docs/app/getting-started/project-structure |
| `proxy.ts` and `instrumentation.ts` go in `src`, next to `app` | https://nextjs.org/docs/app/getting-started/proxy, https://nextjs.org/docs/app/guides/instrumentation |
| A build fails when browser code imports a `server-only` file. No package to install | https://nextjs.org/docs/app/getting-started/server-and-client-components |
| New projects: keep data access in one server-only layer that checks permission and returns only what is needed | https://nextjs.org/docs/app/guides/data-security |
| A Server Component reads from the source and does not call the app's own Route Handler | https://nextjs.org/docs/app/guides/backend-for-frontend |
| Server Actions are for changes. One client runs them one at a time, so do not read data with them | https://nextjs.org/docs/app/guides/server-actions |
| An async Server Component cannot be tested with Vitest | https://nextjs.org/docs/app/guides/testing/vitest |

## Commands

Run them in `templates/frontend/nextjs/`, after `npm ci`. An acceptance `verify` command starts in the project root: put `cd <that folder> && ` before the command there. `api:types` and `check:api` exist only in a project with a backend.

| Need | Command |
|---|---|
| API types, lint (with the layer rules), tests and build (what `scripts/verify` runs) | `npm run check` |
| One test file, also in an acceptance `verify` command | `npm run test -- <path>` or `npx --no-install vitest run <path>` |
| Write `src/schemas/api-schema.d.ts` again after `backend/openapi.json` changed | `npm run api:types` |

## Sources (approved 2026-12-01, revised as they are used)
| Source | Used for |
|---|---|
| Next.js docs https://nextjs.org/docs/app, installed copy `node_modules/next/dist/docs/` | App Router, Server Components, Server Actions, caching, testing. Wins when other sources differ |
| vercel/next.js `examples/with-vitest` | Vitest setup |
| vercel/next-app-router-playground | Layouts, loading and error boundaries |
| vercel/next-learn (dashboard) | Server Component data fetching, Server Actions |
| alan2207/bulletproof-react `apps/nextjs-app` | Feature boundaries only (Next 14, so not its APIs) |
| ixartz/Next-js-Boilerplate | Tool setup (eslint flat config, vitest), for reference only |
