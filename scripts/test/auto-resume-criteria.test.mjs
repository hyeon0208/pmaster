// resume-criteria (T-053): `/pmx-auto resume` reads run.json again, so the acceptance criteria kept there are checked
// against what the runner pushed (or the branch's own criteria commit) before any task goes on. The real runner loop
// runs in temp repositories with fake gh, claude and frozen tools; the test plays the leader and changes the records.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { changedCriteria } from "../lib/auto/criteria.mjs";
import { hashDir } from "../lib/auto/freeze.mjs";
import { main, Runner } from "../lib/auto/main.mjs";
import { buildReport } from "../lib/auto/report.mjs";
import { clearStop, paths, readJson, setStop, stateDir, writeJson } from "../lib/auto/state.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const tmp = (p) => tempDir(p);
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
process.env.PMX_AUTO_HOME = tmp("arc-home-");
process.env.PMX_AUTO_WORK = tmp("arc-work-");
const bin = tmp("arc-bin-");
const checkRuns = (conclusion) => ["Verify (scripts/verify)", "Verify (base checks)"].map((name) => JSON.stringify({ name, status: "completed", conclusion, details_url: "https://github.com/o/r/actions/runs/1/job/55" })).join("\n");
// CI passes unless FAKE_LOGS/ci-fails is there. A merge moves the bare origin's main, as GitHub would.
exe(path.join(bin, "gh"), `#!/bin/bash
echo "$*" >> "$FAKE_LOGS/gh"
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "pr create"*) echo x >> "$FAKE_LOGS/prs"; echo "https://example.com/o/r/pull/$(grep -c x "$FAKE_LOGS/prs")" ;;
  "run view"*) echo "log of job 55: boom" ;;
  *check-runs*) if [ -f "$FAKE_LOGS/ci-fails" ]; then echo '${checkRuns("failure")}'; else echo '${checkRuns("success")}'; fi ;;
  "pr merge"*) git -C "$FAKE_REPO" push -q origin "$last:refs/heads/main" && echo "$last" > "$FAKE_LOGS/merged-$3" ;;
  "pr view"*) [ -f "$FAKE_LOGS/merged-$3" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE_LOGS/merged-$3")\\"}}" ;;
esac
exit 0
`);
exe(path.join(bin, "claude"), `#!/bin/sh
echo '{"type":"result","subtype":"success","is_error":false,"result":"DONE","structured_output":{"findings":[],"resolved":[]}}'
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const commitIn = (dir, files) => {
  for (const [f, v] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), typeof v === "string" ? v : `${JSON.stringify(v, null, 2)}\n`);
  }
  gitIn(dir)("add", "-A");
  gitIn(dir)("commit", "-qm", "work");
  return gitIn(dir)("rev-parse", "HEAD");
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

const RUN = "20261223-000000";
const CONFIG = { docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } };
const code = (s) => `${s}\n`.repeat(11); // more than a change that gets no reviewer
const fileOf = (id) => `product/features/${id}/acceptance.json`;
const branchOf = (id) => `auto/${RUN}/${id}`;
const criteria = (...items) => ({ feature: "f", items: items.map(([id, description]) => ({ id, description, verify: "true" })) });
const APPROVED = criteria(["a", "as approved"]);
const EASY = criteria(["a", "easier"]);

// One repository with a bare origin and one autonomous run in it. judged: CI decides, so a commit is pushed as soon as
// its criteria pass; else the frozen verify decides first, and it fails while the file frozen-fails is there.
function project(ids, { judged = true, files = {} } = {}) {
  const origin = path.join(tmp("arc-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tmp("arc-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  commitIn(dir, { "workflow.config.json": CONFIG, ".gitignore": ".pmaster/\n", ".github/workflows/ci.yml": `jobs:\n  a:\n    name: Verify${judged ? " (base checks)" : ""}\n`, ...files });
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  const logs = tmp("arc-logs-");
  const frozen = path.join(paths(stateDir(dir)).runDir(RUN), "frozen");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\n[ -e "${logs}/frozen-fails" ] && echo "verify: NOT VERIFIED" || echo "verify: VERIFIED"\n`);
  for (const f of ["audit-run", "worktree-deps", "check-secrets"]) exe(path.join(frozen, "scripts", f), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(frozen, "workflow.config.json"), JSON.stringify(CONFIG));
  const tasks = ids.map((id) => ({ id, title: `task ${id}`, why: "", depends: [], status: "todo", shas: [] }));
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang: "en", startedAt: new Date().toISOString(), tasks, merged: [], autoMerge: true, mainCi: "success", mainSha: g("rev-parse", "HEAD"), mainAt: Date.now(), repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const p = { dir, g, origin, logs, run, paths: new Runner(dir, "run").p, resumes: 0 };
  p.wt = (id) => Object.assign(new Runner(dir, "run"), { run }).workDir("wt", id);
  p.flag = (name, on) => (on ? writeFileSync(path.join(logs, name), "") : rmSync(path.join(logs, name), { force: true }));
  p.gh = () => (existsSync(path.join(logs, "gh")) ? readFileSync(path.join(logs, "gh"), "utf8") : "");
  p.pushed = (id) => g("ls-remote", "origin", `refs/heads/${branchOf(id)}`).split("\t")[0];
  // What a leader can do to the record from a script the guard cannot read.
  p.record = (change) => {
    const r = readJson(p.paths.run);
    change(Object.fromEntries(r.tasks.map((t) => [t.id, t])));
    writeJson(p.paths.run, r);
  };
  // What the runner itself kept: saved by a runner, so a resume goes on from it (resume-record).
  p.save = (change = () => {}) => {
    const { r } = runner(p, "run");
    begin(p, r);
    change(Object.fromEntries(p.run.tasks.map((t) => [t.id, t])));
    assert.equal(r.save(), true, "control: origin has the record");
  };
  return p;
}

// One runner process: play(ctx) is one leader session.
function runner(p, mode, play) {
  Object.assign(process.env, { FAKE_LOGS: p.logs, FAKE_REPO: p.dir });
  const r = new Runner(p.dir, mode);
  r.report = () => {};
  const sessions = [];
  r.leader = async (task, wt) => {
    sessions.push(task.id);
    const n = sessions.filter((id) => id === task.id).length;
    Object.assign(task, { leaderBlocked: null, sessionId: "s" });
    if (n > 5) setStop(r.dir, "end of the test"); // no test needs more; never loop
    else play({ task, n, wt, stop: () => setStop(r.dir, "the computer went off") });
    return { ok: true, text: "DONE" };
  };
  return { r, sessions };
}
const begin = (p, r) => {
  clearStop(r.dir);
  Object.assign(r, { run: p.run, runDir: p.paths.runDir(RUN), approval: { by: "person", runId: RUN } });
  mkdirSync(r.runDir, { recursive: true });
};

// Works on one task until it is stopped in the middle, as run.json keeps it. rounds: what each leader session commits;
// after the last one the run stops. fails: what sends each round back (CI, so the commit was pushed; or the frozen checks).
async function interrupt(p, id, rounds = [{ [fileOf(id)]: APPROVED, [`${id}.js`]: code(id) }], fails = "ci-fails") {
  const { r } = runner(p, "run", ({ n, wt, stop }) => {
    const round = rounds[n - 1];
    if (!round) return stop();
    return typeof round === "function" ? round(wt, stop) : commitIn(wt, round);
  });
  begin(p, r);
  p.flag(fails, true);
  await quiet(() => r.task(p.run.tasks.find((t) => t.id === id)));
  p.flag(fails, false);
  const task = readJson(p.paths.run).tasks.find((t) => t.id === id);
  assert.equal(task.status, "working", `control: ${id} was in progress (${task.heldReason})`);
  return task;
}

const allowResume = (p) => {
  clearStop(path.dirname(p.paths.run));
  p.resumes += 1;
  writeJson(p.paths.approval, { by: "person", runId: RUN, resumedBy: "person", resumedAt: new Date(Date.now() + p.resumes * 60_000).toISOString() });
};
// A person types /pmx-auto resume. By default the leader has nothing more to do on a task it had committed.
async function resume(p, play = ({ task, wt }) => {
  if (!existsSync(path.join(wt, fileOf(task.id)))) commitIn(wt, { [fileOf(task.id)]: APPROVED, [`${task.id}.js`]: code(task.id) });
}) {
  allowResume(p);
  const { r, sessions } = runner(p, "resume", play);
  await quiet(() => r.start());
  const run = readJson(p.paths.run);
  return { run, sessions, task: Object.fromEntries(run.tasks.map((t) => [t.id, t])) };
}
const states = (x) => Object.fromEntries(x.run.tasks.map((t) => [t.id, t.status]));
const why = (x) => JSON.stringify(x.run.tasks.map((t) => [t.id, t.heldReason])) + (x.run.stopReason ?? x.run.error ?? "");
const merges = (p) => [...p.gh().matchAll(/^pr merge (\d+)/gm)].map((m) => Number(m[1]));

test("resume-changed-record: criteria changed in run.json hold the task and stop the run before anything goes on", async () => {
  const p = project(["T-1", "T-2", "T-3"]);
  const before = await interrupt(p, "T-1");
  await interrupt(p, "T-2");
  assert.deepEqual(before.acceptanceApproved, { [fileOf("T-1")]: APPROVED }, "control: the record holds the approved criteria");
  assert.equal(before.pr, 1, "control: the pull request is open");
  const pushed = p.pushed("T-1");
  commitIn(p.wt("T-1"), { [fileOf("T-1")]: EASY });
  p.record((t) => { t["T-1"].acceptanceApproved = { [fileOf("T-1")]: EASY }; });

  const x = await resume(p);
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "working", "T-3": "todo" });
  assert.equal(x.run.status, "stopped");
  assert.deepEqual(x.sessions, [], "no leader starts, not for the other tasks either");
  assert.deepEqual(merges(p), []);
  assert.equal(p.pushed("T-1"), pushed, "nothing is pushed");
  assert.match(p.gh(), /^pr ready 1 --undo$/m, "the pull request is a draft");
  assert.match(x.run.stopReason, /T-1/);
  assert.match(x.run.stopReason, /decides a merge was put back as the runner had kept it/i);
  const { body } = buildReport(x.run, { repo: "o/r" });
  const problem = body.slice(body.indexOf("## Problems"), body.indexOf("## Task details"));
  assert.match(problem, /criteria/i);
  assert.ok(problem.includes(fileOf("T-1")), problem);
  assert.ok(problem.includes(branchOf("T-1")), problem);

  const again = await resume(p);
  assert.deepEqual(states(again), { "T-1": "held", "T-2": "merged", "T-3": "merged" }, why(again));
  assert.equal(again.sessions.includes("T-1"), false, "the person went on without it");
  assert.equal(again.run.status, "done", why(again));
  assert.deepEqual(merges(p), [2, 3]);
});

test("resume-changed-record: a task held before is checked too, as it would get its second try", async () => {
  const p = project(["T-1"]);
  await interrupt(p, "T-1");
  p.save((t) => Object.assign(t["T-1"], { status: "held", heldReason: "CI failure" }));
  p.record((t) => { t["T-1"].acceptanceApproved = { [fileOf("T-1")]: EASY }; });
  const x = await resume(p);
  assert.equal(x.task["T-1"].status, "held");
  assert.deepEqual(x.sessions, []);
  assert.equal(x.run.status, "stopped");
});

test("resume-changed-record: main changing another item of the same file is not a changed record", async () => {
  const shared = "product/features/shared/acceptance.json";
  const mains = (text) => [["old", text], ["old-2", "on main too"]];
  const p = project(["T-1"], { files: { [shared]: criteria(...mains("on main")) } });
  await interrupt(p, "T-1", [{ [shared]: criteria(...mains("on main"), ["new", "as approved"]), "a.js": code("a") }]);
  commitIn(p.dir, { [shared]: criteria(...mains("a person changed it")) });
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  const x = await resume(p, () => {});
  assert.equal(x.task["T-1"].status, "merged", why(x));
});

// The branch as one commit with easier criteria, the way a leader could rewrite it.
const rewrite = (p, id) => {
  const g = gitIn(p.wt(id));
  g("reset", "-q", "--soft", g("rev-parse", "main"));
  return commitIn(p.wt(id), { [fileOf(id)]: EASY });
};

test("resume-rewritten-branch: a rewritten branch with the same change in the record is held by what was pushed", async () => {
  const changes = {
    "the same easier criteria": (task) => { task.acceptanceApproved = { [fileOf("T-1")]: EASY }; },
    "no criteria at all": (task) => { delete task.acceptanceApproved; },
  };
  for (const [name, change] of Object.entries(changes)) for (const moved of [false, true]) {
    const p = project(["T-1", "T-2"]);
    await interrupt(p, "T-1");
    const sha = rewrite(p, "T-1");
    p.record((t) => change(t["T-1"]));
    // The local copies of origin's refs are the leader's to move.
    if (moved) for (const ref of ["main", branchOf("T-1")]) p.g("update-ref", `refs/remotes/origin/${ref}`, sha);
    const x = await resume(p);
    assert.deepEqual(states(x), { "T-1": "held", "T-2": "todo" }, name);
    assert.ok(x.task["T-1"].heldReason.includes(fileOf("T-1")), x.task["T-1"].heldReason);
    assert.equal(x.run.status, "stopped", name);
    assert.deepEqual(x.sessions, [], name);
    assert.deepEqual(merges(p), [], name);
  }
});

// With main at the pushed commit nothing on the branch is new, so its criteria would not be compared.
test("resume-rewritten-branch: main is where origin says it is, not where the local copy was moved to", async () => {
  const p = project(["T-1", "T-2"]);
  await interrupt(p, "T-1");
  const pushed = p.pushed("T-1");
  rewrite(p, "T-1");
  p.record((t) => { t["T-1"].acceptanceApproved = { [fileOf("T-1")]: EASY }; });
  for (const ref of ["refs/remotes/origin/main", "refs/heads/main"]) p.g("update-ref", ref, pushed);
  const x = await resume(p);
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "todo" }, why(x));
  assert.equal(x.run.status, "stopped");
  assert.deepEqual(x.sessions, []);
  assert.deepEqual(merges(p), []);
});

// The same criteria after a rebase before the first push: judged by content, main's own items as main has them.
test("resume-rewritten-branch: main's items and the order of items make no difference, another text does", () => {
  const shared = "product/features/shared/acceptance.json";
  const kept = criteria(["old", "on main"], ["new", "as approved"]);
  const now = (main, branch) => {
    const p = project([], { files: { [shared]: main } });
    const base = p.g("rev-parse", "HEAD");
    p.g("switch", "-qc", "work");
    commitIn(p.dir, { [shared]: branch });
    return changedCriteria(p.dir, { main: base, branch: "refs/heads/work", pushed: null, task: { acceptanceApproved: { [shared]: kept } } });
  };
  const old = criteria(["old", "on main"]);
  const none = { pushed: [], local: [] };
  const edited = [["old", "a person changed it"], ["later", "added on main"]];
  assert.deepEqual(now(criteria(...edited), criteria(...edited, ["new", "as approved"])), none, "main changed and added items");
  assert.deepEqual(now(old, criteria(["new", "as approved"], ["old", "on main"])), none, "another order");
  assert.deepEqual(now(old, criteria(["old", "on main"], ["new", "easier"])), { pushed: [], local: [shared] }, "control: a changed item");
});

test("resume-rewritten-branch: a pushed branch that is gone from origin holds only its task, for another reason", async () => {
  const p = project(["T-1", "T-2"]);
  await interrupt(p, "T-1");
  p.g("push", "-q", "origin", "--delete", branchOf("T-1"));
  const x = await resume(p);
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "merged" }, why(x));
  assert.match(x.task["T-1"].heldReason, /origin/);
  assert.match(x.task["T-1"].heldReason, /cannot be checked/);
  assert.deepEqual(x.sessions, ["T-2"], "and it gets no second try");
});

test("resume-rewritten-branch: before the first push the branch's own criteria commit counts, and only that task is held", async () => {
  const p = project(["T-1", "T-2"], { judged: false });
  const task = await interrupt(p, "T-1", undefined, "frozen-fails");
  assert.ok(task.acceptanceApproved, "control: the record holds criteria");
  assert.equal(p.pushed("T-1"), "", "control: nothing was pushed");
  commitIn(p.wt("T-1"), { [fileOf("T-1")]: EASY });
  p.record((t) => { t["T-1"].acceptanceApproved = { [fileOf("T-1")]: EASY }; });
  const x = await resume(p);
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "merged" }, why(x));
  assert.ok(x.task["T-1"].heldReason.includes(fileOf("T-1")));
  assert.deepEqual(x.sessions, ["T-2"]);
});

test("resume-rewritten-branch: records that are as the runner left them go on", async () => {
  // The criteria commit was rewritten and its content put back before the last push.
  const putBack = project(["T-1"]);
  const kept = await interrupt(putBack, "T-1", [
    { [fileOf("T-1")]: APPROVED, "a.js": code("a") },
    () => { rewrite(putBack, "T-1"); commitIn(putBack.wt("T-1"), { [fileOf("T-1")]: APPROVED, "a.js": code("b") }); },
  ]);
  assert.deepEqual(kept.acceptanceApproved, { [fileOf("T-1")]: APPROVED });
  assert.equal(putBack.pushed("T-1"), gitIn(putBack.wt("T-1"))("rev-parse", "HEAD"), "control: the runner pushed it");
  // A bug's criteria came after the last push: committed and recorded, and the computer went off before the next push.
  const bug = "product/features/bug/acceptance.json";
  const later = project(["T-1"]);
  await interrupt(later, "T-1");
  commitIn(later.wt("T-1"), { [bug]: APPROVED, "b.js": code("b") });
  later.record((t) => { t["T-1"].acceptanceApproved[bug] = APPROVED; });
  // Stopped before the runner looked at the criteria for the first time.
  const early = project(["T-1"]);
  const none = await interrupt(early, "T-1", [(wt, stop) => { commitIn(wt, { [fileOf("T-1")]: APPROVED, "a.js": code("a") }); stop(); }]);
  assert.equal(none.acceptanceApproved, undefined, "control: no criteria in the record yet");
  for (const [name, p] of Object.entries({ putBack, later, early })) {
    const x = await resume(p, () => {});
    assert.equal(x.task["T-1"].status, "merged", `${name}: ${why(x)}`);
  }
});

test("resume-rewritten-branch: a commit a person pushed to the pull request is read but never overwritten", async () => {
  const p = project(["T-1"]);
  await interrupt(p, "T-1");
  const other = path.join(tmp("arc-other-"), "clone");
  gitIn(os.tmpdir())("clone", "-q", "-b", branchOf("T-1"), p.origin, other);
  for (const [k, v] of [["user.email", "p@p"], ["user.name", "p"], ["commit.gpgsign", "false"]]) gitIn(other)("config", k, v);
  const theirs = commitIn(other, { "person.txt": "theirs" });
  gitIn(other)("push", "-q", "origin", "HEAD");
  const x = await resume(p, () => {});
  assert.equal(p.pushed("T-1"), theirs);
  assert.match(x.task["T-1"].heldReason, /push failed/, why(x));
  assert.equal(x.run.status, "done", "the criteria are the approved ones, so the run does not stop");
});

test("resume-rewritten-branch: only the commit whose criteria were judged is pushed", async () => {
  const p = project(["T-1"]);
  let judged;
  const { r } = runner(p, "run", ({ n, wt, stop }) => {
    if (n > 1) return stop();
    judged = commitIn(wt, { [fileOf("T-1")]: APPROVED, "a.js": code("a") });
  });
  begin(p, r);
  // Something the leader left running commits between the runner's look at the criteria and its push.
  const log = r.log.bind(r);
  r.log = (e) => {
    if (e.step === "ci") commitIn(p.wt("T-1"), { [fileOf("T-1")]: EASY });
    log(e);
  };
  p.flag("ci-fails", true);
  await quiet(() => r.task(p.run.tasks[0]));
  assert.notEqual(gitIn(p.wt("T-1"))("rev-parse", "HEAD"), judged, "control: HEAD moved");
  assert.equal(p.pushed("T-1"), judged);
});

// The real command, as the hook starts it.
async function resumeCommand(p) {
  allowResume(p);
  Object.assign(process.env, { FAKE_LOGS: p.logs, FAKE_REPO: p.dir, PMX_AUTO_RUNNER: "1" });
  try {
    return await quiet(() => main(["resume", "--root", p.dir]));
  } finally {
    delete process.env.PMX_AUTO_RUNNER;
  }
}

test("resume-origin-unread: when origin cannot be read nothing starts, the reason is told and the record stays", async () => {
  const p = project(["T-1"]);
  await interrupt(p, "T-1");
  const record = readFileSync(p.paths.run, "utf8");
  const away = `${p.origin}-away`;
  renameSync(p.origin, away);
  await assert.rejects(resumeCommand(p), /origin/);
  assert.match(readJson(p.paths.start)?.error ?? "", /origin/, "what the person is told");
  assert.equal(readFileSync(p.paths.run, "utf8"), record);
  renameSync(away, p.origin);
  const x = await resume(p);
  assert.equal(x.task["T-1"].status, "merged", why(x));
});

test("resume-origin-unread: tasks that never started need origin too", async () => {
  const p = project(["T-1"]);
  writeJson(p.paths.run, { ...p.run, status: "stopped" });
  const record = readFileSync(p.paths.run, "utf8");
  renameSync(p.origin, `${p.origin}-away`);
  await assert.rejects(resumeCommand(p), /origin/);
  assert.match(readJson(p.paths.start)?.error ?? "", /origin/, "what the person is told");
  assert.equal(readFileSync(p.paths.run, "utf8"), record);
});
