// tasks-md-conflict (T-132): when a task's branch conflicts with main only in TASKS.md and CHANGELOG.md, the runner resolves
// it by a narrow rule and compares the result with both changes; else the branch is as it was and the leader resolves it.
// Real git in temp repositories. The whole run, with two tasks, is in split-work-run.test.mjs (no-second-session).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_)/.test(k)) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tempDir("tmc-home-"), PMX_AUTO_WORK: tempDir("tmc-work-") });
const { Runner } = await import("../lib/auto/main.mjs");
const { readLines } = await import("../lib/auto/state.mjs");
const { addedProblem, mergeEntries, taskProblem } = await import("../lib/auto/record-conflict.mjs");

const TASKS = `# Tasks

## Planned

- [ ] T-1 first -> verify: a
- [ ] T-2 second -> verify: b
- [ ] T-3 third -> verify: c

## In Progress

Move a task here when it starts.

## Completed

- [x] T-0 zero -> verify: z
`;
const LOG = `# Changelog

## Unreleased

- Old entry.
  - Its detail.
`;
const row = (text, id) => text.split("\n").find((l) => l.includes(`] ${id} `));
const without = (text, id) => text.replace(`${row(text, id)}\n`, "");
const under = (text, heading, line) => text.replace(`## ${heading}\n\n`, `## ${heading}\n\n${line}\n`);
// As a leader does it: a line of its own and a blank one go to In Progress, and both go away again.
const started = (text, id) => without(text, id).replace("when it starts.\n", `when it starts.\n\n${row(text, id)}\n`);
const done = (text, id) => under(without(text, id).replace("starts.\n\n\n", "starts.\n\n"), "Completed", row(text, id).replace("[ ]", "[x]"));
const noted = (text, entry) => text.replace("## Unreleased\n\n", `## Unreleased\n\n${entry}`);

const oneBlank = (text) => text.replace(/\n{3,}/g, "\n\n"); // where the last task of a section went away

// A repository where main has the first files, with a branch task on it. put changes files (null: gone) and commits them.
function repository(files = { "TASKS.md": TASKS, "CHANGELOG.md": LOG, "code.txt": "code\n" }) {
  const dir = tempDir("tmc-repo-");
  const g = (...a) => {
    const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  g("init", "-q", "-b", "main");
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  const put = (change, message = "work") => {
    for (const [f, text] of Object.entries(change)) {
      if (text === null) rmSync(path.join(dir, f));
      else writeFileSync(path.join(dir, f), text);
    }
    g("add", "-A");
    g("commit", "-qm", message);
    return g("rev-parse", "HEAD");
  };
  put(files, "first");
  g("branch", "task");
  return { dir, g, put, read: (f) => readFileSync(path.join(dir, f), "utf8") };
}

// The runner brings the branch that is checked out in p onto main.
function bring(p, main, task = {}) {
  const before = p.g("rev-parse", "HEAD");
  const r = new Runner(p.dir, "resume");
  Object.assign(r, { run: { id: "r", lang: "en", tasks: [] }, runDir: tempDir("tmc-run-") });
  const rb = r.rebase({ id: "T-1", ...task }, p.dir, main);
  return { ...p, rb, before, onMain: main, head: p.g("rev-parse", "HEAD"), events: (e) => readLines(path.join(r.runDir, "log.jsonl")).filter((x) => x.event === e) };
}

// main and the branch each change the first files, one commit after another. prepare: what else there is on the branch.
function rebased({ main, branch, files, prepare = () => {} }) {
  const p = repository(files);
  for (const change of [main].flat()) p.put(change, "main");
  const onMain = p.g("rev-parse", "HEAD");
  p.g("switch", "-q", "task");
  for (const change of [branch].flat()) p.put(change);
  prepare(p);
  return bring(p, onMain);
}
const settled = (x) => {
  assert.equal(x.rb.conflict, false, JSON.stringify(x.events("rebase-conflict")));
  assert.equal(x.events("records-resolved").length, 1, "control: it conflicted");
  assert.equal(x.g("merge-base", x.onMain, "HEAD"), x.onMain, "it stands on main");
  assert.equal(x.g("status", "--porcelain", "-uno"), "");
  return x;
};
// why: what the log says of the reason.
const forLeader = (x, why, files = ["TASKS.md"]) => {
  assert.equal(x.rb.conflict, true);
  assert.deepEqual(x.rb.files, files);
  assert.match(x.rb.command, /^git rebase /);
  assert.equal(x.head, x.before, "the branch is as it was");
  assert.equal(x.g("rev-parse", "--abbrev-ref", "HEAD"), "task");
  assert.equal(x.g("status", "--porcelain", "-uno"), "");
  assert.equal(existsSync(path.join(x.dir, ".git", "rebase-merge")), false, "no rebase is left standing");
  assert.match(x.events("rebase-conflict").at(-1).why, why);
  assert.deepEqual(x.events("records-resolved"), []);
};

// ---------- TASKS.md ----------

test("task-lines: both sides finish their own task, and the branch's goes on top", () => {
  const x = settled(rebased({ main: { "TASKS.md": done(TASKS, "T-2") }, branch: { "TASKS.md": done(TASKS, "T-1") } }));
  assert.equal(x.read("TASKS.md"), `# Tasks

## Planned

- [ ] T-3 third -> verify: c

## In Progress

Move a task here when it starts.

## Completed

- [x] T-1 first -> verify: a
- [x] T-2 second -> verify: b
- [x] T-0 zero -> verify: z
`);
  const [{ task, main, before, head, files, tasks }] = x.events("records-resolved");
  assert.deepEqual({ task, main, before, head, files, tasks }, { task: "T-1", main: x.onMain, before: x.before, head: x.head, files: ["TASKS.md"], tasks: ["T-1"] });
});

test("task-lines: a commit that starts the task and one that finishes it are both resolved, blank lines and all", () => {
  const begun = started(TASKS, "T-1");
  const main = started(done(TASKS, "T-2"), "T-3");
  const x = settled(rebased({ main: { "TASKS.md": main }, branch: [{ "TASKS.md": begun }, { "code.txt": "new\n" }, { "TASKS.md": done(begun, "T-1") }] }));
  assert.equal(x.g("rev-list", "--count", `${x.onMain}..HEAD`), "3");
  assert.match(x.g("show", "HEAD~2:TASKS.md"), /when it starts\.\n\n- \[ \] T-1 .*\n- \[ \] T-3 .*\n\n## Completed\n/, "the section had no task on the branch");
  assert.equal(x.read("TASKS.md"), oneBlank(done(main, "T-1")));
});

test("task-lines: a new task and a changed open one come along, beside what main added and changed", () => {
  const branch = done(TASKS, "T-1").replace("- [ ] T-3 third", "- [ ] T-3 third, with more").replace("-> verify: c\n", "-> verify: c\n- [ ] T-8 left over -> verify: h\n");
  const main = done(TASKS, "T-2").replace("-> verify: c\n", "-> verify: c\n- [ ] T-7 other -> verify: g\n");
  const lines = settled(rebased({ main: { "TASKS.md": main }, branch: { "TASKS.md": branch } })).read("TASKS.md").split("\n").filter((l) => /^(##|- )/.test(l));
  assert.deepEqual(lines, ["## Planned", "- [ ] T-3 third, with more -> verify: c", "- [ ] T-8 left over -> verify: h", "- [ ] T-7 other -> verify: g", "## In Progress", "## Completed", "- [x] T-1 first -> verify: a", "- [x] T-2 second -> verify: b", "- [x] T-0 zero -> verify: z"]);
});

test("task-lines: a new task stays in its section when main moved the line above it, and never parts a line from its details", () => {
  const files = { "TASKS.md": TASKS.replace("-> verify: b\n", "-> verify: b\n  its detail\n") };
  const branch = files["TASKS.md"].replace("-> verify: c\n", "-> verify: c\n- [ ] T-8 left over -> verify: h\n");
  const x = settled(rebased({ files, main: { "TASKS.md": done(files["TASKS.md"], "T-3") }, branch: { "TASKS.md": branch } }));
  assert.match(x.read("TASKS.md"), /T-2 second -> verify: b\n {2}its detail\n- \[ \] T-8 left over -> verify: h\n\n## In Progress/);
});

const planned = (...ids) => ids.map((id) => `${row(TASKS, id)}\n`).join("");
for (const [name, branch, why, main = done(TASKS, "T-2")] of [
  ["a heading changed", done(TASKS, "T-1").replace("## Completed", "## Done"), /more than numbered task lines/],
  ["the text changed", done(TASKS, "T-1").replace("Move a task", "Put a task"), /more than numbered task lines/],
  ["a line without a number is new", under(done(TASKS, "T-1"), "Completed", "- [x] no number"), /more than numbered task lines/],
  ["the order of other lines changed", done(TASKS, "T-1").replace(planned("T-2", "T-3"), planned("T-3", "T-2")), /more than numbered task lines/],
  ["a task line is gone", without(done(TASKS, "T-1"), "T-3"), /took a task line out/],
  ["a number is there twice", under(done(TASKS, "T-1"), "Completed", "- [x] T-0 again -> verify: z"), /on two lines/],
  ["main changed the same task", done(TASKS, "T-1"), /main changed the same task: T-1/, done(TASKS.replace("T-1 first", "T-1 first of all"), "T-2")],
  ["both added the same new number", under(done(TASKS, "T-1"), "Completed", "- [x] T-9 mine -> verify: i"), /main changed the same task: T-9/, under(done(TASKS, "T-2"), "Completed", "- [x] T-9 theirs -> verify: i")],
  ["main has no such section", done(TASKS, "T-1"), /no section for T-1/, done(TASKS, "T-2").replace("## Completed", "## Done")],
]) test(`task-lines: it is left to the leader when ${name}`, () => {
  assert.notDeepEqual([main, branch], [done(TASKS, "T-2"), done(TASKS, "T-1")], "control: these two are resolved");
  forLeader(rebased({ main: { "TASKS.md": main }, branch: { "TASKS.md": branch } }), why);
});

// ---------- CHANGELOG.md ----------

test("changelog-lines: the entries of both sides stay in one piece each, also with the same line in both", () => {
  const [ours, theirs] = ["Main's", "The branch's"].map((s) => `- ${s} entry.\n  - The same line.\n  - ${s} detail.\n`);
  const older = noted(LOG, "- Main's older.\n");
  const x = settled(rebased({ main: [{ "CHANGELOG.md": older }, { "CHANGELOG.md": noted(older, ours) }], branch: { "CHANGELOG.md": noted(LOG, theirs) } }));
  assert.equal(x.read("CHANGELOG.md"), noted(LOG, `${theirs}${ours}- Main's older.\n`));
  assert.deepEqual(x.events("records-resolved").map((e) => [e.files, e.tasks]), [[["CHANGELOG.md"], []]]);
});

for (const [name, branch, why, main = noted(LOG, "- Main's entry.\n")] of [
  ["changed an entry", noted(LOG, "- Mine.\n").replace("- Old entry.", "- Old entry, changed."), /did not only add/],
  ["took an entry out", noted(LOG, "- Mine.\n").replace("- Old entry.\n  - Its detail.\n", ""), /did not only add/],
  ["added a detail to an entry", `${LOG}  - One more.\n`, /more than new entries/, `${LOG}- Main's entry.\n`],
]) test(`changelog-lines: it is left to the leader when the branch ${name}`, () => {
  forLeader(rebased({ main: { "CHANGELOG.md": main }, branch: { "CHANGELOG.md": branch } }), why, ["CHANGELOG.md"]);
});

test("changelog-lines: it is left to the leader when main made a release, so that nothing gets into a version that is out", () => {
  for (const release of ["## 2.0.0 (2026-12-30)\n\n", "- Main's entry.\n\n## 2.0.0 (2026-12-30)\n\n"])
    forLeader(rebased({ main: { "CHANGELOG.md": noted(LOG, release) }, branch: { "CHANGELOG.md": noted(LOG, "- Mine.\n") } }), /more than new entries/, ["CHANGELOG.md"]);
});

test("changelog-lines: a heading is one however it is written, and an entry may speak of a number with #", () => {
  const onMain = noted(LOG, "- Main's entry.\n");
  for (const heading of ["  ## 2.0.0", "   # 2.0.0", "\t## 2.0.0", "- ## 2.0.0", "2.0.0\n-----", "  2.0.0\n  =====", "<h2>2.0.0</h2>", "2.0.0"]) {
    const released = noted(LOG, `- An entry.\n\n${heading}\n\n`);
    assert.match(mergeEntries(LOG, onMain, released).problem ?? "", /more than new entries/, `the branch: ${heading}`);
    assert.match(mergeEntries(LOG, released, onMain).problem ?? "", /more than new entries/, `main: ${heading}`);
  }
  assert.equal(mergeEntries(LOG, onMain, noted(LOG, "- #246 is fixed.\n  #247 too.\n")).problem, undefined);
});

// ---------- the check ----------

test("checked-apart: a TASKS.md that is not both changes together is refused, whatever made it", () => {
  const base = TASKS.replace("-> verify: c\n", "-> verify: c\n  detail of T-3\n");
  const [main, branch] = [done(base, "T-2"), done(base, "T-1")];
  const good = done(main, "T-1");
  const check = (result) => taskProblem({ base, main, branch, result });
  assert.deepEqual(check(good), { ids: ["T-1"] });
  for (const [name, result] of Object.entries({
    "a line of main is gone": without(good, "T-3"),
    "a line of main is the old one": good.replace("- [x] T-2", "- [ ] T-2"),
    "a text of main is gone": good.replace("Move a task here when it starts.\n", ""),
    "main's lines are in another order": good.replace(/(- \[x\] T-2 .*\n)(- \[x\] T-0 .*\n)/, "$2$1"),
    "the branch's line is gone": without(good, "T-1"),
    "the branch's line is the old one": main,
    "the branch's line is in another section": under(without(good, "T-1"), "Planned", row(good, "T-1")),
    "the branch's line is there twice": under(good, "Completed", row(good, "T-1")),
    "a line of nobody": under(good, "Planned", "- [ ] T-5 nobody -> verify: x"),
  })) {
    assert.notEqual(result, good, `control: ${name}`);
    assert.ok(check(result).problem, name);
  }
});

test("checked-apart: a new line between a task and its details is refused", () => {
  const base = TASKS.replace("-> verify: b\n", "-> verify: b\n  detail of T-2\n");
  const [T8, main] = ["- [ ] T-8 new -> verify: h", done(base, "T-3")];
  const branch = base.replace("-> verify: c\n", `-> verify: c\n${T8}\n`);
  const check = (result) => taskProblem({ base, main, branch, result }).problem;
  assert.equal(check(main.replace("  detail of T-2\n", `  detail of T-2\n${T8}\n`)), undefined);
  assert.match(check(main.replace("  detail of T-2\n", `${T8}\n  detail of T-2\n`)), /other lines/);
  const changed = (text) => text.replace("T-2 second", "T-2 second, with more");
  const own = (result) => taskProblem({ base, main, branch: changed(base), result }).problem;
  assert.equal(own(changed(main)), undefined, "its own details may stay under a line that changed");
  assert.match(own(changed(main).replace(/(- \[ \] T-2 .*\n)( {2}detail of T-2\n)/, "$2$1")), /other lines/);
});

test("checked-apart: a CHANGELOG.md that lacks a line, has one too many or mixes entries is refused", () => {
  const [ours, theirs] = ["- Main's.\n  - Same.\n", "- Mine.\n  - Same.\n"];
  const check = (result) => addedProblem({ base: LOG, main: noted(LOG, ours), branch: noted(LOG, theirs), result }).problem;
  assert.equal(check(noted(LOG, theirs + ours)), undefined);
  for (const entries of [ours, theirs, "- Mine.\n- Main's.\n  - Same.\n", "- Mine.\n- Main's.\n  - Same.\n  - Same.\n", `${theirs}${ours}- More.\n`, `${theirs}${theirs}${ours}`]) assert.ok(check(noted(LOG, entries)), entries);
  assert.ok(check(noted(LOG, theirs + ours).replace("- Old entry.\n", "")));
});

test("checked-apart: a branch on top of another task's commits is compared from where its own begin", () => {
  const first = done(TASKS, "T-2");
  const p = repository();
  p.g("switch", "-q", "task");
  const on = p.put({ "TASKS.md": first, "code.txt": "of T-2\n" });
  p.put({ "TASKS.md": done(first, "T-1") });
  p.g("switch", "-q", "main");
  // The other task was squashed on main, with one more change to its line, and then a third task was finished.
  const other = first.replace("T-2 second", "T-2 second, reviewed");
  p.put({ "TASKS.md": other, "code.txt": "of T-2, reviewed\n" });
  const main = p.put({ "TASKS.md": done(other, "T-3") });
  p.g("switch", "-q", "task");
  const x = settled(bring(p, main, { from: { on } }));
  assert.equal(x.read("TASKS.md"), oneBlank(done(done(other, "T-3"), "T-1")));
});

// ---------- else ----------

test("else-leader: another file conflicts too, in the same commit or in a later one", () => {
  const main = { "TASKS.md": done(TASKS, "T-2"), "code.txt": "main's\n" };
  const records = { "TASKS.md": done(TASKS, "T-1") };
  for (const branch of [{ ...records, "code.txt": "mine\n" }, [records, { "code.txt": "mine\n" }]])
    forLeader(rebased({ main, branch }), /^other files conflict too: code\.txt$/, ["TASKS.md", "code.txt"]);
});

test("else-leader: a result that the check refuses is taken back, though the rebase was over", () => {
  const titled = TASKS.replace("# Tasks\n", "# All tasks\n"); // git itself brings this one over
  forLeader(rebased({ main: { "TASKS.md": done(TASKS, "T-2") }, branch: [{ "TASKS.md": titled }, { "TASKS.md": done(titled, "T-1") }] }), /checked afterwards/);
});

test("else-leader: one of the files is gone on one side, or a link, or the branch has a merge commit", () => {
  const main = { "CHANGELOG.md": noted(LOG, "- Main's entry.\n") };
  forLeader(rebased({ main, branch: { "CHANGELOG.md": null } }), /not a plain file on both sides/, ["CHANGELOG.md"]);
  const linked = rebased({ main, branch: { "code.txt": "mine\n" }, prepare: (p) => {
    rmSync(path.join(p.dir, "CHANGELOG.md"));
    symlinkSync("code.txt", path.join(p.dir, "CHANGELOG.md"));
    p.g("add", "-A");
    p.g("commit", "-qm", "link");
  } });
  assert.deepEqual([linked.rb.conflict, linked.head, linked.events("records-resolved")], [true, linked.before, []]);
  assert.equal(linked.read("code.txt"), "mine\n", "nothing was written through the link");
  forLeader(rebased({ main: { "TASKS.md": done(TASKS, "T-2") }, branch: { "TASKS.md": done(TASKS, "T-1") }, prepare: (p) => {
    p.g("switch", "-q", "-c", "side", "HEAD~1");
    p.put({ "side.txt": "side\n" });
    p.g("switch", "-q", "task");
    p.g("merge", "-q", "--no-ff", "-m", "merge", "side");
  } }), /merge commit/);
});

test("else-leader: files that are not committed stay, and get into no commit", () => {
  const main = { "TASKS.md": done(TASKS, "T-2"), "code.txt": "main's\n" };
  const branch = { "TASKS.md": done(TASKS, "T-1") };
  const leave = (files) => (p) => Object.entries(files).forEach(([f, text]) => writeFileSync(path.join(p.dir, f), text));
  const changed = rebased({ main, branch, prepare: leave({ "code.txt": "not committed\n", "new.txt": "new\n" }) });
  assert.deepEqual([changed.rb.conflict, changed.head, changed.read("code.txt"), changed.read("new.txt")], [true, changed.before, "not committed\n", "new\n"]);
  const refused = rebased({ main, branch: { ...branch, "code.txt": "mine\n" }, prepare: leave({ "new.txt": "new\n" }) });
  forLeader(refused, /code\.txt/, ["TASKS.md", "code.txt"]);
  const resolved = settled(rebased({ main, branch, prepare: leave({ "new.txt": "new\n" }) }));
  assert.equal(resolved.g("diff", "--name-only", resolved.onMain, "HEAD"), "TASKS.md");
  for (const x of [refused, resolved]) assert.equal(x.read("new.txt"), "new\n");
});

test("else-leader: a rebase that the leader left standing is undone, and none of the task's commits is lost", () => {
  for (const [name, leave] of Object.entries({
    "at the conflict": () => {},
    "with the conflict committed": (p) => p.put({ "code.txt": "both\n" }, "resolved"),
  })) {
    const p = repository();
    const first = p.put({ "code.txt": "main's\n" }, "main");
    p.g("switch", "-q", "task");
    p.put({ "one.txt": "1\n" });
    p.put({ "code.txt": "mine\n" });
    const tip = p.put({ "three.txt": "3\n" });
    assert.notEqual(spawnSync("git", ["rebase", "-q", first], { cwd: p.dir }).status, 0, "control: it stands at a conflict");
    leave(p);
    // main moves on, in a folder of its own.
    const other = path.join(tempDir("tmc-main-"), "wt");
    p.g("worktree", "add", "-q", other, "main");
    writeFileSync(path.join(other, "other.txt"), "other\n");
    p.g("-C", other, "add", "-A");
    p.g("-C", other, "commit", "-qm", "other");
    const x = bring(p, p.g("rev-parse", "main"));
    assert.notEqual(x.before, tip, `control: ${name}`);
    assert.equal(x.rb.conflict, true, name);
    assert.deepEqual([x.g("rev-parse", "HEAD"), x.g("rev-parse", "--abbrev-ref", "HEAD")], [tip, "task"], `${name}: all commits are there`);
    assert.equal(x.g("status", "--porcelain", "-uno"), "");
    assert.match(x.events("rebase-conflict").at(-1).why, /earlier rebase was not finished/);
  }
});

test("else-leader: the message of a commit that was resolved stays as it was, also lines that begin with #", () => {
  for (const message of ["feat: x\n\n#246 follows\n# heading\nbody", "#246 subject"]) {
    const p = repository();
    const main = p.put({ "TASKS.md": done(TASKS, "T-2") }, "main");
    p.g("switch", "-q", "task");
    p.put({ "TASKS.md": done(TASKS, "T-1") }, message);
    assert.equal(settled(bring(p, main)).g("log", "-1", "--format=%B"), message);
  }
});

test("else-leader: no editor is started, whoever set one", (t) => {
  const mark = path.join(tempDir("tmc-editor-"), "started");
  const editor = path.join(path.dirname(mark), "editor");
  writeFileSync(editor, `#!/bin/sh\ntouch "${mark}"\nexit 1\n`);
  chmodSync(editor, 0o755);
  process.env.GIT_EDITOR = editor;
  t.after(() => delete process.env.GIT_EDITOR);
  const x = settled(rebased({ main: { "TASKS.md": done(TASKS, "T-2") }, branch: { "TASKS.md": done(TASKS, "T-1") }, prepare: (p) => p.g("config", "core.editor", editor) }));
  assert.equal(x.g("log", "-1", "--format=%B"), "work", "the message is the commit's own");
  assert.equal(existsSync(mark), false);
});
