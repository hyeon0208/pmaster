// structured-test-report: verify reads node's own test report (a reporter it adds through NODE_OPTIONS) to sign failures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
async function run(dir, cmd, cwd = dir) {
  const saved = process.env.NODE_TEST_CONTEXT;
  delete process.env.NODE_TEST_CONTEXT;
  try {
    return await runWithRetry(cmd, cwd, path.join(dir, "logs", "c.log"), 120, dir);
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

test("the naming run is added only where node --test runs and its reporters can be paired", async () => {
  const { testReportOptions } = await import("../lib/verify/node-test.mjs");
  const dir = project({ "package.json": JSON.stringify({ scripts: { unit: "node --test x.test.mjs", tap: "node --test --test-reporter=tap x.test.mjs", lint: "eslint ." } }) });
  try {
    const added = (cmd, nodeOptions = "") => testReportOptions(cmd, dir, nodeOptions);
    const paired = /--test-reporter=spec --test-reporter-destination=stdout --test-reporter=file:.*node-test-report\.mjs --test-reporter-destination=stderr$/;
    for (const cmd of ["node --test x.test.mjs", "npm run unit", "npm run -s unit", "npm -s run unit", "sh -c 'node --test x.test.mjs | grep -q ok'", 'sh -c "node --test"', "(cd app && node --test)", "node --test; true", "node --test| tee out"]) assert.match(added(cmd), paired, cmd);
    assert.match(added("npm run tap"), /node-test-report\.mjs --test-reporter-destination=stderr --test-reporter-destination=stdout$/);
    for (const cmd of ["npm run lint", "node --test-name-pattern x a.mjs", "cargo test --test api", "cargo test -- --test-threads 2", "node --test --test-reporter=tap --test-reporter-destination=out.tap x.test.mjs", "node --test --test-reporter spec --test-reporter tap x.test.mjs"]) assert.equal(added(cmd), null, cmd);
    assert.equal(added("node --test x.test.mjs", "--test-reporter=dot"), null);
    assert.match(added("node --test x.test.mjs", "--v8-pool-size=0"), /^--v8-pool-size=0 --require \S*node-test-env\.cjs /);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// bugs-1-r2-1: the runs that decide pass or fail get no added option; only a run after a final failure names the tests.
test("the deciding runs are the command alone: coverage limits, require hooks, env files and NODE_OPTIONS as without verify", async () => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const direct = (dir, cmd) => spawnSync("sh", ["-c", cmd], { cwd: dir, env, encoding: "utf8" }).status;
  const lib = "export function used() { return 1; }\nexport function unused() {\n  const a = 1;\n  const b = 2;\n  const c = 3;\n  return a + b + c;\n}\n";
  const dir = project({
    "lib.mjs": lib,
    "cov.test.mjs": `${header}import { used } from "./lib.mjs";\n${T}("uses", () => { if (used() !== 1) throw new Error("x"); });\n`,
    "full.mjs": "export function used() { return 1; }\n",
    "full.test.mjs": `${header}import { used } from "./full.mjs";\n${T}("uses", () => { if (used() !== 1) throw new Error("x"); });\n`,
    "hook.cjs": 'const fs = require("node:fs");\nrequire.extensions[".tsx"] = (m, f) => m._compile(fs.readFileSync(f, "utf8"), f);\n',
    "ok.test.tsx": `const { ${T} } = require("node:${T}");\n${T}("tsx passes", () => {});\n`,
    "bad.test.tsx": `const { ${T} } = require("node:${T}");\n${T}("tsx fails", () => { throw new Error("no"); });\n`,
    "mark.cjs": "globalThis.marked = true;\n",
    "test.vars": "NODE_OPTIONS=--require ./mark.cjs\n",
    "marked.test.mjs": `${header}${T}("marked", () => { if (!globalThis.marked) throw new Error("not marked"); });\n`,
    "fail.test.mjs": failing("fails here"),
  });
  try {
    const cases = [
      ["node --test --experimental-test-coverage --test-coverage-lines=90 cov.test.mjs", 1],
      ["node --test --experimental-test-coverage --test-coverage-lines=100 --test-coverage-branches=100 --test-coverage-functions=100 full.test.mjs", 0],
      ["node -r ./hook.cjs --test ok.test.tsx", 0],
      ["node --env-file=test.vars --test marked.test.mjs", null],
    ];
    for (const [cmd, expected] of cases) {
      const status = direct(dir, cmd);
      if (expected !== null) assert.equal(status, expected, `fixture: ${cmd}`);
      const r = await run(dir, cmd);
      assert.equal(r.status, status === 0 ? "pass" : "fail", cmd);
      assert.equal(r.exitCode, status, cmd);
    }
    // The naming run keeps the CommonJS loader and the project's require hook.
    const tsx = await run(dir, "node -r ./hook.cjs --test bad.test.tsx");
    assert.equal(tsx.status, "fail");
    assert.equal(failureOf({ kind: "check", name: "x", ...tsx }).signature, "check x: ✖ bad.test.tsx > tsx fails");
    // The deciding runs see NODE_OPTIONS as it is; the naming run's output is not the row's output.
    const opts = await run(dir, 'echo "opts=[$NODE_OPTIONS]"; node --test fail.test.mjs');
    assert.match(opts.output, new RegExp(`^opts=\\[${(process.env.NODE_OPTIONS ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\]$`, "m"));
    assert.equal(opts.testFailures.length, 1);
    assert.match(readFileSync(path.join(dir, "logs", "c.log"), "utf8"), /### naming run \(node test report, decides nothing\)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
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

test("a failure and a rerun that times out get no naming run and are signed from the first attempt's output", async () => {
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
    assert.equal(r.testReport, undefined);
    assert.match(sign(r).signature, /^check x: ✖ first \(/);
  } finally {
    if (saved === undefined) delete process.env.PMX_VERIFY_LIMIT_SEC;
    else process.env.PMX_VERIFY_LIMIT_SEC = saved;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a passing command has no naming run and leaves no report", async () => {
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

// bugs-1-r2-4, r2-7, r2-8, r2-5
test("the report names the test file that ran, from the project root, and hides what the command hid", async () => {
  const contract = `import { ${T} } from "node:${T}";\nexport function contract(store) {\n  ${T}("saves", () => { if (store === "sql") throw new Error("sql broke"); });\n}\n`;
  const dir = project({
    "backend/contract.mjs": contract,
    "backend/a.test.mjs": `import { describe } from "node:${T}";\nimport { contract } from "./contract.mjs";\ndescribe("memory store", () => contract("memory"));\n`,
    "backend/b.test.mjs": `import { describe } from "node:${T}";\nimport { contract } from "./contract.mjs";\ndescribe("sql store", () => contract("sql"));\n`,
    "backend/hook.test.mjs": `import { ${T}, after } from "node:${T}";\nafter(() => { throw new Error("cannot close"); });\n${T}("runs", () => {});\n`,
    "backend/secret.test.mjs": 'console.error("connect postgres://app:hunter2@db/prod failed");\nprocess.exit(1);\n',
  });
  try {
    const helper = await run(dir, "node --test a.test.mjs b.test.mjs", path.join(dir, "backend"));
    assert.deepEqual(helper.testFailures.map((f) => `${f.file} > ${f.path.join(" > ")}`), ["backend/b.test.mjs > sql store > saves"]);
    const fromRoot = await run(dir, "cd backend && node --test b.test.mjs");
    assert.equal(sign(fromRoot).symptom, sign(helper).symptom);
    assert.equal(sign(await run(dir, "node --test hook.test.mjs", path.join(dir, "backend"))).signature, "check x: ✖ backend/hook.test.mjs > <file hook>");
    const secret = await run(dir, "node --test secret.test.mjs >/dev/null 2>&1", path.join(dir, "backend"));
    const f = sign(secret);
    // Hidden output: the signature keeps the file only; the report in the evidence keeps the cause with the secret hidden.
    assert.equal(f.signature, "check x: ✖ backend/secret.test.mjs");
    assert.match(readFileSync(secret.testReport, "utf8"), /postgres:\/\/app:\*\*\*@db/);
    assert.doesNotMatch(readFileSync(secret.testReport, "utf8") + f.symptom + f.signature, /hunter2/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// bugs-1-r2-3
test("verify names the failing test and says how to make the command print when its output says nothing", () => {
  const dir = tempProject({ "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "node --test x.test.mjs | grep -q never-printed" } }), "x.test.mjs": passing });
  try {
    commit(dir, { "x.test.mjs": failing("breaks here") });
    const r = verify(dir, "", { NODE_TEST_CONTEXT: undefined });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    // The command hid its output, so the error text is left out (bugs-1-r3-2); the name and the report are given.
    assert.match(r.stdout, /node test report: ✖ x\.test\.mjs > breaks here \(.*root-test-scripts\.tests\.jsonl\)/);
    assert.match(r.stdout, /the command itself printed no failure: make it print what failed/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// bugs-1-r2-2
test("a failing test whose name holds a number that changes every run still stops, at twice the limit", () => {
  const source = (n) => `${header}${T}("sorts any list (seed ${n})", () => { throw new Error("unsorted"); });\n`;
  const dir = tempProject({ "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "node --test x.test.mjs" } }), "x.test.mjs": passing });
  try {
    const outs = [];
    for (let i = 1; i <= 6; i++) {
      commit(dir, { "x.test.mjs": source(1000 + i) });
      const r = verify(dir, "", { NODE_TEST_CONTEXT: undefined });
      assert.equal(r.status, 1, r.stdout + r.stderr);
      outs.push(r.stdout);
    }
    for (const out of outs.slice(0, 5)) assert.doesNotMatch(out, /STOP same-failure/);
    assert.match(outs[5], /STOP same-failure limit: "check root-test-scripts: ✖ x\.test\.mjs > sorts any list \(seed N\)" failed 6 times in a row \(maxSameFailure 3, twice that for test names that differ only in numbers\)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// bugs-1-r3-1: real verify runs without NODE_TEST_CONTEXT (the report path, not the text path).
const mistakeRows = (dir) => {
  const f = path.join(dir, ".pmaster", "mistakes.jsonl");
  return existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
};
const tasksMd = (line) => `# Tasks\n\n## In Progress\n\n${line}\n\n## Completed\n`;

test("a test name with a temp path or a short hash that changes every run stops at twice the limit and is one mistake", () => {
  const names = {
    path: (i) => `reads ${tmpdir()}/demo-${i}abc/a.txt`,
    hash: (i) => `commit ${(0x8383a8ea + i * 7919).toString(16)} is found`,
  };
  for (const [kind, name] of Object.entries(names)) {
    const dir = tempProject({ "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "node --test x.test.mjs" } }), "x.test.mjs": passing, "TASKS.md": tasksMd("- [ ] T-1 [x] work -> verify: scripts/verify") });
    try {
      const outs = [];
      for (let i = 1; i <= 6; i++) {
        commit(dir, { "x.test.mjs": `${header}${T}(${JSON.stringify(name(i))}, () => { throw new Error("not found"); });\n` });
        const r = verify(dir, "", { NODE_TEST_CONTEXT: undefined });
        assert.equal(r.status, 1, r.stdout + r.stderr);
        outs.push(r.stdout);
      }
      for (const out of outs.slice(0, 5)) assert.doesNotMatch(out, /STOP same-failure/, kind);
      assert.match(outs[5], /STOP same-failure limit: .* failed 6 times in a row \(maxSameFailure 3, twice that for test names that differ only in numbers\)/, kind);
      const rows = mistakeRows(dir);
      assert.equal(rows.length, 1, `${kind}: ${JSON.stringify(rows.map((r) => r.class))}`);
      assert.equal(rows[0].stop, true, kind);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("one failing test seen by its check and its acceptance item is one mistake when its error text changes", () => {
  const source = `${header}${T}("connects", () => { throw new Error("connect ECONNREFUSED 127.0.0.1:" + (40000 + Math.floor(Math.random() * 9999))); });\n`;
  const ok = 'node -e "process.exit(0)"';
  const crit = JSON.stringify({ feature: "f", items: [{ id: "connects", description: "connects works", steps: ["run"], verify: "node --test x.test.mjs" }, { id: "one", description: "one works", steps: ["run"], verify: ok }, { id: "two", description: "two works", steps: ["run"], verify: ok }] });
  const dir = tempProject({
    "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "node --test x.test.mjs" } }),
    "x.test.mjs": passing,
    "product/features/f/acceptance.json": crit,
    "TASKS.md": tasksMd("- [ ] T-1 [x] work -> verify: scripts/verify -> feature: f"),
  });
  try {
    commit(dir, { "x.test.mjs": source });
    const r = verify(dir, "", { NODE_TEST_CONTEXT: undefined });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.deepEqual(mistakeRows(dir).map((m) => m.class), ["check root-test-scripts: ✖ x.test.mjs > connects"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// bugs-1-r3-3
test("the report names a failure only when the deciding output agrees or says nothing", async () => {
  const dir = project({ "must-fail.test.mjs": failing("bad") });
  try {
    const r = await run(dir, '! node --test must-fail.test.mjs >/dev/null && { echo "Error: schema check failed"; exit 1; }');
    assert.equal(r.status, "fail");
    assert.equal(sign(r).signature, "check x: Error: schema check failed");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  // A naming run that came back empty (the test passed there) is signed from the output; both forms share the test's
  // name key, so the count carries on.
  const fromReport = failureOf({ kind: "check", name: "x", output: "✖ shared state (1.2ms)", testFailures: [{ kind: "test", file: "x.test.mjs", path: ["shared state"], error: "Error: x" }] });
  const fromText = failureOf({ kind: "check", name: "x", output: "✖ shared state (3.4ms)\n  Error: x" });
  assert.equal(fromReport.signature, "check x: ✖ x.test.mjs > shared state");
  assert.equal(fromText.signature, "check x: ✖ shared state (Nms)");
  assert.equal(fromReport.byName, "check x: ✖ shared state");
  assert.equal(fromText.byName, fromReport.byName);
});

// bugs-1-r3-4
test("cancelled tests and failing todo tests are not the cause, and a failing test wins over a failing file", async () => {
  const dir = project({
    "hooked.test.mjs": `import { ${T}, describe, before } from "node:${T}";\ndescribe("hooked", () => {\n  before(() => { throw new Error("setup broke"); });\n  ${T}("one", () => {});\n  ${T}("two", () => {});\n});\n`,
    "todo.test.mjs": `${header}${T}("not yet", { ["to" + "do"]: true }, () => { throw new Error("todo fails"); });\n${T}("real", () => { throw new Error("real fails"); });\n`,
    "a-broken.test.mjs": 'import { nope } from "node:fs";\n',
    "b.test.mjs": failing("b fails"),
  });
  const names = (r) => r.testFailures.map((f) => `${f.file} > ${f.path.join(" > ")}`);
  try {
    const hooked = await run(dir, "node --test hooked.test.mjs");
    assert.deepEqual(names(hooked), ["hooked.test.mjs > hooked"]);
    assert.equal(sign(hooked).signature, "check x: ✖ hooked.test.mjs > hooked");
    const todo = await run(dir, "node --test todo.test.mjs");
    assert.deepEqual(names(todo), ["todo.test.mjs > real"]);
    const both = await run(dir, "node --test a-broken.test.mjs b.test.mjs");
    assert.equal(both.testFailures.length, 2);
    assert.equal(sign(both).signature, "check x: ✖ b.test.mjs > b fails");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
