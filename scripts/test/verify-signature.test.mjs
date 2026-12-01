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
