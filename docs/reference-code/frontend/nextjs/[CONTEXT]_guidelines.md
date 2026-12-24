# Next.js Stack Context
<!-- updated: 2026-12-24 -->

- Baseline: Next.js 16.4, React 19.3 (checked 2026-12-01, source https://nextjs.org/docs/app/guides/ai-agents, https://www.npmjs.com/package/next)

**Experimental stack.** It is not in the public v1 supported scope until the user has used it on a real project. The skeleton for a new project, `templates/frontend/nextjs/`, has screens only and calls a separate API such as Spring. For an app that has its own server code (Route Handlers, Server Actions, data read on the server), follow `server/` as well.

`scripts/verify` compares the `next` and `react` versions declared in `package.json` with the baseline above, down to major.minor. When you raise a version, check that the guides below still hold for it, then update the baseline line.

Layers: `app -> features -> platform -> shared`. Folders, naming rules and the API boundary match the react-vite reference; the route files in `src/app` take the role of react-vite's `pages` layer (`src/pages` is a name reserved by the Pages Router).

For Next.js APIs, check the docs of the installed version first (`node_modules/next/dist/docs/`, included since 16.2), not memory. `next dev` rewrites a managed block in `AGENTS.md`; do not remove that block.

Comments say only why (an outside constraint, the reason for a bug workaround). Do not write comments that describe what the code does (review rule). Lint blocks TODO and FIXME.

## Commands

Run them in `templates/frontend/nextjs/`, after `npm ci`. An acceptance `verify` command starts in the project root: put `cd <that folder> && ` before the command there. `api:types` and `check:api` exist only in a project with a backend.

| Need | Command |
|---|---|
| API types, lint (with the layer rules), tests and build (what `scripts/verify` runs) | `npm run check` |
| One test file, also in an acceptance `verify` command | `npm run test -- <path>` or `npx --no-install vitest run <path>` |
| Write `src/shared/api/schema.d.ts` again after `backend/openapi.json` changed | `npm run api:types` |

## Sources (approved 2026-12-01, revised as they are used)
| Source | Used for |
|---|---|
| Next.js docs https://nextjs.org/docs/app, installed copy `node_modules/next/dist/docs/` | App Router, Server Components, Server Actions, caching, testing. Wins when other sources differ |
| vercel/next.js `examples/with-vitest` | Vitest setup |
| vercel/next-app-router-playground | Layouts, loading and error boundaries |
| vercel/next-learn (dashboard) | Server Component data fetching, Server Actions |
| alan2207/bulletproof-react `apps/nextjs-app` | Folder structure and feature boundaries only (Next 14, so not its APIs) |
| ixartz/Next-js-Boilerplate | Tool setup (eslint flat config, vitest), for reference only |
