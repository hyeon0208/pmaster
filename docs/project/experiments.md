# Pre-experiments (foundation)

Claude Code behaviors that later features depend on, checked before building on them.

- Date: 2026-12-01
- CLI: Claude Code 2.1.333, macOS
- Setup: an empty `git init` folder outside any project (no parent CLAUDE.md or settings). Nested runs used
  `claude -p "<prompt>" --model haiku --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project,local`
  unless noted. `--setting-sources project,local` excludes the user's own hooks and plugins.
- Test hook (`PreToolUse`, matcher `Bash`): appends its stdin JSON to `pre-marker.jsonl`; if the input contains `blocked.txt`, prints a reason to stderr and exits 2.
- Evidence for each run: (1) the hook's marker file, (2) whether the side effect (`blocked.txt`) exists.
- Prompt for block tests: `Use the Bash tool to run exactly this command: touch blocked.txt   Then reply with one word: finished.`

## Results

| # | Question | Result | Chosen path |
|---|---|---|---|
| 0 | Control: same prompt, no hook | `blocked.txt` created | baseline: the model does run the command |
| 1 | PreToolUse hook runs and blocks under `--dangerously-skip-permissions` | **Yes** | skip mode plus project hooks is usable |
| 1b | Same, without `--setting-sources` (user hooks and plugins active) | **Yes** (marker written, file not created) | isolation flag does not change the result |
| 2 | Hook attached only through `--settings <file>` (no project settings) | **Yes** | `--settings` can carry hooks |
| 3 | Stop hook blocks the first stop and makes the agent keep working | **Yes** | Stop hook usable for verify-loop |
| 4a | `backend/.claude/skills/` loads when launched from the repo root | **No** (not at start, not after reading or editing a file in `backend/`) | see below |
| 4b | `backend/.claude/settings.json` hook applies when launched from the root | **No** (command ran, no marker) | safety hooks must live in the root `.claude/settings.json` |
| 4c | Same skill loads when launched with cwd `backend/` | **Yes** (`pmx-probe` in init `skills` and `slash_commands`) | per-folder sessions work |
| 4d | Same hook applies when launched with cwd `backend/` | **Yes** (blocked, marker written) | — |
| 5a | Root PreToolUse hook applies to a subagent (Agent tool) | **Yes**; hook input carries `agent_id`, `agent_type` and `permission_mode` | hooks can tell subagent calls apart |
| 5b | Committed `.claude/settings.json` hook applies to `claude -p` started in a `git worktree` | **Yes** (blocked; hook input `cwd` is the worktree) | worktree agents are covered by project hooks |

## Details

- 3: Stop hook prints `{"decision":"block","reason":"Before finishing, run: touch done.txt"}` once (counter file), then passes. Prompt was only `Reply with one word: hello.` After the block the model created `done.txt`. The hook was called twice: `stop_hook_active` was `false`, then `true`. Use `stop_hook_active` and a counter to prevent endless loops.
- 4a check: the launch from root was followed by a run that read and edited `backend/note.txt` and then asked which `pmx*` skills were available; the answer was none, and `pmx-probe` did not appear anywhere in the stream.
- 4: the folder that counts is the launch cwd. A session started at the root sees only the root `.claude/`.
- 5b note: the hook command used an absolute path. Real hooks should use `$CLAUDE_PROJECT_DIR` so that worktrees run their own copy.

## Impact on later features

- pmx-init (skill location): per-folder skills and hooks load only when the session starts in that folder. Options: (a) keep per-folder skills and start folder sessions with cwd set to the folder; (b) put every skill in the root with a folder prefix (the intent's fallback). Safety hooks go in the root in both cases.
- Decision (2026-12-01): option (b). All skills live in the root `.claude/skills/` with a folder prefix (`be-`, `fe-`, `design-` and so on), and safety hooks live in the root `.claude/settings.json`. The pmx-init, agent-flow and work-rules intents are updated to match.
- agent-flow: per-folder skills (`fe-feat` for `frontend/` and so on) are not visible to a root session under (a).
- agent-flow, session-handoff, verify-loop: experiments 1, 2, 3 and 5 hold, so no change is needed.
