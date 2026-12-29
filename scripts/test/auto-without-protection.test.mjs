// auto-without-protection (T-144): autonomous work in a repository whose main has no protection rule. What the frozen tools
// passed is merged without waiting for the pull request's CI, main's CI is read by the names of its checks, and the person
// is told that GitHub does not guard main. The real runner, check, prepare and hooks run with a fake gh and claude.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tmp("awp-home-"), PMX_AUTO_WORK: tmp("awp-work-"), PMX_AUTO_POLL_MS: "20" });
const { Runner, readiness, readinessText } = await import("../lib/auto/main.mjs");
const { gateReasons } = await import("../lib/auto/gate.mjs");
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { onAnswer, onPrompt } = await import("../lib/auto/hook.mjs");
const { buildReport } = await import("../lib/auto/report.mjs");
const { clearStop, isStopped, paths, readJson, readLines, setStop, stateDir, writeJson } = await import("../lib/auto/state.mjs");
const { textOf } = await import("../lib/auto/text.mjs");

const repoRoot = path.resolve(import.meta.dirname, "..", "..");
const LANGS = ["ko", "en", "zh"];
const [VERIFY, SECRETS, BASE] = ["Verify (scripts/verify)", "Scan secrets", "Verify (base checks)"];

const put = (dir, file, text, mode) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
  if (mode) chmodSync(path.join(dir, file), mode);
};
const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

// One problem of a report: from its heading to the next one.
const problemIn = (body, heading) => body.split(/\n#+ /).find((s) => s.startsWith(heading));

// ---------- a fake GitHub ----------
// Its answers are files in $FAKE: ci-<commit> (else ci) for the check runs, gone-silent when it does not answer about
// them, rules and classic for the two questions about protection (with .err when it refuses). With `required` it refuses a
// merge while a check of that commit goes on, as a required check does, and then ci-after becomes what CI says.
const bin = tmp("awp-bin-");
put(bin, "gh", `#!/bin/bash
for last; do :; done
answer() { if [ -f "$FAKE/$1.err" ]; then cat "$FAKE/$1.err"; echo "gh: $(cat "$FAKE/$1.err")" >&2; exit 1; fi; cat "$FAKE/$1"; }
case "$*" in
  "auth status") echo "Token scopes: 'repo', 'workflow'" ;;
  "repo view --json nameWithOwner,defaultBranchRef") cat "$FAKE/repo" ;;
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view --json visibility"*) echo PRIVATE ;;
  *"/rules/branches/"*) echo "$2" >> "$FAKE/asked-rules"; answer rules ;;
  *"/protection") echo "$2" >> "$FAKE/asked-rules"; answer classic ;;
  *"/deployments"*|*"/environments"*) echo 0 ;;
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  "pr create"*) echo x >> "$FAKE/prs"; echo "https://example.com/o/r/pull/$(grep -c x "$FAKE/prs")" ;;
  "run view"*) echo "log of job 55: boom" ;;
  *check-runs*)
    [ -f "$FAKE/gone-silent" ] && exit 1
    sha=$(sed -E 's#.*commits/([0-9a-f]+)/.*#\\1#' <<< "$*")
    echo "$sha" >> "$FAKE/asked-ci"
    if [ -f "$FAKE/ci-$sha" ]; then cat "$FAKE/ci-$sha"; else cat "$FAKE/ci"; fi ;;
  "pr merge"*)
    echo "$last" >> "$FAKE/merge-asked"
    if [ -f "$FAKE/required" ]; then
      state="$FAKE/ci-$last"; [ -f "$state" ] || state="$FAKE/ci"
      if [ -f "$FAKE/always-refused" ] || grep -q in_progress "$state"; then
        [ -f "$FAKE/ci-after" ] && cp "$FAKE/ci-after" "$FAKE/ci-$last"
        [ -f "$FAKE/meanwhile" ] && env -u GIT_CONFIG_GLOBAL sh "$FAKE/meanwhile" >&2 && rm "$FAKE/meanwhile"
        echo "X Pull request #$3 is not mergeable: the base branch policy prohibits the merge." >&2; exit 1
      fi
    fi
    o() { git --git-dir="$FAKE_ORIGIN" "$@"; }
    o merge-base --is-ancestor refs/heads/main "$last" && o update-ref refs/heads/main "$last" && echo "$last" > "$FAKE/merged-$3"
    [ -f "$FAKE/main-ci" ] && mv "$FAKE/main-ci" "$FAKE/ci-$last"; true ;;
  "pr view"*) if [ -f "$FAKE/merged-$3" ]; then echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE/merged-$3")\\"}}"; else echo '{"state":"OPEN"}'; fi ;;
esac
`, 0o755);
put(bin, "claude", `#!/bin/bash
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'
`, 0o755);
put(bin, "pmset", "#!/bin/sh\necho \"Now drawing from 'AC Power'\"\n", 0o755);
for (const f of ["caffeinate", "osascript"]) put(bin, f, "#!/bin/sh\nexit 0\n", 0o755);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const check = (name, conclusion) => `${JSON.stringify({ name, status: conclusion ? "completed" : "in_progress", conclusion, details_url: "https://github.com/o/r/actions/runs/1/job/55" })}\n`;
const PASS = check(VERIFY, "success") + check(SECRETS, "success") + check(BASE, "success");
const GOING = check(VERIFY, null) + check(SECRETS, "success");
const FAIL = check(VERIFY, "failure") + check(SECRETS, "success") + check(BASE, "success");

const PR_RULE = JSON.stringify({ required_pull_request_reviews: { required_approving_review_count: 0 }, required_status_checks: { contexts: [VERIFY, SECRETS] } });
const FAST_RULE = JSON.stringify({ allow_force_pushes: { enabled: false }, allow_deletions: { enabled: false } }); // what pmx-init sets with needPR false
const NO_RULE = '{"message":"Branch not protected","status":"404"} (HTTP 404)';
const NO_PLAN = '{"message":"Upgrade to GitHub Pro or make this repository public to enable this feature.","status":"403"} (HTTP 403)';
const NO_ACCESS = '{"message":"Resource not accessible by personal access token","status":"403"} (HTTP 403)';
// A fake GitHub's folder. rules, classic: what it answers, or { err } when it refuses.
function github({ rules = "[]", classic = { err: NO_RULE }, branch = "main", ci = PASS } = {}) {
  const fake = tmp("awp-github-");
  put(fake, "repo", JSON.stringify({ nameWithOwner: "o/r", defaultBranchRef: { name: branch } }));
  put(fake, "ci", ci);
  for (const [name, x] of Object.entries({ rules, classic })) put(fake, x.err ? `${name}.err` : name, x.err ?? x);
  process.env.FAKE = fake;
  return fake;
}

const FAST = { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false, autoMerge: true };
const JUDGED = { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true };
// A clone with a bare origin. jobs: the names of the jobs in main's workflow.
function project({ lang = "en", git = FAST, jobs = [VERIFY, SECRETS] } = {}) {
  const origin = path.join(tmp("awp-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tmp("awp-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  const config = JSON.stringify({ docsLanguage: lang, git });
  put(dir, "workflow.config.json", config);
  put(dir, ".gitignore", ".pmaster/\n");
  put(dir, ".github/workflows/ci.yml", `jobs:\n${jobs.map((name, i) => `  job${i}:\n    name: ${name}\n`).join("")}`);
  for (const [f, says] of [["verify", "verify: VERIFIED"], ["audit-run", ""], ["worktree-deps", ""]]) put(dir, `scripts/${f}`, `#!/bin/bash\necho "${says}"\n`, 0o755);
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  process.env.FAKE_ORIGIN = origin;
  return { dir, origin, g, lang, config };
}
// Somebody else's commit on origin's main.
function pushedByOther(origin, title) {
  const dir = path.join(tmp("awp-other-"), "o");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  put(dir, `other-${title.length}.txt`, title);
  g("add", "-A");
  g("-c", "user.name=o", "-c", "user.email=o@o", "-c", "commit.gpgsign=false", "commit", "-qm", title);
  g("push", "-q", "--no-verify", "origin", "HEAD:refs/heads/main");
  return g("rev-parse", "HEAD");
}

// ---------- the runner ----------

const RUN = "20261225-000000";
const newTask = (id, more = {}) => ({ id, title: `title of ${id}`, why: "", depends: [], status: "todo", shas: [], ...more });
const big = (s) => `${s}\n`.repeat(11); // more lines than a change that gets no reviewer
const quiet = async (step) => {
  const log = console.log;
  console.log = () => {};
  try {
    return await step();
  } finally {
    console.log = log;
  }
};
// play({ task, n, work, r }) is the n-th leader session of a task; work(files) commits them with the task's criteria.
function played(r, sessions, play) {
  r.leader = async (task, wt, prompt) => {
    const n = sessions.filter((s) => s.id === task.id).length + 1;
    sessions.push({ id: task.id, prompt });
    Object.assign(task, { leaderBlocked: null, sessionId: "s" });
    const work = (files = { [`${task.id}.js`]: big(task.id) }) => {
      put(wt, `product/features/${task.id}/acceptance.json`, JSON.stringify({ feature: task.id, items: [{ id: "a", description: "d", verify: "true" }] }));
      for (const [f, text] of Object.entries(files)) put(wt, f, text);
      gitIn(wt)("add", "-A");
      gitIn(wt)("commit", "-qm", `work on ${task.id}`);
      return gitIn(wt)("rev-parse", "HEAD");
    };
    if (n > 3) setStop(r.dir, "end of the test"); // no test needs more; never loop
    else play({ task, n, work, r });
    return { ok: true, text: "DONE" };
  };
}
// Ends a run that would never end by itself. Far above what a run takes (about 10 s), also on a busy computer.
const HUNG_MS = 5 * 60_000;
// A run that is going, with these tasks. verify, audit: what the frozen tools say.
function going(tasks, play = ({ work }) => work(), { git = FAST, jobs, ci, verify = "VERIFIED", audit = 0 } = {}) {
  const fake = github({ ci });
  const p = project({ git, jobs });
  const r = new Runner(p.dir, "resume");
  const runDir = r.p.runDir(RUN);
  const frozen = path.join(runDir, "frozen");
  put(frozen, "scripts/verify", `#!/bin/bash\necho "verify: ${verify}"\n`, 0o755);
  put(frozen, "scripts/audit-run", `#!/bin/bash\nexit ${audit}\n`, 0o755);
  put(frozen, "scripts/worktree-deps", "#!/bin/bash\nexit 0\n", 0o755);
  put(frozen, "workflow.config.json", p.config);
  const main = p.g("rev-parse", "HEAD");
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang: "en", tasks, merged: [], autoMerge: true, mainCi: "success", mainSha: main, mainAt: Date.now(), startMain: main, mainChecks: [VERIFY, SECRETS], repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  Object.assign(r, { run, runDir, approval: { by: "person", runId: RUN }, report() {} });
  const sessions = [];
  played(r, sessions, play);
  const x = { ...p, r, run, sessions, fake };
  x.has = (f) => existsSync(path.join(fake, f));
  x.says = (sha, text) => put(fake, `ci-${sha}`, text);
  x.go = async (step = () => r.pass()) => {
    const late = setTimeout(() => setStop(r.dir, "end of the test"), HUNG_MS);
    await quiet(step).finally(() => clearTimeout(late));
    return x;
  };
  return x;
}

test("no-ci-wait: what the frozen tools passed is merged while CI is going, not there yet, or not answering", async () => {
  for (const [name, set] of Object.entries({
    going: { ci: GOING },
    "not there yet": { ci: "" },
    "no answer": { silent: true },
  })) {
    const x = going([newTask("T-1")], ({ work }) => work(), { ci: set.ci });
    if (set.silent) put(x.fake, "gone-silent", "");
    await x.go();
    assert.equal(x.run.tasks[0].status, "merged", `${name}: ${x.run.tasks[0].heldReason ?? "still waiting"}`);
    assert.equal(x.sessions.length, 1, name);
  }
});

test("no-ci-wait: a frozen check that failed is not made good by CI", async () => {
  for (const set of [{ verify: "NOT VERIFIED" }, { audit: 1 }]) {
    const x = await going([newTask("T-1")], ({ n, work, r }) => (n > 1 ? setStop(r.dir, "end of the test") : work()), { ci: PASS, ...set }).go();
    assert.equal(x.run.merged.length, 0, JSON.stringify(set));
    assert.match(x.sessions[1].prompt, /frozen checks .* failed/);
  }
});

test("no-ci-wait: a check that failed already goes back to the leader, also while others go on", async () => {
  for (const [name, ci] of Object.entries({ ended: FAIL, "others go on": check(VERIFY, null) + check(SECRETS, "failure") })) {
    const x = await going([newTask("T-1")], ({ n, work, r }) => (n > 1 ? setStop(r.dir, "end of the test") : work()), { ci }).go();
    assert.equal(x.run.merged.length, 0, name);
    assert.match(x.sessions[1]?.prompt ?? "", /^CI is failure on[\s\S]*log of job 55: boom/, name);
  }
});

test("no-ci-wait: a failure that shows up only after the review is seen at the gate", async () => {
  const x = going([newTask("T-1")], ({ n, work, r }) => (n > 1 ? setStop(r.dir, "end of the test") : work()), { ci: GOING });
  const turn = x.r.turn.bind(x.r);
  x.r.turn = async (task) => { x.says(task.shas.at(-1), FAIL); return turn(task); };
  await x.go();
  assert.equal(x.run.merged.length, 0);
  assert.match(x.sessions[1]?.prompt ?? "", /^CI is failure on/);
});

test("no-ci-wait: a change that only CI judges still needs its CI", async () => {
  const head = "b".repeat(40);
  const facts = (state, more = {}) => ({
    approval: { by: "person", runId: "r" }, run: { id: "r" }, autoMerge: true, inScope: true, mainCi: "success", frozenHashOk: true, acceptanceApproved: { a: [1] }, acceptanceNow: { a: [1] },
    head, verifiedSha: head, headContainsMain: true, ci: { sha: head, state }, reviews: [{ sha: head, ok: true, reviewer: "bugs-1" }], need: 1, ...more,
  });
  const alone = { ciAlone: true, frozenVerify: "by CI", frozenAudit: "by CI" };
  const checked = { ciAlone: false, frozenVerify: "VERIFIED", frozenAudit: "PASS" };
  assert.deepEqual(gateReasons(facts("success", alone)), []);
  for (const state of ["failure", "pending", "none", "missing", "unknown", "timeout"]) assert.equal(gateReasons(facts(state, alone)).length, 1, `by CI alone: ${state}`);
  for (const state of ["pending", "none", "missing", "unknown", "timeout"]) assert.deepEqual(gateReasons(facts(state, checked)), [], `checked here: ${state}`);
  for (const state of ["failure", "failing", "stopped", undefined]) assert.equal(gateReasons(facts(state, checked)).length, 1, `checked here: ${state}`);
  assert.equal(gateReasons(facts("pending", { ...checked, ci: { sha: "a".repeat(40), state: "pending" } })).length, 1, "read for another commit");

  // The runner: it waits, and merges once CI passed.
  for (const [name, ci] of Object.entries({ "CI goes on": GOING, "the base branch's checks are not there yet": check(VERIFY, "success") + check(SECRETS, "success") })) {
    let sha;
    const x = going([newTask("T-1")], ({ work }) => (sha = work()), { git: JUDGED, jobs: [VERIFY, SECRETS, BASE], ci });
    // CI passes once the reviews are in and the runner asked about it 50 more times: by then it would have merged.
    const reviewed = () => readLines(path.join(x.r.runDir, "log.jsonl")).some((e) => e.event === "reviews");
    const asked = () => readFileSync(path.join(x.fake, "asked-ci"), "utf8").split("\n").filter((l) => l === sha).length;
    let waited = false;
    let from = null;
    const ciPasses = setInterval(() => {
      if (!reviewed()) return;
      from ??= asked();
      if (asked() < from + 50) return;
      clearInterval(ciPasses);
      waited = !x.has("merge-asked");
      x.says(sha, PASS);
    }, 20);
    await x.go().finally(() => {
      clearInterval(ciPasses);
      x.says(sha, PASS); // a runner that did not wait would go on asking for ever
    });
    assert.equal(x.run.tasks[0].status, "merged", `${name}: ${x.run.tasks[0].heldReason}`);
    assert.equal(waited, true, `nothing was merged: ${name}`);
  }
});

test("no-ci-wait: when GitHub's required checks refuse the merge, it is asked again after CI, and not held", async () => {
  const x = going([newTask("T-1")], undefined, { ci: GOING });
  put(x.fake, "required", "");
  put(x.fake, "ci-after", PASS);
  await x.go();
  assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
  assert.equal(readFileSync(path.join(x.fake, "merge-asked"), "utf8").trim().split("\n").length, 2);
  assert.equal(x.sessions.length, 1, "nothing for the leader to do");

  // CI fails meanwhile: the leader hears of it, nothing is merged.
  const failed = going([newTask("T-1")], ({ n, work, r }) => (n > 1 ? setStop(r.dir, "end of the test") : work()), { ci: GOING });
  put(failed.fake, "required", "");
  put(failed.fake, "ci-after", FAIL);
  await failed.go();
  assert.equal(failed.run.merged.length, 0);
  assert.match(failed.sessions[1]?.prompt ?? "", /^CI is failure on/);

  // Refused for another reason: CI passed and GitHub still says no. Held as before, never asked without end.
  const never = going([newTask("T-1")], undefined, { ci: GOING });
  for (const f of ["required", "always-refused"]) put(never.fake, f, "");
  put(never.fake, "ci-after", PASS);
  await never.go();
  assert.equal(never.run.tasks[0].status, "held");
  assert.match(never.run.tasks[0].heldReason, /merge refused: .*base branch policy/);
  assert.equal(never.run.tasks[0].mergeStarted, null, "known not to be merged");
});

test("no-ci-wait: main that moved while CI was waited for is taken in before the merge", async () => {
  const x = going([newTask("T-1")], undefined, { ci: GOING });
  const other = path.join(tmp("awp-meanwhile-"), "o");
  put(x.fake, "required", "");
  put(x.fake, "ci-after", PASS);
  put(x.fake, "meanwhile", `git clone -q "$FAKE_ORIGIN" "${other}" && cd "${other}" && echo x > meanwhile.txt && git add -A && git -c user.name=o -c user.email=o@o -c commit.gpgsign=false commit -qm meanwhile && git push -q origin HEAD:refs/heads/main\n`);
  await x.go();
  assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
  assert.equal(x.has("meanwhile"), false, "control: main moved");
  const files = gitIn(x.origin)("ls-tree", "--name-only", "main").split("\n");
  assert.ok(files.includes("meanwhile.txt") && files.includes("T-1.js"), files.join(" "));
});

test("busy-computer: a run whose steps are slow is not stopped by the test itself", async () => {
  const x = await going([newTask("T-1")], ({ work }) => {
    spawnSync("sleep", ["16"]);
    work();
  }).go();
  assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason ?? "stopped before the merge");
});

test("main-ci-by-name: main's CI has not passed while a named check goes on or is not there yet, and its failure gets a fix first", async () => {
  for (const [name, first] of Object.entries({ "goes on": GOING, "not there yet": check(SECRETS, "success") })) {
    const x = going([newTask("T-1"), newTask("T-2")], ({ task, n, work }) => {
      if (task.id === "T-2" && n === 1) {
        assert.equal(x.r.readMain(), "pending", name);
        x.says(x.run.mainSha, FAIL); // Verify ends after T-2 was begun
      }
      if (n === 1) work();
    });
    put(x.fake, "main-ci", first);
    await x.go();
    assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1", "MAIN-FIX-1", "T-2"], name);
  }
});

test("main-ci-by-name: a named check that does not run on main is told in the report and stops nothing", async () => {
  for (const [name, ci] of Object.entries({ "one is not there": check(SECRETS, "success"), "one was skipped": check(VERIFY, "skipped") + check(SECRETS, "success"), "none ran": "" })) {
    const x = going([newTask("T-1")]);
    x.r.watchMain(x.run.mainSha);
    x.run.mainAt -= 5 * 60_000; // checks take a moment to show up; that is over
    x.says(x.run.mainSha, ci);
    await x.go();
    assert.equal(x.run.tasks[0].status, "merged", `${name}: ${x.run.tasks[0].heldReason}`);
    assert.equal(isStopped(x.r.dir), false, name);
    for (const lang of LANGS) {
      const { body } = buildReport({ ...x.run, lang }, { repo: "o/r" });
      const part = problemIn(body, textOf(lang).report.notRun);
      assert.ok(part?.includes(VERIFY), `${name} ${lang}\n${body}`);
      assert.equal(part.includes(SECRETS), name === "none ran", `${name} ${lang}: only what did not run`);
    }
  }
  // It came after all, and failed: that counts.
  const x = going([]);
  x.r.watchMain(x.run.mainSha);
  x.run.mainAt -= 5 * 60_000;
  x.says(x.run.mainSha, check(SECRETS, "success"));
  assert.equal(await quiet(() => x.r.mainProblem()), false);
  x.says(x.run.mainSha, FAIL);
  assert.equal(await quiet(() => x.r.mainProblem()), true);
  assert.equal(x.run.mainCi, "failure");
  // Or it came, went on and passed: nothing is left to tell.
  x.r.watchMain(x.run.mainSha);
  x.run.mainAt -= 5 * 60_000;
  const seen = [check(SECRETS, "success"), GOING, PASS].map((ci) => (x.says(x.run.mainSha, ci), x.r.readMain()));
  assert.deepEqual(seen, ["not run", "pending", "success"]);
  assert.deepEqual(x.run.mainNotRun, {});
});

test("main-ci-by-name: what a review or CI finds goes to the leader also when the named checks do not run on main", async () => {
  const x = going([newTask("T-1")], ({ n, work, r }) => (n > 1 ? setStop(r.dir, "end of the test") : work()), { ci: FAIL });
  x.r.watchMain(x.run.mainSha);
  x.run.mainAt -= 5 * 60_000;
  x.says(x.run.mainSha, check(SECRETS, "success"));
  await x.go();
  assert.equal(x.run.mainCi, "not run", "control");
  assert.match(x.sessions[1]?.prompt ?? "", /^CI is failure on/);
});

test("main-ci-by-name: where main has none of the names, a job that shows up after the others passed still counts", async () => {
  const x = going([]);
  x.run.mainChecks = [];
  x.r.watchMain(x.run.mainSha);
  const seen = [check("Build", "success"), check("Build", "success") + check("E2E", null), check("Build", "success") + check("E2E", "failure")].map((ci) => (x.says(x.run.mainSha, ci), x.r.readMain()));
  assert.deepEqual(seen, ["success", "pending", "failure"]);

  // A fix that did not help stops the run, also when such a "success" came in between.
  x.run.mainFixed = true;
  x.r.watchMain(x.run.mainSha);
  x.says(x.run.mainSha, check("Build", "success"));
  assert.equal(x.r.readMain(), "success");
  x.says(x.run.mainSha, check("Build", "success") + check("E2E", "failure"));
  assert.equal(x.r.readMain(), "failure");
  assert.equal(await quiet(() => x.r.fixMain(-1)), null);
  assert.equal(isStopped(x.r.dir), true);
});

test("main-ci-by-name: a resumed run keeps the names it started with", async () => {
  github({ classic: PR_RULE });
  const p = project();
  const first = new Runner(p.dir, "run");
  writeJson(first.p.approval, { by: "person", words: "w", reviewers: "1", lang: "en", tasks: [newTask("T-1")] });
  played(first, [], ({ r }) => setStop(r.dir, "end of the test"));
  await quiet(() => first.start());
  assert.equal(first.run.status, "stopped", first.run.error);
  put(p.dir, ".github/workflows/ci.yml", "jobs:\n  a:\n    name: Build\n"); // merged meanwhile
  p.g("commit", "-qam", "no named checks");
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  writeJson(first.p.approval, { by: "person", runId: first.run.id, words: "w", resumedBy: "person", resumedAt: new Date().toISOString() });
  clearStop(first.dir);
  const second = new Runner(p.dir, "resume");
  played(second, [], ({ r }) => setStop(r.dir, "end of the test"));
  await quiet(() => second.start());
  assert.equal(second.run.id, first.run.id, second.run.error);
  assert.deepEqual(second.run.mainChecks, [VERIFY, SECRETS]);
});

// The hook of this repository, in a throwaway one with the config and the guard module.
function prePush(git, line, env = {}) {
  const dir = tmp("awp-push-");
  const g = gitIn(dir);
  g("init", "-q", "-b", "main");
  for (const c of ["a", "b"]) g("-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "commit", "-q", "--allow-empty", "-m", c);
  cpSync(path.join(repoRoot, "scripts", "lib"), path.join(dir, "scripts", "lib"), { recursive: true });
  put(dir, "workflow.config.json", JSON.stringify({ git }));
  put(dir, "scripts/check-secrets", "#!/bin/sh\nexit 0\n", 0o755); // the branch rule is under test
  return spawnSync("bash", [path.join(repoRoot, ".githooks", "pre-push")], { cwd: dir, input: line(g("rev-parse", "HEAD"), g("rev-parse", "HEAD~1")), encoding: "utf8", env: { ...process.env, ...env } });
}

test("no-rule-push: a session of autonomous work never pushes main or dev, whatever the git settings; a person still does", () => {
  const onto = (branch) => (now, before) => `HEAD ${now} refs/heads/${branch} ${before}\n`;
  for (const branch of ["main", "dev"]) {
    const git = { ...FAST, mergeInto: branch, autoCommit: true, autoPush: true };
    const session = prePush(git, onto(branch), { PMX_AUTO_RUN: RUN });
    assert.equal(session.status, 1, branch);
    assert.match(session.stderr, new RegExp(`push to ${branch} is blocked`));
    const person = prePush(git, onto(branch));
    assert.equal(person.status, 0, person.stderr);
  }
  assert.equal(prePush(FAST, onto("feat/x"), { PMX_AUTO_RUN: RUN }).status, 0, "another branch is not this rule's");
});

test("no-rule-push: the guard refuses the same pushes on its own", () => {
  const { dir } = project();
  const says = (command) => spawnSync(process.execPath, [path.join(repoRoot, "scripts", "lib", "guard.mjs")], {
    input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command }, cwd: dir }), encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PMX_AUTO_RUN: RUN, PMX_AUTO_ROLE: "leader" },
  });
  for (const c of ["git push origin main", "git push origin HEAD:main", "git push origin HEAD:refs/heads/dev"]) assert.equal(says(c).status, 2, c);
  assert.equal(says("git status").status, 0, "control");
});

// ---------- what the person is told before the start ----------

const itemsOf = (answers, set = {}) => {
  github(answers);
  const p = project(set);
  const items = readiness(p.dir, { platform: "linux" });
  const w = textOf(p.lang).check;
  const named = (name) => items.find((i) => i.name === name);
  return { ...p, items, w, pr: named(w.protection("main")[0]), ci: named(w.ciRequired("main")[0]), approvals: named(w.approvals[0]), text: readinessText(items, p.lang) };
};

test("no-rule-warns: no rule, a plan without rules and an unread answer are ? with their own words, in every language", () => {
  for (const lang of LANGS) {
    const cases = { none: {}, plan: { rules: { err: NO_PLAN }, classic: { err: NO_PLAN } }, unread: { rules: { err: NO_ACCESS }, classic: { err: NO_ACCESS } } };
    const fixes = Object.entries(cases).map(([name, answers]) => {
      const x = itemsOf(answers, { lang });
      for (const i of [x.pr, x.ci]) {
        assert.equal(i.ok, null, `${lang} ${name} ${i.name}`);
        assert.ok(x.text.includes(`? ${i.name} → ${i.fix}`), x.text);
      }
      assert.equal(x.approvals.ok, name === "unread" ? null : true, `${lang} ${name}: nobody knows whether an approval is needed`);
      return x.pr.fix;
    });
    assert.equal(new Set(fixes).size, 3, fixes.join("\n"));
    assert.match(fixes[2], /Resource not accessible by personal access token/, "what GitHub said");
    assert.doesNotMatch(fixes[1], /gh api/, "no command that cannot work");
  }
});

test("no-rule-warns: only what a rule leaves out is ?, and a rule found in one place is enough", () => {
  const states = (answers) => {
    const x = itemsOf(answers);
    return [x.pr.ok, x.ci.ok, x.approvals.ok];
  };
  assert.deepEqual(states({ classic: PR_RULE }), [true, true, true]);
  assert.deepEqual(states({ classic: FAST_RULE }), [null, null, true], "the rule of pmx-init without pull requests");
  assert.doesNotMatch(itemsOf({ classic: FAST_RULE }).pr.fix, /gh api/, "a command would replace the person's own rule");
  const byRules = JSON.stringify([{ type: "pull_request", parameters: { required_approving_review_count: 0 } }]);
  assert.deepEqual(states({ rules: byRules }), [true, null, true]);
  assert.deepEqual(states({ rules: byRules, classic: { err: NO_ACCESS } }), [true, null, null], "found in one, the other not read");
  assert.deepEqual(states({ rules: { err: NO_ACCESS }, classic: PR_RULE }), [true, true, null]);
  const unread = itemsOf({ classic: { err: NO_ACCESS } });
  assert.match(unread.pr.fix, /Resource not accessible/, "not found in the one that was read is not known");
  assert.deepEqual(states({ rules: "", classic: "" }), [null, null, null], "an empty answer is not known, and ends nothing");
  const strict = (n) => JSON.stringify({ required_pull_request_reviews: { required_approving_review_count: n } });
  assert.equal(itemsOf({ classic: strict(1) }).approvals.ok, false, "the AI cannot approve its own pull request");
  assert.equal(itemsOf({ rules: { err: NO_ACCESS }, classic: strict(1) }).approvals.ok, false);
});

test("no-rule-warns: the rules asked about are those of main, where the runner merges, whatever the default branch is", () => {
  const branches = () => new Set(readFileSync(path.join(process.env.FAKE, "asked-rules"), "utf8").trim().split("\n").map((l) => /branches\/([^/]+)/.exec(l)[1]));
  itemsOf({ branch: "dev", classic: PR_RULE });
  assert.deepEqual([...branches()], ["main"]);
  startScreen({ branch: "dev", classic: PR_RULE }, "en");
  assert.deepEqual([...branches()], ["main"]);
});

test("no-rule-warns: the command to paste sets pmx-init's rule, which keeps a person's own push to main when needPR is false", () => {
  const rule = (set) => {
    const { pr } = itemsOf({}, set);
    const found = /echo '(\{.*\})' \| gh api -X PUT 'repos\/o\/r\/branches\/main\/protection' --input -/.exec(pr.fix);
    assert.ok(found, pr.fix);
    return JSON.parse(found[1]);
  };
  const fast = rule({});
  assert.equal(fast.required_pull_request_reviews, null);
  assert.equal(fast.required_status_checks, null);
  assert.deepEqual([fast.allow_force_pushes, fast.allow_deletions], [false, false]);
  const team = rule({ git: JUDGED });
  assert.deepEqual(team.required_pull_request_reviews, { required_approving_review_count: 0 });
  assert.deepEqual(team.required_status_checks.contexts, [VERIFY, SECRETS]);
  assert.deepEqual(rule({ git: JUDGED, jobs: [SECRETS] }).required_status_checks.contexts, [SECRETS], "a check that main does not have would block every merge");
  assert.equal(rule({ git: JUDGED, jobs: ["Build"] }).required_status_checks, null);
});

test("no-rule-warns: a named check that main's CI does not have is ? with its name", () => {
  for (const lang of LANGS) {
    const x = itemsOf({ classic: PR_RULE }, { lang, jobs: [SECRETS] });
    const line = x.text.split("\n").find((l) => l.includes(VERIFY));
    assert.match(line ?? "", /^\? /, x.text);
    assert.ok(!line.includes(SECRETS), line);
    assert.ok(!itemsOf({ classic: PR_RULE }, { lang }).text.includes(VERIFY), "control: both are there");
    assert.ok(!itemsOf({ classic: PR_RULE }, { lang, jobs: [`"${VERIFY}"`, `'${SECRETS}'`] }).text.includes(VERIFY), "a name in quotes is the same name");
  }
});

test("no-rule-warns: check ends with 0 when nothing else is missing", () => {
  github({ rules: { err: NO_PLAN }, classic: { err: NO_PLAN } });
  const { dir } = project();
  const r = spawnSync(process.execPath, [path.join(repoRoot, "scripts", "lib", "auto", "main.mjs"), "check", "--root", dir], { encoding: "utf8", env: process.env });
  const missing = r.stdout.split("\n").filter((l) => l.startsWith("✗") && !l.startsWith(`✗ ${textOf("en").check.disk(0)[0]}`)); // this computer's disk may be full
  assert.deepEqual(missing, [], r.stdout);
  assert.equal(r.status, r.stdout.includes("✗") ? 1 : 0, r.stderr);
});

test("not-pushed-yet: a repository without a pushed branch gets one ✗ that says so, and no line about its rules", () => {
  for (const lang of LANGS) {
    const x = itemsOf({ branch: "" }, { lang });
    const failed = x.items.filter((i) => i.name === x.w.notPushed[0]);
    assert.deepEqual(failed.map((i) => i.ok), [false], x.text);
    assert.ok(x.text.includes(`✗ ${x.w.notPushed[0]} → ${x.w.notPushed[1]}`), x.text);
    for (const [i, name] of [[x.pr, "protection"], [x.ci, "required CI"], [x.approvals, "approvals"]]) assert.equal(i, undefined, `${lang} ${name}`);
    assert.equal(existsSync(path.join(process.env.FAKE, "asked-rules")), false, "GitHub is not asked about a branch that is not there");
  }
});

const ATTENDED = { PMX_AUTO_HOME: process.env.PMX_AUTO_HOME, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
function startScreen(answers, lang) {
  github(answers);
  const { dir } = project({ lang });
  const s = textOf(lang).start;
  assert.equal(onPrompt({ prompt: "/pmx-auto all", prompt_id: "p1", session_id: "s1" }, ATTENDED, dir), null);
  writeFileSync(path.join(dir, "TASKS.md"), "# Tasks\n\n## Planned\n\n## In Progress\n\n## Completed\n");
  const file = path.join(tmp("awp-tasks-"), "tasks.json");
  writeFileSync(file, JSON.stringify({ tasks: [{ id: "T-1", title: "Login", why: "w" }], reviewers: "1" }));
  const r = spawnSync(process.execPath, [path.join(repoRoot, "scripts", "lib", "auto", "main.mjs"), "prepare", "--tasks", file, "--root", dir], { encoding: "utf8", env: process.env });
  assert.equal(r.status, 0, r.stderr);
  const screen = r.stdout.slice(r.stdout.indexOf(`\n${s.question}\n`) + 1).trimEnd();
  const start = (shown) => onAnswer({ tool_name: "AskUserQuestion", prompt_id: "p1", session_id: "s1", cwd: dir, tool_input: { questions: [{ question: shown }] }, tool_response: { answers: { [shown]: s.start } } }, ATTENDED, dir);
  return { screen, start, approval: () => readJson(paths(stateDir(dir)).approval), line: screen.split("\n").find((l) => l.startsWith(s.notes("").trim())) };
}

test("no-rule-start-screen: starting without a rule, or without knowing, is said on the screen that the person answers", () => {
  for (const lang of LANGS) {
    const s = textOf(lang).start;
    const said = { none: startScreen({}, lang), plan: startScreen({ rules: { err: NO_PLAN }, classic: { err: NO_PLAN } }, lang), "a rule without pull requests": startScreen({ classic: FAST_RULE }, lang) };
    for (const [name, x] of Object.entries(said)) assert.ok(x.line?.includes(s.noRule), `${lang} ${name}\n${x.screen}`);
    const unread = startScreen({ rules: { err: NO_ACCESS }, classic: { err: NO_ACCESS } }, lang);
    assert.ok(unread.line?.includes(s.ruleUnread), unread.screen);
    assert.equal(startScreen({ classic: PR_RULE }, lang).line, undefined, `${lang}: main has its rule`);

    const { screen, line, start, approval } = said.none;
    start(screen.replace(`\n${line}`, ""));
    assert.equal(approval(), null, "without the line nothing starts");
    start(screen);
    assert.equal(approval()?.by, "person");
  }
});

// ---------- the report ----------

// A whole run as the person's start answer begins it, with the real start and end of the runner.
async function night(answers, lang, play, set = {}) {
  const fake = github(answers);
  const p = project({ lang, ...set });
  const r = new Runner(p.dir, "run");
  writeJson(r.p.approval, { by: "person", words: "w", reviewers: "1", lang, tasks: [newTask("T-1")] });
  const sessions = [];
  played(r, sessions, play);
  const late = setTimeout(() => setStop(r.dir, "end of the test"), HUNG_MS);
  await quiet(() => r.start()).finally(() => clearTimeout(late));
  const run = readJson(r.p.run);
  assert.equal(run.status, "done", run.error ?? run.stopReason);
  return { ...p, fake, run, body: buildReport(run, { repo: "o/r" }).body, events: readLines(path.join(r.p.runDir(run.id), "log.jsonl")) };
}

test("no-rule-report: a commit that the runner did not merge is in the report, by number and title", async () => {
  for (const lang of LANGS) {
    let other;
    const title = "straight to main, hello @someone `x`";
    const x = await night({}, lang, ({ task, n, work }) => {
      if (task.id === "T-1" && n === 1) other = pushedByOther(process.env.FAKE_ORIGIN, title);
      work();
    });
    assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1"]);
    const part = problemIn(x.body, textOf(lang).report.others);
    assert.ok(part?.includes(other.slice(0, 7)) && part.includes("straight to main, hello"), `${lang}\n${x.body}`);
    assert.match(part, /`[^`]*@someone[^`]*`/, "a title calls nobody on GitHub");
    assert.ok(!part.includes(x.run.merged[0].mergeCommit.slice(0, 7)), "the runner's own merge is not one of them");
  }
});

test("no-rule-report: a merge that GitHub never answered about is named beside them", () => {
  for (const lang of LANGS) {
    const run = { id: RUN, lang, status: "stopped", stopReason: "x", tasks: [newTask("T-1", { status: "working", pr: 7, mergeStarted: "a".repeat(40) })], merged: [], others: [{ sha: "b".repeat(40), title: "title of T-1 (#7)" }] };
    const said = problemIn(buildReport(run, { repo: "o/r" }).body, textOf(lang).report.others);
    assert.ok(said?.includes(textOf(lang).report.othersUnknown("#7")), said);
    run.tasks[0].mergeStarted = null;
    assert.ok(!buildReport(run, { repo: "o/r" }).body.includes(textOf(lang).report.othersUnknown("#7")), lang);
  }
});

test("no-rule-report: also a commit that came after the last merge", async () => {
  let other;
  const x = await night({}, "en", ({ work }) => {
    work();
    // The final check asks for main last; this one lands after that, while its reviewers read.
    put(bin, "claude", `#!/bin/bash\nif [[ "$PWD" == */final/* ]]; then [ -f "$FAKE/late" ] && sh "$FAKE/late" >&2 && rm "$FAKE/late"; fi\necho '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'\n`, 0o755);
    const dir = path.join(tmp("awp-late-"), "o");
    put(process.env.FAKE, "late", `git clone -q "$FAKE_ORIGIN" "${dir}" && cd "${dir}" && git -c user.name=o -c user.email=o@o -c commit.gpgsign=false commit -q --allow-empty -m "late one" && git push -q origin HEAD:refs/heads/main\n`);
    other = dir;
  });
  assert.ok(existsSync(other), "control: it was pushed");
  assert.ok(problemIn(x.body, textOf("en").report.others)?.includes("late one"), x.body);
});

test("no-rule-report: nothing is said when only the runner merged, and the log says how main is guarded and which checks count", async () => {
  const x = await night({ classic: PR_RULE }, "en", ({ work }) => work());
  assert.deepEqual(x.run.merged.map((m) => m.task), ["T-1"]);
  assert.ok(!x.body.includes(textOf("en").report.others), x.body);
  assert.deepEqual(x.events.filter((e) => e.event === "main-protection").map(({ rule, checks }) => ({ rule, checks })), [{ rule: "pull request", checks: [VERIFY, SECRETS] }]);
  const none = await night({}, "en", ({ work }) => work(), { jobs: [SECRETS] });
  assert.deepEqual(none.events.filter((e) => e.event === "main-protection").map(({ rule, checks }) => ({ rule, checks })), [{ rule: "none", checks: [SECRETS] }]);
  assert.deepEqual(none.run.mainChecks, [SECRETS], "fixed for the whole run");
});
