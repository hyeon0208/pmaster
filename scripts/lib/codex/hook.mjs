#!/usr/bin/env node
// The hook of Codex CLI (.codex/hooks.json, codex-basic-flow). Codex runs the call when a hook takes longer than its
// timeout, so the checks (events.mjs) run in a process of their own, which is ended before that time: a check that did not
// finish blocks. This file loads nothing else, so nothing here can hang.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const events = path.join(import.meta.dirname, "events.mjs");

// Three quarters of the time Codex gives the hook before a call.
function limitMs() {
  let seconds;
  try {
    const { hooks } = JSON.parse(readFileSync(path.join(process.env.CLAUDE_PROJECT_DIR, ".codex", "hooks.json"), "utf8"));
    seconds = hooks.PreToolUse.flatMap((group) => group.hooks).find((h) => h.command.includes("codex/hook.mjs"))?.timeout;
  } catch {} // a hooks.json that cannot be read: the time pmaster's own gives
  return (seconds > 0 ? seconds : 60) * 750;
}

const limit = limitMs();
const r = spawnSync(process.execPath, [events], { stdio: ["inherit", "pipe", "pipe"], encoding: "utf8", timeout: limit, killSignal: "SIGKILL", maxBuffer: 64 * 1024 * 1024 });
if (r.status === 0) process.stdout.write(r.stdout);
else {
  const late = r.error?.code === "ETIMEDOUT" ? `pmaster's checks did not finish in ${limit / 1000} seconds; blocked to be safe. Try once more; when it happens again, tell the person.` : "pmaster's checks failed; blocked to be safe.";
  process.stderr.write(r.stderr?.trim() && !r.error ? r.stderr : `${late}\n`);
  process.exitCode = 2;
}
