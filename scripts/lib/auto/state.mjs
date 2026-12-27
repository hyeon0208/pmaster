// autonomous-work state, outside the project so it never lands in a pull request (a review record in the PR would
// change the commit and void the review). One folder per repository, shared by its worktrees:
//   ~/.pmaster/auto/<repo>/  pending.json (a person typed /pmx-auto), approval.json ([시작] picked, or a person's words), stop (flag),
//   handover/<list>.json (the hook found the words that hand work over; one per task list file, so two windows never mix), last-stop.json, used-words.json (when the words were said),
//   start.json (the runner the hook started last), queue/ and not-started.json (work that waits behind a run: queue.mjs), run.json (the run; a finished one also in runs/<id>/run.json, since the next takes its place), runs/<id>/frozen (judging tools copied at start), runs/<id>/reviews/<sha>/<reviewer>.json,
//   runs/<id>/sealed/<hash>.json (what a resume goes on from: record.mjs),
//   runs/<id>/decisions.jsonl, runs/<id>/log.jsonl
// The guard blocks the agent from writing here (PMX_AUTO_HOME overrides the location for tests).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export const autoHome = (env = process.env) => env.PMX_AUTO_HOME || path.join(os.homedir(), ".pmaster", "auto");

// The git common dir is the same for every worktree of a repository.
export function repoKey(root) {
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${root} is not a git repository`);
  const common = realpathSync(r.stdout.trim());
  const name = path.basename(path.dirname(common)).replace(/[^\w.-]/g, "_");
  return `${name}-${createHash("sha256").update(common).digest("hex").slice(0, 10)}`;
}

export function stateDir(root, env = process.env) {
  return path.join(autoHome(env), repoKey(root));
}

export function readJson(file, fallback = null) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

// Write to a temp file and rename, so a crash never leaves half a record.
export function writeJson(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(tmp, file);
}

export function appendLine(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(value)}\n`);
}

export function readLines(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return [];
    }
  });
}

export const paths = (dir) => ({
  pending: path.join(dir, "pending.json"),
  approval: path.join(dir, "approval.json"),
  stop: path.join(dir, "stop"),
  lastStop: path.join(dir, "last-stop.json"),
  handover: (file) => path.join(dir, "handover", `${createHash("sha256").update(file).digest("hex").slice(0, 16)}.json`),
  usedWords: path.join(dir, "used-words.json"),
  start: path.join(dir, "start.json"),
  queue: path.join(dir, "queue"),
  notStarted: path.join(dir, "not-started.json"),
  run: path.join(dir, "run.json"),
  runDir: (id) => path.join(dir, "runs", id),
});

export const isStopped = (dir) => existsSync(paths(dir).stop);
export function setStop(dir, reason) {
  mkdirSync(dir, { recursive: true });
  const at = new Date().toISOString();
  // Stays when a start clears the flag: words from before /pmx-auto stop start nothing (words.mjs). Not when the runner stops itself.
  // Written before the flag, so whoever clears the flag can still see it.
  if (/pmx-auto stop$/.test(reason)) writeJson(paths(dir).lastStop, at);
  writeFileSync(paths(dir).stop, `${at} ${reason}\n`);
}
export const clearStop = (dir) => rmSync(paths(dir).stop, { force: true });

export function pidAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
}

// After a reboot a recorded pid may belong to another program: nothing recorded before the computer started still runs
// (10 s for clock steps).
const bootedAt = () => Date.now() - (os.uptime() + 10) * 1000;

export function runAlive(dir, run) {
  if (!pidAlive(run?.pid)) return false;
  try {
    return statSync(paths(dir).run).mtimeMs > bootedAt();
  } catch {
    return false;
  }
}

// The runner the hook started last, while it has not taken over run.json (it asks GitHub first): { failed, error }, or
// null when it did, or when another runner has the run.
export function pendingStart(dir, run) {
  const s = readJson(paths(dir).start);
  if (!s || run?.pid === s.pid || Date.parse(run?.endedAt) >= Date.parse(s.at) || (run?.status === "running" && runAlive(dir, run))) return null;
  return { failed: Boolean(s.error) || !pidAlive(s.pid) || Date.parse(s.at) < bootedAt(), error: s.error };
}
