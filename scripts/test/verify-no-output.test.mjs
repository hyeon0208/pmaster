// Failures that print nothing to make a signature from (no-output-failure, T-041).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { commit, item, tempProject, verify } from "./verify-helpers.mjs";

const ok = 'node -e "process.exit(0)"';
const scripts = (over) => JSON.stringify({ private: true, scripts: { "test:scripts": ok, "check:config": ok, "check:docs": ok, ...over } });
// The output goes into grep -q: whatever the cause, it exits 1 and prints nothing.
const swallowed = JSON.stringify({ feature: "f", kind: "bug", items: [item("x", `sh -c 'cat cause.txt | grep -q "^ok$"'`)] });
const silentProject = (files = {}) => tempProject({ "product/features/f/acceptance.json": swallowed, "cause.txt": "start\n", ...files });
const tasks = "# Tasks\n\n## In Progress\n\n- [ ] T-001 [x] work -> verify: scripts/verify\n\n## Completed\n";
const log = (dir) => {
  const f = path.join(dir, ".pmaster", "mistakes.jsonl");
  return existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
};

test("no-output-later-stop: failures with no output stop at twice maxSameFailure, failures with output at maxSameFailure", () => {
  const dir = silentProject();
  try {
    for (let i = 1; i <= 5; i++) {
      commit(dir, { "cause.txt": `cause ${i}\n` });
      const r = verify(dir);
      assert.match(r.stdout, /verify: NOT VERIFIED/, r.stdout + r.stderr);
      assert.doesNotMatch(r.stdout, /STOP same-failure/, `run ${i}: ${r.stdout}`);
    }
    commit(dir, { "cause.txt": "cause 6\n" });
    assert.match(verify(dir).stdout, /STOP same-failure limit: "acceptance f\/x: no output" failed 6 times in a row/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const loud = tempProject();
  try {
    commit(loud, { "package.json": scripts({ "test:scripts": "echo 'x failed' && exit 1" }) });
    assert.doesNotMatch(verify(loud).stdout, /STOP same-failure/);
    assert.doesNotMatch(verify(loud).stdout, /STOP same-failure/);
    assert.match(verify(loud).stdout, /STOP same-failure limit: "check root-test-scripts: x failed" failed 3 times in a row/);
  } finally {
    rmSync(loud, { recursive: true, force: true });
  }
});

test("no-output-explained: the report says a failure printed nothing, with its exit code", () => {
  const dir = silentProject();
  try {
    commit(dir, { "package.json": scripts({ "check:docs": "exit 1", "test:scripts": "echo 'x failed' && exit 1" }) });
    const lines = verify(dir).stdout.split("\n");
    const after = (row) => {
      const i = lines.findIndex((l) => l.includes(row));
      assert.ok(i >= 0, `${row} in ${lines.join("\n")}`);
      return lines[i + 1] ?? "";
    };
    assert.match(after("acceptance f/x"), /printed nothing \(exit 1\)/);
    assert.match(after("check root-check-docs"), /printed nothing \(exit 1\)/);
    assert.doesNotMatch(after("check root-test-scripts"), /printed nothing/);
    assert.equal(lines.filter((l) => l.includes("printed nothing (exit 1)")).length, 2, lines.join("\n"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("no-output-not-recorded: a failure with no output makes no line in the mistake log", () => {
  const dir = tempProject();
  try {
    commit(dir, { "TASKS.md": tasks, "package.json": scripts({ "check:docs": "exit 1", "test:scripts": "echo 'x failed' && exit 1" }) });
    assert.match(verify(dir).stdout, /verify: NOT VERIFIED/);
    const classes = log(dir).map((r) => r.class);
    assert.ok(classes.some((c) => c.startsWith("check root-test-scripts: ")), `recording is on: ${classes}`);
    assert.ok(!classes.some((c) => c.startsWith("check root-check-docs")), `no line for the silent check: ${classes}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("no-output-uses-reason: an empty output falls back to verify's reason, and only then is it a failure with no output", async () => {
  const { failureOf, signature } = await import("../lib/verify/signature.mjs");
  assert.equal(typeof failureOf, "function", "signature.mjs exports failureOf");
  const row = { kind: "acceptance", name: "f/x", status: "fail" };
  const timedOut = failureOf({ ...row, output: "", exitCode: 1, reason: "failed, and the rerun timed out after 600s; still running: node x.mjs" });
  assert.equal(timedOut.silent, false);
  assert.match(timedOut.signature, /^acceptance f\/x: failed, and the rerun timed out after Ns/);
  const one = failureOf({ ...row, output: "", exitCode: 1 });
  const two = failureOf({ ...row, output: "> x\n> exit 2\n", exitCode: 2 });
  assert.equal(one.silent, true);
  assert.equal(two.silent, true);
  assert.equal(one.signature, "acceptance f/x: no output");
  assert.equal(two.signature, one.signature);
  const loud = failureOf({ ...row, output: "Error: expected 200 but was 500 at src/a.mjs:12", exitCode: 1 });
  assert.equal(loud.silent, false);
  assert.equal(loud.signature, signature("acceptance f/x", "Error: expected 200 but was 500 at src/a.mjs:12"));
});
