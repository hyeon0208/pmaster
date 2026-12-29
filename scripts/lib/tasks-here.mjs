// Which open tasks are this branch's (local-tasks): the list is shared by all worktrees, so each task line says its branch
// and folder. The hooks, verify, status and land ask here; a list still in the repository is all this checkout's.
import { spawnSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import os from "node:os";
import { branchTip } from "./merged.mjs";
import { changeRecords, isLocal, listText, placeOf, progressText, recordOf, tildePath } from "./records.mjs";
import { editLine, withField } from "./task-lines.mjs";
import { field, ownRecords, parseTaskLines, region } from "./task-records.mjs";

const git = (root, ...args) => {
  const r = spawnSync("git", ["--no-optional-locks", ...args], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
};
export const hereOf = (root) => ({ branch: git(root, "branch", "--show-current") || null, folder: tildePath(realpathSync(git(root, "rev-parse", "--show-toplevel") ?? root)), head: git(root, "rev-parse", "HEAD") });
const folderPath = (f) => f.replace(/^~(?=\/|$)/, os.homedir());

// Whether nobody can be at work on it: its branch is deleted, and its folder is too or is on another branch now.
export function gone(root, line) {
  const [branch, folder] = [field(line, "branch"), folderPath(field(line, "folder"))];
  if (branchTip(root, branch) !== null) return false;
  const now = existsSync(folder) && git(folder, "branch", "--show-current");
  return !now ? now !== "" : now !== branch && !renamed(root, branch, now);
}
// This branch's, or this folder's while no branch is checked out (a rebase) or after its branch got another name.
export function isHere(root, line, here) {
  const branch = field(line, "branch");
  if (here.branch && branch === here.branch) return true;
  return field(line, "folder") === here.folder && (!here.branch || (branchTip(root, branch) === null && renamed(root, branch, here.branch)));
}
// Only git's own word counts: a deleted branch is not a renamed one.
const renamed = (root, from, to) => (git(root, "log", "-g", "--format=%gs", "refs/heads/" + to, "--") ?? "").split("\n").some((m) => m.startsWith("Branch: renamed refs/heads/" + from + " to "));
// The open tasks of this branch: { tasks, others } (others: in progress on another branch). In a repository list every
// task in progress is this checkout's. section: "In Progress" or "Waiting for Merge".
export function tasksHere(root, section = "In Progress", env = process.env) {
  const text = listText(root, env);
  const all = text === null ? [] : parseTaskLines(text).filter((t) => t.section === section);
  if (placeOf(root, env).kind !== "local") return { tasks: all, others: [] };
  const here = hereOf(root);
  const mine = (t) => isHere(root, t.line, here);
  return { tasks: all.filter(mine), others: all.filter((t) => !mine(t)) };
}
// A branch that got another name keeps its task: writes the new name. Returns the ids it wrote.
export function followRename(root, env = process.env) {
  const here = hereOf(root);
  if (placeOf(root, env).kind !== "local" || !here.branch) return [];
  const moved = ["In Progress", "Waiting for Merge"].flatMap((s) => tasksHere(root, s, env).tasks).filter((t) => t.id && field(t.line, "branch") !== here.branch);
  if (moved.length) changeRecords(root, ({ list }) => ({ list: moved.reduce((l, t) => editLine(l, t.id, (x) => withField(x, "branch", here.branch)), list), message: "follow the renamed branch " + here.branch }), env);
  return moved.map((t) => t.id);
}
// What the progress records in the records folder say of a task: its own part. "" for a list in the repository.
export function saidOf(root, id, env = process.env) {
  const t = isLocal(root, env) && parseTaskLines(listText(root, env)).find((x) => x.id === id);
  const said = t && (progressText(root, recordOf(t), env) ?? "");
  return t ? ownRecords(said, t.id) || region(said, t.id).text : "";
}
// The same for the open tasks of this branch, or undefined when the records are in the repository.
export const saidHere = (root) => (isLocal(root) ? ["In Progress", "Waiting for Merge"].flatMap((s) => tasksHere(root, s).tasks).map((t) => saidOf(root, t.id)).join("\n") : undefined);
