# pmaster in Codex

Read this first when you run in Codex CLI (`CODEX_THREAD_ID` is set in your shell). The skills are written for Claude Code; the rules, checks and files are the same. Here is what is different.

## The checks must be on

- Each request of the person comes with a line that starts with `pmaster stage:` while a task is in progress, and a session starts with a list `Project docs`. When neither is there, pmaster's hooks are off: Codex leaves out hooks that no person trusted, without a word. Change no file. Ask the person to open `/hooks` in Codex, trust the hooks of `.codex/hooks.json` and start a new session. They do this again after each change of that file.
- `scripts/verify` and `scripts/land` refuse in a session where the check before each call did not run. Codex trusts each hook by itself, so this can happen while the two lines above are there.

## Tools

| The skills say | In Codex |
|---|---|
| AskUserQuestion | Ask in your message: the question, the choices with a short reason, your recommendation. Then end your turn and wait. An approval is what the person types as an answer to it, nothing else |
| Agent tool (a sub-agent) | `spawn_agent`, with only the brief and no copy of this conversation. Wait for its answer. Start the ones that do not depend on each other at the same time |
| Agent tool with `subagent_type: judge` | `spawn_agent` with the role `judge` (`.codex/agents/judge.toml`), or without roles the instruction to read `.claude/agents/judge.md` whole and follow it |
| SendMessage to a sub-agent | the tool that gives a running sub-agent more input; when it is gone, a new one with its findings |
| Read tool on a whole file | `cat <file>` in the shell, naming the file, one or a few files in a call. When the output would be cut, `sed -n '1,200p' <file>`, `sed -n '201,400p' <file>` and so on: every line must have been shown. The docs check compares what was shown with the file |
| Edit, Write | the `apply_patch` tool, not `apply_patch` typed in the shell |
| Skill tool, `/<name>` | read `.claude/skills/<name>/SKILL.md`. A person types `$pmx-run` and `$pmx-status` |

When your tools are called from a script (the `exec` tool):

- Call the shell directly, one object per call, and write `workdir`, `shell` and `tty` as plain values or leave them out: `const r = await tools.exec_command({ cmd: "npm test", workdir: "frontend" }); text(r.output);`. The checks read the folder from the script. A folder in a variable, a spread object or the tool under another name is blocked, and so is a `/` right after a `}`.
- A script that still runs in the background and cannot be read closes the shell. The reason names its cell: wait for it, or end it with the `wait` tool and `terminate: true`.
- A doc counts as read only when the script shows its text: `text(r.output)`. Name the doc in the script.

## Blocked here, and what to do

- A protected file (`scripts/`, `.claude/`, `.codex/`, `.github/`, …): Codex cannot show the person a prompt for one edit. Write the change as a patch in `.pmaster/patches/<name>.patch`, say in plain words what it changes, and ask the person to run `git apply .pmaster/patches/<name>.patch` in their own terminal.
- A shell with `tty: true`: what is typed into it later passes no hook. Run commands without it.
- `.env` files in the shell, also through `find`, `xargs` or git. The reason names the word that reaches one. Use `.env.example`.
- A call whose checks did not finish in time. Try once more, then tell the person.

## Outside the sandbox

The sandbox does not let a command write in `.git`, use the network or open a port. Ask for permission from the start (`sandbox_permissions: "require_escalated"` with a one-line reason) for:

- `git commit`, `git switch -c`, `git worktree`, and every other git command that writes
- `scripts/verify`, `scripts/land`, the judge's commands, and tests that start a server
- `scripts/review`: it asks other models and looks whether Claude is logged in
- installing packages, `gh`

A commit or push is still allowed only as `git.autoCommit` and `git.autoPush` say.

## Reviews

- `scripts/review` prints briefs for Codex sub-agents: you start those. When the person turned it on, their logged-in Claude has taken one seat already and its opinion is in the output.
- Skip `scripts/review subscription`: it asks about Codex. When `scripts/review` prints a line to tell the person about `scripts/pmx-config reviewer`, pass it on as it is. They run it in a terminal of their own; it shows what is sent and where before it asks. You never run it or answer it.

## Not in Codex

Autonomous work (`/pmx-auto`), parallel sessions (`scripts/pmx-session open`), `/pmx-start`, `/pmx-adopt` and `/pmx-update`: say that these run in Claude Code or, where there is a script, in the person's terminal.
