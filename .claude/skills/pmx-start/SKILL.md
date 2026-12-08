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
| `name` | — | lowercase letters, digits, `-`; becomes `<name>-backend`, `<name>-frontend`, DB `<name with _>` |
| `docsLanguage` | `en` | `en`, `ko`, `zh`: language of PRODUCT.md, intent, progress, TASKS, PLAN |
| `branchStrategy` | `main` | `gitflow`: feature branches go to `dev` by pull request |
| `mainAutoCommit`, `autoPush` | `false`, `false` | only with `main` |
| `backend` | `spring-boot` | `none`; NestJS is not available yet (say so, do not offer it) |
| `kotlinPackage` | `com.example.<name without ->` | only with a backend |
| `frontend` | `react-vite` | `nextjs` (experimental, outside the v1 scope: say this; it calls the Spring API), `none`; Next.js full stack is not available yet |
| `design` | `ai` | `none`; Pen is not available yet |
| `infra` | `terraform` | `none` |
| `autoApply` | `true` | apply unprotected self-corrections directly |
| `githubOwner` | `gh api user --jq .login` | for CODEOWNERS |

Database is PostgreSQL; mention it, do not ask. Also ask for the folder (empty or new, outside this clone; default `../<name>`) and whether to put it on GitHub now (`<owner>/<repo>` of an existing empty repository).

## 2. Install

1. Show the answers as JSON and get a yes.
2. Write them to a file in your scratch directory (not in this repository) and run `scripts/pmx-init --answers <file> --out <folder>` (if the person asked for GitHub, show the push and protection commands first, and after their yes add `--github <owner>/<repo> --yes`: your shell has no terminal, so without `--yes` it only prints them).
3. If it exits non-zero, show the message and fix the answers; never edit files in the new project by hand to get past an error.

## 3. Product draft

In the new project, interview the person for `product/PRODUCT.md` (problem and users, core flows, policies, out of scope), in `docsLanguage`. Leave it as a draft: approval is task T-001 in its `TASKS.md`. Do not commit for them.

## 4. Hand over

Tell the person to open a new session in the new folder (skills and hooks load from there) and run `npm ci`, `(cd frontend && npm ci)` if there is a frontend, then `scripts/verify --all` (plain `scripts/verify` runs no checks on a fresh project). Print the GitHub commands `scripts/pmx-init` gave if it did not push.
