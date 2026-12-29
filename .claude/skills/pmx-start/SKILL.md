---
name: pmx-start
description: Start a new project from this pmaster clone by conversation. Use when asked to make, start or set up a new project or service here ("새 프로젝트", "프로젝트 시작", "new project"). Asks the same questions as scripts/pmx-init with explanations, writes an answers file, runs scripts/pmx-init, then drafts product/PRODUCT.md with the person. Runs only in pmaster; new projects do not get it.
---

# pmx-start

Same result as the terminal wizard `scripts/pmx-init`; you explain the choices and do the product interview. The questions, defaults and allowed values are in `scripts/lib/install/answers.mjs` (`QUESTIONS`). Do not invent other options.

## 1. Ask

Ask in the person's language, a few questions at a time, each with its default and one line on what it changes:

| Key | Default | Notes |
|---|---|---|
| `name` | — | lowercase letters, digits, `-`; becomes `<name>-backend`, `<name>-web`, DB `<name with _>` |
| `docsLanguage` | `en` | `en`, `ko`, `zh`: language of PRODUCT.md, intent, progress, TASKS, PLAN |
| setup | screens and server apart | asked before the stacks and not written in the answers (`SHAPES`): apart (ask both stacks), server only (`frontend` is `none`), screens only (`backend` is `none`); full stack in one project is not available yet (say so, do not offer it). Ask the size first (small, medium, large) and say which setup fits it. With each setup show the folders it makes, and do not ask about them: `web/` (screens), `backend/` (server), `design/` (the design canvas); server only makes `backend/`, screens only makes `web/` and `design/` |
| `backend` | `spring-boot` | `none`; NestJS is not available yet (say so, do not offer it) |
| `frontend` | `react-vite` | `nextjs` (experimental, outside the v1 scope: say this; it calls the Spring API), `none`; Next.js full stack is not available yet. Show the folder tree of each stack from `scripts/lib/install/screen/text.mjs`. Each has one structure, so do not ask about it |
| `structure` | `feature-layered` | only with a backend (`STRUCTURES`): the folders of the server code. Show the folder tree of each with its good and bad points from `scripts/lib/install/screen/text.mjs`. `layered` (by role) fits a small service, `feature-layered` (by feature, then by role) a medium one, `hexagonal` (the core apart from its links to the database and the web) a large one: say which fits the size they picked. The project gets the guides and the folder check of the picked one only, and pmaster does not move code to another structure later |
| `kotlinPackage` | `com.example.<name without ->` | only with a backend |
| `aiLevel` | `show` | "How far may the AI go?", with the names and lines of `config.levels` in `scripts/lib/auto/text.mjs`: `show` (it shows the commands), `commit`, `pr` (it commits, pushes and opens the pull request), and overnight merging. The last one is never written in the answers (it is refused: only a person turns merging on): write `pr`, and tell the person to run `scripts/pmx-config auto` in the new project, in a terminal of their own. Finished work goes to `main`; when they want to collect it in `dev` (gitflow), add `"mergeInto": "dev"`, which also makes it go through pull requests and leaves overnight merging out. It can be changed later with `scripts/pmx-config ai` |
| `gitMode`, `mergeInto`, `needPR`, `autoCommit`, `autoPush` | — | only when the person wants to set each one themselves, and then without `aiLevel`: `fast`, `team` or `custom` with the four values (`MODE_HELP` in `scripts/lib/git-config.mjs`) |
| `infra` | `terraform` | `none` |
| `autoApply` | `true` | apply unprotected self-corrections directly |
| `githubOwner` | `gh api user --jq .login` | for CODEOWNERS |

Database is PostgreSQL; mention it, do not ask. `design` is `ai` (the AI design canvas, the only tool for now): mention it, do not ask; write `none` when the person says they want no design step. When `frontend` is `none`, write `"design": "none"` in the answers file (left out, it means `ai`) and say so. Also ask for the folder (empty or new, outside this clone; default `../<name>`). Do not make a GitHub repository or upload the project (the guard and the script refuse it): after the install the person runs one command (section 4).

## 2. Install

1. Show the answers as JSON and get a yes.
2. Write them to a file in your scratch directory (not in this repository) and run `scripts/pmx-init --answers <file> --out <folder>`.
3. If it exits non-zero, show the message and fix the answers; never edit files in the new project by hand to get past an error.

## 3. Product draft

In the new project, interview the person for `product/PRODUCT.md` (problem and users, core flows, policies, out of scope), in `docsLanguage`. Leave it as a draft: approval is task T-001 in its `TASKS.md`, which then fits the expert guides to the service with `pmx-fit` and writes the first wiki page. Do not commit for them.

## 4. Hand over

Tell the person that the service wiki (`docs/wiki/`) is empty at the start, and when it fills: with the approval of the product policy (T-001) the AI writes `docs/wiki/overview.md`, and each feature gets its page when it is finished. Work that is only planned gets one after its plan is approved, marked as planned. How to use pmaster is apart from it, in `docs/pmaster/README.md`. `/pmx-ask <question>` answers from both.

Tell the person to open a new session in the new folder (skills and hooks load from there) and run `npm ci`, `(cd web && npm ci)` if there is a `web/`, then `scripts/verify --all` (plain `scripts/verify` runs no checks on a fresh project). If it is not on GitHub yet, tell them to run `scripts/pmx-config github` in the new folder, in a terminal of their own: it asks private or public, makes the repository, uploads the project after a secret scan and sets the protection rule of `main`. If they have an empty repository for it already, they first run `git remote add origin https://github.com/<owner>/<repo>.git` there. If it stops halfway, the same command goes on. Cross review (other models also review plans and code, off by default) is set up by the person in a terminal with `scripts/pmx-config cross-review`; never ask for API keys in the conversation.
