// The events of Codex CLI (codex-basic-flow), one per run, started by hook.mjs: gives Codex's calls to the checks Claude
// Code's calls go through (guard.mjs, plan-gate.mjs, docs-guard.mjs), which know the rules; here is only what Codex calls
// differently.
//   PreToolUse    a shell command is judged in the folder it runs in, a patch file by file, an MCP tool as it is. Leaves the
//                 trace that verify and land look for.
//   PostToolUse   a patch to a doc rebuilds the docs index.
//   SessionStart  the list of docs.
// Codex runs the call when a hook ends with anything but 2 (codex-cli 0.163.0), and takes "ask" for a failed hook. So here
// everything that cannot be judged ends with 2, and what a person has to allow is blocked with a way to ask them.
import { readFileSync } from "node:fs";
import path from "node:path";
import { postToolUse, preToolUse as docsGate, sessionStart } from "../docs-guard.mjs";
import { contextFor, decide as guard } from "../guard.mjs";
import { decide as planGate } from "../plan-gate.mjs";
import { parsePatch, pathsOf } from "./patch.mjs";
import { docsRead, shellCalls } from "./record.mjs";
import { leaveTrace } from "./trace.mjs";

const HOW_TO_READ = "in the shell, naming the file: cat <file>, or sed -n '1,200p' <file> and so on when it is long (every line)";
const SHELLS = /^(bash|zsh|sh)$/;

class Unjudged extends Error {}

const PLAINLY = 'call it directly, as tools.exec_command({ cmd, workdir: "<folder>" }), with workdir, shell and tty written out as plain values or left out';

// The folders a shell command may run in. The hook's input does not say it; the conversation's record does.
function shellFolders(input) {
  const calls = shellCalls(input.transcript_path, input.tool_use_id, input.tool_input.command);
  if (!calls) throw new Unjudged(`the folder this command runs in cannot be read from the script. In the script, ${PLAINLY}`);
  if (!calls.length) throw new Unjudged("the folder this command runs in is not in the session's record");
  for (const { tty, shell } of calls) {
    if (tty) throw new Unjudged("a shell with tty: true takes more input that no hook sees. Run the command without tty");
    if (shell && !SHELLS.test(path.basename(shell))) throw new Unjudged(`${shell} is not a shell this hook can read (bash, zsh or sh)`);
  }
  return [...new Set(calls.map((c) => path.resolve(input.cwd, c.workdir ?? ".")))];
}

// The call as the calls Claude Code would make.
function callsOf(input) {
  const { tool_name: name, tool_input: given = {} } = input;
  if (name === "Bash") {
    if (typeof given.command !== "string") throw new Unjudged("the shell call has no command");
    return shellFolders(input).map((cwd) => ({ ...input, cwd }));
  }
  if (name === "apply_patch") {
    const parts = parsePatch(given.command);
    if (!parts) throw new Unjudged("the patch could not be read");
    return pathsOf(parts).map((file) => ({ ...input, tool_name: "Edit", tool_input: { file_path: path.resolve(input.cwd, file) } }));
  }
  if (name?.startsWith("mcp__")) return [input];
  throw new Unjudged(`pmaster does not know the tool ${name}`);
}

function blockOf(call, root, warn) {
  const refused = guard(call, { ...contextFor(call), codex: true });
  if (refused) return `pmaster guard blocked: ${refused}. Protected paths, merges and deploys are changed by a person through review.`;
  const early = planGate(call, { root, cwd: call.cwd });
  if (early) return `pmaster plan gate blocked: ${early}`;
  const unread = docsGate(call, root, warn, { read: docsRead, how: HOW_TO_READ, app: "Codex" });
  return unread && `pmaster docs guard blocked: ${unread}`;
}

function preToolUse(input, root) {
  const warnings = new Set();
  for (const call of callsOf(input)) {
    const why = blockOf(call, root, (m) => warnings.add(m));
    if (why) return { why };
  }
  return { warning: [...warnings].join("\n") };
}

const say = (hookEventName, additionalContext, more = {}) => process.stdout.write(`${JSON.stringify({ ...more, hookSpecificOutput: { hookEventName, additionalContext } })}\n`);
function block(why) {
  process.stderr.write(`${why}\n`);
  process.exitCode = 2;
}

function run(input) {
  const root = process.env.CLAUDE_PROJECT_DIR;
  const event = input.hook_event_name;
  if (event === "SessionStart") {
    const text = sessionStart(input, root, HOW_TO_READ);
    if (text) say(event, text);
  } else if (event === "PostToolUse") {
    for (const file of pathsOf(parsePatch(input.tool_input?.command) ?? [])) postToolUse({ ...input, tool_name: "Edit", tool_input: { file_path: file } }, root);
  } else {
    try { leaveTrace(root, input.session_id); } catch {} // without it verify and land refuse, and say why
    const { why, warning } = preToolUse(input, root);
    if (why) block(why);
    else if (warning) say(event, warning, { systemMessage: warning });
  }
}

try {
  run(JSON.parse(readFileSync(0, "utf8")));
} catch (e) {
  block(e instanceof Unjudged ? `pmaster guard blocked: ${e.message}.` : `pmaster guard could not check this call (${e.message}); blocked to be safe.`);
}
