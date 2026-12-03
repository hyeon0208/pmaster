import { test } from "node:test";
import assert from "node:assert/strict";
import { signature } from "../lib/verify/signature.mjs";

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
