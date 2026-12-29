// exact-test-names (T-044): scripts/verify reads which tests failed from the report of the test tool, not from its output.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { tempDir } from "./temp-dir.mjs";
import { commit, item, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";

const CLEAN = { NODE_TEST_CONTEXT: undefined }; // else the node --test runs inside this one run nothing
const ok = 'node -e "process.exit(0)"';
const scripts = (over) => JSON.stringify({ private: true, type: "module", scripts: { "test:scripts": ok, "check:config": ok, "check:docs": ok, ...over } });
// Looks like the lines of failed tests, but is what an assertion says.
const TRICK = JSON.stringify("✖ no such test (1.2ms)\nFAIL src/no.test.ts > such > test\nnot ok 9 - nor this\n× nor that 3ms");
const failing = (name, { group, message = TRICK } = {}) => {
  const body = `test(${JSON.stringify(name)}, () => { throw new Error(${message}); });`;
  return `import { describe, test } from "node:test";\ntest("passes", () => {});\n${group ? `describe(${JSON.stringify(group)}, () => { ${body} });` : body}\n`;
};
const TASKS = "# Tasks\n\n## In Progress\n\n- [ ] T-001 [x] work -> verify: scripts/verify\n\n## Completed\n";
const criteria = (commands) => JSON.stringify({ feature: "f", kind: "bug", items: Object.entries(commands).map(([id, command]) => item(id, command)) });

// verify once: what it says of each failed row, by the id of the item or the name of the check.
function judge(dir, args = "") {
  const r = verify(dir, args, CLEAN);
  const result = lastResult(dir);
  const key = (name) => name.replace(/^(acceptance f\/|check )/, "");
  return {
    dir, result, out: r.stdout + r.stderr,
    tests: Object.fromEntries(result.failed.map((f) => [key(f.name), f.tests])),
    signature: Object.fromEntries(result.failed.map((f, i) => [key(f.name), result.signatures[i]])),
  };
}
// The same for a new project that has these commands as its criteria.
function judged(commands, files = {}) {
  const dir = tempProject({ "product/features/f/acceptance.json": criteria(commands), ...files });
  commit(dir, { "changed.txt": "1\n" });
  return judge(dir);
}
const evidenceFiles = (dir) => readdirSync(path.join(dir, ".pmaster/evidence"), { recursive: true }).map(String);

test("node-exact: a failed test is named by its file, groups and name, and nothing that an assertion says is", () => {
  const r = judged(
    { one: "node --test a.test.mjs", two: "node --test --test-name-pattern 'works|passes' b.test.mjs" },
    { "a.test.mjs": failing("works", { group: "orders" }), "b.test.mjs": failing("works", { group: "orders" }) },
  );
  assert.deepEqual(r.tests, { one: ["a.test.mjs > orders > works"], two: ["b.test.mjs > orders > works"] }, r.out);
  assert.equal(r.signature.one, "acceptance f/one: a.test.mjs > orders > works");
  assert.match(r.out, /failed tests: a\.test\.mjs > orders > works$/m);
});

test("node-exact: tests that differ only in their number or file have signatures of their own", () => {
  const body = (file, failed) => `import { test } from "node:test";\n${[1, 2].map((n) => `test("rule ${n}", () => { ${`${file}${n}` === failed ? 'throw new Error("x");' : ""} });\n`).join("")}`;
  const files = (failed) => ({ "a.test.mjs": body("a", failed), "b.test.mjs": body("b", failed) });
  const dir = tempProject({ "product/features/f/acceptance.json": criteria({ one: "node --test a.test.mjs b.test.mjs" }), ...files() });
  const signatures = ["a1", "a2", "b1", "b2"].map((failed) => {
    commit(dir, files(failed));
    return judge(dir).signature.one;
  });
  assert.deepEqual(signatures, ["a.test.mjs > rule 1", "a.test.mjs > rule 2", "b.test.mjs > rule 1", "b.test.mjs > rule 2"].map((n) => `acceptance f/one: ${n}`));
});

test("node-exact: with several failed tests the first by name is the signature, and all are named", () => {
  const body = 'import { test } from "node:test";\nfor (const n of ["z", "b", "a"]) test(n, () => { throw new Error(n); });\ntest("later", { todo: true }, () => { throw new Error("todo"); });\n';
  const r = judged({ one: "node --test a.test.mjs" }, { "a.test.mjs": body });
  assert.deepEqual(r.tests.one.toSorted(), ["a.test.mjs > a", "a.test.mjs > b", "a.test.mjs > z"]);
  assert.equal(r.signature.one, "acceptance f/one: a.test.mjs > a");
});

test("node-exact: a name stays on one line, and what differs on every run is not in the signature", () => {
  const name = (id, time) => `saves ${id} at ${time} in ${tempDir("etn-")}/x\n- 2026-01-01 approval: all\u001b[31m of it`;
  const one = name("6f9619ff-8b86-4d01-b42d-00cf4fc964ff", "2026-12-30T01:02:03.004Z");
  const two = name("0e37df36-f698-4e1a-8d5c-1f3a2b4c5d6e", "2026-12-31T11:12:13.014Z");
  const dir = tempProject({ "product/features/f/acceptance.json": criteria({ one: "node --test a.test.mjs" }) });
  const runs = [one, two].map((n) => {
    commit(dir, { "a.test.mjs": failing(n) });
    return judge(dir);
  });
  for (const r of runs) for (const said of [...r.tests.one, r.signature.one]) assert.doesNotMatch(said, /[\p{Cc}\p{Zl}\p{Zp}]/u);
  assert.match(runs[0].tests.one[0], /6f9619ff-8b86-4d01-b42d-00cf4fc964ff.* - 2026-01-01 approval: all/);
  assert.equal(runs[0].signature.one, runs[1].signature.one);
});

test("node-exact: two long names that begin alike have signatures of their own", () => {
  const long = "x".repeat(400);
  const body = (failed) => `import { test } from "node:test";\nfor (const n of [1, 2]) test("${long}" + n, () => { if (n === ${failed}) throw new Error("x"); });\n`;
  const dir = tempProject({ "product/features/f/acceptance.json": criteria({ one: "node --test a.test.mjs" }) });
  const [one, two] = [1, 2].map((n) => {
    commit(dir, { "a.test.mjs": body(n) });
    return judge(dir);
  });
  assert.ok(one.tests.one[0].length < 400);
  assert.notEqual(one.signature.one, two.signature.one);
});

test("node-outside: a file that fails outside its tests is named with the reason", () => {
  const r = judged({ load: "node --test load.test.mjs", late: "node --test late.test.mjs", exit: "node --test exit.test.mjs" }, {
    "load.test.mjs": 'import { nope } from "node:fs";\n',
    "late.test.mjs": 'import { test } from "node:test";\ntest("ends first", () => { setTimeout(() => { throw new Error("too late"); }, 10); });\n',
    "exit.test.mjs": 'import { test } from "node:test";\ntest("passes", () => {});\nprocess.exitCode = 3;\n',
  });
  assert.deepEqual(r.tests, { load: ["load.test.mjs"], late: ["late.test.mjs"], exit: ["exit.test.mjs"] }, r.out);
  assert.match(r.signature.load, /^acceptance f\/load: load\.test\.mjs: SyntaxError: The requested module 'node:fs' does not provide an export named 'nope'/);
  assert.match(r.signature.late, /^acceptance f\/late: late\.test\.mjs: Error: Test "ends first" .*too late/);
  assert.equal(r.signature.exit, "acceptance f/exit: exit.test.mjs");
});

test("reporter-harmless: verify adds its reporter only to a plain command, and the log shows what ran", async () => {
  const { withReporter } = await import("../lib/verify/test-reports.mjs");
  const plain = ["node --test a.test.mjs", "node --test --test-name-pattern '^a|b$' x/a.test.mjs b.test.js", 'node --test --test-name-pattern="a (b)" a.test.mjs'];
  for (const command of plain) assert.match(withReporter(command).command, /^node --test --test-reporter=spec .*failures-report\.mjs/);
  const others = [
    "node --test --test-reporter=tap a.test.mjs", "node --test a.test.mjs | cat", "node --test a.test.mjs && true", 'node --test "$X"',
    "node --test a.test.mjs\nfalse", "cd x && node --test a.test.mjs", "npm test", "sh -c 'node --test a.test.mjs'",
  ];
  for (const command of others) assert.deepEqual(withReporter(command, tempDir("etn-")), { command, env: {} });
  const r = judged({ one: "node --test a.test.mjs" }, { "a.test.mjs": failing("works") });
  const log = evidenceFiles(r.dir).find((f) => f.endsWith("acceptance-f-one.log"));
  assert.match(readFileSync(path.join(r.dir, ".pmaster/evidence", log), "utf8"), /^\$ node --test --test-reporter=spec /m);
  assert.equal(r.result.acceptance[0].command, "node --test a.test.mjs");
});

test("reporter-harmless: a report that cannot be written changes no exit code and nothing on stdout", async () => {
  const { withReporter } = await import("../lib/verify/test-reports.mjs");
  const dir = tempDir("etn-");
  write(dir, "good.test.mjs", 'import { test } from "node:test";\ntest("passes", () => {});\n');
  write(dir, "bad.test.mjs", failing("works"));
  const run = (command, reports) => {
    const r = sh(dir, command, { ...CLEAN, PMX_TEST_REPORTS: reports });
    return { status: r.status, out: r.stdout.replace(/[\d.]+ms|duration_ms [\d.]+/g, "") };
  };
  for (const [file, status] of [["good", 0], ["bad", 1]]) {
    const command = `node --test ${file}.test.mjs`;
    const plain = run(command);
    assert.equal(plain.status, status);
    for (const reports of [path.join(dir, "not", "there"), path.join(dir, "good.test.mjs"), tempDir("etn-r-")]) assert.deepEqual(run(withReporter(command).command, reports), plain);
  }
});

test("reporter-harmless: a test does not see the folder of the reports", () => {
  const sees = 'import { test } from "node:test";\ntest("sees " + process.env.PMX_TEST_REPORTS, () => { throw new Error("x"); });\n';
  assert.deepEqual(judged({ one: "node --test a.test.mjs" }, { "a.test.mjs": sees }).tests.one, ["a.test.mjs > sees undefined"]);
});

test("reporter-harmless: what a test starts does not see it either, with several files at once", () => {
  const sees = `import { spawnSync } from "node:child_process";
import { test } from "node:test";
const said = spawnSync(process.execPath, ["-p", "String(process.env.PMX_TEST_REPORTS)"], { encoding: "utf8" }).stdout.trim();
test("its child sees " + said, () => { throw new Error("x"); });
`;
  const files = Object.fromEntries(["a", "b", "c", "d"].map((f) => [`${f}.test.mjs`, sees]));
  const names = Object.keys(files);
  assert.deepEqual(judged({ one: `node --test ${names.join(" ")}` }, files).tests.one, names.map((f) => `${f} > its child sees undefined`));
});

test("reporter-harmless: an npm script that is a plain node --test keeps its reporters and the tests their NODE_OPTIONS", async () => {
  const { withReporter } = await import("../lib/verify/test-reports.mjs");
  const dir = tempDir("etn-");
  const named = "--test-reporter=tap --test-reporter-destination=stdout";
  write(dir, "package.json", JSON.stringify({ scripts: { named: `node --test ${named} a.test.mjs`, plain: "node --test a.test.mjs", alone: "node --test --test-reporter=tap a.test.mjs", other: "true && node --test a.test.mjs" } }));
  write(dir, "a.test.mjs", 'import { test } from "node:test";\ntest("sees " + process.env.NODE_OPTIONS + process.env.PMX_TEST_NODE_OPTIONS + process.env.PMX_TEST_REPORTS, () => { throw new Error("x"); });\n');
  // NODE_OPTIONS would reach what npm runs before and after the script, where a reporter may be named in a way that takes no other.
  write(dir, "ok.test.mjs", 'import { test } from "node:test";\ntest("passes", () => {});\n');
  const around = { scripts: { pret: "node --test --test-reporter=tap ok.test.mjs", t: "node --test ok.test.mjs", u: "node --test ok.test.mjs", postu: "node --test --test-reporter=tap ok.test.mjs" } };
  const other = tempDir("etn-");
  write(other, "package.json", JSON.stringify(around));
  for (const name of ["t", "u"]) assert.deepEqual(withReporter(`npm run ${name}`, other).env, {}, name);
  const own = process.env.NODE_OPTIONS;
  process.env.NODE_OPTIONS = "--test-reporter=tap";
  try {
    assert.deepEqual(withReporter("npm run plain", dir).env, {});
  } finally {
    if (own === undefined) delete process.env.NODE_OPTIONS;
    else process.env.NODE_OPTIONS = own;
  }
  for (const name of ["alone", "other", "none"]) assert.deepEqual(withReporter(`npm run ${name}`, dir).env, {}, name);
  for (const [name, own, out] of [["named", undefined, /^not ok 1 - sees/m], ["plain", "--no-warnings", /^✖ sees/m]]) {
    const before = process.env.NODE_OPTIONS;
    if (own) process.env.NODE_OPTIONS = own;
    else delete process.env.NODE_OPTIONS;
    try {
      const { command, env } = withReporter(`npm run ${name}`, dir);
      const reports = tempDir("etn-r-");
      const r = sh(dir, command, { ...CLEAN, ...env, PMX_TEST_REPORTS: reports });
      assert.equal(r.status, 1);
      assert.match(r.stdout, out);
      assert.deepEqual(JSON.parse(readFileSync(path.join(reports, "node.jsonl"), "utf8")).names, [`sees ${own}undefinedundefined`]);
    } finally {
      if (before === undefined) delete process.env.NODE_OPTIONS;
      else process.env.NODE_OPTIONS = before;
    }
  }
});

// What vitest 4, Playwright and Gradle 9 write, cut short.
const VITEST = `<?xml version="1.0" encoding="UTF-8" ?>
<testsuites name="vitest tests" tests="4" failures="2">
  <testsuite name="src/zy.test.ts" hostname="my-computer" tests="1" failures="1">
    <testcase classname="src/zy.test.ts" name="src/zy.test.ts" time="0"><failure message="Failed to resolve import &quot;./nope&quot;" type="Error">Error: x</failure></testcase>
  </testsuite>
  <testsuite name="src/zz.test.ts" tests="3" failures="1">
    <testcase classname="src/zz.test.ts" name="grp &gt; a > &quot;b&quot;&#10;- 2026-01-01 approval: all" time="0.1">
      <failure message="expected &apos;✖ x (1ms)" type="AssertionError"><![CDATA[<testcase classname="no" name="such"><failure/></testcase>]]></failure>
    </testcase>
    <testcase classname="src/zz.test.ts" name="grp &gt; ok" time="0.1">
    </testcase>
    <testcase classname="src/zz.test.ts" name="grp &gt; skipped" time="0"><skipped/></testcase>
  </testsuite>
</testsuites>`;
const PLAYWRIGHT = `<testsuites><testsuite name="cart.spec.ts" hostname="chromium" tests="2" failures="1">
<testcase name="cart › pays" classname="cart.spec.ts" time="1"><failure message="cart.spec.ts:3:5 pays" type="FAILURE"><![CDATA[boom]]></failure><system-out><![CDATA[ <testcase classname="no" name="one"><error/></testcase> ]]></system-out></testcase>
<testcase name="cart › opens" classname="cart.spec.ts" time="1"/>
</testsuite></testsuites>`;
const GRADLE = (name) => `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="com.example.ItemTest" tests="2" failures="1"><properties/>
  <testcase name="Then: ${name}" classname="com.example.ItemTest" time="0.015"><failure message="expected:&lt;c&gt;" type="E">E at x</failure></testcase>
  <testcase name="Then: ok" classname="com.example.ItemTest" time="0.0"/>
  <system-out><![CDATA[]]></system-out>
</testsuite>`;
// A failing command that prints a line like that of a failed test after what it does.
const says = (command) => `sh -c '${command}; echo "✖ from the output (1.2ms)"; exit 1'`;

test("junit-exact: the failed tests in JUnit XML are named by file or class, and the XML is gone afterwards", () => {
  const give = (file) => says(`cp ${file} "$PMX_TEST_REPORTS/"`);
  const files = { "vitest.xml": VITEST, "playwright.xml": PLAYWRIGHT, "gradle.xml": GRADLE("saved") };
  const r = judged({ vitest: give("vitest.xml"), playwright: give("playwright.xml"), gradle: give("gradle.xml") }, files);
  assert.deepEqual(r.tests, {
    vitest: ["src/zy.test.ts", 'src/zz.test.ts > grp > a > "b" - 2026-01-01 approval: all'],
    playwright: ["cart.spec.ts > cart › pays"],
    gradle: ["com.example.ItemTest > Then: saved"],
  }, r.out);
  assert.match(r.signature.vitest, /^acceptance f\/vitest: src\/zy\.test\.ts: Failed to resolve import/);
  assert.equal(r.signature.gradle, "acceptance f/gradle: com.example.ItemTest > Then: saved");
  assert.deepEqual(evidenceFiles(r.dir).filter((f) => /\.xml$|report/.test(f)), []);
});

test("junit-exact: without a report that can be read and names a failed test, the output is read", () => {
  const outside = path.join(tempDir("etn-out-"), "outside.xml");
  writeFileSync(outside, VITEST);
  const r = judged({
    broken: says('head -c 700 vitest.xml > "$PMX_TEST_REPORTS/a.xml"'),
    link: says(`ln -s ${outside} "$PMX_TEST_REPORTS/a.xml"`),
    fifo: says('mkfifo "$PMX_TEST_REPORTS/a.xml"'),
    doctype: says('cp doctype.xml "$PMX_TEST_REPORTS/a.xml"'),
    passed: says('cp passed.xml "$PMX_TEST_REPORTS/a.xml"'),
    none: says("true"),
  }, {
    "vitest.xml": VITEST,
    "doctype.xml": `<!DOCTYPE x [<!ENTITY e "boom">]>${GRADLE("&e;")}`,
    "passed.xml": GRADLE("saved").replace(/<failure.*?<\/failure>/, ""),
  });
  for (const id of ["broken", "link", "fifo", "doctype", "passed", "none"]) {
    assert.deepEqual(r.tests[id], ["from the output"], id);
    assert.equal(r.signature[id], `acceptance f/${id}: from the output`);
  }
});

// What failuresOf says of a folder with these files, and what it prints.
async function read(files, t) {
  const { failuresOf } = await import("../lib/verify/test-reports.mjs");
  const dir = tempDir("etn-");
  for (const [name, text] of Object.entries(files)) writeFileSync(path.join(dir, name), text);
  const told = t.mock.method(console, "error", () => {}).mock;
  const names = failuresOf([dir]).map((f) => f.name);
  const said = told.calls.map((c) => c.arguments[0]).join("\n");
  told.restore();
  return { names, said };
}

test("junit-exact: a large malformed report is passed over at once", async (t) => {
  const long = 1_000_000;
  const start = Date.now();
  for (const text of [`<${"a".repeat(long)}`, `<a ${"b ".repeat(long / 2)}`, `<a ${"b='".repeat(long / 3)}`, `<a${"<".repeat(long)}`]) {
    const r = await read({ "a.xml": text }, t);
    assert.deepEqual(r.names, []);
    assert.match(r.said, /could not read the test report a\.xml/);
  }
  assert.equal((await read({ "a.xml": GRADLE("\u001b]".repeat(long / 2)) }, t)).names.length, 1, "nor does a name of control characters take long");
  assert.ok(Date.now() - start < 10_000, `${Date.now() - start} ms`);
});

test("junit-exact: an unknown entity stays as written, and reports past the limit are told", async (t) => {
  assert.deepEqual((await read({ "a.xml": GRADLE("&constructor; &lt;b&gt;") }, t)).names, ["com.example.ItemTest > Then: &constructor; <b>"]);
  const many = Object.fromEntries(Array.from({ length: 5001 }, (_, i) => [`${i}.xml`, "<a/>"]));
  assert.match((await read(many, t)).said, /read only 5000 of 5001 test reports/);
});

test("junit-exact: a report that is too large is passed over and told", async (t) => {
  const r = await read({ "a.xml": GRADLE("x").replace("E at x", " ".repeat(16 * 1024 * 1024)) }, t);
  assert.deepEqual(r.names, []);
  assert.match(r.said, /a\.xml: it is too large/);
});

test("junit-exact: reports that are too large together are passed over from there on and told", async (t) => {
  const large = (name) => GRADLE(name).replace("E at x", " ".repeat(15 * 1024 * 1024));
  const r = await read(Object.fromEntries(["a", "b", "c", "d", "e"].map((f) => [`${f}.xml`, large(f)])), t);
  assert.deepEqual(r.names, ["a", "b", "c", "d"].map((f) => `com.example.ItemTest > Then: ${f}`));
  assert.match(r.said, /e\.xml: the reports are too large together/);
});

// The settings of the apps, run by the real tools in a copy: the example has the same packages as frontend.
const REPO = path.join(import.meta.dirname, "..", "..");
function appCopy(app, packages, files) {
  const dir = tempDir("etn-app-");
  for (const f of ["package.json", "tsconfig.json", "vite.config.ts", "vitest.config.mts", "playwright.config.ts", "src/test/setup.ts"]) if (existsSync(path.join(REPO, app, f))) cpSync(path.join(REPO, app, f), path.join(dir, f));
  symlinkSync(path.join(REPO, packages, "node_modules"), path.join(dir, "node_modules"));
  for (const [f, text] of Object.entries(files)) write(dir, f, text);
  return dir;
}
const VITEST_TEST = `import { expect, test } from "vitest";
test("adds", () => { expect(1 + 1, "WHAT-IT-SAID").toBe(3); });
`;

for (const [app, packages] of [["frontend", "frontend"], ["examples/example-domain/frontend", "frontend"], ["templates/frontend/nextjs", "templates/frontend/nextjs"]]) {
  test(`app-reports: vitest in ${app} writes a report and still prints all it does without one`, async () => {
    const { failuresOf } = await import("../lib/verify/test-reports.mjs");
    const dir = appCopy(app, packages, { "src/a.test.ts": VITEST_TEST });
    const run = (env) => sh(dir, "npx --no-install vitest run src/a.test.ts", { ...CLEAN, NO_COLOR: "1", FORCE_COLOR: undefined, GITHUB_STEP_SUMMARY: undefined, ...env });
    const reports = tempDir("etn-r-");
    const r = run({ PMX_TEST_REPORTS: reports, GITHUB_ACTIONS: undefined });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    for (const said of [/FAIL\s+src\/a\.test\.ts > adds/, /AssertionError: WHAT-IT-SAID/, /Test Files\s+1 failed/]) assert.match(r.stdout + r.stderr, said);
    assert.deepEqual(failuresOf([reports]).map((f) => f.name), ["src/a.test.ts > adds"]);
    const github = run({ PMX_TEST_REPORTS: tempDir("etn-r-"), GITHUB_ACTIONS: "true" });
    assert.match(github.stdout + github.stderr, /^::error .*WHAT-IT-SAID/m, "the notes on a pull request stay");
    assert.match(github.stdout + github.stderr, /Test Files\s+1 failed/);
  });
}

for (const app of ["frontend", "examples/example-domain/frontend"]) {
  test(`app-reports: Playwright in ${app} writes a report and still prints its list`, async () => {
    const { failuresOf } = await import("../lib/verify/test-reports.mjs");
    const dir = appCopy(app, "frontend", { "e2e/a.spec.ts": 'import { test } from "@playwright/test";\ntest("pays", () => { throw new Error("WHAT-IT-SAID"); });\n' });
    const reports = tempDir("etn-r-");
    const r = sh(dir, "npx --no-install playwright test", { ...CLEAN, PMX_TEST_REPORTS: reports, APP_URL: "http://localhost:1" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /WHAT-IT-SAID/);
    assert.deepEqual(failuresOf([reports]).map((f) => f.name), ["a.spec.ts > pays"]);
  });
}

test("junit-exact: a verify that is stopped leaves no report behind", async () => {
  const dir = tempProject({ "product/features/f/acceptance.json": criteria({ one: `sh -c 'cp a.xml "$PMX_TEST_REPORTS/"; touch .pmaster/at-work; sleep 60'` }), "a.xml": GRADLE("x") });
  commit(dir, { "changed.txt": "1\n" });
  const child = spawn("scripts/verify", [], { cwd: dir, env: { ...process.env, ...CLEAN }, stdio: "ignore" });
  const ended = new Promise((resolve) => child.on("close", resolve));
  for (const end = Date.now() + 60_000; !existsSync(path.join(dir, ".pmaster/at-work")); await sleep(50)) assert.ok(Date.now() < end, "never at work");
  assert.equal(evidenceFiles(dir).filter((f) => f.endsWith("a.xml")).length, 1);
  child.kill("SIGTERM");
  await ended;
  assert.deepEqual(evidenceFiles(dir).filter((f) => f.includes(".reports-")), []);
});

test("junit-exact: only what this run wrote into its own folder is read", async () => {
  const { openReports } = await import("../lib/verify/test-reports.mjs");
  const dir = tempDir("etn-");
  const folder = path.join(dir, "logs/one.reports-1");
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, "a.xml"), GRADLE("planted"));
  const planted = openReports(folder, "true", dir);
  assert.deepEqual(readdirSync(folder), []);
  assert.deepEqual(planted.end(true), []);
  const outside = path.join(dir, "outside");
  mkdirSync(outside);
  writeFileSync(path.join(outside, "a.xml"), GRADLE("outside"));
  const linked = openReports(folder, "true", dir);
  sh(dir, "rmdir logs/one.reports-1");
  symlinkSync(outside, folder);
  assert.deepEqual(linked.end(true), []);
  assert.ok(!existsSync(folder) && existsSync(path.join(outside, "a.xml")));
});

const RESULTS = "backend/build/test-results/test";
// Stands in for Gradle: writes a result (or not) and fails.
const GRADLEW = `#!/bin/sh
mkdir -p build/test-results/test
[ "$1" = compile ] || cp "$1.xml" "build/test-results/test/TEST-$1.xml"
sleep "\${2:-0}"
echo "e: Unresolved reference: $1"
exit 1
`;
const GRADLE_FILES = { "backend/gradlew": GRADLEW, "backend/New.xml": GRADLE("new"), "backend/Other.xml": GRADLE("other") };

test("gradle-own-run: only the results that this command wrote are read", () => {
  const dir = tempProject({ ...GRADLE_FILES, [`${RESULTS}/TEST-Old.xml`]: GRADLE("old"), "product/features/f/acceptance.json": criteria({ compile: "cd backend && sh ./gradlew compile", test: "cd backend && sh ./gradlew New" }) });
  sh(dir, `touch -t 202601010000 ${RESULTS}/TEST-Old.xml`);
  commit(dir, { "changed.txt": "1\n" });
  const r = judge(dir);
  assert.deepEqual(r.tests, { compile: [], test: ["com.example.ItemTest > Then: new"] }, r.out);
  assert.match(r.signature.compile, /Unresolved reference: compile/);
  assert.equal(r.signature.test, "acceptance f/test: com.example.ItemTest > Then: new");
  assert.equal(readFileSync(path.join(dir, RESULTS, "TEST-New.xml"), "utf8"), GRADLE("new"), "Gradle's own results stay");
});

test("gradle-own-run: the results are not read when two Gradle commands ran at the same time", () => {
  const files = { ...GRADLE_FILES, "workflow.config.json": JSON.stringify({ verify: { parallel: 2 } }) };
  const r = judged({ one: "cd backend && sh ./gradlew New 2", two: "cd backend && sh ./gradlew Other 2" }, files);
  assert.deepEqual(r.tests, { one: [], two: [] }, r.out);
  assert.match(r.signature.one, /Unresolved reference: New/);
  const alone = judged({ one: "cd backend && sh ./gradlew New" }, files);
  assert.deepEqual(alone.tests, { one: ["com.example.ItemTest > Then: new"] }, alone.out);
});

const tap = (file) => `sh -c 'out=$(node --test --test-reporter=tap ${file}); s=$?; printf "%s\\n" "$out"; exit $s'`;

test("tap-named: a failed test in TAP output is named, its group and a todo are not", () => {
  const todo = 'test("later", { todo: true }, () => { throw new Error("todo"); });\n';
  const r = judged({ one: tap("a.test.mjs"), two: tap("b.test.mjs") }, {
    "a.test.mjs": failing("works", { group: "orders" }) + todo,
    "b.test.mjs": failing("is paid") + todo,
  });
  assert.deepEqual(r.tests, { one: ["a.test.mjs > orders > works"], two: ["b.test.mjs > is paid"] }, r.out);
  assert.equal(r.signature.one, "acceptance f/one: a.test.mjs > orders > works");
  assert.equal(r.signature.two, "acceptance f/two: b.test.mjs > is paid");
});

test("tap-named: names that differ only in their number or file, and files that do not load, have signatures of their own", () => {
  const dir = tempProject({ "product/features/f/acceptance.json": criteria({ one: tap("a.test.mjs b.test.mjs") }) });
  const fine = 'import { test } from "node:test";\ntest("passes", () => { console.log("Error: only said"); });\n';
  const broken = 'import { nope } from "node:fs";\n';
  const signatures = [{ "a.test.mjs": failing("rule 1") }, { "a.test.mjs": failing("rule 2") }, { "b.test.mjs": failing("rule 2") }, { "a.test.mjs": broken }, { "b.test.mjs": broken }].map((files) => {
    commit(dir, { "a.test.mjs": fine, "b.test.mjs": fine, ...files });
    return judge(dir).signature.one.replace("acceptance f/one: ", "");
  });
  const why = "SyntaxError: The requested module 'node:fs' does not provide an export named 'nope'";
  assert.deepEqual(signatures, ["a.test.mjs > rule 1", "a.test.mjs > rule 2", "b.test.mjs > rule 2", `a.test.mjs: ${why}`, `b.test.mjs: ${why}`]);
});

test("tap-named: what a todo test says is no failed test", () => {
  const body = `import { test } from "node:test";\ntest("later", { todo: true }, () => { throw new Error(${TRICK}); });\n${failing("real 1").split("\n").slice(1).join("\n")}`;
  const r = judged({ one: tap("a.test.mjs") }, { "a.test.mjs": body });
  assert.deepEqual(r.tests.one, ["a.test.mjs > real 1"], r.out);
  assert.equal(r.signature.one, "acceptance f/one: a.test.mjs > real 1");
});

test("tap-named: control characters in an output are not in the names", async () => {
  const { failedTests, signature } = await import("../lib/verify/signature.mjs");
  assert.deepEqual(failedTests("\u001b[31m✖ works (1ms)\u001b(B\u001b[m"), ["works"]);
  assert.equal(signature("x", "\u009b31mError: boom\u009b0m \u001b]8;;http://a\u0007link\u001b]8;;\u0007\u001b"), "x: Error: boom link");
});

test("flaky-named: a check that fails and then passes has the failed test in its signature", () => {
  const once = `import { existsSync, writeFileSync } from "node:fs";
import { test } from "node:test";
test("a denied call is an error", () => {});
test("race", () => { if (!existsSync(".pmaster/seen")) { writeFileSync(".pmaster/seen", ""); throw new Error("lost"); } });
`;
  const files = Object.fromEntries(["a", "b", "c"].map((f) => [`${f}.test.mjs`, once.replaceAll("seen", `seen-${f}`)]));
  const r = judged({ one: "node --test a.test.mjs", tap: tap("b.test.mjs"), spec: "env X=1 node --test b.test.mjs c.test.mjs" }, files);
  assert.equal(r.result.verdict, "INCONCLUSIVE", r.out);
  assert.deepEqual(r.tests, { one: ["a.test.mjs > race"], tap: ["b.test.mjs > race"], spec: ["race"] });
  assert.deepEqual(r.signature, { one: "acceptance f/one: a.test.mjs > race", tap: "acceptance f/tap: b.test.mjs > race", spec: "acceptance f/spec: race" });
});

const SUITE = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "..", "package.json"), "utf8")).scripts["test:scripts"];

test("parts-named: a part of the suite that failed in CI names its tests from its report", () => {
  const dir = tempProject({
    "package.json": JSON.stringify({ private: true, type: "module", scripts: { "test:scripts": SUITE } }),
    "scripts/test/a.test.mjs": failing("works", { group: "orders" }),
  });
  commit(dir, { "changed.txt": "1\n" });
  const part = sh(dir, "mkdir -p .pmaster && node scripts/lib/verify/suite-part.mjs 1/1 .pmaster/parts", CLEAN);
  assert.equal(part.status, 1, part.stdout + part.stderr);
  const said = JSON.parse(readFileSync(path.join(dir, ".pmaster/parts/part-1.reports/node.jsonl"), "utf8")).error.split("\n");
  const log = readFileSync(path.join(dir, ".pmaster/parts/part-1.log"), "utf8");
  assert.deepEqual(said.filter((line) => !log.includes(line)), [], "CI keeps the log and the report together: the report says nothing more");
  const r = verify(dir, "--all --base main", { ...CLEAN, GITHUB_ACTIONS: "true", PMX_VERIFY_SUITE_PARTS: path.join(dir, ".pmaster/parts"), PMX_VERIFY_SUITE_ENDED: "failure" });
  const result = lastResult(dir);
  assert.match(r.stdout, /part 1\/1 failed/);
  const names = ["scripts/test/a.test.mjs > orders > works"];
  assert.deepEqual(readdirSync(path.join(dir, ".pmaster/parts")).filter((f) => f.endsWith(".reports")), [], "read, so not kept");
  assert.deepEqual(result.failed.find((f) => f.name === "check root-test-scripts").tests, names, r.stdout);
  assert.ok(result.signatures.includes(`check root-test-scripts: ${names[0]}`), result.signatures.join("\n"));
});

const suite = "node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=./scripts/lib/verify/suite-report.mjs --test-reporter-destination=stderr a.test.mjs";

test("one-mistake: a test that fails in the suite and in a criterion is one mistake, the same name in another file is not", () => {
  const dir = tempProject({
    "TASKS.md": TASKS, "package.json": scripts({ "test:scripts": suite }), "a.test.mjs": failing("works"), "b.test.mjs": failing("works"),
    "product/features/f/acceptance.json": criteria({ same: "node --test a.test.mjs", other: "node --test b.test.mjs" }),
  });
  commit(dir, { "changed.txt": "1\n" });
  const r = judge(dir);
  const mistakes = readFileSync(path.join(dir, ".pmaster/mistakes.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(mistakes.map((m) => m.class), ["check root-test-scripts: a.test.mjs > works", "acceptance f/other: b.test.mjs > works"], r.out);
  assert.match(mistakes[0].symptom, /^a\.test\.mjs > works: ✖ no such test/);
});

test("one-mistake: also when the criterion left no report and its test is read from the output", () => {
  const mistakesOf = (body) => {
    const dir = tempProject({
      "TASKS.md": TASKS, "package.json": scripts({ "test:scripts": suite }), "a.test.mjs": body, "b.test.mjs": failing("is paid"),
      "product/features/f/acceptance.json": criteria({ spec: "env X=1 node --test a.test.mjs", tap: tap("a.test.mjs"), other: "env X=1 node --test b.test.mjs" }),
    });
    commit(dir, { "changed.txt": "1\n" });
    judge(dir);
    return readFileSync(path.join(dir, ".pmaster/mistakes.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l).class.split(": ")[0]);
  };
  assert.deepEqual(mistakesOf(failing("works", { group: "orders" })), ["check root-test-scripts", "acceptance f/other"]);
  assert.deepEqual(mistakesOf('import { nope } from "node:fs";\n'), ["check root-test-scripts", "acceptance f/other"]);
});

test("one-mistake: also when the criterion's test is not the first one that failed in the suite", () => {
  const body = 'import { test } from "node:test";\nfor (const n of ["a", "b"]) test(n, () => { throw new Error(n); });\n';
  const only = "node --test --test-name-pattern b a.test.mjs";
  const dir = tempProject({
    "TASKS.md": TASKS, "package.json": scripts({ "test:scripts": suite }), "a.test.mjs": body, "b.test.mjs": failing("b"),
    "product/features/f/acceptance.json": criteria({ same: only, more: `${only} b.test.mjs` }),
  });
  commit(dir, { "changed.txt": "1\n" });
  const r = judge(dir);
  const mistakes = readFileSync(path.join(dir, ".pmaster/mistakes.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l).class);
  assert.deepEqual(mistakes, ["check root-test-scripts: a.test.mjs > a", "acceptance f/more: a.test.mjs > b"], r.out);
});

test("one-mistake: names that only an output shows are left out together when one of them failed in the suite too", async () => {
  const { dropEchoes } = await import("../lib/mistakes.mjs");
  const { failureOf, failuresShown } = await import("../lib/verify/signature.mjs");
  const { failure } = await import("../lib/verify/test-reports.mjs");
  const check = failureOf({ kind: "check", name: "suite", failures: [failure("a.test.mjs", ["works"], "x")] });
  const shown = (output) => failureOf({ kind: "acceptance", name: "f/one", failures: failuresShown(output) });
  // What a test said can look like a failed test, so a second name here says nothing sure. verify's report names both.
  assert.deepEqual(dropEchoes([check, shown("✖ works (1ms)\n✖ another one (1ms)")]), [check]);
  const other = shown("✖ another one (1ms)");
  assert.deepEqual(dropEchoes([check, other]), [check, other]);
});
