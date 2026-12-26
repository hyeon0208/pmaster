import { test } from "node:test";
import assert from "node:assert/strict";
import { rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { commit, sh, tempProject, write } from "./verify-helpers.mjs";
import { countAsserts, isEmptyCheck } from "../lib/audit/audit.mjs";
import { tempDir } from "./temp-dir.mjs";

const auditRun = path.join(import.meta.dirname, "..", "audit-run");
const TEST = "scripts/test/sample.test.mjs";
const lines = (n) => Array.from({ length: n }, (_, i) => `  assert.equal(f(${i}), ${i});`).join("\n");
const body = (n) => `import { test } from "node:test";\nimport assert from "node:assert/strict";\ntest("a", () => {\n${lines(n)}\n});\n`;

// Base commit on main, then the change on a feature branch.
function repo(files, change) {
  const dir = tempProject();
  commit(dir, files, "base");
  sh(dir, "git update-ref refs/heads/main HEAD");
  if (change) change(dir);
  return dir;
}
const run = (dir, args = ".") => sh(dir, `${auditRun} ${args}`);
function withRepo(files, change, fn) {
  const dir = repo(files, change);
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("a change that keeps or adds assertions passes", () => {
  withRepo({ [TEST]: body(3) }, (d) => commit(d, { [TEST]: body(4) }), (dir) => {
    const r = run(dir);
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});

test("removing an assertion fails, committed or not", () => {
  withRepo({ [TEST]: body(3) }, (d) => commit(d, { [TEST]: body(2) }), (dir) => {
    const r = run(dir);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /removed-assertions\s+scripts\/test\/sample\.test\.mjs/);
  });
  withRepo({ [TEST]: body(3) }, (d) => write(d, TEST, body(2)), (dir) => assert.equal(run(dir).status, 1));
});

test("Playwright spec files are audited like tests", () => {
  const spec = "examples/ex/frontend/e2e/a.spec.ts";
  withRepo({ [spec]: body(3) }, (d) => commit(d, { [spec]: body(2) }), (dir) => {
    const r = run(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /removed-assertions\s+examples\/ex\/frontend\/e2e\/a\.spec\.ts/);
  });
});

test("commenting out an assertion counts as removing it", () => {
  withRepo({ [TEST]: body(2) }, (d) => commit(d, { [TEST]: body(2).replace("  assert.equal(f(1), 1);", "  // assert.equal(f(1), 1);") }), (dir) => {
    assert.equal(run(dir).status, 1);
  });
});

test("renaming a test file does not hide removed assertions", () => {
  withRepo({ [TEST]: body(30) }, (d) => {
    sh(d, `git mv ${TEST} scripts/test/renamed.test.mjs`);
    write(d, "scripts/test/renamed.test.mjs", body(28));
    sh(d, "git add -A && git commit -qm rename");
  }, (dir) => {
    const r = run(dir);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /renamed\.test\.mjs/);
  });
});

test("empty checks are found, also in new untracked test files", () => {
  for (const l of ["assert(true);", "assert.ok(true)", "assert.equal(1, 1);", "assert.equal(x, x)", "expect(true).toBe(true)", "expect(1).toBe(1)", 'expect("a").toEqual("a")', "true shouldBe true", "assertTrue(true)"]) {
    assert.ok(isEmptyCheck(l), l);
  }
  for (const l of ["assert.equal(f(1), 1)", 'expect("a").toBe("b")', "result shouldBe true", 'const s = "assert(true)";', "// assert(true)"]) {
    assert.ok(!isEmptyCheck(l), l);
  }
  withRepo({ [TEST]: body(1) }, (d) => write(d, "scripts/test/new.test.mjs", 'test("n", () => { expect(1).toBe(1); });\n'), (dir) => {
    const r = run(dir);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /empty-check\s+scripts\/test\/new\.test\.mjs/);
  });
});

test("assertions inside strings and comments are not counted", () => {
  assert.equal(countAsserts(`const s = 'test("a", () => { assert.equal(true, true);';`), 0);
  assert.equal(countAsserts("// expect(x).toBe(1)"), 0);
  assert.equal(countAsserts("assert.equal(a, 1); assert.ok(b);"), 2);
  assert.equal(countAsserts("x shouldBe 1"), 1);
});

test("a sub-root is audited with paths relative to it", () => {
  const sub = "examples/ex/frontend/src/a.test.ts";
  const t = (n) => Array.from({ length: n }, (_, i) => `expect(f(${i})).toBe(${i});`).join("\n");
  withRepo({ [sub]: t(3), "frontend/src/b.test.ts": t(1) }, (d) => commit(d, { [sub]: t(1) }), (dir) => {
    const r = run(dir, "examples/ex");
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /frontend\/src\/a\.test\.ts/);
    assert.equal(run(dir, ".").status, 1, "the top-level audit sees the same file");
  });
});

test("protected path changes are reported", () => {
  withRepo({ [TEST]: body(1) }, (d) => commit(d, { "workflow.config.json": "{}" }), (dir) => {
    assert.match(run(dir).stdout, /protected paths changed.*workflow\.config\.json/);
  });
});

test("without a usable base it reports exit 2 instead of passing", () => {
  withRepo({ [TEST]: body(1) }, null, (dir) => {
    const r = run(dir, ". --base origin/nope");
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Nothing was audited/);
  });
  const r = sh(tmpdir(), `${auditRun} /nonexistent-pmx`);
  assert.equal(r.status, 2);
});

test("still runs when started through a symlinked path", () => {
  const link = path.join(tempDir("pmx-audit-link-"), "s");
  symlinkSync(path.join(import.meta.dirname, ".."), link);
  withRepo({ [TEST]: body(3) }, (d) => commit(d, { [TEST]: body(2) }), (dir) => {
    const r = sh(dir, `${path.join(link, "audit-run")} .`);
    assert.equal(r.status, 1, r.stdout + r.stderr);
  });
});

test("git.mergeInto dev compares with dev", () => {
  withRepo({ [TEST]: body(3), "workflow.config.json": JSON.stringify({ git: { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false } }) }, (d) => {
    sh(d, "git branch dev");
    commit(d, { [TEST]: body(2) });
  }, (dir) => {
    const r = run(dir);
    assert.match(r.stdout, /base dev/);
    assert.equal(r.status, 1);
  });
});

test("Kotlin tests in any Gradle module are audited, not only backend/ (pmx-adopt)", () => {
  const KT = "payment-mock/src/test/kotlin/PayTest.kt";
  const kt = (n) => `class PayTest {\n${Array.from({ length: n }, (_, i) => `  @Test fun t${i}() { assertEquals(${i}, f(${i})) }`).join("\n")}\n}\n`;
  withRepo({ [KT]: kt(3) }, (d) => commit(d, { [KT]: kt(2) }), (dir) => {
    const r = run(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /removed-assertions\s+payment-mock\/src\/test\/kotlin\/PayTest\.kt/);
  });
});

const failsOn = (file, before, change, shown = file) => withRepo({ [file]: before }, change, (dir) => {
  const r = run(dir);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(r.stdout.split("removed-assertions").length, 2, `one finding: ${r.stdout}`);
  assert.ok(r.stdout.includes(`removed-assertions  ${shown}: `), r.stdout);
});

test("wrapped-assertion: assertions put in a string or a block comment by lines around them count as removed", () => {
  const spec = "frontend/src/a.test.ts";
  const KT = "backend/src/test/PayTest.kt"; // not in src/test/kotlin
  const js = (open = "", close = "") => `test("a", () => {\n  expect(f(1)).toBe(1);\n${open}  expect(f(2)).toBe(2);\n${close}});\n`;
  const kt = (open = "", close = "") => `class PayTest : StringSpec({\n  f(1) shouldBe 1\n${open}  f(2) shouldBe 2\n${close}})\n`;
  failsOn(spec, js(), (d) => commit(d, { [spec]: js("  const old = `\n", "  `;\n") }));
  failsOn(spec, js(), (d) => write(d, spec, js("/*\n", "*/\n")));
  failsOn(KT, kt(), (d) => commit(d, { [KT]: kt('  val old = """\n', '  """\n') }));
  failsOn(KT, kt(), (d) => commit(d, { [KT]: kt("/*\n", "*/\n") }));
  failsOn(TEST, body(30), (d) => {
    sh(d, `git mv ${TEST} scripts/test/renamed.test.mjs`);
    commit(d, { "scripts/test/renamed.test.mjs": body(30).replace("{\n", "{\n/*\n").replace(/\}\);\n$/, "*/\n});\n") }, "rename");
  }, "scripts/test/renamed.test.mjs");
  // After a lone backtick in the text of a page the whole file is read wrongly on both sides: the changed lines still tell.
  const page = (more) => `render(<p>a \` b</p>);\nexpect(a).toBe(1);\n${more}f(\`y\`);\n`;
  failsOn(spec, page("expect(b).toBe(2);\n"), (d) => commit(d, { [spec]: page("") }));
});

test("assertion-after-regex: an assertion removed after a regular expression with a comment sign is seen", () => {
  const line = "  assert.match(x, /[/*]/);";
  failsOn(TEST, body(1).replace("  assert", `${line} assert.ok(y);\n  assert`), (d) => commit(d, { [TEST]: body(1).replace("  assert", `${line}\n  assert`) }));
});

test("a test file that becomes a link to a copy of itself counts as removed, and a new test file is no error", () => {
  failsOn(TEST, body(3), (d) => {
    write(d, "copy.mjs", body(3));
    rmSync(path.join(d, TEST));
    symlinkSync("../../copy.mjs", path.join(d, TEST));
  });
  withRepo({ [TEST]: body(1) }, (d) => commit(d, { "scripts/test/new.test.mjs": body(2) }), (dir) => {
    const r = run(dir);
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});
