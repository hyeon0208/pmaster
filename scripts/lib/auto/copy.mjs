// The repositories that autonomous work judges a commit in (shared-git-state, docs/adr/0023). The leaders' folders share
// one .git with the person's checkout, and what lies in it decides what git shows of a commit, while a push sends the
// commit itself. So the runner reads the commits it judges from a copy with a .git of its own (copyOf), and the frozen
// checks and the reviewers work in folders with theirs (folderOf). Both throw when they cannot be made: nothing is ever
// judged from the shared .git instead.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { ORIGIN_MAIN } from "../verify/git.mjs";

// As the runner runs git: no hooks, no fsmonitor (main.mjs).
function git(cwd, ...args) {
  const r = spawnSync("git", ["-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false", ...args], { cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args[0]}: ${(r.stderr || r.error?.message || "").trim().split("\n").slice(-3).join(" ")}`);
  return r.stdout.trim();
}

// A new, empty repository in dir. No template: it could bring hooks and an info folder. Its own setting goes before the
// attributes file in the person's home.
function repository(dir, settings = {}) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(path.dirname(dir), { recursive: true });
  git(path.dirname(dir), "init", "-q", "--template=", dir);
  for (const [k, v] of Object.entries({ "core.attributesFile": "/dev/null", "maintenance.auto": "false", ...settings })) git(dir, "config", k, v);
}

// The commits main (as origin's main), head (as HEAD) and also, with their history and tags, from the repository `from`.
// No files: git reads which files main itself keeps out of diffs from main (attr.tree), never from the branch; a git
// older than 2.43 shows them all.
export function copyOf(dir, { from, main, head, also = [] }) {
  repository(dir, { "attr.tree": ORIGIN_MAIN });
  const refs = [[ORIGIN_MAIN, main], ...[head, ...also].map((sha, i) => [`refs/pmx/${i}`, sha])];
  git(dir, "fetch", "-q", from, ...refs.map(([ref, sha]) => `+${sha}:${ref}`));
  // From a repository with cut history git leaves a commit out and still ends well.
  for (const [ref, sha] of refs) if (git(dir, "for-each-ref", "--format=%(objectname)", ref) !== sha) throw new Error(`git fetch did not bring ${sha}`);
  git(dir, "update-ref", "--no-deref", "HEAD", head);
}

// A checkout of sha with a .git of its own: the refs of the copy and origin's address, the objects borrowed from the copy.
// main: what origin's main is there, whatever a session that is already at work made of the copy's.
export function folderOf(dir, { copy, sha, main, origin }) {
  repository(dir);
  writeFileSync(path.join(dir, ".git", "objects", "info", "alternates"), `${git(copy, "rev-parse", "--path-format=absolute", "--git-path", "objects")}\n`);
  if (origin) git(dir, "remote", "add", "origin", origin);
  git(dir, "fetch", "-q", "--update-head-ok", copy, "+refs/*:refs/*");
  if (main) git(dir, "update-ref", ORIGIN_MAIN, main);
  git(dir, "checkout", "-q", "--detach", sha);
}

// A process that a check left behind may still write there: what stays goes with the run's folders later.
export function dropFolder(dir) {
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  } catch {}
}

// Why commits of this repository cannot be judged apart from its .git, found by trying; null when they can.
export function copyProblem(root) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-copy-"));
  try {
    const head = git(root, "rev-parse", "HEAD");
    copyOf(path.join(dir, "copy"), { from: root, main: head, head });
    folderOf(path.join(dir, "folder"), { copy: path.join(dir, "copy"), sha: head });
    return null;
  } catch (e) {
    return e.message;
  } finally {
    dropFolder(dir);
  }
}

// scripts/dev-up names its containers and picks its ports by this (PMX_NAME_SUFFIX, hex): a folder with a .git of its own
// looks like the person's main checkout to it.
export const nameSuffix = (dir) => createHash("sha256").update(dir).digest("hex").slice(0, 8);
