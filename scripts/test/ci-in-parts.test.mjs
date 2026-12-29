// ci-in-parts (T-230): CI runs the script tests in four parts on machines of their own, and scripts/verify takes their
// result only when it is sure.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { adoptFiles, analyze } from "../lib/install/adopt.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles, stripCiMarkers } from "../lib/install/install.mjs";
import { tempDir } from "./temp-dir.mjs";
import { acceptance, commit, fakeBin, item, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (f) => readFileSync(path.join(repo, f), "utf8");
const SUITE = JSON.parse(read("package.json")).scripts["test:scripts"];
const NAMES = ["a", "b", "c", "d", "e", "f"];
const PARTS = ".pmaster/parts";
const file = (name) => `scripts/test/${name}.test.mjs`;
// Every run of a test adds its name to ran.txt.
const testFile = (name, body = "") => `import { appendFileSync } from "node:fs";
import { test } from "node:test";
test("${name}: works", () => { appendFileSync(".pmaster/ran.txt", "${name}\\n"); ${body} });
`;
const BROKEN = "throw new Error('broken on purpose')";
const CLEAN = { NODE_TEST_CONTEXT: undefined }; // else the node --test runs inside this one run nothing

// A project with pmaster's own suite command and a change on its branch. bodies: what a test does besides being counted.
function project(bodies = {}, change = { "app.js": "1\n" }) {
  const dir = tempProject({
    "package.json": JSON.stringify({ private: true, type: "module", scripts: { "test:scripts": SUITE } }),
    ...Object.fromEntries(NAMES.map((n) => [file(n), testFile(n, bodies[n])])),
    "product/features/demo/acceptance.json": acceptance("demo", [item("one", `node --test ${file("a")}`), item("two", "true"), item("three", "true")]),
    "workflow.config.json": "{}",
    ".github/workflows/ci.yml": "name: ci\n",
    ".npmrc": "fund=false\n",
  });
  commit(dir, change);
  return dir;
}
const ran = (dir) => (existsSync(path.join(dir, ".pmaster/ran.txt")) ? readFileSync(path.join(dir, ".pmaster/ran.txt"), "utf8").split("\n").filter(Boolean).sort() : []);
const runPart = (dir, part) => sh(dir, `mkdir -p .pmaster && node scripts/lib/verify/suite-part.mjs ${part}/4 ${PARTS}`, CLEAN);
const runParts = (dir) => [1, 2, 3, 4].map((n) => runPart(dir, n));
const record = (dir, part) => path.join(dir, PARTS, `part-${part}.json`);
// What verify does with the parts: whether it ran the suite here, and what it said.
function judge(dir, env = {}) {
  write(dir, ".pmaster/ran.txt", "");
  const r = verify(dir, "--all --base main", { ...CLEAN, GITHUB_ACTIONS: "true", PMX_VERIFY_SUITE_PARTS: path.join(dir, PARTS), PMX_VERIFY_SUITE_ENDED: "success", ...env });
  const result = lastResult(dir);
  return { out: r.stdout + r.stderr, code: r.status, ran: ran(dir), suite: result.checks.find((c) => c.name === "root-test-scripts"), of: (id) => result.acceptance.find((a) => a.id === id) };
}

test("parts-run-everything: the parts run every test file once between them, and each writes down what it ran on", () => {
  const dir = project();
  const runs = runParts(dir);
  assert.deepEqual(runs.map((r) => r.status), [0, 0, 0, 0], runs.map((r) => r.stdout + r.stderr).join("\n"));
  assert.deepEqual(ran(dir), NAMES);
  const tree = sh(dir, "git rev-parse 'HEAD^{tree}'").stdout.trim();
  for (const n of [1, 2, 3, 4]) assert.deepEqual(JSON.parse(readFileSync(record(dir, n), "utf8")), { part: n, of: 4, tree, exit: 0 });
});

test("parts-run-everything: a part with a failing test ends as failed, says so, and leaves the other parts alone", () => {
  const dir = project({ b: BROKEN });
  const codes = runParts(dir).map((r) => r.status);
  assert.deepEqual(codes.filter((c) => c !== 0).length, 1, codes.join());
  assert.deepEqual([1, 2, 3, 4].map((n) => JSON.parse(readFileSync(record(dir, n), "utf8")).exit), codes);
  for (const bad of ["5/4", "0/4", "1", "x/4"]) assert.equal(sh(dir, `node scripts/lib/verify/suite-part.mjs ${bad} ${PARTS}`, CLEAN).status, 2, bad);
});

const TABLE = "scripts/test/file-times.json";
// The files each part ran, by part. The parts run at the same time, as the machines do.
const ranByPart = (dir, of = 4) => Promise.all(Array.from({ length: of }, (_, i) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, ["scripts/lib/verify/suite-part.mjs", `${i + 1}/${of}`, PARTS], { cwd: dir, env: { ...process.env, ...CLEAN }, stdio: "ignore" });
  child.on("close", (code) => {
    const passed = path.join(dir, PARTS, `part-${i + 1}.jsonl`);
    if (code !== 0) return reject(new Error(`part ${i + 1} ended with ${code}`));
    resolve(existsSync(passed) ? readFileSync(passed, "utf8").trim().split("\n").map((l) => JSON.parse(l).name[0]).sort() : []);
  });
})));

test("shared-by-time: long files go to machines of their own, short ones share one, and a file with no time yet counts as the average", async () => {
  const dir = project();
  write(dir, TABLE, JSON.stringify({ "a.test.mjs": 100, "b.test.mjs": 100, "c.test.mjs": 10, "d.test.mjs": 10, "e.test.mjs": 10, "gone.test.mjs": 10 }));
  assert.deepEqual(await ranByPart(dir), [["a"], ["b"], ["f"], ["c", "d", "e"]]);
});

test("shared-by-time: whatever the table holds, every file runs once", async () => {
  const dir = project();
  for (const table of [undefined, "{", "null", "[]", "{}", JSON.stringify({ "a.test.mjs": -5, "b.test.mjs": "long", "c.test.mjs": 0, "d.test.mjs": null, "e.test.mjs": 1e999, "f.test.mjs": 7 })]) {
    if (table !== undefined) write(dir, TABLE, table);
    assert.deepEqual((await ranByPart(dir)).flat().sort(), NAMES, String(table));
  }
});

test("shared-by-time: a machine with nothing to run runs nothing and passes", async () => {
  const dir = project();
  const parts = await ranByPart(dir, 8);
  assert.deepEqual(parts.flat().sort(), NAMES);
  assert.deepEqual(parts.filter((p) => !p.length).length, 2);
  assert.equal(JSON.parse(readFileSync(record(dir, 8), "utf8")).exit, 0);
});

test("shared-by-time: with the repository's own files and times no machine has much more than its share", async () => {
  const dir = project();
  const table = JSON.parse(read(TABLE));
  const files = readdirSync(path.join(repo, "scripts/test")).filter((f) => f.endsWith(".test.mjs"));
  rmSync(path.join(dir, "scripts/test"), { recursive: true });
  for (const f of files) write(dir, `scripts/test/${f}`, "");
  write(dir, TABLE, JSON.stringify(table));
  await ranByPart(dir);
  const parts = [1, 2, 3, 4].map((n) => readFileSync(path.join(dir, PARTS, `part-${n}.jsonl`), "utf8").trim().split("\n").map((l) => path.basename(JSON.parse(l).file)));
  assert.deepEqual(parts.flat().sort(), files.sort());
  const seconds = Object.values(table);
  const average = seconds.reduce((a, b) => a + b) / seconds.length; // what a file that is not in the table counts as
  const loads = parts.map((p) => p.reduce((sum, f) => sum + (table[f] ?? average), 0));
  assert.ok(Math.max(...loads) <= (1.3 * loads.reduce((a, b) => a + b)) / 4, loads.join());
  const partOf = (f) => parts.findIndex((p) => p.includes(f));
  assert.notEqual(partOf("auto-handover-work.test.mjs"), partOf("auto-handover-work-2.test.mjs"));
});

test("times-kept: what the parts say of their files is, put together, a new table", () => {
  const dir = project({ a: "Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000);", b: BROKEN });
  runParts(dir);
  const table = Object.assign({}, ...[1, 2, 3, 4].map((n) => JSON.parse(readFileSync(path.join(dir, PARTS, `part-${n}.times.json`), "utf8"))));
  assert.deepEqual(Object.keys(table).sort(), NAMES.map((n) => `${n}.test.mjs`), "also the one that failed");
  assert.ok(Object.values(table).every((s) => Number.isInteger(s) && s > 0), JSON.stringify(table));
  assert.ok(table["a.test.mjs"] >= 3 && table["a.test.mjs"] > table["c.test.mjs"], JSON.stringify(table));
});

test("parts-taken: verify takes the parts that passed, says so, and runs no test of the suite again", () => {
  const dir = project();
  runParts(dir);
  const v = judge(dir);
  assert.deepEqual([v.code, v.ran], [0, []], v.out);
  assert.match(v.out, /root-test-scripts was not run here: its result is that of the 4 parts/);
  assert.deepEqual([v.suite.status, v.suite.from], ["pass", "parts"]);
  assert.equal(v.of("one").from, "root-test-scripts", "an item that names these tests takes the same result");
  assert.equal(v.of("two").from, undefined);
  assert.ok(!existsSync(path.join(dir, ".pmaster/state/last-verified.json")), "the Stop hook must not trust a pass that ran elsewhere");
});

test("parts-taken: an item that is new in the change still runs its own command", () => {
  const dir = project({}, { "product/features/later/acceptance.json": JSON.stringify({ feature: "later", kind: "bug", items: [item("late", `node --test ${file("c")}`)] }) });
  runParts(dir);
  const v = judge(dir);
  assert.equal(v.of("late").from, undefined);
  assert.ok(v.ran.includes("c") && !v.ran.includes("d"), v.ran.join());
});

test("parts-only-sure: what is not plainly complete is run here, and the report says why", () => {
  const dir = project();
  runParts(dir);
  const keep = path.join(dir, ".pmaster/kept");
  // Each case spoils the parts, is judged, and puts them back.
  const cases = {
    "a part is missing": () => rmSync(record(dir, 2)),
    "a part twice, another not at all": () => writeFileSync(record(dir, 2), readFileSync(record(dir, 1))),
    "a number there is no part of": () => writeFileSync(record(dir, 2), JSON.stringify({ ...JSON.parse(readFileSync(record(dir, 2), "utf8")), part: 9 })),
    "not run to the end": () => writeFileSync(record(dir, 2), JSON.stringify({ ...JSON.parse(readFileSync(record(dir, 2), "utf8")), exit: null })),
    "of another commit": () => writeFileSync(record(dir, 2), JSON.stringify({ ...JSON.parse(readFileSync(record(dir, 2), "utf8")), tree: "0".repeat(40) })),
    "not readable": () => writeFileSync(record(dir, 2), "{"),
    "a test file no part ran": () => writeFileSync(path.join(dir, PARTS, "part-1.jsonl"), ""),
    "no folder": () => rmSync(path.join(dir, PARTS), { recursive: true }),
  };
  sh(dir, `cp -R ${PARTS} ${keep}`);
  for (const [name, spoil] of Object.entries(cases)) {
    spoil();
    const v = judge(dir);
    assert.deepEqual([v.ran, v.suite.from, v.code], [NAMES, undefined, 0], `${name}: ${v.out}`);
    assert.match(v.out, /the results of the parts were not used \(.+\), so root-test-scripts ran here/, name);
    rmSync(path.join(dir, PARTS), { recursive: true, force: true });
    sh(dir, `cp -R ${keep} ${PARTS}`);
  }
  for (const ended of ["failure", "", undefined]) {
    const v = judge(dir, { PMX_VERIFY_SUITE_ENDED: ended });
    assert.deepEqual([v.ran, v.suite.from], [NAMES, undefined], `GitHub says ${ended}: ${v.out}`);
  }
  const outside = judge(dir, { GITHUB_ACTIONS: "" });
  assert.deepEqual(outside.ran, NAMES, "outside GitHub Actions");
  write(dir, file("a"), `${testFile("a")}// changed\n`);
  assert.deepEqual(judge(dir).ran, NAMES, "files changed since the commit");
});

test("parts-only-sure: a change to a file that makes the results is judged by a run of its own", () => {
  const text = (f) => (f.startsWith("scripts/") ? read(f) : { "package.json": JSON.stringify({ private: true, type: "module", scripts: { "test:scripts": SUITE } }), ".npmrc": "fund=false\n", ".github/workflows/ci.yml": "name: ci\n" }[f]);
  for (const f of ["package.json", ".npmrc", ".github/workflows/ci.yml", "scripts/lib/verify/suite-report.mjs", "scripts/lib/verify/failures-report.mjs", "scripts/lib/verify/suite-part.mjs"]) {
    const dir = project({}, { [f]: `${text(f)}${f.endsWith(".mjs") ? "// changed" : f === "package.json" ? " " : "# changed"}\n` });
    runParts(dir);
    const v = judge(dir);
    assert.deepEqual([v.ran.includes("f"), v.suite.from], [true, undefined], `${f}: ${v.out}`);
    assert.ok(v.out.includes(f), `the report names ${f}: ${v.out}`);
  }
  // Another file they import could be changed to write a pass, and the list above would not see it.
  for (const f of ["suite-report", "failures-report", "suite-part"]) {
    const from = [...read(`scripts/lib/verify/${f}.mjs`).matchAll(/\bfrom\s+"([^"]+)"|\bimport\s*\(?\s*"([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    assert.ok(from.length && from.every((m) => m.startsWith("node:")), `${f}: ${from}`);
  }
});

test("long-file-in-two: a file in which no test ran is not one that passed", () => {
  const dir = project();
  write(dir, file("c"), "");
  sh(dir, "git add -A && git commit -qm empty");
  runParts(dir);
  const v = judge(dir);
  assert.equal(v.suite.from, undefined, v.out);
  assert.match(v.out, /no test passed in c\.test\.mjs/);
});

test("long-file-in-two: a change to side-by-side.mjs, which says what each half is, is judged by a run of its own", () => {
  const dir = project({}, { "scripts/test/side-by-side.mjs": "// changed\n" });
  runParts(dir);
  const v = judge(dir);
  assert.deepEqual([v.ran, v.suite.from], [NAMES, undefined], v.out);
  assert.match(v.out, /side-by-side\.mjs/);
  assert.ok([...read("scripts/test/side-by-side.mjs").matchAll(/\bfrom\s+"([^"]+)"/g)].every((m) => m[1].startsWith("node:")));
});

test("parts-only-sure: a failure that a test rewrote as a pass is found, by what GitHub says of the jobs", () => {
  const dir = project({ b: BROKEN });
  runParts(dir);
  for (const n of [1, 2, 3, 4]) {
    writeFileSync(record(dir, n), readFileSync(record(dir, n), "utf8").replace('"exit":1', '"exit":0'));
    const lines = path.join(dir, PARTS, `part-${n}.jsonl`);
    writeFileSync(lines, readFileSync(lines, "utf8").replace('"pass":false', '"pass":true'));
  }
  const v = judge(dir, { PMX_VERIFY_SUITE_ENDED: "failure" });
  assert.deepEqual([v.code, v.suite.status, v.suite.from], [1, "fail", undefined], v.out);
});

test("parts-only-sure: land takes no result from elsewhere, whatever the variables say", () => {
  const dir = project({ b: BROKEN });
  write(dir, "TASKS.md", "");
  runParts(dir);
  for (const n of [1, 2, 3, 4]) {
    writeFileSync(record(dir, n), readFileSync(record(dir, n), "utf8").replace('"exit":1', '"exit":0'));
    const lines = path.join(dir, PARTS, `part-${n}.jsonl`);
    writeFileSync(lines, readFileSync(lines, "utf8").replace('"pass":false', '"pass":true'));
  }
  const forged = { GITHUB_ACTIONS: "true", PMX_VERIFY_SUITE_PARTS: path.join(dir, PARTS), PMX_VERIFY_SUITE_ENDED: "success" };
  assert.equal(judge(dir).code, 0, "else this shows nothing");
  const r = sh(dir, "scripts/land", { PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "", ...CLEAN, ...forged });
  assert.match(r.stdout + r.stderr, /verify is not VERIFIED/);
  assert.notEqual(r.status, 0);
});

test("parts-only-sure: a part that failed is NOT VERIFIED with the test's name, without another run", () => {
  const dir = project({ b: BROKEN });
  runParts(dir);
  const bad = [1, 2, 3, 4].find((n) => JSON.parse(readFileSync(record(dir, n), "utf8")).exit !== 0);
  const check = (v, name) => {
    assert.deepEqual([v.code, v.suite.status, v.suite.from, v.ran.includes("f")], [1, "fail", "parts", false], `${name}: ${v.out}`);
    assert.match(v.out, /NOT VERIFIED[\s\S]*failed tests: scripts\/test\/b\.test\.mjs > b: works$/m, name);
  };
  check(judge(dir, { PMX_VERIFY_SUITE_ENDED: "failure" }), "all parts there");
  runParts(dir); // verify took the reports of the parts away
  rmSync(record(dir, (bad % 4) + 1));
  check(judge(dir, { PMX_VERIFY_SUITE_ENDED: "failure" }), "another part missing");
});

const jobsOf = (text) => new Map(text.slice(text.indexOf("\njobs:")).split(/^(?= {2}[\w-]+:)/m).slice(1).map((j) => [/^ {2}([\w-]+):/.exec(j)[1], j]));

test("ci-in-four: four jobs share the tests, and both judging jobs take the results even when a part failed", () => {
  const jobs = jobsOf(read(".github/workflows/ci.yml"));
  const tests = jobs.get("tests") ?? assert.fail("no job runs the parts");
  assert.match(tests, /fail-fast: false/);
  assert.match(tests, /part: \[1, 2, 3, 4\]/);
  assert.match(tests, /timeout-minutes: \d+\n\s+run: node [^\n]*suite-part/, "a test that hangs does not hold the pull request for hours");
  assert.match(tests, /suite-part\.mjs "\$\{\{ matrix\.part \}\}\/4"/);
  assert.match(tests, /if: \$\{\{ !cancelled\(\) \}\}\n\s+uses: actions\/upload-artifact@[\s\S]*overwrite: true/, "a part that failed or ran again uploads too");
  for (const [id, name, when] of [["verify", "Verify (scripts/verify)", "!cancelled()"], ["base-checks", "Verify (base checks)", "!cancelled() && github.event_name == 'pull_request'"]]) {
    const job = jobs.get(id);
    assert.ok(job.includes(`    name: ${name}\n`), name);
    assert.match(job, /^ {4}needs: tests\b/m, name);
    assert.ok(job.includes(`    if: \${{ ${when} }}`), `${name}: a job skipped for a failed part would count as passed`);
    assert.match(job, /continue-on-error: true\n\s+uses: actions\/download-artifact@[\s\S]*merge-multiple: true/, name);
    assert.match(job, /PMX_VERIFY_SUITE_ENDED: \$\{\{ needs\.tests\.result \}\}/, name);
    assert.match(job, /PMX_VERIFY_SUITE_PARTS: \$\{\{ runner\.temp \}\}\/suite-parts/, name);
  }
});

test("ci-in-four: the CI file of another project has none of it", () => {
  const said = (files, f) => files.get(f).data.toString();
  const made = ["default", "variant"].map((n) => said(planFiles(normalize(JSON.parse(read(`scripts/test/fixtures/pmx-init/${n}.answers.json`))).answers), ".github/workflows/ci.yml"));
  const target = tempDir("ci-in-parts-");
  write(target, "package.json", JSON.stringify({ name: "shop", dependencies: { next: "16.0.0" } }));
  sh(target, "git init -q -b main && git config user.email t@t && git config user.name t && git add -A && git commit -qm init");
  made.push(said(adoptFiles({ ...analyze(target), docsLanguage: "ko" }, target, undefined, { appPackage: true }).files, ".github/workflows/pmaster.yml"));
  for (const ci of made) {
    assert.doesNotMatch(ci, /suite-part|SUITE_PARTS|download-artifact|matrix|needs:|concurrency|pmx-init:/);
    assert.deepEqual([...jobsOf(ci).keys()], ["verify", "base-checks", "secrets"]);
    assert.match(ci, /^ {2}base-checks:\n {4}name: Verify \(base checks\)\n {4}if: \$\{\{ github\.event_name == 'pull_request' \}\}\n {4}runs-on/m);
    assert.match(ci, /- name: Verify project\n {8}run: scripts\/verify --all\n/);
  }
});

test("ci-in-four: a marker takes out just its job, block or line, and gives a key the value it has elsewhere", () => {
  const marked = `concurrency: # pmx-init: pmaster-only
  # why
  group: a

jobs:
  tests: # pmx-init: pmaster-only
    steps:
      - name: One
        run: one

  verify:
    needs: tests # pmx-init: pmaster-only
    if: \${{ a && b }} # pmx-init: elsewhere \${{ b }}
    steps:
      - name: Two # pmx-init: pmaster-only
        run: two

      - name: Three
        env: # pmx-init: pmaster-only
          X: 1
        run: three
`;
  assert.equal(stripCiMarkers(marked, { backend: "none", frontend: "none" }), `jobs:
  verify:
    if: \${{ b }}
    steps:
      - name: Three
        run: three
`);
});

test("old-ci-stops: a new commit stops the CI of the one before it, never that of main, another pull request or the other workflow", () => {
  const groups = ["ci.yml", "projects.yml"].map((f) => {
    const text = read(`.github/workflows/${f}`);
    const m = /^concurrency:.*\n(?: {2}#.*\n)* {2}group: (.+)\n {2}cancel-in-progress: true\n/m.exec(text) ?? assert.fail(`${f} stops nothing`);
    return { name: /^name: (.+)$/m.exec(text)[1], group: m[1] };
  });
  for (const g of groups) assert.equal(g.group, "${{ github.workflow }}-${{ github.event.pull_request.number || github.run_id }}");
  assert.notEqual(groups[0].name, groups[1].name, "one group for both would stop one of them");
});
