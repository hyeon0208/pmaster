// Git helpers: comparison base, changed files, files at a commit.
import { spawnSync } from "node:child_process";
import { mkdirSync, realpathSync } from "node:fs";
import path from "node:path";

// The commits themselves, never what the repository tells git to show for them (git-replace, T-051): `git replace` gives
// a commit other content and .git/info/grafts other parents, for every worktree, while a push sends the real ones. Set
// for the whole process when this file is loaded, so every git, check command and Claude session it starts has them too.
export const REAL_COMMITS = { GIT_NO_REPLACE_OBJECTS: "1", GIT_GRAFT_FILE: "/dev/null/none" }; // a path nobody can create
Object.assign(process.env, REAL_COMMITS);

// The folders where commits are judged (auto/copy.mjs), each with the file that git takes there for the settings in the
// person's home. Those settings, the computer's and the GIT_ variables decide too what a diff shows and whether it works,
// so none of them counts there. A function that starts git in a folder it is given has to ask gitEnv. A folder is known by
// where it really is, and so is all that lies in it.
const apart = new Map();
const real = (dir) => { try { return realpathSync(dir); } catch { return path.resolve(dir); } };
export function setApart(dir, settings) {
  mkdirSync(dir, { recursive: true });
  apart.set(real(dir), settings);
}
function settingsOf(dir) {
  for (let d = real(dir); ; d = path.dirname(d)) if (apart.has(d) || d === path.dirname(d)) return apart.get(d);
}
// The variables of a process in such a folder that differ from this one's (undefined: not there); {} for any other folder.
export function apartVars(dir = ".") {
  const settings = settingsOf(dir);
  if (!settings) return {};
  const none = Object.fromEntries(Object.keys(process.env).filter((k) => k.startsWith("GIT_")).map((k) => [k, undefined]));
  return { ...none, ...REAL_COMMITS, GIT_CONFIG_GLOBAL: settings, GIT_CONFIG_NOSYSTEM: "1", GIT_ATTR_NOSYSTEM: "1" };
}
export const gitEnv = (dir) => ({ ...process.env, ...apartVars(dir) });

// No hooks and no core.fsmonitor: git runs them on status and diff too, a relative core.hooksPath takes them from the branch,
// and the autonomous runner calls these with its GitHub login.
export function git(cwd, args) {
  const r = spawnSync("git", ["-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false", ...args], { cwd, env: gitEnv(cwd), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
}

// For the files, the size and the patch of a change that is judged: also the submodules that .gitmodules leaves out.
export const WHOLE = "--ignore-submodules=none";
// For a patch that is judged or parsed: the same text whatever diff program or format the person uses.
export const PATCH = [WHOLE, "--no-ext-diff", "--no-textconv", "--no-color", "--src-prefix=a/", "--dst-prefix=b/"];

const shaOf = (cwd, ref) => git(cwd, ["rev-parse", "--verify", "-q", `${ref}^{commit}`]).out; // "" when there is none

// A local branch behind its remote copy (a pull request merged on GitHub, not pulled yet) would make work already on
// the remote look new, so the remote copy goes first then. Ahead (merged here, not pushed), diverged, the same commit,
// or a git error: the local branch stays first, as before.
// Full ref names: git reads a tag or local branch named origin/main before the remote-tracking ref of that name.
const REMOTE = "refs/remotes/origin/";
export const ORIGIN_MAIN = `${REMOTE}main`;
function localThenRemote(cwd, name) {
  const local = `refs/heads/${name}`, remote = `${REMOTE}${name}`;
  const a = shaOf(cwd, local), b = shaOf(cwd, remote);
  const behind = a && b && a !== b && git(cwd, ["merge-base", "--is-ancestor", local, remote]).ok;
  return behind ? [remote, local] : [local, remote];
}

// Base = merge-base with the default branch, the same rule locally and in CI.
// PR CI compares with the PR's target branch; elsewhere the local default branch (its remote copy when the local one is behind).
// With git.mergeInto dev, feature branches are cut from dev, so dev is tried first (falls back to the default branch).
// The one rule for verify, audit-run, prove-check, /pmx-status, the reviews and pmx-session open. `base` is the short name to show, `ref` the full name
// to give to git.
export function resolveBase(cwd, mergeInto = "main") {
  const candidates = [];
  if (process.env.GITHUB_BASE_REF) candidates.push(`${REMOTE}${process.env.GITHUB_BASE_REF}`);
  if (mergeInto === "dev") candidates.push(...localThenRemote(cwd, "dev"));
  const originHead = git(cwd, ["symbolic-ref", `${REMOTE}HEAD`]).out;
  const name = originHead.startsWith(REMOTE) ? originHead.slice(REMOTE.length) : "main";
  candidates.push(...localThenRemote(cwd, name));
  const head = git(cwd, ["rev-parse", "HEAD"]).out;
  for (const ref of candidates) {
    const mb = git(cwd, ["merge-base", ref, "HEAD"]); // fails too when the ref does not exist
    if (mb.ok) return { base: ref.replace(/^refs\/(heads|remotes)\//, ""), ref, mergeBase: mb.out, head };
  }
  return { base: null, ref: null, mergeBase: head, head };
}

// Why the committed changes could not be compared when resolveBase found no base (verify-needs-base), with the way out. Null
// in a repository without any commit: a new project, whose files are all still uncommitted. A branch without a commit in
// one that has commits is not that.
export function whyNoBase(cwd) {
  const all = git(cwd, ["rev-list", "-n", "1", "--all"]);
  if (!shaOf(cwd, "HEAD") && all.ok && !all.out) return null;
  const way = git(cwd, ["rev-parse", "--is-shallow-repository"]).out === "true"
    ? "The history of this clone is cut: run git fetch --unshallow."
    : "Fetch or create the base branch (main, or dev where git.mergeInto says so). For one run, give --base the branch or commit this work began from. The Stop hook and scripts/land need the branch itself: when it has another name on origin, git remote set-head origin -a tells git which it is.";
  return `no base branch has a commit in common with HEAD, so the committed changes were not compared with anything. ${way}`;
}

// The ref a caller means with --base <name> (exact-base-ref): the branch of that name, never a tag or branch that git
// would read first. A full ref name, a commit id and HEAD stay as they are; origin/x is always origin's x. A name that
// is no branch (a tag such as v1.0, a short id) is read by git, except main and dev: those fail when there is no branch.
export function namedBase(cwd, name) {
  if (/^refs\/|^HEAD\b|^([0-9a-f]{40}|[0-9a-f]{64})$/.test(name)) return name;
  if (name.startsWith("origin/")) return `refs/remotes/${name}`;
  const branch = [`refs/heads/${name}`, `${REMOTE}${name}`].find((ref) => git(cwd, ["show-ref", "--verify", "--quiet", ref]).ok);
  return branch ?? (["main", "dev"].includes(name) ? `refs/heads/${name}` : name);
}

// Paths from git with -z: never quoted, so non-ASCII names (core.quotePath) come back as they are.
const names = (out) => out.split("\0").filter(Boolean);

// Files changed since the merge-base, including uncommitted and untracked ones, relative to the git top level; a moved
// file under both its names. Without a commit to compare with (a new project), every file that git has.
export function changedFiles(top, mergeBase) {
  const compared = git(top, ["diff", "--name-only", "--no-renames", "-z", mergeBase]);
  const diff = compared.ok ? compared.out : git(top, ["ls-files", "--cached", "-z"]).out;
  const untracked = git(top, ["ls-files", "--others", "--exclude-standard", "-z"]).out;
  return [...new Set([...names(diff), ...names(untracked)])];
}

export function filesAt(top, commit, dir) {
  const r = git(top, ["ls-tree", "-r", "--name-only", "-z", commit, "--", dir || "."]);
  return r.ok ? names(r.out) : [];
}

export function showAt(top, commit, file) {
  const r = git(top, ["show", `${commit}:${file}`]);
  return r.ok ? r.out : null;
}

export function toTop(rootRel, p) {
  return rootRel ? path.posix.join(rootRel, p) : p;
}

const patchId = (cwd, diff) => {
  const r = spawnSync("git", ["patch-id", "--verbatim"], { cwd, env: gitEnv(cwd), input: diff, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return (r.stdout ?? "").trim().split(/\s+/)[0] || null;
};

// autonomous-work: a change that exactly undoes one commit already on the base (git revert of a merge, nothing else),
// committed and with a clean working tree. Returns that commit's sha, else null. Test count and removed assertions
// let such a revert through so a person can undo a bad merge; the autonomous merge itself never merges a revert.
// --verbatim: whitespace counts (an indentation change in Python or YAML is not part of an exact revert).
// Only a person's own run: inside a Codex session (CODEX_THREAD_ID) or a Claude Code session (CLAUDECODE=1, also the autonomous runner started from its hook)
// and in CI, which cannot tell who opened the pull request (T-074), a revert that removes tests fails like any change.
// GITHUB_ACTIONS too: a workflow step can overwrite CI, but not GITHUB_*.
const ciVariable = (env) => ["GITHUB_ACTIONS", "CI"].find((name) => env[name]);
export const revertExceptionAllowed = (env = process.env) => env.CLAUDECODE !== "1" && !env.CODEX_THREAD_ID && !ciVariable(env);

// In CI: why an exact revert fails there, for the person who opened it; null for any other change. It lets nothing
// through, so files the workflow left in the checkout (audit-run.txt) do not matter.
export function refusedRevert(top, mergeBase, env = process.env) {
  const name = ciVariable(env);
  const sha = name ? exactRevertOf(top, mergeBase, { committed: true }) : null;
  return sha && `exact revert of ${sha.slice(0, 12)}: CI (${name} is set) lets no revert remove tests or assertions, because it cannot tell who opened it; a person checks what it removes and decides.`;
}

// committed: judge HEAD as it is; the caller merges the commit, so uncommitted files do not matter.
export function exactRevertOf(top, mergeBase, { depth = 200, committed = false } = {}) {
  if (!committed && git(top, ["status", "--porcelain"]).out) return null;
  const mine = git(top, ["diff", "--binary", ...PATCH, mergeBase, "HEAD"]).out;
  if (!mine) return null;
  const id = patchId(top, `${mine}\n`);
  if (!id) return null;
  const commits = git(top, ["rev-list", "--first-parent", `--max-count=${depth}`, mergeBase]).out.split("\n").filter(Boolean);
  for (const c of commits) {
    const parent = git(top, ["rev-parse", "-q", "--verify", `${c}^1`]);
    if (!parent.ok) continue;
    if (patchId(top, `${git(top, ["diff", "--binary", ...PATCH, c, parent.out]).out}\n`) === id) return c;
  }
  return null;
}
