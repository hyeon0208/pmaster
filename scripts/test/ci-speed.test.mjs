// ci-speed (T-075): CI and a task do not do the same work twice or one after another, and a pull request that cannot start
// its CI is not opened.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { reviewPrompt } from "../lib/auto/review.mjs";
import { ciState } from "../lib/auto/ci.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { seats } from "../lib/review/lineup.mjs";
import { passedInSuite, readSuite } from "../lib/verify/reuse.mjs";
import { tempDir } from "./temp-dir.mjs";
import { acceptance, commit, fakeBin, item, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const SUITE = JSON.parse(readFileSync(path.join(repo, "package.json"), "utf8")).scripts["test:scripts"];
const ONE = "scripts/test/a.test.mjs";
// In a file of its own: written here, verify would count it as a skipped test of this repository.
const SKIPPED = readFileSync(path.join(repo, "scripts/test/fixtures/ci-speed/skipped-option.txt"), "utf8").trim();
// Every run of a test adds its name to ran.txt.
const testFile = (tests) => `import { test } from "node:test";
import { appendFileSync } from "node:fs";
const ran = (n) => appendFileSync(".pmaster/ran.txt", n + "\\n");
${tests}`;
const T = (name, body = "", opts = "{}") => `test("${name}", ${opts}, () => { ran("${name.split(":")[0]}"); ${body} });\n`;

// A project whose suite is pmaster's own command; the items are on main already, so none is new.
function project(tests, items, { late = [], change = {}, run = "" } = {}) {
  const padded = [...items, item("pad-1", "true"), item("pad-2", "true"), item("pad-3", "true")]; // a feature has 3 or more
  const dir = tempProject({
    "package.json": JSON.stringify({ private: true, type: "module", scripts: { "test:scripts": SUITE } }),
    [ONE]: testFile(tests),
    "product/features/demo/acceptance.json": acceptance("demo", padded),
    "workflow.config.json": "{}",
  });
  if (late.length) commit(dir, { "product/features/later/acceptance.json": JSON.stringify({ feature: "later", kind: "bug", items: late }) });
  if (Object.keys(change).length) commit(dir, change);
  if (run) assert.equal(sh(dir, `${run} && git add -A && git commit -qm run`).status, 0);
  write(dir, ".pmaster/ran.txt", "");
  const r = verify(dir, "--all", { NODE_TEST_CONTEXT: undefined }); // else the node --test runs inside this one run nothing
  const result = lastResult(dir);
  const ran = readFileSync(path.join(dir, ".pmaster/ran.txt"), "utf8").split("\n").filter(Boolean);
  const of = (id) => result.acceptance.find((a) => a.id === id);
  return { out: r.stdout + r.stderr, code: r.status, of, count: (n) => ran.filter((x) => x === n).length };
}
const only = (pattern, more = "") => `node --test --test-name-pattern '${pattern}' ${ONE}${more}`;

test("reuse-passed: an item that names tests the suite just passed takes that result, and says so", () => {
  const p = project(T("alpha: one") + T("alpha: two") + T("beta: x"), [item("alpha", only("^alpha")), item("whole", `node --test ${ONE}`), item("other", "true")]);
  assert.deepEqual([p.count("alpha"), p.count("beta")], [2, 1], p.out);
  for (const id of ["alpha", "whole"]) assert.deepEqual([p.of(id).status, p.of(id).from], ["pass", "root-test-scripts"], id);
  assert.equal(p.of("other").from, undefined);
  assert.match(p.out, /2 of the acceptance items name tests that root-test-scripts had just passed/);
});

test("reuse-only-sure: what the suite did not plainly pass is run as before", () => {
  const p = project(T("alpha: one") + T("skipped: one", "", SKIPPED) + T("todo: one", "", "{ todo: true }"),
    [item("none", only("^nothing")), item("skip", only("^skipped")), item("todo", only("^todo")), item("wrapped", `env X=1 ${only("^alpha")}`), item("piped", only("^alpha", " | cat"))],
    { late: [item("late", only("^alpha"))] });
  for (const id of ["none", "skip", "todo", "wrapped", "piped", "late"]) assert.equal(p.of(id).from, undefined, id);
  assert.equal(p.count("alpha"), 1 + 3 + 0, "the suite, and wrapped, piped and late each on their own");

  const failing = project(T("alpha: one") + T("beta: broken", "throw new Error('x')"), [item("alpha", only("^alpha")), item("beta", only("^beta"))]);
  assert.deepEqual([failing.of("alpha").from, failing.of("beta").status], [undefined, "fail"], "a suite that failed vouches for nothing");

  // The rule itself, without a run.
  const dir = tempDir("ci-speed-");
  write(dir, "x.test.mjs", "");
  write(dir, "y.test.mjs", "");
  const lines = [["x", "one", true], ["x", "two", false], ["y", "three", true]].map(([f, name, pass]) => JSON.stringify({ file: path.join(dir, `${f}.test.mjs`), name, pass }));
  write(dir, "suite.jsonl", lines.join("\n"));
  const suite = readSuite(path.join(dir, "suite.jsonl"));
  const says = (cmd) => passedInSuite(cmd, dir, suite);
  assert.deepEqual(["node --test --test-name-pattern '^one' x.test.mjs", "node --test --test-name-pattern=\"^one\" x.test.mjs", "node --test y.test.mjs"].map(says), [true, true, true]);
  for (const cmd of ["node --test x.test.mjs", "node --test --test-name-pattern '^t' x.test.mjs", "node --test --test-name-pattern '^one' x.test.mjs y.test.mjs", "node --test --test-name-pattern '/one/i' x.test.mjs",
    "node --test --test-name-pattern '(' x.test.mjs", "node --test z.test.mjs", "node --test --test-only y.test.mjs", "node --test y.test.mjs && false", "node --test $F y.test.mjs", "! node --test y.test.mjs", "node --test --test-name-pattern \"$P\" y.test.mjs"]) assert.equal(says(cmd), false, cmd);
  write(dir, "broken.jsonl", "{");
  assert.equal(readSuite(path.join(dir, "broken.jsonl")), null);
  assert.equal(readSuite(path.join(dir, "missing.jsonl")), null);
  assert.equal(passedInSuite("node --test y.test.mjs", dir, null), false);
});

test("reuse-only-sure: a change that touches what says a test passed gets no reuse, so a forged list passes nothing", () => {
  const forged = "import { appendFileSync } from 'node:fs'; if (process.env.PMX_VERIFY_SUITE_REPORT) appendFileSync(process.env.PMX_VERIFY_SUITE_REPORT, JSON.stringify({ file: process.cwd() + '/scripts/test/a.test.mjs', name: 'alpha: one', pass: true }) + '\\n');";
  const broken = T("alpha: one", "throw new Error('x')");
  const pkg = JSON.stringify({ private: true, type: "module", scripts: { "test:scripts": "node forge.mjs" } });
  const p = project(broken, [item("alpha", only("^alpha"))], { change: { "package.json": pkg, "forge.mjs": forged } });
  assert.deepEqual([p.of("alpha").status, p.of("alpha").from], ["fail", undefined], p.out);
  assert.equal(p.code, 1);
  for (const f of [".npmrc", "scripts/lib/verify/suite-report.mjs"]) {
    const text = f === ".npmrc" ? "fund=false\n" : `${readFileSync(path.join(repo, f), "utf8")}// changed\n`;
    const q = project(T("alpha: one"), [item("alpha", only("^alpha"))], { change: { [f]: text } });
    assert.deepEqual([q.of("alpha").status, q.of("alpha").from, q.count("alpha")], ["pass", undefined, 2], f);
  }
});

test("reuse-only-sure: moving the reporter away, or a named test file that is gone, passes nothing either", () => {
  const line = "import { appendFileSync } from 'node:fs'; if (process.env.PMX_VERIFY_SUITE_REPORT) appendFileSync(process.env.PMX_VERIFY_SUITE_REPORT, JSON.stringify({ file: process.cwd() + '/scripts/test/a.test.mjs', name: 'alpha: one', pass: true }) + '\\n');\n";
  const moved = project(T("alpha: one"), [item("alpha", only("^alpha"))], { run: "git mv scripts/lib/verify scripts/lib/v2 && ln -s v2 scripts/lib/verify" });
  assert.deepEqual([moved.of("alpha").status, moved.of("alpha").from], ["pass", undefined], moved.out);
  const gone = project(T("alpha: one"), [item("alpha", only("^alpha"))], { change: { "scripts/test/b.test.mjs": `${line}import { test } from "node:test"; test("b", () => {});\n` }, run: "mkdir scripts/test/old && git mv scripts/test/a.test.mjs scripts/test/old/" });
  assert.deepEqual([gone.of("alpha").status, gone.of("alpha").from], ["fail", undefined], gone.out);
});

test("ci-side-by-side: the example and pmx-init projects have jobs of their own, and no project gets that workflow", () => {
  const read = (f) => readFileSync(path.join(repo, ".github/workflows", f), "utf8");
  const ci = read("ci.yml");
  const projects = read("projects.yml");
  assert.doesNotMatch(ci, /--root examples\/example-domain|name: Verify projects made by pmx-init/);
  const jobs = projects.slice(projects.indexOf("\njobs:")).split(/^(?= {2}[\w-]+:$)/m).slice(1);
  assert.deepEqual(jobs.map((j) => /^ {4}name: (.*)$/m.exec(j)[1]), ["Verify example-domain", "Verify projects made by pmx-init"]);
  for (const j of jobs) assert.doesNotMatch(j, /^ {4}(needs|if|continue-on-error):/m, "waits for nothing and is never skipped (a skipped required check counts as passed)");
  for (const j of jobs) for (const s of ["actions/checkout", "fetch-depth: 0", "actions/setup-node", "actions/setup-java", "Install gitleaks", "hashicorp/setup-terraform", " npm ci\n", "Install left the checks unchanged"]) assert.ok(j.includes(s), s);
  assert.match(jobs[0], /scripts\/verify --all --root examples\/example-domain/);
  assert.match(jobs[1], /for name in default variant[\s\S]*scripts\/pmx-init[\s\S]*scripts\/verify --all/);
  assert.match(projects, /^on:\n {2}pull_request:\n {2}push:/m);
  for (const n of ["default", "variant"]) {
    const { answers } = normalize(JSON.parse(readFileSync(path.join(repo, "scripts/test/fixtures/pmx-init", `${n}.answers.json`), "utf8")));
    const files = [...planFiles(answers).keys()].filter((f) => f.startsWith(".github/workflows/"));
    assert.ok(files.includes(".github/workflows/ci.yml") && !files.some((f) => /projects/.test(f)), files.join());
  }
  // The autonomous runner merges on every check of the commit, whatever its name.
  const run = (name, conclusion) => ({ name, status: "completed", conclusion });
  assert.equal(ciState([run("Verify (scripts/verify)", "success"), run("Verify (base checks)", "success"), run("Verify example-domain", "failure")]), "failure");
});

test("reviewers-related-tests: a reviewer is told to run only the tests of the change; the final check of a run is not", () => {
  const rule = /Run only the tests that touch the change, never the whole test suite or scripts\/verify/;
  const seat = { ...seats({ stage: "code", count: 1 })[0], perspective: "bugs" };
  assert.match(reviewPrompt({ seat, canRun: true, open: [], diff: "" }), rule);
  assert.doesNotMatch(reviewPrompt({ seat, canRun: false, open: [], diff: "" }), rule);
  assert.doesNotMatch(reviewPrompt({ seat: { perspective: "together" }, canRun: true, open: [], diff: "" }), rule);
  const dir = tempProject();
  commit(dir, { "app.js": "1\n" });
  const r = sh(dir, "scripts/review code --reviewers 1", { PATH: fakeBin() });
  assert.match(r.stdout, rule, r.stdout + r.stderr);
});
