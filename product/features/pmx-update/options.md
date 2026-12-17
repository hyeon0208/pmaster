# T-018 pmx-update: options weighed (autonomous work)

The questions put to the reviewers (`scripts/pmx-auto decide`, 2026-12-17). The choices taken and why are the `decision:` lines of `progress.md`; all nine went with option A, with the reviewers' additions recorded there.

Context: pmaster is a Node-script + Claude Code skill toolkit. Projects get pmaster files via `scripts/pmx-init` (new project, whole files from a pmaster clone, some transformed) or `scripts/pmx-init --adopt` (existing project: copies scripts/, .githooks/, chosen .claude/skills/, a few fixed files, and appends a `<!-- pmaster:begin -->…end` block to AGENTS.md / CLAUDE.md / .gitignore). The installer code (`scripts/lib/install/`) is pmaster-only and never copied into projects. The approved intent (person approved 2026-12-16) says: `/pmx-update` shows what changed in a new pmaster release (tag), replaces untouched pmaster files, asks about files the project changed ([new][keep][merge attempt]), only touches inside pmaster blocks, merges workflow.config.json (keep values, add new keys, move renamed keys), safety files are copied by the update script (not the AI) only after a person presses [apply], weakening changes get a top warning and one more confirmation, refuse during autonomous work, projects without a record get the nearest version found and confirmed by a person, a one-line notice at session start, applied on a new branch then `scripts/verify`. Record: `.pmaster/installed.json` (version + per-file hash), committed.

## Q1. Where does the update logic run?
- A (recommended): the project's `scripts/pmx-update` is a thin wrapper. It clones the pmaster source (URL from the record, default the public repo) into a temp folder, checks out the target tag and runs that clone's `scripts/lib/install/update.mjs --project <root>`. The NEW version's file mapping and config-rename rules are used, and older tags are there for the nearest-version search and for the base content of a 3-way merge.
- B: update logic copied into every project (`scripts/lib/update/`); the project's OLD code applies the new files (it cannot know renames introduced later).

## Q2. How is the person's [apply] enforced?
- A (recommended): `scripts/pmx-update` previews by default and writes only with `--yes`. The PreToolUse guard puts an agent's Bash call `scripts/pmx-update … --yes` to Claude Code's own permission prompt (`ask`, same mechanism as protected edits, ADR 0007): the person answers Yes. Blocked in modes with no person (bypass, dontAsk, headless) and in autonomous sessions; the person can run `! scripts/pmx-update --yes` themselves. The skill also asks with AskUserQuestion first.
- B: only the skill's AskUserQuestion (the agent can skip it).
- C: the script refuses `--yes` whenever CLAUDECODE is set (only a person's own terminal can apply).

## Q3. What is a "weakening" change (top warning + one more confirmation `--accept-weaker`)?
- A (recommended): detected by the script, no declarations: (1) a protected pmaster file is deleted, (2) `.claude/settings.json` loses a hook command, (3) generated CODEOWNERS loses a line, (4) a protected file the project changed would be replaced by [new]. Shown first in the preview; `--yes` without `--accept-weaker` refuses.
- B: the release declares weakening changes in a file (pmaster authors must remember).

## Q4. Defaults for files the project changed
- A (recommended): default = keep the project's file. `--choose <path>=new|keep|merge`. merge = `git merge-file` with the base content (taken from the base tag, accepted only when its hash equals the record); a conflict keeps the project file and is reported.
- B: default = merge attempt.

## Q5. Record and .gitignore
- A (recommended): `.pmaster/installed.json` = { version (nearest tag), commit, source, files: {path: sha256}, blocks: {file: sha256} }. `.pmaster/` stays ignored; the record is staged with `git add -f` (tracked files are not affected by ignore rules), so no project's .gitignore must change.
- B: change ignore rules to `.pmaster/*` + `!.pmaster/installed.json` everywhere.

## Q6. Session-start notice
- A (recommended): the existing SessionStart hook (`skills-hook.mjs`) reads the record and, at most once a day, runs `git ls-remote --tags <source>` with a 3 s timeout (cache in `.pmaster/state/update-check.json`); prints one line `pmaster vX is out (this project: vY): /pmx-update`. No network when no record (pmaster itself).
- B: background refresh, shown next session (no wait, more moving parts).

## Q7. No-record project (connected before this feature)
- A (recommended): compare the project's byte-copied pmaster files (scripts/, .githooks/, .claude/skills/) with every tag from v1.0.0 (v0.1.x is the old incompatible template); the tag with most equal files wins (ties: newer). Preview names it with the match count; `--yes` refuses until the person passes `--base <tag>`.

## Q8. After writing
- A (recommended): new branch `chore/pmx-update-<to>` (refuse on dirty tracked files, existing branch, detached HEAD), stage exactly the written files, run the project's new `scripts/verify`; not VERIFIED → exit 1 with the reason and "do not merge". Commit only when `git.autoCommit` is true and verify passed; push/PR commands are printed (the skill follows `git.autoPush`/`needPR`).

## Q9. Which files are pmaster's (managed)?
- A (recommended): scripts/**, .githooks/**, the project's pmaster skills in .claude/skills/, .claude/agents/judge.md, .claude/settings.json, workflow.schema.json, SKILLS.md, the CI workflow (ci.yml / pmaster.yml), .github/CODEOWNERS, docs/configuration.md, docs/how-it-works*, docs/documents*, docs/topics/README.md, docs/adr/README.md, product/README.md, product/AGENTS.md, product/CLAUDE.md, frontend/design/AGENTS.md|CLAUDE.md, .editorconfig, THIRD_PARTY_NOTICES.md, root package.json/package-lock.json of a pmx-init project, AGENTS.md / CLAUDE.md / .gitignore (whole file in pmx-init projects, the pmaster block in adopted ones). Never: product/ content, PLAN.md, TASKS.md, README, docs/INDEX.md, project topics/ADRs, docs/reference-code/ (AGENTS.md: existing projects' references are never overwritten automatically), app code, pmx-init.answers.json.
