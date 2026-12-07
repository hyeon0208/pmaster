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

// self-correct SC8: pmx-run commits the feature, then a separate chore(correct) commit, then lands with nothing staged.
const completed = "# Tasks\n\n## In Progress\n\n## Completed\n\n- [x] T-001 work -> verify: scripts/verify -> commit: feat: work\n";

test("nothing staged after a feature commit and a correction commit: lands without a message, main has both", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: true });
  try {
    commit(dir, { "TASKS.md": completed, "feature.txt": "x\n" }, "feat: work");
    commit(dir, { "AGENTS.md": "- rule\n" }, "chore(correct): rule");
    const r = land(dir, "");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /verify: VERIFIED/);
    assert.match(r.stdout, /nothing to commit/);
    assert.equal(rev(dir, "main"), rev(dir, "HEAD"));
    assert.match(sh(dir, "git log main --format=%s -2").stdout, /chore\(correct\): rule\nfeat: work/);
  } finally {
    clean(dir, remote);
  }
});

test("gitflow with nothing staged: the PR is titled with the last commit, not null", () => {
  const { dir, remote } = project({ branchStrategy: "gitflow" });
  const log = ghLog();
  try {
    sh(dir, "git branch dev main && git switch -q main && git branch -D feat -q && git switch -qc feat/8-thing");
    commit(dir, { "TASKS.md": completed, "feature.txt": "x\n" }, "feat: thing");
    const r = land(dir, "", log);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const calls = readFileSync(log, "utf8");
    assert.match(calls, /pr create --base dev --head feat\/8-thing --title feat: thing --body/);
    assert.doesNotMatch(calls, /--title null/);
  } finally {
    clean(dir, remote, path.dirname(log));
  }
});

test("a correction commit that breaks verify is not landed", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: true });
  try {
    const main = rev(dir, "main");
    commit(dir, { "TASKS.md": completed, "feature.txt": "x\n" }, "feat: work");
    commit(dir, { "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": 'node -e "process.exit(1)"', "check:config": "true", "check:docs": "true" } }) }, "chore(correct): broken");
    const r = land(dir, "");
    assert.equal(r.status, 1, r.stdout);
    assert.equal(rev(dir, "main"), main);
  } finally {
    clean(dir, remote);
  }
});

test("staged changes still need a message", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: true });
  try {
    commit(dir, { "TASKS.md": completed }, "feat: work");
    write(dir, "more.txt", "y\n");
    sh(dir, "git add more.txt");
    const r = land(dir, "");
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stdout, /no commit message/);
  } finally {
    clean(dir, remote);
  }
});

// fewer-interventions F1·F2: main strategy that lands through a GitHub pull request.
test("main + mainLanding pr + autoPush: pushes the branch and opens a PR to main; main moves only by the merge", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainLanding: "pr", autoPush: true, mainAutoCommit: true });
  const log = ghLog();
  try {
    sh(dir, "git switch -q main && git branch -D feat -q && git switch -qc feat/9-thing");
    const main = rev(dir, "main");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message 'feat: thing'", log);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(sh(remote, "git branch --list").stdout, /feat\/9-thing/);
    const calls = readFileSync(log, "utf8");
    assert.match(calls, /pr create --base main --head feat\/9-thing --title feat: thing --body verify: \*\*VERIFIED\*\*/);
    assert.doesNotMatch(calls, /^pr merge/m, "no merge call");
    assert.equal(rev(dir, "main"), main, "main is not fast-forwarded even with mainAutoCommit");
    assert.doesNotMatch(sh(remote, "git log --format=%s main").stdout, /feat: thing/);
  } finally {
    clean(dir, remote, path.dirname(log));
  }
});

test("main + mainLanding pr without autoPush: commits, then waits for a person; --open-pr pushes and opens the PR", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainLanding: "pr", autoPush: false });
  const log = ghLog();
  try {
    sh(dir, "git switch -q main && git branch -D feat -q && git switch -qc feat/10-thing");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message 'feat: thing'", log);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /scripts\/land --open-pr/);
    assert.doesNotMatch(sh(remote, "git branch --list").stdout, /feat\/10-thing/, "nothing pushed before approval");
    const open = land(dir, "--open-pr", log);
    assert.equal(open.status, 0, open.stdout + open.stderr);
    assert.match(sh(remote, "git branch --list").stdout, /feat\/10-thing/);
    assert.match(readFileSync(log, "utf8"), /pr create --base main --head feat\/10-thing --title feat: thing/);
  } finally {
    clean(dir, remote, path.dirname(log));
  }
});

test("with nothing staged the PR is named after the work, not the progress commit pmx-run adds last", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainLanding: "pr", autoPush: true });
  const log = ghLog();
  try {
    sh(dir, "git switch -q main && git branch -D feat -q && git switch -qc feat/11-thing");
    commit(dir, { "TASKS.md": completed, "feature.txt": "x\n" }, "fix: thing");
    commit(dir, { "progress.md": "- judge: VERIFIED\n" }, "chore: thing progress");
    commit(dir, { "notes.md": "x\n" }, "chore(correct): a rule");
    const r = land(dir, "", log);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const calls = readFileSync(log, "utf8");
    assert.match(calls, /pr create --base main --head feat\/11-thing --title fix: thing --body/);
  } finally {
    clean(dir, remote, path.dirname(log));
  }
});

test("--to-main is refused when main lands through a pull request", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainLanding: "pr", autoPush: true });
  try {
    const main = rev(dir, "main");
    const r = land(dir, "--to-main");
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stdout, /merging the pull request/);
    assert.equal(rev(dir, "main"), main);
  } finally {
    clean(dir, remote);
  }
});

// fewer-interventions F6: an untracked local folder blocks land; say what a person runs once (the guard blocks the agent).
test("untracked files: the refusal names the one-time .git/info/exclude command for a person", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: false });
  try {
    write(dir, "graphify-out/graph.json", "{}\n");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message m");
    assert.equal(r.status, 2, r.stdout);
    const exclude = path.join(sh(dir, "git rev-parse --absolute-git-dir").stdout.trim(), "info", "exclude");
    assert.ok(r.stdout.includes(`! printf '%s\\n' '/graphify-out/' >> '${exclude}'`), r.stdout);
    sh(dir, "git commit -qm m");
    const toMain = land(dir, "--to-main");
    assert.equal(toMain.status, 2, toMain.stdout);
    assert.match(toMain.stdout, /\.git\/info\/exclude/);
  } finally {
    clean(dir, remote);
  }
});

test("exclude hint: an untracked file inside a tracked folder is named exactly, odd names are quoted", () => {
  const { dir, remote } = project({ branchStrategy: "main", mainAutoCommit: false });
  try {
    commit(dir, { "src/app.txt": "a\n" }, "tracked folder");
    write(dir, "src/new.txt", "x\n");
    write(dir, "my out/f.txt", "x\n");
    write(dir, "한글.txt", "x\n");
    const r = land(dir, "--message m");
    assert.equal(r.status, 2, r.stdout);
    const line = r.stdout.split("\n").find((l) => l.includes(".git/info/exclude")) ?? "";
    assert.ok(line.includes("'/src/new.txt'"), line);
    assert.ok(!line.includes("'/src/'"), "a tracked folder is never hidden as a whole");
    assert.ok(line.includes("'/my out/'"), line);
    assert.ok(line.includes("'/한글.txt'"), line);
  } finally {
    clean(dir, remote);
  }
});
