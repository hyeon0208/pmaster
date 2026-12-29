---
name: pmx-update
description: Bring this connected project to a newer pmaster release. A person types /pmx-update; it previews what the release changes (files replaced, added, deleted, files the project changed, settings merged, changes that weaken a safety check), asks the choices, and leaves applying to the person, who runs the printed scripts/pmx-update --yes line in their own terminal (the script refuses it inside Claude Code).
disable-model-invocation: true
---

# pmx-update

A person asked for it; never start it yourself. The update script copies pmaster's files, not you: never edit `scripts/`, `.claude/`, `.githooks/` or the record (`.pmaster/installed.json`) yourself for an update. In autonomous work the script refuses; stop and say so.

Speak to the person in the `docsLanguage` of `workflow.config.json`, in plain words.

1. Preview: run `scripts/pmx-update $ARGUMENTS` (nothing is written). If it prints `up to date`, say so and stop.
   - `not a project connected with pmx-init`: this folder has no `pmx-init.answers.json`. Stop.
   - `switch to <branch> first`: the update starts from the merge target. Tell the person; do not switch branches for them.
   - `the signature of <tag> does not match`: the release is not signed by a key this project trusts. Stop, show the reason, and do not look for a way around it; a person checks the release.
   - A project connected before pmx-update existed has no `scripts/pmx-update`: tell the person to run, from a pmaster clone, `<pmaster>/scripts/pmx-update --project <this project>`, and stop.
2. Summarize the preview on one page: versions (from → to, commit), the source (say so plainly when it is not the official repository), the CHANGELOG lines as features, and the file counts. Put any `WEAKER` lines first, each in plain words, and say the person must confirm them once more (a line `<version> says:` is the release's own statement; a `.github/workflows/` line means a CI check was dropped or edited: name which). Then say in a line each: `signature: not checked` when it is, `Moved hooks`, and `Notes`. A missing CHANGELOG section means the release did not say whether it weakens a check, not that it is safe. Without a record (`No record`), name the nearest release and its match count and ask the person to confirm it (or name another) as `--base <tag>`.
3. Choices: only the `choose` lines. For each, run the preview again with `--diff <path>` (the line `To see a file's two sides` shows the command) and say in plain words what the project changed and what pmaster changed. Ask them together in one AskUserQuestion (one question per file, up to 4; more in a second round), options keep (recommended), new, and merge where the line offers it, each with what it means for that file. Then run the preview again with the answers as `--choose <path>=<keep|new|merge>` (and `--base <tag>`), so the digest covers them.
4. Apply: you do not apply it; the script refuses `--yes` inside Claude Code (also as `! …`). Give the person the `Apply` line of that last preview exactly as printed, to run in their own terminal outside Claude Code, from the project folder. Add `--accept-weaker` only when the person confirmed the WEAKER lines. Wait until they say it ran, then read the worktree it names.
5. Report (from what the person pasted, or by reading the worktree and branch): the worktree and branch it wrote (your checkout and this session's hooks are unchanged until the merge), the verify verdict, and the next commands the script printed (commit, push and pull request, or merge). NOT VERIFIED: do not merge; show the reason from verify's output. Fixing the project for a new rule is a new task (`scripts/pmx-task add`), not part of the update. Undo is the printed `Undo:` line.
