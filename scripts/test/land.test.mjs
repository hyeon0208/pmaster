import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { commit, fakeBin, sh, tempProject, write } from "./verify-helpers.mjs";

// gh stand-in: records its arguments; `pr view` finds nothing, `pr create` prints a URL.
const ghLog = () => path.join(mkdtempSync(path.join(tmpdir(), "pmx-gh-")), "calls");
const ghStub = (log) => `echo "$@" >> ${log}\ncase "$1 $2" in "pr view") exit 1;; "pr create") echo https://github.com/o/r/pull/7;; esac`;

function project(cfg) {
  const dir = tempProject({ "workflow.config.json": JSON.stringify(cfg) });
  const remote = mkdtempSync(path.join(tmpdir(), "pmx-remote-"));
  sh(remote, "git init -q --bare");
  sh(dir, `git remote add origin ${remote} && git push -q origin main 2>/dev/null; git update-ref refs/heads/main HEAD~0 2>/dev/null; true`);
  return { dir, remote };
}
const land = (dir, args, log) => sh(dir, `scripts/land ${args}`, { PATH: fakeBin({ gh: ghStub(log ?? "/dev/null") }), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" });
const rev = (dir, ref) => sh(dir, `git rev-parse ${ref}`).stdout.trim();
const clean = (...dirs) => dirs.forEach((d) => rmSync(d, { recursive: true, force: true }));

test("main strategy, mainAutoCommit on: VERIFIED makes a commit and main follows it", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: true });
  try {
    const mainBefore = rev(dir, "main");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message 'feat: add feature'");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(sh(dir, "git log -1 --format=%s").stdout, /feat: add feature/);
    assert.equal(rev(dir, "main"), rev(dir, "HEAD"));
    assert.notEqual(rev(dir, "main"), mainBefore);
  } finally {
    clean(dir, remote);
  }
});

test("main strategy: a failing verify makes no commit and leaves main alone", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: true });
  try {
    const head = rev(dir, "HEAD");
    const main = rev(dir, "main");
    write(dir, "package.json", JSON.stringify({ private: true, scripts: { "test:scripts": 'node -e "process.exit(1)"', "check:config": "true", "check:docs": "true" } }));
    sh(dir, "git add package.json");
    const r = land(dir, "--message 'feat: broken'");
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /nothing was committed/);
    assert.equal(rev(dir, "HEAD"), head);
    assert.equal(rev(dir, "main"), main);
  } finally {
    clean(dir, remote);
  }
});

test("main strategy, mainAutoCommit off: commit on the feature branch, main waits for --to-main", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: false });
  try {
    const main = rev(dir, "main");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message 'feat: add feature'");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /scripts\/land --to-main/);
    assert.equal(rev(dir, "main"), main);
    const approve = land(dir, "--to-main");
    assert.equal(approve.status, 0, approve.stdout);
    assert.equal(rev(dir, "main"), rev(dir, "HEAD"));
  } finally {
    clean(dir, remote);
  }
});

test("--to-main checks the branch head again: a commit added after landing that fails verify keeps main", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: false });
  try {
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    assert.equal(land(dir, "--message 'feat: add feature'").status, 0);
    const main = rev(dir, "main");
    write(dir, "package.json", JSON.stringify({ private: true, scripts: { "test:scripts": 'node -e "process.exit(1)"', "check:config": "true", "check:docs": "true" } }));
    sh(dir, "git add package.json && git commit -q -m 'chore: later'");
    const r = land(dir, "--to-main");
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /main is unchanged/);
    assert.equal(rev(dir, "main"), main);
    write(dir, "loose.txt", "x\n");
    assert.equal(land(dir, "--to-main").status, 2, "a dirty tree is refused");
  } finally {
    clean(dir, remote);
  }
});

test("gitflow: pushes the feature branch and opens a PR to dev with the results; never merges", () => {
  const { dir, remote } = project({ branchStrategy: "gitflow" });
  const log = ghLog();
  try {
    sh(dir, "git branch dev main && git switch -q main && git branch -D feat -q && git switch -qc feat/7-thing");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message 'feat: thing'", log);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(sh(remote, "git branch --list").stdout, /feat\/7-thing/);
    const calls = readFileSync(log, "utf8");
    assert.match(calls, /pr create --base dev --head feat\/7-thing --title feat: thing --body verify: \*\*VERIFIED\*\*/);
    assert.match(calls, new RegExp(`commit ${rev(dir, "feat/7-thing").slice(0, 7)};`), "the PR names the landed commit");
    assert.match(calls, /### Acceptance/);
    assert.match(calls, /Evidence: \S*\.pmaster\/evidence\//);
    assert.doesNotMatch(calls, /^pr merge|^api .*merge/m, "no merge call");
    assert.equal(rev(dir, "main"), rev(dir, "dev"), "dev and main are untouched");
  } finally {
    clean(dir, remote, path.dirname(log));
  }
});

test("refuses on main or dev, with unstaged changes, or without a message", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: true });
  try {
    write(dir, "loose.txt", "x\n");
    let r = land(dir, "--message m");
    assert.equal(r.status, 2);
    assert.match(r.stdout, /Not staged/);
    sh(dir, "git add loose.txt");
    r = land(dir, "");
    assert.equal(r.status, 2);
    assert.match(r.stdout, /no commit message/);
    sh(dir, "git stash -q && git switch -q main");
    r = land(dir, "--message m");
    assert.equal(r.status, 2);
    assert.match(r.stdout, /you are on main/);
  } finally {
    clean(dir, remote);
  }
});

test("without --message, reads the commit field of the task this change moves to Completed", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: true });
  try {
    const line = "- [ ] T-1 add feature -> verify: true -> commit: feat: add feature";
    commit(dir, { "TASKS.md": `# Tasks\n\n## In Progress\n${line}\n\n## Completed\n` }, "task");
    write(dir, "TASKS.md", `# Tasks\n\n## In Progress\n\n## Completed\n${line.replace("[ ]", "[x]")}\n`);
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add TASKS.md feature.txt");
    const r = land(dir, "");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(sh(dir, "git log -1 --format=%s").stdout.trim(), /^feat: add feature$/);
  } finally {
    clean(dir, remote);
  }
});

test("a removed assertion stops the landing even when verify passes", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: true });
  try {
    const t = "scripts/test/a.test.mjs";
    commit(dir, { [t]: "assert.equal(f(1), 1);\nassert.equal(f(2), 2);\n" }, "tests");
    sh(dir, "git update-ref refs/heads/main HEAD");
    write(dir, t, "assert.equal(f(1), 1);\n");
    sh(dir, `git add ${t}`);
    const head = rev(dir, "HEAD");
    const r = land(dir, "--message 'test: trim'");
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /audit-run did not pass/);
    assert.equal(rev(dir, "HEAD"), head);
  } finally {
    clean(dir, remote);
  }
});
