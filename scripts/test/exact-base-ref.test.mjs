// exact-base-ref (T-037): the autonomous runner, verify and audit-run --base, the judge's written steps and the reviews
// read the base branch itself, never a tag or branch that has its short name. The real runner loop runs in temp
// repositories with fake gh, claude and frozen tools.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashDir } from "../lib/auto/freeze.mjs";
import { Runner } from "../lib/auto/main.mjs";
import { paths, setStop, stateDir, writeJson } from "../lib/auto/state.mjs";
import { buildMaterial } from "../lib/cross-review.mjs";
import { fakeBin } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

// The same in an autonomous session and in pull-request CI: both set variables that the code under test reads.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") || k === "GITHUB_BASE_REF") delete process.env[k];

const repo = path.join(import.meta.dirname, "..", "..");
const MAIN = "refs/remotes/origin/main";
const tmp = (p) => tempDir(p);
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
process.env.PMX_AUTO_HOME = tmp("ebr-home-");
process.env.PMX_AUTO_WORK = tmp("ebr-work-");
const bin = tmp("ebr-bin-");
exe(path.join(bin, "gh"), `#!/bin/sh
echo "$*" >> "$FAKE_LOGS/gh"
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "pr create"*) echo https://example.com/o/r/pull/7 ;;
  *check-runs*) echo '{"status":"completed","conclusion":"success"}' ;;
esac
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
// Only reviewers reach this claude (the tests play the leaders); it logs what they were asked and finds nothing.
exe(path.join(bin, "claude"), `#!/bin/sh
printf '%s\\n' "$(cat)" >> "$FAKE_LOGS/reviews"
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'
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
const commitIn = (dir) => (file, text) => {
  put(dir, file, text);
  gitIn(dir)("add", "-A");
  gitIn(dir)("commit", "-qm", file);
  return gitIn(dir)("rev-parse", "HEAD");
};
function cloneOf(origin) {
  const dir = path.join(tmp("ebr-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  return { dir, g, commit: commitIn(dir) };
}

const CONFIG = '{"docsLanguage":"en","git":{"mode":"custom","mergeInto":"main","needPR":true,"autoCommit":true,"autoPush":true,"autoMerge":true}}';

// A clone with a bare origin and one commit on main.
function project() {
  const origin = path.join(tmp("ebr-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const p = cloneOf(origin);
  p.g("checkout", "-q", "-B", "main");
  put(p.dir, "workflow.config.json", CONFIG);
  put(p.dir, ".gitignore", ".pmaster/\n");
  p.commit("a.txt", "a\n");
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  p.g("fetch", "-q", "origin");
  return { ...p, origin };
}
// Someone else's pull request is merged on GitHub: a commit on origin's main that this clone has not fetched.
function mergedElsewhere(origin, file, text, before = () => {}) {
  const other = cloneOf(origin);
  before(other);
  const sha = other.commit(file, text);
  other.g("push", "-q", "origin", "HEAD:refs/heads/main");
  return sha;
}

const RUN = "20261222-000000";
const newTask = (id, more = {}) => ({ id, title: `task ${id}`, why: "", depends: [], status: "todo", shas: [], ...more });
const SHADOWS = [["tag", "origin/main"], ["branch", "origin/main"]];

// A runner whose leader sessions are played by `play({ task, n, wt, work, prompt, r })`; work() makes the task's commit.
// The frozen verify passes, logs its arguments and the commit it runs on, then runs `during` in the checkout. A runner
// that misreads main can check and review for ever: the fourth checks stop the run.
function runnerFor(p, tasks, play, { run: more = {}, during = "" } = {}) {
  const logs = tmp("ebr-logs-");
  process.env.FAKE_LOGS = logs;
  const frozen = path.join(paths(stateDir(p.dir)).runDir(RUN), "frozen");
  const enough = `[ "$(wc -l < "${logs}/checked")" -lt 4 ] || echo "x end of the test" > "${paths(stateDir(p.dir)).stop}"`;
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\necho "$*" >> "${logs}/verify"\ngit rev-parse HEAD >> "${logs}/checked"\n${enough}\n${during}\necho "verify: VERIFIED"\n`);
  exe(path.join(frozen, "scripts", "audit-run"), `#!/bin/bash\necho "$*" >> "${logs}/audit"\n`);
  exe(path.join(frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  exe(path.join(frozen, "scripts", "worktree-deps"), "#!/bin/bash\n");
  // autoMerge off: the merge gate sends back whatever the leader did, so no test depends on a merge.
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang: "en", tasks, merged: [], autoMerge: false, mainCi: "success", repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen), ...more };
  const r = new Runner(p.dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id } });
  mkdirSync(r.runDir, { recursive: true });
  const sessions = {};
  r.leader = async (task, wt, prompt) => {
    const n = (sessions[task.id] = (sessions[task.id] ?? 0) + 1);
    const work = () => {
      put(wt, `product/features/${task.id}/acceptance.json`, JSON.stringify({ feature: task.id, items: [{ id: "a", description: "d", verify: "true" }] }));
      return commitIn(wt)("made.txt", "LEADER-CHANGE\n".repeat(11)); // enough lines to get a reviewer (auto-fast)
    };
    task.leaderBlocked = null;
    play({ task, n, wt, work, prompt, r });
    return { ok: true, text: "DONE" };
  };
  const read = (n) => (existsSync(path.join(logs, n)) ? readFileSync(path.join(logs, n), "utf8") : "");
  return { r, run, sessions, read };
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
const end = (r) => setStop(r.dir, "end of the test");
const baseIn = (line) => line.match(/--base (\S+)/)?.[1];

test("runner-checks: a tag or a branch named origin/main does not shrink what is checked and reviewed", async () => {
  for (const shadow of SHADOWS) {
    const p = project();
    const main = p.g("rev-parse", MAIN);
    const x = runnerFor(p, [newTask("T-1")], ({ n, wt, work, r }) => {
      if (n > 1) return end(r);
      work();
      gitIn(wt)(...shadow, "HEAD");
    });
    await quiet(() => x.r.task(x.run.tasks[0]));
    assert.equal(baseIn(x.read("verify")), main, `verify with a ${shadow[0]}`);
    assert.equal(baseIn(x.read("audit")), main, `audit-run with a ${shadow[0]}`);
    assert.match(x.read("reviews"), /\+LEADER-CHANGE/, `the reviewers get the change with a ${shadow[0]}`);
  }
});

test("runner-checks: code that moves the tracking ref during the checks does not shrink the audit and the review", async () => {
  const p = project();
  const main = p.g("rev-parse", MAIN);
  const x = runnerFor(p, [newTask("T-1")], ({ n, wt, work, r }) => {
    if (n > 1) return end(r);
    work();
    commitIn(wt)("second.txt", "x\n");
  }, { run: { reviewers: "1-5" }, during: `git update-ref ${MAIN} HEAD` });
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(baseIn(x.read("audit")), main);
  assert.match(x.read("reviews"), /\+LEADER-CHANGE/);
  assert.equal(x.run.tasks[0].need, 2, "two changed files get two reviewers");
});

test("runner-main-moved: the branch is put on the main that moved, whatever has its short name", async () => {
  for (const shadow of SHADOWS) {
    const p = project();
    let moved;
    const x = runnerFor(p, [newTask("T-1")], ({ n, wt, work, r }) => {
      if (n > 1) return end(r);
      work();
      moved = mergedElsewhere(p.origin, "other.txt", "x\n");
      gitIn(wt)(...shadow, "HEAD");
    });
    await quiet(() => x.r.task(x.run.tasks[0]));
    const checked = x.read("checked").trim();
    assert.ok(checked, `the checks run with a ${shadow[0]}`);
    assert.equal(p.g("merge-base", moved, checked), moved, `the checked commit contains the new main with a ${shadow[0]}`);
  }
});

test("runner-main-moved: the merge gate sees that main moved during the checks and review", async () => {
  for (const shadow of SHADOWS) {
    const p = project();
    const other = cloneOf(p.origin);
    const moved = other.commit("other.txt", "x\n");
    const land = `git -C "${other.dir}" push -q origin HEAD:refs/heads/main`; // by the first checks; later ones change nothing
    const x = runnerFor(p, [newTask("T-1")], ({ n, wt, work, r }) => {
      if (n > 1) return end(r);
      work();
      gitIn(wt)(...shadow, "HEAD");
    }, { during: land });
    await quiet(() => x.r.task(x.run.tasks[0]));
    const checked = x.read("checked").trim().split("\n");
    assert.equal(checked.length, 2, `checked again before the leader is asked for more, with a ${shadow[0]}`);
    assert.equal(p.g("merge-base", moved, checked[1]), moved);
  }
});

test("runner-main-moved: a conflict sends the leader the full ref name to rebase onto", async () => {
  for (const shadow of SHADOWS) {
    const p = project();
    let sent = "";
    const x = runnerFor(p, [newTask("T-1")], ({ n, wt, work, prompt, r }) => {
      if (n > 1) {
        sent = prompt;
        return end(r);
      }
      work();
      mergedElsewhere(p.origin, "made.txt", "theirs\n");
      gitIn(wt)(...shadow, "HEAD");
    });
    await quiet(() => x.r.task(x.run.tasks[0]));
    assert.ok(sent.includes(`git rebase ${MAIN}`), `with a ${shadow[0]}: ${sent.slice(0, 300)}`);
    assert.equal(x.read("verify"), "", "it conflicts, so nothing is checked yet");
  }
});

test("runner-next-task: the next task starts from main, not from what an earlier leader left under its name", async () => {
  for (const shadow of SHADOWS) {
    const p = project();
    const main = p.g("rev-parse", MAIN);
    let start;
    const x = runnerFor(p, [newTask("T-1"), newTask("T-2")], ({ task, wt, work }) => {
      if (task.id === "T-2") start = gitIn(wt)("rev-parse", "HEAD");
      else {
        work();
        gitIn(wt)(...shadow, "HEAD");
      }
      task.leaderBlocked = `${task.id} ends here`;
    });
    await quiet(() => x.r.pass());
    assert.equal(x.sessions["T-2"], 1, `the next task starts with a ${shadow[0]}: ${x.run.tasks[1].heldReason}`);
    assert.equal(start, main, `with a ${shadow[0]}`);
  }
});

// The end of a run with one merged task: start() again, so the start commit, main's CI and the final check are read.
async function finish(p, more) {
  const x = runnerFor(p, [newTask("T-1", { status: "merged", pr: 7 })], () => assert.fail("no leader runs"), { run: more });
  Object.assign(x.run, { status: "stopped", autoMerge: true });
  assert.equal(x.r.save(), true, "control: origin has the run's record");
  writeJson(x.r.p.approval, { by: "person", runId: RUN, resumedBy: "person", resumedAt: new Date().toISOString() });
  await quiet(() => x.r.start());
  assert.equal(x.r.run.status, "done", x.r.run.error ?? x.r.run.stopReason);
  return x;
}

test("runner-final-check: the start commit, main's CI and the final check are main's", async () => {
  for (const shadow of SHADOWS) {
    const p = project();
    const first = p.g("rev-parse", MAIN);
    const wrong = p.commit("wrong.txt", "WRONG\n");
    p.g(...shadow, wrong);
    p.g("reset", "-q", "--hard", first);
    // Merged on GitHub since; the remote also has a tag named main, which a short name would fetch instead.
    const main = mergedElsewhere(p.origin, "landed.txt", "LANDED-CHANGE\n", (o) => o.g("push", "-q", "origin", "HEAD:refs/tags/main"));
    const started = await finish(p, {});
    assert.equal(started.r.run.startMain, main, `start commit with a ${shadow[0]}`);
    assert.match(started.read("gh"), new RegExp(`commits/${main}/check-runs`));
    assert.doesNotMatch(started.read("gh"), new RegExp(`commits/(${wrong}|${first})/`));
    const x = await finish(p, { startMain: first });
    assert.equal(x.r.run.final.head, main);
    assert.equal(x.read("checked").trim(), main);
    assert.match(x.read("reviews"), /\+LANDED-CHANGE/);
    assert.doesNotMatch(x.read("reviews"), /WRONG/);
  }
});

const scriptEnv = () => ({ ...process.env, PATH: fakeBin(), CI: "", GITHUB_ACTIONS: "", GITHUB_STEP_SUMMARY: "" });
// The real verify and audit-run with --base.
const bothWith = (dir, base) => [["verify", "--root", dir, "--base", base], ["audit-run", dir, "--base", base]]
  .map(([name, ...args]) => spawnSync(path.join(repo, "scripts", name), args, { encoding: "utf8", env: scriptEnv() }));

test("named-base: --base main and origin/main mean the branches, not a tag or branch with that name", () => {
  const p = project();
  const main = p.g("rev-parse", MAIN);
  const against = (base) => {
    for (const r of bothWith(p.dir, base)) assert.match(r.stdout, new RegExp(`merge-base ${main.slice(0, 7)}`), `${base}: ${r.stdout}${r.stderr}`);
  };
  p.g("switch", "-qc", "feat/x");
  const mine = p.commit("b.txt", "b\n");
  p.g("tag", "main");
  p.g("tag", "origin/main");
  against("main");
  against("origin/main");
  p.g("tag", "-d", "origin/main");
  p.g("branch", "origin/main");
  against("origin/main");
  // No local main: origin's copy, still not the tag.
  p.g("branch", "-qD", "main");
  against("main");
  // Already so before: a commit id is that commit also when a branch is named like it, and other tags can be named.
  p.g("update-ref", `refs/heads/${main}`, mine);
  against(main);
  p.g("tag", "v1", main);
  against("v1");
  // No branch of that name anywhere: an error, never the tag.
  p.g("update-ref", "-d", MAIN);
  p.g("tag", "origin/main");
  for (const base of ["main", "origin/main"]) for (const r of bothWith(p.dir, base)) assert.equal(r.status, 2, `${base}: ${r.stdout}${r.stderr}`);
});

test("judge-base: the judge's written commands take the tools from the base branch, not from a tag of its name", () => {
  const p = project();
  p.commit("scripts/verify", "BASE TOOLS\n");
  p.g("switch", "-qc", "feat/x");
  const work = p.commit("scripts/verify", "AUTHOR TOOLS\n");
  p.g("tag", "main");
  const text = readFileSync(path.join(repo, ".claude", "agents", "judge.md"), "utf8");
  const commands = [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const dir = tmp("ebr-judge-");
  const values = { "<repo>": p.dir, "<dir>": dir, "<base>": "main", "<base-ref>": "refs/heads/main", "<commit>": work };
  const sh = (command) => {
    const line = Object.entries(values).reduce((s, [k, v]) => s.replaceAll(k, v), command);
    const r = spawnSync("bash", ["-c", line], { encoding: "utf8" });
    assert.equal(r.status, 0, `${line}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const read = commands.find((c) => c.includes("rev-parse") && c.includes("<base-ref>"));
  if (read) values["<base-sha>"] = sh(read);
  sh(commands.find((c) => c.includes("worktree add") && c.includes("<dir>/tools")));
  assert.equal(readFileSync(path.join(dir, "tools", "scripts", "verify"), "utf8"), "BASE TOOLS\n");
  assert.ok(read, "the base is read once, as a commit");
  // Every command uses that commit; the config is read from main by its full name.
  assert.deepEqual(commands.filter((c) => /^(git|<dir>)/.test(c) && /<base>|\s(main|dev|origin\/\S+)([:.\s]|$)/.test(c)), []);
  for (const tool of ["verify --all", "audit-run"]) assert.ok(commands.some((c) => c.includes(tool) && c.includes("--base <base-sha>")), tool);
});

test("reviews-base: with a local main behind origin/main, work already merged is not sized, shown or sent", () => {
  const p = project();
  const main = mergedElsewhere(p.origin, "landed.txt", "LANDED\n".repeat(900));
  p.g("fetch", "-q", "origin");
  p.g("switch", "-q", "--no-track", "-c", "feat/x", MAIN);
  p.commit("mine.txt", "MINE\n");
  const r = spawnSync(path.join(repo, "scripts", "review"), ["code", "--reviewers", "1-5", "--root", p.dir], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\(size tiny/);
  assert.ok(r.stdout.includes(`git diff --merge-base ${main} `), r.stdout);
  assert.ok(r.stdout.includes(`git log ${main}..HEAD`), r.stdout);
  const m = buildMaterial(p.dir, "code", undefined, { git: { mergeInto: "main" } });
  assert.match(m.material, /MINE/);
  assert.doesNotMatch(m.material, /LANDED/);
});

// pmx-session open T-010, with no terminal to open it in.
function open(dir) {
  const env = { ...process.env, HOME: tmp("ebr-user-") };
  for (const k of Object.keys(env)) if (/^(TMUX|HC_|CMUX_|HERDR_)/.test(k)) delete env[k];
  return spawnSync(path.join(repo, "scripts", "pmx-session"), ["open", "T-010"], { cwd: dir, env, encoding: "utf8" });
}

test("session-base: with a local main behind origin/main, a session starts from origin/main and does not track it", () => {
  const p = project();
  p.commit("TASKS.md", "# Tasks\n\n## Planned\n\n- [ ] T-010 [docs] x -> files: x/ -> verify: x -> feature: x\n");
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  const main = mergedElsewhere(p.origin, "landed.txt", "LANDED\n");
  p.g("fetch", "-q", "origin");
  const o = open(p.dir);
  const wt = `${p.dir}-T-010`;
  assert.ok(existsSync(wt), o.stdout + o.stderr);
  assert.equal(gitIn(wt)("rev-parse", "HEAD"), main);
  assert.match(o.stdout, /from origin\/main/);
  assert.equal(p.g("for-each-ref", "--format=%(upstream)", "refs/heads/feat"), "", "no upstream");
});

test("reviews-base, session-base: no dev means the default branch, as in verify; no branch at all is an error, not a tag", () => {
  const dir = path.join(tmp("ebr-local-"), "project");
  gitIn(os.tmpdir())("init", "-q", "-b", "main", dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"]]) g("config", k, v);
  put(dir, "workflow.config.json", '{"git":{"mode":"custom","mergeInto":"dev"}}');
  put(dir, ".gitignore", ".pmaster/\n");
  commitIn(dir)("TASKS.md", "# Tasks\n\n## Planned\n\n- [ ] T-010 [docs] x -> files: x/ -> verify: x -> feature: x\n");
  g("switch", "-qc", "feat/x");
  commitIn(dir)("mine.txt", "MINE\n");
  const review = () => spawnSync(path.join(repo, "scripts", "review"), ["code", "--reviewers", "1", "--root", dir], { encoding: "utf8" });
  assert.match(review().stdout, /The change against main: /);
  g("branch", "-qD", "main");
  g("tag", "main");
  const r = review();
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stderr, /no base branch found/);
  const o = open(dir);
  assert.equal(o.status, 1, o.stdout);
  assert.match(o.stderr, /no base branch found/);
  assert.equal(existsSync(`${dir}-T-010`), false);
});
