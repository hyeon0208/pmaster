// frozen-check-logs (T-054): frozen checks that did not pass keep their logs, and the leader and the report name the failed
// tests. The real runner loop runs the real scripts/verify, frozen as at a start, on a small project whose test fails as
// FAKE_LOGS/flake says; gh, claude (the reviewers) and the leader are played.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { freeze, hashDir } from "../lib/auto/freeze.mjs";
import { Runner } from "../lib/auto/main.mjs";
import { buildReport } from "../lib/auto/report.mjs";
import { setStop } from "../lib/auto/state.mjs";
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
  const start = performance.now();
  assert.deepEqual(failedTests([...long, "✖ inner (2.7ms)"].join("\n")), ["inner"]);
  assert.ok(performance.now() - start < 2000, `${Math.round(performance.now() - start)} ms`);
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
