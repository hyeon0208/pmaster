// The trace that pmaster's hooks ran in a Codex session (codex-basic-flow, docs/adr/0067). Codex leaves out hooks that no
// person trusted, without a word; the hooks write this file, and verify and land refuse in a Codex session without it.
// It is in the git folder that all worktrees of a clone share, so the judge's worktree finds it too. It shows a
// mistake, it proves nothing.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

function traceFile(root, session) {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? path.join(r.stdout.trim(), "pmaster", "codex", String(session).replace(/[^\w-]/g, "_")) : null;
}

export function leaveTrace(root, session) {
  const file = session ? traceFile(root, session) : null;
  if (!file || existsSync(file)) return;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${new Date().toISOString()}\n`);
}

// Why nothing may be judged here, or null: outside Codex, and in a session whose hooks ran. A sub-agent has a thread of its
// own in the session.
export function hooksOff(root, env = process.env) {
  const sessions = [env.CODEX_SESSION_ID, env.CODEX_THREAD_ID].filter(Boolean);
  if (!env.CODEX_THREAD_ID || sessions.some((s) => { const f = traceFile(root, s); return f && existsSync(f); })) return null;
  return "pmaster's hooks did not run in this Codex session, so nothing checked what was changed. Change nothing more. Ask the person to open /hooks in Codex, trust the hooks of this project (.codex/hooks.json; again after each change of it) and start a new session. If the project keeps a hooks.json of its own, they add pmaster's hooks to it";
}
