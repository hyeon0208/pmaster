// Where the task list (TASKS.md) and the progress records (progress.md) of a project are, and how they are written
// (local-tasks, T-235). They live on this computer, outside the repository, one folder for all worktrees of a clone:
//   ~/.pmaster/projects/<repoKey>/  project.json, TASKS.md, features/<slug>/progress.md, sub/<folder>/... (sub-projects)
//   and a git of its own that keeps every write, so a mistake can be undone. It has no remote.
// A project whose list is still in the repository is read and written there, until T-236 takes that way out.
// Everything that needs one of the two files asks here; nothing else builds their paths.
import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { repoKey } from "./auto/state.mjs";
import { withLock, writeAtomic } from "./state-file.mjs";

export const VERSION = 1;
const COMMIT_MS = 5_000; // shorter than the 10 s after which withLock takes a lock for one left by a crash
const LOCK_TRIES = 6_000; // about a minute: many writers may wait for their turn

// PMX_RECORDS_HOME: for tests only. The guard refuses it to the agent.
export const recordsHome = (env = process.env) => env.PMX_RECORDS_HOME || path.join(os.homedir(), ".pmaster", "projects");
export const tildePath = (p) => (p === os.homedir() || p.startsWith(os.homedir() + path.sep) ? "~" + p.slice(os.homedir().length) : p);

const git = (cwd, ...args) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  return r.status === 0 ? r.stdout.replace(/\n$/, "") : null;
};
const readText = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
};
const readProject = (dir) => {
  try {
    return JSON.parse(readFileSync(path.join(dir, "project.json"), "utf8"));
  } catch {
    return null;
  }
};

// The folder of the clone that the records belong to, and the project's folder in it ("" at the top). A judging folder of
// autonomous work has a .git of its own, so there the runner names the person's folder.
function cloneOf(root, env) {
  const prefix = (git(root, "rev-parse", "--show-prefix") ?? "").replace(/\/+$/, "");
  // Only in a folder of the run: a test repository that a check makes there is not the person's.
  const main = env.PMX_AUTO_RUN && env.PMX_AUTO_MAIN && realpathSync(root).split(path.sep).includes(env.PMX_AUTO_RUN) && env.PMX_AUTO_MAIN;
  return { clone: main || root, prefix };
}

// { kind, dir, list, why?, ... }
//   local    the records folder has the list            repo     the list is TASKS.md of the repository
//   none     there is no records folder on this computer moved    the project's folder was moved or renamed (from: its records)
//   broken   the records folder is there, the list is not newer   the records have a format this pmaster does not know
export function placeOf(root, env = process.env) {
  const inRepo = { kind: "repo", dir: root, list: path.join(root, "TASKS.md") };
  let key;
  const { clone, prefix } = cloneOf(root, env);
  try {
    key = repoKey(clone);
  } catch {
    return existsSync(inRepo.list) ? inRepo : { ...inRepo, kind: "none", why: root + " is not a git repository, so it has no task list" };
  }
  const base = path.join(recordsHome(env), key);
  const dir = prefix ? path.join(base, "sub", prefix) : base;
  const at = { base, dir, prefix, clone, list: path.join(dir, "TASKS.md") };
  if (existsSync(base)) {
    const { version } = readProject(base) ?? {};
    if (version !== undefined && version !== VERSION) return { ...at, kind: "newer", why: "the records in " + tildePath(base) + " have format " + version + ", which this pmaster does not know. Update pmaster (/pmx-update); nothing was changed" };
    if (statSync(at.list, { throwIfNoEntry: false })?.isFile() && readText(at.list) !== null) return { ...at, kind: "local" };
    // Only a sub-project was moved yet: the list at the top is still in the repository.
    if (!prefix && existsSync(path.join(base, "sub")) && !existsSync(path.join(base, "features")) && existsSync(inRepo.list)) return inRepo;
    if (!prefix || existsSync(dir)) return { ...at, kind: "broken", why: "the task list " + tildePath(at.list) + " is missing or cannot be read. Its earlier states are in the git of that folder (git -C " + tildePath(base) + " log)" };
  }
  if (existsSync(inRepo.list)) return inRepo;
  const from = existsSync(base) ? null : leftBehind(clone, env);
  if (from) return { ...at, kind: "moved", from, why: "this project's folder was moved or renamed, so its task list is not found. A person connects it in a terminal outside Claude Code: scripts/pmx-task connect " + tildePath(from) };
  return { ...at, kind: "none", why: "there is no task list for this project on this computer. A person makes an empty one in a terminal outside Claude Code: scripts/pmx-task connect --new" };
}

// The records of the same origin whose own project folder is gone.
function leftBehind(clone, env) {
  const origin = git(clone, "remote", "get-url", "origin");
  if (!origin) return null;
  let names = [];
  try {
    names = readdirSync(recordsHome(env));
  } catch {
    return null;
  }
  return names.map((n) => path.join(recordsHome(env), n)).find((dir) => {
    const p = readProject(dir);
    return p?.origin === origin && !existsSync(p.common);
  }) ?? null;
}

export const isLocal = (root, env) => placeOf(root, env).kind === "local";
// The text of the list, or null when there is none (placeOf says why).
export function listText(root, env = process.env) {
  const at = placeOf(root, env);
  return ["local", "repo"].includes(at.kind) ? readText(at.list) : null;
}
// Why a command cannot go on without the list, or null. A project that never had one in the repository is "none" too.
export const listProblem = (root, env) => placeOf(root, env).why ?? null;

// Why the list that has to be here cannot be read, or null. No records folder at all (a fresh computer, CI) is not that.
export function brokenList(root, env) {
  const at = placeOf(root, env);
  return at.kind === "none" ? null : at.why ?? null;
}
// The folders of the sub-projects that have a list, relative to root.
export function subProjects(root, env = process.env) {
  const at = placeOf(root, env);
  const found = at.kind === "local" ? readdirSync(at.dir, { recursive: true }).filter((f) => /^sub[\\/].*[\\/]TASKS\.md$/.test(f)).map((f) => path.dirname(f).slice(4)) : [];
  const tracked = (git(root, "ls-files", "--", "*/TASKS.md") ?? "").split("\n").filter(Boolean).map((f) => path.dirname(f));
  return [...new Set([...found, ...tracked])].sort();
}

// Whose progress record a task writes in: its feature's, or one of its own.
export const recordOf = (task) => task.feature || task.id.toLowerCase();
export const progressPath = (at, slug) => (at.kind === "repo" ? path.join(at.dir, "product", "features", slug, "progress.md") : path.join(at.dir, "features", slug, "progress.md"));
// Without any task list (a fresh clone, CI) the record that the repository still has is read, never made.
export const progressFile = (root, slug, env = process.env) => {
  const at = placeOf(root, env);
  return progressPath(at.kind === "none" ? { kind: "repo", dir: root } : at, slug);
};
export const progressText = (root, slug, env) => readText(progressFile(root, slug, env));

// ---------- writing ----------

const own = (dir, file, text) => {
  writeAtomic(file, text);
  chmodSync(file, 0o600);
};
const GIT = ["-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false", "-c", "user.name=pmaster", "-c", "user.email=pmaster@localhost", "-c", "commit.gpgsign=false", "-c", "gc.auto=0", "-c", "maintenance.auto=false"];
function recordsGit(base, args) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
  return spawnSync("git", [...GIT, ...args], { cwd: base, encoding: "utf8", timeout: COMMIT_MS / 2, killSignal: "SIGKILL", env: { ...env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" } });
}
// Keeps the state in the folder's own git. The text when it did not work: what was written stays, the next write keeps it.
function keep(base, message) {
  rmSync(path.join(base, ".git", "index.lock"), { force: true }); // of a git that was cut: only the holder of our lock is here
  for (const args of [["add", "-A"], ["commit", "-q", "--allow-empty", "-m", message]]) {
    const r = recordsGit(base, args);
    if (r.status !== 0) return "written, but not committed to the undo history of " + tildePath(base) + " (git " + args[0] + (r.error ? ": " + r.error.code : " failed") + "); the next write keeps it";
  }
  return null;
}

// change({ list, note }) under the lock of the records: list is the text of the task list now. It returns
// { list?, notes?: [{ slug, line }], message, ...}; what else it returns is passed on. A throw changes nothing.
export function changeRecords(root, change, env = process.env) {
  const at = placeOf(root, env);
  if (at.why) throw new Error(at.why);
  if (env.PMX_AUTO_RUN && env.PMX_AUTO_ROLE === "reviewer") throw new Error("a reviewer only reads the records");
  const lock = at.kind === "local" ? path.join(at.base, "TASKS.md") : path.join(git(root, "rev-parse", "--path-format=absolute", "--git-common-dir"), "pmaster", "tasks");
  return withLock(lock, () => {
    const list = readFileSync(at.list, "utf8");
    const done = change({ list, at });
    if (done.list !== undefined && done.list !== list) at.kind === "local" ? own(at.dir, at.list, done.list) : writeAtomic(at.list, done.list);
    for (const { slug, line } of done.notes ?? []) addLine(at, progressPath(at, slug), slug, line);
    if (at.kind === "local") followOrigin(at);
    const warning = at.kind === "local" ? keep(at.base, done.message) : null;
    return { ...done, warning };
  }, { tries: LOCK_TRIES });
}
// The origin finds the records again after the project's folder was moved, so it is kept up to date.
function followOrigin(at) {
  const p = readProject(at.base), origin = git(at.clone, "remote", "get-url", "origin");
  if (p && origin && p.origin !== origin) own(at.base, path.join(at.base, "project.json"), JSON.stringify({ ...p, origin }, null, 2) + "\n");
}
function addLine(at, file, slug, line) {
  const before = readText(file) ?? "# " + slug + "\n\n";
  mkdirSync(path.dirname(file), { recursive: true, ...(at.kind === "local" && { mode: 0o700 }) });
  const text = before + (before && !before.endsWith("\n") ? "\n" : "") + line + "\n";
  at.kind === "local" ? own(at.dir, file, text) : writeAtomic(file, text);
}

// Lines a hook or verify leaves in a feature's progress record. false when they could not be written there.
export function appendProgress(root, slug, text, env = process.env) {
  try {
    const at = placeOf(root, env);
    if (at.kind === "local") changeRecords(root, () => ({ notes: [{ slug, line: text.trimEnd() }], message: "note on " + slug }), env);
    else if (at.kind === "repo" && existsSync(path.dirname(progressPath(at, slug)))) appendFileSync(progressPath(at, slug), text);
    else if (at.kind === "none" && existsSync(progressFile(root, slug, env))) appendFileSync(progressFile(root, slug, env), text);
    else return false;
    return true;
  } catch {
    return false;
  }
}

// ---------- making, connecting ----------

export const EMPTY = "# Tasks\n\n## Planned\n\n## In Progress\n\n## Waiting for Merge\n\n## Completed\n";
const projectOf = (clone) => ({ version: VERSION, folder: realpathSync(git(clone, "rev-parse", "--show-toplevel")), common: realpathSync(git(clone, "rev-parse", "--path-format=absolute", "--git-common-dir")), origin: git(clone, "remote", "get-url", "origin") });

// Makes the records of this project with these files ({ "TASKS.md": text, ... }). The folder appears whole or not at all.
export function makeRecords(root, files = { "TASKS.md": EMPTY }, env = process.env) {
  const { clone, prefix } = cloneOf(root, env);
  const base = path.join(recordsHome(env), repoKey(clone));
  const dir = prefix ? path.join(base, "sub", prefix) : base;
  mkdirSync(recordsHome(env), { recursive: true, mode: 0o700 });
  return withLock(path.join(recordsHome(env), path.basename(base) + ".make"), () => {
    if (existsSync(path.join(dir, "TASKS.md"))) throw new Error("this project already has records in " + tildePath(dir));
    const fresh = !existsSync(base);
    try {
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      if (fresh) {
        if (recordsGit(base, ["init", "-q", "-b", "main"]).status !== 0) throw new Error("git init failed in " + tildePath(base));
        appendFileSync(path.join(base, ".git", "info", "exclude"), "*.lock\n*.tmp\n");
        own(base, path.join(base, "project.json"), JSON.stringify(projectOf(clone), null, 2) + "\n");
      }
      for (const [f, text] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(dir, f)), { recursive: true, mode: 0o700 });
        own(dir, path.join(dir, f), text);
        if (!readFileSync(path.join(dir, f)).equals(Buffer.from(text))) throw new Error("the copy of " + f + " differs");
      }
    } catch (e) {
      // At the top, dir also holds the records of the sub-projects: only what was made here goes.
      if (fresh) rmSync(base, { recursive: true, force: true });
      else for (const f of Object.keys(files)) rmSync(path.join(dir, f), { force: true });
      throw e;
    }
    return { dir, warning: keep(base, "make the records") };
  });
}

// Takes the records of a project folder that was moved or renamed over to where it is now.
export function connectRecords(root, from, env = process.env, rename) {
  const p = readProject(from);
  if (!p) throw new Error(tildePath(from) + " has no project.json, so it is not a records folder");
  if (p.version !== VERSION) throw new Error("its format is " + p.version + "; update pmaster first");
  if (existsSync(p.common)) throw new Error("the project these records belong to is still there: " + tildePath(p.folder));
  const base = path.join(recordsHome(env), repoKey(root));
  if (existsSync(base)) throw new Error("this project already has records in " + tildePath(base));
  rename(from, base);
  own(base, path.join(base, "project.json"), JSON.stringify(projectOf(root), null, 2) + "\n");
  return { dir: base, warning: keep(base, "connect the moved project") };
}
