// one-base-rule (T-027): /pmx-status and scripts/verify pick the base branch by one rule (verify/git.mjs resolveBase),
// a tag or branch named origin/main cannot stand in for the remote-tracking ref, and the guard stops git commands that
// move origin's remote-tracking refs or change where they come from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkBash } from "../lib/guard.mjs";
import { activeTask } from "../lib/status.mjs";
import { resolveBase } from "../lib/verify/git.mjs";
import { tempDir } from "./temp-dir.mjs";

// The same in an autonomous session and in pull-request CI: both set variables that the code under test reads.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") || k === "GITHUB_BASE_REF") delete process.env[k];

const REMOTE = "refs/remotes/origin/main";
const tasksMd = (done) => `# Tasks\n\n## Planned\n\n## In Progress\n\n## Completed\n\n${done ? "- [x] T-001 [scripts] 장바구니 -> verify: x\n" : ""}`;

// A repository whose main has one commit with an empty task list.
function withRepo(mergeInto, fn) {
  const dir = tempDir("pmx-one-base-");
  const g = (...a) => execFileSync("git", a, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const commit = (done, msg) => {
    writeFileSync(path.join(dir, "TASKS.md"), tasksMd(done));
    writeFileSync(path.join(dir, "log.txt"), msg);
    g("add", "-A");
    g("commit", "-qm", msg);
  };
  try {
    g("init", "-q", "-b", "main");
    g("config", "user.email", "t@example.com");
    g("config", "user.name", "t");
    writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ git: { mode: "custom", mergeInto } }));
    commit(false, "init");
    return fn({ dir, g, commit });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const waiting = (dir) => activeTask(dir)?.task.id ?? null;

test("status-local-ahead: a task merged into a local main that is not pushed yet does not wait to land", () => {
  withRepo("main", ({ dir, g, commit }) => {
    g("update-ref", REMOTE, "HEAD");
    commit(true, "merged here");
    g("switch", "-qc", "feat/T-001-cart");
    commit(true, "one more commit");
    assert.equal(resolveBase(dir, "main").base, "main", "verify compares with the local main here");
    assert.equal(waiting(dir), null);
  });
});

test("status-default-branch: mergeInto dev without a dev branch compares with the default branch, as verify does", () => {
  withRepo("dev", ({ dir, g, commit }) => {
    g("switch", "-qc", "feat/T-001-cart");
    commit(true, "done, not landed");
    assert.equal(resolveBase(dir, "dev").base, "main");
    assert.equal(waiting(dir), "T-001");
    assert.equal(activeTask(dir).completed, true);
  });
});

test("base-not-shadowed: a tag or a branch named origin/main does not replace the remote-tracking ref", () => {
  withRepo("main", ({ dir, g, commit }) => {
    g("switch", "-qc", "landed");
    commit(false, "landed on GitHub");
    g("update-ref", REMOTE, "HEAD");
    g("symbolic-ref", "refs/remotes/origin/HEAD", REMOTE);
    g("switch", "-qc", "feat/T-001-cart");
    commit(true, "done, not landed");
    const want = { base: "origin/main", ref: REMOTE, mergeBase: g("rev-parse", REMOTE), head: g("rev-parse", "HEAD") };
    for (const [make, undo] of [[["tag", "origin/main", "HEAD"], ["tag", "-d", "origin/main"]], [["branch", "origin/main", "HEAD"], ["branch", "-D", "origin/main"]]]) {
      g(...make);
      assert.deepEqual(resolveBase(dir, "main"), want, make.join(" "));
      assert.equal(waiting(dir), "T-001", `status with ${make.join(" ")}`);
      g(...undo);
    }
  });
});

// Already right before the change; they keep the two rules from drifting apart again.
test("status: a local main behind origin/main compares with origin/main", () => {
  withRepo("main", ({ dir, g, commit }) => {
    g("switch", "-qc", "feat/T-001-cart");
    commit(true, "done");
    assert.equal(waiting(dir), "T-001", "not landed yet");
    g("update-ref", REMOTE, "HEAD");
    commit(true, "one more commit");
    assert.equal(waiting(dir), null, "landed on GitHub, not pulled");
  });
});

test("status: with a local main that diverged from origin/main, a task completed on either has landed", () => {
  withRepo("main", ({ dir, g, commit }) => {
    g("switch", "-qc", "feat/T-001-cart");
    commit(true, "done");
    g("switch", "-qc", "squash", "main");
    commit(true, "squash merge on GitHub");
    g("update-ref", REMOTE, "HEAD");
    g("switch", "-q", "main");
    commit(false, "a local commit");
    g("switch", "-q", "feat/T-001-cart");
    assert.equal(resolveBase(dir, "main").base, "main");
    assert.equal(waiting(dir), null);
  });
});

// The agent may commit and push here, so only the rules under test can block.
const ctx = { root: tmpdir(), cwd: tmpdir(), cfg: { git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true } } };
const check = (blocked, open) => {
  const passed = blocked.filter((c) => checkBash(c, ctx) === null);
  assert.deepEqual(passed, [], "must be blocked");
  const refused = open.map((c) => [c, checkBash(c, ctx)]).filter(([, r]) => r !== null);
  assert.deepEqual(refused, [], "must stay open");
};

test("guard-tracking-refs: git commands that write or delete origin's remote-tracking refs are blocked", () => {
  check([
    "git update-ref refs/remotes/origin/main HEAD",
    "git update-ref refs/REMOTES/origin/main HEAD",
    "git update-ref -m 'sync' --no-deref refs/remotes/origin/main HEAD",
    "git update-ref -d refs/remotes/origin/main",
    "printf 'update refs/remotes/origin/main HEAD\\n' | git update-ref --stdin",
    "cd /tmp && git -C . update-ref refs/remotes/origin/main HEAD",
    "git symbolic-ref refs/remotes/origin/HEAD refs/remotes/origin/feat",
    "git symbolic-ref refs/heads/x refs/remotes/origin/main",
    "git symbolic-ref --delete refs/remotes/origin/HEAD",
    "git fetch . HEAD:refs/remotes/origin/main",
    "git fetch . +HEAD:remotes/origin/main",
    "git fetch . 'refs/heads/*:refs/*'",
    "git fetch --refmap=refs/heads/feat:refs/remotes/origin/main origin feat",
    "git fetch --refmap refs/heads/feat:refs/remotes/origin/main origin feat",
    "echo HEAD:refs/remotes/origin/main | git fetch --stdin .",
    "git pull . feat:refs/remotes/origin/main",
    "git push . HEAD:refs/remotes/origin/main",
    "git push . HEAD:remotes/origin/main",
    "git push . HEAD:origin/main",
    "git push . :refs/remotes/origin/main",
    "git branch -d -r origin/main",
    "git branch -rd origin/main",
    "git branch --delete --remotes origin/main",
    "git fast-import < dump",
  ], [
    "git fetch",
    "git fetch --prune",
    "git fetch origin main",
    "git fetch origin main:main",
    "git pull --ff-only",
    "git pull --ff-only origin main",
    "git pull --ff-only --stat",
    "git pull --rebase --strategy=ort",
    "git push -u origin feat/x",
    "git push origin HEAD:feat/x",
    "git symbolic-ref refs/remotes/origin/HEAD",
    "git symbolic-ref --short refs/remotes/origin/HEAD",
    "git rev-parse refs/remotes/origin/main",
    "git for-each-ref refs/remotes/origin",
    "git update-ref refs/heads/x refs/remotes/origin/main",
    "git branch -r",
    "git branch -r --contains HEAD",
    "git branch -d x",
    "git branch x origin/main",
    "git rebase origin/main",
  ]);
});

test("guard-tracking-source: git commands that change where origin's remote-tracking refs come from are blocked", () => {
  check([
    "git remote set-url origin ../fake",
    "git remote set-url --add origin ../fake",
    "git remote rename origin up",
    "git remote remove origin",
    "git remote rm origin",
    "git remote set-branches origin feat",
    "git remote set-head origin feat",
    "git remote set-head origin -d",
    "git remote add --mirror=fetch evil ../evil",
    "git remote add --mirror evil ../evil",
    "git config remote.origin.fetch +refs/heads/feat:refs/remotes/origin/main",
    "git config --add remote.evil.fetch +refs/heads/feat:refs/remotes/origin/main",
    "git config set remote.origin.fetch x",
    "git -c remote.origin.fetch=+refs/heads/feat:refs/remotes/origin/main fetch origin",
    "git config --remove-section remote.origin",
    "git config --rename-section remote.origin remote.up",
    "git config rename-section remote.evil remote.origin",
  ], [
    "git remote",
    "git remote -v",
    "git remote get-url origin",
    "git remote show origin",
    "git remote add origin https://github.com/x/y.git",
    "git remote add upstream https://github.com/x/y.git",
    "git remote set-url upstream https://github.com/x/z.git",
    "git remote set-head origin --auto",
    "git remote set-head origin -a",
    "git remote prune origin",
    "git config --get remote.origin.fetch",
    "git config remote.origin.fetch",
    "git config --remove-section branch.x",
  ]);
});
