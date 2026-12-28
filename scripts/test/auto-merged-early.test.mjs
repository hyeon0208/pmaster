// auto-merged-early (T-216): a person merges a task's pull request while its leader or reviewers are still at work. What the
// leader fixes afterwards goes to main in a new pull request, and nobody takes the merge for the runner's own. The real
// runner loop runs in temp repositories with fake gh, claude and frozen tools; the fake gh squashes for real into the origin.
import { test } from "./side-by-side.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_(AUTO_|NAME_SUFFIX$)|GIT_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tmp("ame-home-"), PMX_AUTO_WORK: tmp("ame-work-"), PMX_AUTO_POLL_MS: "20" });
const { reconcile, Runner } = await import("../lib/auto/main.mjs");
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { buildReport } = await import("../lib/auto/report.mjs");
const { clearStop, readJson, setStop, writeJson } = await import("../lib/auto/state.mjs");
const { textOf } = await import("../lib/auto/text.mjs");
const { formatEvent } = await import("../lib/auto/watch.mjs");

const LANGS = ["ko", "en", "zh"];
const RUN = "20261228-000000";
const BRANCH = `refs/heads/auto/${RUN}/T-1`;
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
const put = (dir, file, text) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
};
const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

const passed = (name) => JSON.stringify({ name, status: "completed", conclusion: "success", details_url: "https://github.com/o/r/actions/runs/1/job/55" });
const bin = tmp("ame-bin-");
// $FAKE_LOGS: branch-N, title-N and body-N of pull request N; merged-N (its commit on main), head-N and base-N once merged.
const O = 'o() { git --git-dir="$FAKE_ORIGIN" -c user.name=g -c user.email=g@g "$@"; }';
exe(path.join(bin, "gh"), `#!/bin/bash
${O}
echo "$*" >> "$FAKE_LOGS/gh"
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  *check-runs*) echo '${passed("Verify")}'; echo '${passed("Verify (base checks)")}' ;;
  "pr create"*)
    n=$(($(ls "$FAKE_LOGS" | grep -c '^branch-') + 1))
    echo "$6" > "$FAKE_LOGS/branch-$n"; echo "$8" > "$FAKE_LOGS/title-$n"; echo "$last" > "$FAKE_LOGS/body-$n"
    echo "https://example.com/o/r/pull/$n" ;;
  "pr merge"*)
    [ -f "$FAKE_LOGS/merged-$3" ] && exit 0
    head=$(o rev-parse "refs/heads/$(cat "$FAKE_LOGS/branch-$3")")
    [ "$head" = "$last" ] && o merge-base --is-ancestor main "$head" && merge-pr "$3" ;;
  "pr view"*)
    [ -f "$FAKE_LOGS/silent" ] && exit 1
    [ -f "$FAKE_LOGS/silent-once" ] && rm "$FAKE_LOGS/silent-once" && exit 1
    [ -f "$FAKE_LOGS/branch-$3" ] || exit 1
    if [ -f "$FAKE_LOGS/merged-$3" ]; then
      echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE_LOGS/merged-$3")\\"},\\"headRefOid\\":\\"$(cat "$FAKE_LOGS/head-$3")\\",\\"baseRefName\\":\\"$(cat "$FAKE_LOGS/base-$3")\\"}"
    else echo "{\\"state\\":\\"OPEN\\",\\"headRefOid\\":\\"$(o rev-parse "refs/heads/$(cat "$FAKE_LOGS/branch-$3")")\\",\\"baseRefName\\":\\"main\\"}"; fi ;;
esac
exit 0
`);
// merge-pr <number> [base] [delete]: what the button on GitHub does, for a person and for the runner's own merge.
exe(path.join(bin, "merge-pr"), `#!/bin/bash
${O}
base=\${2:-main}
[ -f "$FAKE_LOGS/merged-$1" ] && exit 0
ref="refs/heads/$(cat "$FAKE_LOGS/branch-$1")"
head=$(o rev-parse "$ref")
squashed=$(o commit-tree "$(o merge-tree --write-tree "$base" "$head")" -p "$base" -m "squashed #$1")
o update-ref "refs/heads/$base" "$squashed"
echo "$head" > "$FAKE_LOGS/head-$1"; echo "$base" > "$FAKE_LOGS/base-$1"; echo "$squashed" > "$FAKE_LOGS/merged-$1"
[ "$3" = delete ] && o update-ref -d "$ref"
exit 0
`);
// Review number n runs $FAKE_LOGS/review-<n>, which may set `finds` (one critical finding, of the perspective `about`)
// or `closes` (every one it was asked about is fixed). A leader (only after a resume; before it, play below) runs $FAKE_LEADER, which may set `says`.
exe(path.join(bin, "claude"), `#!/bin/bash
told=$(cat)
if [ "$PMX_AUTO_ROLE" = leader ]; then
  says=DONE
  echo "$told" >> "$FAKE_LOGS/leader-told"
  eval "$FAKE_LEADER" >&2
  printf '{"type":"result","subtype":"success","is_error":false,"session_id":"s","result":"%s"}\\n' "$says"
  exit
fi
echo x >> "$FAKE_LOGS/reviews"
n=$(grep -c x "$FAKE_LOGS/reviews")
echo "$told" > "$FAKE_LOGS/asked-$n"
finds= about=bugs closes= resolved=
[ -f "$FAKE_LOGS/review-$n" ] && . "$FAKE_LOGS/review-$n" >&2
[ -n "$closes" ] && resolved=$(grep -oE '[A-Za-z0-9-]*[a-z]+-[0-9]+-r[0-9]+-[0-9]+' <<< "$told" | sort -u | sed 's/.*/{"id":"&","verdict":"fixed","reason":"seen"}/' | paste -sd, -)
[ -n "$finds" ] && finds="{\\"severity\\":\\"critical\\",\\"title\\":\\"$finds\\",\\"detail\\":\\"it breaks\\",\\"perspective\\":\\"$about\\"}"
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":['"$finds"'],"resolved":['"$resolved"']}}'
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
exe(path.join(bin, "osascript"), "#!/bin/sh\nexit 0\n");
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const CONFIG = JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } });
const CRITERIA = "product/features/T-1/acceptance.json";
const criteria = (description = "d") => JSON.stringify({ feature: "T-1", items: [{ id: "a", description, verify: "true" }] });
const big = (s) => `${s}\n`.repeat(20); // more lines than a change that gets no reviewer

// play({ n, wt, commit }) is session n of the leader. reviews: what review 1, 2, ... does (see the fake claude).
// judged: CI judges the pull request, so the frozen checks do not run; else they run the lines in inChecks.
function runnerFor(play, { reviews = [], judged = true, inChecks = "", more = {} } = {}) {
  const origin = path.join(tmp("ame-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tmp("ame-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  put(dir, "workflow.config.json", CONFIG);
  put(dir, ".gitignore", ".pmaster/\n");
  put(dir, ".github/workflows/ci.yml", `jobs:\n  a:\n    name: Verify${judged ? " (base checks)" : ""}\n`);
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  const logs = tmp("ame-logs-");
  Object.assign(process.env, { FAKE_LOGS: logs, FAKE_ORIGIN: origin, FAKE_LEADER: "" });
  reviews.forEach((does, i) => writeFileSync(path.join(logs, `review-${i + 1}`), does));
  const r = new Runner(dir, "resume");
  const runDir = r.p.runDir(RUN);
  const frozen = path.join(runDir, "frozen");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\n${inChecks}\necho "verify: VERIFIED"\n`);
  for (const f of ["audit-run", "worktree-deps"]) exe(path.join(frozen, "scripts", f), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(frozen, "workflow.config.json"), CONFIG);
  const start = g("rev-parse", "HEAD");
  const task = { id: "T-1", title: "Cancel an order", why: "", depends: [], status: "todo", shas: [], ...more };
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang: "en", parallel: 1, tasks: [task], merged: [], autoMerge: true, mainCi: "success", mainSha: start, mainAt: Date.now(), startMain: start, repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  Object.assign(r, { run, runDir, approval: { by: "person", runId: RUN }, report() {} });
  const x = { r, run, task, dir, origin, logs, told: [] };
  x.read = (name) => (existsSync(path.join(logs, name)) ? readFileSync(path.join(logs, name), "utf8").trim() : null);
  x.o = (...a) => spawnSync("git", ["--git-dir", origin, ...a], { encoding: "utf8" }).stdout.trim();
  x.on = (file, ref = "main") => x.o("show", `${ref}:${file}`);
  r.leader = async (t, wt, prompt) => {
    x.told.push(prompt);
    const n = x.told.length;
    const commit = (files) => {
      for (const [f, text] of Object.entries(files)) put(wt, f, text);
      gitIn(wt)("add", "-A");
      gitIn(wt)("commit", "-qm", `work ${n}`);
      return gitIn(wt)("rev-parse", "HEAD");
    };
    Object.assign(t, { leaderBlocked: null, sessionId: "s" });
    if (n > 5) setStop(r.dir, "a leader was asked again and again");
    else await play({ n, wt, commit });
    return { ok: true, text: "DONE" };
  };
  x.go = () => quiet(() => r.task(task));
  return x;
}
async function quiet(step) {
  const { log } = console;
  console.log = () => {};
  try {
    return await step();
  } finally {
    console.log = log;
  }
}
// Somebody else's change gets to main.
function pushToMain(x, files) {
  const g = gitIn(x.dir);
  g("fetch", "-q", "origin");
  g("reset", "-q", "--hard", "origin/main");
  for (const [file, text] of Object.entries(files)) put(x.dir, file, text);
  g("add", "-A");
  g("commit", "-qm", "another change");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
}
const FIRST = { [CRITERIA]: criteria(), "order.js": big("order") };
const FIX = { "fix.js": big("fix") };
// Session 1 makes the task, session 2 fixes what the review found.
const makeThenFix = ({ n, commit }) => void commit(n === 1 ? FIRST : FIX);
const landed = (x) => {
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.on("order.js"), big("order").trim());
  assert.equal(x.on("fix.js"), big("fix").trim(), "the fix is on main");
};

// The first part of a run: pull request 1 is open, and the run was stopped after its review.
async function stopped(review = "") {
  const x = runnerFor(({ commit }) => void commit(FIRST), { reviews: [review] });
  const { log } = x.r;
  x.r.log = function (e) {
    if (e.event === "reviews") setStop(x.r.dir, "person typed /pmx-auto stop");
    return log.call(this, e);
  };
  await x.go();
  assert.deepEqual([x.task.status, x.task.pr], ["working", 1], "control: stopped with an open pull request");
  return x;
}
// The run goes on in a new runner after a person typed resume; its leader is the fake claude with these lines.
async function resumed(x, leader) {
  process.env.FAKE_LEADER = leader;
  writeJson(x.r.p.approval, { by: "person", runId: RUN, words: "w", resumedBy: "person", resumedAt: new Date().toISOString() });
  clearStop(x.r.dir);
  const r = new Runner(x.dir, "resume");
  await quiet(() => r.start());
  return r.run;
}
const LEADER_FIXES = 'for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo fix; done > fix.js; git add -A; git commit -qm fix';

// ---------- early-fix-lands ----------

for (const [how, person] of [["", "merge-pr 1"], [" and GitHub deletes the branch", "merge-pr 1 main delete"]]) {
  test(`early-fix-lands: a person merges during the review${how}, and the later fix gets its own pull request`, async () => {
    const x = runnerFor(makeThenFix, { reviews: [`finds="it breaks at night"; ${person}`, "closes=1"] });
    await x.go();
    landed(x);
    const [first, second] = ["merged-1", "merged-2"].map(x.read);
    assert.equal(x.o("rev-parse", `${second}^`), first, "made on the newest main");
    assert.equal(x.o("diff", "--name-only", first, second), "fix.js", "only what came later");
    assert.equal(x.read("reviews").split("\n").length, 2, "the new pull request was reviewed too");
    assert.deepEqual(x.run.merged.map((m) => m.pr), [2], "the person's merge is not the runner's");
    assert.deepEqual(x.task.mergedEarly.map((m) => [m.pr, m.head, m.mergeCommit]), [[1, x.read("head-1"), first]]);
    assert.equal(x.task.pr, 2);
    assert.match(x.read("title-2"), /#1\b/);
    assert.match(x.read("body-2"), /#1\b/);
    assert.doesNotMatch(`${x.read("title-1")}${x.read("body-1")}`, /#1\b/);
    assert.equal(x.run.mainSha, second);
  });
}

test("early-fix-lands: main got another change in between, and only the later fix is moved onto it", async () => {
  const x = runnerFor(({ n, commit }) => {
    if (n === 2) pushToMain(x, { "order.js": `${big("order")}changed on main\n` });
    commit(n === 1 ? FIRST : FIX);
  }, { reviews: ['finds="x"; merge-pr 1', "closes=1"] });
  await x.go();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.told.length, 2, "no conflict for the leader");
  assert.match(x.on("order.js"), /changed on main$/, "what main got since stays");
  assert.equal(x.o("diff", "--name-only", "main^", "main"), "fix.js");
});

test("early-fix-lands: a person merges the old commit while the fix is being checked", async () => {
  const x = runnerFor(makeThenFix, { judged: false, reviews: ['finds="x"', "closes=1"], inChecks: '[ -f "$FAKE_LOGS/branch-1" ] && merge-pr 1' });
  await x.go();
  landed(x);
  assert.deepEqual(x.run.merged.map((m) => m.pr), [2]);
  assert.equal(x.o("diff", "--name-only", x.read("merged-1"), x.read("merged-2")), "fix.js");
});

// main moved, so the runner put the branch on it before a person merged the commit that GitHub still had.
const mergedAfterRebase = (second, checks = "") => {
  const x = runnerFor(({ n, commit }) => {
    if (n === 1) {
      commit(FIRST);
      commit({ "order.js": `${big("order")}and more\n` });
    }
    if (n === 2) pushToMain(x, { "other.js": "other\n" });
    second({ n, x, commit });
  }, { judged: false, reviews: ['finds="x"', "closes=1"], inChecks: `[ -f "$FAKE_LOGS/branch-1" ] && { merge-pr 1${checks}; }` });
  return x;
};

test("early-fix-lands: a person merges the old commit after the runner has put the branch onto a newer main", async () => {
  const x = mergedAfterRebase(({ n, commit }) => void (n === 2 && commit(FIX)));
  await x.go();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.told.length, 2, "no conflict for the leader");
  assert.equal(x.o("diff", "--name-only", x.read("merged-1"), x.read("merged-2")), "fix.js");
  assert.match(x.on("order.js"), /and more$/);
});

test("early-fix-lands: a person merges the old commit in the moment the fix is pushed", async () => {
  const x = runnerFor(makeThenFix, { reviews: ['finds="x"', "closes=1", "closes=1"] });
  // While the hook runs, the branch still has the old commit.
  exe(path.join(x.origin, "hooks", "pre-receive"), '#!/bin/bash\nunset GIT_QUARANTINE_PATH GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_DIR\n[ -f "$FAKE_LOGS/branch-1" ] && merge-pr 1\nexit 0\n');
  await x.go();
  landed(x);
  assert.equal(x.read("head-1"), x.task.shas[0], "control: the old commit was merged");
  assert.deepEqual(x.run.merged.map((m) => m.pr), [2], "it is not taken for the one the runner wanted to merge");
});

test("early-fix-lands: while GitHub gives no answer nothing counts as merged, and the fix still gets to main", async () => {
  const x = runnerFor(({ n, commit }) => {
    if (n === 2) writeFileSync(path.join(x.logs, "silent"), "");
    commit(n === 1 ? FIRST : FIX);
  }, { reviews: ['finds="x"; merge-pr 1', 'closes=1; rm "$FAKE_LOGS/silent"', "closes=1"] });
  const early = [];
  const { log } = x.r;
  x.r.log = function (e) {
    if (existsSync(path.join(x.logs, "silent"))) early.push(x.task.mergedEarly);
    return log.call(this, e);
  };
  await x.go();
  assert.ok(early.length, "control: GitHub was silent for a while");
  assert.ok(early.every((e) => e === undefined));
  landed(x);
  assert.deepEqual(x.run.merged.map((m) => m.pr), [2]);
});

test("early-fix-lands: a pull request merged into another branch is not on main, so the task is held", async () => {
  const x = runnerFor(makeThenFix, { reviews: ['finds="x"; git --git-dir="$FAKE_ORIGIN" branch dev main; merge-pr 1 dev', "closes=1"] });
  await x.go();
  assert.equal(x.task.status, "held");
  assert.match(x.task.heldReason, /dev/);
  assert.equal(x.task.mergedEarly, undefined);
  assert.deepEqual(x.run.merged, []);
});

// ---------- early-nothing-left ----------

test("early-nothing-left: with no critical finding the task ends as merged, with no new pull request and no new session", async () => {
  const x = runnerFor(makeThenFix, { reviews: ["merge-pr 1"] });
  await x.go();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.told.length, 1);
  assert.equal(x.read("branch-2"), null);
  assert.deepEqual(x.run.merged, [], "the runner merged nothing");
  assert.deepEqual([x.task.pr, x.task.mergeCommit], [1, x.read("merged-1")]);
  assert.ok(x.task.files.some((f) => f.file === "order.js"), "the report has what it changed");
  assert.equal(x.run.mainSha, x.o("rev-parse", "main"));
});

test("early-nothing-left: files the leader left uncommitted are not the end", async () => {
  const x = runnerFor(({ n, wt, commit }) => {
    if (n === 1) commit(FIRST);
    if (n === 2) put(wt, "fix.js", FIX["fix.js"]);
    if (n === 3) commit({});
  }, { reviews: ['finds="x"; merge-pr 1', "closes=1"] });
  await x.go();
  landed(x);
  assert.equal(x.told.length, 3);
  assert.match(x.told[2], /not committed/);
});

test("early-nothing-left: an open critical finding goes to the leader once, then to the reviewers of the final check", async () => {
  const x = runnerFor(({ n, commit }) => void (n === 1 && commit(FIRST)), { reviews: ['finds="it breaks at night"; merge-pr 1', "closes=1"] });
  await x.go();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.told.length, 2);
  assert.match(x.told[1], /it breaks at night/);
  await quiet(() => x.r.finalCheck());
  assert.match(x.read("asked-2"), /it breaks at night/);
  assert.equal(x.run.final.criticals, 0, "closed there");
  assert.equal(x.run.final.failed, null);
});

test("early-nothing-left: after a resume too the leader is told the open critical finding first, then the final check", async () => {
  const x = await stopped('finds="it breaks at night"');
  spawnSync("merge-pr", ["1"]);
  const run = await resumed(x, '[ -f "$FAKE_LOGS/first" ] || echo "$told" > "$FAKE_LOGS/first"');
  assert.equal(run.tasks[0].status, "merged", run.tasks[0].heldReason ?? run.error);
  assert.match(x.read("first"), /it breaks at night/);
  assert.match(x.read("asked-2"), /it breaks at night/);
});

test("early-nothing-left: after a resume the leader is not called when the reviews found nothing critical", async () => {
  const x = await stopped();
  spawnSync("merge-pr", ["1"]);
  const run = await resumed(x, LEADER_FIXES);
  assert.equal(run.tasks[0].status, "merged", run.tasks[0].heldReason ?? run.error);
  assert.deepEqual([x.read("leader-told"), x.read("branch-2")], [null, null]);
});

test("early-nothing-left: a finding whose fix the leader drops again is open on main, for the report and the final check", async () => {
  const x = runnerFor(({ n, wt, commit }) => {
    if (n < 3) commit(n === 1 ? FIRST : FIX);
    if (n === 3) gitIn(wt)("reset", "-q", "--hard", x.read("merged-1"));
  }, { reviews: ['finds="Anyone can cancel"; about=security; merge-pr 1', 'closes=1; finds="the fix is wrong"'] });
  await x.go();
  assert.deepEqual([x.task.status, x.on("fix.js")], ["merged", ""], "control: the fix is not on main");
  assert.deepEqual(x.r.openBefore().flatMap((r) => r.findings).map((f) => f.title), ["Anyone can cancel", "the fix is wrong"]);
  for (const lang of LANGS) {
    const w = textOf(lang).report;
    const { body } = buildReport({ ...x.run, lang, startedAt: "2026-12-28T00:00:00Z" }, { repo: "o/r", publicRepo: true });
    assert.ok(!body.includes("Anyone can cancel"), `${lang}: ${body}`);
    assert.ok(problemsOf(lang, body).includes(`${w.earlyFound}${w.securityLocal}`), `${lang}: ${body}`);
    assert.ok(problemsOf(lang, body).includes(`${w.earlyMaybe}the fix is wrong`), `${lang}: ${body}`);
  }
});

test("early-nothing-left: a held task that a person then merged gets no new session", async () => {
  const x = await stopped();
  Object.assign(x.task, { status: "held", heldReason: "CI timeout" });
  x.r.save();
  spawnSync("merge-pr", ["1"]);
  const run = await resumed(x, "");
  assert.equal(run.tasks[0].status, "merged", run.tasks[0].heldReason ?? run.error);
  assert.equal(x.read("leader-told"), null);
  assert.equal(x.read("branch-2"), null);
});

test("early-nothing-left: a task that waited until main was fixed and was merged meanwhile gets no new session", async () => {
  const x = await stopped();
  x.task.status = "todo";
  clearStop(x.r.dir);
  spawnSync("merge-pr", ["1"]);
  await x.go();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.told.length, 1);
});

test("early-nothing-left: a person who merges the fix of main early has fixed main", async () => {
  const x = runnerFor(makeThenFix, { reviews: ["merge-pr 1"], more: { fixesMain: true } });
  await x.go();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.run.mainFixed, true);
});

test("early-nothing-left: a second pull request that has nothing left is closed and told", async () => {
  const x = runnerFor(({ n, commit }) => {
    if (n < 3) commit(n === 1 ? FIRST : FIX);
    if (n === 3) pushToMain(x, FIX); // somebody else brings the same fix
  }, { reviews: ['finds="x"; merge-pr 1', 'closes=1; finds="y"'] });
  await x.go();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.match(x.read("gh"), /^pr close 2$/m);
  for (const lang of LANGS) {
    const w = textOf(lang).report;
    const body = problemsOf(lang, buildReport({ ...x.run, lang, startedAt: "2026-12-28T00:00:00Z" }, { repo: "o/r" }).body);
    assert.ok(body.includes("[#2]") && !body.includes(w.earlyNone), `${lang}: ${body}`);
  }
});

test("early-nothing-left: open findings of two tasks stay two in the final check, although both tasks count theirs from 1", () => {
  const x = runnerFor(() => {});
  const review = (sha, title) => ({ ok: true, kind: "claude", sha, round: 1, findings: [{ id: "bugs-1-r1-1", severity: "critical", title }], resolved: [] });
  const task = (id, sha) => ({ id, shas: [sha], status: "merged", pr: 1, mergedEarly: [{ pr: 1, head: sha }], findings: [{ id: "bugs-1-r1-1", severity: "critical", closed: false }] });
  x.run.tasks = [task("T-1", "a"), task("T-2", "b"), { ...task("T-3", "c"), pr: 3, findings: [{ id: "bugs-1-r1-1", severity: "critical", closed: true }] }];
  x.r.reviews = { "T-1": [review("a", "one")], "T-2": [review("b", "two")], "T-3": [review("c", "fixed later")] };
  const open = x.r.openBefore().flatMap((y) => y.findings);
  assert.deepEqual(open.map((f) => f.title), ["one", "two"], "not the one that a later pull request fixed");
  assert.equal(new Set([...open.map((f) => f.id), "bugs-1-r1-1"]).size, 3, "nor is one taken for a finding of the final check itself");
});

test("early-nothing-left: a critical finding from right before a cut-off is told, and a security one keeps its words local", () => {
  const x = runnerFor(() => {}, { more: { status: "working", shas: ["a"], pr: 1, prUrl: "u", summary: "the leader's words", mergedEarly: [{ pr: 1, url: "u", head: "a", mergeCommit: undefined }] } });
  x.r.answers = { "a/x.json": { sha: "a", round: 1, ok: true, findings: [{ id: "security-1-r1-1", severity: "critical", title: "Anyone can cancel", perspective: "security" }], resolved: [] } };
  quiet(() => x.r.endEarly(x.task, x.run.startMain));
  const { body } = buildReport({ ...x.run, startedAt: "2026-12-28T00:00:00Z" }, { repo: "o/r", publicRepo: true });
  assert.equal(x.task.status, "merged");
  for (const secret of ["Anyone can cancel", "the leader's words"]) assert.ok(!body.includes(secret), secret);
  assert.ok(body.includes(textOf("en").report.securityLocal));
});

test("early-nothing-left: a task that is held afterwards still has main's newest CI watched and the final check", async () => {
  const x = await stopped('finds="x"; merge-pr 1');
  const run = await resumed(x, 'says="BLOCKED: no key"');
  assert.equal(run.tasks[0].status, "held", run.error);
  assert.equal(run.mainSha, x.o("rev-parse", "main"));
  assert.ok(run.final, "what is on main is looked at");
});

// ---------- early-resume ----------

test("early-resume: a pull request merged while the run was stopped does not hold the task, also when its branch is gone", async () => {
  const x = await stopped('finds="x"');
  writeFileSync(path.join(x.logs, "review-2"), "closes=1");
  spawnSync("merge-pr", ["1", "main", "delete"]);
  assert.equal(x.o("rev-parse", "-q", "--verify", BRANCH), "", "control: the branch is gone");
  const run = await resumed(x, LEADER_FIXES);
  const [task] = run.tasks;
  assert.equal(task.status, "merged", task.heldReason ?? run.error);
  assert.deepEqual([task.mergedEarly?.[0].pr, task.pr], [1, 2]);
  assert.match(x.on("fix.js"), /fix/);
  const events = readFileSync(path.join(x.r.runDir, "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(events.filter((e) => e.event === "merged-early").map((e) => [e.task, e.pr]), [["T-1", 1]], "a window that watches sees why there is a second one");
});

test("early-resume: a finding from before the stop that was fixed in the merged commit is not told as on main", async () => {
  const x = await stopped('finds="it breaks at night"');
  writeFileSync(path.join(x.logs, "review-2"), "closes=1; merge-pr 1");
  const run = await resumed(x, LEADER_FIXES);
  const [task, ...more] = run.tasks;
  assert.deepEqual([task.status, task.mergedEarly?.[0].pr, more], ["merged", 1, []], task.heldReason ?? run.error);
  assert.match(x.on("fix.js"), /fix/, "control: the merged commit has the fix");
  const { body } = buildReport(run, { repo: "o/r" });
  assert.ok(!problemsOf("en", body).includes("it breaks at night"), body);
  assert.doesNotMatch(x.read("asked-3"), /it breaks at night/, "nor does the final check look for it");
});

test("early-resume: the approved criteria are compared with the merged commit when the branch is gone", async () => {
  const x = await stopped();
  spawnSync("merge-pr", ["1", "main", "delete"]);
  const found = readJson(x.r.p.run);
  found.tasks[0].acceptanceApproved = { [CRITERIA]: JSON.parse(criteria("something easier")) };
  writeJson(x.r.p.run, found);
  const run = await resumed(x, LEADER_FIXES);
  assert.equal(run.tasks[0].status, "held");
  assert.match(run.tasks[0].heldReason, /acceptance\.json/);
  assert.equal(run.status, "stopped", "it differs from a commit that was pushed, so the record itself was changed");
});

test("early-resume: a branch that is gone holds the task as before when its pull request was not merged", async () => {
  const x = await stopped();
  x.o("update-ref", "-d", BRANCH);
  const run = await resumed(x, LEADER_FIXES);
  assert.equal(run.tasks[0].status, "held");
  assert.equal(run.tasks[0].mergedEarly, undefined);
});

test("early-resume: a merged commit that is not the one the runner began to merge is not its merge", () => {
  for (const [head, status, merged] of [["abc", "merged", 1], ["def", "working", 0]]) {
    const x = runnerFor(() => {}, { more: { status: "working", pr: 7, prUrl: "u", mergeStarted: "abc" } });
    for (const [name, text] of Object.entries({ "branch-7": "b", "merged-7": "123", "head-7": head, "base-7": "main" })) writeFileSync(path.join(x.logs, name), text);
    reconcile(x.r.root, x.run);
    assert.equal(x.task.status, status);
    assert.equal(x.run.merged.length, merged);
    assert.deepEqual(x.task.mergedEarly, merged ? undefined : [{ pr: 7, url: "u", head: "def", mergeCommit: "123" }]);
  }
});

// The run ended in its merge step. begun: the mark of a merge that was started is still there, as after a cut-off.
async function stoppedAtMerge({ begun }) {
  const x = runnerFor(({ commit }) => void commit(FIRST));
  const { log } = x.r;
  x.r.log = function (e) {
    if (e.step === "merge") setStop(x.r.dir, "person typed /pmx-auto stop");
    return log.call(this, e);
  };
  await x.go();
  const [first] = x.task.shas;
  assert.deepEqual([x.task.status, x.task.pr, x.read("merged-1")], ["working", 1, null], "control: stopped right before the merge");
  if (begun) x.task.mergeStarted = first;
  x.r.save();
  return { x, first };
}

test("early-resume: the runner's own merge stays its own when GitHub answers only the second time", async () => {
  const { x } = await stoppedAtMerge({ begun: true });
  spawnSync("merge-pr", ["1"]);
  writeFileSync(path.join(x.logs, "silent-once"), "");
  const run = await resumed(x, "");
  const [task] = run.tasks;
  assert.deepEqual([task.status, task.mergedEarly, run.merged.map((m) => m.pr)], ["merged", undefined, [1]], String(task.heldReason ?? run.error));
  assert.equal(x.read("leader-told"), null);
});

test("early-resume: while GitHub does not say whether the runner's merge happened, the run stops and can be resumed", async () => {
  const { x, first } = await stoppedAtMerge({ begun: true });
  spawnSync("merge-pr", ["1"]);
  writeFileSync(path.join(x.logs, "silent"), "");
  const run = await resumed(x, LEADER_FIXES);
  assert.deepEqual([run.status, run.tasks[0].status, run.tasks[0].mergeStarted], ["stopped", "working", first]);
  assert.equal(x.read("leader-told"), null, "no later commit that the merge would lack");
});

test("early-resume: a person who merges the very commit whose merge the runner had not begun made that merge", async () => {
  const { x } = await stoppedAtMerge({ begun: false });
  spawnSync("merge-pr", ["1"]);
  const run = await resumed(x, "");
  const [task] = run.tasks;
  assert.deepEqual([task.status, task.mergedEarly?.map((m) => m.pr), run.merged], ["merged", [1], []], String(task.heldReason ?? run.error));
});

for (const how of ["stopped", "cut off"]) {
  test(`early-resume: a merge that was ${how} before it began does not make a person's later merge the runner's`, async () => {
    const { x, first } = await stoppedAtMerge({ begun: how === "cut off" });
    await resumed(x, `${LEADER_FIXES}; echo "now person typed /pmx-auto stop" > "${x.r.p.stop}"`);
    assert.equal(x.o("rev-parse", BRANCH), first, "control: stopped before the fix was pushed");
    spawnSync("merge-pr", ["1"]);
    const run = await resumed(x, "");
    const [task] = run.tasks;
    assert.equal(task.status, "merged", task.heldReason ?? run.error);
    assert.match(x.on("fix.js"), /fix/);
    assert.deepEqual([task.mergedEarly?.[0].pr, run.merged.map((m) => m.pr)], [1, [2]]);
  });
}

test("early-resume: a task that was on hold already gets the branch with its later fix named", async () => {
  const x = await stopped();
  const wt = x.r.workDir("wt", "T-1");
  put(wt, "fix.js", FIX["fix.js"]);
  gitIn(wt)("add", "-A");
  gitIn(wt)("commit", "-qm", "fix");
  Object.assign(x.task, { status: "held", heldReason: "over 4 hours of work", noRetry: true });
  x.r.save();
  spawnSync("merge-pr", ["1"]);
  const [task] = (await resumed(x, "")).tasks;
  assert.deepEqual([task.status, task.mergedEarly?.[0].pr, task.localBranch], ["held", 1, `auto/${RUN}/T-1`]);
});

// ---------- early-report ----------

const early = [{ pr: 7, url: "u", head: "a".repeat(40), mergeCommit: "b".repeat(40) }];
const finding = (more) => ({ id: "x-1", severity: "critical", title: "Anyone can cancel", file: "order.js", line: 3, perspective: "bugs", closed: false, ...more });
const reportOf = (lang, more, publicRepo = true) => buildReport({ id: RUN, status: "done", lang, startedAt: "2026-12-28T00:00:00Z", endedAt: "2026-12-28T01:00:00Z", tasks: [{ id: "T-1", title: "Cancel", status: "merged", pr: 8, mergeCommit: "c".repeat(40), mergedEarly: early, summary: "the leader's words", ...more }], merged: [] }, { repo: "o/r", publicRepo }).body;
// The part of the report about problems.
const problemsOf = (lang, body) => body.slice(body.indexOf(textOf(lang).report.problems), body.indexOf(textOf(lang).report.details));

test("early-report: the problems name what was merged early and where the later fixes are", () => {
  for (const lang of LANGS) {
    const w = textOf(lang).report;
    const later = problemsOf(lang, reportOf(lang, {}));
    for (const said of ["#7", "bbbbbbb", "#8"]) assert.ok(later.includes(said), `${lang}: ${said}\n${later}`);
    const none = problemsOf(lang, reportOf(lang, { pr: 7 }));
    assert.ok(w.earlyNone && none.includes(w.earlyNone), `${lang}: ${none}`);
    assert.ok(!later.includes(w.earlyNone), lang);
  }
});

test("early-report: a task held afterwards does not say that nothing is on main, and names the branch with the rest", () => {
  for (const lang of LANGS) {
    const w = textOf(lang).report;
    const body = problemsOf(lang, reportOf(lang, { status: "held", heldReason: "why", pr: undefined, localBranch: "auto/x/T-1" }));
    assert.ok(!body.includes(w.heldEffect(null)), `${lang}: ${body}`);
    assert.ok(body.includes(w.onBranch("auto/x/T-1")), lang);
    assert.ok(body.includes("#7"), lang);
  }
});

test("early-report: a held task with nothing fixed later says so, and tells only what was open in the merged commit", async () => {
  const x = runnerFor(({ n, commit }) => {
    if (n < 3) commit(n === 1 ? FIRST : FIX);
    if (n === 3) x.task.leaderBlocked = "no key";
  }, { reviews: ['finds="fixed before the merge"', 'closes=1; finds="open at the merge"; merge-pr 1'] });
  await x.go();
  assert.equal(x.task.status, "held");
  for (const lang of LANGS) {
    const w = textOf(lang).report;
    const body = problemsOf(lang, buildReport({ ...x.run, lang, startedAt: "2026-12-28T00:00:00Z" }, { repo: "o/r" }).body);
    assert.ok(body.includes(w.earlyNone) && !body.includes(w.earlyLeft), `${lang}: ${body}`);
    assert.ok(body.includes(`${w.earlyFound}open at the merge`), `${lang}: ${body}`);
    assert.ok(!body.includes("fixed before the merge"), lang);
  }
  assert.deepEqual(x.r.openBefore().flatMap((r) => r.findings).map((f) => f.title), ["open at the merge"]);
});

test("early-report: of a held task a finding stays told when its fix came after the merge, and one found later only as one that main may have", async () => {
  const x = runnerFor(({ n, commit }) => {
    if (n < 3) commit(n === 1 ? FIRST : FIX);
    if (n === 3) x.task.leaderBlocked = "no key";
  }, { reviews: ['finds="open at the merge"; merge-pr 1', 'closes=1; finds="wrong in the fix"'] });
  await x.go();
  assert.deepEqual([x.task.status, x.task.localBranch], ["held", `auto/${RUN}/T-1`]);
  const w = textOf("en").report;
  const { body } = buildReport({ ...x.run, startedAt: "2026-12-28T00:00:00Z" }, { repo: "o/r" });
  assert.ok(body.includes(`${w.earlyFound}open at the merge`), body);
  assert.ok(!body.includes(`${w.earlyFound}wrong in the fix`), body);
  assert.ok(body.includes(`${w.earlyMaybe}wrong in the fix`), body);
  assert.deepEqual(x.r.openBefore().flatMap((r) => r.findings).map((f) => f.title), ["open at the merge", "wrong in the fix"], "only the final check can tell where it is");
});

test("early-report: of a held task a security finding that a later review raised and closed keeps its words local", async () => {
  const x = runnerFor(({ n, commit }) => {
    if (n < 4) commit(n === 1 ? FIRST : { "order.js": `${big("order")}${n}\n` });
    if (n === 4) x.task.leaderBlocked = "no key";
  }, { reviews: ['finds="x"; merge-pr 1', 'closes=1; finds="Anyone can cancel"; about=security', 'closes=1; finds="z"'] });
  await x.go();
  assert.equal(x.task.status, "held");
  assert.equal(x.task.findings.find((f) => f.title === "Anyone can cancel").closed, true, "control: closed on the branch");
  assert.ok(x.r.openBefore().flatMap((r) => r.findings).some((f) => f.title === "Anyone can cancel"), "the final check looks for it on main");
  for (const lang of LANGS) {
    const w = textOf(lang).report;
    const { body } = buildReport({ ...x.run, lang, startedAt: "2026-12-28T00:00:00Z" }, { repo: "o/r", publicRepo: true });
    assert.ok(!body.includes("Anyone can cancel"), `${lang}: ${body}`);
    assert.ok(body.includes(`${w.earlyMaybe}${w.securityLocal}`), `${lang}: ${body}`);
  }
});

test("early-report: commits that the runner only put onto a newer main are no later fix", async () => {
  const x = mergedAfterRebase(({ n, x: { task } }) => {
    if (n === 3) task.leaderBlocked = "no key";
  }, '; echo "verify: NOT VERIFIED"; exit 1');
  await x.go();
  assert.deepEqual([x.task.status, x.task.mergedEarly?.length, x.task.localBranch], ["held", 1, null]);
});

test("early-report: a critical finding that got into main open is told, a security one without its text in public", () => {
  for (const lang of LANGS) {
    const w = textOf(lang).report;
    const plain = problemsOf(lang, reportOf(lang, { findings: [finding()] }));
    assert.ok(plain.includes("Anyone can cancel") && plain.includes("order.js:3"), `${lang}: ${plain}`);
    assert.ok(!problemsOf(lang, reportOf(lang, { findings: [finding({ closed: true })] })).includes("Anyone can cancel"), "closed: the later pull request fixed it");
    const security = { findings: [finding({ perspective: "security" })], toldSecurity: true };
    const shown = reportOf(lang, security);
    for (const secret of ["Anyone can cancel", "order.js", "the leader's words"]) assert.ok(!shown.includes(secret), `${lang}: ${secret}`);
    assert.ok(problemsOf(lang, shown).includes(w.securityLocal), lang);
    const own = reportOf(lang, security, false);
    for (const said of ["Anyone can cancel", "the leader's words"]) assert.ok(own.includes(said), `${lang}: ${said}`);
    // Closed on the branch, but that fix did not get to main.
    const held = reportOf(lang, { ...security, findings: [finding({ perspective: "security", closed: true })], status: "held", heldReason: "why" });
    assert.ok(!held.includes("Anyone can cancel"), lang);
  }
});

test("early-report: every language has its texts, also for the lines while the run goes", () => {
  const seen = new Set();
  for (const lang of LANGS) {
    const { runner } = textOf(lang);
    const line = formatEvent({ event: "merged-early", task: "T-1", pr: 7, head: "a".repeat(40) }, {}, lang);
    assert.match(String(line), /#7/);
    for (const text of [line, runner.laterTitle("Cancel", "#7"), runner.laterBody("#7")]) seen.add(text);
  }
  assert.equal(seen.size, 9);
});
