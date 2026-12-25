---
name: fe-feat
description: Frontend stage for frontend/. Use when a task changes screens or frontend code, from pmx-run or directly. Checks the design, reads the reference code for the configured stack, implements against the backend API types, passes the stack's checks, and takes screenshots.
disable-model-invocation: true
---

# fe-feat

Owns `frontend/`. Also read `frontend/AGENTS.md`. Before you start, read `docs/experts/frontend.md` and, if it is there, `product/experts/frontend.md` (the same expert for this service), and work from that viewpoint. When the change touches sign-in, payment, personal data or HTML written by users, also read `docs/experts/security.md` and, if it is there, `product/experts/security.md`.

**Next.js app:** when `stack.frontend` in `workflow.config.json` is `nextjs`, screens and server code can share one package, so before you start always read all three viewpoints, whatever the change touches: `docs/experts/frontend.md`, `docs/experts/security.md` and `docs/experts/backend.md`, and `product/experts/frontend.md`, `product/experts/security.md` and `product/experts/backend.md`. Skip a guide that is not installed. The app may be in another folder than `frontend/`: the `Commands` section of the stack's first guide names it.

1. **Design.** If `frontend/design/<feature>/index.html` exists, build to it. If `design` is `none`, follow the reference only. If the design is missing for a screen change and `design` is `ai`, follow `.claude/skills/design-sync/SKILL.md` first.
2. **Reference.** Stack = `stack.frontend` in `workflow.config.json` (default `react-vite`). Read `docs/reference-code/frontend/<stack>/**/[CONTEXT]_guidelines.md`; keep the layer rules (lint enforces them). Do not read other stacks' folders. Test tools and commands come from there, not from this file; where the reference does not say (an adopted project may have none yet), follow the existing code and tests.
3. **API.** Use the generated types when the project has them, from the file the stack's guides name. If they are stale, write them again with the stack's command for it (without one, the message of the failing check names it; the backend contract is `backend/openapi.json`). Without them, follow how the existing code calls the API (the reference points at it).
4. **Implement** with tests for the acceptance items. Acceptance `verify` commands run only this feature's tests, with a tool the project already has installed: they never download one.
5. **Check:** if `workflow.config.json` has `checks`, run each one whose `paths` match what you changed (`cd <cwd> && <command>`); otherwise the full check in the `Commands` section of the stack's first guide (`docs/reference-code/frontend/<stack>/[CONTEXT]_guidelines.md`), or in an older project without that section the one `frontend/AGENTS.md` names. With none of these, or when `checks` has no entry for what you changed, do not guess: ask the person, and give them the `checks` entry to add (once set, `checks` replaces every default check, so it must list the other folder's too). Give them that entry too when `scripts/verify` does not name your check among those it ran (where CI judges, look in its log): without `checks` it knows only pmaster's own stacks, and its VERIFIED then says nothing about this change. If they answer that the folder has no check, note it in `PLAN.md` with the date and who said it; when that note is there, do not ask again, and say in the report that the folder was not checked. Lint config and fixtures are protected; fix the code, not the rules.
6. **Screenshots:** follow `.claude/skills/verify/SKILL.md` (Drive) and, with design `ai`, the side-by-side step in `.claude/skills/design-sync/SKILL.md`.
7. Then `scripts/verify`.
