// auto-blocked-hold (T-047): a leader that ends with BLOCKED holds its task at once. The real runner loop runs in temp
// repositories with fake gh, claude and frozen tools whose checks always pass, so only the leader's word can hold it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseStream } from "../lib/auto/claude.mjs";
import { hashDir } from "../lib/auto/freeze.mjs";
import { leaderPrompt, Runner } from "../lib/auto/main.mjs";
import { buildReport } from "../lib/auto/report.mjs";
import { isStopped, paths, setStop, stateDir, writeJson } from "../lib/auto/state.mjs";
import { TEXT } from "../lib/auto/text.mjs";
import { commit as commitIn, fakeBin, tempProject } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const tmp = (p) => tempDir(p);
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
process.env.PMX_AUTO_HOME = tmp("abh-home-");
process.env.PMX_AUTO_WORK = tmp("abh-work-");
const bin = tmp("abh-bin-");
exe(path.join(bin, "gh"), `#!/bin/sh
echo "$*" >> "$FAKE_LOGS/gh"
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "pr create"*) echo https://example.com/o/r/pull/7 ;;
  *check-runs*) echo '{"status":"completed","conclusion":"success"}' ;;
esac
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
// Reviewers find FAKE_FINDING, by default nothing. Leaders are played by the test (play below).
exe(path.join(bin, "claude"), `#!/bin/sh
echo review >> "$FAKE_LOGS/claude"
echo "{\\"type\\":\\"result\\",\\"subtype\\":\\"success\\",\\"is_error\\":false,\\"result\\":\\"\\",\\"structured_output\\":{\\"findings\\":[$FAKE_FINDING],\\"resolved\\":[]}}"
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

// A clone with a bare origin and one commit on main.
function clone() {
  const origin = path.join(tmp("abh-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tmp("abh-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  put(dir, "workflow.config.json", '{"docsLanguage":"en"}');
  put(dir, ".gitignore", ".pmaster/\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  return { dir, g, origin };
}

const RUN = "20261222-000000";
const newTask = (id, more = {}) => ({ id, title: `task ${id}`, why: "", depends: [], status: "todo", shas: [], ...more });

// A runner whose leader sessions are played by `play(task, session number, commit)`, which returns the last answer. The
// answer goes through the real leader step, so what is read from it and what is kept on the task are the real thing.
function runnerFor(tasks, play, prompts = []) {
  const repo = clone();
  const logs = tmp("abh-logs-");
  process.env.FAKE_LOGS = logs;
  const frozen = path.join(paths(stateDir(repo.dir)).runDir(RUN), "frozen");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\necho ran >> "${logs}/verify"\n[ -e "${logs}/fail" ] && echo "verify: NOT VERIFIED" || echo "verify: VERIFIED"\n`);
  for (const f of ["audit-run", "worktree-deps", "check-secrets"]) exe(path.join(frozen, "scripts", f), "#!/bin/bash\nexit 0\n");
  // autoMerge off: the merge gate sends back whatever the leader did, so no test depends on a merge.
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang: "en", tasks, merged: [], autoMerge: false, mainCi: "success", repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const r = new Runner(repo.dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id } });
  mkdirSync(r.runDir, { recursive: true });
  const sessions = {};
  const real = r.leader.bind(r);
  r.leader = async (task, wt, prompt) => {
    prompts.push(prompt);
    const n = (sessions[task.id] = (sessions[task.id] ?? 0) + 1);
    const commit = (file) => {
      put(wt, `product/features/${task.id}/acceptance.json`, JSON.stringify({ feature: task.id, items: [{ id: "a", description: "d", verify: "true" }] }));
      put(wt, file, "x\n".repeat(11)); // more than a change that gets no reviewer (auto-fast)
      gitIn(wt)("add", "-A");
      gitIn(wt)("commit", "-qm", file);
    };
    const answer = play(task, n, commit, r, wt);
    const one = tmp("abh-one-");
    exe(path.join(one, "claude"), `#!/bin/sh\ncat <<'EOF'\n${JSON.stringify({ type: "result", subtype: "success", is_error: false, result: answer })}\nEOF\n`);
    const before = process.env.PATH;
    process.env.PATH = `${one}${path.delimiter}${before}`;
    try {
      return await real(task, wt, prompt);
    } finally {
      process.env.PATH = before;
    }
  };
  const read = (n) => (existsSync(path.join(logs, n)) ? readFileSync(path.join(logs, n), "utf8") : "");
  return { ...repo, r, run, sessions, logs, read };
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
const branchOf = (id) => `auto/${RUN}/${id}`;
const giveUp = (r) => (setStop(r.dir, "end of the test"), "DONE");

test("blocked-holds: BLOCKED holds the task at once, with or without commits", async () => {
  for (const commits of [true, false]) {
    const x = runnerFor([newTask("T-1")], (t, n, commit, r) => {
      if (n > 1) return giveUp(r);
      if (commits) commit("made.txt");
      return "SUMMARY: half done\nBLOCKED: no payment key";
    });
    await quiet(() => x.r.task(x.run.tasks[0]));
    assert.equal(x.run.tasks[0].status, "held");
    assert.equal(x.run.tasks[0].leaderBlocked, "no payment key");
    assert.equal(x.sessions["T-1"], 1);
    assert.equal(x.read("verify"), "", "no check runs");
    assert.equal(x.read("claude"), "", "no reviewer runs");
    assert.equal(x.read("gh"), "", "nothing is asked of GitHub");
    assert.equal(x.g("ls-remote", "--heads", "origin", branchOf("T-1")), "", "nothing is pushed");
    if (commits) assert.match(x.g("show", `${branchOf("T-1")}:made.txt`), /^x\n/, "the commits stay on the branch");
  }
});

test("blocked-holds: also when a stop comes at the same time, and an earlier BLOCKED is not kept", async () => {
  const stopped = runnerFor([newTask("T-1")], (t, n, commit, r) => (setStop(r.dir, "person typed /pmx-auto stop"), "BLOCKED: no key"));
  await quiet(() => stopped.r.task(stopped.run.tasks[0]));
  assert.equal(stopped.run.tasks[0].status, "held", "resume must not go on with it");
  // The git config changed too: that reason, a stop, and still no second try. No git runs there any more.
  const config = runnerFor([newTask("T-1")], (t, n, commit) => (commit("made.txt"), "BLOCKED: no key"));
  const real = config.r.leader;
  config.r.leader = async (...a) => ({ ...(await real(...a)), configChanged: true });
  await quiet(() => config.r.task(config.run.tasks[0]));
  assert.equal(config.run.tasks[0].heldReason, TEXT.en.runner.gitConfigChanged);
  assert.equal(config.run.tasks[0].noRetry, true);
  assert.equal(config.run.tasks[0].localBranch, undefined);
  // A task that had said BLOCKED before (a run from an older runner) and is done now goes on to the checks.
  const later = runnerFor([newTask("T-1", { leaderBlocked: "old reason" })], (t, n, commit, r) => (n > 1 ? giveUp(r) : (commit("made.txt"), "DONE")));
  await quiet(() => later.r.task(later.run.tasks[0]));
  assert.equal(later.read("verify").trim(), "ran");
  assert.equal(later.run.tasks[0].leaderBlocked ?? null, null);
});

test("blocked-with-pr: the open pull request becomes a draft and gets nothing more", async () => {
  let first;
  const x = runnerFor([newTask("T-1")], (t, n, commit, r, wt) => {
    if (n > 2) return giveUp(r);
    commit(`made-${n}.txt`);
    if (n === 1) first = gitIn(wt)("rev-parse", "HEAD");
    return n === 1 ? "DONE" : "BLOCKED: the fix needs a person";
  });
  await quiet(() => x.r.task(x.run.tasks[0]));
  const [task] = x.run.tasks;
  assert.equal(task.pr, 7, "control: the first round opened the pull request");
  assert.equal(x.sessions["T-1"], 2);
  assert.equal(task.status, "held");
  assert.match(x.read("gh"), /^pr ready 7 --undo$/m);
  assert.doesNotMatch(x.read("gh"), /^pr merge/m);
  assert.equal(x.read("verify").trim(), "ran", "the checks ran for the first round only");
  assert.equal(x.g("ls-remote", "--heads", "origin", branchOf("T-1")).split("\t")[0], first);
});

test("blocked-last-word: the later of BLOCKED and a line that is just DONE counts", () => {
  const blocked = (text) => parseStream(JSON.stringify({ type: "result", subtype: "success", is_error: false, result: text })).leaderBlocked;
  for (const [text, reason] of [
    ["SUMMARY: x\nBLOCKED: no key", "no key"],
    ["DONE\nBLOCKED: no key", "no key"],
    ["BLOCKED: first\nBLOCKED: second", "second"],
    ["**BLOCKED: no key**", "no key"],
    ["**BLOCKED:** no key", "no key"],
    ["`BLOCKED: no key`", "no key"],
    ["- BLOCKED: no key", "no key"],
    ["BLOCKED：no key", "no key"],
    ["BLOCKED - no key", "no key"],
    ["BLOCKED:\n\nno key", "no key"],
    ["BLOCKED: no key\n- DONE: the first half", "no key"],
    ["BLOCKED: no key\nThe rest is DONE", "no key"],
    ["SUMMARY: x\nBLOCKED", ""],
    ["BLOCKED:", ""],
    ["BLOCKED: no key\nFound it after all.\nSUMMARY: x\n**DONE**", null],
    ["BLOCKED:\nDONE", null],
    ["BLOCKED: no key\nDONE.", null],
    ["BLOCKED: no key\n`DONE`", null],
    ["SUMMARY: x\nDONE", null],
    ["BLOCKED by the guard at first, solved.\nDONE", null],
    ["BLOCKED tasks are now held.", null],
    ["A task that says BLOCKED: x is held.", null],
    ["", null],
  ]) assert.equal(blocked(text), reason, JSON.stringify(text));
  assert.equal(blocked(`BLOCKED: ${os.homedir()}/x is protected`), "~/x is protected");
});

test("blocked-not-retried: a mark keeps blocked and over-time tasks out of the second try, not the words of the reason", async () => {
  const x = runnerFor([
    newTask("T-1"),
    newTask("T-2", { activeMs: 5 * 3600_000 }),
    newTask("T-3", { status: "held", heldReason: "checks: a test about hours of work failed" }),
  ], () => "BLOCKED: no key");
  Object.assign(x.run, { status: "stopped", autoMerge: true });
  assert.equal(x.r.save(), true, "control: origin has the run's record");
  writeJson(x.r.p.approval, { by: "person", runId: RUN, resumedBy: "person", resumedAt: new Date().toISOString() });
  put(x.dir, "workflow.config.json", '{"docsLanguage":"en","git":{"mode":"custom","mergeInto":"main","needPR":true,"autoCommit":true,"autoPush":true,"autoMerge":true}}');
  await quiet(() => x.r.start());
  assert.equal(x.r.run.status, "done", x.r.run.error ?? x.r.run.stopReason);
  assert.deepEqual(x.sessions, { "T-1": 1, "T-3": 1 });
  assert.deepEqual(x.r.run.tasks.map((t) => [t.id, t.status, Boolean(t.retried)]), [["T-1", "held", false], ["T-2", "held", false], ["T-3", "held", true]]);
});

test("blocked-streak: three different reasons in a row go on, the same reason three times stops the run", async () => {
  const four = () => [1, 2, 3, 4].map((n) => newTask(`T-${n}`));
  const words = { "T-1": "criterion 1 is wrong", "T-2": "criterion 2 is wrong", "T-3": "criterion 3 is wrong", "T-4": "no design" };
  const different = runnerFor(four(), (t) => `BLOCKED: ${words[t.id]}`);
  await quiet(() => different.r.pass());
  assert.deepEqual(different.run.tasks.map((t) => t.status), ["held", "held", "held", "held"]);
  assert.equal(isStopped(different.r.dir), false);
  const same = runnerFor(four(), () => "BLOCKED: not logged in");
  await quiet(() => same.r.pass());
  assert.deepEqual(same.run.tasks.map((t) => t.status), ["held", "held", "held", "todo"]);
  assert.equal(isStopped(same.r.dir), true);
});

test("blocked-report: the reason once, where the work is, and nothing about security in a public issue", async () => {
  const x = runnerFor([newTask("T-1")], (t, n, commit, r, wt) => {
    if (n > 1) return giveUp(r);
    commit("made.txt");
    put(wt, "left.txt", "x\n");
    put(wt, "also/left.txt", "x\n");
    put(wt, "also/left-2.txt", "x\n");
    return "SUMMARY: half of it works\nBLOCKED: no payment key";
  });
  await quiet(() => x.r.task(x.run.tasks[0]));
  const [held] = x.run.tasks;
  assert.equal(held.status, "held");
  const report = (task, publicRepo, lang = "en") => buildReport({ ...x.run, lang, status: "done", startedAt: "2026-12-22T00:00:00Z", endedAt: "2026-12-22T01:00:00Z", tasks: [task] }, { repo: "o/r", publicRepo }).body;
  for (const body of [report(held, false), report(held, true)]) {
    assert.equal(body.split("no payment key").length - 1, 1, body);
    assert.ok(body.includes(branchOf("T-1")), body);
    assert.match(body, /3 files? .*not committed/, body);
  }
  // Details kept from the public go to a fix task; its pull request brings the summary into the report too.
  const secret = { ...held, pr: 7, detail: "- token in the log" };
  assert.doesNotMatch(report(secret, true), /no payment key|half of it works/);
  assert.match(report(secret, false), /no payment key/);
  assert.match(report(secret, false), /half of it works/);
  // With no commits there is no branch to point to.
  const none = runnerFor([newTask("T-1")], (t, n, commit, r) => (n > 1 ? giveUp(r) : "BLOCKED: no payment key"));
  await quiet(() => none.r.task(none.run.tasks[0]));
  assert.ok(!report(none.run.tasks[0], false).includes(branchOf("T-1")));
  assert.doesNotMatch(report(none.run.tasks[0], false), /not committed/);
  assert.equal(new Set(["ko", "en", "zh"].map((l) => TEXT[l].runner.leaderBlocked)).size, 3, "in every language");
});

test("blocked-report: a security finding of an earlier round still keeps the leader's words local", async () => {
  process.env.FAKE_FINDING = '{"id":"s1","severity":"critical","title":"t","detail":"d","perspective":"security"}';
  const x = runnerFor([newTask("T-1")], (t, n, commit, r) => {
    if (n > 3) return giveUp(r);
    commit(`made-${n}.txt`);
    if (n === 2) process.env.FAKE_FINDING = "";
    return n < 3 ? "DONE" : "SUMMARY: the token is hidden\nBLOCKED: the token stays in the log";
  });
  await quiet(() => x.r.task(x.run.tasks[0]));
  delete process.env.FAKE_FINDING;
  const [task] = x.run.tasks;
  assert.equal(task.status, "held");
  assert.equal(task.round, 2, "control: two rounds were reviewed");
  // As after a resume, when only the last round's findings are left.
  const body = (publicRepo) => buildReport({ ...x.run, status: "done", startedAt: "2026-12-22T00:00:00Z", endedAt: "2026-12-22T01:00:00Z", tasks: [{ ...task, findings: [] }] }, { repo: "o/r", publicRepo }).body;
  assert.doesNotMatch(body(true), /the token/);
  assert.match(body(false), /the token stays in the log/);
});

test("blocked-told: every text the leader gets says what BLOCKED does", async () => {
  const texts = [leaderPrompt({ id: "T-1", title: "t" }, { words: "w", reviewers: "1", lang: "en" }, "b")];
  // Sent back for no commits, for missing criteria, for the checks and by the merge gate.
  const x = runnerFor([newTask("T-1")], (t, n, commit, r, wt) => {
    if (n === 5) return giveUp(r);
    if (n === 2) { put(wt, "a.txt", "a"); gitIn(wt)("add", "-A"); gitIn(wt)("commit", "-qm", "no criteria"); }
    if (n === 3) { commit("made.txt"); put(x.logs, "fail", ""); }
    if (n === 4) { commit("more.txt"); rmSync(path.join(x.logs, "fail")); }
    return "DONE";
  }, texts);
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.deepEqual(texts.slice(2).map((t) => t.split(" ").slice(0, 3).join(" ")), ["There are no", "The frozen checks", "The frozen checks", "Round 1 on"], "control");
  for (const t of texts) {
    assert.match(t, /BLOCKED holds the task at once/);
    assert.match(t, /no second try/);
    assert.match(t, /commit what you have first/);
  }
});

// The Stop hook of the frozen copy, as a leader session calls it.
function stop(dir, payload, env) {
  const home = tmp("abh-hook-");
  cpSync(path.join(dir, "scripts"), path.join(home, "frozen", "scripts"), { recursive: true });
  const r = spawnSync("node", [path.join(home, "frozen", "scripts", "lib", "stop-hook.mjs")], {
    input: JSON.stringify({ session_id: "s1", hook_event_name: "Stop", stop_hook_active: false, ...payload }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "", PMX_AUTO_HOME: home, ...env },
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).decision : "allowed";
}

test("blocked-stop-hook: a leader that says BLOCKED may stop at once; everyone else is held as before", () => {
  const project = () => {
    const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxIterations: 9, maxSameFailure: 99 }), "product/features/demo/progress.md": "- 2026-12-10 approved: intent and acceptance (3 items) by owner\n" });
    commitIn(dir, { "package.json": JSON.stringify({ scripts: { "check:docs": "exit 1" } }), "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-001 demo -> verify: scripts/verify -> feature: demo\n" });
    return dir;
  };
  const leader = { PMX_AUTO_RUN: "r", PMX_AUTO_ROLE: "leader" };
  const said = { last_assistant_message: "SUMMARY: x\nBLOCKED: no key" };
  const dir = project();
  assert.equal(stop(dir, said, leader), "allowed");
  assert.equal(existsSync(path.join(dir, ".pmaster/evidence")), false, "no check runs");
  assert.equal(stop(dir, { last_assistant_message: "BLOCKED: no key\nDONE" }, leader), "block");
  assert.equal(stop(dir, {}, leader), "block", "no last message");
  assert.equal(stop(dir, said, { PMX_AUTO_RUN: "r", PMX_AUTO_ROLE: "reviewer" }), "block");
  assert.equal(stop(dir, said, {}), "block", "an ordinary session");
});
