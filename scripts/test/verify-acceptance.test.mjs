import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { acceptance, commit, item, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";

const FILE = "product/features/demo/acceptance.json";
// Each item passes only when its implementation file exists.
const items = (overrides = {}) => ["a", "b", "c"].map((id) => item(id, overrides[id] ?? `test -f impl-${id}`));
const impl = { "impl-a": "", "impl-b": "", "impl-c": "" };

// Criterion and failing check first, implementation second: the order verify expects.
function redThenGreen() {
  const dir = tempProject();
  commit(dir, { [FILE]: acceptance("demo", items()) }, "criteria");
  commit(dir, impl, "implementation");
  return dir;
}

test("criteria committed before the implementation: VERIFIED with red checks passing", () => {
  const dir = redThenGreen();
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  const res = lastResult(dir);
  assert.deepEqual(res.acceptance.map((a) => a.status), ["pass", "pass", "pass"]);
  assert.deepEqual(res.red.map((x) => x.status), ["pass", "pass", "pass"]);
});

test("breaking one item: exit 1 and that item is reported as failing", () => {
  const dir = redThenGreen();
  rmSync(path.join(dir, "impl-b"));
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+acceptance demo\/b/);
  assert.equal(lastResult(dir).acceptance.find((a) => a.id === "b").status, "fail");
});

test("a passes field fails the schema check", () => {
  const dir = redThenGreen();
  const bad = items().map((i, n) => (n === 0 ? { ...i, passes: false } : i));
  commit(dir, { [FILE]: acceptance("demo", bad) });
  const r = verify(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /"passes" is not allowed\. acceptance\.json holds criteria only/);
});

test("fewer than 3 or more than 10 items fails", () => {
  for (const n of [2, 11]) {
    const dir = tempProject();
    commit(dir, { [FILE]: acceptance("demo", Array.from({ length: n }, (_, i) => item(`i${i}`, "true"))) });
    const r = verify(dir);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /must list 3 to 10 core behaviors/);
  }
});

test("criteria and implementation in one commit: the item already passed when added, so verify fails", () => {
  const dir = tempProject();
  commit(dir, { [FILE]: acceptance("demo", items()), ...impl }, "all at once");
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+red demo\/a: already passed at [0-9a-f]{7}, the commit that added it/);
});

// git-modes success criterion 2: with no commits at all (git.autoCommit false) verify still catches a criterion whose
// test was not seen failing first, and a failing check. The red run is recorded in .pmaster/state/red.json.
const TESTS = { "src/a.test.mjs": "// a\n", "src/b.test.mjs": "// b\n" };
const uncommitted = (files = {}) => {
  const dir = tempProject();
  for (const [f, t] of Object.entries({ [FILE]: acceptance("demo", items()), ...TESTS, ...files })) write(dir, f, t);
  return dir;
};

test("no commits: a new item that passes without a failing run first fails with how to fix", () => {
  const dir = uncommitted(impl);
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+red demo\/a: passed without a failing run first\. .*write the test, run scripts\/verify, then implement/);
  assert.equal(sh(dir, "git rev-list --count HEAD").stdout.trim(), "1", "nothing was committed");
});

test("no commits: fail first (recorded), then implement with the same tests: VERIFIED", () => {
  const dir = uncommitted();
  const red = verify(dir);
  assert.equal(red.status, 1, red.stdout);
  const rec = JSON.parse(readFileSync(path.join(dir, ".pmaster/state/red.json"), "utf8")).items;
  assert.deepEqual(Object.keys(rec).sort(), ["demo/a", "demo/b", "demo/c"]);
  assert.deepEqual(Object.keys(rec["demo/a"].tests), ["src/a.test.mjs", "src/b.test.mjs"]);
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  const green = verify(dir);
  assert.equal(green.status, 0, green.stdout);
  assert.deepEqual(lastResult(dir).red.map((x) => x.status), ["pass", "pass", "pass"]);
});

test("no commits: a test file changed after the failing run is rerun without the implementation and passes when it fails there", () => {
  const dir = uncommitted();
  assert.equal(verify(dir).status, 1);
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  write(dir, "src/b.test.mjs", "// b, edited after red\n");
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  assert.match(lastResult(dir).red[0].reason, /test files changed after the failing run: src\/b\.test\.mjs; they fail without the implementation/);
  assert.equal(verify(dir).status, 0);
  assert.match(lastResult(dir).red[0].reason, /with the same tests/, "the record moved to the new tests");
});

test("no commits: tests changed so that they pass without the implementation fail the red check", () => {
  const dir = uncommitted();
  const a = "test -f impl-a || grep -q weak src/a.test.mjs";
  write(dir, FILE, acceptance("demo", items({ a })));
  assert.equal(verify(dir).status, 1);
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  write(dir, "src/a.test.mjs", "// weak\n");
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+red demo\/a: test files changed after the failing run: src\/a\.test\.mjs; rerun without the implementation: already passed at HEAD/);
});

test("no commits: a test file added after the failing run is rerun without the implementation", () => {
  const dir = tempProject();
  const a = "test -f impl-a || grep -q weak src/c.test.mjs";
  for (const [f, t] of Object.entries({ [FILE]: acceptance("demo", items({ a })), "src/a.test.mjs": "// a\n" })) write(dir, f, t);
  assert.equal(verify(dir).status, 1);
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  write(dir, "src/c.test.mjs", "// weak\n");
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+red demo\/a: test files changed after the failing run: src\/c\.test\.mjs; rerun without the implementation: already passed at HEAD/);
});

test("no commits: a red run before any test existed does not count for tests written with the implementation", () => {
  const dir = tempProject();
  write(dir, FILE, acceptance("demo", items({ a: "test -f impl-a || test -f src/a.test.mjs" })));
  assert.equal(verify(dir).status, 1);
  Object.entries({ ...TESTS, ...impl }).forEach(([f, t]) => write(dir, f, t));
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+red demo\/a: .*already passed at HEAD/);
});

test("the best pass count of another branch does not hide progress on a new one", () => {
  const dir = uncommitted();
  verify(dir);
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  assert.equal(verify(dir).status, 0);
  sh(dir, "git add -A && git commit -qm done && git switch -qc next main");
  for (const [f, t] of Object.entries({ [FILE]: acceptance("demo", items()), ...TESTS })) write(dir, f, t);
  verify(dir);
  verify(dir);
  write(dir, "impl-a", "");
  assert.doesNotMatch(verify(dir).stdout, /STOP/);
});

test("items implemented one by one start the same-failure count again", () => {
  // Each item says what is missing: a failure that prints nothing would stop only at twice the limit (no-output-failure).
  const loud = Object.fromEntries(["a", "b", "c"].map((id) => [id, `test -f impl-${id} || { echo 'impl-${id} is missing'; exit 1; }`]));
  const dir = uncommitted({ [FILE]: acceptance("demo", items(loud)) });
  for (const f of ["impl-a", "impl-b"]) {
    assert.doesNotMatch(verify(dir).stdout, /STOP/);
    assert.doesNotMatch(verify(dir).stdout, /STOP/);
    write(dir, f, "");
  }
  assert.doesNotMatch(verify(dir).stdout, /STOP/);
  verify(dir);
  assert.match(verify(dir).stdout, /STOP same-failure limit/, "no progress still stops");
});

test("no commits: a test resource or spec file changed after the failing run is rerun too", () => {
  const dir = uncommitted({ "src/test/resources/expected.json": "1\n", "web/a.spec.ts": "// s\n" });
  assert.equal(verify(dir).status, 1);
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  write(dir, "src/test/resources/expected.json", "2\n");
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  assert.match(lastResult(dir).red[0].reason, /test files changed after the failing run: src\/test\/resources\/expected\.json/);
});

test("no commits: a verify command changed after the failing run fails the red check", () => {
  const dir = uncommitted();
  assert.equal(verify(dir).status, 1);
  write(dir, FILE, acceptance("demo", items({ a: "true" })));
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+red demo\/a: its verify command changed after the failing run/);
});

test("no commits: a failure because the test does not exist is not recorded as red", () => {
  const dir = uncommitted();
  write(dir, FILE, acceptance("demo", items({ a: "test -f impl-a || { echo 'No test files found'; exit 1; }" })));
  assert.equal(verify(dir).status, 1);
  assert.ok(!("demo/a" in JSON.parse(readFileSync(path.join(dir, ".pmaster/state/red.json"), "utf8")).items));
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+red demo\/a: passed without a failing run first/);
});

test("no commits: a failing check is caught", () => {
  const dir = uncommitted();
  assert.equal(verify(dir).status, 1);
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  write(dir, "package.json", JSON.stringify({ private: true, scripts: { "test:scripts": 'node -e "process.exit(1)"', "check:config": "true", "check:docs": "true" } }));
  const r = verify(dir, "--all");
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+check root-test-scripts/);
});

test("--red-from-tests (judge): reruns uncommitted items on HEAD with only criteria and tests, ignoring the record", () => {
  const dir = uncommitted();
  assert.equal(verify(dir).status, 1);
  Object.entries(impl).forEach(([f, t]) => write(dir, f, t));
  assert.equal(verify(dir).status, 0);
  rmSync(path.join(dir, ".pmaster/state/red.json"));
  const judged = verify(dir, "--red-from-tests");
  assert.equal(judged.status, 0, judged.stdout);
  assert.deepEqual(lastResult(dir).red.map((x) => x.status), ["pass", "pass", "pass"]);
  // An item that passes with the tests alone was never red, whatever a record says.
  write(dir, FILE, acceptance("demo", items({ c: "test -f src/a.test.mjs" })));
  const fake = verify(dir, "--red-from-tests");
  assert.equal(fake.status, 1, fake.stdout);
  assert.match(fake.stdout, /fail\s+red demo\/c: already passed at HEAD with only the criteria and test files/);
});

test("redPhase: the run that records the red is still red; a later failure with the same tests is not", async () => {
  const { redPhase } = await import("../lib/mistakes.mjs");
  const dir = uncommitted();
  const items = [{ feature: "demo", rel: FILE, item: { id: "a" } }];
  const args = { top: dir, rootRel: "", root: dir, items };
  assert.equal(redPhase({ ...args, redRows: [{ feature: "demo", id: "a", commit: null, status: "pass", recorded: true }] }), true);
  assert.equal(redPhase({ ...args, redRows: [{ feature: "demo", id: "a", commit: null, status: "fail", writing: true }] }), true);
  assert.equal(redPhase({ ...args, redRows: [{ feature: "demo", id: "a", commit: null, status: "pass", recorded: false }] }), false);
  assert.equal(redPhase({ ...args, redRows: [{ feature: "demo", id: "a", commit: null, status: "fail" }] }), false);
});

test("red check uses the current command: an always-failing command swapped later does not count as red", () => {
  const dir = tempProject();
  commit(dir, { [FILE]: acceptance("demo", items({ a: "exit 1", b: "exit 1", c: "exit 1" })), ...impl }, "fake red");
  commit(dir, { [FILE]: acceptance("demo", items()) }, "swap commands");
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /already passed at/);
});

test("items already on the base branch are run every time but not red-checked again", () => {
  const dir = tempProject({ [FILE]: acceptance("demo", items()), ...impl });
  commit(dir, { "docs/x.md": "x" });
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  const res = lastResult(dir);
  assert.equal(res.acceptance.length, 3);
  assert.equal(res.red.length, 0);
});

test("a red commit without the item's test (\"no tests found\") does not count as red", () => {
  const dir = tempProject();
  const cmd = (id) => `test -f ${id}.test || { echo 'No test files found'; exit 1; }; test -f impl-${id}`;
  const its = ["a", "b", "c"].map((id) => item(id, cmd(id)));
  commit(dir, { [FILE]: acceptance("demo", its) }, "criteria only");
  commit(dir, { "a.test": "", "b.test": "", "c.test": "", ...impl }, "tests and code together");
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /its test did not exist yet at [0-9a-f]{7}/);
});

test("an In Progress feature without acceptance.json fails", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-001 x -> verify: scripts/verify -> feature: ghost\n" });
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /T-001 is In Progress for feature ghost, but product\/features\/ghost\/acceptance\.json does not exist/);
});

test("changing an existing item's verify command fails and asks for human approval", () => {
  const dir = tempProject();
  commit(dir, { [FILE]: acceptance("demo", items()) }, "criteria");
  // The criteria are now in the base branch, so an uncommitted change to them is a change to an existing item.
  sh(dir, "git update-ref refs/heads/main HEAD");
  write(dir, FILE, acceptance("demo", items({ a: "test -f impl-a || true" })));
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /Changing an existing criterion needs human approval/);
});

test("removing an existing item or the whole acceptance.json fails and asks for human approval", () => {
  for (const change of [
    (dir) => write(dir, FILE, acceptance("demo", items().slice(0, 2).concat([item("d", "true")]))),
    (dir) => rmSync(path.join(dir, FILE)),
  ]) {
    const dir = tempProject();
    commit(dir, { [FILE]: acceptance("demo", items()), ...impl }, "criteria");
    sh(dir, "git update-ref refs/heads/main HEAD");
    change(dir);
    const r = verify(dir);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /Removing an existing criterion needs human approval/);
  }
});

test("a bug may have a single reproduction item; a feature still needs 3; unknown kind fails", async () => {
  const { validate } = await import("../lib/verify/acceptance.mjs");
  const one = [item("repro", "true")];
  assert.deepEqual(validate({ feature: "demo", kind: "bug", items: one }, "demo", FILE), []);
  assert.match(validate({ feature: "demo", items: one }, "demo", FILE).join(), /3 to 10 core behaviors/);
  assert.match(validate({ feature: "demo", kind: "chore", items: items() }, "demo", FILE).join(), /"kind" must be "feature" or "bug"/);
  assert.match(validate({ feature: "demo", kind: "bug", items: [] }, "demo", FILE).join(), /1 to 10 items/);
});
