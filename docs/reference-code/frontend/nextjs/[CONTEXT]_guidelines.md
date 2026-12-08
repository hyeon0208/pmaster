# Next.js Stack Context
<!-- updated: 2026-12-08 -->

Languages: English | [한국어](%5BCONTEXT%5D_guidelines.ko.md)

- Baseline: Next.js 16.4, React 19.3 (checked 2026-12-01, source https://nextjs.org/docs/app/guides/ai-agents, https://www.npmjs.com/package/next)

**Experimental stack.** It is not in the public v1 supported scope until the user has used it on a real project. The first version is frontend only and calls the Spring (later NestJS) API. The skeleton is `templates/frontend/nextjs/`.

`scripts/verify` compares the `next` and `react` versions declared in `package.json` with the baseline above, down to major.minor. When you raise a version, check that the guides below still hold for it, then update the baseline line.

Layers: `app -> features -> platform -> shared`. Folders, naming rules and the API boundary match the react-vite reference; the route files in `src/app` take the role of react-vite's `pages` layer (`src/pages` is a name reserved by the Pages Router).

For Next.js APIs, check the docs of the installed version first (`node_modules/next/dist/docs/`, included since 16.2), not memory. `next dev` rewrites a managed block in `AGENTS.md`; do not remove that block.

Comments say only why (an outside constraint, the reason for a bug workaround). Do not write comments that describe what the code does (review rule). Lint blocks TODO and FIXME.

## Sources (approved 2026-12-01, revised as they are used)
| Source | Used for |
|---|---|
| Next.js docs https://nextjs.org/docs/app, installed copy `node_modules/next/dist/docs/` | App Router, Server Components, Server Actions, caching, testing. Wins when other sources differ |
| vercel/next.js `examples/with-vitest` | Vitest setup |
| vercel/next-app-router-playground | Layouts, loading and error boundaries |
| vercel/next-learn (dashboard) | Server Component data fetching, Server Actions |
| alan2207/bulletproof-react `apps/nextjs-app` | Folder structure and feature boundaries only (Next 14, so not its APIs) |
| ixartz/Next-js-Boilerplate | Tool setup (eslint flat config, vitest), for reference only |
