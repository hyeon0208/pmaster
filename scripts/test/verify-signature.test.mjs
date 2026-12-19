import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { signature } from "../lib/verify/signature.mjs";
import { commit, tempProject, verify } from "./verify-helpers.mjs";

test("same failure with different numbers and paths gets the same signature", () => {
  const a = signature("acceptance demo/a", "Status expected:<200> but was:<500> at src/main/Foo.kt:42 #abcdef1");
  const b = signature("acceptance demo/a", "Status expected:<200> but was:<500> at src/main/Foo.kt:97 #1234567");
  assert.equal(a, b);
});

test("different failures get different signatures", () => {
  assert.notEqual(signature("check x", "Status expected:<200>"), signature("check x", "Cannot find module"));
});

test("a failure with no output still has the name", () => {
  assert.equal(signature("check x", ""), "check x: ");
});

test("tool preamble lines are skipped so different failures stay different", () => {
  const a = signature("check backend-test", "Starting a Gradle Daemon\n> Task :test FAILED\nItemTest > create FAILED\n    AssertionError: expected 201 but was 500");
  const b = signature("check backend-test", "Starting a Gradle Daemon\n> Task :compileKotlin FAILED\ne: Unresolved reference: foo");
  assert.notEqual(a, b);
});

// Real vitest output (examples/example-domain item-lookup red run): summary lines name no test.
const VITEST = [
  "> eslint . || (echo \"Fix the errors above.\" && exit 1)",
  " ❯ src/features/items/LookupItemForm.test.tsx (3 tests | 3 failed) 18ms",
  "     × lookup-found: shows the item for an existing id 15ms",
  "     × lookup-not-found: says the item does not exist on 404 1ms",
  " Test Files  1 failed | 3 passed (4)",
  "      Tests  3 failed | 7 passed (10)",
  "⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯",
  " FAIL  src/features/items/LookupItemForm.test.tsx > LookupItemForm > lookup-found: shows the item for an existing id",
  "TestingLibraryElementError: Unable to find a label with the text of: id",
].join("\n");

test("vitest: the failing test line is the signature, not the summary", () => {
  assert.equal(signature("check frontend-check", VITEST), "check frontend-check: × lookup-found: shows the item for an existing id Nms");
});

test("vitest: different failing tests get different signatures", () => {
  const other = VITEST.replaceAll("lookup-found: shows the item for an existing id", "items-page: lists items");
  assert.notEqual(signature("check frontend-check", VITEST), signature("check frontend-check", other));
});

test("a command echo line is not the signature", () => {
  const out = "$ cd frontend && npm run test -- src/features/items -t 'lookup-error'\n     × lookup-error: shows an alert on other server errors 1ms";
  assert.equal(signature("acceptance x/lookup-error", out), "acceptance x/lookup-error: × lookup-error: shows an alert on other server errors Nms");
});

test("vitest: a file that fails to load gives its error, not the file summary", () => {
  const out = " FAIL  src/pages/items/ItemsPage.test.tsx [ src/pages/items/ItemsPage.test.tsx ]\nError: Failed to resolve import \"./ItemsPage\" from \"src/pages/items/ItemsPage.test.tsx\". Does the file exist?\n Test Files  1 failed (1)";
  assert.match(signature("check frontend-check", out), /: Error: Failed to resolve import/);
});

test("Gradle test lines are unchanged", () => {
  const out = "Starting a Gradle Daemon\nArchitectureTest > Given: 실제 main 코드 > Then: 시각을 직접 호출하지 않는다 FAILED\n19 tests completed, 1 failed";
  assert.equal(signature("check backend-test", out), "check backend-test: ArchitectureTest > Given: 실제 main 코드 > Then: 시각을 직접 호출하지 않는다 FAILED");
});

// A node test file with one failing test. Before it come passing tests whose name ("assertions") or output holds an
// error word, a skipped test and a group, as in scripts/test.
const nodeTests = (failing) => `import { describe, test } from "node:test";
test("a change that keeps or adds assertions passes", () => {});
test("a denied call is reported", () => { console.log("Error: expected noise"); });
test("cannot run here", { skip: true }, () => {});
describe("error cases", () => { test("${failing}", () => { throw new Error("boom"); }); });
`;

// Real `node --test` output, not a pasted sample: the marks and their order are the reporter's.
function nodeOutput(failing) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-sig-"));
  try {
    writeFileSync(path.join(dir, "x.test.mjs"), nodeTests(failing));
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT; // set inside a test run; it changes the child's reporter
    const r = spawnSync(process.execPath, ["--test", "--test-reporter=spec", path.join(dir, "x.test.mjs")], { encoding: "utf8", env });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    return r.stdout;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("node-failing-test-named: the failing test is the signature, not a passing, skipped or group line or a passing test's output", () => {
  const out = nodeOutput("links out of the worktree");
  assert.match(out, /✔ a change that keeps or adds assertions passes/);
  assert.match(out, /Error: expected noise/);
  const sig = signature("check root-test-scripts", out);
  assert.match(sig, /^check root-test-scripts: ✖ links out of the worktree \(/);
  assert.notEqual(signature("check root-test-scripts", nodeOutput("the approved range")), sig);
  // Only the duration differs, whole or not.
  assert.equal(signature("c", "✖ links (12ms)"), signature("c", "✖ links (1234.5ms)"));
  // vitest's passing and skipped lines.
  const vitest = " ✓ src/features/errors/ErrorPage.test.tsx (3 tests) 12ms\n ↓ src/pages/NotFound.test.tsx > not found 1ms\nError: boom";
  assert.equal(signature("check frontend-check", vitest), "check frontend-check: Error: boom");
  // ✖ lines that name no test do not push out the error before them.
  assert.equal(signature("c", "  1:7  error  'x' is unused  no-unused-vars\n✖ 3 problems (3 errors, 0 warnings)"), "c: N:N  error  'x' is unused  no-unused-vars");
  assert.equal(signature("c", "SyntaxError: Unexpected token '<<'\n✖ scripts/test/guard.test.mjs (50.1ms)"), "c: SyntaxError: Unexpected token '<<'");
});

test("node-stop-by-test: three different failing tests do not stop, the same one three times does", () => {
  // The file is on the base too, so its skipped test is not a new one (the test count check would fail and stop).
  const dir = tempProject({ "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "env -u NODE_TEST_CONTEXT node --test --test-reporter=spec x.test.mjs" } }), "x.test.mjs": nodeTests("zero") });
  try {
    const run = (failing) => {
      commit(dir, { "x.test.mjs": nodeTests(failing) });
      const r = verify(dir);
      assert.equal(r.status, 1, r.stdout + r.stderr);
      return r.stdout;
    };
    for (const name of ["first", "second", "third"]) assert.doesNotMatch(run(name), /STOP same-failure/, name);
    assert.doesNotMatch(run("third"), /STOP same-failure/);
    assert.match(run("third"), /STOP same-failure limit: "check root-test-scripts: ✖ third \(/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
