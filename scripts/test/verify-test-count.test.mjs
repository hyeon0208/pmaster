import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { isTestFile, measure } from "../lib/verify/test-count.mjs";
import { commit, tempProject, verify, write } from "./verify-helpers.mjs";

// Samples live in a fixture file: written here as strings, their skip markers would be counted in this repo.
const S = JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures", "test-count-samples.json"), "utf8"));
const KT = S.kotlin.file;

test("Kotest BehaviorSpec: counts Then, not .then( calls; x-prefix, enabled = false, ! and @Disabled count as skips", () => {
  assert.deepEqual(measure(KT, S.kotlin.twoThens), { tests: 2, skips: 0 });
  assert.deepEqual(measure(KT, S.kotlin.oneDisabled), { tests: 1, skips: 1 });
  assert.equal(measure(KT, S.kotlin.enabledFalse).skips, 1);
  assert.equal(measure(KT, S.kotlin.bang).skips, 1);
  assert.equal(measure(KT, S.kotlin.junitDisabled).skips, 1);
});

test("vitest and node:test: it/test counted, skip markers counted separately", () => {
  const f = "frontend/src/a.test.tsx";
  assert.deepEqual(measure(f, S.js.plain), { tests: 2, skips: 0 });
  assert.deepEqual(measure(f, S.js.skipped), { tests: 0, skips: 3 });
  assert.equal(measure("scripts/test/x.test.mjs", S.js.nodeSkip).skips, 1);
  assert.equal(measure("scripts/test/x.test.mjs", S.js.conditionalSkip).skips, 0);
});

test("fixture and node_modules folders are not test files", () => {
  assert.equal(isTestFile("frontend/eslint-fixtures/todo/bad.test.ts"), false);
  assert.equal(isTestFile("backend/src/test/fixtures/x/Bad.kt"), false);
  assert.equal(isTestFile("frontend/node_modules/x/a.test.js"), false);
  assert.equal(isTestFile("backend/src/test/kotlin/A.kt"), true);
});

test("deleting a test against the merge-base fails verify and names the file", () => {
  const dir = tempProject({ [KT]: S.kotlin.twoThens });
  commit(dir, { [KT]: S.kotlin.oneThen });
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fewer tests than the merge-base \(backend\/src\/test\/kotlin\/com\/example\/ItemTest\.kt 2 -> 1\)/);
});

test("disabling a test fails verify, even before it is committed", () => {
  const dir = tempProject({ [KT]: S.kotlin.twoThens });
  write(dir, KT, S.kotlin.oneDisabled);
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /more skipped or disabled tests than the merge-base \(backend\/src\/test\/kotlin\/com\/example\/ItemTest\.kt 0 -> 1\)/);
});

test("deleting a whole test file fails; adding tests passes", () => {
  const dir = tempProject({ "scripts/test/a.test.mjs": S.js.one });
  rmSync(path.join(dir, "scripts/test/a.test.mjs"));
  assert.equal(verify(dir).status, 1);
  write(dir, "scripts/test/a.test.mjs", S.js.two);
  assert.equal(verify(dir).status, 0);
});

test("a deleted test fails even when another file adds more tests", () => {
  const dir = tempProject({ [KT]: S.kotlin.twoThens });
  write(dir, KT, S.kotlin.oneThen);
  write(dir, "scripts/test/new.test.mjs", S.js.two);
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /ItemTest\.kt 2 -> 1/);
});

test("commented-out tests are not counted; skipIf, concurrent.skip and @Disabled* variants are skips", () => {
  assert.equal(measure(KT, S.kotlin.commentedOut).tests, 1);
  assert.equal(measure(KT, S.kotlin.junitDisabledIf).skips, 1);
  assert.deepEqual(measure("frontend/a.test.ts", S.js.commentedOut), { tests: 1, skips: 0 });
  assert.equal(measure("frontend/a.test.ts", S.js.skipIf).skips, 2);
});

test("a moved test file is compared under its new path, not as a deletion", () => {
  const dir = tempProject({ [KT]: S.kotlin.twoThens });
  const moved = KT.replace("com/example/", "com/example/renamed/");
  write(dir, moved, S.kotlin.twoThens);
  rmSync(path.join(dir, KT));
  commit(dir, {}, "move");
  assert.equal(verify(dir).status, 0);
  write(dir, moved, S.kotlin.oneThen);
  assert.equal(verify(dir).status, 1);
});

test("a moved test file with a Korean path is compared under its new path, not as a deletion (git -z)", () => {
  const from = KT.replace("com/example/", "com/example/기능/");
  const dir = tempProject({ [from]: S.kotlin.twoThens });
  const moved = KT.replace("com/example/", "com/example/주문/");
  write(dir, moved, S.kotlin.twoThens);
  rmSync(path.join(dir, from));
  commit(dir, {}, "move");
  assert.equal(verify(dir).status, 0);
});

const countsTests = (file, samples) => {
  const wrong = samples.filter(({ text, tests }) => measure(file, text).tests !== tests);
  assert.deepEqual(wrong.map((s) => s.why), []);
};

test("count-js-text: comment signs in strings, templates, regular expressions and line comments hide no test", () => {
  const { js, regexAfter, divisionAfter } = S.text;
  const after = ({ text, tests, starts }) => starts.map((start) => ({ why: `after "${start}"`, text: text.replace("@", () => start), tests }));
  countsTests("frontend/src/a.test.tsx", [...js, ...after(regexAfter), ...after(divisionAfter)]);
});

test("count-kotlin-text: comment signs in strings, raw strings, characters and backtick names hide no test", () => {
  countsTests(KT, S.text.kotlin);
});

test("count-kotlin-nested: a Kotlin block comment ends at its own end, not at that of a comment inside it", () => {
  countsTests(KT, S.text.nested);
});

test("count-deleted-between: a test deleted or disabled between two strings with comment signs fails verify", () => {
  for (const [file, s] of [[S.between.js.file, S.between.js], [KT, S.between.kotlin]]) {
    const dir = tempProject({ [file]: s.all });
    write(dir, file, s.deleted);
    const deleted = verify(dir);
    assert.equal(deleted.status, 1, deleted.stdout);
    assert.ok(deleted.stdout.includes(`fewer tests than the merge-base (${file} 3 -> 2)`), deleted.stdout);
    write(dir, file, s.disabled);
    const disabled = verify(dir);
    assert.equal(disabled.status, 1, disabled.stdout);
    assert.ok(disabled.stdout.includes(`more skipped or disabled tests than the merge-base (${file} 0 -> 1)`), disabled.stdout);
  }
});

test("wrapped-test: a test wrapped in a string fails verify like a deleted one", () => {
  const { js, kotlin } = S.wrapped;
  const said = (file, before, after) => {
    const dir = tempProject({ [file]: before });
    write(dir, file, after);
    const r = verify(dir);
    assert.equal(r.status, 1, `${file}: ${r.stdout}`);
    return r.stdout;
  };
  for (const [file, s] of [[js.file, js], [KT, kotlin]]) {
    const out = said(file, s.all, s.wrapped);
    assert.ok(out.includes(`fewer tests than the merge-base (${file} 3 -> 2)`), out);
  }
  // A lone backtick in the text of a page hides the tests after it on both sides: the count that takes strings in still drops.
  const out = said(js.file, js.misread, js.misreadDeleted);
  assert.ok(out.includes(`fewer tests than the merge-base (${js.file} 3 -> 2`), out);
});

test("shape-in-text: a test shape that starts in a string, a name or a regular expression is not counted; skip marks are, as before", () => {
  for (const [file, samples] of [[S.wrapped.js.file, S.inText.js], [KT, S.inText.kotlin]]) {
    const wrong = samples.filter(({ text, tests, skips }) => {
      const m = measure(file, text);
      return m.tests !== tests || m.skips !== skips;
    });
    assert.deepEqual(wrong.map((s) => s.why), []);
  }
});
