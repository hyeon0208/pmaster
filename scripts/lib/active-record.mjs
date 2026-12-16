// The record of tasks in progress and their branches (stage-records): <git common dir>/pmaster/active/<id>.json with
// { id, branch, feature, at }. The common dir is shared by every worktree of a clone and is never committed.
// stage-line.mjs writes it on every prompt on a task branch; status.mjs reads it to find a task on another branch
// (after a restart on main, say) instead of guessing from branch names.
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ID = /^T-\d+$/;

// [common dir, current branch ("HEAD" when detached)] in one git call, or null.
function where(root) {
  const r = spawnSync("git", ["--no-optional-locks", "rev-parse", "--path-format=absolute", "--git-common-dir", "--abbrev-ref", "HEAD"], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) return null;
  const [common, branch] = r.stdout.trim().split("\n");
  return common && branch ? { dir: path.join(common, "pmaster", "active"), branch } : null;
}

// Records the task on the current branch, unless it is the base, main or dev, a detached HEAD, the autonomous runner's
// auto/ branch, or a session of an autonomous run. Removes the records of the tasks `completed` lists. A record with the
// same id, branch and feature is left as it is (its `at` is when the task was first seen on that branch).
export function recordActive(root, { task = null, completed = [], base = "main", env = process.env } = {}) {
  if (env.PMX_AUTO_RUN) return;
  const at = where(root);
  if (!at) return;
  for (const id of completed) if (id && ID.test(id)) rmSync(path.join(at.dir, `${id}.json`), { force: true });
  if (!task?.id || !ID.test(task.id)) return;
  const b = at.branch;
  if (b === "HEAD" || b.startsWith("auto/") || ["main", "dev", base].includes(b)) return;
  const file = path.join(at.dir, `${task.id}.json`);
  const old = read(file);
  const feature = task.feature ?? null;
  if (old && old.branch === b && old.feature === feature) return;
  mkdirSync(at.dir, { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify({ id: task.id, branch: b, feature, at: new Date().toISOString() })}\n`);
  renameSync(tmp, file);
}

function read(file) {
  try {
    const r = JSON.parse(readFileSync(file, "utf8"));
    return r && typeof r === "object" && ID.test(r.id ?? "") && typeof r.branch === "string" && r.branch && typeof r.at === "string" ? r : null;
  } catch {
    return null;
  }
}

// The readable records, the most recently started first, at most `max`. A broken record counts as none.
export function activeRecords(root, max = 30) {
  const at = where(root);
  if (!at) return [];
  let names = [];
  try {
    names = readdirSync(at.dir).filter((n) => n.endsWith(".json") && ID.test(n.slice(0, -5)));
  } catch {
    return [];
  }
  return names.map((n) => read(path.join(at.dir, n))).filter((r, i) => r && `${r.id}.json` === names[i])
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, max);
}
