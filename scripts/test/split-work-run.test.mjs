// split-work-run (T-106): autonomous work makes tasks that do not overlap at the same time and merges them one after
// another. The real runner loop runs in temp repositories with fake gh, claude and frozen tools; the fake gh merges for
// real into the origin, and only what contains origin's main.
import { test } from "./side-by-side.mjs";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_(AUTO_|NAME_SUFFIX$)|GIT_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
const plain = { ...process.env };
Object.assign(process.env, { PMX_AUTO_HOME: tmp("swr-home-"), PMX_AUTO_WORK: tmp("swr-work-"), PMX_AUTO_POLL_MS: "20" });
const LIB = path.join(import.meta.dirname, "..", "lib");
const { leaderPrompt, readiness, Runner, runFromApproval } = await import("../lib/auto/main.mjs");
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { onAnswer, onPrompt, statusText } = await import("../lib/auto/hook.mjs");
const { clearStop, isStopped, paths, readJson, readLines, setStop, stateDir, writeJson } = await import("../lib/auto/state.mjs");
const { textOf } = await import("../lib/auto/text.mjs");
const { formatEvent } = await import("../lib/auto/watch.mjs");
const { buildReport } = await import("../lib/auto/report.mjs");
const { autoLine } = await import("../lib/status.mjs");

const LANGS = ["ko", "en", "zh"];
const RUN = "20261224-000000";
const MAIN = "refs/remotes/origin/main";
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8", env: plain });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const put = (dir, file, text) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// This limit and those in the fakes only end a broken run: on a busy computer one step may take most of a minute.
async function until(what, seen, ms = 120_000) {
  for (const end = Date.now() + ms; !seen(); await pause(5)) if (Date.now() > end) assert.fail(`never seen: ${what}`);
}

const run1 = (name, conclusion) => JSON.stringify({ name, status: conclusion ? "completed" : "in_progress", conclusion, details_url: "https://github.com/o/r/actions/runs/1/job/55" });
const checks = (c) => `${run1("Verify", c)}\n${run1("Verify (base checks)", c)}\n`;
const bin = tmp("swr-bin-");
exe(path.join(bin, "gh"), `#!/bin/bash
echo "$*" >> "$FAKE_LOGS/gh"
git config remote.origin.url >> "$FAKE_LOGS/gh-origin"
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view --json nameWithOwner,"*) exit 1 ;; # scripts/pmx-auto check: not on GitHub, so it asks no more
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  "pr create"*) echo x >> "$FAKE_LOGS/prs"; echo "https://example.com/o/r/pull/$(grep -c x "$FAKE_LOGS/prs")" ;;
  *check-runs*)
    sha=$(sed -E 's#.*commits/([0-9a-f]+)/.*#\\1#' <<< "$*")
    echo "ci $sha" >> "$FAKE_LOGS/order"
    if [ -f "$FAKE_LOGS/ci-$sha" ]; then cat "$FAKE_LOGS/ci-$sha"; else cat "$FAKE_LOGS/ci"; fi ;;
  "pr merge"*) echo "merge $last" >> "$FAKE_LOGS/order"
    o() { git --git-dir="$FAKE_ORIGIN" "$@"; }
    o merge-base --is-ancestor refs/heads/main "$last" && o update-ref refs/heads/main "$last" && echo "$last" > "$FAKE_LOGS/merged-$3"
    [ -f "$FAKE_LOGS/main-ci" ] && mv "$FAKE_LOGS/main-ci" "$FAKE_LOGS/ci-$last" ;;
  "pr view"*) [ -f "$FAKE_LOGS/merged-$3" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE_LOGS/merged-$3")\\"}}" ;;
esac
exit 0
`);
// As a leader it runs $FAKE_LEADER ($id: its task; seen <name> waits for a mark that another session makes), which may
// set \`says\`. Anyone else runs $FAKE_REVIEWER, if there is one, and finds nothing.
exe(path.join(bin, "claude"), `#!/bin/bash
if [ "$PMX_AUTO_ROLE" = leader ]; then
  id=$(basename "$PWD"); says=DONE
  mark() { touch "$FAKE_LOGS/$1"; }
  seen() { for i in $(seq 6000); do [ -e "$FAKE_LOGS/$1" ] && return; sleep 0.02; done; }
  work() { mkdir -p "product/features/$id"; echo '{"feature":"f","items":[{"id":"a","description":"d","verify":"true"}]}' > "product/features/$id/acceptance.json"; seq 20 > "$id.txt"; git add -A; git commit -qm work; }
  echo "$id" >> "$FAKE_LOGS/leaders"
  echo '{"type":"system","subtype":"init","session_id":"s"}' # the real one says it first, so a session that is cut has it too
  eval "$FAKE_LEADER" >&2
  printf '{"type":"result","subtype":"success","is_error":false,"session_id":"s","result":"%s"}\\n' "$says"
  exit
fi
eval "$FAKE_REVIEWER" >&2
echo '{"type":"result","subtype":"success","is_error":false,"result":"seen","structured_output":{"findings":[],"resolved":[]}}'
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const CONFIG = (lang) => ({ docsLanguage: lang, git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } });
function project({ lang = "en", judged = true, files = {} } = {}) {
  const origin = path.join(tmp("swr-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  // $FAKE_LOGS/hold-<task>: a push of that task's branch gets no answer until $FAKE_LOGS/let-go is there.
  exe(path.join(origin, "hooks", "pre-receive"), `#!/bin/bash
while read -r old new ref; do
  [ -e "$FAKE_LOGS/hold-\${ref##*/}" ] || continue
  touch "$FAKE_LOGS/push-began"
  for i in $(seq 6000); do [ -e "$FAKE_LOGS/let-go" ] && exit 0; sleep 0.02; done
  touch "$FAKE_LOGS/push-gave-up"
  exit 1
done
exit 0
`);
  const dir = path.join(tmp("swr-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  put(dir, "workflow.config.json", JSON.stringify(CONFIG(lang)));
  put(dir, ".gitignore", ".pmaster/\n");
  put(dir, ".github/workflows/ci.yml", `jobs:\n  a:\n    name: Verify${judged ? " (base checks)" : ""}\n`);
  for (const [f, t] of Object.entries(files)) put(dir, f, t);
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  return { dir, origin, g, onOrigin: (ref) => spawnSync("git", ["--git-dir", origin, "rev-parse", "-q", "--verify", ref], { encoding: "utf8", env: plain }).stdout.trim() };
}

const big = (s) => `${s}\n`.repeat(20); // more lines than a change that gets no reviewer
// beside: the tasks it does not overlap.
const newTask = (id, beside, more = {}) => ({ id, title: `title of ${id}`, why: "", depends: [], status: "todo", shas: [], ...(beside && { beside }), ...more });
const apart = (...ids) => ids.map((id) => newTask(id, ids.filter((x) => x !== id)));

// play({ task, n, wt, work }) is one leader session (n: which one of its task); it may wait for what others do, and
// "BLOCKED" is what it may answer. Without play the real leader step runs the fake claude. x.going: who is at work.
function runnerFor(tasks, play, { p = project(), parallel = 2, lang = "en", verify = 'echo "verify: VERIFIED"', deps = "exit 0" } = {}) {
  const logs = tmp("swr-logs-");
  Object.assign(process.env, { FAKE_LOGS: logs, FAKE_ORIGIN: p.origin });
  writeFileSync(path.join(logs, "ci"), checks("success"));
  const r = new Runner(p.dir, "resume");
  const runDir = r.p.runDir(RUN);
  const frozen = path.join(runDir, "frozen");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\n${verify}\n`);
  exe(path.join(frozen, "scripts", "audit-run"), "#!/bin/bash\nexit 0\n");
  exe(path.join(frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  exe(path.join(frozen, "scripts", "worktree-deps"), `#!/bin/bash\n${deps}\n`);
  writeFileSync(path.join(frozen, "workflow.config.json"), JSON.stringify(CONFIG(lang)));
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang, ...(parallel && { parallel }), tasks, merged: [], autoMerge: true, mainCi: "success", mainSha: p.g("rev-parse", "HEAD"), mainAt: Date.now(), startMain: p.g("rev-parse", "HEAD"), repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  Object.assign(r, { run, runDir, approval: { by: "person", runId: RUN }, report() {} });
  const x = { p, r, run, logs, sessions: [], going: new Set(), together: 0 };
  x.task = (id) => run.tasks.find((t) => t.id === id);
  x.count = (id) => x.sessions.filter((s) => s === id).length;
  x.read = (n) => (existsSync(path.join(logs, n)) ? readFileSync(path.join(logs, n), "utf8") : "");
  x.events = (event, id) => readLines(path.join(runDir, "log.jsonl")).filter((e) => e.event === event && (!id || e.task === id));
  x.ci = (sha, state) => writeFileSync(path.join(logs, sha ? `ci-${sha}` : "main-ci"), checks(state));
  if (play) r.leader = async (task, wt) => {
    x.sessions.push(task.id);
    x.going.add(task.id);
    x.together = Math.max(x.together, x.going.size);
    const n = x.count(task.id);
    const work = (files = { [`${task.id}.txt`]: big(task.id) }) => {
      put(wt, `product/features/${task.id}/acceptance.json`, JSON.stringify({ feature: task.id, items: [{ id: "a", description: "d", verify: "true" }] }));
      for (const [f, t] of Object.entries(files)) put(wt, f, `${t}${n}\n`);
      gitIn(wt)("add", "-A");
      gitIn(wt)("commit", "-qm", `work ${n}`);
      return gitIn(wt)("rev-parse", "HEAD");
    };
    Object.assign(task, { leaderBlocked: null, sessionId: "s" });
    try {
      if (n > 4) x.looped = setStop(r.dir, "end of the test") ?? true; // no test needs more
      else if ((await play({ task, n, wt, work })) === "BLOCKED") task.leaderBlocked = "no key";
      return { ok: true, text: "DONE" };
    } finally {
      x.going.delete(task.id);
    }
  };
  x.go = async (step = () => r.pass()) => {
    try {
      return await quiet(step);
    } finally {
      assert.equal(x.looped, undefined, "a leader was asked again and again");
    }
  };
  return x;
}
async function quiet(step) {
  const log = console.log;
  console.log = () => {};
  try {
    return await step();
  } finally {
    console.log = log;
  }
}
const states = (x) => Object.fromEntries(x.run.tasks.map((t) => [t.id, t.status]));

// ---------- together and in order ----------

test("side-by-side: two tasks that do not overlap are made at the same time, and the third starts when one is done", async () => {
  const folders = new Set();
  const x = runnerFor(apart("T-1", "T-2", "T-3"), async ({ task, wt, work }) => {
    folders.add(wt);
    if (task.id === "T-3") assert.equal(x.task("T-2").status, "merged", "there was no free place before");
    else await until("both at work", () => x.count("T-1") && x.count("T-2"));
    if (task.id === "T-1") await until("the third starts beside the first", () => x.count("T-3"));
    work();
  });
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged", "T-3": "merged" });
  assert.equal(x.together, 2);
  assert.equal(folders.size, 3);
  assert.equal(new Set(x.run.tasks.map((t) => t.pr)).size, 3);
  for (const id of ["T-1", "T-2", "T-3"]) assert.ok(x.p.onOrigin(`refs/heads/auto/${RUN}/${id}`), id);
});

test("side-by-side: with 1, or no number in an older run, the same tasks go one after another", async () => {
  for (const parallel of [1, null]) {
    const x = runnerFor(apart("T-1", "T-2", "T-3"), async ({ work }) => { await pause(30); work(); }, { parallel });
    await x.go();
    assert.equal(x.together, 1);
    assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1", "T-2", "T-3"]);
    assert.deepEqual(x.sessions, ["T-1", "T-2", "T-3"], "nothing is done twice");
  }
});

test("side-by-side: a person's stop ends both leaders and holds nobody, and a resume goes on with both", async () => {
  process.env.FAKE_LEADER = 'mark "in-$id"; exec sleep 60';
  const x = runnerFor(apart("T-1", "T-2"), null);
  const both = until("both at work", () => existsSync(path.join(x.logs, "in-T-1")) && existsSync(path.join(x.logs, "in-T-2")));
  await Promise.all([x.go(), both.finally(() => setStop(x.r.dir, "person typed /pmx-auto stop"))]);
  assert.deepEqual(states(x), { "T-1": "working", "T-2": "working" });
  process.env.FAKE_LEADER = "work";
  const run = await resumed(x);
  assert.deepEqual(run.tasks.map((t) => t.status), ["merged", "merged"], run.stopReason ?? run.error);
});

test("overlap-waits: a task that overlaps an earlier one starts after it, and one that overlaps none goes first", async () => {
  const tasks = [newTask("T-1", ["T-3"]), newTask("T-2", ["T-3"]), newTask("T-3", ["T-1", "T-2"])];
  const x = runnerFor(tasks, async ({ task, work }) => {
    if (task.id === "T-2") assert.equal(x.task("T-1").status, "merged");
    if (task.id === "T-1") {
      await until("the third is merged", () => x.task("T-3").status === "merged");
      await pause(100);
      assert.equal(x.count("T-2"), 0, "a free place does not let it start");
    }
    work();
  });
  await x.go();
  assert.deepEqual([x.sessions.slice(0, 2).sort(), x.sessions[2]], [["T-1", "T-3"], "T-2"], "the first two begin together, in either order");
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged", "T-3": "merged" });
});

test("overlap-waits: a task does not go before an earlier one that it overlaps and that still waits", async () => {
  const tasks = [newTask("T-1", ["T-3"]), newTask("T-2", []), newTask("T-3", ["T-1"])]; // T-2 overlaps both
  const x = runnerFor(tasks, async ({ task, work }) => {
    if (task.id === "T-1") await pause(300);
    if (task.id === "T-3") assert.equal(x.task("T-2").status, "merged");
    work();
  });
  await x.go();
  assert.deepEqual(x.sessions, ["T-1", "T-2", "T-3"]);
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged", "T-3": "merged" });
});

test("overlap-waits: an earlier task that is held lets the one that overlaps it start", async () => {
  const x = runnerFor([newTask("T-1", []), newTask("T-2", [])], ({ task, work }) => (task.id === "T-1" ? "BLOCKED" : void work()));
  await x.go();
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "merged" });
});

test("overlap-waits: a task of which nobody knows what it changes is made alone, also one added during the run", async () => {
  const tasks = [newTask("T-1"), newTask("T-2", ["T-1", "T-3"]), newTask("T-3", ["T-1", "T-2"])];
  const x = runnerFor(tasks, async ({ task, work }) => {
    if (["T-1", "ADD-1"].includes(task.id)) {
      await pause(100);
      assert.deepEqual([...x.going], [task.id]);
      assert.equal(x.run.tasks.filter((t) => t.status === "working").length, 1);
    } else await until("the other one is at work", () => x.count("T-2") && x.count("T-3"));
    if (task.id === "T-2") appendFileSync(path.join(x.r.runDir, "added.jsonl"), `${JSON.stringify({ id: "ADD-1", title: "added", why: "w", task: "T-2" })}\n`);
    work();
  });
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged", "T-3": "merged", "ADD-1": "merged" });
});

test("overlap-waits: a task waits for the one it depends on, starts when that is merged and is skipped when it is held", async () => {
  for (const blocked of [false, true]) {
    const tasks = [newTask("T-1", ["T-3"]), newTask("T-2", ["T-3"], { depends: ["T-1"] }), newTask("T-3", ["T-1", "T-2"])];
    const x = runnerFor(tasks, async ({ task, work }) => {
      if (task.id === "T-1") {
        await until("the third is merged", () => x.task("T-3").status === "merged");
        assert.equal(x.task("T-2").status, "todo");
        if (blocked) return "BLOCKED";
      }
      if (task.id === "T-2") assert.equal(x.task("T-1").status, "merged");
      work();
    });
    await x.go();
    assert.deepEqual(states(x), blocked ? { "T-1": "held", "T-2": "skipped", "T-3": "merged" } : { "T-1": "merged", "T-2": "merged", "T-3": "merged" });
  }
});

// ---------- one merge at a time ----------

test("one-merge: while one task is being merged no other is judged, and the next one gets CI on the new main", async () => {
  const x = runnerFor(apart("T-1", "T-2"), ({ work }) => void work());
  const merge = x.r.merge.bind(x.r);
  let held = 0;
  x.r.merge = async (task, head) => {
    if (!x.run.merged.length) {
      const other = task.id === "T-1" ? "T-2" : "T-1";
      await until("the other one is reviewed", () => x.events("reviews", other).length);
      await pause(1000);
      held = 1000;
      assert.deepEqual(x.events("gate", other), [], "it is not judged against a main that is about to change");
      assert.equal(x.task(other).step, "merge turn", "a person sees that it waits, and for what");
    }
    return merge(task, head);
  };
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" });
  const [first, second] = x.run.merged;
  assert.equal(x.p.g("merge-base", first.sha, second.sha), first.sha);
  assert.deepEqual(x.events("review-kept", second.task).map((e) => [e.head, e.reviewed]), [[second.sha, x.events("reviews", second.task)[0].head]], "its change is the same, so what was said of it before counts");
  const order = x.read("order").trim().split("\n");
  assert.ok(order.indexOf(`ci ${second.sha}`) < order.indexOf(`merge ${second.sha}`) && order.includes(`ci ${second.sha}`));
  const { waitedMs, activeMs, startedAt } = x.task(second.task);
  assert.ok(waitedMs >= held - 50, "waiting is no working time");
  const untilAgain = Date.parse(x.events("main-moved", second.task)[0].at) - Date.parse(startedAt);
  assert.ok(activeMs <= untilAgain - waitedMs + 100, `the 4 hours of a task do not count it: ${activeMs} of ${untilAgain}, ${waitedMs} waited`);
});

// Both tasks are reviewed before the first is merged, so the second is brought onto a main that has moved. files(id): what each changes.
async function movedAfterReview(files, onReviews = () => {}) {
  const x = runnerFor(apart("T-1", "T-2"), ({ task, work }) => void work(files(task.id)), { p: project({ files: { "both.txt": Array.from({ length: 40 }, (_, i) => `line ${i}\n`).join("") } }) });
  const log = x.r.log.bind(x.r);
  x.r.log = (e) => { log(e); if (e.event === "reviews") onReviews(x, e); };
  const merge = x.r.merge.bind(x.r);
  x.r.merge = async (task, head) => {
    if (!x.run.merged.length) await until("both are reviewed", () => ["T-1", "T-2"].every((id) => x.events("reviews", id).length));
    return merge(task, head);
  };
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" }, x.run.tasks.map((t) => t.heldReason).join());
  const [, second] = x.run.merged;
  assert.ok(x.events("main-moved", second.task).length, "control: main moved under it");
  return { x, second, kept: x.events("review-kept", second.task), reviews: x.events("reviews", second.task) };
}

test("one-merge: a change that is not the same letter for letter after the rebase, or is risky work, is reviewed again", async () => {
  const lines = (at) => Array.from({ length: 40 }, (_, i) => `line ${i}${i === at ? " changed" : ""}\n`).join("");
  const cases = {
    "another place of a file that main changed too": (id) => ({ "both.txt": lines(id === "T-1" ? 2 : 30) }),
    "risky work": (id) => ({ [`payment/${id}.js`]: big(id) }),
  };
  for (const [name, files] of Object.entries(cases)) {
    const { second, kept, reviews } = await movedAfterReview(files);
    assert.deepEqual(kept, [], name);
    assert.equal(reviews.at(-1).head, second.sha, `${name}: the merged commit itself was reviewed`);
  }
});

test("one-merge: a task whose leader resolved a conflict is reviewed again, also when only the records differ then", async () => {
  const x = runnerFor(apart("T-1", "T-2"), ({ task: { id }, n, wt, work }) => {
    if (n > 1) gitIn(wt)("reset", "-q", "--hard", MAIN);
    put(wt, "TASKS.md", `# Tasks as ${id} calls them\n`); // no rule resolves this
    if (n === 1) return void work();
    put(wt, `${id}.txt`, `${big(id)}1\n`); // what the first session wrote
    put(wt, `product/features/${id}/acceptance.json`, JSON.stringify({ feature: id, items: [{ id: "a", description: "d", verify: "true" }] }));
    gitIn(wt)("add", "-A");
    gitIn(wt)("commit", "-qm", "again");
  }, { p: project({ files: { "TASKS.md": "# Tasks\n" } }) });
  const merge = x.r.merge.bind(x.r);
  x.r.merge = async (task, head) => {
    if (!x.run.merged.length) await until("both are reviewed", () => ["T-1", "T-2"].every((id) => x.events("reviews", id).length));
    return merge(task, head);
  };
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" }, x.run.tasks.map((t) => t.heldReason).join());
  const [, second] = x.run.merged;
  assert.equal(x.count(second.task), 2, "control: its leader resolved the conflict");
  assert.deepEqual(x.events("review-kept"), []);
  assert.equal(x.events("reviews", second.task).at(-1).head, second.sha);
});

test("one-merge: a critical finding closed before the rebase stays closed, and the report says which commit was read", async () => {
  const raised = { id: "old-1", severity: "critical", title: "t", detail: "d" };
  const { x, second, kept, reviews } = await movedAfterReview((id) => ({ [`${id}.txt`]: big(id) }), (x, { task, head }) => {
    const by = { kind: "claude", ok: true, findings: [], resolved: [] };
    x.r.reviews[task] = [{ ...by, reviewer: "a", seat: "a", sha: "a".repeat(40), round: 0, findings: [raised] }, { ...by, reviewer: "b", seat: "b", sha: head, round: 1, resolved: [{ id: raised.id, verdict: "fixed", reason: "ran it" }] }];
  });
  assert.equal(reviews.length, 1);
  assert.equal(kept.length, 1);
  assert.equal(x.count(second.task), 1, "its leader has nothing to fix");
  for (const lang of LANGS) assert.ok(buildReport({ ...x.run, lang }, {}).body.includes(textOf(lang).report.reviewKept(reviews[0].head.slice(0, 12))), lang);
});

test("one-merge: the progress lines say that a task waits for its turn, in each language", () => {
  for (const lang of LANGS) assert.ok(formatEvent({ event: "step", task: "T-1", step: "merge turn" }, {}, lang).endsWith(textOf(lang).watch.mergeTurn), lang);
});

test("one-merge: a task that has to be checked again after another's merge keeps its turn before one that comes later", async () => {
  const x = runnerFor(apart("T-1", "T-2", "T-3"), async ({ task, work }) => {
    if (task.id === "T-3") await until("the first merge", () => x.run.merged.length);
    work();
  }, { parallel: 3 });
  const merge = x.r.merge.bind(x.r);
  let second;
  x.r.merge = async (task, head) => {
    if (!x.run.merged.length) {
      second = task.id === "T-1" ? "T-2" : "T-1";
      await until("the second one is reviewed", () => x.events("reviews", second).length);
      await pause(100); // it waits for its turn now
      writeFileSync(path.join(x.logs, "ci"), checks(null)); // from here on a CI ends only when told so
    }
    return merge(task, head);
  };
  const reviewed = (id) => x.events("reviews", id).at(-1)?.head;
  const drive = async () => {
    await until("the third is reviewed", () => reviewed("T-3"));
    x.ci(reviewed("T-3"), "success");
    await pause(300);
    assert.deepEqual(x.run.merged.map((m) => m.task).includes("T-3"), false, "it came later");
    writeFileSync(path.join(x.logs, "ci"), checks("success"));
  };
  await Promise.all([x.go(), drive()]);
  assert.deepEqual(x.run.merged.map((m) => m.task).slice(1), [second, "T-3"]);
});

// Three tasks that each add a line at the same place of TASKS.md. `again` is what T-2's leader does while it resolves that.
async function conflicting(again = () => {}, set = () => {}) {
  const x = runnerFor(apart("T-1", "T-2", "T-3"), async ({ task, n, wt, work }) => {
    if (n > 1) {
      if (task.id === "T-2") await again(x);
      gitIn(wt)("reset", "-q", "--hard", MAIN);
      return void work({ [`${task.id}.txt`]: big(task.id), "TASKS.md": `${readFileSync(path.join(wt, "TASKS.md"), "utf8")}- ${task.id} ` });
    }
    if (task.id === "T-2") await until("the first is at the gate", () => x.merging);
    if (task.id === "T-3") await until("the second one waits for its turn", () => x.events("reviews", "T-2").length);
    work({ [`${task.id}.txt`]: big(task.id), "TASKS.md": `# Tasks\n- ${task.id} ` });
  }, { parallel: 3, p: project({ files: { "TASKS.md": "# Tasks\n" } }) });
  set(x);
  const merge = x.r.merge.bind(x.r);
  x.r.merge = async (task, head) => {
    x.merging = true;
    if (task.id === "T-1") {
      await until("the second one is reviewed", () => x.events("reviews", "T-2").length);
      await pause(200); // it waits for its turn now
    }
    return merge(task, head);
  };
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged", "T-3": "merged" }, x.run.tasks.map((t) => t.heldReason).join());
  assert.ok(x.events("rebase-conflict", "T-2").length, "control: the second one conflicts with the first");
  return x;
}

test("one-merge: a task that conflicts with the one merged before it keeps its turn while its leader resolves that", async () => {
  const x = await conflicting(async (x) => {
    await until("the third is reviewed", () => x.events("reviews", "T-3").length);
    await pause(300);
    assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1"], "the third came later");
  });
  assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1", "T-2", "T-3"]);
  assert.equal(x.count("T-2"), 2, "one conflict only");
  assert.deepEqual(x.events("review-kept", "T-2"), [], "a leader worked on it since the review");
  assert.equal(x.events("reviews", "T-2").at(-1).head, x.run.merged[1].sha);
});

test("one-merge: a conflict that takes a leader too long does not keep the others from being merged", async () => {
  const x = await conflicting((x) => until("the third is merged", () => x.task("T-3").status === "merged"), (x) => (x.r.turnMs = 50));
  assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1", "T-3", "T-2"]);
});

test("one-merge: a task with something to fix does not wait for a turn, its leader hears of it at once", async () => {
  let merging = false;
  const x = runnerFor(apart("T-1", "T-2"), async ({ task, n, work }) => {
    if (task.id === "T-2" && n === 1) await until("the first is being merged", () => merging);
    const head = work();
    if (task.id === "T-2" && n === 1) x.ci(head, "failure");
  });
  const merge = x.r.merge.bind(x.r);
  x.r.merge = async (task, head) => {
    merging = true;
    if (task.id === "T-1") await until("the second leader is at work again", () => x.count("T-2") === 2);
    return merge(task, head);
  };
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" });
  assert.equal(x.count("T-2"), 2);
});

// ---------- a conflict only in the records of the work (T-132) ----------

test("no-second-session: a task that conflicts with the one merged before it only in TASKS.md and CHANGELOG.md is merged without its leader", async () => {
  const line = (id, mark = " ") => `- [${mark}] ${id} title of ${id} -> verify: x\n`;
  const files = { "TASKS.md": `# Tasks\n\n## Planned\n\n${line("T-1")}${line("T-2")}\n## In Progress\n\n## Completed\n\n${line("T-0", "x")}`, "CHANGELOG.md": "# Changelog\n\n## Unreleased\n\n- Old.\n" };
  const x = runnerFor(apart("T-1", "T-2"), async ({ task: { id }, wt, work }) => {
    const planned = files["TASKS.md"].replace(line(id), "");
    put(wt, "TASKS.md", planned.replace("## In Progress\n\n", `## In Progress\n\n${line(id)}\n`));
    work();
    put(wt, "TASKS.md", planned.replace("## Completed\n\n", `## Completed\n\n${line(id, "x")}`));
    put(wt, "CHANGELOG.md", files["CHANGELOG.md"].replace("- Old.", `- Entry of ${id}.\n- Old.`));
    gitIn(wt)("commit", "-qam", "done");
  }, { p: project({ files }) });
  const merge = x.r.merge.bind(x.r);
  x.r.merge = async (task, head) => {
    if (!x.run.merged.length) await until("both are reviewed", () => ["T-1", "T-2"].every((id) => x.events("reviews", id).length));
    return merge(task, head);
  };
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" }, x.run.tasks.map((t) => t.heldReason).join());
  const [first, second] = x.run.merged;
  assert.deepEqual([x.count("T-1"), x.count("T-2")], [1, 1], "no leader was asked again");
  const onMain = (f) => spawnSync("git", ["--git-dir", x.p.origin, "show", `refs/heads/main:${f}`], { encoding: "utf8", env: plain }).stdout;
  assert.equal(onMain("TASKS.md").replace(/\n+/g, "\n"), `# Tasks\n## Planned\n## In Progress\n## Completed\n${line(second.task, "x")}${line(first.task, "x")}${line("T-0", "x")}`);
  assert.equal(onMain("CHANGELOG.md"), `# Changelog\n\n## Unreleased\n\n- Entry of ${second.task}.\n- Entry of ${first.task}.\n- Old.\n`);
  assert.deepEqual(x.events("review-kept", second.task).map((e) => e.head), [second.sha], "only the records differ, so it is not reviewed again");
  const order = x.read("order").trim().split("\n");
  assert.ok(order.includes(`ci ${second.sha}`) && order.indexOf(`ci ${second.sha}`) < order.indexOf(`merge ${second.sha}`), "and its CI was read");
  assert.deepEqual(x.events("records-resolved").map((e) => [e.task, e.head, e.files, e.tasks]), [[second.task, second.sha, ["CHANGELOG.md", "TASKS.md"], [second.task]]]);
  for (const lang of LANGS) {
    const { body } = buildReport({ ...x.run, lang }, {});
    const said = textOf(lang).report.recordsResolved(["CHANGELOG.md", "TASKS.md"], [second.task]);
    assert.equal(body.split(said).length, 2, `${lang}: once, for the second task only`);
    assert.ok(said.includes("TASKS.md") && said.includes(second.task));
  }
});

// ---------- when one fails ----------

test("failed-alone: a blocked task holds itself and what depends on it, and the one beside it is merged", async () => {
  const tasks = [newTask("T-1", ["T-2"]), newTask("T-2", ["T-1", "T-3"]), newTask("T-3", ["T-2"], { depends: ["T-1"] })];
  const x = runnerFor(tasks, async ({ task, work }) => {
    await until("both at work", () => x.count("T-1") && x.count("T-2"));
    if (task.id === "T-1") return "BLOCKED";
    await until("the first is held", () => x.task("T-1").status === "held");
    work();
  });
  await x.go();
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "merged", "T-3": "skipped" });
  assert.equal(isStopped(x.r.dir), false);
});

test("failed-alone: an error of the runner in one task ends the others first, and nothing more is merged", async () => {
  let ended = false;
  const x = runnerFor(apart("T-1", "T-2", "T-3"), async ({ task, work }) => {
    await until("both at work", () => x.count("T-1") && x.count("T-2"));
    if (task.id === "T-1") throw new Error("boom");
    work();
    await until("the leader is told to end", () => x.r.stopped());
    await pause(100);
    ended = true;
  });
  await assert.rejects(x.go(), /boom/);
  assert.equal(ended, true, "nobody is at work any more when the run ends");
  assert.deepEqual([x.run.merged, x.count("T-1"), x.count("T-3")], [[], 1, 0]);
  assert.equal(isStopped(x.r.dir), false, "the error itself ended the other leader, no stop did");
});

test("failed-alone: three holds in a row for one reason are counted as the tasks end, not as they are listed", async () => {
  const ids = ["T-1", "T-2", "T-3", "T-4", "T-5"];
  const x = runnerFor(apart(...ids), async ({ task, work }) => {
    if (task.id !== "T-1") return "BLOCKED";
    await until("the run is stopped beside it", () => x.r.stopped());
    work();
  });
  await x.go();
  assert.deepEqual(states(x), { "T-1": "working", "T-2": "held", "T-3": "held", "T-4": "held", "T-5": "todo" });
});

test("failed-alone: a merge in between starts that count again", async () => {
  const ids = ["T-1", "T-2", "T-3", "T-4", "T-5"];
  const x = runnerFor(ids.map((id) => newTask(id, [])), ({ task, work }) => (task.id === "T-3" ? void work() : "BLOCKED"));
  await x.go();
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "held", "T-3": "merged", "T-4": "held", "T-5": "held" });
  assert.equal(isStopped(x.r.dir), false);
});

// ---------- main's CI ----------

test("main-fix-beside: a failure of main gets its fix at once beside a task that is being made, and all else waits for it", async () => {
  const tasks = [newTask("T-1", ["T-2"]), newTask("T-2", ["T-1", "T-3"]), newTask("T-3", ["T-2"])];
  const x = runnerFor(tasks, async ({ task, n, work }) => {
    if (task.id === "T-1" && n === 1) {
      await until("the second is merged", () => x.task("T-2").status === "merged");
      await pause(100);
      x.ci(x.run.mainSha, "failure"); // known only now, when no task ends that would make the runner look
      await until("the fix starts", () => x.count("MAIN-FIX-1"));
    }
    if (task.id === "MAIN-FIX-1") await until("the first gives its place back at the gate", () => x.task("T-1").status === "todo");
    if (task.id === "T-3") assert.equal(x.task("MAIN-FIX-1").status, "merged");
    if (n === 1) work();
  });
  x.ci(null, null); // main's CI is still going after the first merge
  await x.go();
  assert.deepEqual(x.run.merged.map((m) => m.task), ["T-2", "MAIN-FIX-1", "T-1", "T-3"]);
  assert.equal(isStopped(x.r.dir), false);
});

test("main-fix-beside: nothing else starts or is merged beside the fix, also when main's CI is asked about a newer commit", async () => {
  const tasks = [newTask("T-1", ["T-2", "T-3"]), newTask("T-2", ["T-1"]), newTask("T-3", ["T-1"])];
  const x = runnerFor(tasks, async ({ task, work }) => {
    if (task.id === "T-1") await until("the fix starts", () => x.count("MAIN-FIX-1"));
    if (task.id === "MAIN-FIX-1") {
      await until("the first is at the gate", () => x.task("T-1").status !== "working");
      await pause(200);
      assert.deepEqual([x.task("T-1").status, x.count("T-3")], ["todo", 0]);
    }
    work();
  }, { parallel: 3 });
  x.run.mainCi = "pending";
  x.ci(x.run.mainSha, null);
  // While the runner still brings main after the merge, it hears that the main before it failed.
  const bring = x.r.bringMain.bind(x.r);
  let asked = false;
  x.r.bringMain = async (...a) => {
    if (x.task("T-2").mergeStarted && !asked) {
      asked = true; // the fix brings main too
      x.ci(x.run.mainSha, "failure");
      await until("the fix starts", () => x.count("MAIN-FIX-1"));
    }
    return bring(...a);
  };
  await x.go();
  assert.deepEqual(x.run.merged.map((m) => m.task).slice(0, 2), ["T-2", "MAIN-FIX-1"]);
  assert.deepEqual(new Set(Object.values(states(x))), new Set(["merged"]));
});

test("main-fix-beside: the fix is merged before a task that is checked again, although that one had the turn", async () => {
  for (const known of ["at the merge", "while that task is checked again"]) await fixFirst(known === "at the merge");
});

async function fixFirst(atOnce) {
  const x = runnerFor(apart("T-1", "T-2"), async ({ task, work }) => {
    if (task.id === "T-2") await until("the first is being merged", () => x.merging);
    const head = work();
    if (task.id === "MAIN-FIX-1") x.ci(head, "success");
  });
  const merge = x.r.merge.bind(x.r);
  x.r.merge = async (task, head) => {
    x.merging = true;
    if (task.id === "T-1") {
      await until("the second one waits for its turn", () => x.task("T-2").step === "merge turn");
      x.ci(null, atOnce ? "failure" : null); // main's, after this merge
      writeFileSync(path.join(x.logs, "ci"), checks(null)); // from here on a CI ends only when told so
    }
    return merge(task, head);
  };
  const drive = async () => {
    await until("the second one goes round again", () => x.events("main-moved", "T-2").length);
    if (!atOnce) x.ci(x.run.mainSha, "failure");
    await until("the fix is merged while the second one's CI goes on", () => x.task("MAIN-FIX-1")?.status === "merged");
    writeFileSync(path.join(x.logs, "ci"), checks("success"));
  };
  await Promise.all([x.go(), drive().catch((e) => { setStop(x.r.dir, "the test failed"); throw e; })]);
  assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1", "MAIN-FIX-1", "T-2"]);
}

test("main-fix-beside: checks of main that are late stop nothing while a task is at work, and ones that never come are only told", async () => {
  for (const late of [true, false]) {
    const x = runnerFor([newTask("T-1")], async ({ work }) => {
      const asked = () => x.read("order").split("\n").filter((l) => l === `ci ${x.run.mainSha}`).length;
      x.r.mainWatch = { at: Date.now() - 4 * 60_000 }; // longer than checks may take to show up
      const before = asked();
      await until("the runner looks at main beside the leader", () => asked() > before + 2);
      assert.equal(isStopped(x.r.dir), false);
      if (late) x.ci(x.run.mainSha, "success");
      work();
    });
    x.run.mainCi = "pending";
    writeFileSync(path.join(x.logs, `ci-${x.run.mainSha}`), "");
    await x.go();
    assert.equal(x.task("T-1").status, "merged");
    assert.equal(isStopped(x.r.dir), false);
    assert.equal(Object.keys(x.run.mainNotRun ?? {}).length, late ? 0 : 1); // the report names them (auto-without-protection)
  }
});

// ---------- the .git that all leaders share ----------

const BOTH = 'mark "in-$id"; seen in-T-1; seen in-T-2;';
// A change that stops the run: a setting would be put back (shared-git-restore).
const GRAFT = 'echo x > "$(git rev-parse --path-format=absolute --git-common-dir)/info/grafts"';
async function leaders(script, tasks, opts) {
  process.env.FAKE_LEADER = script;
  const x = runnerFor(tasks, null, opts);
  await x.go();
  return { ...x, stop: existsSync(x.r.p.stop) ? readFileSync(x.r.p.stop, "utf8") : "" };
}

test("shared-git-who: when two leaders were at work nobody is held, and the reason names both and what changed", async () => {
  for (const lang of LANGS) {
    const script = `${BOTH} if [ $id = T-1 ]; then git config pmx.test s3cret; git config "url.https://t0ken@secret.example/.insteadOf" ex:; echo x > "$(git rev-parse --path-format=absolute --git-common-dir)/info/grafts"; else seen T-1-out; sleep 0.3; fi; mark "$id-out"`;
    const x = await leaders(script, apart("T-1", "T-2"), { p: project({ lang }), lang });
    assert.ok(x.stop, "the run stops");
    for (const said of ["T-1", "T-2", "pmx.test", "insteadof", ".git/info/grafts"]) assert.ok(x.stop.includes(said), `${lang}: ${said} in ${x.stop}`);
    assert.doesNotMatch(x.stop, /s3cret|t0ken|secret\.example/, "a value, and an address in a name, may hold a login");
    assert.deepEqual(states(x), { "T-1": "working", "T-2": "working" }, "a resume goes on with both");
    assert.equal(x.read("prs"), "");
  }
});

test("shared-git-who: a leader that said BLOCKED is held then too", async () => {
  const x = await leaders(`${BOTH} [ $id = T-1 ] && { ${GRAFT}; says="BLOCKED: no key"; } || { seen T-1-out; sleep 0.3; }; mark "$id-out"`, apart("T-1", "T-2"));
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "working" });
  assert.equal(x.task("T-1").leaderBlocked, "no key");
});

test("shared-git-who: a leader that was alone at work since the state was last seen unchanged is held", async () => {
  // The first is merged with nothing changed; only then the second changes something.
  const x = await leaders(`${BOTH} if [ $id = T-2 ]; then seen merged-1; ${GRAFT}; else work; fi`, apart("T-1", "T-2"));
  assert.equal(x.task("T-2").status, "held");
  assert.equal(x.task("T-2").heldReason, textOf("en").runner.gitMarksChanged);
  assert.notEqual(x.task("T-1").status, "held");
  assert.ok(x.stop, "the run stops");
});

test("shared-git-who: a change that is found as another leader begins holds the one that was at work, and the reason says so", async () => {
  process.env.FAKE_LEADER = `${BOTH} if [ $id = T-1 ]; then seen T-2-reviewed; ${GRAFT}; mark changed; sleep 60; else work; fi`;
  const x = runnerFor(apart("T-1", "T-2"), null);
  x.ci(null, null);
  writeFileSync(path.join(x.logs, "ci"), checks(null));
  const log = x.r.log.bind(x.r);
  x.r.log = (e) => { log(e); if (e.event === "reviews") writeFileSync(path.join(x.logs, "T-2-reviewed"), ""); };
  const change = until("the change", () => existsSync(path.join(x.logs, "changed")));
  await Promise.all([x.go(), change.then(() => writeFileSync(path.join(x.logs, "ci"), checks("failure")))]); // T-2's leader is asked again
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "working" });
  const stop = readFileSync(x.r.p.stop, "utf8");
  assert.match(stop, /T-1: what git shows for commits .* changed during the leader session/);
  assert.doesNotMatch(stop, /T-2/);
});

test("shared-git-who: the install and the frozen checks of a task count as its work, so the leader beside them is not held", async () => {
  const change = 'echo x > "$PERSON/.git/info/grafts"; touch "$FAKE_LOGS/changed"';
  const wait = 'for i in $(seq 6000); do [ -e "$FAKE_LOGS/in-T-1" ] && break; sleep 0.02; done';
  const cases = {
    install: { deps: `case "$PWD" in */wt/T-2) ${wait}; ${change};; esac` },
    checks: { verify: `${wait}; ${change}; echo "verify: VERIFIED"`, judged: false },
  };
  for (const [name, { judged, ...opts }] of Object.entries(cases)) {
    const p = project({ judged });
    process.env.PERSON = p.dir;
    const x = await leaders('if [ $id = T-1 ]; then mark in-T-1; seen changed; sleep 120; mark went-on; else work; fi', apart("T-1", "T-2"), { p, ...opts });
    assert.equal(existsSync(path.join(x.logs, "went-on")), false, `${name}: the run stops when that step ends, not only when a leader does`);
    assert.notEqual(x.task("T-1").status, "held", `${name}: ${x.stop}`);
    for (const said of ["T-1", "T-2", ".git/info/grafts"]) assert.ok(x.stop.includes(said), `${name}: ${x.stop}`);
  }
});

test("shared-git-who: nothing is merged once a leader that is still at work changed something", async () => {
  process.env.FAKE_LEADER = `if [ $id = T-1 ]; then mark in-T-1; seen T-2-reviewed; ${GRAFT}; mark changed; exec sleep 60; else seen in-T-1; work; fi`;
  const x = runnerFor(apart("T-1", "T-2"), null);
  writeFileSync(path.join(x.logs, "ci"), checks(null));
  const log = x.r.log.bind(x.r);
  x.r.log = (e) => { log(e); if (e.event === "reviews") writeFileSync(path.join(x.logs, "T-2-reviewed"), ""); };
  const change = until("the change", () => existsSync(path.join(x.logs, "changed")));
  await Promise.all([x.go(), change.then(() => writeFileSync(path.join(x.logs, "ci"), checks("success")))]);
  assert.deepEqual(x.events("gate", "T-2")[0].reasons, [], "control: every other condition was met");
  assert.deepEqual(x.run.merged, []);
  assert.match(readFileSync(x.r.p.stop, "utf8"), /T-1: what git shows for commits/);
  assert.deepEqual(states(x), { "T-1": "held", "T-2": "working" });
});

test("shared-git-who: a change that is there when a step of another task ends stops the run, also when it is put back right after", async () => {
  process.env.FAKE_LEADER = `if [ $id = T-1 ]; then mark in-T-1; seen checking; ${GRAFT}; mark changed; seen step-over; rm "$(git rev-parse --path-format=absolute --git-common-dir)/info/grafts"; else seen in-T-1; fi; work`;
  const verify = 'touch "$FAKE_LOGS/checking"; for i in $(seq 6000); do [ -e "$FAKE_LOGS/changed" ] && break; sleep 0.02; done; echo "verify: VERIFIED"';
  const x = runnerFor(apart("T-1", "T-2"), null, { p: project({ judged: false }), verify });
  const beside = x.r.beside.bind(x.r);
  x.r.beside = (task, step) => beside(task, step).finally(() => existsSync(path.join(x.logs, "changed")) && writeFileSync(path.join(x.logs, "step-over"), ""));
  await x.go();
  const stop = existsSync(x.r.p.stop) ? readFileSync(x.r.p.stop, "utf8") : "";
  for (const said of ["T-1", "T-2", ".git/info/grafts"]) assert.ok(stop.includes(said), stop);
  assert.deepEqual(states(x), { "T-1": "working", "T-2": "working" });
});

test("shared-git-who: what a leader changes and puts back reaches no folder that another's commit is judged in", async () => {
  // The folder of the frozen checks, then a reviewer's: each says what it has while the change is there.
  const look = `echo "$(git config core.hooksPath)|$(git config user.name)|$(git config remote.origin.url)|$(echo $(ls .git/hooks))" >> "$FAKE_LOGS/taken"
touch "$FAKE_LOGS/looked"; for i in $(seq 6000); do [ -e "$FAKE_LOGS/back" ] && break; sleep 0.02; done`;
  const change = 'cd "$PERSON"; git config core.hooksPath /elsewhere; git config user.name other; git config remote.origin.url /elsewhere; echo exit > .git/hooks/pre-push; cd "$OLDPWD"';
  const putBack = 'cd "$PERSON"; git config --unset core.hooksPath; git config user.name t; git config remote.origin.url "$FAKE_ORIGIN"; rm .git/hooks/pre-push; cd "$OLDPWD"';
  try {
    for (const judged of [false, true]) {
      const p = project({ judged });
      exe(path.join(p.dir, ".git", "hooks", "pre-commit"), "#!/bin/sh\nexit 0\n");
      Object.assign(process.env, {
        PERSON: p.dir, FAKE_REVIEWER: judged ? look : "",
        FAKE_LEADER: `if [ $id = T-1 ]; then seen in-T-2; mark ended; else mark in-T-2; seen judging; ${change}; mark changed; seen looked; ${putBack}; mark back; fi; work`,
      });
      const x = runnerFor(apart("T-1", "T-2"), null, { p, verify: `${look}; echo "verify: VERIFIED"` });
      const beside = x.r.beside.bind(x.r);
      x.r.beside = async (task, step) => {
        if (task.id === "T-1" && existsSync(path.join(x.logs, "ended"))) {
          writeFileSync(path.join(x.logs, "judging"), "");
          await until("the change", () => existsSync(path.join(x.logs, "changed")));
        }
        return beside(task, step);
      };
      await x.go();
      const taken = x.read("taken").trim().split("\n");
      assert.ok(taken.length > 1, "control");
      assert.deepEqual([...new Set(taken)], [`|t|${p.origin}|pre-commit`]);
      assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" });
      assert.equal(isStopped(x.r.dir), false);
    }
  } finally {
    delete process.env.FAKE_REVIEWER;
  }
});

test("shared-git-who: git hooks that an install turns on are put back, and neither its task nor the one beside it is stopped", async () => {
  for (const parallel of [2, 1]) {
    const p = project();
    p.g("config", "core.hooksPath", ".githooks");
    // As husky does. The leader beside it ends while the install still runs.
    const deps = `case "$PWD" in */wt/T-2)
      for i in $(seq 6000); do [ -e "$FAKE_LOGS/in-T-1" ] && break; sleep 0.02; done
      git config core.hooksPath .husky/_; touch "$FAKE_LOGS/set"
      for i in $(seq 6000); do [ -e "$FAKE_LOGS/T-1-reviewed" ] && break; sleep 0.02; done;;
    esac`;
    process.env.FAKE_LEADER = 'mark "in-$id"; [ $id = T-2 ] || [ $ALONE ] || seen set; work';
    process.env.ALONE = parallel === 1 ? "yes" : "";
    const x = runnerFor(apart("T-1", "T-2"), null, { p, deps, parallel });
    const log = x.r.log.bind(x.r);
    x.r.log = (e) => { log(e); if (e.event === "reviews") writeFileSync(path.join(x.logs, `${e.task}-reviewed`), ""); };
    await x.go();
    assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" }, x.task("T-2").heldReason);
    assert.equal(isStopped(x.r.dir), false);
    assert.equal(p.g("config", "--get-all", "core.hooksPath"), ".githooks");
    assert.deepEqual(x.events("hooks-put-back").map((e) => e.task), ["T-2"]);
  }
});

test("shared-git-who: a setting that only counts for the person's folder is seen too", async () => {
  const p = project();
  p.g("config", "extensions.worktreeConfig", "true");
  const x = await leaders('git --git-dir "$(git rev-parse --path-format=absolute --git-common-dir)" config --worktree pmx.test x; work', [newTask("T-1")], { p });
  assert.equal(p.g("config", "pmx.test"), "x", "control");
  assert.equal(x.task("T-1").status, "held");
  assert.ok(x.stop, "the run stops");
});

test("shared-git-who: a runner that was cut off while a leader was at work is not resumed with what that leader changed", async () => {
  const p = project();
  // The leader changes a setting, and at that moment the computer goes off: what is on disk and on origin then is kept.
  process.env.STATE = new Runner(p.dir, "resume").dir;
  const x = await leaders('git config pmx.test x; cp -R "$STATE" "$FAKE_LOGS/cut"; git --git-dir "$FAKE_ORIGIN" rev-parse refs/pmx-auto/${PMX_AUTO_RUN} > "$FAKE_LOGS/ref"; says="BLOCKED: cut"', [newTask("T-1")], { p });
  p.g("config", "pmx.test", "x"); // as it was then: a runner that goes on puts it back
  rmSync(x.r.dir, { recursive: true });
  cpSync(path.join(x.logs, "cut"), x.r.dir, { recursive: true });
  gitIn(p.origin)("update-ref", `refs/pmx-auto/${RUN}`, x.read("ref").trim());
  process.env.FAKE_LEADER = "work";
  await assert.rejects(resumed(x), /pmx\.test/);
  p.g("config", "--unset", "pmx.test");
  const run = await resumed(x);
  assert.equal(run.status, "done", run.stopReason ?? run.error);
});

test("shared-git-who: a task that was stopped with a changed setting in its own folder goes on in a new one, beside a task that goes on where it was", async () => {
  const p = project();
  p.g("config", "extensions.worktreeConfig", "true");
  process.env.FAKE_LEADER = `${BOTH} if [ $id = T-1 ]; then work; git config --worktree pmx.test x; mark T-1-out; fi; exec sleep 60`;
  const x = runnerFor(apart("T-1", "T-2"), null, { p });
  await Promise.all([x.go(), until("the change", () => existsSync(path.join(x.logs, "T-1-out"))).finally(() => setStop(x.r.dir, "person typed /pmx-auto stop"))]);
  assert.deepEqual(states(x), { "T-1": "working", "T-2": "working" }, "control");
  const wt = x.r.workDir("wt", "T-1");
  assert.equal(gitIn(wt)("config", "pmx.test"), "x", "control: it is still there");
  process.env.FAKE_LEADER = 'echo "$id $(git config pmx.test) $*" >> "$FAKE_LOGS/again"; [ -e "$id.txt" ] || work';
  const run = await resumed(x);
  assert.deepEqual(run.tasks.map((t) => t.status), ["merged", "merged"], run.stopReason ?? run.tasks[0].heldReason);
  const again = Object.fromEntries(x.read("again").trim().split("\n").map((l) => [l.slice(0, 3), l]));
  assert.doesNotMatch(again["T-1"], /^T-1 x /, "without the setting");
  assert.match(again["T-2"], /--resume/, "the state of the other task was kept");
});

test("shared-git-who: a setting of a leader's own folder holds nobody and stops nothing, also when two are at work", async () => {
  const p = project();
  p.g("config", "extensions.worktreeConfig", "true");
  const x = await leaders(`${BOTH} work; if [ $id = T-1 ]; then git config --worktree pmx.test x; else seen T-1-out; sleep 0.3; fi; mark "$id-out"`, apart("T-1", "T-2"), { p });
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" });
  assert.equal(x.task("T-1").heldReason, undefined);
  assert.equal(x.stop, "", "the run goes on");
});

// The run as a person resumes it, with the real start of the runner.
async function resumed(x) {
  writeJson(x.r.p.approval, { by: "person", runId: RUN, words: "w", resumedBy: "person", resumedAt: new Date().toISOString() });
  clearStop(x.r.dir);
  const r = new Runner(x.p.dir, "resume");
  await quiet(() => r.start());
  return r.run;
}

test("shared-git-who: a resume is refused while the change is there, and goes on once it is undone", async () => {
  for (const lang of LANGS) {
    const p = project({ lang });
    p.g("config", "pmx.test", "as it was");
    const x = await leaders(`${BOTH} [ $id = T-1 ] && { git config pmx.test x; ${GRAFT}; } || { seen T-1-out; sleep 0.3; }; mark "$id-out"`, apart("T-1", "T-2"), { p, lang });
    assert.deepEqual(states(x), { "T-1": "working", "T-2": "working" }, "control");
    process.env.FAKE_LEADER = "work";
    await assert.rejects(resumed(x), (e) => {
      for (const said of ["pmx.test", ".git/info/grafts", "/pmx-auto resume"]) assert.ok(e.message.includes(said), `${lang}: ${e.message}`);
      const file = e.message.match(/\/[^\s:,'"`()（）]+git-before[^\s:,'"`()（）]*/)?.[0];
      assert.match(readFileSync(file, "utf8"), /pmx\.test[^\n]*as it was/, "what to put back");
      assert.equal(statSync(file).mode & 0o077, 0, "only the person reads it");
      return true;
    });
    x.p.g("config", "pmx.test", "as it was");
    rmSync(path.join(p.dir, ".git", "info", "grafts"));
    const run = await resumed(x);
    assert.equal(run.status, "done", run.stopReason ?? run.error);
    assert.deepEqual(run.tasks.map((t) => t.status), ["merged", "merged"]);
  }
});

test("shared-git-who: a setting that a person changed when no leader was at work does not keep the run from being resumed", async () => {
  process.env.FAKE_LEADER = "work";
  const x = runnerFor([newTask("T-1")], null);
  const log = x.r.log.bind(x.r);
  x.r.log = (e) => { log(e); if (e.event === "reviews") setStop(x.r.dir, "person typed /pmx-auto stop"); };
  await x.go();
  assert.equal(x.task("T-1").status, "working", "control: stopped after its leader ended");
  x.p.g("config", "user.name", "someone else");
  const run = await resumed(x);
  assert.equal(run.status, "done", run.stopReason ?? run.error);
});

// ---------- the runner's own way to origin ----------

test("own-origin: settings changed in the shared .git after the start do not reach the runner's fetch, push, record and gh", async () => {
  const x = runnerFor([newTask("T-1")], ({ work }) => void work());
  assert.equal(x.r.save(), true, "control: the record is written at the start");
  const other = path.join(tmp("swr-other-"), "o.git");
  gitIn(os.tmpdir())("clone", "-q", "--bare", x.p.origin, other);
  const evil = path.join(x.logs, "evil");
  const g = x.p.g;
  g("config", "remote.origin.url", other);
  g("config", "remote.origin.receivepack", `touch ${evil}; git-receive-pack`);
  g("config", "remote.origin.uploadpack", `touch ${evil}; git-upload-pack`);
  g("config", `url.${other}.insteadOf`, x.p.origin);
  await x.go();
  assert.equal(x.task("T-1").status, "merged", x.task("T-1").heldReason);
  assert.equal(existsSync(evil), false);
  assert.ok(x.p.onOrigin(`refs/pmx-auto/${RUN}`));
  assert.equal(gitIn(other)("for-each-ref", "--format=%(refname)"), "refs/heads/main", "nothing went to the other address");
  assert.deepEqual([...new Set(x.read("gh-origin").trim().split("\n"))], [x.p.origin], "gh is run where git names the first address");
});

// Every value that git reads for these keys in a folder, in its order.
const valuesOf = (cwd, env, key) => (spawnSync("git", ["config", "-z", "--get-all", key], { cwd, env, encoding: "utf8" }).stdout ?? "").split("\0");

test("own-origin: the person's settings hold there as they were, also from files that only count for this folder", async () => {
  const { originEnv, originRepo } = await import("../lib/auto/origin.mjs");
  const home = tmp("swr-user-");
  const p = project();
  const odd = 'a "quoted" \\ value\twith # and ; and\na second line ';
  writeFileSync(path.join(home, ".gitconfig"), `[credential]\n\thelper = first\n[credential "https://example.com/A.b"]\n\thelper =\n\thelper = "!f() { echo \\"x\\"; }; f"\n[url "https://example.com/"]\n\tinsteadOf = ex:\n[http]\n\tsslVerify\n[includeIf "gitdir:${path.dirname(p.dir)}/"]\n\tpath = work\n`);
  writeFileSync(path.join(home, "work"), "[core]\n\tsshCommand = ssh -i work-key\n");
  p.g("config", "--add", "credential.helper", "second");
  p.g("config", "pmx.odd", odd);
  const env = { ...plain, HOME: home, XDG_CONFIG_HOME: path.join(home, ".config") };
  const before = { ...process.env };
  Object.assign(process.env, { HOME: home, XDG_CONFIG_HOME: path.join(home, ".config") });
  try {
    const dir = path.join(tmp("swr-own-"), "origin");
    originRepo(dir, p.dir);
    for (const key of ["credential.helper", "credential.https://example.com/A.b.helper", "url.https://example.com/.insteadof", "http.sslverify", "core.sshcommand", "pmx.odd", "remote.origin.url", "remote.origin.fetch"]) {
      const want = valuesOf(p.dir, env, key);
      assert.ok(want.length > 1, `control: ${key} is set`);
      assert.deepEqual(valuesOf(dir, originEnv(dir), key), want, key);
    }
    assert.equal(spawnSync("git", ["config", "--type=bool", "http.sslVerify"], { cwd: dir, env: originEnv(dir), encoding: "utf8" }).stdout.trim(), "true");
  } finally {
    for (const k of ["HOME", "XDG_CONFIG_HOME"]) if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k];
  }
});

const filesIn = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));

test("own-origin: only the person can read those settings, and the repository goes when the run ends or stops", async () => {
  const p = project();
  p.g("config", "pmx.login", "s3cret");
  const x = runnerFor([newTask("T-1")], ({ work }) => void work(), { p });
  const own = path.join(x.r.dir, "origin");
  let modes;
  const leader = x.r.leader;
  x.r.leader = (...a) => {
    modes = filesIn(own).filter((f) => readFileSync(f).includes("s3cret")).map((f) => statSync(f).mode & 0o077);
    return leader(...a);
  };
  await x.go();
  assert.ok(modes.length > 0 && modes.every((m) => m === 0), String(modes));
  for (const script of ["work", 'echo "x person typed /pmx-auto stop" > "$STOP"']) {
    process.env.FAKE_LEADER = script;
    const y = runnerFor([newTask("T-1")], null);
    y.p.g("config", "pmx.login", "s3cret");
    process.env.STOP = y.r.p.stop;
    y.r.save();
    assert.equal(existsSync(path.join(y.r.dir, "origin")), true, "control");
    const run = await resumed(y);
    assert.equal(run.status, script === "work" ? "done" : "stopped", run.error);
    assert.equal(existsSync(path.join(y.r.dir, "origin")), false, run.status);
    assert.deepEqual(filesIn(y.r.dir).filter((f) => readFileSync(f).includes("s3cret")), [], "no copy of the settings stays behind");
  }
});

test("own-origin: the shared .git gets each main that the runner reads, and its origin/main names it", async () => {
  const p = project();
  const other = path.join(tmp("swr-person-"), "project");
  gitIn(os.tmpdir())("clone", "-q", p.origin, other);
  const x = runnerFor([newTask("T-1")], ({ wt, work }) => {
    assert.equal(gitIn(wt)("rev-parse", MAIN), gitIn(other)("rev-parse", "HEAD"), "read before the task began");
    work();
  }, { p });
  gitIn(other)("-c", "user.name=p", "-c", "user.email=p@p", "commit", "-q", "--allow-empty", "-m", "by a person");
  gitIn(other)("push", "-q", "origin", "HEAD:main");
  await x.go();
  assert.equal(x.task("T-1").status, "merged", x.task("T-1").heldReason);
  assert.equal(p.g("rev-parse", MAIN), p.onOrigin("refs/heads/main"), "and after the merge");
});

test("own-origin: the runner's git in the folders that leaders share has no GitHub login", async () => {
  const p = project({ files: { ".gitattributes": "*.txt filter=env\n", "a.txt": "a\n" } });
  const x = runnerFor([newTask("T-1")], ({ work }) => void work(), { p });
  const seen = path.join(x.logs, "env");
  p.g("config", "filter.env.smudge", `echo "\${GH_TOKEN:-none}" >> ${seen}; cat`);
  process.env.GH_TOKEN = "ghp_runner_login";
  try {
    await x.go();
  } finally {
    delete process.env.GH_TOKEN;
  }
  assert.deepEqual([...new Set(readFileSync(seen, "utf8").trim().split("\n"))], ["none"]);
  assert.equal(x.task("T-1").status, "merged", x.task("T-1").heldReason);
});

test("own-origin: a commit that a person pushed to the task's branch is not overwritten, wherever the tracking ref is", async () => {
  const p = project();
  const other = path.join(tmp("swr-person-"), "project");
  let theirs;
  const x = runnerFor([newTask("T-1")], ({ n, work }) => {
    if (n === 1) return void x.ci(work(), "failure");
    const branch = `auto/${RUN}/T-1`;
    gitIn(os.tmpdir())("clone", "-q", "-b", branch, p.origin, other);
    gitIn(other)("-c", "user.name=p", "-c", "user.email=p@p", "commit", "-q", "--allow-empty", "-m", "by a person");
    theirs = gitIn(other)("rev-parse", "HEAD");
    gitIn(other)("push", "-q", "origin", `HEAD:${branch}`);
    p.g("fetch", "-q", "origin"); // as any window of the person's may do
    work();
  }, { p });
  await x.go();
  assert.equal(p.onOrigin(`refs/heads/auto/${RUN}/T-1`), theirs);
  assert.equal(x.task("T-1").status, "held");
  assert.match(x.task("T-1").heldReason, /push failed/);
});

test("own-origin: a runner that was cut off between a push and its record can push that task again", async () => {
  process.env.FAKE_LEADER = 'work; echo "$*" > again.txt; git add -A; git commit -qm again';
  const x = runnerFor([newTask("T-1")], null);
  writeFileSync(path.join(x.logs, "ci"), checks(null));
  await Promise.all([x.go(), until("the review", () => x.events("reviews").length).then(() => setStop(x.r.dir, "person typed /pmx-auto stop"))]);
  const branch = `refs/heads/auto/${RUN}/T-1`;
  assert.ok(x.task("T-1").pushed && x.p.onOrigin(branch) === x.task("T-1").pushed, "control");
  delete x.task("T-1").pushed;
  assert.equal(x.r.save(), true, "what was kept before the push was known");
  writeFileSync(path.join(x.logs, "ci"), checks("success"));
  const run = await resumed(x);
  assert.equal(run.tasks[0].status, "merged", run.tasks[0].heldReason ?? run.stopReason);
  assert.equal(run.tasks[0].shas.length, 2, "control: there was something new to push");
});

// ---------- the setting and the start screen ----------

const LINES = `# Tasks

## Planned

- [ ] T-010 [backend] Orders API -> files: backend/orders/ -> verify: x -> feature: orders-api -> commit: c
- [ ] T-011 [frontend] Orders screen -> depends: T-010 -> files: frontend/src/orders/ -> verify: x -> feature: orders-ui -> commit: c
- [ ] T-012 [frontend] Profile screen -> files: frontend/src/profile/ -> verify: x -> feature: profile -> commit: c
- [ ] T-013 [frontend] Shared button -> files: frontend/src/ -> verify: x -> feature: button -> commit: c
- [ ] T-014 [backend] More orders -> files: backend/more/ -> verify: x -> feature: orders-api -> commit: c
`;
const idsOf = (...ids) => ids.map((id) => ({ id, title: `title of ${id}`, why: "w" }));
// What prepare makes of a task file, up to the run that the runner starts from the person's answer.
function prepared(data, { lang = "en", auto, log = [] } = {}) {
  const dir = tmp("swr-prepare-");
  gitIn(dir)("init", "-q", "-b", "main");
  put(paths(stateDir(dir)).runDir("20260101-000000"), "log.jsonl", log.map((e) => `${JSON.stringify(e)}\n`).join(""));
  put(dir, "workflow.config.json", JSON.stringify({ ...CONFIG(lang), ...(auto && { auto }) }));
  put(dir, "TASKS.md", LINES);
  const env = { PMX_AUTO_HOME: process.env.PMX_AUTO_HOME, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
  assert.equal(onPrompt({ prompt: "/pmx-auto all", prompt_id: "p", session_id: "s" }, env, dir), null);
  const file = path.join(tmp("swr-tasks-"), "tasks.json");
  writeFileSync(file, JSON.stringify(data));
  const r = spawnSync(process.execPath, [path.join(LIB, "auto", "main.mjs"), "prepare", "--tasks", file, "--root", dir], { encoding: "utf8" });
  const s = textOf(lang).start;
  const screen = r.stdout.slice(r.stdout.indexOf(`\n${s.question}\n`) + 1).trimEnd();
  const start = () => {
    onAnswer({ hook_event_name: "PostToolUse", tool_name: "AskUserQuestion", prompt_id: "p", session_id: "s", cwd: dir, tool_input: { questions: [{ question: screen }] }, tool_response: { answers: { [screen]: s.start } } }, env, dir);
    return runFromApproval(readJson(paths(stateDir(dir)).approval));
  };
  return { status: r.status, err: r.stderr, screen, start };
}
const besideOf = (run) => Object.fromEntries(run.tasks.map((t) => [t.id, t.beside]));

test("parallel-setting: the number comes from auto.parallel, else 2, and from the task file for one run; anything else is refused", () => {
  const tasks = idsOf("T-010", "T-012");
  assert.equal(prepared({ tasks }).start().parallel, 2);
  assert.equal(prepared({ tasks }, { auto: { parallel: 3 } }).start().parallel, 3);
  assert.equal(prepared({ tasks, parallel: 1 }, { auto: { parallel: 3 } }).start().parallel, 1);
  for (const [data, auto] of [[{}, { parallel: 0 }], [{}, { parallel: 5 }], [{}, { parallel: "2" }], [{ parallel: 1.5 }], [{ parallel: 9 }]]) {
    const r = prepared({ tasks, ...data }, { auto });
    assert.equal(r.status, 2, JSON.stringify([data, auto]));
    assert.match(r.err, /1 to 4/);
  }
  assert.equal(runFromApproval({ words: "w", reviewers: "1", tasks: [{ id: "T-1", title: "t" }] }).parallel, 1, "an approval from before");
  const check = (auto) => {
    const file = path.join(tmp("swr-config-"), "workflow.config.json");
    writeFileSync(file, JSON.stringify({ ...CONFIG("en"), auto }));
    return spawnSync(process.execPath, [path.join(LIB, "..", "check-config.mjs"), file], { encoding: "utf8" }).status;
  };
  assert.deepEqual([{ parallel: 1 }, { parallel: 4 }, { parallel: 0 }, { parallel: 5 }, { paralel: 2 }].map(check), [0, 0, 1, 1, 1]);
});

test("parallel-setting: the pairs come from TASKS.md, and from the task file only for what TASKS.md does not say", () => {
  const run = prepared({ tasks: [
    ...idsOf("T-010", "T-011", "T-012", "T-013", "T-014").map((t) => ({ ...t, files: [`own/${t.id}`] })),
    { title: "no number", why: "w", files: ["docs/new.md"] },
    { title: "nobody knows", why: "w" },
  ] }).start();
  assert.deepEqual(besideOf(run), {
    "T-010": ["T-012", "T-013", "t6"], // T-011 depends on it, T-014 is the same feature
    "T-011": ["T-012", "T-014", "t6"], // T-013 changes a folder around it
    "T-012": ["T-010", "T-011", "T-014", "t6"],
    "T-013": ["T-010", "T-014", "t6"],
    "T-014": ["T-011", "T-012", "T-013", "t6"],
    t6: ["T-010", "T-011", "T-012", "T-013", "T-014"],
    t7: [],
  });
});

test("parallel-setting: after keeps a task behind another one without needing it, as depends in TASKS.md does", async () => {
  const tasks = idsOf("T-010", "T-012", "T-011");
  assert.deepEqual(besideOf(prepared({ tasks }).start()), { "T-010": ["T-012"], "T-012": ["T-010", "T-011"], "T-011": ["T-012"] });
  tasks[1].after = ["T-010"];
  const run = prepared({ tasks }).start();
  assert.deepEqual(besideOf(run), { "T-010": [], "T-012": ["T-011"], "T-011": ["T-012"] });
  const x = runnerFor(run.tasks, ({ task, work }) => (task.id === "T-010" ? "BLOCKED" : void work()));
  await x.go();
  assert.deepEqual(states(x), { "T-010": "held", "T-012": "merged", "T-011": "merged" }, "it starts when that one is over, merged or not");
});

test("parallel-setting: the start screen shows the number, the pairs and why others are not together, in each language", () => {
  for (const lang of LANGS) {
    const s = textOf(lang).start;
    const { screen } = prepared({ tasks: [...idsOf("T-010", "T-011", "T-012", "T-013", "T-014"), { id: "NEW", title: "t", why: "w" }] }, { lang });
    const line = (label) => screen.split("\n").find((l) => l.startsWith(label)) ?? "";
    const [together, notTogether] = [line(s.together.trim()), line(s.apart.trim())];
    assert.match(together, /2/);
    for (const pair of ["T-010·T-012", "T-010·T-013", "T-012·T-014"]) assert.ok(together.includes(pair), `${lang}: ${together}`);
    assert.doesNotMatch(together, /T-012·T-013|NEW/);
    for (const why of ["T-012·T-013 (frontend/src/profile", "T-010·T-014", "orders-api", "NEW"]) assert.ok(notTogether.includes(why), `${lang}: ${notTogether}`);
    assert.match(notTogether, /T-010·T-011 \([^()]*T-011[^()]*T-010[^()]*\)/, "the one that comes later, and what it waits for");
    if (lang !== "ko") assert.doesNotMatch(together + notTogether, /[가-힣]/);
    const none = prepared({ tasks: idsOf("T-012", "T-013") }, { lang }).screen;
    assert.ok(none.includes(s.noneTogether), `${lang}: ${none}`);
    for (const alone of [prepared({ tasks: idsOf("T-010", "T-012"), parallel: 1 }, { lang }), prepared({ tasks: idsOf("T-010") }, { lang })]) assert.doesNotMatch(alone.screen, new RegExp(s.together.trim()), "one at a time as before");
  }
});

test("parallel-setting: the guess for a night leaves out the wait for a turn, and says that it is for one task at a time", () => {
  const at = (time) => `2026-01-01T${time}:00.000Z`;
  const log = [{ at: at("00:00"), task: "T-1", event: "step", step: "leader" }, { at: at("01:20"), task: "T-1", event: "merge-turn", waitedMs: 30 * 60_000 }, { at: at("01:30"), task: "T-1", event: "merged" }];
  for (const lang of LANGS) {
    const { estimate } = textOf(lang).start;
    const guess = (parallel) => prepared({ tasks: idsOf("T-010", "T-012"), parallel }, { lang, log }).screen;
    assert.notEqual(estimate(8, 60, true), estimate(8, 60, false), "control");
    assert.ok(guess(2).includes(estimate(8, 60, true)), `${lang}: ${guess(2)}`);
    assert.ok(guess(1).includes(estimate(8, 60, false)), `${lang}: ${guess(1)}`);
  }
});

// ---------- which task a leader means ----------

test("right-task: what a leader's commands write names the task of its own folder", () => {
  const p = project();
  const x = runnerFor(apart("T-1", "T-2"), () => {}, { p });
  for (const t of x.run.tasks) {
    t.status = "working";
    p.g("worktree", "add", "-q", "-b", `auto/${RUN}/${t.id}`, x.r.workDir("wt", t.id));
  }
  writeJson(x.r.p.run, x.run);
  const ask = (cwd, ...args) => spawnSync(process.execPath, [path.join(LIB, "auto", "main.mjs"), ...args], { cwd, encoding: "utf8" });
  const second = x.r.workDir("wt", "T-2");
  mkdirSync(path.join(second, "deep", "er"), { recursive: true });
  put(second, "q.md", "which?");
  for (const cwd of [second, path.join(second, "deep", "er")]) {
    assert.equal(ask(cwd, "decision", "--id", "x", "--verdict", "reject", "--reason", "r").status, 0);
    assert.equal(ask(cwd, "add-task", "--title", "t", "--why", "w").status, 0);
  }
  assert.equal(ask(second, "decide", "--question", path.join(second, "q.md")).status, 0);
  const tasks = (file) => readLines(path.join(x.r.runDir, file)).map((l) => l.task);
  assert.deepEqual([tasks("decisions.jsonl"), tasks("added.jsonl"), tasks("decide.jsonl")], [["T-2", "T-2"], ["T-2", "T-2"], ["T-2"]]);
});

test("right-task: tasks that two leaders add at the same moment both come in, and a caller that is no task's folder is refused", async () => {
  const p = project();
  const x = runnerFor(apart("T-1", "T-2"), () => {}, { p });
  for (const t of x.run.tasks) {
    t.status = "working";
    p.g("worktree", "add", "-q", "-b", `auto/${RUN}/${t.id}`, x.r.workDir("wt", t.id));
  }
  writeJson(x.r.p.run, x.run);
  const ask = (cwd, ...args) => new Promise((resolve) => spawn(process.execPath, [path.join(LIB, "auto", "main.mjs"), ...args], { cwd, stdio: "ignore" }).on("exit", resolve));
  const add = (cwd, title) => ask(cwd, "add-task", "--title", title, "--why", "w");
  assert.notEqual(await add(p.dir, "from nowhere"), 0);
  assert.notEqual(await ask(p.dir, "decision", "--id", "x", "--verdict", "reject", "--reason", "r"), 0);
  assert.deepEqual(await Promise.all(["T-1", "T-2"].map((id) => add(x.r.workDir("wt", id), `by ${id}`))), [0, 0]);
  await x.go(async () => x.r.takeAdded());
  assert.deepEqual(x.run.tasks.slice(2).map((t) => t.title).sort(), ["by T-1", "by T-2"]);
  assert.equal(new Set(x.run.tasks.map((t) => t.id)).size, 4);
});

test("right-task: the status names every task that is being made", () => {
  const p = project();
  const x = runnerFor(apart("T-1", "T-2", "T-3"), () => {}, { p });
  Object.assign(x.run, { pid: process.pid });
  Object.assign(x.task("T-1"), { status: "working", step: "leader" });
  Object.assign(x.task("T-2"), { status: "working", step: "ci" });
  writeJson(x.r.p.run, x.run);
  for (const said of [statusText(x.r.dir, "en"), autoLine(p.dir)]) {
    for (const part of ["title of T-1", "title of T-2", "leader", "ci"]) assert.ok(said.includes(part), said);
    assert.doesNotMatch(said, /title of T-3/);
  }
});

test("right-task: a leader that may not be alone is told so", () => {
  const text = (parallel, ...ids) => leaderPrompt({ id: "T-1", title: "t" }, { words: "w", reviewers: "1", lang: "en", parallel, tasks: apart(...ids) }, "b");
  const said = /another leader may be at work.*git stash/i;
  assert.match(text(2, "T-1", "T-2"), said);
  assert.doesNotMatch(text(1, "T-1", "T-2"), said);
  assert.doesNotMatch(text(undefined, "T-1", "T-2"), said);
});

// ---------- the frozen checks ----------

test("checks-beside: while the frozen checks of one task run, the leader of another goes on, and each checks its own commit", async () => {
  // The checks of a task end only after the checks of the other one began, which needs its leader to have ended.
  const verify = `me=$(ls T-*.txt | head -1); echo "$me $(git rev-parse HEAD) $PWD" >> "$FAKE_LOGS/checked"; touch "$FAKE_LOGS/began-$me"
for i in $(seq 6000); do [ -e "$FAKE_LOGS/began-T-1.txt" ] && [ -e "$FAKE_LOGS/began-T-2.txt" ] && ok=1 && break; sleep 0.02; done
[ "$(git rev-parse HEAD) $PWD" = "$(grep "^$me" "$FAKE_LOGS/checked" | tail -1 | cut -d' ' -f2-)" ] || ok=
[ -n "$ok" ] && echo "verify: VERIFIED" || echo "verify: NOT VERIFIED"`;
  const heads = {};
  const x = runnerFor(apart("T-1", "T-2"), async ({ task, n, work }) => {
    if (n > 1) return setStop(x.r.dir, "end of the test");
    if (task.id === "T-2") await until("the checks of the first run", () => existsSync(path.join(x.logs, "began-T-1.txt")));
    heads[`${task.id}.txt`] = work();
  }, { p: project({ judged: false }), verify });
  await x.go();
  const checked = x.read("checked").trim().split("\n").map((l) => l.split(" "));
  for (const f of ["T-1.txt", "T-2.txt"]) assert.equal(checked.find(([me]) => me === f)[1], heads[f]);
  assert.equal(new Set(checked.slice(0, 2).map(([, , dir]) => dir)).size, 2);
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" }, x.task("T-1").heldReason ?? x.task("T-2").heldReason);
});

test("checks-beside: while origin does not answer a push, the leader of another task goes on", async () => {
  const x = runnerFor(apart("T-1", "T-2"), async ({ task, work }) => {
    if (task.id === "T-2") {
      await until("the push", () => existsSync(path.join(x.logs, "push-began")));
      writeFileSync(path.join(x.logs, "let-go"), "");
    }
    work();
  });
  writeFileSync(path.join(x.logs, "hold-T-1"), "");
  await x.go();
  assert.deepEqual(states(x), { "T-1": "merged", "T-2": "merged" }, x.task("T-1").heldReason);
});

// A person stops the run once `began` is there; `ended` comes only when what was waited for is not cut.
async function stopIn({ began, ended, hold, ...opts }) {
  process.env.FAKE_LEADER = '[ -e "$id.txt" ] || work';
  const x = runnerFor([newTask("T-1")], null, opts);
  const there = (name) => existsSync(path.join(x.logs, name));
  if (hold) writeFileSync(path.join(x.logs, hold), "");
  await Promise.all([x.go(), until(began, () => there(began)).then(() => setStop(x.r.dir, "person typed /pmx-auto stop"))]);
  assert.equal(there(ended), false, "it was cut, not waited for");
  assert.equal(x.task("T-1").status, "working", x.task("T-1").heldReason);
  assert.equal(x.task("T-1").attempts, undefined, "a cut is no failure of the task");
  if (hold) rmSync(path.join(x.logs, hold));
  writeFileSync(path.join(x.logs, "let-go"), "");
  const run = await resumed(x);
  assert.deepEqual([run.status, run.tasks[0].status], ["done", "merged"], run.stopReason ?? run.tasks[0].heldReason);
}

test("checks-beside: a person's stop cuts a push that origin does not answer, and the task can be resumed", () => stopIn({ began: "push-began", ended: "push-gave-up", hold: "hold-T-1" }));

test("checks-beside: a person's stop cuts the frozen checks, and the task can be resumed", () => stopIn({
  began: "verify-began", ended: "verify-ended", p: project({ judged: false }),
  verify: 'touch "$FAKE_LOGS/verify-began"; for i in $(seq 6000); do [ -e "$FAKE_LOGS/let-go" ] && break; sleep 0.02; done; [ -e "$FAKE_LOGS/let-go" ] || touch "$FAKE_LOGS/verify-ended"; echo "verify: VERIFIED"',
}));

// ---------- before the start ----------

test("the check before the start says so when the project uses git-lfs, and nothing when it does not", () => {
  for (const lang of LANGS) {
    const lfs = (files) => readiness(project({ lang, files }).dir, { platform: "linux" }).filter((i) => /lfs/i.test(i.name));
    assert.deepEqual(lfs({}), []);
    const [item] = lfs({ "assets/.gitattributes": "*.psd filter=lfs diff=lfs merge=lfs -text\n" });
    assert.deepEqual([item.ok, item.who], [null, "person"], "told, not refused");
  }
});
