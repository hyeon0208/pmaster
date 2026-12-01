import { test } from "node:test";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import path from "node:path";
import { commit, sh, tempProject } from "./verify-helpers.mjs";

const TEST = "scripts/test/sample.test.mjs";
const base = `import { test } from "node:test";\nimport assert from "node:assert/strict";\ntest("a", () => { assert.equal(1, 1); assert.equal(2, 2); });\n`;

function repo(after) {
  const dir = tempProject();
  commit(dir, { [TEST]: base }, "base");
  sh(dir, "git update-ref refs/heads/main HEAD");
  commit(dir, { [TEST]: after }, "change");
  return dir;
}
const run = (dir) => sh(dir, `node ${path.join(import.meta.dirname, "..", "lib", "audit", "audit.mjs")} .`);

test("clean change passes", () => {
  const dir = repo(base.replace("assert.equal(2, 2);", "assert.equal(2, 2); assert.ok(true === true);"));
  try {
    const r = run(dir);
    assert.equal(r.status, 0, r.stdout);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("removing an assertion fails", () => {
  const dir = repo(base.replace(" assert.equal(2, 2);", ""));
  try {
    const r = run(dir);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /removed-assertions/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("adding assert(true) fails as an empty check", () => {
  const dir = repo(base.replace('test("a", () => {', 'test("a", () => { assert.equal(true, true);'));
  try {
    const r = run(dir);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /empty-check/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
