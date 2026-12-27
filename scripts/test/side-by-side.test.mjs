// long-test-files (T-203): side-by-side.mjs runs the tests of a long file a few at a time. Without it two files took so
// long one test after another that the whole suite did not end within the 20 minutes scripts/verify gives it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { tempDir } from "./temp-dir.mjs";

const HELPER = pathToFileURL(path.join(import.meta.dirname, "side-by-side.mjs")).href;
const REPORT = path.join(import.meta.dirname, "..", "lib", "verify", "suite-report.mjs");

// Runs a test file with this body; mark(name) leaves a file, marks() lists them.
function run(body, ...options) {
  const dir = tempDir("sbs-");
  const file = path.join(dir, "a.test.mjs");
  writeFileSync(file, `import { test } from ${JSON.stringify(HELPER)};
import { readdirSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const marks = () => readdirSync(${JSON.stringify(dir)}).filter((f) => f.startsWith("ran-")).length;
const mark = (name) => writeFileSync(${JSON.stringify(`${dir}/ran-`)} + name, "");
${body}`);
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const suite = path.join(dir, "suite.jsonl");
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", "--test-reporter-destination=stdout", `--test-reporter=${REPORT}`, "--test-reporter-destination=stderr", ...options, file], { encoding: "utf8", env: { ...env, PMX_VERIFY_SUITE_REPORT: suite } });
  const told = existsSync(suite) ? readFileSync(suite, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  return { file, told, status: r.status, out: r.stdout + r.stderr, ran: readdirSync(dir).filter((f) => f.startsWith("ran-")).sort() };
}
const passes = (r) => Object.fromEntries(r.told.map((t) => [t.name, t.pass]));

test("long-together: tests that wait for each other all pass", () => {
  const r = run(`for (const name of ["a", "b", "c", "d"]) test(name, async () => {
  mark(name);
  for (const end = Date.now() + 20_000; marks() < 4; await sleep(20)) if (Date.now() > end) throw new Error("alone");
});`);
  assert.deepEqual(passes(r), { a: true, b: true, c: true, d: true }, r.out);
  assert.equal(r.status, 0);
});

test("long-together: the two long files run this way", () => {
  for (const f of ["auto-resume-record", "split-work-run"]) {
    const text = readFileSync(path.join(import.meta.dirname, `${f}.test.mjs`), "utf8");
    assert.match(text, /^import \{ test \} from "\.\/side-by-side\.mjs";$/m, f);
  }
});

test("long-failure-told: a failed, an unfinished and a skipped test are no pass, and the reason is told", () => {
  const r = run(`import assert from "node:assert/strict";
test("good", () => {});
test("bad", () => assert.equal(1, 2, "THE-REASON"));
test("ends the process", () => process.exit(0));
test("skipped", (t) => t.skip("WHY-SKIPPED"));
test("good too", async () => {});`);
  assert.deepEqual(passes(r), { good: true, bad: false, "ends the process": false, skipped: false, "good too": true }, r.out);
  assert.equal(r.status, 1);
  assert.match(r.out, /THE-REASON/);
  assert.match(r.out, /a\.test\.mjs:\d+/, "with the line it failed at");
  assert.match(r.out, /ended without a result/);
  assert.match(r.out, /# SKIP WHY-SKIPPED/);
});

test("long-failure-told: an error after the last test fails the file", () => {
  const r = run('test("good", () => { setTimeout(() => { throw new Error("LATE-ERROR"); }, 100); });');
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /LATE-ERROR/);
  assert.equal(run('test("good", () => {});').status, 0, "control");
});

test("long-names-kept: only the named test runs, and the suite's list has it under its file", () => {
  const body = 'for (const name of ["x: one", "x: two", "y: three"]) test(name, () => mark(name.slice(3)));';
  const one = run(body, "--test-name-pattern", "^x: two");
  assert.deepEqual(one.ran, ["ran-two"], one.out);
  assert.deepEqual(one.told, [{ file: one.file, name: "x: two", pass: true }]);
  const all = run(body);
  assert.deepEqual(all.told, ["x: one", "x: two", "y: three"].map((name) => ({ file: all.file, name, pass: true })), all.out);
});
