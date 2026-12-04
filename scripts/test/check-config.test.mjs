import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = new URL("../check-config.mjs", import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), "pmx-config-"));

function check(config) {
  const file = join(dir, `${Math.random()}.json`);
  writeFileSync(file, JSON.stringify(config));
  return spawnSync(process.execPath, [script, file], { encoding: "utf8" });
}

test("default config passes", () => {
  const r = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("unknown key fails", () => {
  const r = check({ maxIterations: 10, unknownKey: true });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknownKey/);
});

test("string maxIterations fails", () => {
  const r = check({ maxIterations: "10" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /maxIterations must be integer/);
});

test("maxIterations below 1 fails", () => {
  const r = check({ maxIterations: 0 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /maxIterations must be >= 1/);
});

test("agent-flow keys with valid values pass", () => {
  const r = check({
    maxIterations: 3,
    maxSameFailure: 3,
    branchStrategy: "gitflow",
    mainAutoCommit: false,
    autoPush: false,
    design: "ai",
    stack: { backend: "spring-boot", frontend: "react-vite" },
  });
  assert.equal(r.status, 0, r.stderr);
});

test("an unknown branchStrategy fails", () => {
  const r = check({ branchStrategy: "trunk" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /branchStrategy/);
});

test("design pen is not allowed yet (Not now)", () => {
  const r = check({ design: "pen" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /design/);
});

test("selfCorrect: valid values pass; threshold below 2, unknown keys and wrong types fail", () => {
  assert.equal(check({ selfCorrect: { threshold: 3, userThreshold: 1, autoApply: false } }).status, 0);
  for (const bad of [{ threshold: 1 }, { userThreshold: 0 }, { autoApply: "yes" }, { other: 1 }]) {
    const r = check({ selfCorrect: bad });
    assert.equal(r.status, 1, JSON.stringify(bad));
    assert.match(r.stderr, /selfCorrect|other must NOT have additional properties/);
  }
});

test("docsLanguage accepts en, ko, zh only", () => {
  assert.equal(check({ docsLanguage: "zh" }).status, 0);
  const r = check({ docsLanguage: "fr" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /docsLanguage/);
});

test("checks: a valid list passes; missing fields, bad names and unknown keys fail (pmx-adopt P5)", () => {
  const ok = { name: "gradle-test", cwd: ".", command: "./gradlew test", paths: ["backend/"], needs: ["java"] };
  assert.equal(check({ checks: [ok] }).status, 0);
  assert.equal(check({ checks: [{ ...ok, needs: undefined }] }).status, 0, "needs is optional");
  for (const bad of [{ ...ok, name: "Gradle Test" }, { ...ok, paths: [] }, { ...ok, command: undefined }, { ...ok, other: 1 }, { ...ok, paths: ["/abs/"] }, { ...ok, cwd: "../up" }]) {
    const r = check({ checks: [bad] });
    assert.equal(r.status, 1, JSON.stringify(bad));
    assert.match(r.stderr, /checks|other must NOT have additional properties/);
  }
});

test("mainLanding accepts local and pr only", () => {
  assert.equal(check({ branchStrategy: "main", mainLanding: "pr", autoPush: true }).status, 0);
  assert.equal(check({ mainLanding: "local" }).status, 0);
  const r = check({ mainLanding: "merge" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /mainLanding/);
});
