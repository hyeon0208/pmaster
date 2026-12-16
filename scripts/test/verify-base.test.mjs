import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { acceptance, commit, item, lastResult, sh, tempProject, verify } from "./verify-helpers.mjs";
import { resolveBase } from "../lib/verify/git.mjs";

// A repo with main and dev, and a feature branch cut from dev.
function repo() {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-base-"));
  sh(dir, "git init -q -b main && git config user.email t@t && git config user.name t && echo a > a && git add a && git commit -qm main");
  sh(dir, "git branch dev && git checkout -q dev && echo b > b && git add b && git commit -qm dev && git checkout -q -b feat/x && echo c > c && git add c && git commit -qm feat");
  return dir;
}

test("mergeInto dev compares with dev when dev exists", () => {
  const dir = repo();
  try {
    const r = resolveBase(dir, "dev");
    assert.equal(r.base, "dev");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("mergeInto main keeps comparing with main", () => {
  const dir = repo();
  try {
    const r = resolveBase(dir, "main");
    assert.equal(r.base, "main");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("mergeInto dev without a dev branch falls back to the default branch", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-base-"));
  try {
    sh(dir, "git init -q -b main && git config user.email t@t && git config user.name t && echo a > a && git add a && git commit -qm main && git checkout -q -b feat/y && echo c > c && git add c && git commit -qm feat");
    assert.equal(resolveBase(dir, "dev").base, "main");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// origin/<base> is only a remote-tracking ref here (git update-ref), so no network or second repository is needed.
// A repo whose main has one commit; `steps` runs after it on the given shell.
// GITHUB_BASE_REF is cleared while it runs: in pull-request CI it is set and would put origin/<it> first.
function withRepo(steps, fn) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-base-"));
  const ciBase = process.env.GITHUB_BASE_REF;
  delete process.env.GITHUB_BASE_REF;
  try {
    sh(dir, "git init -q -b main && git config user.email t@t && git config user.name t && echo a > a && git add a && git commit -qm main");
    const r = sh(dir, steps);
    assert.equal(r.status, 0, r.stderr);
    return fn(dir);
  } finally {
    if (ciBase !== undefined) process.env.GITHUB_BASE_REF = ciBase;
    rmSync(dir, { recursive: true, force: true });
  }
}
const rev = (dir, ref) => sh(dir, `git rev-parse ${ref}`).stdout.trim();

// origin/main gets one more commit (a squash merge on GitHub not pulled yet); the branch is cut from origin/main.
const BEHIND = "git switch -qc landed && echo b > b && git add b && git commit -qm landed && git update-ref refs/remotes/origin/main HEAD && git switch -qc feat/z && git branch -qD landed && echo c > c && git add c && git commit -qm feat";

test("base-origin-when-behind: a local main behind origin/main compares with origin/main", () => {
  withRepo(BEHIND, (dir) => {
    const r = resolveBase(dir, "main");
    assert.equal(r.base, "origin/main");
    assert.equal(r.mergeBase, rev(dir, "origin/main"));
  });
});

// A git error while checking ancestry (not "not an ancestor", exit 1) keeps the local branch: the older base is stricter.
test("a git error from merge-base --is-ancestor keeps comparing with the local main", () => {
  withRepo(BEHIND, (dir) => {
    const bin = mkdtempSync(path.join(tmpdir(), "pmx-base-git-"));
    const real = sh(dir, "command -v git").stdout.trim();
    writeFileSync(path.join(bin, "git"), `#!/bin/sh\ncase " $* " in *" merge-base --is-ancestor "*) echo "fatal: broken" >&2; exit 128;; esac\nexec "${real}" "$@"\n`);
    chmodSync(path.join(bin, "git"), 0o755);
    const pathBefore = process.env.PATH;
    process.env.PATH = `${bin}${path.delimiter}${pathBefore}`;
    try {
      const r = resolveBase(dir, "main");
      assert.equal(r.base, "main");
      assert.equal(r.mergeBase, rev(dir, "main"));
    } finally {
      process.env.PATH = pathBefore;
      rmSync(bin, { recursive: true, force: true });
    }
  });
});

test("dev-origin-when-behind: with mergeInto dev a local dev behind origin/dev compares with origin/dev", () => {
  const steps = "git branch dev && git update-ref refs/remotes/origin/main main && git switch -qc landed && echo b > b && git add b && git commit -qm landed && git update-ref refs/remotes/origin/dev HEAD && git switch -qc feat/d && git branch -qD landed && echo c > c && git add c && git commit -qm feat";
  withRepo(steps, (dir) => {
    const r = resolveBase(dir, "dev");
    assert.equal(r.base, "origin/dev");
    assert.equal(r.mergeBase, rev(dir, "origin/dev"));
  });
});

test("a local main ahead of origin/main (merged, not pushed yet) keeps comparing with main", () => {
  const steps = "git update-ref refs/remotes/origin/main HEAD && echo b > b && git add b && git commit -qm merged && git switch -qc feat/z && echo c > c && git add c && git commit -qm feat";
  withRepo(steps, (dir) => {
    const r = resolveBase(dir, "main");
    assert.equal(r.base, "main");
    assert.equal(r.mergeBase, rev(dir, "main"));
  });
});

test("a local main that diverged from origin/main keeps comparing with main", () => {
  const steps = "git switch -qc other && echo o > o && git add o && git commit -qm other && git update-ref refs/remotes/origin/main HEAD && git switch -q main && git branch -qD other && echo b > b && git add b && git commit -qm local && git switch -qc feat/z && echo c > c && git add c && git commit -qm feat";
  withRepo(steps, (dir) => {
    const r = resolveBase(dir, "main");
    assert.equal(r.base, "main");
    assert.equal(r.mergeBase, rev(dir, "main"));
  });
});

test("a local main at the same commit as origin/main keeps the local name", () => {
  withRepo("git update-ref refs/remotes/origin/main HEAD && git switch -qc feat/z && echo c > c && git add c && git commit -qm feat", (dir) => {
    const r = resolveBase(dir, "main");
    assert.equal(r.base, "main");
    assert.equal(r.mergeBase, rev(dir, "main"));
  });
});

test("verify-behind-local-main: criteria already squash-merged on origin/main are not new for a branch cut from it", () => {
  const dir = tempProject();
  try {
    const items = ["a", "b", "c"].map((id) => item(id, `test -f impl-${id}`));
    // The landed pull request: criteria and implementation in one squash commit, only on origin/main.
    commit(dir, { "product/features/demo/acceptance.json": acceptance("demo", items), "impl-a": "", "impl-b": "", "impl-c": "" }, "squash merge");
    sh(dir, "git update-ref refs/remotes/origin/main HEAD && git switch -qc feat2 && git branch -qD feat");
    commit(dir, { "notes.txt": "other work\n" }, "other work");
    const r = verify(dir);
    assert.doesNotMatch(r.stdout, /already passed/);
    assert.equal(r.status, 0, r.stdout);
    assert.equal(lastResult(dir).base, "origin/main");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
