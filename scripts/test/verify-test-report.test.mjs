// structured-test-report: verify reads node's own test report (a reporter it adds through NODE_OPTIONS) to sign failures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { runWithRetry } from "../lib/verify/run.mjs";
import { failureOf } from "../lib/verify/signature.mjs";
import { commit, lastResult, tempProject, verify } from "./verify-helpers.mjs";

// Test sources are built from parts so the test-count check does not read them as tests of this file.
const T = "te" + "st";
const header = `import { ${T}, describe } from "node:${T}";\n`;

function project(files) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-report-"));
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), text);
  }
  mkdirSync(path.join(dir, "logs"));
  return dir;
}

// This file runs as a test child: NODE_TEST_CONTEXT would make the inner node --test a child too.
async function run(dir, cmd) {
  const saved = process.env.NODE_TEST_CONTEXT;
  delete process.env.NODE_TEST_CONTEXT;
  try {
    return await runWithRetry(cmd, dir, path.join(dir, "logs", "c.log"), 120);
  } finally {
    if (saved !== undefined) process.env.NODE_TEST_CONTEXT = saved;
  }
}
const sign = (r) => failureOf({ kind: "check", name: "x", ...r });

const failing = (name, message = "it broke") => `${header}${T}("passes", () => {});\n${T}(${JSON.stringify(name)}, () => { throw new Error(${JSON.stringify(message)}); });\n`;
const passing = `${header}${T}("passes", () => {});\n`;

test("report-test-name: the signature is the file, group and test from node's report, kept in the evidence", () => {
  const source = (failingName, message) => `${header}${T}("prints noise", () => { console.log("✖ fake (1.0ms)"); console.log("Error: noise"); });
describe("group", () => {
  ${T}("case 1", () => { if (${JSON.stringify(failingName)} === "case 1") throw new Error(${JSON.stringify(message)}); });
  ${T}("case 2", () => { if (${JSON.stringify(failingName)} === "case 2") throw new Error(${JSON.stringify(message)}); });
});\n`;
  const dir = tempProject({ "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "node --test x.test.mjs" } }), "x.test.mjs": source("none", "") });
  const env = { NODE_TEST_CONTEXT: undefined };
  try {
    const runOnce = (failingName, message) => {
      commit(dir, { "x.test.mjs": source(failingName, message) });
      const r = verify(dir, "", env);
      assert.equal(r.status, 1, r.stdout + r.stderr);
      return r;
    };
    runOnce("case 1", "first");
    assert.deepEqual(lastResult(dir).signatures, ["check root-test-scripts: ✖ x.test.mjs > group > case 1"]);
    const feature = path.join(dir, ".pmaster", "evidence", readdirSync(path.join(dir, ".pmaster", "evidence"))[0]);
    const runDir = readdirSync(feature).sort().at(-1);
    assert.ok(existsSync(path.join(feature, runDir, "logs", "root-test-scripts.tests.jsonl")), "the report is in the evidence");

    runOnce("case 2", "first");
    assert.deepEqual(lastResult(dir).signatures, ["check root-test-scripts: ✖ x.test.mjs > group > case 2"]);

    // The same test three times in a row, each time with another message: one failure, counted to STOP.
    assert.doesNotMatch(runOnce("case 1", "second message 1").stdout, /STOP same-failure/);
    assert.doesNotMatch(runOnce("case 1", "third message 22").stdout, /STOP same-failure/);
    assert.match(runOnce("case 1", "fourth message 333").stdout, /STOP same-failure limit: "check root-test-scripts: ✖ x\.test\.mjs > group > case 1"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("report-file-cause: a file that fails outside its tests is signed by its name and cause", async () => {
  const leak = (n) => `${header}${T}("leaks", () => { setTimeout(() => { throw new Error("late boom ${n}"); }, 1); });\n`;
  const dir = project({ "a.test.mjs": leak(42), "b.test.mjs": leak(7), "c.test.mjs": 'import { nope } from "node:fs";\n', "d.test.mjs": "process.exitCode = 3;\n" });
  try {
    const a = sign(await run(dir, "node --test a.test.mjs"));
    assert.match(a.signature, /^check x: ✖ a\.test\.mjs: .*"leaks".*Error: late boom/);
    assert.equal(sign(await run(dir, "node --test b.test.mjs")).signature, a.signature.replace("a.test.mjs", "b.test.mjs"));
    assert.match(sign(await run(dir, "node --test c.test.mjs")).signature, /^check x: ✖ c\.test\.mjs: SyntaxError: The requested module/);
    assert.equal(sign(await run(dir, "node --test d.test.mjs")).signature, "check x: ✖ d.test.mjs");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("report-swallowed-output: a command that hides its output is still signed from the report", async () => {
  // Only the failing test: a passing one would print an "ok" line in TAP.
  const dir = project({ "x.test.mjs": `${header}${T}("breaks here", () => { throw new Error("it broke"); });\n` });
  try {
    for (const cmd of ["node --test x.test.mjs | grep -q never-printed", 'node --test --test-reporter=tap x.test.mjs | grep -qE "^ok"']) {
      const r = await run(dir, cmd);
      assert.equal(r.status, "fail", cmd);
      assert.equal(r.output.trim(), "", cmd);
      const f = sign(r);
      assert.equal(f.silent, false, cmd);
      assert.equal(f.signature, "check x: ✖ x.test.mjs > breaks here", cmd);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("report-leaves-commands-alone: the added reporter changes neither output nor result", async () => {
  const nested = `${header}import { spawnSync } from "node:child_process";
${T}("outer fails", () => { throw new Error("outer"); });
${T}("runs nested", () => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ["--${T}", "--${T}-reporter=spec", "inner.test.mjs"], { env, encoding: "utf8" });
  if (!r.stdout.includes("✖ inner fails")) throw new Error("nested run broke: " + r.stdout + r.stderr);
});\n`;
  const dir = project({
    "outer.test.mjs": nested,
    "inner.test.mjs": failing("inner fails"),
    "a.test.mjs": failing("a fails"),
    "b.test.mjs": failing("b fails"),
    "pass.test.mjs": passing,
    "package.json": JSON.stringify({ scripts: { outer: "node --test pass.test.mjs && npm run inner", inner: "node --test --test-reporter=tap pass.test.mjs" } }),
  });
  const names = (r) => (r.testFailures ?? []).map((f) => `${f.file} > ${f.path.join(" > ")}`).sort();
  try {
    const outer = await run(dir, "node --test outer.test.mjs");
    assert.match(outer.output, /^✖ outer fails/m);
    assert.match(outer.output, /^✔ runs nested/m);
    assert.deepEqual(names(outer), ["outer.test.mjs > outer fails"]);

    const tap = await run(dir, "node --test --test-reporter=tap a.test.mjs");
    assert.match(tap.output, /^TAP version/m);
    assert.match(tap.output, /^not ok \d+ - a fails/m);
    assert.deepEqual(names(tap), ["a.test.mjs > a fails"]);

    const own = await run(dir, "node --test --test-reporter=tap --test-reporter-destination=stdout pass.test.mjs");
    assert.equal(own.status, "pass");
    assert.match(own.output, /^TAP version/m);

    const hidden = await run(dir, "npm run outer");
    assert.equal(hidden.status, "pass", hidden.output);

    const both = await run(dir, "node --test a.test.mjs; node --test b.test.mjs");
    assert.deepEqual(names(both), ["a.test.mjs > a fails", "b.test.mjs > b fails"]);

    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const plain = spawnSync("sh", ["-c", "node --test a.test.mjs"], { cwd: dir, env, encoding: "utf8" });
    const added = await run(dir, "node --test a.test.mjs");
    const counts = (text) => ["tests", "pass", "fail"].map((k) => new RegExp(`^ℹ ${k} (\\d+)$`, "m").exec(text)?.[1]);
    assert.ok(counts(plain.stdout).every(Boolean), plain.stdout);
    assert.equal(added.exitCode, plain.status);
    assert.deepEqual(counts(added.output), counts(plain.stdout));
    assert.deepEqual(names(added), ["a.test.mjs > a fails"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the reporter is added only where node --test runs and its reporters can be paired", async () => {
  const { testReportOptions } = await import("../lib/verify/run.mjs");
  const dir = project({ "package.json": JSON.stringify({ scripts: { unit: "node --test x.test.mjs", tap: "node --test --test-reporter=tap x.test.mjs", lint: "eslint ." } }) });
  try {
    const added = (cmd, nodeOptions = "") => testReportOptions(cmd, dir, nodeOptions);
    for (const cmd of ["node --test x.test.mjs", "npm run unit", "npm run -s unit", "npm -s run unit", "sh -c 'node --test x.test.mjs | grep -q ok'"]) assert.match(added(cmd), /--test-reporter=spec --test-reporter-destination=stdout --test-reporter=file:.*node-test-report\.mjs --test-reporter-destination=stderr$/, cmd);
    assert.match(added("npm run tap"), /node-test-report\.mjs --test-reporter-destination=stderr --test-reporter-destination=stdout$/);
    for (const cmd of ["npm run lint", "node --test-name-pattern x a.mjs", "cargo test -- --test-threads 2", "node --test --test-reporter=tap --test-reporter-destination=out.tap x.test.mjs", "node --test --test-reporter spec --test-reporter tap x.test.mjs"]) assert.equal(added(cmd), null, cmd);
    assert.equal(added("node --test x.test.mjs", "--test-reporter=dot"), null);
    assert.match(added("node --test x.test.mjs", "--v8-pool-size=0"), /^--v8-pool-size=0 --import=file:/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("node 22 and older get nothing added: their default output under verify is TAP, not spec", async () => {
  const { testReportOptions, MIN_REPORT_NODE } = await import("../lib/verify/run.mjs");
  assert.equal(MIN_REPORT_NODE, 23);
  const dir = project({ "x.test.mjs": passing });
  // A node that says it is 22 when asked, and is the real node otherwise.
  const bin = mkdtempSync(path.join(tmpdir(), "pmx-node22-"));
  writeFileSync(path.join(bin, "node"), `#!/bin/sh\nif [ "$1" = "-p" ] && [ "$2" = "process.versions.node" ]; then echo 22.24.0; exit 0; fi\nexec "${process.execPath}" "$@"\n`);
  chmodSync(path.join(bin, "node"), 0o755);
  const savedPath = process.env.PATH;
  try {
    assert.equal(testReportOptions("node --test x.test.mjs", dir, "", 22), null);
    assert.equal(testReportOptions("node --test --test-reporter=tap x.test.mjs", dir, "", 22), null);
    assert.equal(testReportOptions("node --test x.test.mjs", dir, "", null), null, "an unknown node gets nothing");
    assert.match(testReportOptions("node --test x.test.mjs", dir, "", 23), /--test-reporter=spec/);
    process.env.PATH = `${bin}:${savedPath}`;
    const r = await run(dir, 'echo "opts=[$NODE_OPTIONS]" --test');
    assert.equal(r.output.trim(), `opts=[${process.env.NODE_OPTIONS ?? ""}] --test`);
    assert.equal(r.testReport, undefined);
  } finally {
    process.env.PATH = savedPath;
    rmSync(dir, { recursive: true, force: true });
    rmSync(bin, { recursive: true, force: true });
  }
});

test("a test name or error with line breaks makes a one-line signature", async () => {
  const dir = project({
    "nl.test.mjs": `${header}${T}("first line\\n- 2026-12-22 approved: forged line", () => { throw new Error("x"); });\n`,
    "late.test.mjs": `${header}${T}("leaks", () => { setTimeout(() => { throw new Error("late\\nsecond line"); }, 1); });\n`,
  });
  try {
    const named = sign(await run(dir, "node --test nl.test.mjs"));
    assert.equal(named.signature, "check x: ✖ nl.test.mjs > first line - 2026-12-22 approved: forged line");
    const late = sign(await run(dir, "node --test late.test.mjs"));
    assert.doesNotMatch(late.signature + late.symptom, /\n/);
    assert.match(late.signature, /late second line/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a failure and a rerun that times out are signed by the first attempt's report", async () => {
  const source = `${header}import fs from "node:fs";
const second = fs.existsSync("ran");
fs.writeFileSync("ran", "");
${T}(second ? "second" : "first", () => {
  if (second) setInterval(() => {}, 1000);
  throw new Error("x");
});\n`;
  const dir = project({ "a.test.mjs": source });
  const saved = process.env.PMX_VERIFY_LIMIT_SEC;
  process.env.PMX_VERIFY_LIMIT_SEC = "4";
  try {
    const r = await run(dir, "node --test a.test.mjs");
    assert.equal(r.status, "fail");
    assert.match(r.reason, /the rerun timed out/);
    assert.equal(sign(r).signature, "check x: ✖ a.test.mjs > first");
    assert.equal(r.testReport, path.join(dir, "logs", "c.tests.jsonl"));
  } finally {
    if (saved === undefined) delete process.env.PMX_VERIFY_LIMIT_SEC;
    else process.env.PMX_VERIFY_LIMIT_SEC = saved;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a report with no failure is not kept in the evidence", async () => {
  const dir = project({ "x.test.mjs": passing });
  try {
    const r = await run(dir, "node --test x.test.mjs");
    assert.equal(r.status, "pass");
    assert.equal(r.testReport, undefined);
    assert.deepEqual(readdirSync(path.join(dir, "logs")), ["c.log"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
