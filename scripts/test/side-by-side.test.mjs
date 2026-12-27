// long-test-files (T-203): side-by-side.mjs runs the tests of a long file a few at a time. Without it two files took so
// long one test after another that the whole suite did not end within the 20 minutes scripts/verify gave it then.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { tempDir } from "./temp-dir.mjs";

const HELPER = pathToFileURL(path.join(import.meta.dirname, "side-by-side.mjs")).href;
const SKIPPED = readFileSync(path.join(import.meta.dirname, "fixtures", "side-by-side", "skipped-option.txt"), "utf8").trim(); // written here, verify would count it as a skipped test of this file
const REPORT = path.join(import.meta.dirname, "..", "lib", "verify", "suite-report.mjs");

// A test file with this body; mark(name) leaves a file, marks() counts them.
function fixture(body) {
  const dir = tempDir("sbs-");
  const file = path.join(dir, "a.test.mjs");
  writeFileSync(file, `import { test } from ${JSON.stringify(HELPER)};
import { readdirSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const marks = () => readdirSync(${JSON.stringify(dir)}).filter((f) => f.startsWith("ran-")).length;
const mark = (name) => writeFileSync(${JSON.stringify(`${dir}/ran-`)} + name, "");
${body}`);
  return { dir, file };
}
const { NODE_TEST_CONTEXT, ...env } = process.env;
function run(body, ...options) {
  const { dir, file } = fixture(body);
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
test("good too", async () => {});
test("has a bad subtest", (t) => t.test("INNER-NAME", () => { throw new Error("INNER-REASON"); }));`);
  assert.deepEqual(passes(r), { good: true, bad: false, "ends the process": false, skipped: false, "good too": true, "has a bad subtest": false }, r.out);
  assert.equal(r.status, 1);
  assert.match(r.out, /THE-REASON/);
  assert.match(r.out, /the test is at .*a\.test\.mjs:\d+/, "with the place of the test");
  assert.match(r.out, /ended without a result/);
  assert.match(r.out, /# SKIP WHY-SKIPPED/);
  assert.match(r.out, /INNER-NAME \(.*a\.test\.mjs:\d+:\d+\)[^]*INNER-REASON/);
});

test("long-failure-told: a test with options runs, and they count", () => {
  const r = run(`test("bad", { timeout: 60_000 }, () => { throw new Error("THE-REASON"); });
test("too slow", { timeout: 50 }, () => sleep(1000));
test("skipped", ${SKIPPED}, () => { throw new Error("it ran"); });
test("good", { timeout: 60_000 }, () => mark("good"));
test("skipped without a reason", (t) => t.skip(""));`);
  assert.deepEqual(passes(r), { bad: false, "too slow": false, skipped: false, good: true, "skipped without a reason": false }, r.out);
  assert.deepEqual(r.ran, ["ran-good"]);
  assert.match(r.out, /THE-REASON/);
  assert.doesNotMatch(r.out, /it ran/);
  assert.match(run('test("later", { todo: "WHY" }, () => { throw new Error("x"); });').out, /# TODO WHY/);
});

test("long-failure-told: a process that ends while its test is waited for, and a reason with any characters", () => {
  const r = run(`test("ends the process later", async () => { await sleep(1000); process.exit(0); });
test("separators", () => { throw new Error("a\\u2028b\\u2029c THE-REASON"); });
test("slow", () => sleep(300));`);
  assert.deepEqual(passes(r), { "ends the process later": false, separators: false, slow: true }, r.out);
  assert.match(r.out, /ended without a result/);
  assert.match(r.out, /a\u2028b\u2029c THE-REASON/);
});

test("long-failure-told: a failure has no reasons of a test before it", () => {
  const r = run(`test("first", (t) => t.test("inner", () => { throw new Error("INNER-REASON"); }));
for (const name of ["b", "c", "d"]) test(name, () => {});
test("next in that part", () => { throw new Error("OWN-REASON"); });`);
  const [, next] = r.out.split("# Subtest: next in that part");
  assert.match(next, /OWN-REASON/);
  assert.doesNotMatch(next, /INNER-REASON/);
});

test("long-failure-told: a second test of one name fails the file", () => {
  const r = run(`test("same", () => {});
for (const name of ["b", "c", "d"]) test(name, () => {});
test("same", async () => { await sleep(500); throw new Error("SECOND-FAILS"); });`);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /a name of its own: same/);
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

test("long-names-kept: a name given to node without --test, as one word or two, picks the same", () => {
  for (const named of [["--test-name-pattern", "two"], ["--test-name-pattern=two"]]) {
    const { dir, file } = fixture('for (const name of ["one", "two", "three"]) test(name, () => mark(name));');
    const r = spawnSync(process.execPath, [...named, file], { encoding: "utf8", env });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(readdirSync(dir).filter((f) => f.startsWith("ran-")), ["ran-two"], named.join(" "));
  }
});

test("long-parts: what a test starts does not take itself for a part, and how long a test took is told", () => {
  const r = run(`import { spawnSync } from "node:child_process";
test("clean", async () => { await sleep(300); if (spawnSync("env", { encoding: "utf8" }).stdout.includes("PMX_TEST_PART")) throw new Error("passed on"); });`);
  assert.deepEqual(passes(r), { clean: true }, r.out);
  assert.match(r.out, /took ([2-9]\d\d|\d{4,}) ms itself/);
});

test("long-parts: a file run with a part's variable by someone else fails", () => {
  const { file } = fixture('test("bad", () => { throw new Error("x"); });');
  for (const part of ["0", "9"]) {
    const r = spawnSync(process.execPath, ["--test", file], { encoding: "utf8", env: { ...env, PMX_TEST_PART: part } });
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /PMX_TEST_PART is only for/);
  }
});

test("long-parts: no part is left when the test run is ended by a signal", async () => {
  const { dir, file } = fixture('test("long", async () => { mark(String(process.pid)); await sleep(60_000); });');
  const pidOf = () => readdirSync(dir).find((f) => f.startsWith("ran-"))?.slice(4);
  const alive = (pid) => { try { return process.kill(pid, 0); } catch { return false; } };
  const child = spawn(process.execPath, ["--test", file], { env, stdio: "ignore" });
  for (const end = Date.now() + 20_000; !pidOf(); await sleep(20)) assert.ok(Date.now() < end, "the test did not start");
  const pid = Number(pidOf());
  assert.ok(alive(pid), "control");
  child.kill("SIGTERM");
  for (const end = Date.now() + 20_000; alive(pid); await sleep(20)) assert.ok(Date.now() < end, "the part goes on");
});
