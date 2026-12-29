import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { commit, fakeBin, sh, tempProject, verify, write } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

// gh stand-in: records its arguments; `pr view` finds nothing, `pr create` prints a URL.
const ghLog = () => path.join(tempDir("pmx-gh-"), "calls");
const ghStub = (log) => `echo "$@" >> ${log}\ncase "$1 $2" in "pr view") exit 1;; "pr create") echo https://github.com/o/r/pull/7;; esac`;

function project(cfg) {
  const dir = tempProject({ "workflow.config.json": JSON.stringify(cfg), "TASKS.md": "# Tasks\n\n## Planned\n\n## In Progress\n\n## Completed\n" });
  const remote = tempDir("pmx-remote-");
  sh(remote, "git init -q --bare");
  sh(dir, `git remote add origin ${remote} && git push -q origin main 2>/dev/null; git update-ref refs/heads/main HEAD~0 2>/dev/null; true`);
  return { dir, remote };
}
const land = (dir, args, log) => sh(dir, `scripts/land ${args}`, { PATH: fakeBin({ gh: ghStub(log ?? "/dev/null") }), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" });
const rev = (dir, ref) => sh(dir, `git rev-parse ${ref}`).stdout.trim();
const clean = (...dirs) => dirs.forEach((d) => rmSync(d, { recursive: true, force: true }));
// The AI commits on the feature branch; merging stays with a person (git-modes custom).
const COMMITS = { git: { mode: "custom", mergeInto: "main", needPR: false, autoCommit: true, autoPush: false } };
const refs = (remote) => sh(remote, "git for-each-ref --format='%(refname) %(objectname)'").stdout;
const count = (dir) => sh(dir, "git rev-list --count --all").stdout.trim();

test("autoCommit on, no pull request: VERIFIED makes a commit; main waits for the merge command a person runs", () => {
  const { dir, remote } = project(COMMITS);
  try {
    const mainBefore = rev(dir, "main");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message 'feat: add feature'");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(sh(dir, "git log -1 --format=%s").stdout, /feat: add feature/);
    assert.equal(rev(dir, "main"), mainBefore, "land never moves main");
    assert.notEqual(rev(dir, "HEAD"), mainBefore);
    assert.match(r.stdout, /git switch main && git merge --ff-only feat && git push origin main/);
  } finally {
    clean(dir, remote);
  }
});

// real-use F12: git commit failed and land showed only stderr (the hook's gitleaks "no leaks found"); git's own reason,
// printed on stdout, was lost. A git stand-in fails the commit the same way and passes everything else to git.
test("autoCommit on: a failing git commit shows git's stdout reason too", () => {
  const { dir, remote } = project(COMMITS);
  try {
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const real = sh(dir, "command -v git").stdout.trim();
    const gitStub = `if [ "$1" = commit ]; then echo 'INF no leaks found' >&2; echo 'nothing to commit, working tree clean'; exit 1; fi\nexec ${real} "$@"`;
    const r = sh(dir, "scripts/land --message 'feat: add feature'", { PATH: fakeBin({ gh: ghStub("/dev/null"), git: gitStub }), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /land: git commit failed/);
    assert.match(r.stdout, /nothing to commit, working tree clean/);
  } finally {
    clean(dir, remote);
  }
});

test("autoCommit on: a failing verify makes no commit and leaves main alone", () => {
  const { dir, remote } = project(COMMITS);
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

// git-modes success criterion 1: with the default settings the AI makes no commit and no push.
for (const [name, cfg] of [["no git block", {}], ["fast", { git: { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false } }]]) {
  test(`default settings (${name}): land commits and pushes nothing and prints the commands for a person`, () => {
    const { dir, remote } = project(cfg);
    try {
      const before = { count: count(dir), head: rev(dir, "HEAD"), main: rev(dir, "main"), remote: refs(remote) };
      commit(dir, { "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-1 add -> verify: scripts/verify -> feature: add -> commit: feat: add feature\n\n## Completed\n" }, "task");
      before.count = count(dir);
      before.head = rev(dir, "HEAD");
      write(dir, "product/features/add/acceptance.json", JSON.stringify({ feature: "add", kind: "bug", items: [{ id: "a1", description: "d", steps: ["s"], verify: "test -f feature.txt" }] }));
      write(dir, "src/add.test.mjs", "// test\n");
      assert.equal(verify(dir).status, 1, "red: the test fails before the implementation (and verify records it)");
      write(dir, "feature.txt", "x\n");
      sh(dir, "git add feature.txt");
      const r = land(dir, "");
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.equal(count(dir), before.count, "no commit");
      assert.equal(rev(dir, "HEAD"), before.head);
      assert.equal(rev(dir, "main"), before.main);
      assert.equal(refs(remote), before.remote, "no push");
      assert.match(r.stdout, /The AI does not commit/);
      assert.match(r.stdout, /git add -- product\/features\/add\/acceptance\.json src\/add\.test\.mjs && git commit -m 'test: add acceptance criteria'/);
      assert.match(r.stdout, /git add -- TASKS\.md feature\.txt && git commit -m 'feat: add feature'|git add -- feature\.txt && git commit -m 'feat: add feature'/);
      assert.match(r.stdout, /git switch main && git merge --ff-only feat/);
    } finally {
      clean(dir, remote);
    }
  });
}

// The commands land prints, run as given, make commits that pass CI's commit-based red check (no .pmaster/state there).
test("end to end: running the printed commits, then verify without the red record (as CI), is VERIFIED", () => {
  const { dir, remote } = project({});
  try {
    const FEAT = "product/features/add/acceptance.json";
    write(dir, FEAT, JSON.stringify({ feature: "add", kind: "bug", items: [{ id: "a1", description: "d", steps: ["s"], verify: "test -f feature.txt" }] }));
    write(dir, "src/add.test.mjs", "// test\n");
    assert.equal(verify(dir).status, 1, "red run");
    write(dir, "feature.txt", "x\n");
    const r = land(dir, "--message 'fix: add'");
    assert.equal(r.status, 0, r.stdout);
    const commits = r.stdout.split("\n").filter((l) => /^  git add -- .* && git commit -m /.test(l));
    assert.equal(commits.length, 2, r.stdout);
    for (const c of commits) assert.equal(sh(dir, c.trim()).status, 0, c);
    assert.match(sh(dir, "git log --format=%s -2").stdout, /fix: add\ntest: add acceptance criteria/);
    assert.equal(sh(dir, "git status --porcelain").stdout, "");
    rmSync(path.join(dir, ".pmaster"), { recursive: true, force: true });
    const ci = verify(dir);
    assert.equal(ci.status, 0, ci.stdout);
    assert.match(ci.stdout, /1 red checks/);
  } finally {
    clean(dir, remote);
  }
});

test("the red commit takes every test-side file (spec files, test resources, fixtures); --root paths are relative to it", () => {
  const { dir, remote } = project({});
  try {
    const sub = "examples/app";
    commit(dir, { [`${sub}/TASKS.md`]: "# Tasks\n\n## In Progress\n\n## Completed\n", [`${sub}/package.json`]: JSON.stringify({ private: true, scripts: {} }) }, "sub");
    sh(dir, "git update-ref refs/heads/main HEAD");
    const files = [`${sub}/product/features/add/acceptance.json`, `${sub}/web/add.spec.ts`, `${sub}/src/test/resources/expected.json`, `${sub}/fixtures/a.txt`];
    write(dir, files[0], JSON.stringify({ feature: "add", kind: "bug", items: [{ id: "a1", description: "d", steps: ["s"], verify: "test -f impl.txt" }] }));
    for (const f of files.slice(1)) write(dir, f, "t\n");
    assert.equal(verify(dir, `--root ${sub}`).status, 1, "red run");
    write(dir, `${sub}/impl.txt`, "x\n");
    const r = land(dir, `--root ${sub} --message 'fix: add'`);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /A person runs in \S*examples\/app:/);
    assert.match(r.stdout, /git add -- fixtures\/a\.txt product\/features\/add\/acceptance\.json src\/test\/resources\/expected\.json web\/add\.spec\.ts && git commit -m 'test: add acceptance criteria'/);
    assert.match(r.stdout, /git add -- impl\.txt && git commit -m 'fix: add'/);
  } finally {
    clean(dir, remote);
  }
});

test("default settings: a failing verify prints no commands", () => {
  const { dir, remote } = project({});
  try {
    write(dir, "package.json", JSON.stringify({ private: true, scripts: { "test:scripts": 'node -e "process.exit(1)"', "check:config": "true", "check:docs": "true" } }));
    const r = land(dir, "--message 'feat: broken'");
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /not ready/);
    assert.doesNotMatch(r.stdout, /git commit -m/);
  } finally {
    clean(dir, remote);
  }
});

// git-modes success criterion 3: team prints the pull request command to dev.
test("team: prints the push and the pull request to dev, pushes nothing, and writes the PR body", () => {
  const { dir, remote } = project({ git: { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false } });
  const log = ghLog();
  try {
    sh(dir, "git branch dev main && git switch -q main && git branch -D feat -q && git switch -qc feat/7-thing");
    const before = refs(remote);
    write(dir, "feature.txt", "x\n");
    const r = land(dir, "--message 'feat: thing'", log);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /git push -u origin feat\/7-thing && gh pr create --base dev --head feat\/7-thing --title 'feat: thing' --body-file \S*pr-body\.md/);
    assert.equal(refs(remote), before, "no push");
    assert.throws(() => readFileSync(log, "utf8"), "gh was not called");
    const body = r.stdout.match(/--body-file (\S+)/)[1];
    assert.match(readFileSync(path.join(dir, body), "utf8"), /verify: \*\*VERIFIED\*\*/);
  } finally {
    clean(dir, remote, path.dirname(log));
  }
});

test("--to-main and --open-pr are gone and say what replaced them", () => {
  const { dir, remote } = project({});
  try {
    const main = rev(dir, "main");
    for (const flag of ["--to-main", "--open-pr"]) {
      const r = land(dir, flag);
      assert.equal(r.status, 2, r.stdout);
      assert.match(r.stdout, /were removed \(git-modes\)/);
    }
    assert.equal(rev(dir, "main"), main);
  } finally {
    clean(dir, remote);
  }
});

test("dev + PR + autoCommit + autoPush: pushes the feature branch and opens a PR to dev with the results; never merges", () => {
  const { dir, remote } = project({ git: { mode: "custom", mergeInto: "dev", needPR: true, autoCommit: true, autoPush: true } });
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
  const { dir, remote } = project(COMMITS);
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
  const { dir, remote } = project(COMMITS);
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

// T-151: with git.autoCommit false nothing is staged, so the task is read from the files as they are, not from the index.
const taskFile = (planned, inProgress, done) => `# Tasks\n\n## Planned\n${planned}\n\n## In Progress\n${inProgress}\n\n## Completed\n${done}\n`;
const EARLIER = "- [x] T-1 earlier work -> verify: true -> commit: feat: earlier work";
const WORK = "- [ ] T-2 add feature -> verify: true -> commit: feat: add feature";
const LATER = "- [ ] T-3 found on the way -> verify: true -> commit: fix: found on the way";
const DONE = `${WORK.replace("[ ]", "[x]")}\n${EARLIER}`;
const landWith = (cfg, before, after, { stage = false } = {}) => {
  const { dir, remote } = project(cfg);
  try {
    commit(dir, { "TASKS.md": before }, "task");
    write(dir, "TASKS.md", after);
    write(dir, "feature.txt", "x\n");
    if (stage) sh(dir, "git add TASKS.md feature.txt");
    return { ...land(dir, ""), subject: sh(dir, "git log -1 --format=%s").stdout.trim() };
  } finally {
    clean(dir, remote);
  }
};

for (const needPR of [false, true]) {
  test(`finished-task-message: autoCommit off, needPR ${needPR}: the printed commands have the message of the task just moved to Completed`, () => {
    const r = landWith({ git: { mode: "custom", mergeInto: "main", needPR, autoCommit: false, autoPush: false } }, taskFile("", WORK, EARLIER), taskFile("", "", DONE));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /git add -- TASKS\.md feature\.txt && git commit -m 'feat: add feature'/);
    if (needPR) assert.match(r.stdout, /gh pr create .* --title 'feat: add feature'/);
    assert.doesNotMatch(r.stdout, /<commit message>|no commit message found/);
    assert.equal(r.subject, "task", "nothing is committed");
  });
}

test("finished-with-follow-up: autoCommit off: a follow-up task written in the same change does not hide the message", () => {
  const r = landWith({}, taskFile("", WORK, EARLIER), taskFile(LATER, "", DONE));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /git commit -m 'feat: add feature'/);
});

test("finished-with-follow-up: autoCommit on: a follow-up task staged with the change does not hide the message", () => {
  const r = landWith(COMMITS, taskFile("", WORK, EARLIER), taskFile(LATER, "", DONE), { stage: true });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.subject, "feat: add feature");
});

// A wrong message is worse than none: only one task that this change finishes gives it.
for (const [name, before, after] of [
  ["only a new planned task", taskFile("", "", EARLIER), taskFile(LATER, "", EARLIER)],
  ["only an earlier completed task, reworded", taskFile("", "", EARLIER), taskFile("", "", EARLIER.replace("verify: true", "verify: npm test"))],
  ["two tasks finished at once", taskFile(LATER, WORK, EARLIER), taskFile("", "", `${LATER.replace("[ ]", "[x]")}\n${DONE}`)],
]) {
  test(`autoCommit off, no message is guessed: ${name}`, () => {
    const r = landWith({}, before, after);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /git commit -m '<commit message>'/);
    assert.match(r.stdout, /no commit message found/);
  });
}

test("autoCommit on, no message is guessed: a planned task staged with other work", () => {
  const r = landWith(COMMITS, taskFile("", "", EARLIER), taskFile(LATER, "", EARLIER), { stage: true });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stdout, /no commit message/);
  assert.equal(r.subject, "task", "nothing is committed");
});

// T-182: the number of the task in progress is also on the lines of tasks that depend on it, and T-2 is a part of T-20.
const NEXT = "- [ ] T-3 next step -> depends: T-2 -> verify: true -> commit: feat: next step";
const LONGER_NUMBER = "- [ ] T-20 other work -> verify: true -> commit: feat: other work";
for (const [name, planned] of [["a task that depends on it", NEXT], ["a task whose number starts with the same digits", LONGER_NUMBER]]) {
  const tasks = taskFile(planned, WORK, EARLIER);
  test(`in-progress-own-message: autoCommit off: ${name} is listed above, the printed commands have the message of the task in progress`, () => {
    const r = landWith({}, tasks, tasks);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /git commit -m 'feat: add feature'/);
  });
  test(`in-progress-own-message: autoCommit on: ${name} is listed above, the commit has the message of the task in progress`, () => {
    const r = landWith(COMMITS, tasks, tasks, { stage: true });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(r.subject, "feat: add feature");
  });
}

const NO_MESSAGE = taskFile(NEXT, WORK.replace(/ -> commit: .*/, ""), EARLIER);
test("in-progress-without-message: autoCommit off: the message of a task that depends on it is not used", () => {
  const r = landWith({}, NO_MESSAGE, NO_MESSAGE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /git commit -m '<commit message>'/);
  assert.match(r.stdout, /no commit message found/);
});
test("in-progress-without-message: autoCommit on: land refuses instead of using the message of a task that depends on it", () => {
  const r = landWith(COMMITS, NO_MESSAGE, NO_MESSAGE, { stage: true });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stdout, /no commit message/);
  assert.equal(r.subject, "task", "nothing is committed");
});

test("a removed assertion stops the landing even when verify passes", () => {
  const { dir, remote } = project(COMMITS);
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

test("nothing staged after a feature commit and a correction commit: lands without a message, the merge brings both", () => {
  const { dir, remote } = project(COMMITS);
  try {
    commit(dir, { "TASKS.md": completed, "feature.txt": "x\n" }, "feat: work");
    commit(dir, { "AGENTS.md": "- rule\n" }, "chore(correct): rule");
    const r = land(dir, "");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /verify: VERIFIED/);
    assert.match(r.stdout, /nothing to commit/);
    assert.match(r.stdout, /git merge --ff-only feat/);
    assert.match(sh(dir, "git log feat --format=%s -2").stdout, /chore\(correct\): rule\nfeat: work/);
  } finally {
    clean(dir, remote);
  }
});

test("PR to dev with nothing staged: the PR is titled with the last commit, not null", () => {
  const { dir, remote } = project({ git: { mode: "custom", mergeInto: "dev", needPR: true, autoCommit: true, autoPush: true } });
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
  const { dir, remote } = project(COMMITS);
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
  const { dir, remote } = project(COMMITS);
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

// fewer-interventions F1·F2, now git.needPR: main through a GitHub pull request.
test("main + needPR + autoPush: pushes the branch and opens a PR to main; main moves only by the merge", () => {
  const { dir, remote } = project({ git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true } });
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
    assert.equal(rev(dir, "main"), main, "main is not fast-forwarded");
    assert.doesNotMatch(sh(remote, "git log --format=%s main").stdout, /feat: thing/);
  } finally {
    clean(dir, remote, path.dirname(log));
  }
});

test("main + needPR without autoPush: commits, then prints the push and the PR command; nothing is pushed", () => {
  const { dir, remote } = project({ git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: false } });
  const log = ghLog();
  try {
    sh(dir, "git switch -q main && git branch -D feat -q && git switch -qc feat/10-thing");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message 'feat: thing'", log);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(sh(dir, "git log -1 --format=%s").stdout, /feat: thing/);
    assert.match(r.stdout, /git push -u origin feat\/10-thing && gh pr create --base main --head feat\/10-thing --title 'feat: thing' --body-file/);
    assert.doesNotMatch(sh(remote, "git branch --list").stdout, /feat\/10-thing/, "nothing pushed");
    assert.throws(() => readFileSync(log, "utf8"), "gh was not called");
    assert.match(r.stdout, /A person merges the pull request into main/);
    assert.match(readFileSync(path.join(dir, r.stdout.match(/--body-file (\S+)/)[1]), "utf8"), /commit|working tree/);
    assert.ok(r.stdout.includes("feat: thing"));
  } finally {
    clean(dir, remote, path.dirname(log));
  }
});

test("with nothing staged the PR is named after the work, not the progress commit pmx-run adds last", () => {
  const { dir, remote } = project({ git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true } });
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

test("dev without a pull request (custom): the merge command goes to dev", () => {
  const { dir, remote } = project({ git: { mode: "custom", mergeInto: "dev", needPR: false, autoCommit: false, autoPush: false } });
  try {
    const main = rev(dir, "main");
    write(dir, "feature.txt", "x\n");
    const r = land(dir, "--message 'feat: x'");
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /git switch dev && git merge --ff-only feat/);
    assert.equal(rev(dir, "main"), main);
  } finally {
    clean(dir, remote);
  }
});

// fewer-interventions F6: an untracked local folder blocks land; say what a person runs once (the guard blocks the agent).
test("untracked files: the refusal names the one-time .git/info/exclude command for a person", () => {
  const { dir, remote } = project(COMMITS);
  try {
    write(dir, "graphify-out/graph.json", "{}\n");
    write(dir, "feature.txt", "x\n");
    sh(dir, "git add feature.txt");
    const r = land(dir, "--message m");
    assert.equal(r.status, 2, r.stdout);
    const exclude = path.join(sh(dir, "git rev-parse --absolute-git-dir").stdout.trim(), "info", "exclude");
    assert.ok(r.stdout.includes(`! printf '%s\\n' '/graphify-out/' >> '${exclude}'`), r.stdout);
    sh(dir, "git commit -qm m");
    write(dir, "TASKS.md", "x\n");
    const suggest = land(dir, "--message m", undefined);
    assert.equal(suggest.status, 2, "autoCommit on still refuses the unstaged file");
    const off = project({});
    try {
      write(off.dir, "graphify-out/graph.json", "{}\n");
      const r2 = land(off.dir, "--message m");
      assert.equal(r2.status, 0, r2.stdout);
      assert.match(r2.stdout, /\.git\/info\/exclude/, "autoCommit off lists untracked files and the hide command");
    } finally {
      clean(off.dir, off.remote);
    }
  } finally {
    clean(dir, remote);
  }
});

test("exclude hint: an untracked file inside a tracked folder is named exactly, odd names are quoted", () => {
  const { dir, remote } = project(COMMITS);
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
