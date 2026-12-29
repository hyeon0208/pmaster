---
name: pmx-adopt
description: Connect pmaster to an existing project by conversation. Use when asked to bring pmaster's checks, verify, hooks and workflow skills to a project that already has code ("기존 프로젝트에 pmaster 연결", "adopt", "이 프로젝트에 pmaster 붙여"). Runs scripts/pmx-init --adopt (preview, then --yes after approval), then drafts product/PRODUCT.md, a reference that points at the existing code, and the differences list with the person. Runs only in pmaster; the project does not get this skill.
---

# pmx-adopt

The script does the files; you explain, ask, and write the parts that need judgment. Never change the project's existing code, tests or settings. The only existing files that change are `AGENTS.md`, `CLAUDE.md`, `.gitignore` and `THIRD_PARTY_NOTICES.md`, and only by the lines the script appends.

## 0. Before

- The target is a git repository with no uncommitted changes in tracked files and no `workflow.config.json`. Try it first on a scratch clone (`git clone <repo> <scratch>`), look at the result, then on the real repository.
- Tell the person what turns on in their repository (pre-commit gitleaks, pre-push blocks on main/dev except a fast-forward push of `git.mergeInto` when `git.needPR` is false, and force pushes always, the guard on `scripts/`, `.github/`, `workflow.*.json` and deploy commands, the Stop hook while a task is In Progress). They choose with that in mind.

## 1. Answers

1. `scripts/pmx-init --adopt <repo> --print-answers > <scratch>/adopt.answers.json`. Show the draft in the person's language: name, document language, how far the AI may go (step 2), design, infra, CODEOWNERS owner, and each `checks` entry (folder, command, which changed paths trigger it, `needs`).
2. Ask "How far may the AI go?" with the names and lines of `config.levels` in `scripts/lib/auto/text.mjs`, and write the answer as `aiLevel` in place of the draft's `gitMode`: `show` (it shows the commands), `commit`, or `pr` (it commits, pushes and opens the pull request).
   - When the draft says `"gitMode": "team"` (there is a `dev` branch), ask whether finished work goes to `dev`; if so, write `"mergeInto": "dev"` beside it.
   - Overnight merging is refused in an answers file, since only a person turns merging on: write `pr`, and once the connection is on `main` the person runs `scripts/pmx-config auto` in a terminal of their own. It cannot be picked when work goes to `dev`.
   - For another combination (`needPR: true` while the AI only shows the commands, say) keep `gitMode: "custom"` with `mergeInto`, `needPR`, `autoCommit`, `autoPush`, without `aiLevel`.
3. Show every app of `apps` as a table: folder (`path`; `"."` is the top of the repository), `stack`, `roles` (`screen`, `server` or both), and its check command, or that it has none. The script looks for Next.js, React + Vite and Spring Boot apps in every folder and lists them all; do not ask the person to choose one. Ask them to approve the list or correct it: an app that is missing, one that is not deployed on its own (an example, a library), a wrong role. The approved list is what the checks, CI, the review and the skills go by. When you take an app out, take out its entry in `checks` too. Do not write `frontend` or `backend` beside `apps`: they are refused, since the list says it.
4. The command prints what it could not decide on stderr, under `To check:`. Ask the person each of these in their language and write their answer in the file. Do not go on to section 2 until they have answered. For example:
   - No server code found in a Next.js app: ask whether a page reads a database or a secret directly. If yes, add `"server"` to its `roles`; it brings the server skill and guide.
   - Folders it could not tell: ask in one question which of them are apps deployed on their own. Add each that is, with the stack's name in lower case (`flutter`, `nestjs`; pmaster has no default check for one it does not know, so ask for its command and write it in `checks`). The others stay out.
   - A folder name the list cannot take (a space, a letter outside a-z): the person renames the folder first, or the app stays out and nothing checks it. Do not rename it yourself.
   - An app without a check or test command, or without `gradlew`: ask for the command. Without one the app is connected all the same, `scripts/verify` runs nothing for it and says so each time.
5. Check the draft against the project: do the commands really run its tests? Does a test need Docker (Testcontainers → `docker` in `needs`)? Edit the file with the person's answers. Allowed keys and values: `normalize(..., { adopt: true })` in `scripts/lib/install/answers.mjs`.

## 2. Preview, then write

1. `scripts/pmx-init --adopt <repo> --answers <scratch>/adopt.answers.json`. Show the lists: apps, create, append (lines added), skip (kept), refused, differences, to check. If anything is refused, stop and explain; nothing was written.
2. On approval run the same command with `--yes`. It makes branch `chore/pmx-adopt`, writes, and stages exactly the written files. It does not commit and does not turn the hooks on.
3. Check: `git -C <repo> diff --cached --numstat` (existing files: only the three, no removed lines except the last line of a file that had no final newline), `git -C <repo> status --porcelain` (nothing unrelated staged).
4. Ask before committing: `git -C <repo> commit -m "chore: pmx-adopt"`. Then the person runs `! git -C <repo> config core.hooksPath .githooks` (the guard blocks you from it). If the preview listed untracked paths that are local-only output, the person also runs the printed `! printf … >> .git/info/exclude` line once: `scripts/land` refuses untracked files and the guard keeps you out of `.git/info/`. Push and the pull request also need the person's approval. Undo at any point: the `Undo:` line the script printed.
5. In the project: `npm ci`, the `npm ci` of each app (the printed `Next:` has the whole line), Docker running if a check needs it, then `scripts/verify --all`. Every `checks` entry must run and pass (not skipped, not INCONCLUSIVE).

## 3. After the connection is on the default branch

Each of these is its own branch and commit, approved by the person, after the adopt pull request is merged (the judge and the test count compare with the default branch). Work in a session opened in the project for anything that needs its hooks.

- **Product (T-001).** Draft `product/PRODUCT.md` from the project's README and planning documents. Ask what is missing; write only what the person confirms. After the approval, fit the expert guides with `pmx-fit`.
- **Reference (T-002).** Write `docs/reference-code/<area>/<stack>/[CONTEXT]_guidelines.md` for each stack in the list (`node scripts/lib/apps.mjs` names the folder of each; two apps of one stack share it, and the reference says where they differ). Start with the baseline line from the build files: `- Baseline: <items> (checked YYYY-MM-DD, source <official URL>)` (the items `scripts/check-versions.mjs` knows for that stack). Add a `Commands` section (the full check, one test, generated files, and the folder they run in), which `be-feat` and `fe-feat` read. Then one short rule per convention you see (package layout, naming, layers, error handling, tests), each followed by `- Example: \`<path>\`[, \`<path>\`]` pointing at one or two existing files that show it best. No copied code. `npm run check:docs` fails when a pointed file disappears, and `reference-versions` compares the baseline. When the code is split between two conventions (for example JUnit `@Test` and Kotest specs), ask which one new code follows; list the other files in `[IGNORE]_deprecated.md` as `- Not followed: \`<path>\``. Do not change those files. (Scripts also read the older Korean labels `기준 버전`, `본보기`.) Where the reference differs from pmaster's own reference, add a line to `PLAN.md` "Differences from pmaster".
  - A Next.js app has one reference for screens and server code, `docs/reference-code/frontend/nextjs/[CONTEXT]_guidelines.md`; its `Commands` section names the folder the app is in.
  - When the app has server code, add a `Server` section there. Copy the rules and their source URLs from pmaster's `docs/reference-code/frontend/nextjs/server/[CONTEXT]_guidelines.md` (the project does not get that file), and next to each rule point at an existing file that shows it. Code that checks no input or no permission is not an example: leave that rule without one and tell the person which files they are.
- **Differences (T-003).** Walk the person through `PLAN.md` "Differences from pmaster". Change only what they pick, one commit per item; leave the rest as it is. A better pattern than pmaster's becomes a pmaster suggestion, not a change here.
- **Wiki (T-004).** The project gets an empty service wiki (`docs/wiki/`). In a session opened in the project, `/pmx-wiki start` reads the code and docs, lists the pages the service would need and writes the ones the person picks; its docs stay as they are. A project with its own docs has no wiki and no T-004: questions about the service are answered from those. How to use pmaster is in `docs/pmaster/README.md` in every connected project.
- **Local run.** Replace the draft in `PLAN.md` `## Local run` with the project's real start and stop steps (from its README or `CLAUDE.md`).

- **Protection rule.** Tell the person that `scripts/pmx-config github`, in a terminal of their own, sets the protection rule of `main` on GitHub (a rule of their own stays as it is). A project that is not on GitHub yet is put there first, after a secret scan.

## Report

Branch and commit(s), what was written and appended, the verify verdict with the checks that ran, what is still waiting for the person (commit, hooks, push, PR, T-001..T-004), and the undo line.
