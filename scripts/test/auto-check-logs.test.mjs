// frozen-check-logs (T-054): frozen checks that did not pass keep their logs, and the leader and the report name the failed
// tests. The real runner loop runs the real scripts/verify, frozen as at a start, on a small project whose test fails as
// FAKE_LOGS/flake says; gh, claude (the reviewers) and the leader are played.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { freeze, hashDir } from "../lib/auto/freeze.mjs";
import * as checkLogs from "../lib/auto/check-logs.mjs";
import { leaderPrompt, Runner } from "../lib/auto/main.mjs";
import { keepHolds } from "../lib/auto/record.mjs";
import { buildReport, publish } from "../lib/auto/report.mjs";
import { setStop } from "../lib/auto/state.mjs";
import { assertCpuUnder } from "./cpu-time.mjs";
import { commit, fakeBin, lastResult, tempProject, verify } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
// A home of its own, so what the report says about this computer's folders can be seen.
const HOME = tempDir("acl-home-");
process.env.HOME = HOME;
process.env.PMX_AUTO_HOME = path.join(HOME, ".pmaster", "auto");
process.env.PMX_AUTO_WORK = path.join(HOME, ".pmaster", "auto-work");
const bin = tempDir("acl-bin-");
exe(path.join(bin, "gh"), `#!/bin/bash
for last; do :; done
case "$*" in
  "pr create"*) echo x >> "$FAKE_LOGS/prs"; echo "https://example.com/o/r/pull/$(grep -c x "$FAKE_LOGS/prs")" ;;
  *check-runs*) echo '{"name":"Verify","status":"completed","conclusion":"success"}' ;;
  "pr merge"*) git -C "$FAKE_REPO" push -q origin "$last:refs/heads/main" && echo "$last" > "$FAKE_LOGS/merged-$3" ;;
  "pr view"*) [ -f "$FAKE_LOGS/merged-$3" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE_LOGS/merged-$3")\\"}}" ;;
esac
exit 0
`);
exe(path.join(bin, "claude"), `#!/bin/bash
[ -f "$FAKE_LOGS/no-reviewers" ] && exit 1
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'
`);
process.env.PATH = `${bin}${path.delimiter}${fakeBin()}`;

const BAD = "race: pings @someone in <b>bold</b>";
const GOOD = "race: always fine";
// NODE_TEST_CONTEXT is set inside a test run and changes the reporter of a test run started from it.
// flake "once": the first run in a checkout fails and the next one passes; "always": every run fails.
const PROJECT = {
  "race.test.mjs": `import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const flake = process.env.FAKE_LOGS + "/flake";
const mode = existsSync(flake) ? readFileSync(flake, "utf8") : "";
test(${JSON.stringify(GOOD)}, () => assert.match(mode, /^(once|always)?$/));
test(${JSON.stringify(BAD)}, () => {
  const again = existsSync(".pmaster/seen");
  writeFileSync(".pmaster/seen", "");
  assert.ok(mode === "" || (mode === "once" && again), "lost the race");
});
`,
  "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "env -u NODE_TEST_CONTEXT node --test --test-reporter=spec race.test.mjs", "check:config": "true", "check:docs": "true" } }),
  "workflow.config.json": JSON.stringify({ docsLanguage: "en" }),
};

const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const quiet = async (fn) => {
  const log = console.log;
  console.log = () => {};
  try {
    return await fn();
  } finally {
    console.log = log;
  }
};
const newTask = (id, more = {}) => ({ id, title: `task ${id}`, why: "", depends: [], status: "todo", shas: [], ...more });

// play(ctx) is one leader session. ctx.work(file) commits the task's criteria when they are not there, then the file.
// frozenScripts: check scripts that take the place of the frozen ones.
function runnerFor(tasks, play, { frozenScripts = {} } = {}) {
  const dir = tempProject(PROJECT);
  const g = gitIn(dir);
  const origin = path.join(tempDir("acl-origin-"), "o.git");
  g("init", "-q", "--bare", "-b", "main", origin);
  g("remote", "add", "origin", origin);
  g("push", "-q", "origin", "main:refs/heads/main");
  g("fetch", "-q", "origin");
  const logs = tempDir("acl-logs-");
  Object.assign(process.env, { FAKE_LOGS: logs, FAKE_REPO: dir });
  const frozen = path.join(tempDir("acl-frozen-"), "frozen");
  freeze(dir, frozen);
  for (const [name, text] of Object.entries(frozenScripts)) {
    chmodSync(path.join(frozen, "scripts", name), 0o755);
    exe(path.join(frozen, "scripts", name), text);
  }
  const main = g("rev-parse", "main");
  const run = { id: "20261223-000000", status: "running", words: "w", reviewers: "1", lang: "en", startedAt: new Date().toISOString(), tasks, merged: [], autoMerge: true, mainCi: "success", mainSha: main, mainAt: Date.now(), startMain: main, repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const r = new Runner(dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id }, report() {} });
  mkdirSync(r.runDir, { recursive: true });
  const flake = (mode) => (mode ? writeFileSync(path.join(logs, "flake"), mode) : rmSync(path.join(logs, "flake"), { force: true }));
  const sessions = [];
  r.leader = async (task, wt, prompt) => {
    const n = sessions.filter((s) => s.id === task.id).length + 1;
    sessions.push({ id: task.id, prompt });
    const work = (file) => {
      const feature = task.id.toLowerCase();
      const criteria = `product/features/${feature}/acceptance.json`;
      const save = (f, text) => {
        mkdirSync(path.dirname(path.join(wt, f)), { recursive: true });
        writeFileSync(path.join(wt, f), text);
        gitIn(wt)("add", "-A");
        gitIn(wt)("commit", "-qm", f);
      };
      if (!existsSync(path.join(wt, criteria))) save(criteria, JSON.stringify({ feature, kind: "bug", items: [{ id: "made", description: "d", steps: ["s"], verify: `test -f ${file}` }] }));
      save(file, "x\n".repeat(11));
    };
    Object.assign(task, { leaderBlocked: null, sessionId: "s" });
    if (n > 4) setStop(r.dir, "end of the test"); // no test needs more; never loop
    else play({ task, n, work, r, flake });
    return { ok: true, text: "DONE" };
  };
  return { r, run, sessions, flake, logs, checks: path.join(r.runDir, "checks"), left: () => existsSync(r.workDir("judge")) && readdirSync(r.workDir("judge")).length > 0 };
}

const filesIn = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => !e.isDirectory()).map((e) => path.join(e.parentPath, e.name)) : []);
const textIn = (dir) => filesIn(dir).map((f) => readFileSync(f, "utf8")).join("\n");
// The folder of this run's kept logs that a text names, as an absolute path.
const folderIn = (text, checks) => {
  const at = text.replaceAll("~/", `${HOME}/`).match(new RegExp(`${checks.replace(/[.\\]/g, "\\$&")}/[\\w.-]+`))?.[0];
  assert.ok(at, `names no folder of kept logs:\n${text}`);
  assert.ok(statSync(at).isDirectory());
  return at;
};
// One leader session, its frozen checks, and the session after them.
const once = async (opts, flake) => {
  const x = runnerFor([newTask("T-1")], ({ n, work, r }) => (n > 1 ? setStop(r.dir, "end of the test") : work("made.txt")), opts);
  x.flake(flake);
  opts.before?.(x);
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(x.left(), false, "the worktree of the checks is gone");
  return x;
};

test("frozen-logs-kept: the logs of a flaky frozen check outlive its worktree", async () => {
  const x = await once({}, "once");
  assert.match(x.sessions[1].prompt, /verify: INCONCLUSIVE/);
  const log = filesIn(x.checks).find((f) => f.endsWith("root-test-scripts.log"));
  assert.ok(log, `no log of the check in ${x.checks}`);
  assert.match(readFileSync(log, "utf8"), /### attempt 1: exit 1[\s\S]*lost the race/);
  assert.match(textIn(x.checks), /^verify: INCONCLUSIVE/m, "what verify printed");
  assert.match(textIn(x.checks), /^audit-run: PASS/m, "what audit-run printed");
  assert.equal(statSync(path.join(x.checks, readdirSync(x.checks)[0])).mode & 0o077, 0, "only this user reads it");
});

test("frozen-logs-kept: a verify without a verdict and a failed audit-run keep theirs; a pass keeps nothing", async () => {
  const dies = `#!/bin/bash
dir="\${@: -1}"
mkdir -p "$dir/.pmaster/evidence/_run/x/logs"
echo "half a log" > "$dir/.pmaster/evidence/_run/x/logs/a.log"
ln -s "$FAKE_LOGS/outside" "$dir/.pmaster/evidence/_run/x/logs/link.log"
echo "boom on stderr" >&2
exit 7
`;
  const dead = await once({ frozenScripts: { verify: dies }, before: (x) => writeFileSync(path.join(x.logs, "outside"), "OUTSIDE") });
  assert.match(textIn(dead.checks), /half a log/);
  assert.match(textIn(dead.checks), /boom on stderr/);
  assert.equal(filesIn(dead.checks).some((f) => f.endsWith("link.log")), false, "a link the branch's code left is not copied");
  assert.match(dead.sessions[1].prompt, /boom on stderr/);
  const audit = await once({ frozenScripts: { "audit-run": "#!/bin/bash\necho 'audit-run: FAIL'\nexit 1\n" } });
  assert.match(textIn(audit.checks), /^audit-run: FAIL/m);
  assert.match(textIn(audit.checks), /^verify: VERIFIED/m);
  const pass = await once({});
  assert.equal(pass.run.tasks[0].status, "merged", pass.run.tasks[0].heldReason);
  assert.deepEqual(filesIn(pass.checks), []);
});

test("frozen-logs-kept: logs that cannot be kept change nothing else", async () => {
  const x = await once({ before: ({ checks }) => writeFileSync(checks, "a file where the folder should be") }, "once");
  assert.match(x.sessions[1].prompt, /verify: INCONCLUSIVE/);
  assert.ok(x.sessions[1].prompt.includes(BAD), "the names are still told");
});

// The lines verify prints for the check: its row and what is under it.
const rowOf = (out, status) => out.match(new RegExp(`^  ${status} +check root-test-scripts.*\\n(?:      .*\\n)*`, "m"))?.[0] ?? "";
const failedIn = (dir) => lastResult(dir).failed?.find((f) => f.name === "check root-test-scripts");

test("failed-tests-named: a flaky check names the test of the first attempt", () => {
  const dir = tempProject(PROJECT);
  const env = { FAKE_LOGS: tempDir("acl-named-") };
  writeFileSync(path.join(env.FAKE_LOGS, "flake"), "once");
  const r = verify(dir, "--all", env);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.ok(rowOf(r.stdout, "flaky").includes(BAD), r.stdout);
  assert.equal(r.stdout.includes(GOOD), false, "a test that passed is not named");
  assert.deepEqual(failedIn(dir), { name: "check root-test-scripts", status: "flaky", tests: [BAD] });
});

test("failed-tests-named: two attempts that fail in different tests name both, and only tests", () => {
  // What the tools print: node's failed group, ESLint's count, vitest's two lines for one test, Gradle's task line.
  const first = ["▶ group", "  ✖ inner (2.7ms)", "✖ group (2.9ms)", "✖ failing tests:", "", "test at a.test.mjs:4:27", "✖ inner (2.7ms)", "✖ 3 problems (3 errors, 0 warnings)"];
  const second = [
    "     × finds the item 15ms", "     ✓ lists the items 3ms", " FAIL  src/items.test.tsx > Items > finds the item",
    "> Task :test FAILED", "ItemTest > Given: an item > Then: it is saved FAILED", "ItemTest > Given: an item > Then: it is read PASSED",
  ];
  const dir = tempProject({
    "first.txt": `${first.join("\n")}\n`,
    "second.txt": `${second.join("\n")}\n`,
    "package.json": JSON.stringify({ scripts: { "test:scripts": "if [ -f .pmaster/seen ]; then cat second.txt; else touch .pmaster/seen; cat first.txt; fi; exit 1", "check:config": "true", "check:docs": "true" } }),
  });
  const r = verify(dir, "--all");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const names = ["inner", "src/items.test.tsx > Items > finds the item", "ItemTest > Given: an item > Then: it is saved"];
  assert.deepEqual(failedIn(dir), { name: "check root-test-scripts", status: "fail", tests: names });
  const line = rowOf(r.stdout, "fail").split("\n").find((l) => l.includes("inner"));
  for (const n of names) assert.ok(line?.includes(n), `${n}\n${r.stdout}`);
});

test("failed-tests-named: a very long line does not hold verify up", async () => {
  const { failedTests } = await import("../lib/verify/signature.mjs");
  const long = ["a > ".repeat(50_000), `FAIL a${" ".repeat(100_000)}b`];
  assertCpuUnder(2000, () => {
    assert.deepEqual(failedTests([...long, "✖ inner (2.7ms)"].join("\n")), ["inner"]);
  });
});

const inCode = (text) => [...text.matchAll(/`([^`]*)`/g)].map((m) => m[1]);
const problemsOf = (body) => body.slice(body.indexOf("## Problems"), body.indexOf("## Task details"));
const detailsOf = (body, id) => body.slice(body.indexOf("## Task details")).split("<details>").find((d) => d.includes(id)) ?? "";
const reportOf = (x, { tasks = x.run.tasks, publicRepo = true } = {}) => buildReport({ ...x.run, tasks, status: "done" }, { repo: "o/r", publicRepo, final: x.run.final });

test("failed-checks-told: the leader is told the check, the test and where the logs are", async () => {
  const x = await once({}, "once");
  const { prompt } = x.sessions[1];
  assert.match(prompt, /root-test-scripts/);
  assert.ok(prompt.includes(BAD), prompt);
  assert.match(textIn(folderIn(prompt, x.checks)), /lost the race/);
});

test("failed-checks-told: the report names them for a held task, but not in public when it was told of a security problem", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, work }) => work(`made${n}.txt`));
  x.flake("once");
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(x.run.tasks[0].status, "held");
  const { body } = reportOf(x);
  assert.ok(inCode(problemsOf(body)).includes(BAD), `the name is in a code span:\n${body}`);
  assert.match(problemsOf(body), /root-test-scripts/);
  folderIn(problemsOf(body), x.checks);
  assert.equal(body.includes(HOME), false, "no path of this computer's home");
  const tasks = [{ ...x.run.tasks[0], toldSecurity: true }];
  assert.equal(reportOf(x, { tasks }).body.includes("race:"), false);
  assert.match(problemsOf(reportOf(x, { tasks }).body), /in the report on your computer/);
  assert.ok(reportOf(x, { tasks, publicRepo: false }).body.includes(BAD));
});

test("failed-checks-told: a task that was fixed and merged keeps them in its details, not as a problem", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, work, flake }) => {
    if (n > 1) flake(null);
    work(`made${n}.txt`);
  });
  x.flake("once");
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
  const { title, body } = reportOf(x);
  assert.doesNotMatch(title, /failed/);
  assert.equal(problemsOf(body).includes(BAD), false);
  assert.ok(inCode(detailsOf(body, "T-1")).includes(BAD), body);
  folderIn(detailsOf(body, "T-1"), x.checks);
});

// A run whose only task is merged, and whose checks fail from then on.
async function finalOf(play, before = () => {}) {
  const x = runnerFor([newTask("T-1")], (ctx) => (ctx.task.id === "T-1" ? ctx.work("made.txt") : play(ctx)));
  await quiet(async () => {
    await x.r.task(x.run.tasks[0]);
    assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
    x.flake("always");
    before(x);
    await x.r.finalCheck();
  });
  return { ...x, body: reportOf(x).body };
}

test("final-check-told: the leader that fixes the final check gets the names and logs, and the report keeps them", async () => {
  const x = await finalOf(({ work, flake }) => {
    flake(null);
    work("fixed.txt");
  });
  const fix = x.run.tasks.find((t) => t.id === "FINAL-FIX");
  assert.equal(fix?.status, "merged", fix?.heldReason);
  const { prompt } = x.sessions.find((s) => s.id === "FINAL-FIX");
  assert.ok(prompt.includes(BAD), prompt);
  assert.match(textIn(folderIn(prompt, x.checks)), /lost the race/);
  assert.equal(`${fix.title}${fix.why}`.includes(HOME), false, "the public reason has no path of this computer");
  assert.equal(x.run.final.failed, null, "the second final check passed");
  assert.ok(inCode(detailsOf(x.body, "FINAL-FIX")).includes(BAD), x.body);
  folderIn(detailsOf(x.body, "FINAL-FIX"), x.checks);
});

test("final-check-told: a final check that stays failed names them among the problems, also with too few reviewers", async () => {
  const held = await finalOf(({ work, n }) => work(`try${n}.txt`));
  assert.match(held.run.final.failed, /NOT VERIFIED/);
  const few = await finalOf(() => assert.fail("no fix task"), (x) => writeFileSync(path.join(x.logs, "no-reviewers"), ""));
  assert.match(few.run.final.failed, /answered/);
  for (const x of [held, few]) {
    const problem = problemsOf(x.body).split("### ")[1];
    assert.match(problem, /final check failed/i);
    assert.ok(inCode(problem).includes(BAD), x.body);
    folderIn(problem, x.checks);
  }
});

test("frozen-logs-kept: only the last 6 checks of a task keep their logs, and only folders of this run are removed", async () => {
  const { addCheck } = await import("../lib/auto/check-logs.mjs");
  const to = tempDir("acl-many-");
  const other = path.join(tempDir("acl-other-"), "theirs");
  mkdirSync(other);
  let list = [{ dir: other }, { dir: null }];
  for (let i = 0; i < 7; i++) {
    mkdirSync(path.join(to, `c${i}`));
    list = addCheck(list, { dir: path.join(to, `c${i}`) }, to);
  }
  assert.deepEqual(list.map((c) => path.basename(c.dir)), ["c1", "c2", "c3", "c4", "c5", "c6"]);
  assert.deepEqual(readdirSync(to).sort(), ["c1", "c2", "c3", "c4", "c5", "c6"]);
  assert.ok(existsSync(other), "a folder elsewhere that the record names is not touched");
});

// ---------- failed-checks-report (T-088): what the report and the leader say about failed checks ----------

const { checkNote, keepCheck } = checkLogs;
// The record of frozen checks in which these failed, made from the result verify leaves.
function recordOf(failed, head = "abcdef1234567") {
  const dir = tempDir("acl-result-");
  const run = path.join(dir, ".pmaster", "evidence", "_run", "x");
  mkdirSync(run, { recursive: true });
  writeFileSync(path.join(run, "result.json"), JSON.stringify({ failed }));
  return keepCheck({ dir, to: path.join(tempDir("acl-kept-"), "checks"), head, verify: "NOT VERIFIED", audit: "PASS", out: { verify: "Evidence: .pmaster/evidence/_run/x", audit: "" } });
}
const listOf = (n, make) => Array.from({ length: n }, (_, i) => make(String(i + 1).padStart(2, "0")));
const long = "long ".repeat(25);
const LONG = listOf(14, (c) => ({ name: `check-${c} ${long}`, status: "fail", tests: listOf(30, (t) => `test-${t} @someone <b> ${long}`) }));
const SHORT = listOf(14, (c) => ({ name: `check-${c}`, status: "fail", tests: c === "01" ? listOf(13, (t) => `test-${t}`) : [] }));
const runOf = (tasks) => ({ id: "r1", lang: "en", status: "done", startedAt: "2026-12-26T00:00:00Z", endedAt: "2026-12-26T05:00:00Z", tasks });
const heldTask = (id, failedChecks) => ({ id, title: `task ${id}`, status: "held", heldReason: "checks", pr: 5, shas: [], failedChecks });
const linesOf = (body) => body.split("\n").filter((l) => l.startsWith("- Failed checks: "));
const sumOf = (text, what) => [...text.matchAll(new RegExp(`\\+(\\d+) more ${what}`, "g"))].reduce((n, m) => n + Number(m[1]), 0);
const namedIn = (text, start) => inCode(text).filter((c) => c.startsWith(start)).length;

test("report-not-cut: six long failures of each task leave the details and the final check in the issue", () => {
  for (const count of [1, 10]) {
    const dir = tempDir("acl-issue-");
    const run = runOf(listOf(count, (n) => heldTask(`T-${n}`, listOf(6, (i) => recordOf(LONG, `aaaaa${i}000000`)))));
    publish(dir, run, { repo: "o/r", publicRepo: true, final: { verify: "VERIFIED", ci: "success", reviewers: 1, criticals: 0, failed: null } });
    const issue = readFileSync(filesIn(dir).find((f) => f.endsWith("issue-r1.md")), "utf8");
    assert.doesNotMatch(issue, /Cut because it is long/);
    assert.equal(issue.split("<details>").length - 1, count);
    assert.match(issue, /\(VERIFIED\)/, "the final check");
    const lines = linesOf(issue);
    assert.equal(lines.length, 6 * count);
    lines.slice(0, 6).forEach((line, i) => {
      assert.ok(line.includes(`aaaaa0${i + 1}`) && line.includes("NOT VERIFIED") && line.includes("/checks/"), line);
      assert.equal(line.includes("check-01"), i === 5, "only the newest failure has names");
      assert.doesNotMatch(line.replace(/`[^`]*`/g, ""), /[`<@]/, "every name is in a code span");
    });
  }
});

test("left-out-counted: checks and tests that are not named are counted, for the leader and in the report", () => {
  const note = checkNote(recordOf(SHORT));
  assert.deepEqual([namedIn(note, "check-"), namedIn(note, "test-")], [10, 10], note);
  assert.deepEqual([sumOf(note, "checks"), sumOf(note, "tests")], [4, 3], note);
  const all = LONG.map((f, i) => (i ? f : { ...f, tests: f.tests.slice(0, 13) }));
  const [line] = linesOf(buildReport(runOf([heldTask("T-1", [recordOf(all)])]), { repo: "o/r" }).body);
  const checks = namedIn(line, "check-");
  assert.ok(checks > 1 && checks < 10, line);
  assert.equal(checks + sumOf(line, "checks"), 14, line);
  const first = line.slice(line.indexOf("`check-01"), line.indexOf("`check-02"));
  assert.equal(namedIn(first, "test-") + sumOf(first, "tests"), 13, line);
});

test("left-out-counted: the counts stay in a hold taken from run.json, and a log that was not kept is said", () => {
  const kept = JSON.parse(JSON.stringify(recordOf(SHORT)));
  const run = runOf([]);
  keepHolds(run, { tasks: [heldTask("T-1", [kept])] });
  const [line] = linesOf(buildReport(run, { repo: "o/r" }).body);
  assert.equal(namedIn(line, "check-") + sumOf(line, "checks"), 14, line);
  assert.doesNotMatch(line, /logs were not kept/);
  const [none] = linesOf(buildReport(runOf([heldTask("T-1", [{ ...kept, dir: null }])]), { repo: "o/r" }).body);
  assert.match(none, /logs were not kept/);
});

test("safe-to-publish-1: the first finding stays fixed", () => {
  for (const name of [`reads ${HOME}`, `${HOME}: gone`, `"${HOME}"`, `${HOME}. Then`, `${HOME}-old/x`, `in ${HOME}/x`, `/tmp${HOME}`]) {
    const { body } = buildReport(runOf([heldTask("T-1", [recordOf([{ name, status: "fail", tests: [name] }])])]), { repo: "o/r", publicRepo: true });
    assert.equal(linesOf(body).length, 1);
    assert.equal(body.includes(HOME), false, name);
  }
});

test("safe-to-publish-2: the second finding stays fixed", () => {
  const to = path.join(tempDir("acl-records-"), "checks");
  const inside = `${to}/20261226-000000-abc`;
  for (const dir of ["/x/..", `${to}/..`, `${to}/.`, to, "..", ".", `${to}/a/..`, `${to}/a/../..`, "", null, 5]) assert.deepEqual(checkLogs.foldersToDrop([{ dir }], to), [], String(dir));
  assert.deepEqual(checkLogs.foldersToDrop([{ dir: "/x/.." }, { dir: inside }], to), [inside]);
});

test("stopped-task-told: a run that stops while a task is being fixed names its failed checks among the problems", async () => {
  const x = await once({}, "once");
  assert.equal(x.run.tasks[0].status, "working");
  const told = (status, { publicRepo = true, more = {} } = {}) => buildReport({ ...x.run, status, stopReason: "stop", tasks: [{ ...x.run.tasks[0], ...more }] }, { repo: "o/r", publicRepo });
  const { title, body } = told("stopped");
  assert.doesNotMatch(title, /[1-9]\d* failed/);
  const problem = problemsOf(body);
  assert.match(problem, /### .*T-1/);
  assert.match(problem, /root-test-scripts/);
  assert.ok(inCode(problem).includes(BAD), body);
  assert.match(problem, /\/pmx-auto resume/);
  folderIn(problem, x.checks);
  assert.doesNotMatch(problemsOf(told("running").body), /T-1/, "still being worked on");
  for (const more of [{ toldSecurity: true }, { detail: "d" }]) {
    assert.equal(told("stopped", { more }).body.includes("race:"), false);
    assert.ok(told("stopped", { more, publicRepo: false }).body.includes(BAD));
    const final = { verify: "NOT VERIFIED", failed: "f", failedCheck: x.run.tasks[0].failedChecks[0] };
    const ended = (publicRepo) => buildReport({ ...x.run, status: "done", tasks: [{ id: "T-2", title: "t", status: "merged", ...more }] }, { repo: "o/r", publicRepo, final }).body;
    assert.equal(ended(true).includes("race:"), false);
    assert.ok(ended(false).includes(BAD));
  }
});

test("stopped-task-told: a task whose later checks passed is not told as failing", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, work, flake }) => {
    if (n > 1) flake(null);
    work(`made${n}.txt`);
  });
  x.flake("once");
  x.r.turn = async () => setStop(x.r.dir, "end of the test");
  await quiet(() => x.r.task(x.run.tasks[0]));
  const [task] = x.run.tasks;
  assert.deepEqual([task.status, task.failedChecks.length, x.sessions.length], ["working", 1, 2]);
  const problem = problemsOf(buildReport({ ...x.run, status: "stopped" }, { repo: "o/r" }).body);
  assert.doesNotMatch(problem, /Failed checks|while it was being fixed/);
  assert.match(problem, /T-1.*the run ended before it was finished/, "only that it is not finished (report-gaps)");
});

test("passed-not-told: a new session hears of the last failure only when no later checks passed", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, work, r, flake }) => {
    if (n === 4) return setStop(r.dir, "end of the test");
    flake(n === 2 ? null : "once");
    work(`made${n}.txt`);
  });
  const [task] = x.run.tasks;
  x.r.pullRequest = () => "another reason";
  await quiet(() => x.r.task(task));
  assert.deepEqual([task.status, task.heldReason, task.failedChecks.length], ["held", "another reason", 1]);
  const [line] = linesOf(reportOf(x).body);
  assert.ok(line.includes(BAD), "the report keeps it");
  assert.match(line, /passed later/);
  Object.assign(task, { status: "todo", retried: true, sessionId: null });
  await quiet(() => x.r.task(task));
  const { prompt } = x.sessions[2];
  assert.match(prompt, /You are the leader/);
  assert.doesNotMatch(prompt, /did not pass on/);
  assert.equal(prompt.includes(BAD), false);
  assert.equal(task.failedChecks.length, 2, "it failed again");
  const again = leaderPrompt(task, x.run, "b");
  assert.ok(again.includes(`did not pass on ${task.failedChecks[1].head.slice(0, 12)}`), "the new failure is told");
  assert.ok(again.includes(BAD));
  assert.ok(leaderPrompt({ ...task, failedChecks: [recordOf(SHORT)] }, x.run, "b").includes("check-01"), "one that never passed is told");
});

test("final-logs-stay: the folder the final check names outlives the later failures of its fix", async () => {
  let old;
  const x = await finalOf(({ task, n, work, r }) => {
    if (n > 1) return setStop(r.dir, "end of the test");
    old = listOf(6, (i) => path.join(r.checksDir(), `old-${i}`));
    old.forEach((dir) => mkdirSync(dir));
    task.failedChecks.push(...old.map((dir) => ({ ...task.failedChecks[0], dir })));
    work("fixed.txt");
  });
  const fix = x.run.tasks.find((t) => t.id === "FINAL-FIX");
  const { dir } = x.run.final.failedCheck;
  assert.equal(fix.failedChecks.length, 6);
  assert.equal(fix.failedChecks.some((c) => c.dir === dir), false, "it is no longer in the task's record");
  assert.ok(existsSync(dir));
  assert.deepEqual(old.map((d) => existsSync(d)), [false, true, true, true, true, true], "the oldest that nothing names is removed");
});

// ---------- three-security-findings (T-185) ----------

test("three-security-findings-1: the first finding stays fixed", () => {
  const record = recordOf([{ name: "unit", status: "fail", tests: ["name of a test"] }]);
  const task = (id, status, more = {}) => ({ ...heldTask(id, undefined), status, ...more });
  const bodyOf = (tasks, final, publicRepo) => buildReport({ ...runOf(tasks), status: "stopped", stopReason: "stop" }, { repo: "o/r", publicRepo, final }).body;
  const passed = { verify: "VERIFIED", ci: "success", reviewers: 1, criticals: 0, failed: null };
  const failed = { ...passed, verify: "NOT VERIFIED", failed: "f", failedCheck: record };
  for (const id of ["FINAL-FIX", "T-2"]) {
    for (const status of ["held", "merged", "working"]) {
      const failing = task(id, status, { failedChecks: [record] });
      for (const more of [{ toldSecurity: true }, { detail: "d" }]) {
        for (const final of [null, passed, failed]) {
          const tasks = [task("T-1", "merged", more), failing];
          assert.equal(bodyOf(tasks, final, true).includes("name of a test"), false, `${id} ${status}`);
          assert.ok(bodyOf(tasks, final, false).includes("name of a test"), `${id} ${status}`);
        }
      }
      const others = [task("T-1", "merged"), failing];
      assert.equal(bodyOf(others, { ...failed, secret: ["s"] }, true).includes("name of a test"), false, `${id} ${status}`);
      assert.ok(bodyOf(others, { ...failed, secret: [] }, true).includes("name of a test"), `${id} ${status}`);
    }
  }
});

test("three-security-findings-2: the second finding stays fixed", () => {
  const status = "fail) @someone <b>x</b> `y` (";
  const { body } = buildReport(runOf([heldTask("T-1", [recordOf([{ name: "unit", status, tests: ["t"] }])])]), { repo: "o/r", publicRepo: true });
  const [line] = linesOf(body);
  assert.ok(inCode(line).some((c) => c.includes("@someone")), line);
  assert.doesNotMatch(line.replace(/`[^`]*`/g, ""), /[`<@]/, line);
});

test("three-security-findings-3: the third finding stays fixed", () => {
  const home = tempDir("acl-parent-");
  const to = path.join(home, "checks");
  mkdirSync(path.join(to, "a"), { recursive: true });
  writeFileSync(path.join(home, "stays"), "");
  const kept = Array.from({ length: 6 }, () => ({ dir: null }));
  for (const dir of [`${to}/..`, `${to}/.`, to, `${to}/a/..`, `${to}/a/../..`, home, "", null, 5]) {
    checkLogs.addCheck([{ dir }, ...kept.slice(1)], { dir: null }, to);
    assert.ok(existsSync(path.join(home, "stays")) && existsSync(path.join(to, "a")), String(dir));
  }
  checkLogs.addCheck([{ dir: path.join(to, "a") }, ...kept.slice(1)], { dir: null }, to);
  assert.deepEqual([existsSync(path.join(to, "a")), existsSync(to)], [false, true]);
});
