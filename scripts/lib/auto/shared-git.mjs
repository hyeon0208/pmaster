// The .git that the person's folder and every leader's folder share (T-106): its settings, and the marks that make git show
// a commit other than it is. A leader may not change them (guard); the runner compares them before and after it works. With
// several leaders at work nobody can tell which of them did it, so this also says who was at work since they were last seen
// as they were. What a run left changed keeps it from being resumed (leftChanged), or the change would be the new start.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { sessionEnv } from "./claude.mjs";

const git = (cwd, ...args) => (spawnSync("git", args, { cwd, encoding: "utf8", env: sessionEnv(process.env), maxBuffer: 64 * 1024 * 1024 }).stdout ?? "").trim();
const read = (file) => {
  try {
    return [readFileSync(file, "utf8")];
  } catch (e) {
    return e.code === "ENOENT" ? [] : [e.code];
  }
};

// Left out: which origin branch a branch tracks. A person's `git push -u` or `git branch -d` in another window changes
// it, and the runner never uses it (it names the remote and the ref). Read with -z, one entry at a time, so a
// multi-line value of another setting cannot pass for such a line.
const TRACKING = /^branch\.[^\n]+\.(remote\norigin|merge\nrefs\/heads\/[^\n]+)$/;
// The runner judges in repositories of its own (copy.mjs), but the marks stay in the person's checkout, where the next
// commit could undo files of main unseen. Not --git-path info/grafts: that answers with GIT_GRAFT_FILE.
export const MARK_FILES = ["info/attributes", "info/grafts", "shallow"];
const REPLACE = "git replace";
export const isMark = (name) => name === REPLACE || name.startsWith(".git/");

// Which folder's git hooks count, as entries of the settings that all folders share.
const HOOKS = "core.hooksPath";
const isHooks = (entry) => entry.split("\n")[0] === HOOKS.toLowerCase();
const entries = (cwd, ...from) => git(cwd, "config", ...from, "--list", "-z").split("\0").filter(Boolean);
const hooksOf = (cwd) => entries(cwd, "--local").filter(isHooks);

// name -> its values. A file that is not there has none; one that cannot be read has why. config.worktree: settings that
// count only for this folder (git sparse-checkout keeps some there), which a resume would take over too.
// hooks: take these entries for the shared ones (SharedGit.installing).
export function gitState(cwd, hooks) {
  const state = {};
  const shared = entries(cwd, "--local");
  const own = entries(cwd, "--file", path.join(git(cwd, "rev-parse", "--absolute-git-dir"), "config.worktree"));
  for (const entry of [...(hooks ? [...shared.filter((e) => !isHooks(e)), ...hooks] : shared), ...own]) {
    if (TRACKING.test(entry)) continue;
    const [name, ...value] = entry.split("\n");
    (state[name] ??= []).push(value.length ? value.join("\n") : null);
  }
  state[REPLACE] = git(cwd, "for-each-ref", "--format=%(refname) %(objectname)", "refs/replace").split("\n").filter(Boolean);
  const common = git(cwd, "rev-parse", "--path-format=absolute", "--git-common-dir");
  for (const f of MARK_FILES) state[`.git/${f}`] = read(path.join(common, f));
  return state;
}

// What only a leader's folder has, as a hash: its own settings, and the file that names its .git.
export const ownState = (cwd) => hashOf(JSON.stringify([read(path.join(cwd, ".git")), read(path.join(git(cwd, "rev-parse", "--absolute-git-dir"), "config.worktree"))]));

// One line for each name, which a person can read too.
const written = (state) => Object.keys(state).sort().map((name) => `${JSON.stringify([name, ...state[name]])}\n`).join("");
const hashOf = (text) => createHash("sha256").update(text).digest("hex");
const differ = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((name) => JSON.stringify(a[name]) !== JSON.stringify(b[name])).sort();

// A name for a public text: the middle of a setting's name may be an address with a login.
export const publicName = (name) => (isMark(name) ? name : name.replace(/^([^.]+)\..+\.([^.]+)$/s, "$1.….$2"));

// Where the values are written down that a leader's work began with. Only the person can read it: they may hold a login.
export const beforeFile = (runDir) => path.join(runDir, "git-before.jsonl");

// What is not now as it was when that state (hash) was written down, by name; none when nothing changed.
export function leftChanged(root, runDir, hash) {
  const now = gitState(root);
  if (!hash || hashOf(written(now)) === hash) return [];
  const [text = ""] = read(beforeFile(runDir));
  if (hashOf(text) !== hash) return [".git/config"]; // that file was changed too, so it cannot say what
  return differ(Object.fromEntries(text.split("\n").filter(Boolean).map((l) => JSON.parse(l)).map(([name, ...values]) => [name, values])), now);
}

export class SharedGit {
  #before = null; // the state as the first of the leaders at work found it
  #leaders = new Set(); // the tasks whose leader is at work
  #busy = new Set(); // the tasks whose code may run now: in a leader, an install, the frozen checks or a reviewer
  #since = new Set(); // the tasks that were at work since the state was last seen as it was
  #installs = 0; // how many installs of leaders' folders run now
  #hooks; // the entries for the git hooks as the first of them found them

  constructor(root, runDir) {
    this.root = root;
    this.runDir = runDir;
  }

  // For a resume: the hash of the state that the leaders at work began with; null when nobody is and nothing changed.
  get hash() {
    return this.#before && hashOf(written(this.#before));
  }

  // names: what changed since the first of the leaders at work began. who: the tasks that were at work meanwhile. Nothing is
  // compared while no leader works.
  look() {
    if (!this.#before) return { names: [], who: [] };
    const names = differ(this.#before, this.#now());
    if (!names.length) this.#since = new Set(this.#busy);
    return { names, who: [...this.#since] };
  }

  #now() {
    return gitState(this.root, this.#installs ? this.#hooks : undefined);
  }

  // A leader begins. What changed while no leader was at work is taken as the person's own doing, although an install, a
  // check or a reviewer may have run then (T-093).
  begin(task) {
    if (this.#leaders.size) {
      const found = this.look();
      if (found.names.length) return found;
    } else {
      this.#before = this.#now();
      this.#since = new Set(this.#busy);
      mkdirSync(this.runDir, { recursive: true });
      writeFileSync(beforeFile(this.runDir), written(this.#before), { mode: 0o600 });
    }
    this.#leaders.add(task);
    this.#busy.add(task);
    this.#since.add(task);
    return { names: [], who: [] };
  }

  // It ended.
  end(task) {
    this.#leaders.delete(task);
    this.#busy.delete(task);
    const found = this.look();
    if (!this.#leaders.size && !found.names.length) {
      this.#before = null;
      rmSync(beforeFile(this.runDir), { force: true });
    }
    return found;
  }

  // Another step that runs the code of a task's branch beside the leaders of other tasks: what it returns, and what changed.
  async during(task, step) {
    this.#busy.add(task);
    this.#since.add(task);
    let value;
    try {
      value = await step();
    } finally {
      this.#busy.delete(task);
    }
    return { value, found: this.look() };
  }

  // The install of a leader's folder. A project's install scripts may turn on git hooks of their own (husky), which writes
  // the shared settings and so turns off the hooks of the person's checkout too. That is put back when the install ends (then
  // putBack is called) and is no change until then. Whatever else it changes counts like any other change.
  async installing(step, putBack) {
    if (!this.#installs++) this.#hooks = hooksOf(this.root);
    try {
      return await step();
    } finally {
      if (JSON.stringify(hooksOf(this.root)) !== JSON.stringify(this.#hooks)) {
        git(this.root, "config", "--local", "--unset-all", HOOKS);
        for (const entry of this.#hooks) git(this.root, "config", "--local", "--add", HOOKS, entry.split("\n").slice(1).join("\n"));
        putBack();
      }
      this.#installs--;
    }
  }
}
