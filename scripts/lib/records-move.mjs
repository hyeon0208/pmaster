// scripts/pmx-task move (local-tasks): takes the task list and the progress records out of the repository into the records
// folder. A preview unless a person says --yes. The copies are compared before a file of the repository goes.
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { paths, readJson, stateDir } from "./auto/state.mjs";
import { gitConfig } from "./git-config.mjs";
import { makeRecords, placeOf, tildePath } from "./records.mjs";
import { configOf } from "./task-flow.mjs";
import { parseTaskLines } from "./task-records.mjs";

const git = (root, ...args) => {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout.trim() : null;
};
const lines = (s) => (s ?? "").split("\n").filter(Boolean);
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};

function whatStops(root, files, env) {
  const why = [];
  const run = readJson(paths(stateDir(root, env)).run);
  if (run?.pid && !run.endedAt && alive(run.pid)) why.push("autonomous work is running (" + run.id + ")");
  const loose = lines(git(root, "status", "--porcelain", "--untracked-files=all"));
  if (loose.length) why.push("uncommitted changes: " + loose.slice(0, 10).map((l) => l.slice(3)).join(", "));
  const { mergeInto } = gitConfig(configOf(root));
  const names = ["TASKS.md", ":(glob)product/features/*/progress.md"];
  const base = [mergeInto, "origin/" + mergeInto].filter((b) => git(root, "rev-parse", "--verify", "--quiet", b) !== null);
  const refs = lines(git(root, "for-each-ref", "--format=%(refname:short)", "refs/heads", "refs/remotes/origin")).filter((r) => !base.includes(r) && !/^origin(\/HEAD)?$/.test(r));
  // Paths from here (--relative): in a sub-project git names them from the top.
  const differs = (from, ref) => lines(git(root, "diff", "--name-only", "--relative", from + "..." + ref, "--", ...names)).filter((f) => git(root, "show", ref + ":./" + f) !== git(root, "show", "HEAD:./" + f));
  for (const b of base) {
    const newer = differs("HEAD", b);
    if (newer.length) why.push(b + " has changes of the list that are not here yet: " + newer.slice(0, 5).join(", "));
  }
  for (const ref of base.length ? refs : []) {
    if (base.some((b) => git(root, "merge-base", "--is-ancestor", ref, b) !== null)) continue;
    // A file that is the same in the list that moves (the branch was squashed) would lose nothing.
    const changed = differs(base[0], ref);
    if (changed.length) why.push("branch " + ref + " has changes of the list that are not merged: " + changed.slice(0, 5).join(", "));
  }
  return why;
}

export function moveRecords(root, yes, say, env = process.env) {
  const at = placeOf(root, env);
  if (at.kind !== "repo") throw new Error(at.kind === "local" ? "this project already has its records in " + tildePath(at.dir) : at.why);
  const files = lines(git(root, "ls-files", "--", "TASKS.md", ":(glob)product/features/*/progress.md"));
  if (!files.includes("TASKS.md")) throw new Error("TASKS.md is not tracked by git here");
  const to = (f) => (f === "TASKS.md" ? f : f.replace(/^product\//, ""));
  const read = (f) => readFileSync(path.join(root, f));
  const tasks = (text) => parseTaskLines(text).length;
  const count = tasks(read("TASKS.md").toString("utf8"));
  say("To move: TASKS.md with " + count + " tasks, and " + (files.length - 1) + " progress records.");
  const stops = whatStops(root, files, env);
  if (!yes) {
    for (const w of stops) say("  stops it now: " + w);
    say("Nothing was changed. A person moves them in a terminal outside Claude Code: scripts/pmx-task move --yes");
    return;
  }
  if (stops.length) throw new Error("not moved: " + stops.join("; "));
  const { dir, warning } = makeRecords(root, Object.fromEntries(files.map((f) => [to(f), read(f)])), env);
  for (const f of files) rmSync(path.join(root, f));
  say("Moved to " + tildePath(dir) + " and compared: " + count + " tasks before, " + tasks(readFileSync(path.join(dir, "TASKS.md"), "utf8")) + " after; " + files.length + " files are the same byte for byte.");
  say("They are gone from the working tree, not committed. The old ones stay in git history.");
  if (warning) say(warning);
}
