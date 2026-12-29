// local-tasks (T-235): the task list and the progress records live in a records folder on this computer, one for all
// worktrees of a repository. Every test works in temp repositories with PMX_RECORDS_HOME in a temp folder.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { tempDir } from "./temp-dir.mjs";
import { fakeBin, tempProject } from "./verify-helpers.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_|GIT_|CLAUDE|GITHUB_|CI$)/.test(k)) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tempDir("lt-auto-"), PMX_AUTO_WORK: tempDir("lt-work-"), PMX_AUTO_POLL_MS: "20", PMX_RECORDS_HOME: tempDir("lt-default-") });
const { repoKey, paths, readJson, setStop, stateDir, writeJson } = await import("../lib/auto/state.mjs");

const REPO = path.join(import.meta.dirname, "..", "..");
const script = (name) => path.join(REPO, "scripts", name);
const put = (dir, file, text, mode) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
  if (mode) chmodSync(path.join(dir, file), mode);
};
const read = (...p) => readFileSync(path.join(...p), "utf8");
const g = (cwd, ...a) => {
  const r = spawnSync("git", a, { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, "git " + a.join(" ") + ": " + r.stdout + r.stderr);
  return r.stdout.trim();
};
const run = (cwd, cmd, args = [], env = {}, input) => {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", input, env: { ...process.env, ...env } });
  return { code: r.status, out: `${r.error ?? ""}${r.stdout ?? ""}${r.stderr ?? ""}`, stdout: r.stdout ?? "" };
};
const ok = (r) => { assert.equal(r.code, 0, r.out); return r.out; };
const no = (r, why) => { assert.notEqual(r.code, 0, "not refused: " + r.out); assert.match(r.out, why); return r.out; };
const LINE = (title, more = "") => title + " -> files: src/ -> verify: scripts/verify -> commit: feat: " + title + more;
const section = (text, name) => (text.split(new RegExp("^## " + name + "$", "m"))[1] ?? "").split(/^## /m)[0];

// A project on a branch, with an empty list in its own records home.
function project({ config = {}, files = {}, connect = true, checks } = {}) {
  const home = tempDir("lt-home-");
  const root = tempProject({ "workflow.config.json": JSON.stringify({ design: "none", docsLanguage: "en", ...config }), ...files, ...(checks && { "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": checks, "check:config": "true", "check:docs": "true" } }) }) });
  const x = { home, root };
  x.env = { PMX_RECORDS_HOME: home, PATH: fakeBin(), PMX_AUTO_HOME: path.join(home, "..", path.basename(home) + "-auto") };
  x.task = (args, cwd = root, env = {}) => run(cwd, script("pmx-task"), args, { ...x.env, ...env });
  x.add = (title, more) => /T-\d+/.exec(ok(x.task(["add", LINE(title, more)])))[0];
  x.status = (cwd = root, env = {}) => run(cwd, script("pmx-status"), [], { ...x.env, ...env }).out;
  x.stop = (cwd = root, env = {}) => run(cwd, process.execPath, [script("lib/stop-hook.mjs")], { ...x.env, CLAUDE_PROJECT_DIR: cwd, ...env }, JSON.stringify({ cwd, session_id: "s" }));
  x.verify = (cwd = root, env = {}) => run(cwd, script("verify"), ["--root", "."], { ...x.env, ...env });
  x.folder = () => path.join(home, repoKey(root));
  x.list = () => read(x.folder(), "TASKS.md");
  x.tree = (branch) => { const dir = path.join(path.dirname(root), path.basename(root) + "-" + branch.replace(/\W/g, "-")); g(root, "worktree", "add", "-q", "-b", branch, dir, "main"); return dir; };
  if (connect) ok(x.task(["connect", "--new"]));
  return x;
}
const work = (dir, file, text = "x\n") => { put(dir, file, text); g(dir, "add", "-A"); g(dir, "commit", "-qm", "work " + file); };
const ready = (x, dir, id) => { ok(x.verify(dir)); ok(x.task(["ready", id], dir)); };
const evidence = (dir) => existsSync(path.join(dir, ".pmaster", "evidence"));

// ---------- one-list ----------
test("one-list 1: every worktree sees the tasks in progress in the others", () => {
  const x = project();
  const [a, b] = [x.add("alpha"), x.add("beta")];
  const [da, db] = [x.tree("task/a"), x.tree("task/b")];
  ok(x.task(["start", a], da));
  ok(x.task(["start", b], db));
  for (const dir of [x.root, da, db]) {
    const said = x.status(dir);
    assert.match(said, new RegExp(a + " alpha"));
    assert.match(said, new RegExp(b + " beta"));
  }
  const now = section(x.list(), "In Progress");
  assert.ok(now.includes(a) && now.includes(b), now);
  assert.match(now, /-> branch: task\/a\b/);
});

test("one-list 2: two tasks from start to merge touch no list and do not conflict", () => {
  const x = project();
  const made = ["a", "b"].map((n) => [x.add(n), x.tree("task/" + n), n]);
  for (const [id, dir] of made) ok(x.task(["start", id], dir));
  for (const [id, dir, n] of made) {
    ok(x.task(["note", "decision: " + n], dir));
    work(dir, n + ".js");
    ready(x, dir, id);
  }
  g(x.root, "switch", "-q", "main");
  for (const [, , n] of made) {
    assert.deepEqual(g(x.root, "diff", "--name-only", "main...task/" + n).split("\n"), [n + ".js"]);
    g(x.root, "merge", "-q", "--no-edit", "task/" + n);
  }
});

test("one-list 3: a sub-project keeps its own list", () => {
  const x = project({ files: { "sub/product/features/f/intent.md": "# f\n" } });
  const top = x.add("top");
  ok(x.task(["--root", "sub", "connect", "--new"]));
  ok(x.task(["--root", "sub", "add", LINE("inner")]));
  assert.ok(!x.list().includes("inner"));
  const sub = ok(x.task(["--root", "sub", "show"]));
  assert.match(sub, /inner/);
  assert.doesNotMatch(sub, new RegExp(top + " top"));
});

test("one-list 4: the records folder wins over an old TASKS.md left on a branch", () => {
  const x = project({ files: { "TASKS.md": "# Tasks\n\n## Planned\n\n- [ ] T-900 old -> verify: x\n\n## In Progress\n\n## Completed\n" } });
  x.add("fresh");
  const said = ok(x.task(["show"]));
  assert.match(said, /fresh/);
  assert.doesNotMatch(said, /T-900/);
  assert.doesNotMatch(x.status(), /T-900/);
});

// ---------- write-together ----------
const together = (x, code) => new Promise((resolve) => {
  const c = spawn("bash", ["-c", code], { cwd: x.root, env: { ...process.env, ...x.env, T: script("pmx-task") } });
  let out = "";
  for (const s of [c.stdout, c.stderr]) s.on("data", (d) => (out += d));
  c.on("close", (code) => resolve({ code, out }));
});

test("write-together 1: 8 writers add 20 tasks and 20 notes each; nothing is lost and no number is used twice", async () => {
  const x = project();
  ok(x.task(["start", x.add("mine", " -> feature: f")]));
  const all = await Promise.all(Array.from({ length: 8 }, (_, w) => together(x, "for i in $(seq 20); do \"$T\" add \"task " + w + "-$i -> verify: x\" && \"$T\" note \"decision: note " + w + "-$i\" || exit 1; done")));
  for (const r of all) ok(r);
  const lines = x.list().split("\n").filter((l) => / task \d-\d+ /.test(l));
  assert.equal(lines.length, 160);
  assert.equal(new Set(lines.map((l) => /T-\d+/.exec(l)[0])).size, 160);
  const notes = read(x.folder(), "features/f/progress.md").split("\n").filter((l) => /note \d-\d+$/.test(l));
  assert.equal(new Set(notes).size, 160);
});

test("write-together 2: a slow or failing local commit, or a writer that was killed, loses nothing", () => {
  const x = project();
  const git = spawnSync("bash", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
  for (const [title, body] of [["failed", "exit 1"], ["slow", "exec sleep 30"]]) {
    const bin = tempDir("lt-git-");
    put(bin, "git", "#!/bin/bash\nfor a; do [ \"$a\" = commit ] && { " + body + "; }; done\nexec " + git + " \"$@\"\n", 0o755);
    const r = x.task(["add", LINE(title)], x.root, { PATH: bin + ":" + x.env.PATH });
    assert.match(ok(r), /not (kept|committed)|undo/i, "told");
    assert.match(x.list(), new RegExp(" " + title + " "));
  }
  mkdirSync(path.join(x.folder(), "TASKS.md.lock"));
  spawnSync("touch", ["-t", "202001010000", path.join(x.folder(), "TASKS.md.lock")]);
  x.add("after");
  for (const t of ["failed", "slow", "after"]) assert.match(x.list(), new RegExp(" " + t + " "));
  assert.equal(g(x.folder(), "status", "--porcelain"), "", "the next write committed what was left");
});

test("write-together 3: a line without verify, with a line break or with a secret is refused with the reason", () => {
  const x = project();
  const before = x.list();
  no(x.task(["add", "no way to check it"]), /verify/);
  no(x.task(["add", LINE("one\n- [x] T-1 two")]), /line break/);
  no(x.task(["add", LINE("key ghp_" + "a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8")], x.root, { PATH: fakeBin({ gitleaks: "cat >/dev/null; exit 1" }) }), /secret/);
  assert.equal(x.list(), before);
});

test("write-together 4: every write can be undone, nothing leaves the computer, and others cannot read it", () => {
  const x = project();
  x.add("first");
  const one = x.list();
  x.add("second");
  assert.equal(g(x.folder(), "show", "HEAD~1:TASKS.md"), one.trim());
  assert.equal(g(x.folder(), "remote"), "");
  assert.equal(statSync(x.folder()).mode & 0o077, 0);
  assert.equal(statSync(path.join(x.folder(), "TASKS.md")).mode & 0o077, 0);
});

// ---------- own-task-only ----------
test("own-task-only 1: the stop check runs for the task of this branch only, and blocks until it passes", () => {
  const x = project({ checks: "exit 1" });
  const id = x.add("mine");
  const dir = x.tree("task/mine");
  ok(x.task(["start", id], dir));
  for (const d of [dir, x.root]) put(d, "scripts/a.mjs", "x\n"); // so the check runs
  assert.equal(x.stop().stdout, "");
  assert.ok(!evidence(x.root), "verify ran for another worktree's task");
  assert.match(x.stop(dir).stdout, /"decision":"block"/);
});

test("own-task-only 2: another branch in the same folder is only told; a renamed or detached branch keeps its task", () => {
  const x = project({ checks: "exit 1" });
  const id = x.add("mine");
  ok(x.task(["start", id]));
  put(x.root, "scripts/a.mjs", "x\n"); // so the check runs
  g(x.root, "switch", "-q", "main");
  const r = x.stop();
  assert.doesNotMatch(r.stdout, /"decision":"block"/);
  assert.match(x.status(), new RegExp(id));
  assert.ok(!evidence(x.root));
  g(x.root, "switch", "-q", "feat");
  g(x.root, "checkout", "-q", "--detach");
  assert.match(x.stop().stdout, /"decision":"block"/, "detached, as in a rebase");
  g(x.root, "switch", "-q", "feat");
  g(x.root, "branch", "-m", "task/renamed");
  assert.match(x.stop().stdout, /"decision":"block"/, "renamed");
  assert.match(x.list(), /-> branch: task\/renamed\b/);
});

test("own-task-only 3: no start on the base branch, and no ready without a passing run of this content", () => {
  const x = project();
  const id = x.add("mine");
  g(x.root, "switch", "-q", "main");
  no(x.task(["start", id]), /branch/);
  g(x.root, "switch", "-q", "feat");
  ok(x.task(["start", id]));
  work(x.root, "a.js");
  no(x.task(["ready", id]), /verify/);
  ok(x.verify());
  put(x.root, "a.js", "changed after it\n");
  no(x.task(["ready", id]), /verify/);
  ok(x.verify());
  ok(x.task(["ready", id]));
  assert.match(section(x.list(), "Waiting for Merge"), new RegExp(id));
});

test("own-task-only 4: another branch's task is left alone until its branch and folder are gone", () => {
  const x = project();
  const id = x.add("theirs");
  const dir = x.tree("task/theirs");
  ok(x.task(["start", id], dir));
  no(x.task(["ready", id]), /task\/theirs/);
  no(x.task(["back", id, "--why", "mine now"]), /task\/theirs/);
  g(x.root, "worktree", "remove", "--force", dir);
  no(x.task(["back", id, "--why", "the branch is still there"]), /task\/theirs/);
  g(x.root, "branch", "-D", "task/theirs");
  ok(x.task(["back", id, "--why", "gone"]));
  assert.match(section(x.list(), "Planned"), new RegExp(id));
});

// ---------- merge-states ----------
// GitHub knows one pull request, the JSON in $FAKE_PR (none: it does not answer).
const GH = "[ -s \"$FAKE_PR\" ] || exit 1; case \"$1 $2\" in \"pr list\") echo \"[$(cat \"$FAKE_PR\")]\";; \"pr view\") cat \"$FAKE_PR\";; *) exit 1;; esac";
function waiting({ commit = true, before } = {}) {
  const x = project({ config: { git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: false, autoPush: false } } });
  x.pr = path.join(x.home, "..", path.basename(x.home) + "-pr.json");
  Object.assign(x.env, { FAKE_PR: x.pr, PATH: fakeBin({ gh: GH }) });
  x.first = x.add("first");
  x.next = x.add("next", " -> depends: " + x.first);
  ok(x.task(["start", x.first]));
  if (commit) work(x.root, "a.js");
  else put(x.root, "a.js", "x\n");
  before?.(x);
  ready(x, x.root, x.first);
  x.other = x.tree("task/next");
  x.says = (o) => writeFileSync(x.pr, JSON.stringify({ number: 7, state: "MERGED", mergedAt: "2026-12-28T00:00:00Z", mergeCommit: { oid: g(x.root, "rev-parse", "main") }, headRefName: "feat", headRefOid: g(x.root, "rev-parse", "feat"), baseRefName: "main", isCrossRepository: false, ...o }));
  x.onto = (how) => {
    g(x.root, "switch", "-q", "main");
    if (how === "squash") { g(x.root, "merge", "-q", "--squash", "feat"); g(x.root, "commit", "-qm", "squashed (#7)"); }
    else if (how === "rebase") { work(x.root, "moved.js"); g(x.root, "cherry-pick", "main..feat"); }
    else g(x.root, "merge", "-q", "--no-ff", "--no-edit", "feat");
    g(x.root, "switch", "-q", "feat");
  };
  x.waits = (why) => { no(x.task(["start", x.next], x.other), why); assert.match(section(x.list(), "Waiting for Merge"), new RegExp(x.first)); };
  x.goes = () => { ok(x.task(["start", x.next], x.other)); assert.match(section(x.list(), "Completed"), new RegExp(x.first)); };
  return x;
}

test("merge-states 1: a task that needs one waiting for its merge does not start, and the status shows the waiting one", () => {
  const x = waiting();
  x.waits(new RegExp(x.first + "[^]*merge", "i"));
  assert.match(x.status(), new RegExp("(waiting|merge)[^]*" + x.first, "i"));
});

for (const how of ["merge", "squash", "rebase"]) test("merge-states 2: merged by GitHub (" + how + ") completes the task", () => {
  const x = waiting();
  x.onto(how);
  x.says({});
  x.goes();
});
test("merge-states 2: without a pull request the commit on the base completes it", () => {
  const x = waiting();
  x.onto("merge");
  x.goes();
});

test("merge-states 3: ready before the commit, or rebased after it, still completes; a branch without a commit never does", () => {
  const late = waiting({ commit: false });
  late.waits(/merge/i);
  g(late.root, "add", "-A");
  g(late.root, "commit", "-qm", "by a person");
  late.onto("merge");
  late.goes();
  const x = waiting();
  g(x.root, "switch", "-q", "main");
  work(x.root, "moved.js");
  g(x.root, "switch", "-q", "feat");
  g(x.root, "rebase", "-q", "main");
  x.onto("merge");
  x.goes();
});

test("merge-states 4: merged in part or elsewhere, closed, or no answer: it keeps waiting and says why", () => {
  const x = waiting();
  const old = g(x.root, "rev-parse", "feat");
  work(x.root, "b.js");
  x.says({ headRefOid: old });
  x.waits(/commit/i);
  x.says({ baseRefName: "dev" });
  x.waits(/dev/);
  x.says({ state: "CLOSED", mergedAt: null, mergeCommit: null });
  x.waits(/closed/i);
  rmSync(x.pr);
  x.waits(/GitHub/);
  const began = Date.now();
  x.env.PATH = fakeBin({ gh: "exec sleep 60" });
  x.waits(/GitHub/);
  assert.ok(Date.now() - began < 30_000, "a slow GitHub is cut");
});

test("merge-states 5: a person completes what nothing can confirm; a merge taken back is told and can go back", () => {
  const x = waiting();
  ok(x.task(["done", x.first, "squashed by hand"]));
  assert.match(section(x.list(), "Completed"), new RegExp(x.first));
  const y = waiting();
  y.onto("squash");
  y.says({});
  y.goes();
  g(y.root, "switch", "-q", "main");
  g(y.root, "revert", "--no-edit", "HEAD");
  assert.match(y.status(), new RegExp(y.first + "[^]*(revert|taken back)|(revert|taken back)[^]*" + y.first, "i"));
  ok(y.task(["back", y.first, "--why", "reverted"]));
  assert.match(section(y.list(), "Planned"), new RegExp(y.first));
});

test("merge-states 6: another task's merge, a deleted branch or a rebase without a commit never completes a task", () => {
  // stacked: the second task starts on the first one's commit and has none of its own
  const x = waiting();
  const own = x.add("stacked");
  g(x.root, "switch", "-qc", "task/stacked");
  ok(x.task(["start", own]));
  put(x.root, "loose.js", "x\n");
  ready(x, x.root, own);
  x.onto("merge");
  x.status();
  assert.match(section(x.list(), "Completed"), new RegExp(x.first));
  assert.match(section(x.list(), "Waiting for Merge"), new RegExp(own));
  // a deleted branch in the same folder is not a renamed one
  const y = waiting();
  g(y.root, "switch", "-qc", "task/later");
  g(y.root, "branch", "-qD", "feat");
  y.stop();
  assert.match(y.list(), new RegExp(y.first + "[^\\n]*-> branch: feat\\b"));
  // a rebase alone is no work
  const z = waiting({ commit: false });
  g(z.root, "stash", "-qu");
  g(z.root, "switch", "-q", "main");
  work(z.root, "moved.js");
  g(z.root, "switch", "-q", "feat");
  g(z.root, "rebase", "-q", "main");
  g(z.root, "stash", "pop", "-q");
  z.waits(/committed/);
  // a commit that a reset took off the branch is not merged with the base
  const w = waiting();
  g(w.root, "switch", "-q", "main");
  work(w.root, "moved.js");
  g(w.root, "switch", "-q", "feat");
  g(w.root, "reset", "-q", "--soft", "main");
  w.status();
  assert.match(section(w.list(), "Waiting for Merge"), new RegExp(w.first));
});

test("merge-states 8: a task taken up again on its branch still has the commits it made there", () => {
  const x = waiting();
  ok(x.task(["back", x.first, "--why", "one more look"]));
  ok(x.task(["back", x.first, "--why", "later"]));
  assert.match(section(x.list(), "Planned"), new RegExp(x.first));
  ok(x.task(["start", x.first]));
  ready(x, x.root, x.first);
  x.onto("merge");
  x.goes();
});

test("write-together 5: tests keep the records of their projects in their own temp folder", async () => {
  const { recordsHome } = await import("../lib/records.mjs");
  assert.ok(realpathSync(path.dirname(recordsHome())).startsWith(realpathSync(process.env.TMPDIR)), recordsHome());
});

test("own-task-only 5: a task whose branch was deleted can be given back when its folder is on another branch", () => {
  const x = project();
  const id = x.add("left");
  g(x.root, "switch", "-qc", "task/left");
  ok(x.task(["start", id]));
  g(x.root, "switch", "-q", "feat");
  no(x.task(["back", id, "--why", "the branch is still there"]), /task\/left/);
  g(x.root, "branch", "-qD", "task/left");
  ok(x.task(["back", id, "--why", "gone"]));
  assert.match(section(x.list(), "Planned"), new RegExp(id));
});

test("merge-states 7: a person completes a planned task whose pull request was merged after a run gave it back", () => {
  const x = project();
  const id = x.add("held");
  ok(x.task(["done", id, "merged by hand"]));
  assert.match(section(x.list(), "Completed"), new RegExp(id));
});

test("approvals-in-pr 5: two tasks of one feature write in turns, and each keeps its own approvals, also in a new feature", async () => {
  const x = project();
  const [a, b] = [x.add("a", " -> feature: f"), x.add("b", " -> feature: f")];
  const dir = x.tree("task/b");
  ok(x.task(["start", a]));
  ok(x.task(["note", "approved: intent and acceptance (3 items) by kim"]));
  ok(x.task(["start", b], dir));
  ok(x.task(["note", "approval: design f"]));
  ok(x.task(["note", "design: nothing to see"]));
  ok(x.task(["note", "decision: of b"], dir));
  ok(x.task(["note", "decision: of a"]));
  const { ownRecords } = await import("../lib/task-records.mjs");
  const text = read(x.folder(), "features/f/progress.md");
  assert.match(ownRecords(text, a), /approved: intent[^]*approval: design f[^]*of a/);
  assert.doesNotMatch(ownRecords(text, a), /of b/);
  assert.doesNotMatch(ownRecords(text, b), /design|of a/);
  ok(x.task(["set", a, "feature", "g"]));
  const moved = ownRecords(read(x.folder(), "features/g/progress.md"), a);
  assert.match(moved, /of a/);
  assert.doesNotMatch(moved, /approv|design/, "what was approved or left out for f does not hold for g");
  // given back and started again after the other task wrote: its approvals are still its own
  ok(x.task(["note", "approved: acceptance (bug, 1 items) by kim"], dir));
  ok(x.task(["back", b, "--why", "later"], dir));
  ok(x.task(["set", a, "feature", "f"]));
  ok(x.task(["note", "decision: a again"]));
  ok(x.task(["start", b], dir));
  assert.match(ownRecords(read(x.folder(), "features/f/progress.md"), b), /approved: acceptance[^]*\(continued\)/);
});

// ---------- auto-local ----------
// The real runner on a bare origin, with a fake gh that squashes and a fake reviewer that runs $FAKE/at-review.
function nightBin(fake) {
  const bin = tempDir("lt-night-");
  put(bin, "gh", String.raw`#!/bin/bash
for last; do :; done
O="git --git-dir=$FAKE/o.git -c user.name=p -c user.email=p@p"
check() { echo "{\"name\":\"$1\",\"status\":\"completed\",\"conclusion\":\"success\",\"completed_at\":\"2020-01-01T00:00:00Z\",\"details_url\":\"https://github.com/o/r/actions/runs/1/job/5\"}"; }
case "$*" in
  "auth status") echo "scopes: workflow" ;;
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view --json visibility"*) echo PRIVATE ;;
  "repo view"*) echo '{"nameWithOwner":"o/r","defaultBranchRef":{"name":"main"}}' ;;
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  *deployments*|*environments*) echo 0 ;;
  "pr create"*) n=$(($(ls "$FAKE" | grep -cE '^pr-[0-9]+$') + 1)); echo "$6" > "$FAKE/pr-$n"; printf '%s\n' "$@" > "$FAKE/body-$n"; echo "https://example.com/o/r/pull/$n" ;;
  *check-runs*) check "Verify (scripts/verify)"; check "Scan secrets" ;;
  "pr merge"*)
    tip=$($O rev-parse main); tree=$($O merge-tree --write-tree main "$last") || exit 1
    new=$($O commit-tree "$tree" -p "$tip" -m "pr $3"); $O update-ref refs/heads/main "$new"
    echo "{\"number\":$3,\"state\":\"MERGED\",\"mergedAt\":\"2026-12-28T00:00:00Z\",\"mergeCommit\":{\"oid\":\"$new\"},\"headRefOid\":\"$last\",\"baseRefName\":\"main\"}" > "$FAKE/pr-$3.json" ;;
  "pr view"*) if [ -f "$FAKE/pr-$3.json" ]; then cat "$FAKE/pr-$3.json"; elif [ -f "$FAKE/pr-$3" ]; then echo "{\"number\":$3,\"state\":\"OPEN\",\"baseRefName\":\"main\",\"headRefOid\":\"$($O rev-parse "refs/heads/$(cat "$FAKE/pr-$3")")\"}"; else exit 1; fi ;;
esac
exit 0
`, 0o755);
  put(bin, "claude", `#!/bin/bash
cat > /dev/null
if [[ "$PWD" == */review/* ]]; then echo x >> "$FAKE/reviews"; [ -f "$FAKE/at-review" ] && . "$FAKE/at-review"; fi
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'
`, 0o755);
  for (const f of ["caffeinate", "osascript"]) put(bin, f, "#!/bin/sh\nexit 0\n", 0o755);
  put(bin, "pmset", "#!/bin/sh\necho AC Power\n", 0o755);
  return bin;
}
function autoProject(lines) {
  const fake = tempDir("lt-fake-");
  g(fake, "init", "-q", "--bare", "-b", "main", "o.git");
  const root = path.join(fake, "project");
  g(fake, "clone", "-q", "o.git", root);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g(root, "config", k, v);
  g(root, "checkout", "-q", "-B", "main");
  put(root, "workflow.config.json", JSON.stringify({ docsLanguage: "en", git: { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false, autoMerge: true } }));
  put(root, ".gitignore", ".pmaster/\n");
  put(root, ".github/workflows/ci.yml", "jobs:\n  a:\n    name: Verify (scripts/verify)\n  b:\n    name: Scan secrets\n");
  put(root, "scripts/verify", "#!/bin/bash\necho 'verify: VERIFIED'\n", 0o755);
  for (const f of ["audit-run", "worktree-deps", "check-secrets"]) put(root, "scripts/" + f, "#!/bin/bash\necho\n", 0o755);
  g(root, "add", "-A");
  g(root, "commit", "-qm", "init");
  g(root, "push", "-q", "origin", "HEAD:refs/heads/main");
  g(root, "fetch", "-q", "origin");
  const home = tempDir("lt-home-");
  const x = { root, home, fake, order: [], prompts: [] };
  x.env = { PMX_RECORDS_HOME: home, PATH: nightBin(fake) + ":" + fakeBin(), FAKE: fake };
  x.task = (args, cwd = root) => run(cwd, script("pmx-task"), args, x.env);
  ok(x.task(["connect", "--new"]));
  x.ids = lines.map((l) => /T-\d+/.exec(ok(x.task(["add", typeof l === "function" ? l(x) : l])))[0]);
  x.list = () => read(home, repoKey(root), "TASKS.md");
  x.night = async (ids, leader, reviewers = "1") => {
    const { Runner } = await import("../lib/auto/main.mjs");
    const kept = { ...process.env };
    const log = console.log;
    Object.assign(process.env, x.env);
    const r = new Runner(root, "run");
    writeJson(r.p.approval, { by: "person", words: "w", reviewers, lang: "en", tasks: ids.map((id) => ({ id, title: id, why: "w" })) });
    r.leader = async (task, wt, prompt) => {
      x.order.push(task.id);
      x.prompts.push(prompt);
      Object.assign(task, { leaderBlocked: null, sessionId: "s" });
      if (x.order.length > 9) setStop(r.dir, "end of the test");
      else await leader({ task, wt, commit: (f) => { const slug = f.split(".")[0].toLowerCase(); work(wt, "product/features/" + slug + "/acceptance.json", JSON.stringify({ feature: slug, items: [1, 2, 3].map((n) => ({ id: "c" + n, description: "c" + n, steps: ["s"], verify: "test -f " + f })) })); work(wt, f, "line\n".repeat(20)); }, stop: () => setStop(r.dir, "person typed /pmx-auto stop"), block: (why) => { task.leaderBlocked = why; } });
      return { ok: true, text: "SUMMARY: s\nDONE" };
    };
    const late = setTimeout(() => setStop(r.dir, "end of the test"), 120_000);
    console.log = () => {};
    try {
      await r.start();
    } finally {
      clearTimeout(late);
      console.log = log;
      for (const k of Object.keys(process.env)) if (!(k in kept)) delete process.env[k];
      Object.assign(process.env, kept);
    }
    x.run = readJson(r.p.run);
    return x.run;
  };
  return x;
}
const V = " -> files: src/ -> verify: x";

test("auto-local 1: autonomous work follows the list in the records folder, a needed task first and only after its merge", async () => {
  const x = autoProject(["base" + V, "needs it -> depends: T-001" + V]);
  await x.night([x.ids[1], x.ids[0]], ({ task, wt, commit }) => {
    if (task.id === x.ids[1]) assert.ok(existsSync(path.join(wt, "T-001.js")), "started before the merge");
    commit(task.id + ".js");
  });
  assert.deepEqual(x.order, x.ids);
  const done = section(x.list(), "Completed");
  for (const id of x.ids) assert.match(done, new RegExp(id));
  assert.equal(g(x.root, "--git-dir=" + path.join(x.fake, "o.git"), "ls-tree", "-r", "--name-only", "main").split("\n").filter((f) => /TASKS|progress/.test(f)).length, 0);
  assert.match(read(x.fake, "body-1"), /<!-- pmaster:task -->/);
});

test("auto-local 2: a held or stopped task goes back to planned, and a person's decision is left out", async () => {
  const x = autoProject(["stuck" + V, "[decision] which way" + V, "after it -> depends: T-002" + V]);
  let during;
  await x.night([x.ids[0]], ({ block }) => { during = x.list(); block("cannot go on"); });
  assert.match(section(during, "In Progress"), new RegExp(x.ids[0]));
  assert.match(section(x.list(), "Planned"), new RegExp(x.ids[0]));
  const y = autoProject(["cut" + V]);
  await y.night(y.ids, ({ stop }) => stop());
  assert.match(section(y.list(), "Planned"), new RegExp(y.ids[0]));
  const { recordCopies } = await import("../lib/auto/order.mjs");
  const { personDecides } = await import("../lib/auto/person-decides.mjs");
  const before = process.env.PMX_RECORDS_HOME;
  process.env.PMX_RECORDS_HOME = x.home;
  try {
    const why = personDecides(recordCopies(x.root), x.ids.map((id) => ({ id, title: id })));
    assert.deepEqual(why.map((w) => w?.kind ?? null), [null, "decision", "behind"]);
  } finally {
    process.env.PMX_RECORDS_HOME = before;
  }
});

test("auto-local 3: a risky line in the records asks for a second reviewer, and what was decided is in the report", async () => {
  const reviews = async (risky) => {
    const x = autoProject(["coupon -> feature: coupon" + V]);
    await x.night(x.ids, ({ wt, commit }) => {
      ok(x.task(["note", "decision: coupons never expire"], wt));
      if (risky) ok(x.task(["note", "risky: it changes who may pay"], wt));
      commit("coupon.js");
    }, "default");
    const { buildReport } = await import("../lib/auto/report.mjs");
    assert.match(buildReport(x.run, { repo: "o/r", final: x.run.final }).body, /coupons never expire/);
    return read(x.fake, "reviews").trim().split("\n").length;
  };
  const plain = await reviews(false);
  assert.ok((await reviews(true)) > plain, "the risky change had no more reviewers than the plain one");
});

test("auto-local 5: a task that the list does not have gets a line, so its notes reach the report", async () => {
  const x = autoProject(["listed" + V]);
  await x.night(["ADD-1"], ({ wt, commit }) => {
    ok(x.task(["note", "decision: kept anyway"], wt));
    commit("a.js");
  });
  const { buildReport } = await import("../lib/auto/report.mjs");
  assert.match(buildReport(x.run, { repo: "o/r", final: x.run.final }).body, /kept anyway/);
  assert.match(section(x.list(), "Completed"), /T-002/);
});

test("auto-local 4: a reviewer reads the same list and cannot write it", async () => {
  const x = autoProject(["shared list" + V]);
  put(x.fake, "at-review", "T='" + script("pmx-task") + "'; \"$T\" show > \"$FAKE/seen\" 2>&1; \"$T\" add 'by a reviewer -> verify: x' > \"$FAKE/wrote\" 2>&1; echo $? >> \"$FAKE/wrote\"\n");
  await x.night(x.ids, ({ commit }) => commit("a.js"));
  assert.match(read(x.fake, "seen"), /shared list/);
  assert.doesNotMatch(read(x.fake, "wrote"), /\n0\n$/);
  assert.doesNotMatch(x.list(), /by a reviewer/);
});

// ---------- records-guard ----------
const guard = (x, tool_name, tool_input) => run(x.root, process.execPath, [script("lib/guard.mjs")], { ...x.env, CLAUDE_PROJECT_DIR: x.root, CLAUDECODE: "1" }, JSON.stringify({ hook_event_name: "PreToolUse", tool_name, tool_input, session_id: "s", cwd: x.root, permission_mode: "default" }));
const blocks = (r, what) => assert.equal(r.code, 2, "not blocked: " + what + r.out);

test("records-guard 1: file tools and shell commands cannot change the records, nor point the commands elsewhere", () => {
  const x = project();
  x.add("mine");
  const list = path.join(x.folder(), "TASKS.md");
  blocks(guard(x, "Edit", { file_path: list, old_string: "a", new_string: "b" }), "Edit");
  blocks(guard(x, "Write", { file_path: path.join(x.folder(), "features/f/progress.md"), content: "x" }), "Write");
  for (const c of ["echo x >> " + list, "rm -rf " + x.folder(), "mv " + list + " /tmp/x", "sed -i '' s/a/b/ " + list, "cp /tmp/x " + list]) blocks(guard(x, "Bash", { command: c }), c);
  for (const v of ["PMX_RECORDS_HOME", "PMX_AUTO_MAIN", "HOME", "GIT_DIR"]) for (const c of ["pmx-task show", "land", "verify", "pmx-status"]) blocks(guard(x, "Bash", { command: v + "=/tmp/x scripts/" + c }), v + " " + c);
  for (const c of ["reset --hard HEAD~1", "revert --no-edit HEAD", "clean -fd", "stash"]) blocks(guard(x, "Bash", { command: "git -C " + x.folder() + " " + c }), c);
  const dir = x.folder();
  for (const c of ["git --git-dir " + dir + "/.git --work-tree " + dir + " reset --hard HEAD~1", "git -C " + dir + " diff --output=TASKS.md HEAD~1", "git log --output=" + list, "git -C " + dir + " update-ref HEAD HEAD~1"]) blocks(guard(x, "Bash", { command: c }), c);
  for (const c of ["git -C " + path.dirname(x.home) + " add a.js", "git -C " + dir + " log --oneline -3"]) assert.equal(guard(x, "Bash", { command: c }).code, 0, c);
  for (const c of ["x=done; scripts/pmx-task $x T-001 y", "scripts/pmx-task $(echo done) T-001 y", "scripts/pmx-task {done,T-001,y}", "echo done T-001 y | xargs scripts/pmx-task"]) blocks(guard(x, "Bash", { command: c }), c);
  for (const c of ["cat " + list, "git -C " + x.folder() + " log -3", "scripts/pmx-task show", "scripts/pmx-task add 'a -> verify: x'"]) assert.equal(guard(x, "Bash", { command: c }).code, 0, c);
});

test("records-guard 2: a note is only added, and not to a feature another branch is working on", () => {
  const x = project();
  const [a, b] = [x.add("a", " -> feature: fa"), x.add("b", " -> feature: fb")];
  const dir = x.tree("task/b");
  ok(x.task(["start", a]));
  ok(x.task(["start", b], dir));
  ok(x.task(["note", "decision: one"]));
  const file = path.join(x.folder(), "features/fa/progress.md");
  const before = readFileSync(file, "utf8");
  ok(x.task(["note", "decision: two"]));
  const after = readFileSync(file, "utf8");
  assert.ok(after.startsWith(before) && /^- \d{4}-\d\d-\d\d decision: two$/m.test(after.slice(before.length)), after);
  no(x.task(["note", "--feature", "fb", "approved: intent and acceptance (3 items) by kim"]), /task\/b/);
});

test("records-guard 3: what only a person may do is refused to the agent", () => {
  const x = project();
  const id = x.add("[decision] which way");
  const needs = x.add("after it", " -> depends: " + id);
  for (const c of ["decided " + id + " 'this way'", "done " + id + " x"]) blocks(guard(x, "Bash", { command: "scripts/pmx-task " + c }), c);
  no(x.task(["move", "--yes"], x.root, { CLAUDECODE: "1" }), /terminal/);
  no(x.task(["connect", "--new"], x.root, { CLAUDECODE: "1" }), /terminal/);
  no(x.task(["set", id, "title", "which way"]), /person/);
  no(x.task(["set", needs, "depends", ""]), /person/);
  ok(x.task(["set", needs, "files", "src/b/"]));
  ok(x.task(["decided", id, "this way"]));
  assert.doesNotMatch(x.list(), /\[decision\]/);
});

// Lines that may name the two files: they say where the records are, never to edit them.
const EDITS = /(update|edit|write|append|add|record|move|put|change|note)[^.|]{0,80}(TASKS\.md|progress\.md)|(TASKS\.md|progress\.md)[^.|]{0,40}\b(line|entry) (to|in)\b/i;
test("records-guard 4: the instructions send every change of the two files through the command", async () => {
  const files = ["AGENTS.md", ...g(REPO, "ls-files", ".claude/skills/*/SKILL.md", ".claude/agents/*.md").split("\n")];
  const { leaderPrompt } = await import("../lib/auto/main.mjs");
  const texts = [...files.map((f) => [f, read(REPO, f)]), ["leaderPrompt", String(leaderPrompt)]];
  const bad = texts.flatMap(([f, t]) => t.split("\n").filter((l) => EDITS.test(l) && !/pmx-task/.test(l)).map((l) => f + ": " + l.slice(0, 160)));
  assert.deepEqual(bad, []);
  assert.match(read(REPO, ".claude/skills/pmx-run/SKILL.md"), /scripts\/pmx-task start/);
});

// ---------- approvals-in-pr ----------
const PR_LOG = "echo \"$1 $2\" >> \"$GH_LOG\"; for a; do printf '%s\\n' \"$a\"; done > \"$GH_LOG.$2\"; case \"$1 $2\" in \"pr view\") [ -f \"$GH_LOG.body\" ] || exit 1; node -e 'console.log(JSON.stringify({number:7,state:\"OPEN\",url:\"https://example.com/pull/7\",body:require(\"fs\").readFileSync(process.argv[1],\"utf8\")}))' \"$GH_LOG.body\";; \"pr create\") echo https://example.com/pull/7;; esac";
function landing(git = {}) {
  const criteria = JSON.stringify({ feature: "cart", items: [1, 2, 3].map((n) => ({ id: "c" + n, description: "c" + n, steps: ["s"], verify: "test -d ." })) });
  const x = project({ config: { git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, ...git } }, files: { "product/features/cart/acceptance.json": criteria } });
  const remote = tempDir("lt-remote-");
  g(remote, "init", "-q", "--bare", "-b", "main");
  g(x.root, "remote", "add", "origin", remote);
  g(x.root, "push", "-q", "origin", "main");
  x.log = path.join(tempDir("lt-gh-"), "calls");
  Object.assign(x.env, { GH_LOG: x.log, PATH: fakeBin({ gh: PR_LOG }) });
  x.id = x.add("carts keep their items", " -> feature: cart");
  ok(x.task(["set", x.id, "title", "carts keep their items: people lose them today"]));
  const other = x.add("other", " -> feature: other");
  const dir = x.tree("task/other");
  ok(x.task(["start", other], dir));
  ok(x.task(["note", "approved: design by OTHER-PERSON"], dir));
  ok(x.task(["start", x.id]));
  x.approve = (by) => ok(x.task(["note", "approved: design by " + by]));
  x.approve("kim");
  work(x.root, "a.js");
  x.land = (...args) => { ok(x.verify()); return run(x.root, script("land"), args, x.env); };
  x.sent = (verb) => read(x.log + "." + verb);
  return x;
}

test("approvals-in-pr 1: the pull request says the task, why, and this task's approvals", () => {
  const x = landing();
  ready(x, x.root, x.id);
  ok(x.land());
  const body = x.sent("create");
  for (const re of [new RegExp(x.id), /carts keep their items/, /people lose them today/, /approved: design by kim/]) assert.match(body, re);
  assert.doesNotMatch(body, /OTHER-PERSON/);
});

test("approvals-in-pr 2: landing again changes only that part of an open pull request", () => {
  const x = landing();
  ready(x, x.root, x.id);
  ok(x.land());
  const args = x.sent("create").split("\n");
  writeFileSync(x.log + ".body", args.slice(args.indexOf("--body") + 1).join("\n").replace(/^/, "A person wrote this.\n\n"));
  x.approve("lee");
  work(x.root, "b.js");
  ok(x.land());
  const body = x.sent("edit");
  assert.match(body, /A person wrote this\./);
  assert.match(body, /by lee/);
  assert.equal(body.split("<!-- pmaster:task -->").length, 2, "one such part");
  put(x.root, ".pmaster/pr/new.md", "A new text.\n");
  work(x.root, "c.js");
  ok(x.land("--body", ".pmaster/pr/new.md"));
  assert.match(x.sent("edit"), /A new text\.[^]*by lee/);
});

test("approvals-in-pr 3: without pull requests the commit message has them", () => {
  const x = landing({ needPR: false, autoPush: false });
  put(x.root, "d.js", "x\n");
  g(x.root, "add", "-A");
  ready(x, x.root, x.id);
  ok(x.land());
  assert.match(g(x.root, "log", "-1", "--format=%b"), /approved: design by kim/);
});

test("approvals-in-pr 4: no folder path, no live tag or @name, and nothing at all with a secret", () => {
  const x = landing();
  x.approve("@someone </details> " + process.env.HOME + "/private");
  ready(x, x.root, x.id);
  ok(x.land());
  const body = x.sent("create");
  assert.ok(!body.includes(process.env.HOME) && !body.includes(x.root), body);
  assert.match(body, /someone/);
  assert.doesNotMatch(body, /(^|[^\u200b`\w])@someone/);
  assert.ok(!/by [^\n]*<\/details>/.test(body));
  const y = landing();
  ready(y, y.root, y.id);
  ok(y.verify());
  writeFileSync(path.join(y.folder(), "features/cart/progress.md"), "- 2026-12-28 approved: design by kim SECRET-VALUE\n");
  y.env.PATH = fakeBin({ gh: PR_LOG, gitleaks: "if grep -q SECRET-VALUE; then exit 1; fi" });
  no(run(y.root, script("land"), [], y.env), /secret/);
  assert.ok(!existsSync(y.log + ".create"));
});

// ---------- list-missing ----------
test("list-missing 1: a records folder without a readable list stops everything, with the reason", () => {
  for (const spoil of [(f) => rmSync(f), (f) => { rmSync(f); mkdirSync(f); }]) {
    const x = project();
    ok(x.task(["start", x.add("mine")]));
    spoil(path.join(x.folder(), "TASKS.md"));
    assert.match(x.stop().stdout, /"decision":"block"[^]*list/);
    no(x.verify(), /list/);
    no(run(x.root, script("land"), ["--message", "feat: x"], x.env), /list/);
    no(run(x.root, script("pmx-auto"), ["prepare"], x.env), /list/);
  }
});

test("list-missing 2: where there is no records folder, verify says it did not look and the commands stop", () => {
  const x = project({ connect: false });
  for (const env of [{}, { CI: "true", GITHUB_ACTIONS: "true" }]) {
    const said = ok(x.verify(x.root, env));
    assert.match(said, /VERIFIED/);
    assert.match(said, /not (looked at|checked)[^\n]*(list|task)|(list|task)[^\n]*not (looked at|checked)/i);
  }
  assert.doesNotMatch(x.stop().stdout, /"decision":"block"/);
  no(x.task(["add", LINE("a")]), /connect --new/);
  no(run(x.root, script("pmx-auto"), ["prepare"], x.env), /list/);
  assert.deepEqual(readdirSync(x.home), [], "no empty list was made");
});

test("list-missing 3: a renamed project folder is connected again by a person and keeps its tasks", () => {
  const x = project();
  g(x.root, "remote", "add", "origin", "https://example.com/o/r.git");
  const id = x.add("kept");
  const was = x.folder();
  const copy = x.root + "-copy";
  cpSync(x.root, copy, { recursive: true });
  no(x.task(["connect", was], copy), /still/);
  rmSync(copy, { recursive: true });
  const now = x.root + "-renamed";
  renameSync(x.root, now);
  assert.match(no(x.verify(now), /connect/), new RegExp(path.basename(was)));
  ok(x.task(["connect", was], now));
  assert.match(ok(x.task(["show"], now)), new RegExp(id + " kept"));
  assert.match(ok(x.verify(now)), /VERIFIED/);
});

test("list-missing 4: records of a newer format are not touched", () => {
  const x = project();
  const file = path.join(x.folder(), "project.json");
  assert.equal(JSON.parse(readFileSync(file, "utf8")).version, 1);
  writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), version: 99 }));
  const before = x.list();
  no(x.task(["add", LINE("a")]), /update/i);
  assert.equal(x.list(), before);
});

test("list-missing 5: CI judges a sub-project by its criteria as well as by its TASKS.md, once each", () => {
  const job = read(REPO, ".github/workflows/ci.yml").split(/^(?= {2}[\w-]+:$)/m).find((j) => j.includes("name: Verify (base checks)"));
  const step = job.split("- name: Judge with the base's scripts")[1].split("        run: |\n")[1].split(/^ {6}- /m)[0].replace(/^ {10}/gm, "");
  const dir = tempDir("lt-ci-");
  g(dir, "init", "-q", "-b", "main");
  g(dir, "config", "user.email", "t@t");
  g(dir, "config", "user.name", "t");
  for (const s of ["old/TASKS.md", "new/product/features/f/acceptance.json", "both/TASKS.md", "both/product/features/f/acceptance.json", "both/product/features/h/acceptance.json"]) put(dir, s, "x\n");
  put(dir, "scripts/verify", "#!/bin/bash\necho \"judged: $*\"\n", 0o755);
  put(dir, "scripts/audit-run", "#!/bin/bash\n", 0o755);
  g(dir, "add", "-A");
  g(dir, "commit", "-qm", "base");
  g(dir, "switch", "-qc", "pr");
  for (const s of ["old", "new", "both"]) work(dir, s + "/a.js");
  g(dir, "switch", "-q", "--detach", "main");
  g(dir, "merge", "-q", "--no-ff", "-m", "m", "pr");
  const out = ok(run(dir, "bash", ["-c", step], { BASE_REF: "main", RUNNER_TEMP: tempDir("lt-ci-tools-") }));
  for (const s of ["old", "new", "both"]) assert.equal(out.split("\n").filter((l) => l.startsWith("judged:") && l.endsWith("/" + s)).length, 1, s + "\n" + out);
});

// ---------- move-records ----------
const OLD = "# Tasks\n\n## Planned\n\n- [ ] T-002 later -> verify: x\n\n## In Progress\n\n- [ ] T-003 now -> feature: b -> verify: x\n\n## Completed\n\n- [x] T-001 before (#1) -> verify: x\n";
const old = (more = {}) => {
  const x = project({ connect: false, files: { "TASKS.md": OLD, "product/features/a/progress.md": "- a\n", "product/features/b/progress.md": "- b\r\nno newline", "product/features/b/intent.md": "# b\n", ...more } });
  x.move = (...a) => x.task(["move", ...a]);
  x.same = () => { assert.equal(read(x.root, "TASKS.md"), OLD); assert.equal(g(x.root, "status", "--porcelain", "-uno"), ""); assert.ok(!existsSync(path.join(x.folder(), "TASKS.md"))); };
  return x;
};

test("move-records 1: without --yes it only shows what would move", () => {
  const x = old();
  const said = ok(x.move());
  assert.match(said, /3 tasks/);
  assert.match(said, /2 progress/);
  x.same();
  assert.deepEqual(readdirSync(x.home), []);
});

test("move-records 2: a person moves the records byte for byte, and nothing is committed", () => {
  const x = old();
  const head = g(x.root, "rev-parse", "HEAD");
  const said = ok(x.move("--yes"));
  assert.match(said, /3 tasks[^]*3/);
  assert.equal(x.list(), OLD);
  assert.equal(read(x.folder(), "features/b/progress.md"), "- b\r\nno newline");
  assert.equal(read(x.folder(), "features/a/progress.md"), "- a\n");
  for (const f of ["TASKS.md", "product/features/a/progress.md", "product/features/b/progress.md"]) assert.ok(!existsSync(path.join(x.root, f)), f);
  assert.ok(existsSync(path.join(x.root, "product/features/b/intent.md")));
  assert.equal(g(x.root, "rev-parse", "HEAD"), head);
});

test("move-records 3: a live run, loose changes, unmerged lists or other records stop it by name", () => {
  const live = old();
  writeJson(path.join(live.env.PMX_AUTO_HOME, repoKey(live.root), "run.json"), { id: "20261228-000000", status: "running", pid: process.pid, startedAt: new Date().toISOString(), tasks: [] });
  no(live.move("--yes"), /autonomous/);
  live.same();
  const loose = old();
  put(loose.root, "loose.js", "x");
  g(loose.root, "add", "-A");
  no(loose.move("--yes"), /loose\.js/);
  const branch = old();
  const dir = branch.tree("task/list");
  work(dir, "TASKS.md", OLD.replace("later", "later on"));
  no(branch.move("--yes"), /task\/list/);
  branch.same();
  const twice = old();
  ok(twice.task(["connect", "--new"]));
  twice.add("already here");
  no(twice.move("--yes"), /already/);
  assert.equal(read(twice.root, "TASKS.md"), OLD);
});

test("move-records 5: an older branch stops it, and a sub-project that moved first leaves the top as it is", () => {
  const x = old();
  g(x.root, "switch", "-q", "main");
  work(x.root, "TASKS.md", OLD.replace("later", "later, and T-002 has more"));
  g(x.root, "switch", "-q", "feat");
  no(x.move("--yes"), /main has changes/);
  const y = old({ "sub/TASKS.md": OLD, "sub/product/features/s/progress.md": "- s\n" });
  ok(y.task(["--root", "sub", "move", "--yes"]));
  assert.match(ok(y.task(["show"])), /T-003 now/);
  g(y.root, "add", "-A");
  g(y.root, "commit", "-qm", "sub moved");
  ok(y.move("--yes"));
  assert.equal(y.list(), OLD);
  assert.equal(read(y.folder(), "sub/sub/TASKS.md"), OLD);
});

test("move-records 4: when it fails halfway the repository still has its files", () => {
  const x = old();
  chmodSync(x.home, 0o500);
  try {
    no(x.move("--yes"), /./);
    assert.equal(read(x.root, "TASKS.md"), OLD);
    assert.equal(read(x.root, "product/features/a/progress.md"), "- a\n");
    assert.equal(g(x.root, "status", "--porcelain", "-uno"), "");
  } finally {
    chmodSync(x.home, 0o700);
  }
  assert.match(ok(x.move()), /3 tasks/);
});

// ---------- new-project ----------
const ID = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
const madeList = (home, root) => read(home, repoKey(root), "TASKS.md");

test("new-project 1: pmx-init makes a project whose list is in the records folder", () => {
  const home = tempDir("lt-home-");
  const out = path.join(tempDir("lt-init-"), "shop");
  ok(run(REPO, script("pmx-init"), ["--answers", path.join(import.meta.dirname, "fixtures/pmx-init/default.answers.json"), "--out", out], { ...ID, PMX_RECORDS_HOME: home }));
  assert.equal(spawnSync("bash", ["-c", "git ls-files | grep -E '(^|/)(TASKS|progress)\\.md$'"], { cwd: out, encoding: "utf8" }).stdout.replace(/^scripts\/.*\n/gm, ""), "");
  assert.match(madeList(home, out), /^- \[ \] T-001 /m);
});

test("new-project 2: a connected project keeps its own TASKS.md, which is not read as pmaster's", () => {
  const home = tempDir("lt-home-");
  const root = path.join(tempDir("lt-adopt-"), "shop");
  const theirs = "# Our tasks\n\n- [ ] T-777 ours\n";
  put(root, "TASKS.md", theirs);
  put(root, "package.json", JSON.stringify({ name: "shop", scripts: { test: "true" }, dependencies: { react: "^19.2.0" }, devDependencies: { vite: "^8.2.0" } }));
  g(root, "init", "-q", "-b", "main");
  g(root, "remote", "add", "origin", "https://github.com/someone/shop.git");
  g(root, "-c", "user.name=t", "-c", "user.email=t@t", "add", "-A");
  ok(run(root, "git", ["commit", "-qm", "base"], ID));
  ok(run(REPO, script("pmx-init"), ["--adopt", root, "--yes"], { ...ID, PMX_RECORDS_HOME: home }));
  assert.equal(read(root, "TASKS.md"), theirs);
  assert.doesNotMatch(madeList(home, root), /T-777/);
  assert.doesNotMatch(ok(run(root, script("pmx-task"), ["show"], { PMX_RECORDS_HOME: home })), /T-777/);
});
