import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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
    git: { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false },
    design: "ai",
    stack: { backend: "spring-boot", frontend: "react-vite" },
  });
  assert.equal(r.status, 0, r.stderr);
});

test("git: an unknown mergeInto, a missing value or an unknown key fails", () => {
  const fast = { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false };
  const r = check({ git: { ...fast, mergeInto: "trunk" } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /git\/mergeInto/);
  assert.equal(check({ git: { mode: "fast" } }).status, 1, "all five values are written");
  assert.equal(check({ git: { ...fast, other: 1 } }).status, 1);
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

// git-modes success criterion 5: a project on the old keys is told how to move.
test("old git keys fail and say what replaced them, the equivalent git block and the --mode command", () => {
  const r = check({ branchStrategy: "main", mainLanding: "pr", autoPush: true, mainAutoCommit: false });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /old git settings: branchStrategy, mainAutoCommit, mainLanding, autoPush/);
  assert.match(r.stderr, /branchStrategy main\|gitflow -> git\.mergeInto main\|dev/);
  assert.match(r.stderr, /Same behavior as before: "git": \{"mode":"custom","mergeInto":"main","needPR":true,"autoCommit":true,"autoPush":true\}/);
  assert.match(r.stderr, /scripts\/pmx-init --mode custom/);
  const gitflow = check({ branchStrategy: "gitflow" });
  assert.match(gitflow.stderr, /"mergeInto":"dev","needPR":true/);
});

// git-modes success criterion 4: the file explains itself in an editor, and the mode never hides what the values do.
test("schema: every git value has a description, and every choice has its own", () => {
  const schema = JSON.parse(readFileSync(new URL("../../workflow.schema.json", import.meta.url), "utf8"));
  const g = schema.properties.git;
  assert.ok(g.description && g.markdownDescription);
  assert.deepEqual(Object.keys(g.properties), ["mode", "mergeInto", "needPR", "autoCommit", "autoPush", "autoMerge"]);
  for (const [k, v] of Object.entries(g.properties)) {
    assert.ok(v.description?.length > 40, `${k} has a description`);
    if (v.enum) assert.equal(v.markdownEnumDescriptions?.length, v.enum.length, `${k} explains each choice`);
  }
  assert.ok(!["branchStrategy", "mainAutoCommit", "mainLanding", "autoPush"].some((k) => k in schema.properties), "old keys are gone");
});

test("a mode that does not match its values is a note, not a failure", () => {
  const r = check({ git: { mode: "fast", mergeInto: "main", needPR: true, autoCommit: false, autoPush: false } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /git\.mode is "fast" but the values are not the fast preset, so this is "custom"/);
  const quiet = check({ git: { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false } });
  assert.doesNotMatch(quiet.stdout, /note:/);
  const push = check({ git: { mode: "custom", mergeInto: "main", needPR: false, autoCommit: false, autoPush: true } });
  assert.match(push.stdout, /autoPush has no effect while git\.autoCommit is false/);
});

test("config-no-ajv: no outside package; the built-in checker keeps pass and fail, and refuses keywords it does not know", async () => {
  const { validate } = await import("../lib/json-schema.mjs");
  const repo = new URL("../..", import.meta.url).pathname;
  const pkg = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
  assert.ok(!pkg.dependencies?.ajv && !pkg.devDependencies?.ajv, "no ajv in package.json");
  const grep = spawnSync("git", ["grep", "--untracked", "-l", "-E", "from \"ajv|(require|import)\\([\"']ajv", "--", "scripts/"], { cwd: repo, encoding: "utf8" });
  assert.equal(grep.stdout.trim(), "", "nothing in scripts/ imports ajv");
  assert.equal(check({ maxIterations: 3, docsLanguage: "ko" }).status, 0);
  for (const [bad, where] of [[{ unknownKey: 1 }, /unknownKey/], [{ maxIterations: "3" }, /maxIterations/], [{ docsLanguage: "fr" }, /docsLanguage/], [{ maxIterations: 0 }, /maxIterations/],
    [{ checks: [{ name: "Bad Name", cwd: ".", command: "x", paths: ["a/"] }] }, /checks/], [{ checks: [{ name: "a", cwd: ".", paths: ["a/"] }] }, /command/]]) {
    const r = check(bad);
    assert.equal(r.status, 1, JSON.stringify(bad));
    assert.match(r.stderr, where);
  }
  const s = { type: "object", properties: { a: { type: "integer", minimum: 1 } }, additionalProperties: false };
  assert.throws(() => validate({ type: "object", unevaluatedProperties: false }, {}), /unevaluatedProperties/);
  assert.deepEqual(validate(s, { a: 2 }), []);
  assert.ok(validate(s, { a: 0 }).length);
});

test("the built-in checker refuses keys named like Object.prototype members, as ajv did", async () => {
  const { validate } = await import("../lib/json-schema.mjs");
  const s = { type: "object", required: ["a"], properties: { a: { type: "integer" }, git: { type: "object", properties: {}, additionalProperties: false } }, additionalProperties: false };
  for (const key of ["constructor", "toString", "hasOwnProperty", "__proto__"]) {
    assert.ok(validate(s, JSON.parse(`{"a": 1, "${key}": 1}`)).some((e) => e.path === key), key);
    assert.ok(validate(s, JSON.parse(`{"a": 1, "git": {"${key}": 1}}`)).some((e) => e.path === `git/${key}`), `git/${key}`);
  }
  assert.ok(validate({ type: "object", required: ["toString"] }, {}).length, "required is the value's own key");
  assert.equal(check({ constructor: 1 }).status, 1);
});
