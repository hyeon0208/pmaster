# React·Vite Stack Context
<!-- updated: 2026-12-25 -->

- Baseline: React 19.2, Vite 8.2 (checked 2026-12-01, source https://react.dev/versions, https://vite.dev/releases)

This folder is the reference for the React, Vite and TypeScript frontend. `scripts/verify` compares the versions declared in `frontend/package.json` (react, vite) with the baseline above, down to major.minor. When you raise a version, check that the guides below still hold for it, then update the baseline line.

Layers: `app -> pages -> features -> integrations -> shared`. There is one sub-guide per layer.

Comments say only why (an outside constraint, the reason for a bug workaround). Do not write comments that describe what the code does (review rule). Lint blocks TODO and FIXME.

## Commands

Run them in `frontend/`, after `npm ci`. An acceptance `verify` command starts in the project root: put `cd frontend && ` before the command there. `api:types` and `check:api` exist only in a project with a backend.

| Need | Command |
|---|---|
| API types, lint (with the layer rules), tests and build (what `scripts/verify` runs) | `npm run check` |
| One test file, also in an acceptance `verify` command | `npm run test -- <path>` or `npx --no-install vitest run <path>` |
| Write `src/shared/api/schema.d.ts` again after `backend/openapi.json` changed | `npm run api:types` |
