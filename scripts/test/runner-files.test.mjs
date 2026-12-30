// runner-files (T-131): what starts next, the rounds of one task and its merge are files of their own. Each works here with a
// stand-in for the runner: an object with the values and the few functions that it asks for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_)/.test(k)) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tempDir("rf-home-"), PMX_AUTO_WORK: tempDir("rf-work-"), PMX_AUTO_POLL_MS: "10" });
const repo = path.join(import.meta.dirname, "..", "..");
const AUTO = "scripts/lib/auto";
const FILES = ["schedule.mjs", "rounds.mjs", "merge.mjs", "transitions.mjs", "prompts.mjs", "frozen-checks.mjs", "runner-git.mjs"];
const load = (name) => import(`../lib/auto/${name}`);
const { Turns } = await load("order.mjs");
const { hashDir } = await load("freeze.mjs");
const { isStopped, setStop } = await load("state.mjs");

// gh answers what $FAKE_GH holds, a line of bash for each kind of call, and writes down every call.
const bin = tempDir("rf-bin-");
writeFileSync(path.join(bin, "gh"), `#!/bin/bash\necho "$*" >> "$FAKE_GH/calls"\n[ -f "$FAKE_GH/$1-$2" ] && . "$FAKE_GH/$1-$2"\n`);
chmodSync(path.join(bin, "gh"), 0o755);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;
function github(answers = {}) {
  process.env.FAKE_GH = tempDir("rf-gh-");
  for (const [call, line] of Object.entries(answers)) writeFileSync(path.join(process.env.FAKE_GH, call), line);
  const calls = path.join(process.env.FAKE_GH, "calls");
  return () => (existsSync(calls) ? readFileSync(calls, "utf8").trim().split("\n") : []);
}

const HEAD = "a".repeat(40);
const ON_MAIN = "b".repeat(40);
const MERGED = `echo '{"state":"MERGED","headRefOid":"${HEAD}","baseRefName":"main","mergeCommit":{"oid":"${ON_MAIN}"}}'`;
const task = (id, more = {}) => ({ id, title: id, why: "", status: "todo", depends: [], shas: [], ...more });
const git = (dir, ...args) => {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

// saved: a copy of the run at each save. own: what a test puts in the place of the stand-in's functions.
function standIn(tasks, { run = {}, ...own } = {}) {
  const dir = tempDir("rf-run-");
  const frozenDir = path.join(dir, "frozen");
  mkdirSync(frozenDir);
  const saved = [];
  const events = [];
  const runner = {
    dir, root: dir, origin: dir, runDir: dir, states: saved, events, turns: new Turns(), turnMs: 1000, answers: {}, reviews: {}, copies: new Map(),
    run: { id: "r1", lang: "en", tasks, merged: [], mainCi: "success", mainSha: HEAD, mainChecks: ["Verify"], repo: "o/r", frozenDir, frozenHash: hashDir(frozenDir), ...run },
    stopped: () => isStopped(dir),
    log: (event) => { events.push(event); },
    save: () => { saved.push(structuredClone(runner.run)); return true; },
    saved: async () => runner.save(),
    hold(t, reason, pr, { noRetry = false } = {}) { Object.assign(t, { status: "held", heldReason: reason, noRetry }); runner.save(); },
    workDir: (...parts) => path.join(dir, "work", ...parts),
    publicWords: (text) => text,
    told: (t, words) => words,
    report() {}, gitChanged() {}, watchEarly() {}, dropCopy() {}, recordFindings() {},
    bringMain: async () => ({ ok: true }),
    settleEarly: async () => {},
    noticeEarlyMerge: () => false,
    nothingLeft: () => false,
    earlyNote: () => "",
    installDeps: async () => [],
    beside: (t, step) => step(),
    shared: { look: () => ({ names: [], putBack: [], who: [] }), installing: (step) => step() },
  };
  const { change } = own;
  if (change) runner.change = (step) => change(runner, step);
  delete own.change;
  return Object.assign(runner, own);
}

const SCHEDULE = ["pass", "startable", "ended", "watchMain", "readMain", "mainProblem", "openFix", "fixMain", "settleMain", "takeAdded"];
// began: the tasks in the order they began. ends: what becomes of each ("merged" unless it is named).
async function schedule(tasks, { ends = {}, ...more } = {}) {
  const [part, { change }] = [await load("schedule.mjs"), await load("transitions.mjs")];
  const began = [];
  const going = new Set();
  const runner = standIn(tasks, {
    change,
    task: async (t) => {
      began.push(t.id);
      going.add(t.id);
      runner.most = Math.max(runner.most ?? 0, going.size);
      await new Promise((r) => setTimeout(r, 20));
      going.delete(t.id);
      const reason = ends[t.id];
      Object.assign(t, reason ? { status: "held", heldReason: reason } : { status: "merged" });
      if (t.fixesMain && !reason) Object.assign(runner.run, { mainCi: "success", mainFixed: true });
    },
    ...more,
  });
  for (const name of SCHEDULE) runner[name] ??= (...args) => part[name](runner, ...args);
  return { runner, began };
}

test("schedule-alone: tasks begin in the order of the list, as many at once as the run may make", async () => {
  // Given three tasks that do not overlap
  const three = () => ["T-1", "T-2", "T-3"].map((id, _, all) => task(id, { beside: all.filter((x) => x !== id) }));
  for (const parallel of [1, 2]) {
    const { runner, began } = await schedule(three(), { run: { parallel } });
    // When the schedule runs to its end
    await runner.pass();
    // Then
    assert.deepEqual(began, ["T-1", "T-2", "T-3"]);
    assert.equal(runner.most, parallel);
  }
});

test("schedule-alone: a task that needs one on hold is skipped with the reason, and the others go on", async () => {
  const { runner, began } = await schedule([task("T-1"), task("T-2", { depends: ["T-1"] }), task("T-3")], { ends: { "T-1": "no commits" } });
  await runner.pass();
  assert.deepEqual(began, ["T-1", "T-3"]);
  const skipped = runner.run.tasks[1];
  assert.equal(skipped.status, "skipped");
  assert.match(skipped.heldReason, /T-1/);
  assert.ok(runner.states.some((r) => r.tasks[1].status === "skipped" && r.tasks[1].heldReason), "saved with its reason");
});

test("schedule-alone: when main's CI failed its fix goes first, and a fix on hold stops the run", async () => {
  github();
  for (const [ends, order, stops] of [[{}, ["MAIN-FIX-1", "T-1"], false], [{ "MAIN-FIX-1": "no commits" }, ["MAIN-FIX-1"], true]]) {
    const { runner, began } = await schedule([task("T-1")], { ends, run: { mainCi: "failure" } });
    await runner.pass();
    assert.deepEqual(began, order);
    assert.equal(runner.stopped(), stops);
  }
});

test("schedule-alone: three holds in a row for the same reason stop the run", async () => {
  const ids = ["T-1", "T-2", "T-3", "T-4"];
  const { runner, began } = await schedule(ids.map((id) => task(id)), { ends: Object.fromEntries(ids.map((id, i) => [id, `push failed: try ${i}`])) });
  await runner.pass();
  assert.deepEqual(began, ["T-1", "T-2", "T-3"]);
  assert.ok(runner.stopped());
});

// A repository with an empty branch of the task in its work folder. says: what each leader session comes to, the last one again.
async function round(says, own = {}) {
  const [part, { change }] = [await load("rounds.mjs"), await load("transitions.mjs")];
  const t = task("T-1");
  let sessions = 0;
  const runner = standIn([t], {
    change,
    leader: async (x) => {
      const said = says[Math.min(sessions++, says.length - 1)];
      x.leaderBlocked = said.blocked ?? null;
      return { ok: true, text: "DONE", ...said };
    },
    rebase: () => assert.fail("nothing to rebase"),
    pullRequest: () => assert.fail("a pull request was opened"),
    copy: () => assert.fail("a commit was judged"),
    ...own,
  });
  git(runner.root, "init", "-q", "-b", "main");
  git(runner.root, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "init");
  const main = git(runner.root, "rev-parse", "HEAD");
  runner.mainToBeginAt ??= async () => ({ main });
  runner.fetchMain ??= async () => ({ main });
  const calls = github();
  await part.rounds(runner, t);
  return { t, runner, calls, sessions: () => sessions };
}

test("round-alone: a leader that says BLOCKED puts its task on hold at once, for good, with nothing pushed", async () => {
  const { t, calls, sessions } = await round([{ blocked: "a secret is missing" }]);
  assert.deepEqual([t.status, t.noRetry, t.leaderBlocked, sessions()], ["held", true, "a secret is missing", 1]);
  assert.deepEqual(calls(), []);
});

test("round-alone: a leader without commits is asked again, and the third time the task is on hold", async () => {
  const { t, sessions } = await round([{}]);
  assert.deepEqual([t.status, t.heldReason, sessions()], ["held", "the leader made no commits", 3]);
  assert.deepEqual(t.attempts, ["no commits"], "told once, however often it came");
});

test("round-alone: no leader starts when main cannot be read", async () => {
  const { t, sessions } = await round([{}], { mainToBeginAt: async () => ({ problem: "main unread" }) });
  assert.deepEqual([t.status, t.heldReason, sessions()], ["held", "main unread", 0]);
});

async function merging(answers, own = {}, more) {
  const [part, { change }] = [await load("merge.mjs"), await load("transitions.mjs")];
  const t = task("T-1", { status: "working", pr: 7, prUrl: "u/7", shas: [HEAD] });
  const calls = github({ "pr-view": MERGED, ...answers });
  const runner = standIn([t], { change, watchMain: () => {}, ...own });
  runner.finishMerged = (...args) => part.finishMerged(runner, ...args);
  return { t, runner, end: await part.merge(runner, t, HEAD, more), prCalls: () => calls().filter((c) => c.startsWith("pr ")), ...part };
}

test("merge-alone: the draft is made ready, that very commit is merged, and it is recorded", async () => {
  const { t, runner, prCalls } = await merging();
  const calls = prCalls();
  assert.equal(calls[0], "pr ready 7");
  assert.equal(calls[1], `pr merge 7 --squash --match-head-commit ${HEAD}`);
  assert.deepEqual([t.status, t.mergeCommit], ["merged", ON_MAIN]);
  assert.deepEqual(runner.run.merged, [{ pr: 7, sha: HEAD, mergeCommit: ON_MAIN, task: "T-1" }]);
});

test("merge-alone: a merge that GitHub refuses is a hold, or a wait for CI that has not ended", async () => {
  const refused = { "pr-merge": "echo 'not mergeable' >&2; exit 1", "pr-view": `echo '{"state":"OPEN","headRefOid":"${HEAD}"}'` };
  const held = await merging(refused);
  assert.deepEqual([held.t.status, held.runner.run.merged], ["held", []]);
  assert.match(held.t.heldReason, /merge refused: not mergeable/);
  const open = await merging(refused, {}, { ciOpen: true });
  assert.equal(open.end, open.CI_ASKED);
  assert.ok(open.CI_ASKED);
  assert.deepEqual([open.t.status, open.runner.run.merged], ["working", []]);
});

test("merge-alone: nothing is merged when origin does not hold the state, the frozen tools changed, or a person stopped the run", async () => {
  const cases = {
    unsaved: { saved: async () => false, unsealed: (t) => { t.status = "held"; } },
    changed: { run: { frozenHash: "another" } },
    git: { shared: { look: () => ({ names: ["refs/replace/x"], putBack: [], who: [] }) } },
  };
  for (const [name, own] of Object.entries(cases)) {
    const { t, runner, prCalls } = await merging({}, own);
    assert.deepEqual(prCalls(), [], name);
    assert.deepEqual([t.status === "merged", runner.run.merged], [false, []], name);
  }
  // A person's stop: before it began, while the state was kept, and once the draft was ready.
  const stop = 'echo "now person typed stop" > "$STOP"';
  const stops = [
    [{}, { stopped: () => true }, []],
    [{}, { async saved() { setStop(this.dir, "person typed stop"); return true; } }, []],
    [{ "pr-ready": stop }, { stopped() { process.env.STOP = path.join(this.dir, "stop"); return isStopped(this.dir); } }, ["pr ready 7"]],
  ];
  for (const [answers, own, calls] of stops) {
    const { t, runner, prCalls } = await merging(answers, own);
    assert.deepEqual([prCalls(), t.status, runner.run.merged], [calls, "working", []]);
  }
});

test("through-runner: what is put in the place of a runner's method is what the divided code calls", async () => {
  const [{ pass }, rounds, { merge }, { Runner }] = [await load("schedule.mjs"), await load("rounds.mjs"), await load("merge.mjs"), await load("main.mjs")];
  const dir = tempDir("rf-repo-");
  git(dir, "init", "-q");
  const make = (own) => Object.assign(new Runner(dir, "resume"), { runDir: dir, run: { id: "r1", tasks: [], merged: [], mainCi: "success", lang: "en" }, log() {}, save: () => true, report() {}, settleEarly: async () => {}, ...own });

  // pass asks startable, task and ended of the runner
  const seen = [];
  const t = task("T-1");
  await pass(make({ takeAdded() {}, startable: () => (seen.includes("begin") ? null : t), task: async () => { seen.push("begin"); }, ended: () => { seen.push("end"); } }));
  assert.deepEqual(seen, ["begin", "end"]);

  // task asks rounds, and gives back the turn and the copy however that ends
  const given = [];
  const failing = make({ rounds: async () => { throw new Error("broken"); }, dropCopy: (id) => given.push(id) });
  await failing.turns.take(t);
  await assert.rejects(rounds.task(failing, t), /broken/);
  assert.deepEqual([given, failing.turns.waits(task("T-2"))], [["T-1"], false]);

  // merge asks finishMerged
  github({ "pr-view": MERGED });
  const recorded = [];
  await merge(standIn([], { finishMerged: async (_, what) => { recorded.push(what.mergeCommit); } }), task("T-1", { pr: 7 }), HEAD);
  assert.deepEqual(recorded, [ON_MAIN]);
});

test("through-runner: the three parts take no function from each other", async () => {
  const parts = ["schedule.mjs", "rounds.mjs", "merge.mjs"];
  for (const f of parts) {
    const text = readFileSync(path.join(repo, AUTO, f), "utf8");
    for (const [, names, from] of text.matchAll(/^import \{([^}]*)\} from "\.\/([\w-]+\.mjs)";/gm)) {
      if (!parts.includes(from)) continue;
      const other = await load(from);
      for (const name of names.split(",").map((n) => n.trim())) assert.notEqual(typeof other[name], "function", `${f} takes ${name} from ${from}`);
    }
  }
});

// Whom the runner merged and what run.merged says have to agree in each state that was saved.
const agree = (run) => {
  for (const t of run.tasks) assert.equal(run.merged.filter((m) => m.task === t.id).length, t.status === "merged" ? 1 : 0, `${t.id} is ${t.status}`);
};

test("changed-together: no saved state has a merged task without its record, or a record without its task", async () => {
  const { runner, t } = await merging();
  assert.ok(runner.states.length > 1);
  runner.states.forEach(agree);
  assert.deepEqual([t.pr, t.prUrl], [7, "u/7"]);
});

test("changed-together: a resume that finds the merge done gives the same values", async () => {
  const { reconcile } = await load("merge.mjs");
  await load("transitions.mjs");
  github({ "pr-view": MERGED });
  const begun = (more) => task("T-1", { status: "working", pr: 7, prUrl: "u/7", shas: [HEAD], mergeStarted: HEAD, ...more });
  const { runner, t } = await merging();
  const run = reconcile(tempDir("rf-origin-"), { tasks: [begun()], merged: [] });
  agree(run);
  assert.deepEqual(run.merged, runner.run.merged);
  const values = (x) => [x.status, x.pr, x.prUrl, x.mergeCommit];
  assert.deepEqual(values(run.tasks[0]), values(t));
  assert.equal(run.mainFixed, undefined);
  assert.equal(reconcile(tempDir("rf-origin-"), { tasks: [begun({ fixesMain: true })], merged: [] }).mainFixed, true);
});

test("changed-together: the task that fixes main says so with its merge, and a person's own merge is not the run's", async () => {
  const { finishMerged } = await load("merge.mjs");
  const { change } = await load("transitions.mjs");
  github();
  const fix = task("MAIN-FIX-1", { status: "working", fixesMain: true });
  const runner = standIn([fix], { change, watchMain: () => {} });
  await finishMerged(runner, fix, { pr: 8, url: "u/8", mergeCommit: ON_MAIN, sha: HEAD });
  runner.states.forEach((r) => assert.equal(Boolean(r.mainFixed), r.tasks[0].status === "merged"));
  assert.equal(runner.run.mainFixed, true);

  const early = { pr: 9, url: "u/9", mergeCommit: ON_MAIN, sha: HEAD, foreign: true };
  const theirs = task("T-1", { status: "working", mergedEarly: [early] });
  const other = standIn([theirs], { change, openOnEarly: () => [], watchMain: () => assert.fail("not the runner's merge") });
  await finishMerged(other, theirs, early);
  assert.deepEqual([theirs.status, theirs.pr, other.run.merged], ["merged", 9, []]);
});

test("changed-together: Runner.change saves once after the change and gives back what saving said", async () => {
  const { Runner } = await load("main.mjs");
  const dir = tempDir("rf-repo-");
  git(dir, "init", "-q");
  const saved = [];
  const r = Object.assign(new Runner(dir, "resume"), { run: { n: 0 }, save() { saved.push(this.run.n); return this.run.n < 2; } });
  const add = () => { r.run.n += 1; };
  assert.deepEqual([r.change(add), r.change(add), saved], [true, false, [1, 2]]);
  assert.throws(() => r.change(() => { throw new Error("no"); }), /no/);
  assert.throws(() => r.change(async () => { r.run.n = 9; }), /wait/);
  assert.equal(r.run.n, 2, "a step that waits is not even begun");
  assert.deepEqual(saved, [1, 2], "neither is saved");
});

test("no-way-back: each new file loads where main.mjs is not there", () => {
  const dir = tempDir("rf-copy-");
  cpSync(path.join(repo, "scripts"), path.join(dir, "scripts"), { recursive: true, filter: (f) => !f.endsWith(`${path.sep}test`) });
  rmSync(path.join(dir, AUTO, "main.mjs"));
  const code = `for (const f of ${JSON.stringify(FILES)}) await import(${JSON.stringify(path.join(dir, AUTO))} + "/" + f);`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("no-way-back: the runner's page names each new file beside a page that has to be read before it is changed", async () => {
  const { requiredDocs } = await import("../lib/docs-index.mjs");
  const page = "docs/wiki/architecture/autonomous-runner.md";
  const rows = readFileSync(path.join(repo, page), "utf8").split("\n").filter((l) => /^\| \[.+\]\(.+\.md\)/.test(l));
  for (const f of FILES) {
    const named = rows.filter((l) => l.includes(`\`auto/${f}\``)).map((l) => path.join(path.dirname(page), l.match(/\]\(([^)]+)\)/)[1]));
    assert.ok(named.length, `${f} is in no row of ${page}`);
    const required = requiredDocs(repo, `${AUTO}/${f}`).map((d) => d.doc);
    assert.deepEqual(named.filter((p) => !required.includes(p)), [], f);
  }
  const pages = (f) => requiredDocs(repo, `${AUTO}/${f}`).map((d) => path.basename(d.doc)).filter((d) => d.startsWith("autonomous-"));
  const needs = {
    "merge.mjs": ["autonomous-merge.md", "autonomous-merge-gate.md", "autonomous-resume.md", "autonomous-parallel.md"],
    "rounds.mjs": ["autonomous-merge.md", "autonomous-merge-gate.md", "autonomous-judging.md", "autonomous-review.md", "autonomous-parallel.md"],
    "schedule.mjs": ["autonomous-parallel.md", "autonomous-merge-gate.md"],
    "transitions.mjs": ["autonomous-parallel.md", "autonomous-resume.md"],
    "frozen-checks.mjs": ["autonomous-judging.md"],
    "runner-git.mjs": ["autonomous-parallel.md", "autonomous-judging.md"],
  };
  for (const [f, docs] of Object.entries(needs)) assert.deepEqual(docs.filter((d) => !pages(f).includes(d)), [], f);
  for (const f of ["schedule.mjs", "merge.mjs"]) assert.ok(pages(f).length < pages("main.mjs").length, `${f} asks for as much as main.mjs`);
});
