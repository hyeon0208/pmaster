// The trace that pmaster's check before each call ran in a Codex session (codex-basic-flow, docs/adr/0067). Codex leaves
// out hooks that no person trusted, without a word, each hook by itself. So only the check before a call (PreToolUse) writes
// this file, anew at every call: scripts/verify is a call too, and has a fresh trace whenever the check is on. verify and
// land refuse in a Codex session without one.
// It is in the git folder that all worktrees of a clone share, so the judge's worktree finds it too. It shows a
// mistake, it proves nothing.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isCodexSession } from "../git-config.mjs";

const FRESH_MS = 60 * 60 * 1000; // a person may take a while to allow a command, and land runs verify at its end

function traceFile(root, session) {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? path.join(r.stdout.trim(), "pmaster", "codex", String(session).replace(/[^\w-]/g, "_")) : null;
}
const hashOf = (file) => { try { return createHash("sha256").update(readFileSync(file)).digest("hex"); } catch { return null; } };

export function leaveTrace(root, session) {
  const file = session ? traceFile(root, session) : null;
  if (!file) return;
  const hooks = path.join(root, ".codex", "hooks.json");
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ at: Date.now(), hooks, hash: hashOf(hooks) }));
}

// Whether the trace is fresh and the hooks it was left by are still as they were.
function isOn(file) {
  try {
    const { at, hooks, hash } = JSON.parse(readFileSync(file, "utf8"));
    return Date.now() - at < FRESH_MS && hashOf(hooks) === hash;
  } catch {
    return false;
  }
}

// Why nothing may be judged here, or null: outside Codex, and in a session whose check before each call runs. A sub-agent
// has a thread of its own in the session. Where both apps left their mark it counts as Claude Code (isCodexSession), whose
// own hooks run there.
export function hooksOff(root, env = process.env) {
  if (!isCodexSession(env)) return null;
  if ([env.CODEX_SESSION_ID, env.CODEX_THREAD_ID].some((s) => s && isOn(traceFile(root, s)))) return null;
  return "pmaster's check before each call (PreToolUse) did not run in this Codex session, so nothing checked what was changed. Change nothing more. Ask the person to open /hooks in Codex, trust every hook of this project (.codex/hooks.json; again after each change of it) and start a new session. If the project keeps a hooks.json of its own, they add pmaster's hooks to it. If the person took more than an hour to allow this command, only run it again";
}
