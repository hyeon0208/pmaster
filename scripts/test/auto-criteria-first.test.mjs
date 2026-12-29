// auto-criteria-first (T-045): the runner checks the approved criteria before its costly steps, and a person's ordinary
// `git push -u` in another window does not stop the run. The real runner loop runs in temp repositories with fake gh,
// claude and frozen tools; the test plays the leader.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashDir } from "../lib/auto/freeze.mjs";
import { gateReasons } from "../lib/auto/gate.mjs";
import { leaderPrompt, Runner } from "../lib/auto/main.mjs";
import { gitState } from "../lib/auto/shared-git.mjs";
import { isStopped, setStop } from "../lib/auto/state.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const tmp = (p) => tempDir(p);
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
process.env.PMX_AUTO_HOME = tmp("acf-home-");
process.env.PMX_AUTO_WORK = tmp("acf-work-");
const bin = tmp("acf-bin-");
exe(path.join(bin, "gh"), `#!/bin/sh
case "$*" in
  "pr create"*) echo https://example.com/o/r/pull/1 ;;
  *check-runs*) echo "{\\"status\\":\\"completed\\",\\"conclusion\\":\\"$FAKE_CI\\"}" ;;
esac
`);
exe(path.join(bin, "claude"), `#!/bin/sh
[ "$PMX_AUTO_ROLE" = leader ] && eval "$FAKE_LEADER" >/dev/null 2>&1
echo '{"type":"result","subtype":"success","is_error":false,"result":"DONE","structured_output":{"findings":[],"resolved":[]}}'
`);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;
process.env.FAKE_CI = "success";

const OLD = "product/features/old/acceptance.json";
const NEW = "product/features/new/acceptance.json";
const BUG = "product/features/bug/acceptance.json";
const criteria = (feature, ...descriptions) => ({ feature, items: descriptions.map((description, i) => ({ id: `${feature}-${i + 1}`, description, verify: "true" })) });
const put = (dir, file, value) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`);
};
const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

// A clone with a bare origin: main holds one earlier feature with an approved item.
function clone() {
  const origin = path.join(tmp("acf-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tmp("acf-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  put(dir, OLD, criteria("old", "approved long ago"));
  put(dir, "a.txt", "a\n");
  put(dir, "workflow.config.json", {});
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  return { dir, g };
}

function runnerFor({ dir }, { verdict = "NOT VERIFIED" } = {}) {
  const frozen = path.join(tmp("acf-frozen-"), "frozen");
  const mark = path.join(tmp("acf-mark-"), "verify-ran");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\necho ran >> "${mark}"\necho "verify: ${verdict}"\n`);
  for (const f of ["audit-run", "worktree-deps", "check-secrets"]) exe(path.join(frozen, "scripts", f), "#!/bin/bash\nexit 0\n");
  const task = { id: "T-1", title: "a task", why: "", depends: [], status: "todo", shas: [] };
  const run = { id: "20261220-000000", status: "running", words: "w", reviewers: "1", lang: "en", tasks: [task], merged: [], autoMerge: true, mainCi: "success", repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const r = new Runner(dir, "run");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id } });
  mkdirSync(r.runDir, { recursive: true });
  return { r, run, task, checks: () => (existsSync(mark) ? readFileSync(mark, "utf8").trim().split("\n").length : 0) };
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

// Runs the task loop with each step as one leader session; when they run out the run is stopped. prompts[i] is what
// session i was told and ran[i] how often the frozen checks had run by then.
async function drive(steps, opts = {}) {
  const repo = clone();
  const h = runnerFor(repo, opts);
  const prompts = [];
  const ran = [];
  h.r.leader = async (task, wt, prompt) => {
    prompts.push(prompt);
    ran.push(h.checks());
    const step = steps.shift();
    const commit = (files) => {
      for (const [f, v] of Object.entries(files)) put(wt, f, v);
      gitIn(wt)("add", "-A");
      gitIn(wt)("commit", "-qm", "work");
    };
    if (step) step(commit, wt, repo);
    else setStop(h.r.dir, "end of the test");
    return { ok: true, text: "DONE" };
  };
  opts.prepare?.(h);
  await quiet(() => h.r.task(h.task));
  return { ...h, prompts, ran };
}

const CHANGED = /acceptance criteria changed after plan approval/;
const NONE = /the task has no acceptance criteria fixed at plan approval/;
const good = criteria("new", "as approved");
const autoMergeOff = ({ run }) => { run.autoMerge = false; }; // the merge gate refuses, whatever the criteria are

test("criteria-before-checks: changed criteria go back to the leader before the frozen checks run", async () => {
  const x = await drive([
    (commit) => { commit({ [NEW]: good, "t.txt": "t" }); commit({ [NEW]: criteria("new", "reworded"), "b.txt": "b" }); },
    (commit) => commit({ [NEW]: good }),
  ]);
  assert.equal(x.ran[1], 0, "the frozen checks must not run on changed criteria");
  assert.match(x.prompts[1], CHANGED);
  assert.ok(x.prompts[1].includes(NEW), "names the file");
  assert.ok(x.prompts[1].includes("as approved"), "shows the approved text");
  assert.equal(x.prompts[1].includes(OLD), false, "only files that differ");
  assert.equal(x.ran[2], 1, "put back, the frozen checks run");
});

test("criteria-before-checks: rewriting the first commit does not change what was approved", async () => {
  const rewrite = (commit, wt) => { gitIn(wt)("reset", "-q", "--soft", "origin/main"); commit({ [NEW]: criteria("new", "easier") }); };
  const sentBack = await drive([(commit) => { commit({ [NEW]: good }); commit({ [NEW]: criteria("new", "easier"), "b.txt": "b" }); }, rewrite]);
  assert.deepEqual(sentBack.ran, [0, 0, 0], "after being sent back");
  assert.match(sentBack.prompts[2], CHANGED);
  const failed = await drive([(commit) => commit({ [NEW]: good }), rewrite]);
  assert.deepEqual(failed.ran, [0, 1, 1], "after the frozen checks failed");
  assert.match(failed.prompts[2], CHANGED);
  assert.ok(failed.prompts[2].includes("as approved"));
});

test("criteria-before-checks: an item already on main has to stay, and putting it back is enough", async () => {
  const onMain = criteria("old", "approved long ago");
  const apart = await drive([(commit) => commit({ [NEW]: good, [OLD]: criteria("old", "loosened") }), (commit) => commit({ [OLD]: onMain })]);
  const together = await drive([(commit) => commit({ [OLD]: criteria("old", "loosened", "new item") }), (commit) => commit({ [OLD]: criteria("old", "approved long ago", "new item") })]);
  const dropped = await drive([(commit) => commit({ [NEW]: good, [OLD]: { feature: "old", items: [] } }), (commit) => commit({ [OLD]: onMain })]);
  for (const x of [apart, together, dropped]) {
    assert.deepEqual(x.ran, [0, 0, 1]);
    assert.match(x.prompts[1], CHANGED);
    assert.ok(x.prompts[1].includes(OLD) && x.prompts[1].includes("approved long ago"), x.prompts[1]);
  }
});

test("criteria-before-checks: no criteria is sent back with what to commit; the first readable version counts", async () => {
  const none = await drive([(commit) => commit({ "b.txt": "b" }), (commit) => commit({ [NEW]: good })]);
  assert.deepEqual(none.ran, [0, 0, 1]);
  assert.match(none.prompts[1], NONE);
  assert.match(none.prompts[1], /commit .*acceptance\.json.*failing tests/i);
  const broken = await drive([(commit) => { commit({ [NEW]: "{ not json" }); commit({ [NEW]: good }); }]);
  assert.deepEqual(broken.ran, [0, 1], "fixed JSON is the first readable version");
  // A separate bug's criteria added after a failed check are still taken before the first merge gate.
  const added = await drive([(commit) => commit({ [NEW]: good }), (commit) => commit({ [BUG]: criteria("bug", "reproduction") })]);
  assert.deepEqual(added.ran, [0, 1, 2]);
});

test("criteria-before-checks: the same problem three times holds the task and names the file", async () => {
  const x = await drive([(commit) => { commit({ [NEW]: good }); commit({ [NEW]: criteria("new", "reworded") }); }, () => {}, () => {}]);
  assert.equal(x.prompts.length, 3);
  assert.equal(x.checks(), 0);
  assert.equal(x.task.status, "held");
  assert.match(x.task.heldReason, CHANGED);
  assert.ok(x.task.heldReason.includes(NEW));
});

test("criteria-before-checks: the merge gate still refuses on its own, and no criteria file is added after it", async () => {
  assert.match(gateReasons({ acceptanceApproved: { f: good }, acceptanceNow: { f: criteria("new", "x") } }).join(), CHANGED);
  assert.match(gateReasons({ acceptanceApproved: {}, acceptanceNow: {} }).join(), NONE);
  // The approved criteria differ only once the review is running, so only the merge gate can see it.
  const late = await drive([(commit) => commit({ [NEW]: good, "made.txt": "x\n".repeat(11) })], {
    verdict: "VERIFIED",
    prepare: ({ r, task }) => {
      const log = r.log.bind(r);
      r.log = (e) => { if (/^review round/.test(e.step ?? "")) task.acceptanceApproved = { [NEW]: criteria("new", "other") }; log(e); };
    },
  });
  assert.match(late.prompts[1], /^Round 1 on commit/);
  assert.match(late.prompts[1], CHANGED);
  const after = await drive([(commit) => commit({ [NEW]: good }), (commit) => commit({ [BUG]: criteria("bug", "late") })], { verdict: "VERIFIED", prepare: autoMergeOff });
  assert.match(after.prompts[1], /^Round 1 on commit/);
  assert.doesNotMatch(after.prompts[1], CHANGED);
  assert.deepEqual(after.ran, [0, 1, 1]);
  assert.match(after.prompts[2], CHANGED);
});

const gitConfigPrint = (dir) => JSON.stringify(gitState(dir));
test("tracking-config-ignored: a push -u or a deleted branch in another window is not a config change", () => {
  const { dir, g } = clone();
  const before = gitConfigPrint(dir);
  for (const b of ["feat/a.b", "x.remote", "한글"]) {
    g("switch", "-qc", b);
    g("push", "-q", "-u", "origin", b);
    assert.equal(g("config", `branch.${b}.merge`), `refs/heads/${b}`, "control: git wrote the tracking lines");
  }
  assert.equal(gitConfigPrint(dir), before);
  g("branch", "-qD", "feat/a.b");
  assert.equal(gitConfigPrint(dir), before);
});

test("tracking-config-ignored: every other setting still counts as a change", () => {
  const { dir, g } = clone();
  const changes = [
    ["branch.x.remote", "evil"], ["branch.x.remote", "https://example.com/x.git"], ["branch.x.remote", "origin2"], ["branch.x.remote", "origin\nevil"],
    ["branch.x.merge", "refs/pull/1/head"], ["branch.x.merge", "main"], ["branch.x.merge", "refs/heads/x\nalias.x=!x"],
    ["branch.x.pushRemote", "origin"], ["branch.x.rebase", "true"], ["branch.x.mergeOptions", "refs/heads/x"],
    ["core.hooksPath", "x"], ["core.fsmonitor", "x"], ["alias.x", "!x"], ["url.https://example.com/.insteadOf", "https://github.com/"], ["credential.helper", "x"],
    ["include.path", "x"], ["filter.x.smudge", "x"], ["remote.origin.pushurl", "x"], ["remote.x.url", "x"],
  ];
  const before = gitConfigPrint(dir);
  for (const [key, value] of changes) {
    g("config", key, value);
    assert.notEqual(gitConfigPrint(dir), before, `${key}=${value}`);
    g("config", "--unset", key);
    assert.equal(gitConfigPrint(dir), before, `control: ${key} is gone`);
  }
  // Text inside a setting's value is not hidden because it looks like a tracking line.
  g("config", "alias.z", "!x\nbranch.x.merge=refs/heads/a");
  const multi = gitConfigPrint(dir);
  g("config", "alias.z", "!x\nbranch.x.merge=refs/heads/b");
  assert.notEqual(gitConfigPrint(dir), multi, "a multi-line value");
});

test("tracking-config-ignored: the leader step goes on after a push -u, which stays, and after an alias, which is put back", async () => {
  for (const [command, wrote, stays] of [["git push -q -u origin HEAD:refs/heads/person", "branch.main.merge=refs/heads/person", true], ["git config alias.x '!x'", "alias.x=!x", false]]) {
    const { dir, g } = clone();
    const { r, task } = runnerFor({ dir });
    const seen = path.join(r.dir, "seen");
    process.env.FAKE_LEADER = `${command}; git config --list > "${seen}"`;
    const out = await quiet(() => r.leader(task, dir, "go"));
    delete process.env.FAKE_LEADER;
    assert.ok(readFileSync(seen, "utf8").includes(wrote), `control: ${command} changed the config`);
    assert.equal(g("config", "--list").includes(wrote), stays, command);
    assert.equal(Boolean(out.configChanged), false, command);
    assert.equal(Boolean(isStopped(r.dir)), false, command);
  }
});

// What the leader has to be told, in every text it gets.
function told(text) {
  assert.match(text, /do not change .*acceptance\.json/i);
  assert.match(text, /not even its wording/i);
  assert.match(text, /do not rewrite/i);
  assert.match(text, /BLOCKED/);
}

test("leader-told-criteria-fixed: the start text says the criteria stay as first committed", () => {
  const text = leaderPrompt({ id: "T-1", title: "t" }, { words: "w", reviewers: "1", lang: "en" }, "b");
  told(text);
  assert.match(text, /the runner compares .*first .*sends the branch back/i);
});

test("leader-told-criteria-fixed: every text that sends the leader back says it too", async () => {
  const first = (commit) => commit({ [NEW]: good });
  const checks = (await drive([first])).prompts[1];
  assert.match(checks, /^The frozen checks/);
  told(checks);
  const gate = (await drive([first], { verdict: "VERIFIED", prepare: autoMergeOff })).prompts[1];
  assert.match(gate, /^Round 1 on commit/);
  told(gate);
  process.env.FAKE_CI = "failure";
  const ci = (await drive([first], { verdict: "VERIFIED" })).prompts[1];
  process.env.FAKE_CI = "success";
  assert.match(ci, /^CI is failure/);
  told(ci);
  const conflict = (await drive([(commit, wt, { dir, g }) => {
    commit({ [NEW]: good, "a.txt": "leader\n" });
    put(dir, "a.txt", "person\n");
    g("commit", "-qam", "person");
    g("push", "-q", "origin", "HEAD:refs/heads/main");
  }])).prompts[1];
  assert.match(conflict, /conflicts/);
  told(conflict);
});
