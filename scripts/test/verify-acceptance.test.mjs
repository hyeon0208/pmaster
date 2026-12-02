import { test } from "node:test";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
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

test("a new item that is not committed yet fails with how to fix", () => {
  const dir = tempProject();
  write(dir, FILE, acceptance("demo", items()));
  Object.keys(impl).forEach((f) => write(dir, f, ""));
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /not committed yet\. Commit the acceptance item with its failing tests first/);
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
