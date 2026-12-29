// report-gaps (T-080): the morning report says what failed: the tests that failed in CI, what the final audit-run found, and
// the tasks a stopped run left; and it says once how to undo a merge. The real runner loop runs in temp repositories with a
// fake gh (CI states per commit, and evidence per CI run), claude and frozen tools.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import "./fast-poll.mjs";
import * as ci from "../lib/auto/ci.mjs";
import { hashDir } from "../lib/auto/freeze.mjs";
import { Runner } from "../lib/auto/main.mjs";
import { keepHolds } from "../lib/auto/record.mjs";
import { buildReport, publish } from "../lib/auto/report.mjs";
import { setStop } from "../lib/auto/state.mjs";
import { textOf } from "../lib/auto/text.mjs";
import { formatEvent } from "../lib/auto/watch.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") && k !== "PMX_AUTO_POLL_MS") delete process.env[k];

const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
const put = (dir, file, text) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
};
process.env.PMX_AUTO_HOME = tempDir("rg-home-");
process.env.PMX_AUTO_WORK = tempDir("rg-work-");
const bin = tempDir("rg-bin-");
// $FAKE_LOGS/evidence/<CI run>/<artifact>/ is what CI uploaded; a file <artifact>.size beside it changes the size GitHub tells.
exe(path.join(bin, "gh"), `#!/bin/bash
echo "$*" >> "$FAKE_LOGS/gh"
for last; do :; done
case "$*" in
  "pr create"*) echo x >> "$FAKE_LOGS/prs"; echo "https://example.com/o/r/pull/$(grep -c x "$FAKE_LOGS/prs")" ;;
  "run view"*) echo "log of the job: boom" ;;
  "run download"*)
    while [ $# -gt 0 ]; do case "$1" in download) run="$2" ;; -n) name="$2" ;; -D) dir="$2" ;; esac; shift; done
    [ -f "$FAKE_LOGS/no-download" ] && { mkdir -p "$dir"; echo half > "$dir/half"; echo "error downloading" >&2; exit 1; }
    mkdir -p "$dir" && cp -R "$FAKE_LOGS/evidence/$run/$name/." "$dir/" ;;
  *actions/runs/*/artifacts*)
    run=$(sed -E 's#.*actions/runs/([0-9]+)/.*#\\1#' <<< "$*")
    for d in "$FAKE_LOGS/evidence/$run"/*/; do
      [ -d "$d" ] || continue
      name=$(basename "$d"); size=1000
      [ -f "$FAKE_LOGS/evidence/$run/$name.size" ] && size=$(cat "$FAKE_LOGS/evidence/$run/$name.size")
      echo "{\\"name\\":\\"$name\\",\\"size_in_bytes\\":$size,\\"expired\\":false}"
    done ;;
  *check-runs*)
    sha=$(sed -E 's#.*commits/([0-9a-f]+)/.*#\\1#' <<< "$*")
    if [ -f "$FAKE_LOGS/ci-$sha" ]; then cat "$FAKE_LOGS/ci-$sha"; else cat "$FAKE_LOGS/ci"; fi ;;
  *commits/*/status*) sha=$(sed -E 's#.*commits/([0-9a-f]+)/.*#\\1#' <<< "$*"); cat "$FAKE_LOGS/status-$sha" 2>/dev/null ;;
  "pr merge"*) git -C "$FAKE_REPO" push -q origin "$last:refs/heads/main" && echo "$last" > "$FAKE_LOGS/merged-$3" ;;
  "pr view"*) [ -f "$FAKE_LOGS/merged-$3" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE_LOGS/merged-$3")\\"}}" ;;
esac
exit 0
`);
exe(path.join(bin, "claude"), `#!/bin/bash
[ -f "$FAKE_LOGS/no-reviewers" ] && exit 1
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'
`);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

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
const CONFIG = JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } });
const newTask = (id, more = {}) => ({ id, title: `task ${id}`, why: "", depends: [], status: "todo", shas: [], ...more });
const VERIFY = "Verify (scripts/verify)";
const BASE = "Verify (base checks)";
const check = (name, conclusion, run) => JSON.stringify({ name, status: "completed", conclusion, details_url: `https://github.com/o/r/actions/runs/${run}/job/55` });
const FAILS = (run) => `${check(VERIFY, "failure", run)}\n${check(BASE, "failure", run)}\n`;
const PASS = `${check(VERIFY, "success", 1)}\n${check(BASE, "success", 1)}\n`;

// play(ctx) is one leader session: ctx.work(text) commits a change with the task's criteria and returns the commit. main has
// the job that runs the base branch's scripts, so CI alone judges the tasks; the frozen tools run only in the final check. job: another name for that job, and they judge.
function runnerFor(tasks, play, { job = BASE } = {}) {
  const origin = path.join(tempDir("rg-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tempDir("rg-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  put(dir, "workflow.config.json", CONFIG);
  put(dir, ".gitignore", ".pmaster/\n");
  put(dir, ".github/workflows/ci.yml", `jobs:\n  base:\n    name: ${job}\n`);
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  const logs = tempDir("rg-logs-");
  Object.assign(process.env, { FAKE_LOGS: logs, FAKE_REPO: dir });
  writeFileSync(path.join(logs, "ci"), PASS);
  const frozen = path.join(tempDir("rg-frozen-"), "frozen");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\n[ -f "${logs}/verify-fails" ] && { echo "verify: NOT VERIFIED"; exit 1; }\necho "verify: VERIFIED"\n`);
  exe(path.join(frozen, "scripts", "audit-run"), `#!/bin/bash\n[ -f "${logs}/audit" ] || exit 0\ncat "${logs}/audit"\nexit 1\n`);
  exe(path.join(frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  exe(path.join(frozen, "scripts", "worktree-deps"), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(frozen, "workflow.config.json"), CONFIG);
  const main = g("rev-parse", "HEAD");
  const run = { id: "20261229-000000", status: "running", words: "w", reviewers: "1", lang: "en", startedAt: "2026-12-29T00:00:00Z", tasks, merged: [], autoMerge: true, mainCi: "success", mainSha: main, mainAt: Date.now(), startMain: main, repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const r = new Runner(dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id }, report() {} });
  mkdirSync(r.runDir, { recursive: true });
  const sessions = [];
  r.leader = async (task, wt, prompt) => {
    const n = sessions.filter((s) => s.id === task.id).length + 1;
    sessions.push({ id: task.id, prompt });
    const work = (text) => {
      put(wt, `product/features/${task.id}/acceptance.json`, JSON.stringify({ feature: task.id, items: [{ id: "a", description: "d", verify: "true" }] }));
      put(wt, `${task.id}.js`, `${text}\n`.repeat(11)); // more lines than a change that gets no reviewer
      gitIn(wt)("add", "-A");
      gitIn(wt)("commit", "-qm", "work");
      return gitIn(wt)("rev-parse", "HEAD");
    };
    Object.assign(task, { leaderBlocked: null, sessionId: "s" });
    if (n > 4) setStop(r.dir, "end of the test"); // no test needs more; never loop
    else play({ task, n, work, r });
    return { ok: true, text: "DONE" };
  };
  const events = () => readFileSync(path.join(r.runDir, "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const read = (n) => (existsSync(path.join(logs, n)) ? readFileSync(path.join(logs, n), "utf8") : "");
  return { r, run, logs, sessions, events, read, ci: (sha, text) => writeFileSync(path.join(logs, `ci-${sha}`), text) };
}
const stopNow = (r) => setStop(r.dir, "end of the test");
// What CI of this run uploaded: its result.json names the failed checks.
const upload = (logs, run, artifact, failed, at = "_run/x") => put(path.join(logs, "evidence", String(run), artifact), `${at}/result.json`, JSON.stringify({ verdict: "NOT VERIFIED", failed }));
const failedCheck = (name, ...tests) => ({ name, status: "fail", tests });

const between = (body, from, to) => body.split(`\n${from}\n`)[1].split(`\n${to}\n`)[0];
const problemsOf = (body) => between(body, "## Problems", "## Task details");
const detailsOf = (body, id) => body.split("<details>").slice(1).find((d) => d.includes(` ${id} `)) ?? "";
const inCode = (text) => [...text.matchAll(/`([^`]*)`/g)].map((m) => m[1]);
const reportOf = (run, status, opts = {}) => buildReport({ ...run, status, endedAt: "2026-12-29T05:00:00Z" }, { repo: "o/r", publicRepo: true, final: run.final ?? null, ...opts });
const textOfFile = (dir, name) => readFileSync(readdirSync(dir, { recursive: true }).map((f) => path.join(dir, f)).find((f) => name.test(f)), "utf8");
const lineWith = (text, part) => text.split("\n").find((l) => l.includes(part)) ?? assert.fail(`no line with ${part} in:\n${text}`);
const link = (run) => `https://github.com/o/r/actions/runs/${run}`;

// ---------- the tests that failed in CI ----------

// A task whose CI fails on its first commit (CI run 71), and what its leader does then.
async function ciFailed(next, prepare = (logs) => {
  upload(logs, 71, "verify-evidence", [failedCheck("root-test", "adds two", "shared one")]);
  upload(logs, 71, "verify-evidence-base", [failedCheck("root-test", "shared one", "divides")]);
  upload(logs, 71, "verify-evidence-base", [failedCheck("api-test", "answers")], "sub/.pmaster/evidence/_run/y");
}) {
  const x = runnerFor([newTask("T-1")], ({ n, work, r }) => {
    if (n > 1) return next({ n, work, r, x });
    x.ci(work("first"), FAILS(71));
  });
  prepare(x.logs);
  await quiet(() => x.r.task(x.run.tasks[0]));
  return x;
}

test("ci-names: a stopped, a held and a merged task name the tests that failed in CI, with a link to that CI run", async () => {
  const stopped = await ciFailed(({ r }) => stopNow(r));
  const held = await ciFailed(({ n, work, x }) => {
    x.ci(work(`try ${n}`), FAILS(70 + n));
    upload(x.logs, 70 + n, "verify-evidence", [failedCheck("root-test", `try ${n} fails`)]);
  });
  const merged = await ciFailed(({ work }) => work("fixed"));
  assert.deepEqual([stopped, held, merged].map((x) => x.run.tasks[0].status), ["working", "held", "merged"], held.run.tasks[0].heldReason);

  for (const text of [problemsOf(reportOf(stopped.run, "stopped").body), detailsOf(reportOf(merged.run, "done").body, "T-1")]) {
    const line = lineWith(text, link(71));
    assert.deepEqual(inCode(line).filter((c) => c !== "fail"), ["root-test", "adds two", "shared one", "divides", "api-test", "answers"], "each check once, with the tests of both");
  }
  const last = lineWith(problemsOf(reportOf(held.run, "done").body), link(73));
  assert.ok(inCode(last).includes("root-test") && inCode(last).includes("try 3 fails"), last);
});

test("ci-names: only the CI run that the checks of the failed commit point to is asked for evidence", async () => {
  const x = await ciFailed(({ r }) => stopNow(r), (logs) => {
    upload(logs, 71, "verify-evidence", [failedCheck("root-test", "the right one")]);
    upload(logs, 70, "verify-evidence", [failedCheck("root-test", "of another commit")]);
  });
  const { body } = reportOf(x.run, "stopped");
  assert.ok(inCode(body).includes("the right one"), body);
  assert.equal(body.includes("of another commit"), false);
  assert.deepEqual([...new Set(x.read("gh").match(/actions\/runs\/\d+|run download \d+/g))].sort(), ["actions/runs/71", "run download 71"]);
});

const FETCHED = async () => ciFailed(({ r }) => stopNow(r));
const NOT_FETCHED = {
  "no evidence": () => {},
  "the download fails": (logs) => {
    upload(logs, 71, "verify-evidence", [failedCheck("root-test", "never read")]);
    writeFileSync(path.join(logs, "no-download"), "");
  },
  "too large": (logs) => {
    upload(logs, 71, "verify-evidence", [failedCheck("root-test", "never read")]);
    writeFileSync(path.join(logs, "evidence", "71", "verify-evidence.size"), String(1024 ** 3));
  },
  "a broken result": (logs) => put(path.join(logs, "evidence", "71", "verify-evidence"), "_run/x/result.json", "{ half"),
  "a result with a test that is no text": (logs) => upload(logs, 71, "verify-evidence", [{ name: "root-test", status: "fail", tests: [{ toString: null, valueOf: null }] }]),
  "a result with tests that are no list": (logs) => upload(logs, 71, "verify-evidence", [{ name: "root-test", status: "fail", tests: "never read" }]),
};
const sameText = (text) => text.replace(/[0-9a-f]{7,40}/g, "#");

test("ci-names-missing: without the evidence the report names the failed GitHub checks and says so, and the task goes on the same", async () => {
  const fetched = await FETCHED();
  const evidenceLeft = () => readdirSync(os.tmpdir()).filter((f) => f.startsWith("pmx-ci-"));
  assert.deepEqual(evidenceLeft(), [], "nothing is left after a read");
  for (const [why, prepare] of Object.entries(NOT_FETCHED)) {
    const x = await ciFailed(({ r }) => stopNow(r), prepare);
    const line = lineWith(problemsOf(reportOf(x.run, "stopped").body), link(71));
    assert.ok(inCode(line).includes(VERIFY) && inCode(line).includes("failure"), `${why}: ${line}`);
    assert.match(line, /test names could not be fetched/, why);
    assert.equal(line.includes("never read"), false, why);
    assert.equal(sameText(x.sessions[1].prompt), sameText(fetched.sessions[1].prompt), `${why}: the leader hears the same`);
    assert.equal(x.run.tasks[0].status, fetched.run.tasks[0].status, why);
    assert.deepEqual(evidenceLeft(), [], why);
    if (why === "too large") assert.equal(x.read("gh").includes("run download"), false, "it is not even downloaded");
  }
});

test("ci-names-missing: names from one of two failed checks are kept, and the report says that the others are missing", async () => {
  const x = await ciFailed(({ r }) => stopNow(r), (logs) => upload(logs, 71, "verify-evidence", [failedCheck("root-test", "adds two")]));
  const line = lineWith(problemsOf(reportOf(x.run, "stopped").body), link(71));
  assert.deepEqual(inCode(line), ["root-test", "fail", "adds two", BASE, "failure"]);
  assert.match(line, /test names could not be fetched/);
});

test("ci-names-missing: evidence that names no failed check, and a failure without a CI run, still tell what failed and where", async () => {
  const other = await ciFailed(({ r }) => stopNow(r), (logs) => ["verify-evidence", "verify-evidence-base"].forEach((name) => upload(logs, 71, name, [])));
  const line = lineWith(problemsOf(reportOf(other.run, "stopped").body), link(71));
  assert.deepEqual(inCode(line), [VERIFY, "failure", BASE, "failure"]);
  assert.doesNotMatch(line, /could not be fetched/, "there were no names");

  const x = runnerFor([newTask("T-1", { status: "held", heldReason: "CI failure" })], () => {});
  const [app, status] = ["1", "2"].map((c) => c.repeat(40));
  x.ci(app, `${JSON.stringify({ name: "another app", status: "completed", conclusion: "failure", details_url: "https://ci.example/actions/runs/99/job/1" })}\n`);
  x.ci(status, "");
  writeFileSync(path.join(x.logs, `status-${status}`), ["failure", "error", "success"].map((state) => JSON.stringify({ context: `old way ${state}`, state })).join("\n"));
  for (const sha of [app, status]) x.r.noteCi(x.run.tasks[0], sha, "failure");
  const { body } = reportOf(x.run, "done");
  assert.doesNotMatch(body, /ci\.example|runs\/99/);
  assert.ok([app, status].every((sha) => body.includes(`https://github.com/o/r/commit/${sha}/checks`)), body);
  assert.deepEqual(inCode(lineWith(body, status)), ["old way failure", "failure", "old way error", "error"], "a commit status is told by its name and result");
});

test("ci-names-missing: a GitHub that does not answer is not asked again", () => {
  const asked = [];
  const gh = (cwd, ...args) => {
    asked.push(args.join(" "));
    if (args.join(" ").includes("check-runs")) return { ok: true, out: FAILS(71), err: "" };
    return args.join(" ").includes("/status") ? { ok: true, out: "", err: "" } : CUT;
  };
  const told = ci.ciFailure(gh, os.tmpdir(), "o/r", "a".repeat(40));
  assert.equal(asked.length, 3, asked.join("\n"));
  assert.deepEqual([told.unread, told.runs.map((r) => [r.run, r.failed.map((f) => f.name)])], [true, [[71, [VERIFY, BASE]]]]);
});

const CUT = { ok: false, out: "", err: "no answer after 60s", cut: true };
test("ci-names-missing: when GitHub does not say which checks failed, the report says so, and the next look at that commit asks again", () => {
  const x = runnerFor([newTask("T-1", { status: "held", heldReason: "CI failure" })], () => {});
  const [task] = x.run.tasks;
  const sha = "a".repeat(40);
  const asked = [];
  const told = ci.ciFailure((cwd, ...args) => (asked.push(args), CUT), os.tmpdir(), "o/r", sha);
  assert.equal(asked.length, 1, "no second question");
  assert.deepEqual([told.unread, told.problem], [true, CUT.err]);

  const { problem, ...kept } = told;
  task.ciFailures = [kept];
  const line = lineWith(reportOf(x.run, "done").body, `commit/${sha}/checks`);
  assert.match(line, /could not be fetched/);
  x.ci(sha, FAILS(71));
  upload(x.logs, 71, "verify-evidence", [failedCheck("root-test", "adds two")]);
  x.r.noteCi(task, sha, "failure");
  assert.equal(task.ciFailures.length, 1);
  assert.ok(inCode(lineWith(reportOf(x.run, "done").body, link(71))).includes("adds two"));
});

test("ci-names: a failure seen while CI still ran says so, and gets the test names once CI has ended", () => {
  const x = runnerFor([newTask("T-1", { status: "held", heldReason: "CI failure" })], () => {});
  const [task] = x.run.tasks;
  const sha = "a".repeat(40);
  const going = (name) => JSON.stringify({ name, status: "in_progress", conclusion: null, details_url: `${link(71)}/job/56` });
  const part = check("Script tests (1/4)", "failure", 71);
  x.ci(sha, [part, going(VERIFY), going(BASE)].join("\n"));
  x.r.noteCi(task, sha, "failing");
  const early = lineWith(reportOf(x.run, "done").body, link(71));
  assert.deepEqual(inCode(early), ["Script tests (1/4)", "failure"]);
  assert.match(early, /before CI had ended/);

  x.ci(sha, `${part}\n${FAILS(71)}`);
  for (const name of ["verify-evidence", "verify-evidence-base"]) upload(x.logs, 71, name, [failedCheck("root-test", "adds two")]);
  x.r.noteCi(task, sha, "failure");
  assert.equal(task.ciFailures.length, 1, "one record of a commit");
  const line = lineWith(reportOf(x.run, "done").body, link(71));
  assert.deepEqual(inCode(line), ["root-test", "fail", "adds two", "Script tests (1/4)", "failure"]);
  assert.doesNotMatch(line, /before CI had ended/);

  const asked = x.read("gh");
  x.r.noteCi(task, sha, "failure");
  assert.equal(x.read("gh"), asked, "one that is complete is not asked for again");
});

test("ci-names: checks that failed in different CI runs each stand with the link of their own run", () => {
  const x = runnerFor([newTask("T-1", { status: "held", heldReason: "CI failure" })], () => {});
  const sha = "a".repeat(40);
  x.ci(sha, [check(VERIFY, "failure", 71), check(BASE, "failure", 72), check("deploy preview", "failure", 73)].join("\n"));
  upload(x.logs, 71, "verify-evidence", [failedCheck("root-test", "of 71")]);
  upload(x.logs, 72, "verify-evidence-base", [failedCheck("root-test", "of 72")]);
  x.r.noteCi(x.run.tasks[0], sha, "failure");
  const parts = lineWith(reportOf(x.run, "done").body, link(71)).split(/(?<=\/actions\/runs\/\d+\))/);
  assert.deepEqual(parts.filter((t) => t.includes("/runs/")).map((t) => [t.match(/runs\/(\d+)/)[1], inCode(t)]), [
    ["71", ["root-test", "fail", "of 71"]], ["72", ["root-test", "fail", "of 72"]], ["73", ["deploy preview", "failure"]],
  ]);
});

test("ci-names-missing: what can be read beside a broken result is kept, with the GitHub check and the note", async () => {
  const x = await ciFailed(({ r }) => stopNow(r), (logs) => {
    upload(logs, 71, "verify-evidence", [failedCheck("root-test", "adds two")]);
    put(path.join(logs, "evidence", "71", "verify-evidence"), "sub/x/result.json", "{ half");
    upload(logs, 71, "verify-evidence-base", []);
  });
  const line = lineWith(problemsOf(reportOf(x.run, "stopped").body), link(71));
  assert.deepEqual(inCode(line), ["root-test", "fail", "adds two", VERIFY, "failure", BASE, "failure"]);
  assert.match(line, /could not be fetched/);
});

test("ci-names-missing: evidence with very many entries is read in a moment", () => {
  const x = runnerFor([newTask("T-1", { status: "held", heldReason: "CI failure" })], () => {});
  const sha = "a".repeat(40);
  x.ci(sha, FAILS(71));
  const many = Array.from({ length: 20_000 }, (_, i) => failedCheck("n", `${i}`));
  for (let i = 0; i < 8; i++) upload(x.logs, 71, "verify-evidence", many, `_run/${i}`);
  const from = Date.now();
  x.r.noteCi(x.run.tasks[0], sha, "failure");
  assert.ok(Date.now() - from < 5000, `${Date.now() - from} ms`);
  assert.ok(inCode(lineWith(reportOf(x.run, "done").body, link(71))).includes("n"));
});

test("ci-names-public: names from CI are one short line of code, and stay out of a public issue when the run was given security details", async () => {
  const x = await ciFailed(({ r }) => stopNow(r), (logs) => upload(logs, 71, "verify-evidence", [failedCheck("root-test", `calls @someone\nin <b>\`bold\`</b> ${"long ".repeat(60)}`)]));
  const line = lineWith(problemsOf(reportOf(x.run, "stopped").body), link(71));
  assert.ok(line.includes("@someone in <b>'bold'</b>"), line);
  assert.doesNotMatch(line.replace(/`[^`]*`/g, ""), /[`<@]/, "every name is in a code span");
  assert.ok(inCode(line).every((c) => c.length <= 160), line);
  x.run.tasks[0].toldSecurity = true;
  assert.equal(reportOf(x.run, "stopped").body.includes("@someone"), false);
  assert.ok(reportOf(x.run, "stopped", { publicRepo: false }).body.includes("@someone"), "the report on this computer has it");
});

test("ci-names-public: a name that looks like a secret takes the names out of the issue, not the whole issue", async () => {
  const token = `ghp_${"x7Kq9Lm2Np4Rs6Tv"}${"8Wy0Zb1Cd3Ef5Gh7Jk9M"}`;
  const x = await ciFailed(({ r }) => stopNow(r), (logs) => upload(logs, 71, "verify-evidence", [failedCheck("root-test", `refuses ${token}`)]));
  const dir = tempDir("rg-secret-");
  publish(dir, { ...x.run, status: "stopped" }, { repo: "o/r", publicRepo: true, final: null });
  const [local, issue] = [/report\.md$/, /issue-[^/]*\.md$/].map((re) => textOfFile(dir, re));
  assert.ok(local.includes(token), "control: the report on this computer has it");
  assert.equal(issue.includes(token), false);
  assert.ok(problemsOf(issue).includes(link(71)), issue);
});

test("ci-names-public: a link in the evidence is not followed", async () => {
  const outside = path.join(tempDir("rg-outside-"), "result.json");
  writeFileSync(outside, JSON.stringify({ failed: [failedCheck("OUTSIDE", "OUTSIDE")] }));
  const x = await ciFailed(({ r }) => stopNow(r), (logs) => {
    const dir = path.join(logs, "evidence", "71", "verify-evidence", "_run", "x");
    mkdirSync(dir, { recursive: true });
    symlinkSync(outside, path.join(dir, "result.json"));
  });
  const { body } = reportOf(x.run, "stopped");
  assert.equal(body.includes("OUTSIDE"), false);
  assert.match(lineWith(problemsOf(body), link(71)), /test names could not be fetched/);
});

test("ci-names-public: only the newest of several failures has names, and six are kept", async () => {
  const x = runnerFor([newTask("T-1", { status: "held", heldReason: "CI failure" })], () => {});
  const [task] = x.run.tasks;
  for (let i = 1; i <= 7; i++) {
    const sha = String(i).repeat(40);
    x.ci(sha, FAILS(70 + i));
    upload(x.logs, 70 + i, "verify-evidence", [failedCheck("root-test", `failure ${i}`)]);
    x.r.noteCi(task, sha, "failure");
  }
  const { body } = reportOf(x.run, "done");
  assert.deepEqual(body.match(/actions\/runs\/\d+/g), [72, 73, 74, 75, 76, 77].map((n) => `actions/runs/${n}`));
  assert.deepEqual(body.match(/failure \d/g), ["failure 7"]);
  assert.ok(lineWith(body, link(72)).includes("2222222"), "an earlier one still names its commit");
});

test("ci-names-kept: a failure that a later commit fixed is told as passed later", async () => {
  const x = await ciFailed(({ work }) => work("fixed"));
  assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
  assert.match(lineWith(detailsOf(reportOf(x.run, "done").body, "T-1"), link(71)), /passed later/);
  const still = await FETCHED();
  assert.doesNotMatch(lineWith(problemsOf(reportOf(still.run, "stopped").body), link(71)), /passed later/);
});

test("ci-names-kept: it is told as passed later too when only the last look before the merge saw CI pass", async () => {
  let second = null;
  const x = runnerFor([newTask("T-1")], ({ n, work }) => {
    const sha = work(`try ${n}`);
    if (n > 1) second = sha;
    x.ci(sha, n > 1 ? `${JSON.stringify({ name: VERIFY, status: "in_progress", conclusion: null })}\n` : FAILS(71));
  }, { job: "another job" }); // the frozen tools judge, and CI is read once more right before the merge
  const seen = [];
  const { ciOn } = x.r;
  x.r.ciOn = function (sha, ...needed) {
    const state = ciOn.call(this, sha, ...needed);
    if (sha !== second) return state;
    seen.push(state);
    x.ci(sha, PASS); // it ends after the first look
    return state;
  };
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
  assert.deepEqual(seen.slice(0, 2), ["pending", "success"], "control");
  assert.match(lineWith(detailsOf(reportOf(x.run, "done").body, "T-1"), link(71)), /passed later/);
});

test("ci-names-kept: a resume takes the CI failures of a hold over, in the shape the runner writes", async () => {
  const { run: { tasks: [task] } } = await FETCHED();
  const run = { id: "r1", lang: "en", startedAt: "2026-12-29T00:00:00Z", tasks: [] };
  const hold = { ...task, status: "held", heldReason: "CI failure" };
  keepHolds(run, { tasks: [hold, { ...hold, id: "T-2", ciFailures: [null, { head: 5, runs: "x" }, { head: 5, runs: [null, { run: "javascript:alert(1)", failed: [{ name: {}, tests: "x" }], more: "y", extra: "EXTRA" }], extra: "EXTRA" }] }] });
  const { body } = reportOf(run, "stopped");
  const line = lineWith(body, link(71));
  assert.ok(["root-test", "adds two"].every((name) => inCode(line).includes(name)), line);
  assert.doesNotMatch(body, /javascript:|EXTRA|\[object/);
});

// ---------- the final check's audit-run ----------

const AUDIT = "audit-run: root ., base x, merge-base 1234567\nfail  removed-assertions  sum.test.mjs: 2 assertion(s) removed (2 removed, 0 added)\naudit-run: FAIL (1 finding(s))\n";
// A run whose only task is merged, then the final check. play: the leader of a task that fixes it.
async function finalOf(before, play = () => assert.fail("no fix task")) {
  const x = runnerFor([newTask("T-1")], (ctx) => (ctx.task.id === "T-1" ? ctx.work("made") : play({ ...ctx, x })));
  await quiet(async () => {
    await x.r.task(x.run.tasks[0]);
    assert.equal(x.run.tasks[0].status, "merged", x.run.tasks[0].heldReason);
    before(x);
    await x.r.finalCheck();
  });
  return { ...x, body: reportOf(x.run, "done").body };
}
const auditFails = (x, text = AUDIT) => writeFileSync(path.join(x.logs, "audit"), text);

test("final-audit: a final audit-run that fails makes the run not complete, says what it found and how to look, and starts no fix", async () => {
  const x = await finalOf((it) => auditFails(it));
  assert.deepEqual(x.run.tasks.map((t) => t.id), ["T-1"]);
  assert.match(x.body, /Status: not complete: the final check failed/);
  const problem = problemsOf(x.body);
  assert.ok(inCode(problem).some((c) => c.includes("sum.test.mjs: 2 assertion(s) removed")), problem);
  assert.ok(problem.includes(`scripts/audit-run . --base ${x.run.startMain}`), problem);
  assert.match(x.body.split("\n## Final check\n")[1], /✗ audit-run \(FAIL/);
  assert.match(formatEvent(x.events().findLast((e) => e.event === "final-check"), {}, "en"), /audit FAIL/);
});

test("final-audit: an audit-run that could not run is told with what it said", async () => {
  const x = await finalOf((it) => auditFails(it, "audit-run: cannot read sum.test.mjs. Nothing was audited.\n"));
  assert.match(x.body, /Status: not complete: the final check failed/);
  assert.ok(inCode(problemsOf(x.body)).some((c) => c.includes("Nothing was audited")), x.body);
});

test("final-audit: what it found follows the public rules of a failed check's names", async () => {
  const found = Array.from({ length: 12 }, (_, i) => `fail  empty-check  ${i}.test.mjs: expect(<b>@someone</b>) ${"long ".repeat(60)}`);
  const x = await finalOf((it) => auditFails(it, `${found.join("\n")}\n`));
  assert.equal(x.run.final.failedCheck.failed[0].tests.length, 10);
  const problem = problemsOf(x.body);
  const line = lineWith(problem, "0.test.mjs");
  assert.doesNotMatch(line.replace(/`[^`]*`/g, ""), /[<@]/, "in a code span");
  assert.ok(inCode(line).every((c) => c.length <= 160), line);
  assert.match(line, /\+\d+ more tests/);
  x.run.tasks[0].toldSecurity = true;
  assert.equal(reportOf(x.run, "done").body.includes("0.test.mjs"), false);
  assert.ok(reportOf(x.run, "done", { publicRepo: false }).body.includes("0.test.mjs"));
});

test("final-audit: it stays failed after the fix of another problem, whose leader is told not to put the assertions back", async () => {
  const x = await finalOf((it) => {
    auditFails(it);
    writeFileSync(path.join(it.logs, "verify-fails"), "");
  }, ({ work, x: it }) => {
    rmSync(path.join(it.logs, "verify-fails"));
    work("fixed");
  });
  const fix = x.run.tasks.find((t) => t.id === "FINAL-FIX");
  assert.equal(fix?.status, "merged", fix?.heldReason);
  assert.match(x.sessions.find((s) => s.id === "FINAL-FIX").prompt, /do not put .*back because of audit-run/i);
  assert.equal(x.run.final.verify, "VERIFIED");
  assert.match(x.body, /Status: not complete: the final check failed/);
  assert.match(x.body.split("\n## Final check\n")[1], /✗ audit-run \(FAIL/);
});

test("final-audit: with too few reviewers it is told too, and one that passes leaves the run complete", async () => {
  const few = await finalOf((x) => {
    auditFails(x);
    writeFileSync(path.join(x.logs, "no-reviewers"), "");
  });
  assert.match(few.run.final.failed, /answered.*audit-run/);
  const passed = await finalOf(() => {});
  assert.match(passed.body, /Status: complete/);
  assert.match(passed.body.split("\n## Final check\n")[1], /✓ audit-run \(PASS\)/);
});

// ---------- what a stopped run left ----------

const LEFT = [
  { id: "T-1", title: "merged one", status: "merged", pr: 1 },
  { id: "T-2", title: "begun one", status: "working", pr: 2, shas: ["a"] },
  { id: "T-3", title: "waits for main", status: "todo", shas: ["b"] },
  { id: "T-4", title: "never begun", status: "todo", shas: [] },
  { id: "T-5", title: "nor this", status: "todo", shas: [] },
];
const ranFor = (tasks, more = {}) => ({ id: "r1", lang: "en", startedAt: "2026-12-29T00:00:00Z", stopReason: "stop", error: "e", tasks, ...more });
const entriesOf = (body) => problemsOf(body).split("### ").slice(1);

test("unfinished-told: a run that ended early names each begun task, and the others together", () => {
  for (const status of ["stopped", "failed"]) {
    const { title, body } = reportOf(ranFor(LEFT), status);
    const entries = entriesOf(body);
    const begun = entries.filter((e) => /T-[23]/.test(e));
    assert.equal(begun.length, 2, body);
    for (const e of begun) assert.match(e, /\/pmx-auto resume/);
    assert.ok(begun[0].includes("begun one") && begun[0].includes("https://github.com/o/r/pull/2"), begun[0]);
    const [rest, ...more] = entries.filter((e) => /T-[45]/.test(e));
    assert.equal(more.length, 0, "one entry for all of them");
    assert.ok(["T-4 never begun", "T-5 nor this", "/pmx-auto resume"].every((s) => rest.includes(s)), rest);
    assert.doesNotMatch(title, /failed/);
    assert.match(body, /failed 0|0 failed/i);
    assert.equal(entries.some((e) => e.includes("merged one")), false);
  }
  assert.equal(/T-[2345]/.test(problemsOf(reportOf(ranFor(LEFT), "running").body)), false, "still at work");
  assert.match(problemsOf(reportOf(ranFor(LEFT.slice(0, 1)), "done").body), /No problems/);
});

test("unfinished-told: a task that may be in main already is not told as missing there", () => {
  const maybe = { id: "T-2", title: "t", status: "working", pr: 2, shas: ["a"], mergeStarted: "a" };
  const early = { id: "T-2", title: "t", status: "working", pr: null, shas: ["a"], mergedEarly: [{ pr: 7, sha: "a" }] };
  const entry = (t) => entriesOf(reportOf(ranFor([t]), "stopped").body).find((e) => e.includes("the run ended before")) ?? "";
  assert.match(entry({ ...maybe, mergeStarted: null }), /not in main yet/, "control");
  assert.match(entry({ ...early, mergedEarly: [{ pr: 7, sha: "a", base: "dev" }] }), /not in main yet/, "it was merged into another branch");
  assert.match(entry({ ...early, mergedEarly: [{ pr: 6, sha: "a" }, { pr: 7, sha: "b", base: "dev" }] }), /check .*pull\/6\b/);
  for (const [t, pr] of [[maybe, 2], [early, 7]]) {
    assert.doesNotMatch(entry(t), /not in main yet/);
    assert.match(entry(t), new RegExp(`check .*pull/${pr}\\b`));
  }
});

// ---------- how to undo ----------

const mergedTask = (n, more = {}) => ({ id: `T-${n}`, title: `task ${n}`, status: "merged", pr: n, ...more });
const guides = (body) => body.split("\n").filter((l) => l.includes("Do not allow bypassing the above settings"));

test("undo-once: the guide stands once at the end, and only a task with several pull requests has a line of its own", () => {
  for (const lang of ["ko", "en", "zh"]) {
    const several = mergedTask(3, { mergedEarly: [{ pr: 2, sha: "a" }] });
    const { body } = reportOf(ranFor([mergedTask(1), mergedTask(4), several], { lang, final: { verify: "VERIFIED", ci: "success", reviewers: 1, criticals: 0, failed: null } }), "done");
    assert.equal(guides(body).length, 1, lang);
    assert.ok(body.indexOf(guides(body)[0]) > body.indexOf(textOf(lang).report.final), "after the final check");
    const order = body.split("\n").filter((l) => l.includes("[#3](https://github.com/o/r/pull/3), [#2](https://github.com/o/r/pull/2)"));
    assert.equal(order.length, 1, "which one to undo first");
    assert.equal(guides(reportOf(ranFor([{ ...LEFT[1] }], { lang }), "stopped").body).length, 0, "nothing was merged");
    const early = (e) => guides(reportOf(ranFor([{ id: "T-9", title: "t", status: "held", heldReason: "x", mergedEarly: [{ pr: 9, sha: "a", ...e }] }], { lang }), "done").body).length;
    assert.deepEqual([early({}), early({ base: "dev" })], [1, 0], "one that a person merged first counts, unless it went elsewhere");
  }
});

test("undo-once: an issue that is cut keeps the guide, outside a folded part", () => {
  const dir = tempDir("rg-issue-");
  const files = Array.from({ length: 40 }, (_, i) => ({ file: `${"deep/".repeat(60)}${i}.js`, added: 1, removed: 0 }));
  const run = { ...ranFor(Array.from({ length: 5 }, (_, i) => mergedTask(i + 1, { files, mergeCommit: "abc" }))), status: "done", endedAt: "2026-12-29T05:00:00Z" };
  publish(dir, run, { repo: "o/r", publicRepo: false, final: null });
  const issue = textOfFile(dir, /issue-[^/]*\.md$/);
  assert.match(issue, /Cut because it is long/, "control: it is too long");
  assert.ok(issue.length < 65_536, "GitHub takes it");
  assert.equal(guides(issue).length, 1);
  const before = issue.slice(0, issue.indexOf(guides(issue)[0]));
  assert.equal(before.split("<details>").length, before.split("</details>").length, "no fold is open there");
});
