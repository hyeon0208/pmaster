// The record of tasks in progress and their branches (stage-records): <git common dir>/pmaster/active/<id>.json with
// { id, branch, feature, prefix, at }. The common dir is shared by every worktree of a clone and is never committed.
// A sub-project (examples/<name>, its own TASKS.md) keeps its records apart: prefix is its folder in the repository
// ("" at the top) and its files are named <prefix with _ for other characters>__<id>.json.
// stage-line.mjs (every prompt) and stop-hook.mjs (every stop while a task is In Progress, so a task started within one
// turn is recorded too) write it on a task branch; status.mjs reads it to find a task on another branch
// (after a restart on main, say) instead of guessing from branch names.
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isLocal } from "./records.mjs";
import { readTaskLines } from "./task-records.mjs";
import { followRename } from "./tasks-here.mjs";

const ID = /^T-\d+$/;

// The records folder, the project's folder in the repository and the current branch ("HEAD" when detached), in one git
// call, or null.
function where(root) {
  const r = spawnSync("git", ["--no-optional-locks", "rev-parse", "--path-format=absolute", "--git-common-dir", "--show-prefix", "--abbrev-ref", "HEAD"], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) return null;
  const [common, prefix, branch] = r.stdout.replace(/\n$/, "").split("\n");
  return common && branch ? { dir: path.join(common, "pmaster", "active"), prefix: prefix ?? "", branch } : null;
}
const fileName = (prefix, id) => `${prefix ? `${prefix.replace(/\/+$/, "").replace(/[^\w.-]/g, "_")}__` : ""}${id}.json`;

// Records the task on the current branch, unless it is the base, main or dev, a detached HEAD, the autonomous runner's
// auto/ branch, or a session of an autonomous run. Removes the records of the tasks `completed` lists. A record with the
// same id, branch and feature is left as it is (its `at` is when the task was first seen on that branch).
export function recordActive(root, { task = null, completed = [], base = "main", env = process.env } = {}) {
  if (env.PMX_AUTO_RUN) return;
  const at = where(root);
  if (!at) return;
  for (const id of completed) if (id && ID.test(id)) rmSync(path.join(at.dir, fileName(at.prefix, id)), { force: true });
  if (!task?.id || !ID.test(task.id)) return;
  const b = at.branch;
  if (b === "HEAD" || b.startsWith("auto/") || ["main", "dev", base].includes(b)) return;
  const file = path.join(at.dir, fileName(at.prefix, task.id));
  const old = read(file);
  const feature = task.feature ?? null;
  if (old && old.branch === b && old.feature === feature && (old.prefix ?? "") === at.prefix) return;
  mkdirSync(at.dir, { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify({ id: task.id, branch: b, feature, prefix: at.prefix, at: new Date().toISOString() })}\n`);
  renameSync(tmp, file);
}

// recordActive from the project's TASKS.md (the first In Progress line with a task id, the Completed ids) and the base
// of workflow.config.json. Never throws: a hook must not fail because of the record.
export function recordFromTasks(root, env = process.env) {
  try {
    if (isLocal(root, env)) return void followRename(root, env); // the shared list says the branches itself
    const lines = readTaskLines(root);
    let base = "main";
    try { base = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")).git?.mergeInto ?? "main"; } catch {}
    recordActive(root, {
      task: lines.find((t) => t.section === "In Progress" && t.id),
      completed: lines.filter((t) => t.section === "Completed" && t.id).map((t) => t.id),
      base,
      env,
    });
  } catch {}
}

function read(file) {
  try {
    const r = JSON.parse(readFileSync(file, "utf8"));
    return r && typeof r === "object" && ID.test(r.id ?? "") && typeof r.branch === "string" && r.branch && typeof r.at === "string" ? r : null;
  } catch {
    return null;
  }
}

// The readable records of this project (its prefix), the most recently started first, at most `max`. A broken record,
// or one whose file name does not match it, counts as none.
export function activeRecords(root, max = 30) {
  const at = where(root);
  if (!at) return [];
  let names = [];
  try {
    names = readdirSync(at.dir).filter((n) => n.endsWith(".json"));
  } catch {
    return [];
  }
  return names.map((n) => read(path.join(at.dir, n))).filter((r, i) => r && (r.prefix ?? "") === at.prefix && fileName(at.prefix, r.id) === names[i])
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, max);
}
