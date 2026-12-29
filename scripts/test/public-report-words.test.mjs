// public-report-words (T-123): what a public report must not hold, and a GitHub that does not answer. The words of git and
// gh and those of a leader name no folder of this computer in a public issue, what a leader wrote stays on this computer
// while a security finding may be open, and a gh that hangs is ended, so a person's stop is seen. The real runner works in
// temp repositories with a fake gh.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tmp("prw-home-"), PMX_AUTO_WORK: tmp("prw-work-"), PMX_AUTO_POLL_MS: "20", PMX_AUTO_ORIGIN_MS: "3000" });
const { Runner } = await import("../lib/auto/main.mjs");
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { buildReport } = await import("../lib/auto/report.mjs");
const { paths, setStop, stateDir, writeJson } = await import("../lib/auto/state.mjs");

const HANGS_S = 25; // how long a fake gh that does not answer takes, far above the limit of 3 s
const ENDS_MS = 20_000; // a step with two such calls has ended by then, also on a busy computer, but not without a limit
const CHECKS = ["Verify (scripts/verify)", "Scan secrets", "Verify (base checks)"];
const LOGIN = "https://user:SECRET@example.com/o/r";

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

// ---------- a fake GitHub ----------
// $FAKE/<command>.err: it fails with these words. $FAKE/<command>.hangs: it prints the text of that file and does not end,
// also not when asked to (SIGTERM),
// after running $FAKE/<command>.first. The body of the issue is kept in $FAKE/issue. A merged pull request is told as open
// for as many looks as $FAKE/late has lines, and a new one is not there yet for as many as $FAKE/unopened has.
const bin = tmp("prw-bin-");
put(bin, "gh", `#!/bin/bash
for last; do :; done
name="$1-$2"
[[ "$*" == *check-runs* ]] && name=check-runs
echo "$name" >> "$FAKE/calls"
[ -f "$FAKE/$name.first" ] && . "$FAKE/$name.first"
if [ -f "$FAKE/$name.err" ]; then cat "$FAKE/$name.err" >&2; exit 1; fi
if [ -f "$FAKE/$name.hangs" ]; then trap '' TERM; cat "$FAKE/$name.hangs"; exec sleep ${HANGS_S}; fi
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view --json visibility"*) echo PUBLIC ;;
  "issue list"*) if [ -f "$FAKE/issues" ]; then cat "$FAKE/issues"; else echo '[]'; fi ;;
  "issue create"*|"issue edit"*) cp "$last" "$FAKE/issue"; echo https://example.com/o/r/issues/1 ;;
  "pr create"*) echo https://example.com/o/r/pull/7 ;;
  "pr merge"*) merged ;;
  "pr view"*)
    if [ -s "$FAKE/unopened" ]; then sed -i.old 1d "$FAKE/unopened"; exit 1
    elif [ -s "$FAKE/late" ]; then sed -i.old 1d "$FAKE/late"; echo '{"state":"OPEN"}'
    elif [ -f "$FAKE/merged" ]; then echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE/merged")\\"}}"
    elif [ -f "$FAKE/no-pr" ]; then exit 1
    else echo '{"state":"OPEN","number":7,"url":"https://example.com/o/r/pull/7"}'; fi ;;
  *check-runs*) cat "$FAKE/ci" ;;
  */rules/branches/*) echo '[]' ;;
esac
`, 0o755);
// GitHub merges the pull request whose newest commit is the last argument.
const MERGES = 'git --git-dir="$FAKE_ORIGIN" update-ref refs/heads/main "$last"; echo "$last" > "$FAKE/merged"\n';
put(bin, "claude", `#!/bin/bash
cat > /dev/null
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'
`, 0o755);
for (const f of ["caffeinate", "osascript"]) put(bin, f, "#!/bin/sh\nexit 0\n", 0o755);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

// A run that is going, in a clone with a bare origin. github: the files of the fake one. ciJudges: main's CI checks a pull
// request alone, so the runner waits for it. leader: what a session of the leader comes to, after it committed its work.
function going({ github = {}, ciJudges = false, leader = { ok: true, text: "DONE" }, mode = "resume" } = {}) {
  const fake = tmp("prw-github-");
  put(fake, "ci", CHECKS.map((name) => `${JSON.stringify({ name, status: "completed", conclusion: "success" })}\n`).join(""));
  const origin = path.join(tmp("prw-origin-"), "client-origin.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tmp("prw-repo-"), "client-project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  const judged = { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true };
  const config = JSON.stringify({ docsLanguage: "en", git: ciJudges ? judged : { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false, autoMerge: true } });
  put(dir, "workflow.config.json", config);
  put(dir, ".gitignore", ".pmaster/\n");
  put(dir, ".github/workflows/ci.yml", `jobs:\n${CHECKS.map((name, i) => `  job${i}:\n    name: ${name}\n`).join("")}`);
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  Object.assign(process.env, { FAKE: fake, FAKE_ORIGIN: origin, FAKE_STOP: paths(stateDir(dir)).stop });
  for (const [f, text] of Object.entries(github)) put(fake, f, typeof text === "function" ? text({ dir, origin }) : text);
  if (!github["pr-merge.first"]) put(fake, "pr-merge.first", `merged() { ${MERGES} }\n`);

  const r = new Runner(dir, mode);
  const id = "20261229-000000";
  const runDir = r.p.runDir(id);
  const frozen = path.join(runDir, "frozen");
  put(frozen, "scripts/verify", '#!/bin/bash\necho "verify: VERIFIED"\n', 0o755);
  for (const f of ["audit-run", "worktree-deps", "check-secrets"]) put(frozen, `scripts/${f}`, "#!/bin/bash\n", 0o755);
  put(frozen, "workflow.config.json", config);
  const main = g("rev-parse", "HEAD");
  const task = { id: "T-1", title: "title of T-1", why: "", depends: [], status: "todo", shas: [] };
  const run = { id, status: "running", words: "w", reviewers: "1", lang: "en", tasks: [task], merged: [], autoMerge: true, mainCi: "success", mainSha: main, mainAt: Date.now(), startMain: main, startedAt: new Date().toISOString(), mainChecks: CHECKS, repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const approval = { by: "person", runId: id };
  writeJson(r.p.approval, approval);
  Object.assign(r, { run, runDir, approval });
  let sessions = 0;
  r.leader = async (t, wt) => {
    Object.assign(t, { leaderBlocked: null, sessionId: "s" });
    if (++sessions > 4) setStop(r.dir, "end of the test"); // never loop
    if (sessions === 1) {
      put(wt, "product/features/t/acceptance.json", JSON.stringify({ feature: "t", items: [{ id: "a", description: "d", verify: "true" }] }));
      put(wt, "t.js", "x\n".repeat(11));
      gitIn(wt)("add", "-A");
      gitIn(wt)("commit", "-qm", "work");
    }
    return typeof leader === "function" ? leader({ dir, wt }) : leader;
  };
  const x = { dir, origin, r, run, task, fake };
  x.log = () => readFileSync(path.join(runDir, "log.jsonl"), "utf8");
  x.calls = (name) => (existsSync(path.join(fake, "calls")) ? readFileSync(path.join(fake, "calls"), "utf8").split("\n").filter((c) => c === name).length : 0);
  // step: what the runner does. Returns how long it took.
  x.go = async (step = () => r.pass()) => {
    const said = console.log;
    console.log = () => {};
    const at = Date.now();
    try {
      await step();
    } finally {
      console.log = said;
    }
    return Date.now() - at;
  };
  return x;
}

// ---------- no folder of this computer in a public issue ----------

const LOCAL = /client-|prw-|SECRET|\/(Users|home|tmp|var|private)\//;
const failsIn = (words) => ({ dir }) => `${words}: '${dir}/.git' and ${LOGIN}\n`;

const HOLDS = {
  "a work folder that git cannot make": [{}, /^worktree: [\s\S]*Not a directory/, (x) => put(path.dirname(x.r.workDir("wt")), path.basename(x.r.workDir("wt")), "a file")],
  "a pull request that gh cannot open": [{ github: { "pr-create.err": failsIn("could not read"), "no-pr": "" } }, /^gh pr create failed: could not read/],
  "a merge that GitHub refuses": [{ github: { "pr-merge.err": failsIn("the base branch policy prohibits it") } }, /^merge refused: the base branch policy prohibits it/],
  "a session that cannot start": [{ leader: ({ dir }) => ({ ok: false, error: `cannot open ${dir}/x of ${LOGIN}` }) }, /^leader: cannot open/],
  "a record that origin does not take": [{}, /could not be written to origin.*no room in/, (x) => {
    // Only the record of the run is refused.
    put(x.origin, "hooks/pre-receive", `#!/bin/sh\nwhile read a b ref; do case "$ref" in refs/pmx-auto/*) echo "no room in ${x.origin} of ${LOGIN}" >&2; exit 1;; esac; done\n`, 0o755);
  }],
};
for (const [what, [how, reason, before = () => {}]] of Object.entries(HOLDS)) {
  test(`no-local-folder: ${what} holds the task with the reason, without the folders and the login in it`, async () => {
    const x = going(how);
    before(x);
    await x.go();
    assert.equal(x.task.status, "held", x.log().slice(-1500));
    assert.match(x.task.heldReason, reason);
    for (const said of [x.task.heldReason, ...(x.task.attempts ?? [])]) assert.doesNotMatch(said, LOCAL);
    const log = x.log();
    assert.match(log, /client-|prw-/, "the log on this computer keeps the words");
    assert.doesNotMatch(log, /SECRET/, "but not a login");
  });
}

test("no-local-folder: why a run failed and what a leader wrote name no folder in the public issue, and do in the report on this computer", async () => {
  const x = going({ mode: "run" });
  const other = path.join(x.r.workDir("wt", "T-9"), "client-file.js");
  const slug = x.dir.replace(/[^A-Za-z0-9]/g, "-"); // how Claude Code names its folder of a project
  Object.assign(x.task, {
    status: "held", noRetry: true, heldReason: "the leader stopped", blocks: [{ tool: "Write", path: "~/client-c/x.md", reason: "not here" }],
    leaderBlocked: `cannot write ${x.dir}/client-notes.md, (${other}), \`${os.homedir()}/client-a/b\` or ~/client-b/c, told in ~/.claude/projects/${slug}/x.jsonl; see https://github.com/o/r/pull/3 and type /pmx-auto T-1`,
  });
  x.r.pass = async () => { throw new Error(`ENOENT: no such file, open '${x.dir}/client-list'`); };
  await x.go(() => x.r.start(undefined, x.run));
  assert.equal(x.run.status, "failed", x.log().slice(-1500));
  const issue = readFileSync(path.join(x.fake, "issue"), "utf8");
  assert.match(issue, /ENOENT: no such file, open/);
  assert.doesNotMatch(issue, LOCAL);
  assert.ok(!issue.includes(os.homedir()));
  assert.match(issue, /Write …: not here/);
  assert.match(issue, /cannot write …, \(…\), `…` or …, told in ~\/\.claude\/projects\/…; see https:\/\/github\.com\/o\/r\/pull\/3 and type \/pmx-auto T-1/, "only the folders go");
  const day = readdirSync(path.join(x.dir, ".pmaster", "auto"))[0];
  const local = readFileSync(path.join(x.dir, ".pmaster", "auto", day, "report.md"), "utf8");
  assert.ok(local.includes(`${x.dir}/client-notes.md`) && local.includes(other) && local.includes(slug) && local.includes("~/client-c/x.md"), "the report on this computer has them");
});

// A public issue of a held task whose tool calls were refused with these words.
async function issueOf(x, words, more = {}) {
  Object.assign(x.task, { status: "held", heldReason: "the leader stopped", blocks: words.map((reason, i) => ({ tool: `W${i}`, reason })), ...more });
  await x.go(async () => x.r.report());
  return readFileSync(path.join(x.fake, "issue"), "utf8");
}

test("no-local-folder: the folder of the logs is told without the name of the person's folder", async () => {
  const x = going();
  const at = path.join(os.homedir(), ".pmaster");
  const kept = { head: "a".repeat(40), verify: "NOT VERIFIED", audit: "PASS", failed: [], dir: path.join(at, "auto", "client-project-5658913ba0", "runs", "1", "checks", "a") };
  const issue = await issueOf(x, ["see ~/.pmaster/auto-work/client-project-5658913ba0/1/wt/T-1"], { failedChecks: [kept] });
  assert.doesNotMatch(issue, LOCAL);
  assert.match(issue, /~\/\.pmaster\/auto\/…\/runs\/1\/checks\/a/);
  assert.match(issue, /~\/\.pmaster\/auto-work\/…\/1\/wt\/T-1/);
});

test("no-local-folder: a login in an address that a leader wrote is not in the public issue", async () => {
  const issue = await issueOf(going(), [`npm ci cannot read ${LOGIN}`], { leaderBlocked: `no answer from ${LOGIN}, try again` });
  assert.doesNotMatch(issue, /SECRET|user:/);
  assert.match(issue, /npm ci cannot read https:\/\/example\.com\/o\/r/);
  assert.match(issue, /no answer from https:\/\/example\.com\/o\/r, try again/);
});

test("no-local-folder: a path goes with all of its name, however it is written, and what is around it stays", async () => {
  const x = going();
  const home = os.homedir();
  put(x.dir, "client-my notes, old/client-a b.md", "x");
  const cases = [
    [`no ${home}/client-My Project/private-note`, "no …"], // not on this computer: names hold spaces
    [`no ~/client-My Project/private-note, so it stops`, "no …, so it stops"],
    [`no (${home}/client-My Project (old)/private-note)`, "no (…)"],
    [`no ${home}/client-My Project see https://github.com/o/r/pull/3`, "no … https://github.com/o/r/pull/3"],
    [`no ${home}/client-My Project /pmx-auto T-1`, "no … /pmx-auto T-1"],
    [`no ${x.dir}/client-my notes, old/client-a b.md is there`, "no … is there"], // on this computer: it is known where it ends
    [`no ${x.dir} is there`, "no … is there"],
    [`cc -I${home}/client-a/x`, "cc -I…"],
    [`vscode://file${home}/client-a/x`, "vscode://file…"],
    [`...${home}/client-a/x`, "...…"],
    ["no $HOME/client-a/x", "no …"],
    ["no ${HOME}/client-a/x", "no …"],
    [`no ${home.toUpperCase()}/client-a/x`, "no …"],
    [`https://github.com/o/r/blob/main/a.md and docs/a b.md`, "https://github.com/o/r/blob/main/a.md and docs/a b.md"],
  ];
  const issue = await issueOf(x, cases.map(([said]) => said));
  const blocked = issue.split("\n").find((l) => l.includes("W0"));
  cases.forEach(([said, shown], i) => assert.ok(blocked.includes(`W${i}: ${shown}${i + 1 < cases.length ? ` / W${i + 1}:` : ""}`), `${said}\n${blocked}`));
  assert.doesNotMatch(issue, /client-|private|Project/);
});

// ---------- the leader's words while a security finding may be open ----------

const LEADER_WORDS = ["LEADER-SUMMARY", "LEADER-DECISION", "LEADER-UNVERIFIED"];
// The reports of a merged task whose reviewers found this. open: the ids of the critical findings that nobody closed.
function merged(findings, open = []) {
  const x = going();
  const found = findings.map((f, i) => ({ id: `f${i}`, title: `TITLE-${i}`, detail: "d", ...f }));
  x.r.reviews["T-1"] = [{ perspective: "bugs", findings: found }];
  x.r.recordFindings(x.task, found.filter((f) => open.includes(f.id)));
  Object.assign(x.task, { status: "merged", pr: 7, summary: LEADER_WORDS[0], decisions: [{ what: LEADER_WORDS[1], why: "w" }], unverified: [LEADER_WORDS[2]] });
  const [shared, local] = [true, false].map((publicRepo) => buildReport({ ...x.run, status: "done" }, { repo: "o/r", publicRepo }).body);
  return { shared, local, shows: LEADER_WORDS.filter((w) => shared.includes(w)) };
}
const [CLOSED, MINOR, OTHER] = [{ severity: "critical", perspective: "security" }, { severity: "major", perspective: "security" }, { severity: "minor", perspective: "tests" }];

test("open-security-stays-local: nothing a leader wrote is public when a security finding that is not critical may be open", () => {
  for (const [what, findings, open] of [["one alone", [MINOR]], ["beside a closed critical one", [CLOSED, MINOR]], ["beside another kind", [OTHER, MINOR]], ["an open critical one", [CLOSED], ["f0"]]]) {
    const { shared, local, shows } = merged(findings, open);
    assert.deepEqual(shows, [], what);
    for (const w of LEADER_WORDS) assert.ok(local.includes(w), `${what}: ${w} is in the report on this computer`);
    assert.match(shared, /T-1: 1 decision.*on your computer/, `${what}: the issue says where the decisions are`);
    assert.match(shared, /title of T-1/, what);
  }
});

test("open-security-stays-local: the words are public as before when every security finding was closed, or none was one", () => {
  for (const findings of [[CLOSED], [OTHER], [CLOSED, OTHER], []]) assert.deepEqual(merged(findings).shows, LEADER_WORDS, JSON.stringify(findings));
});

// ---------- a GitHub that does not answer ----------

const TYPED = 'echo "2026-12-29T00:00:00Z typed by a person" > "$FAKE_STOP"\n';

test("gh-ends: a person's stop is seen while GitHub does not answer about CI", async () => {
  const x = going({ ciJudges: true, github: { "check-runs.first": TYPED, "check-runs.hangs": "" } });
  const took = await x.go();
  assert.ok(x.calls("check-runs") >= 1, "control: CI was asked about");
  assert.ok(took < ENDS_MS, `${took} ms`);
  assert.notEqual(x.task.status, "merged");
});

test("gh-ends: a report that GitHub does not take ends too, and the log says why", async () => {
  const x = going({ github: { "issue-create.hangs": "" } });
  const took = await x.go(async () => x.r.report());
  assert.ok(took < ENDS_MS, `${took} ms`);
  assert.match(x.log(), /report-problem.*no answer after 3s/);
});

test("gh-ends: an issue that GitHub made without answering is found again, and no second one is made", async () => {
  const x = going({ github: { "issue-create.hangs": "" } });
  await x.go(async () => x.r.report());
  const day = readdirSync(path.join(x.dir, ".pmaster", "auto"))[0];
  const body = readFileSync(path.join(x.dir, ".pmaster", "auto", day, `issue-${x.run.id}.md`), "utf8");
  put(x.fake, "issues", JSON.stringify([{ number: 3, url: "https://example.com/o/r/issues/3", body: "another" }, { number: 4, url: "https://example.com/o/r/issues/4", body }]));
  await x.go(async () => x.r.report());
  assert.deepEqual([x.run.issueNumber, x.run.issue], [4, "https://example.com/o/r/issues/4"]);
  assert.deepEqual([x.calls("issue-create"), x.calls("issue-edit")], [1, 1]);
});

test("gh-ends: an issue that is not there yet is waited for, and only one that never came is made again", async () => {
  const x = going({ github: { "issue-create.hangs": "" } });
  await x.go(async () => x.r.report());
  await x.go(async () => x.r.report());
  assert.deepEqual([x.calls("issue-create"), x.calls("issue-list")], [1, 1], "GitHub may still make it");
  assert.match(x.log(), /report-problem.*not there yet/);
  rmSync(path.join(x.fake, "issue-create.hangs"));
  x.run.issueAsked -= 60 * 60_000;
  await x.go(async () => x.r.report());
  assert.equal(x.calls("issue-create"), 2);
  assert.equal(x.run.issueNumber, 1);
});

test("gh-ends: a pull request that GitHub opens after the time is up is taken, and one that never comes is not called failed", async () => {
  const late = going({ github: { "pr-create.hangs": "", unopened: "x\nx\n" } });
  await late.go();
  assert.equal(late.task.status, "merged", late.task.heldReason ?? late.log().slice(-1500));
  const never = going({ github: { "pr-create.hangs": "", "no-pr": "" } });
  await never.go();
  assert.equal(never.task.status, "held");
  assert.match(never.task.heldReason, /^pull request not confirmed: .*no answer after 3s/);
});

test("gh-ends: a merge that GitHub did without answering in time is a merge", async () => {
  const x = going({ github: { "pr-merge.first": MERGES, "pr-merge.hangs": "", late: "x\nx\nx\n" } });
  await x.go();
  assert.equal(x.task.status, "merged", x.task.heldReason ?? x.log().slice(-1500));
  assert.equal(x.run.merged.length, 1, "the runner's own merge");
});

test("gh-ends: a merge without an answer whose pull request stays open is held, and not called refused", async () => {
  const x = going({ github: { "pr-merge.first": "", "pr-merge.hangs": "" } });
  await x.go();
  assert.equal(x.task.status, "held", x.log().slice(-1500));
  assert.match(x.task.heldReason, /no answer after 3s/);
  assert.doesNotMatch(x.task.heldReason, /refused/);
});

test("gh-ends: a stop during a merge without an answer leaves the task to the resume, which looks whether it was merged", async () => {
  const x = going({ github: { "pr-merge.first": TYPED, "pr-merge.hangs": "" } });
  const took = await x.go();
  assert.ok(took < ENDS_MS + 10_000, `${took} ms`);
  assert.equal(x.task.status, "working", x.task.heldReason);
  assert.equal(x.task.mergeStarted, x.task.shas.at(-1));
});

test("gh-ends: half an answer is no answer", async () => {
  const x = going({ github: { "pr-view.hangs": '{"state":"MER' } });
  Object.assign(x.task, { pr: 7, status: "working" });
  let noticed;
  const took = await x.go(async () => { noticed = x.r.noticeEarlyMerge(x.task); });
  assert.equal(noticed, false);
  assert.ok(took < ENDS_MS, `${took} ms`);
});
