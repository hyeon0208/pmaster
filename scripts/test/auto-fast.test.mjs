// auto-fast (T-061): shorter steps of autonomous work. The real runner loop runs in temp repositories with fake gh, claude
// and frozen tools; the fake gh answers with the CI states a test sets per commit, and merges for real into the origin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import "./fast-poll.mjs";
import { ciState, failedLogs, readCi, settled, watched } from "../lib/auto/ci.mjs";
import { hashDir } from "../lib/auto/freeze.mjs";
import { gateReasons } from "../lib/auto/gate.mjs";
import { leaderPrompt, reconcile, Runner } from "../lib/auto/main.mjs";
import { isStopped, setStop } from "../lib/auto/state.mjs";
import { commit as commitFiles, tempProject } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") && k !== "PMX_AUTO_POLL_MS") delete process.env[k];

const tmp = (p) => tempDir(p);
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
process.env.PMX_AUTO_HOME = tmp("af-home-");
process.env.PMX_AUTO_WORK = tmp("af-work-");
const bin = tmp("af-bin-");
const run1 = (name, conclusion) => JSON.stringify({ name, status: conclusion ? "completed" : "in_progress", conclusion, details_url: "https://github.com/o/r/actions/runs/1/job/55" });
const PASS = `${run1("Verify (scripts/verify)", "success")}\n${run1("Verify (base checks)", "success")}\n`;
exe(path.join(bin, "gh"), `#!/bin/bash
echo "$*" >> "$FAKE_LOGS/gh"
for last; do :; done
case "$*" in
  "pr create"*) echo x >> "$FAKE_LOGS/prs"; echo "https://example.com/o/r/pull/$(grep -c x "$FAKE_LOGS/prs")" ;;
  "run view"*) if [ -f "$FAKE_LOGS/no-log" ]; then echo "run 1 is still in progress; logs will be available when it is complete" >&2; exit 1; fi
    echo "log of job 55: boom" ;;
  *actions/jobs/55/logs) cat "$FAKE_LOGS/job-log" 2>/dev/null ;;
  *check-runs*)
    sha=$(sed -E 's#.*commits/([0-9a-f]+)/.*#\\1#' <<< "$*")
    echo "ci $sha" >> "$FAKE_LOGS/order"
    grep -qs DOWN "$FAKE_LOGS/ci-$sha" && exit 1
    if [ -f "$FAKE_LOGS/ci-$sha" ]; then cat "$FAKE_LOGS/ci-$sha"; elif [ -f "$FAKE_LOGS/ci" ]; then cat "$FAKE_LOGS/ci"; fi ;;
  "pr merge"*) echo "merge $last" >> "$FAKE_LOGS/order"; git -C "$FAKE_REPO" push -q origin "$last:refs/heads/main" && echo "$last" > "$FAKE_LOGS/merged-$3"
    [ -f "$FAKE_LOGS/main-ci" ] && mv "$FAKE_LOGS/main-ci" "$FAKE_LOGS/ci-$last" ;;
  "pr view"*) [ -f "$FAKE_LOGS/merged-$3" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE_LOGS/merged-$3")\\"}}" ;;
esac
exit 0
`);
// A reviewer: says FAKE_FINDING and FAKE_RESOLVED. With FAKE_SECOND_LATE only the first one does, and the other answers later.
exe(path.join(bin, "claude"), `#!/bin/bash
if [ -n "$FAKE_SECOND_LATE" ] && ! mkdir "$FAKE_LOGS/first" 2>/dev/null; then sleep 1; FAKE_FINDING=""; fi
echo review >> "$FAKE_LOGS/order"
echo review >> "$FAKE_LOGS/reviews"
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":['"$FAKE_FINDING"'],"resolved":['"$FAKE_RESOLVED"']}}'
`);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const put = (dir, file, text) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
};
const CONFIG = JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } });
const RUN = "20261222-000000";
const newTask = (id, more = {}) => ({ id, title: `task ${id}`, why: "", depends: [], status: "todo", shas: [], ...more });

// play(ctx) is one leader session: ctx.work(files) commits them with the task's criteria. judged: main has the job that
// runs the base branch's scripts on a pull request.
function runnerFor(tasks, play, { judged = true, verify = "VERIFIED" } = {}) {
  const origin = path.join(tmp("af-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tmp("af-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  put(dir, "workflow.config.json", CONFIG);
  put(dir, "app.js", "1\n");
  put(dir, ".gitignore", ".pmaster/\n");
  put(dir, ".github/workflows/ci.yml", judged ? "jobs:\n  base:\n    name: Verify (base checks)\n" : "jobs:\n  verify:\n    name: Verify\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  const logs = tmp("af-logs-");
  Object.assign(process.env, { FAKE_LOGS: logs, FAKE_REPO: dir, FAKE_FINDING: "", FAKE_RESOLVED: "", FAKE_SECOND_LATE: "" });
  writeFileSync(path.join(logs, "ci"), PASS);
  const frozen = path.join(tmp("af-frozen-"), "frozen");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\necho ran >> "${logs}/verify"\necho "verify: ${verify}"\n`);
  for (const f of ["audit-run", "worktree-deps", "check-secrets"]) exe(path.join(frozen, "scripts", f), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(frozen, "workflow.config.json"), CONFIG);
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang: "en", tasks, merged: [], autoMerge: true, mainCi: "success", mainSha: g("rev-parse", "HEAD"), mainAt: Date.now(), repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const r = new Runner(dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id }, report() {} });
  mkdirSync(r.runDir, { recursive: true });
  const sessions = [];
  r.leader = async (task, wt, prompt, opts) => {
    const n = sessions.filter((s) => s.id === task.id).length + 1;
    sessions.push({ id: task.id, prompt, ci: opts?.ci });
    const work = (files) => {
      put(wt, `product/features/${task.id}/acceptance.json`, JSON.stringify({ feature: task.id, items: [{ id: "a", description: "d", verify: "true" }] }));
      for (const [f, t] of Object.entries(files)) put(wt, f, t);
      gitIn(wt)("add", "-A");
      gitIn(wt)("commit", "-qm", "work");
      return gitIn(wt)("rev-parse", "HEAD");
    };
    Object.assign(task, { leaderBlocked: null, sessionId: "s" });
    if (n > 4) setStop(r.dir, "end of the test"); // no test needs more; never loop
    else play({ task, n, wt, work, r, logs });
    return { ok: true, text: "DONE" };
  };
  const read = (n) => (existsSync(path.join(logs, n)) ? readFileSync(path.join(logs, n), "utf8") : "");
  const events = () => readFileSync(path.join(r.runDir, "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  return { r, run, g, logs, sessions, read, events, ci: (sha, text) => writeFileSync(path.join(logs, `ci-${sha}`), text), afterMerge: (text) => writeFileSync(path.join(logs, "main-ci"), text) };
}
const quiet = async (fn) => {
  const log = console.log;
  console.log = () => {};
  try {
    return await fn();
  } finally {
    console.log = log;
  }
};
const big = (s = "x") => `${s}\n`.repeat(11); // more lines than a change that gets no reviewer
const end = (r) => setStop(r.dir, "end of the test");
const FAIL = `${run1("Verify (scripts/verify)", "failure")}\n${run1("Verify (base checks)", "success")}\n`;

test("leader-related-tests: where CI judges, the leader is told to run only the related tests, and the Stop hook lets it end", async () => {
  const task = { id: "T-1", title: "t" };
  const run = { words: "w", reviewers: "1", lang: "en" };
  assert.match(leaderPrompt(task, run, "b"), /Finish only when scripts\/verify says VERIFIED/);
  const text = leaderPrompt(task, run, "b", { ci: true });
  assert.match(text, /Do not run scripts\/verify or the whole test suite/);
  assert.doesNotMatch(text, /VERIFIED/);
  // The texts of a later round say the same.
  const x = runnerFor([newTask("T-1")], ({ n, work, r }) => (n > 1 ? end(r) : x.ci(work({ "a.js": big() }), FAIL)));
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.deepEqual(x.sessions.map((s) => s.ci), [true, true]);
  assert.match(x.sessions[1].prompt, /Do not run scripts\/verify/);
  assert.doesNotMatch(x.sessions[1].prompt, /VERIFIED/);
  // The hook: a frozen copy (PMX_AUTO_HOME) with a verify that would block.
  const dir = tempProject();
  commitFiles(dir, { "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-1 x -> verify: `true`\n" });
  const home = tmp("af-hook-");
  spawnSync("cp", ["-R", path.join(dir, "scripts"), path.join(home, "scripts")]);
  exe(path.join(home, "scripts", "verify"), "#!/bin/bash\necho 'verify: NOT VERIFIED'\nexit 1\n");
  const stop = (env) => spawnSync("node", [path.join(home, "scripts", "lib", "stop-hook.mjs")], { input: "{}", encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PMX_AUTO_HOME: home, PMX_AUTO_RUN: RUN, PMX_AUTO_ROLE: "leader", ...env } });
  assert.match(stop({}).stdout, /"decision":"block"/, "control: without CI it blocks");
  assert.equal(stop({ PMX_AUTO_CI: "1" }).stdout, "");
  assert.match(stop({ PMX_AUTO_CI: "1", PMX_AUTO_RUN: "" }).stdout, /"decision":"block"/, "only a leader of a run");
});

test("ci-alone: the frozen checks do not run where CI judges, and still run everywhere else", async () => {
  const merged = async (files, opts) => {
    const x = runnerFor([newTask("T-1")], ({ work }) => work(files), opts);
    await quiet(() => x.r.task(x.run.tasks[0]));
    assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
    return x.read("verify").trim();
  };
  assert.equal(await merged({ "a.js": big() }), "");
  assert.equal(await merged({ "a.js": big() }, { judged: false }), "ran", "no base checks in CI");
  for (const f of ["package.json", ".github/workflows/other.yml", ".github/workflows/배포.yml"]) assert.equal(await merged({ "a.js": big(), [f]: "{}\n" }), "ran", f);
  // A frozen check that fails still sends such a change back.
  const bad = runnerFor([newTask("T-1")], ({ n, work, r }) => (n > 1 ? end(r) : work({ "package.json": "{}\n" })), { verify: "NOT VERIFIED" });
  await quiet(() => bad.r.task(bad.run.tasks[0]));
  assert.match(bad.sessions[1].prompt, /frozen checks .* failed/);
});

test("ci-alone: without a passing base check CI has not passed", () => {
  const ok = { status: "completed", conclusion: "success" };
  const base = "Verify (base checks)";
  assert.equal(ciState([{ ...ok, name: "x" }], [], [base]), "missing");
  assert.equal(ciState([{ ...ok, name: "x" }, { ...ok, name: base }], [], [base]), "success");
  assert.equal(ciState([{ name: base, status: "completed", conclusion: "skipped" }], [], [base]), "missing");
  assert.equal(ciState([{ ...ok, name: "x" }, { name: base, status: "in_progress" }], [], [base]), "pending");
  assert.deepEqual([["missing", 1000], ["missing", 10 * 60_000], ["none", 1000], ["none", 10 * 60_000], ["pending", 10 * 60_000], ["pending", 100 * 60_000]].map(([s, ms]) => settled(s, ms)), ["pending", "missing", "pending", "none", "pending", "timeout"]);
});

test("ci-with-review: CI and the review run at the same time, and the leader gets both results at once", async () => {
  let head;
  const x = runnerFor([newTask("T-1")], ({ n, work, r }) => {
    if (n > 1) return end(r);
    head = work({ "a.js": big() });
    x.ci(head, `${run1("Verify (scripts/verify)", null)}\n`);
    process.env.FAKE_FINDING = '{"severity":"minor","title":"odd name","detail":"d"}';
    // CI ends (and fails) only after the reviewer has answered: waiting for CI first would never end.
    const log = r.log.bind(r);
    r.log = (e) => { log(e); if (e.event === "reviews") x.ci(head, FAIL); };
  });
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(x.read("reviews").trim(), "review");
  assert.match(x.sessions[1].prompt, /^CI is failure on/);
  assert.match(x.sessions[1].prompt, /log of job 55: boom/, "the failing log, which the leader cannot read itself");
  assert.match(x.sessions[1].prompt, /odd name/);
  assert.equal(x.run.merged.length, 0);
});

test("main-ci-not-waited: the next task starts while main's CI is still going", async () => {
  const x = runnerFor([newTask("T-1"), newTask("T-2")], ({ task, work, r }) => (task.id === "T-2" ? end(r) : work({ "a.js": big() })));
  x.afterMerge(`${run1("Verify", null)}\n`);
  await quiet(() => x.r.pass());
  assert.deepEqual(x.sessions.map((s) => s.id), ["T-1", "T-2"]);
  assert.equal(x.run.mainCi, "pending");
});

test("main-ci-fix-task: a failure of main gets its fix as the next task, and merging waits for it", async () => {
  const x = runnerFor([newTask("T-1"), newTask("T-2"), newTask("T-3")], ({ task, n, work }) => {
    if (task.id === "T-2" && n === 1) x.ci(x.run.mainSha, FAIL); // main fails while T-2 is being made
    if (n === 1) work({ [`${task.id}.js`]: big(task.id) });
  });
  x.afterMerge(`${run1("Verify", null)}\n`);
  await quiet(() => x.r.pass());
  assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1", "MAIN-FIX-1", "T-2", "T-3"]);
  const fix = x.sessions.find((s) => s.id === "MAIN-FIX-1");
  assert.match(fix.prompt, /log of job 55: boom/);
  assert.equal(isStopped(x.r.dir), false);
});

test("main-ci-fix-task: when main still fails after the fix, the run stops", async () => {
  const x = runnerFor([newTask("T-1"), newTask("T-2")], ({ task, work, logs }) => {
    work({ [`${task.id}.js`]: big(task.id) });
    if (task.id === "MAIN-FIX-1") writeFileSync(path.join(logs, "main-ci"), FAIL);
  });
  x.afterMerge(FAIL);
  await quiet(() => x.r.pass());
  assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1", "MAIN-FIX-1"]);
  assert.ok(isStopped(x.r.dir));
  assert.match(readFileSync(x.r.p.stop, "utf8"), /main CI is failure after a task to fix it/);
  assert.equal(x.run.tasks.filter((t) => t.fixesMain).length, 1);
});

test("main-ci-fix-task: before the final check main's CI has to end, and the gate still refuses a failed main", async () => {
  const x = runnerFor([newTask("T-1", { status: "merged" })], ({ work }) => work({ "fix.js": big() }));
  x.r.watchMain(x.run.mainSha);
  x.ci(x.run.mainSha, FAIL);
  assert.equal(await quiet(() => x.r.settleMain()), true);
  assert.deepEqual(x.run.merged.map((m) => m.task), ["MAIN-FIX-1"]);
  const says = (f) => gateReasons(f).some((r) => r.startsWith("main CI"));
  assert.deepEqual([{ mainCi: "success" }, { mainCi: "pending" }, { mainCi: "failure" }, { mainCi: "failure", fixesMain: true }, { mainCi: "none" }, { mainCi: "timeout", fixesMain: true }, {}].map(says), [false, false, true, false, true, true, true]);
});

test("small-task: the leader decides a small change itself, without opinions or a plan review", () => {
  const text = leaderPrompt({ id: "T-1", title: "t" }, { words: "w", reviewers: "1", lang: "en" }, "b", { ci: true });
  const size = text.split("\n").findIndex((l) => l.startsWith("- Size first"));
  assert.ok(size > 0 && size < text.split("\n").findIndex((l) => l.startsWith("- Decide yourself")));
  assert.match(text, /at most 3 files and about 150 lines .*data or migrations, payments, login or permissions.*size: small.*without `scripts\/pmx-auto decide`, and skip the plan stage of pmx-review/);
});

test("light-no-review: at most 10 lines outside tests and documents merge on CI alone; anything else gets its reviewer", async () => {
  const reviews = async (files) => {
    const x = runnerFor([newTask("T-1")], ({ work }) => work(files));
    await quiet(() => x.r.task(x.run.tasks[0]));
    assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
    return x.read("reviews").split("\n").filter(Boolean).length;
  };
  assert.equal(await reviews({ "app.js": "2\n", "app.test.js": big("test"), "docs/a.md": big() }), 0);
  assert.equal(await reviews({ "app.js": "2\n".repeat(9) }), 0, "9 added and 1 removed");
  assert.equal(await reviews({ "app.js": "2\n".repeat(10) }), 1, "10 added and 1 removed");
  // One line is enough for a reviewer in these.
  for (const f of ["scripts/lib/x.mjs", "scripts/lib/가드.mjs", ".githooks/pre-push", "db/migration/V2__x.sql", "package-lock.json", "gradle/libs.versions.toml", "Dockerfile", "infra/prod/terraform.tfvars", "AGENTS.md", "src/SecurityConfig.kt"]) {
    assert.equal(await reviews({ [f]: "2\n" }), 1, f);
  }
  assert.equal(await reviews({ "화면.js": "2\n" }), 0, "an ordinary file with a Korean name");
  assert.equal(await reviews({ "app.js": "2\n", "app.test.js": "x\n".repeat(200) }), 1, "a long test file");
  assert.ok(gateReasons({ need: 0 }).some((r) => r.startsWith("no reviewer count")), "a count of 0 without the measured reason is refused");
  assert.ok(!gateReasons({ need: 0, light: true }).some((r) => r.startsWith("no reviewer count")));
});

test("light-no-review: a safety file moved out of its place gets a reviewer", async () => {
  const x = runnerFor([newTask("T-1")], ({ wt, work }) => {
    mkdirSync(path.join(wt, "docs"), { recursive: true });
    gitIn(wt)("mv", "scripts/lib/safe.mjs", "docs/safe.md");
    work({});
  });
  put(x.r.root, "scripts/lib/safe.mjs", "1\n2\n3\n");
  x.g("add", "-A");
  x.g("commit", "-qm", "safe");
  x.g("push", "-q", "origin", "HEAD:refs/heads/main");
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
  assert.equal(x.read("reviews").trim(), "review");
});

test("main-ci: a question GitHub did not answer is asked again, never read as no checks or a pass", () => {
  const pass = `${run1("Verify (base checks)", "success")}\n`;
  const gh = (runsOk, statusOk) => (_, ...a) => (a[2].includes("check-runs") ? { ok: runsOk, out: runsOk ? pass : "" } : { ok: statusOk, out: statusOk ? '{"state":"success"}' : "" });
  assert.deepEqual([[true, true], [false, true], [true, false], [false, false]].map(([a, b]) => readCi(gh(a, b), "/", "o/r", "abc")), ["success", "unknown", "unknown", "unknown"]);
  // Asked first long after the merge: one missed answer decides nothing, and the next one counts.
  const min = 60_000;
  const watch = { at: 0 };
  assert.equal(watched(watch, "unknown", 100 * min), "pending");
  assert.equal(watched(watch, "success", 101 * min), "success");
  assert.deepEqual([watched(watch, "unknown", 200 * min), watched(watch, "unknown", 289 * min), watched(watch, "unknown", 291 * min)], ["pending", "pending", "timeout"]);
  assert.equal(watched({ at: 0 }, "pending", 100 * min), "timeout", "GitHub says it still runs");
});

test("main-ci: a fix task whose merge is found on resume counts as tried", () => {
  const x = runnerFor([newTask("MAIN-FIX-1", { status: "working", pr: 7, mergeStarted: "abc", fixesMain: true })], () => {});
  writeFileSync(path.join(x.logs, "merged-7"), "abc");
  reconcile(x.r.root, x.run);
  assert.equal(x.run.tasks[0].status, "merged");
  assert.equal(x.run.mainFixed, true);
});

test("main-ci: a task put back until main is fixed gets what CI said about it", async () => {
  const x = runnerFor([newTask("T-1"), newTask("T-2")], ({ task, n, work, r }) => {
    if (task.id === "T-2" && n === 2) return end(r);
    const head = work({ [`${task.id}.js`]: big(task.id) });
    if (task.id === "T-2") {
      x.ci(head, FAIL);
      x.ci(x.run.mainSha, FAIL);
    }
  });
  x.afterMerge(`${run1("Verify", null)}\n`);
  await quiet(() => x.r.pass());
  assert.deepEqual(x.sessions.map((s) => s.id), ["T-1", "T-2", "MAIN-FIX-1", "T-2"]);
  assert.match(x.sessions[3].prompt, /^CI is failure on/);
});

test("light-no-review: a task that had a reviewer keeps one", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, wt, work }) => {
    if (n === 1) return x.ci(work({ "a.js": big() }), FAIL);
    gitIn(wt)("rm", "-q", "a.js");
    work({ "app.js": "2\n" });
  });
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(x.run.tasks[0].status, "merged");
  assert.equal(x.read("reviews").trim().split("\n").length, 2);
});

// fix-without-ci (T-229): a critical finding goes to the leader without waiting for CI.
const GOING = `${run1("Verify (scripts/verify)", null)}\n${run1("Verify (base checks)", null)}\n`;
const NO_BASE = `${run1("Verify (scripts/verify)", "success")}\n`; // the check that judges has not shown up
const critical = (title) => { process.env.FAKE_FINDING = JSON.stringify({ severity: "critical", title, detail: "d" }); };
// The next reviewers find nothing new and close every finding that this text of the leader names.
const closeAll = (prompt, verdict = "fixed") => {
  process.env.FAKE_FINDING = "";
  process.env.FAKE_RESOLVED = [...new Set(prompt.match(/\S+-r\d+-\d+/g))].map((id) => JSON.stringify({ id, verdict, reason: "seen in the code" })).join(",");
};
const pastReview = (r, then) => {
  const log = r.log.bind(r);
  r.log = (e) => { log(e); if (e.event === "reviews") then(e); };
};
// The task, stopped when nothing happens for 30 seconds: a runner that waits for a CI that never ends would hang, and a hang
// is no failed test.
const inTime = async (x) => {
  const limit = setTimeout(() => end(x.r), 30_000);
  const log = x.r.log.bind(x.r);
  x.r.log = (e) => { log(e); limit.refresh(); };
  try {
    await quiet(() => x.r.task(x.run.tasks[0]));
  } finally {
    clearTimeout(limit);
  }
};

test("critical-goes-now: a critical finding goes to the leader while CI has not ended, whatever CI says of itself", async () => {
  for (const [name, state] of Object.entries({ GOING, none: "", NO_BASE, DOWN: "DOWN" })) {
    let first;
    const x = runnerFor([newTask("T-1")], ({ n, work, r, logs }) => {
      writeFileSync(path.join(logs, "order"), `${x.read("order")}leader ${n}\n`);
      if (n > 2) return end(r);
      const head = work({ "a.js": big(`x${n}`) });
      first ??= head;
      x.ci(head, state);
      critical(`lost order ${n}`);
    });
    await inTime(x);
    assert.equal(x.sessions.length, 3, name);
    const { prompt } = x.sessions[1];
    assert.match(prompt, /lost order 1/, name);
    assert.match(prompt, /CI has not ended/, name);
    assert.doesNotMatch(prompt, /CI is |Find the cause|CI on the head commit/, name);
    const after = x.read("order").split("leader 2")[1];
    assert.match(after, /^ci /m, `${name}: control, the new commit is asked about`);
    assert.doesNotMatch(after, new RegExp(`ci ${first}`), `${name}: nobody waits for the old commit`);
  }
});

test("critical-goes-now: with two reviewers the leader hears of it after both have answered", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, work, r, logs }) => {
    writeFileSync(path.join(logs, "order"), `${x.read("order")}leader ${n}\n`);
    if (n > 1) return end(r);
    x.ci(work({ "a.js": big() }), GOING);
    critical("lost order");
    process.env.FAKE_SECOND_LATE = "1";
  });
  x.run.reviewers = "2";
  await inTime(x);
  assert.equal(x.sessions.length, 2);
  assert.match(x.sessions[1].prompt, /lost order/);
  assert.deepEqual(x.read("order").split("\n").filter((l) => /^(leader|review)/.test(l)), ["leader 1", "review", "review", "leader 2"]);
});

test("known-failure-told: a check that failed already is told with the finding, with its log when GitHub gives one", async () => {
  for (const log of [false, true]) {
    const x = runnerFor([newTask("T-1")], ({ n, work, r, logs }) => {
      if (n > 1) return end(r);
      x.ci(work({ "a.js": big() }), `${run1("Verify (scripts/verify)", "failure")}\n${run1("Verify (base checks)", null)}\n`);
      if (!log) writeFileSync(path.join(logs, "no-log"), "");
      critical("lost order");
    });
    await inTime(x);
    assert.equal(x.sessions.length, 2);
    const { prompt } = x.sessions[1];
    assert.match(prompt, /^CI is failure on/);
    assert.match(prompt, /Verify \(scripts\/verify\): failure/);
    assert.match(prompt, /lost order/);
    assert.equal(/log of job 55: boom/.test(prompt), log);
    assert.equal(/GitHub gave no log/.test(prompt), !log);
  }
});

// As GitHub gives the log of a whole job: the steps that clean up come after the one that failed.
const JOB_LOG = "2026-12-28T13:29:28Z ##[group]Run scripts/verify --all\n2026-12-28T13:29:29Z not ok 1 - orders are kept\n2026-12-28T13:29:29Z ##[error]Process completed with exit code 1.\n2026-12-28T13:29:33Z Cleaning up orphan processes\n";

test("running-log: while CI still runs, the leader gets the log of the check that failed, up to its error", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, work, r, logs }) => {
    if (n > 1) return end(r);
    x.ci(work({ "a.js": big() }), `${run1("Verify (scripts/verify)", "failure")}\n${run1("Verify (base checks)", null)}\n`);
    writeFileSync(path.join(logs, "no-log"), "");
    writeFileSync(path.join(logs, "job-log"), JOB_LOG);
    critical("lost order");
  });
  await inTime(x);
  const { prompt } = x.sessions[1];
  assert.match(prompt, /not ok 1 - orders are kept\n.*##\[error\]Process completed with exit code 1\./);
  assert.doesNotMatch(prompt, /Cleaning up orphan processes|GitHub gave no log/);
});

test("log-as-before: the log of the failed step is enough when GitHub gives it, and an error is no log", () => {
  const ask = (step, job) => {
    const asked = [];
    const gh = (_root, ...args) => {
      asked.push(args.join(" "));
      if (args[0] === "run") return step;
      return /check-runs/.test(args.join(" ")) ? { ok: true, out: run1("Verify", "failure") } : job;
    };
    return { text: failedLogs(gh, "/", "o/r", "abc"), asked };
  };
  const given = ask({ ok: true, out: "the step's own log" }, { ok: true, out: JOB_LOG });
  assert.equal(given.text, "### Verify: failure\nthe step's own log");
  // For some jobs gh does not know which step failed and gives all of them, the clean-up at the end too.
  const all = ask({ ok: true, out: JOB_LOG }, { ok: false, out: "" });
  assert.match(all.text, /not ok 1 - orders are kept\n.*##\[error\]Process completed with exit code 1\.$/);
  assert.ok(!given.asked.some((a) => a.includes("actions/jobs")), "nothing more is asked");
  const none = ask({ ok: false, out: "" }, { ok: false, out: '{"message":"Not Found"}' });
  assert.equal(none.text, "### Verify: failure\n(GitHub gave no log.)");
  assert.ok(none.asked.includes("api repos/o/r/actions/jobs/55/logs"), "both were asked before saying so");
});

test("known-failure-told: a CI that failed during the review is told, also when GitHub does not answer after it", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, work, r }) => {
    if (n > 1) return end(r);
    const head = work({ "a.js": big() });
    x.ci(head, FAIL);
    critical("lost order");
    pastReview(r, () => x.ci(head, "DOWN"));
  });
  await inTime(x);
  assert.match(x.sessions[1].prompt, /^CI is failure on/);
  assert.match(x.sessions[1].prompt, /lost order/);
});

test("merge-still-needs-ci: what went back without CI is merged only after the CI of its own commit has passed", async () => {
  // How the finding is closed (a new commit, or the leader's reason on the same one) and how that commit's CI ends.
  for (const [again, ends] of [[true, PASS], [true, FAIL], [false, PASS]]) {
    let head;
    let before;
    const x = runnerFor([newTask("T-1")], ({ n, work, r }) => {
      if (n > 2) return end(r);
      if (n === 1 || again) head = work({ "a.js": big(`x${n}`) });
      x.ci(head, GOING);
      if (n === 1) return critical("lost order");
      closeAll(x.sessions[1].prompt, again ? "fixed" : "not-a-problem");
      pastReview(r, () => setTimeout(() => { // time enough to merge for a runner that does not wait
        before = x.read("order").includes("merge");
        x.ci(head, ends);
      }, 500));
    });
    await inTime(x);
    assert.equal(before, false, "not merged while its CI goes on");
    assert.deepEqual(x.run.merged.map((m) => m.sha), ends === PASS ? [head] : []);
    assert.equal(x.sessions.length, ends === PASS ? 2 : 3);
    if (ends === FAIL) assert.match(x.sessions[2].prompt, /^CI is failure on/);
  }
});

test("open-ci-not-counted: another finding in each round does not hold the task, however often CI has not ended", async () => {
  const x = runnerFor([newTask("T-1")], ({ n, work, r }) => {
    if (n > 3) return end(r);
    if (n > 1) closeAll(x.sessions.map((s) => s.prompt).join("\n"));
    x.ci(work({ "a.js": big(`x${n}`) }), GOING);
    critical(["lost order", "open door", "wrong sum"][n - 1]);
  });
  await inTime(x);
  assert.equal(x.sessions.length, 4, `held: ${x.run.tasks[0].heldReason}`);
  assert.notEqual(x.run.tasks[0].status, "held");
});

test("open-ci-not-counted: the same finding three times holds the task, whatever CI said in between", async () => {
  for (const states of [[GOING, "", NO_BASE], [GOING, FAIL, GOING]]) {
    const x = runnerFor([newTask("T-1")], ({ n, work, r }) => {
      if (n > 3) return end(r);
      process.env.FAKE_FINDING = "";
      if (n === 1) critical("lost order");
      x.ci(work({ "a.js": big(`x${n}`) }), states[n - 1]);
    });
    await inTime(x);
    const [task] = x.run.tasks;
    assert.equal(task.status, "held");
    assert.equal(x.sessions.length, 3);
    assert.match(task.heldReason, /the same problem 3 times: 1 open critical finding\(s\): \S+-r1-1$/);
    assert.doesNotMatch(JSON.stringify([task.heldReason, task.attempts]), /lost order/, "these go into a public report");
  }
});
