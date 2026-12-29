// The .git that the person's folder and every leader's folder share (T-106): its settings, its git hooks, and the marks that
// make git show a commit other than it is. A leader may not change them (guard); the runner compares them before and after
// every step that runs the code of a task: a leader, an install, the frozen checks, the reviewers (T-164). With several
// steps at once nobody can tell which of them did it, so this also says who was at work since they were last seen as they
// were. Changed settings and hooks are put back and the run goes on (T-129); a changed mark, or what cannot be put back,
// stops it. What a run left changed keeps it from being resumed (leftChanged), or the change would be the new start.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, chmodSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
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
const HOOK_FILES = ".git/hooks";
export const isHookFile = (name) => name === HOOK_FILES || name.startsWith(`${HOOK_FILES}/`);
export const isMark = (name) => name === REPLACE || (name.startsWith(".git/") && !isHookFile(name));

// Which folder's git hooks count, as entries of the settings that all folders share.
const HOOKS = "core.hookspath"; // as git lists it
const isHooks = (entry) => entry.split("\n")[0] === HOOKS;
const entries = (cwd, ...from) => git(cwd, "config", ...from, "--list", "-z").split("\0").filter(Boolean);
const hooksOf = (cwd) => entries(cwd, "--local").filter(isHooks);
const named = (list, name) => list.filter((entry) => entry.split("\n")[0] === name);
// Gives a setting these entries in the file that `where` names for git config, which runs no git hook.
function setEntries(cwd, where, name, list) {
  git(cwd, "config", ...where, "--unset-all", name);
  for (const entry of list) git(cwd, "config", ...where, "--add", name, entry.split("\n").slice(1).join("\n"));
}
// The .git that all folders share; empty when git cannot read it.
const commonDir = (cwd) => git(cwd, "rev-parse", "--path-format=absolute", "--git-common-dir");
// The file of the shared settings as it is.
function configOf(cwd) {
  const common = commonDir(cwd);
  const file = realpathSync(path.join(common, "config"));
  return { common, file, mode: statSync(file).mode & 0o777, config: readFileSync(file) };
}

// The folder .git/hooks: name -> what is there. Links are not followed, and only a plain file is opened (a pipe would hold
// the runner), up to a size that no hook has.
const HOOK_BYTES = 10 * 1024 * 1024;
const placeOf = (common, name) => path.join(common, name.slice(".git/".length));
function hookOf(file, stat) {
  const mode = stat.mode & 0o7777;
  if (stat.isSymbolicLink()) return ["link", readlinkSync(file)];
  if (stat.isDirectory()) return ["folder", mode];
  if (!stat.isFile()) return ["other", stat.mode];
  if (stat.size > HOOK_BYTES) return ["large", mode, stat.size, stat.mtimeMs];
  const content = readFileSync(file);
  const text = content.toString();
  return Buffer.from(text).equals(content) ? [mode, text] : [mode, content.toString("base64"), "base64"];
}
function hookFiles(common) {
  const state = {};
  const visit = (name) => {
    const file = placeOf(common, name);
    try {
      state[name] = hookOf(file, lstatSync(file));
      if (state[name][0] === "folder") for (const f of readdirSync(file)) visit(`${name}/${f}`);
    } catch (e) {
      if (e.code !== "ENOENT") state[name] = [e.code];
    }
  };
  visit(HOOK_FILES);
  return state;
}
// Takes away a file, a link itself (never what it leads to) or a folder, also one that nobody may write in.
function takeAway(file) {
  if (lstatSync(file, { throwIfNoEntry: false })?.isDirectory()) {
    chmodSync(file, 0o700);
    for (const f of readdirSync(file)) takeAway(path.join(file, f));
  }
  rmSync(file, { recursive: true, force: true });
}
export const hooksIn = (cwd) => hookFiles(commonDir(cwd));
const foldersOf = (was) => Object.keys(was).filter((name) => was[name][0] === "folder").sort(); // a folder comes before what is in it
const isFolder = (file) => lstatSync(file, { throwIfNoEntry: false })?.isDirectory() === true;
// Whether all that leads to it is a folder now. Through a link it would be a file somewhere else.
const isInside = (common, name) => {
  const folder = path.posix.dirname(name);
  return name === HOOK_FILES || (isInside(common, folder) && isFolder(placeOf(common, folder)));
};
// Opens the folders that have another mode than at the start, so that what is in them is seen. Returns their names.
function openFolders(common, was) {
  return foldersOf(was).filter((name) => {
    const file = placeOf(common, name);
    if (!isInside(common, name) || !isFolder(file)) return false;
    const mode = lstatSync(file).mode & 0o7777;
    if (mode === was[name][1]) return false;
    chmodSync(file, mode | 0o700);
    return true;
  });
}
// Makes these names of the folder as they were. Throws, before anything is changed, when one was not kept.
function putHookFiles(common, was, names) {
  const lost = names.find((name) => was[name] && typeof was[name][0] !== "number" && !["folder", "link"].includes(was[name][0]));
  if (lost) throw new Error(`${publicName(lost)} was not kept: no plain file, over 10 MB or not readable`);
  const folders = foldersOf(was);
  // What is in something that was no folder goes with it. Taken away by its own name, after a link is there again, it would
  // be the file of that name where the link leads.
  const own = names.filter((name) => name === HOOK_FILES || was[path.posix.dirname(name)]?.[0] === "folder").sort();
  // What was not there goes first: on a disk that takes two cases for one name it may be the same file as one that was.
  // The names may be older than what is there (#now while an install runs): what a link leads to now stays, and the link
  // itself goes below.
  for (const name of own.filter((n) => !was[n] && isInside(common, n))) {
    if (name !== HOOK_FILES) chmodSync(path.dirname(placeOf(common, name)), 0o700);
    takeAway(placeOf(common, name));
  }
  for (const name of [...new Set([...folders, ...own.filter((n) => was[n])])].sort()) {
    const file = placeOf(common, name);
    const [kind, value, form] = was[name];
    const kept = kind === "folder" && isFolder(file);
    if (!kept) takeAway(file);
    if (kind === "folder") {
      if (!kept) mkdirSync(file);
      chmodSync(file, value | 0o700); // open until everything in it is back
    }
    if (kind === "link") symlinkSync(value, file);
    if (typeof kind === "number") {
      writeFileSync(file, Buffer.from(value, form), { flag: "wx", mode: 0o600 });
      chmodSync(file, kind);
    }
  }
  for (const name of folders.reverse()) chmodSync(placeOf(common, name), was[name][1]);
}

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
  const common = commonDir(cwd);
  for (const f of MARK_FILES) state[`.git/${f}`] = read(path.join(common, f));
  return state;
}

// What only a leader's folder has, as a hash: its own settings, and the file that names its .git.
export const ownState = (cwd) => hashOf(JSON.stringify([read(path.join(cwd, ".git")), read(path.join(git(cwd, "rev-parse", "--absolute-git-dir"), "config.worktree"))]));

// One line for each name, which a person can read too.
const written = (state) => Object.keys(state).sort().map((name) => `${JSON.stringify([name, ...state[name]])}\n`).join("");
const writtenPart = (state, part) => written(Object.fromEntries(Object.entries(state).filter(([name]) => part(name))));
const notHookFile = (name) => !isHookFile(name);
export const hashOf = (text) => createHash("sha256").update(text).digest("hex");
export const differ = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((name) => JSON.stringify(a[name]) !== JSON.stringify(b[name])).sort();

// A name for a public text: the middle of a setting's name may be an address with a login, and a file that is no hook of
// git (git help hooks) has a name that the branch's code chose.
const GIT_HOOKS = new Set(`applypatch-msg pre-applypatch post-applypatch pre-commit pre-merge-commit prepare-commit-msg commit-msg
  post-commit pre-rebase post-checkout post-merge pre-push pre-receive update proc-receive post-receive post-update
  reference-transaction push-to-checkout pre-auto-gc post-rewrite sendemail-validate fsmonitor-watchman p4-changelist
  p4-prepare-changelist p4-post-changelist p4-pre-submit post-index-change`.split(/\s+/));
const publicHook = (name) => (name === HOOK_FILES || GIT_HOOKS.has(name.slice(HOOK_FILES.length + 1).replace(/\.sample$/, "")) ? name : `${HOOK_FILES}/…`);
export const publicName = (name) => (isMark(name) ? name : isHookFile(name) ? publicHook(name) : name.replace(/^([^.]+)\..+\.([^.]+)$/s, "$1.….$2"));

// A name or an address for the person's own screen: in quotes, with what a terminal would act on written out, when it is
// more than plain characters. A task's code may have chosen it.
export const quoted = (text) => (/^[\w.\/:@…?=&%+~#-]*$/.test(text) ? text : JSON.stringify(text).replace(/\p{C}/gu, (c) => `\\u{${c.codePointAt(0).toString(16)}}`));

// Where is written down what the steps at work began with: the settings and marks, and apart from them the git hooks, which
// a runner from before T-164 does not know. Only the person can read them: a setting may hold a login.
export const beforeFile = (runDir) => path.join(runDir, "git-before.jsonl");
export const hooksBeforeFile = (runDir) => path.join(runDir, "git-hooks-before.jsonl");
// The values that were found when settings were put back, kept as long as the run's record: a person may have set them.
export const PUT_BACK = "git-put-back.jsonl";

// How long putting back is tried: another git may hold the settings file for a moment.
const LOCKED_MS = 3000;
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// Makes git's lock file with this content. Returns why not, such as EEXIST when another git holds it all that time.
function locked(lock, content) {
  for (const end = Date.now() + LOCKED_MS; ; sleep(100)) {
    try {
      writeFileSync(lock, content, { flag: "wx", mode: 0o600 });
      return null;
    } catch (e) {
      if (e.code !== "EEXIST") rmSync(lock, { force: true }); // half written: the disk is full, for example
      if (e.code !== "EEXIST" || Date.now() > end) return e.code;
    }
  }
}

function leftIn(now, file, hash, unknown) {
  if (!hash || hashOf(written(now)) === hash) return [];
  const [text = ""] = read(file);
  if (hashOf(text) !== hash) return [unknown]; // that file was changed too, so it cannot say what
  return differ(Object.fromEntries(text.split("\n").filter(Boolean).map((l) => JSON.parse(l)).map(([name, ...values]) => [name, values])), now);
}
// What is not now as it was when the steps that a run (its hashes) was cut off in began, by name; none when nothing changed.
export function leftChanged(root, runDir, run) {
  return [
    ...leftIn(gitState(root), beforeFile(runDir), run.gitState, ".git/config"),
    ...leftIn(hookFiles(commonDir(root)), hooksBeforeFile(runDir), run.gitHooks, HOOK_FILES),
  ];
}

const NOTHING = { names: [], putBack: [], who: [] };

export class SharedGit {
  #before = null; // the state as the first of the steps at work found it
  #last = null; // the state as the last of the steps before left it
  #start; // the file of the shared settings then (configOf), and the entries for the git hooks
  #stuck = false; // putting back failed: what is there now is for the person to see
  #why; // and why it failed, without a name that the change chose
  #busy = new Set(); // the tasks whose code may run now: in a leader, an install, the frozen checks or a reviewer
  #since = new Set(); // the tasks that were at work since the state was last seen as it was
  #installs = 0; // how many installs of leaders' folders run now
  #hooks; // the entries for the git hooks as the first of them found them
  #files; // and the files in .git/hooks
  #common; // and the .git

  // tellOutside: called with the names of what changed while no step was at work.
  constructor(root, runDir, tellOutside = () => {}) {
    this.root = root;
    this.runDir = runDir;
    this.tellOutside = tellOutside;
  }

  // For a resume: the hashes of the state that the steps at work began with; null when there are none and nothing changed.
  get hash() {
    return this.#before && hashOf(writtenPart(this.#before, notHookFile));
  }

  get hooksHash() {
    return this.#before && hashOf(writtenPart(this.#before, isHookFile));
  }

  // names: what changed since the first of the steps at work began, and stays so. putBack: the settings and hooks that changed
  // and are as before again. who: the tasks that were at work meanwhile. why: what kept them from being put back, when that was
  // tried. Nothing is compared while no step is at work.
  look() {
    if (!this.#before) return NOTHING;
    const who = [...this.#since];
    const { names, found } = this.#putBack(differ(this.#before, this.#now()), who);
    if (!names.length) {
      this.#since = new Set(this.#busy);
      this.#why = undefined;
    }
    return { names, putBack: found.filter((name) => !names.includes(name)), who, ...(this.#why && { why: this.#why }) };
  }

  // Returns what is still changed (names) and all that was (found). Nothing is put back when a mark changed too (the run
  // stops, and a person looks at all of it) or when git cannot read the settings of this repository.
  // The settings file is replaced as git itself does it: with config.lock held and by a rename. So nobody sets anything between what
  // is written down and what is replaced, and the order of the settings stays (an include counts for what comes after it).
  #putBack(changed, who) {
    if (!changed.length || changed.some(isMark) || this.#stuck) return { names: changed, found: changed };
    const { common, file, mode, config } = this.#start;
    if (commonDir(this.root) !== common) return { names: changed, found: changed }; // also when a damaged .git makes git answer with a repository above it
    const lock = `${file}.lock`;
    this.#stuck = true; // until it worked
    const held = locked(lock, config);
    if (held) return this.#failed(changed, `config.lock: ${held}`);
    let found;
    try {
      const opened = changed.some(isHookFile) ? openFolders(common, this.#before) : [];
      const now = this.#now();
      const names = differ(this.#before, now);
      found = [...new Set([...changed.filter(notHookFile), ...opened, ...names])].sort(); // in a closed folder every hook seemed gone
      this.#note(who, Object.fromEntries(names.map((name) => [name, now[name] ?? []])));
      const files = names.filter(isHookFile);
      if (files.length) {
        putHookFiles(common, this.#before, files);
        this.#files = Object.fromEntries(Object.entries(this.#before).filter(([name]) => isHookFile(name)));
      }
      if (files.length < names.length) {
        this.#keep(lock, names);
        chmodSync(lock, mode);
        renameSync(lock, file);
      }
      rmSync(lock, { force: true });
    } catch (e) {
      rmSync(lock, { force: true });
      return this.#failed(changed, e.code ? `${e.syscall}: ${e.code}` : e.message);
    }
    const left = differ(this.#before, this.#now());
    this.#stuck = left.length > 0;
    return { names: left, found };
  }

  #failed(changed, why) {
    this.#why = why;
    return { names: changed, found: changed };
  }

  // Keeps what is there before it is put back.
  #note(tasks, found) {
    appendFileSync(path.join(this.runDir, PUT_BACK), `${JSON.stringify({ at: new Date().toISOString(), tasks, found })}\n`, { mode: 0o600 });
  }

  // In the file that is to be the settings again: what is no change (names) stays as it is now, such as what a branch
  // tracks. The git hooks are as they were before the installs that ran when the first step began.
  #keep(lock, names) {
    const where = ["--file", lock];
    const [was, now] = [entries(this.root, ...where), entries(this.root, "--local")];
    for (const name of new Set([...was, ...now].map((entry) => entry.split("\n")[0]))) {
      const list = named(now, name);
      if (!names.includes(name) && JSON.stringify(named(was, name)) !== JSON.stringify(list)) setEntries(this.root, where, name, list);
    }
    if (!names.includes(HOOKS)) return;
    this.#hooks = this.#start.hooks;
    if (JSON.stringify(was.filter(isHooks)) !== JSON.stringify(this.#hooks)) setEntries(this.root, where, HOOKS, this.#hooks);
  }

  #now() {
    if (this.#installs) return { ...gitState(this.root, this.#hooks), ...this.#files };
    return { ...gitState(this.root), ...hookFiles(this.#start?.common ?? commonDir(this.root)) };
  }

  // A leader begins. Returns what look() finds; with something still changed, it did not begin.
  begin(task) {
    const found = this.look();
    if (!found.names.length) this.enter(task);
    return found;
  }

  // A step that runs the code of a task's branch begins. What changed while none was at work is taken as the person's own
  // doing, but told: a process that an earlier step left behind may have done it.
  enter(task) {
    if (!this.#before) this.#take();
    this.#busy.add(task);
    this.#since.add(task);
  }

  #take() {
    this.#start = { ...configOf(this.root), hooks: this.#installs ? this.#hooks : hooksOf(this.root) };
    this.#before = this.#now();
    this.#since = new Set();
    mkdirSync(this.runDir, { recursive: true });
    writeFileSync(beforeFile(this.runDir), writtenPart(this.#before, notHookFile), { mode: 0o600 });
    writeFileSync(hooksBeforeFile(this.runDir), writtenPart(this.#before, isHookFile), { mode: 0o600 });
    const outside = this.#last ? differ(this.#last, this.#before).filter((name) => !name.startsWith("branch.")) : [];
    if (outside.length) this.tellOutside(outside);
  }

  // It ended, like a leader. Returns what look() finds.
  end(task) {
    this.#busy.delete(task);
    const found = this.look();
    if (!this.#busy.size && !found.names.length) {
      this.#last = this.#before;
      this.#before = null;
      for (const file of [beforeFile(this.runDir), hooksBeforeFile(this.runDir)]) rmSync(file, { force: true });
    }
    return found;
  }

  // The install of a leader's folder. A project's install scripts may turn on git hooks of their own: husky writes the
  // shared settings, which turns off the hooks of the person's checkout too, and others write into .git/hooks. That is put
  // back when the install ends (then tell is called) and is no change until then, whoever did it. Whatever else it changes
  // counts like any other change. With a changed mark all of it stays for the person to look at, like in #putBack.
  async installing(step, tell) {
    if (!this.#installs) {
      this.#common = commonDir(this.root);
      this.#hooks = hooksOf(this.root);
      this.#files = hookFiles(this.#common);
    }
    this.#installs++;
    try {
      return await step();
    } finally {
      const undone = this.#undoHooks();
      this.#installs--;
      if (undone) tell();
    }
  }

  // What of the git hooks is not as the first of the installs found it.
  #hooksMoved() {
    const [set, files] = [hooksOf(this.root), hookFiles(this.#common)];
    return { set, files, names: differ(this.#files, files), moved: JSON.stringify(set) !== JSON.stringify(this.#hooks) };
  }

  // Returns whether there was something to put back and it worked. What stays is found when the step ends.
  #undoHooks() {
    if (commonDir(this.root) !== this.#common) return false;
    if (this.#before && differ(this.#before, this.#now()).some(isMark)) return false;
    try {
      openFolders(this.#common, this.#files);
      const { set, files, names, moved } = this.#hooksMoved();
      if (!moved && !names.length) return false;
      const values = set.map((entry) => entry.split("\n").slice(1).join("\n"));
      this.#note([...this.#busy], { ...(moved && { [HOOKS]: values }), ...Object.fromEntries(names.map((name) => [name, files[name] ?? []])) });
      if (moved) setEntries(this.root, ["--local"], HOOKS, this.#hooks);
      if (names.length) putHookFiles(this.#common, this.#files, names);
      const left = this.#hooksMoved();
      return !left.moved && !left.names.length;
    } catch (e) {
      this.#failed([], e.code ? `${e.syscall}: ${e.code}` : e.message);
      return false;
    }
  }
}
