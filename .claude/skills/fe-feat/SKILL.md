---
name: fe-feat
description: Frontend stage for frontend/. Use when a task changes screens or frontend code, from pmx-run or directly. Checks the design, reads the reference code for the configured stack, implements against the backend API types, passes npm run check, and takes screenshots.
disable-model-invocation: true
---

# fe-feat

Owns `frontend/`. Also read `frontend/AGENTS.md`. Before you start, read `docs/experts/frontend.md` and, if it is there, `product/experts/frontend.md` (the same expert for this service), and work from that viewpoint. When the change touches sign-in, payment, personal data or HTML written by users, also read `docs/experts/security.md` and, if it is there, `product/experts/security.md`.

1. **Design.** If `frontend/design/<feature>/index.html` exists, build to it. If `design` is `none`, follow the reference only. If the design is missing for a screen change and `design` is `ai`, follow `.claude/skills/design-sync/SKILL.md` first.
2. **Reference.** Stack = `stack.frontend` in `workflow.config.json` (default `react-vite`). Read `docs/reference-code/frontend/<stack>/**/[CONTEXT]_guidelines.md`; keep the layer rules (eslint boundaries enforce them). Do not read other stacks' folders.
3. **API.** Use the generated types in `src/shared/api/schema.d.ts` when the project has them. If they are stale, `npm run api:types` (the backend contract is `backend/openapi.json`). Without them, follow how the existing code calls the API (the reference points at it).
4. **Implement** with tests (vitest) for the acceptance items. Acceptance `verify` commands use `npm run …` or `npx --no-install …`.
5. **Check:** if `workflow.config.json` has `checks`, run each one whose `paths` match what you changed (`cd <cwd> && <command>`); otherwise `cd frontend && npm run check` (API types, lint, tests, build). Lint config and fixtures are protected; fix the code, not the rules.
6. **Screenshots:** follow `.claude/skills/verify/SKILL.md` (Drive) and, with design `ai`, the side-by-side step in `.claude/skills/design-sync/SKILL.md`.
7. Then `scripts/verify`.
