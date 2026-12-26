// revert-in-ci (T-074): in CI a change that exactly undoes one commit gets no exception for the tests it removes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReport } from "../lib/auto/report.mjs";
import { commit, sh, tempProject, verify } from "./verify-helpers.mjs";

const TEST = "scripts/test/a.test.mjs";
const body = 'import { test } from "node:test";\nimport assert from "node:assert/strict";\ntest("a", () => {\n  assert.equal(1 + 1, 2);\n});\n';
// These tests run in CI and in Claude Code sessions too, so every run says itself where it is.
const PERSON = { CLAUDECODE: "", CI: "", GITHUB_ACTIONS: "" };
const IN_CI = { GITHUB_ACTIONS: { ...PERSON, GITHUB_ACTIONS: "true" }, CI: { ...PERSON, CI: "false" } }; // any value counts

// main has a commit that added a test (or, with before, changed that file); the branch feat then changes it. Returns the
// folder and that commit.
function project(change, before) {
  const dir = tempProject();
  sh(dir, "git switch -q main");
  if (before) commit(dir, { [TEST]: before }, "the test as it was");
  commit(dir, { [TEST]: body }, "add a test");
  const sha = sh(dir, "git rev-parse HEAD").stdout.trim();
  sh(dir, "git switch -qC feat");
  change(dir);
  return { dir, sha };
}
const revert = (dir) => assert.equal(sh(dir, "git revert --no-edit HEAD").status, 0);
const verifyRun = (dir, env) => verify(dir, "", env);
const auditRun = (dir, env, more = "") => sh(dir, `scripts/audit-run .${more}`, env);

test("ci-refuses: an exact revert that removes a test fails verify and audit-run in CI", () => {
  // Given a branch that only reverts the last commit of main
  const { dir } = project(revert);
  for (const [name, env] of Object.entries(IN_CI)) {
    // When the checks run where only this variable is set
    const v = verifyRun(dir, env);
    const a = auditRun(dir, env);
    // Then both refuse the removed test
    assert.equal(v.status, 1, `${name}: ${v.stdout}${v.stderr}`);
    assert.match(v.stdout, /^verify: NOT VERIFIED/m, name);
    assert.match(v.stdout, /fewer tests than the merge-base/, name);
    assert.equal(a.status, 1, `${name}: ${a.stdout}${a.stderr}`);
    assert.match(a.stdout, /removed-assertions\s+scripts\/test\/a\.test\.mjs/, name);
  }
});

test("ci-refuses: also in a Claude Code session in CI, with the same reason", () => {
  const { dir, sha } = project(revert);
  for (const [name, env] of Object.entries(IN_CI)) {
    const both = { ...env, CLAUDECODE: "1" };
    for (const r of [verifyRun(dir, both), auditRun(dir, both)]) {
      assert.equal(r.status, 1, `${name}: ${r.stdout}${r.stderr}`);
      assert.match(r.stdout, new RegExp(`exact revert of ${sha.slice(0, 12)}: CI \\(${name} is set\\)`), name);
      assert.doesNotMatch(r.stdout, /are allowed|Restore the tests/, name);
    }
  }
});

test("ci-refuses: an exact revert that skips a test again fails verify in CI and passes a person's own run", () => {
  // Given a commit on main that turned a skipped test on, and a branch that reverts it
  const skipped = body.replace('"a", ', `"a", { skip: ${true} }, `); // the number of tests stays; verify counts skip marks in this file too
  const { dir, sha } = project(revert, skipped);
  for (const [name, env] of Object.entries(IN_CI)) {
    const v = verifyRun(dir, env);
    assert.equal(v.status, 1, `${name}: ${v.stdout}${v.stderr}`);
    assert.match(v.stdout, /more skipped or disabled tests than the merge-base/, name);
    assert.doesNotMatch(v.stdout, /fewer tests than/, `control, ${name}`);
    assert.match(v.stdout, new RegExp(`exact revert of ${sha.slice(0, 12)}: CI \\(${name} is set\\)`), name);
    assert.doesNotMatch(v.stdout, /are allowed|Make the test pass/, name);
  }
  const own = verifyRun(dir, PERSON);
  assert.equal(own.status, 0, own.stdout + own.stderr);
  assert.match(own.stdout, new RegExp(`exact revert of ${sha.slice(0, 12)}: .*are allowed`));
});

test("says-why: CI names the commit, the variable and what a person does", () => {
  const { dir, sha } = project(revert);
  for (const [name, env] of Object.entries(IN_CI)) {
    for (const r of [verifyRun(dir, env), auditRun(dir, env)]) {
      const line = r.stdout.split("\n").find((l) => l.includes(`exact revert of ${sha.slice(0, 12)}`));
      assert.ok(line, `${name}: ${r.stdout}`);
      assert.match(line, new RegExp(`\\b${name} is set\\b`));
      assert.match(line, /a person checks what it removes/);
      assert.doesNotMatch(r.stdout, /are allowed|Restore the tests/);
    }
  }
});

test("says-why: also when the workflow keeps audit-run's output in the checkout", () => {
  const { dir, sha } = project(revert);
  const r = auditRun(dir, IN_CI.GITHUB_ACTIONS, " | tee audit-run.txt");
  assert.match(r.stdout, new RegExp(`exact revert of ${sha.slice(0, 12)}`));
});

test("says-why: removing a test in another way gets no such sentence", () => {
  const { dir } = project((d) => {
    sh(d, `git rm -q ${TEST}`);
    commit(d, { "note.txt": "more than a revert\n" }, "drop the test");
  });
  for (const r of [verifyRun(dir, IN_CI.GITHUB_ACTIONS), auditRun(dir, IN_CI.GITHUB_ACTIONS)]) {
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /exact revert/);
  }
});

test("own-run: a person's own run still lets the revert through and says CI does not", () => {
  const { dir, sha } = project(revert);
  const v = verifyRun(dir, PERSON);
  const a = auditRun(dir, PERSON);
  assert.equal(v.status, 0, v.stdout + v.stderr);
  assert.match(v.stdout, /^verify: VERIFIED/m);
  assert.equal(a.status, 0, a.stdout + a.stderr);
  assert.match(a.stdout, /audit-run: PASS/);
  for (const r of [v, a]) {
    const line = r.stdout.split("\n").find((l) => l.includes(`exact revert of ${sha.slice(0, 12)}`));
    assert.match(line ?? "", /are allowed/);
    assert.match(line, /CI does not allow it/);
  }
});

test("report-line: the report says CI fails such a revert and how a person merges it, in every language", () => {
  const run = (lang) => ({ id: "r1", lang, status: "done", startedAt: "2026-12-22T00:00:00Z", endedAt: "2026-12-22T01:00:00Z", tasks: [{ id: "T-1", title: "x", status: "merged", pr: 1 }] });
  const says = {
    ko: [/Revert 버튼/, /CI가 실패/, /합친 뒤 바로 다시 켜/],
    en: [/Revert button/, /CI fails/, /turn it back on right after the merge/],
    zh: [/Revert 按钮/, /CI 会失败/, /合并后立即重新开启/],
  };
  for (const [lang, parts] of Object.entries(says)) {
    const line = buildReport(run(lang), { repo: "o/r" }).body.split("\n").find((l) => l.includes("Revert"));
    for (const re of [...parts, /Do not allow bypassing the above settings/]) assert.match(line ?? "", re, lang);
  }
});
