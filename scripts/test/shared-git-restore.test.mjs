// shared-git-restore (T-129): git settings that change in the .git all leaders share are put back, and the run goes on. The
// real runner runs in temp repositories with fake gh, claude and frozen tools; the fake gh merges for real into the origin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_(AUTO_|NAME_SUFFIX$)|GIT_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
const plain = { ...process.env };
Object.assign(process.env, { PMX_AUTO_HOME: tmp("sgr-home-"), PMX_AUTO_WORK: tmp("sgr-work-"), PMX_AUTO_POLL_MS: "20" });
const { Runner } = await import("../lib/auto/main.mjs");
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { buildReport } = await import("../lib/auto/report.mjs");
const { SharedGit } = await import("../lib/auto/shared-git.mjs");
const { clearStop, readLines, setStop, writeJson } = await import("../lib/auto/state.mjs");
const { textOf } = await import("../lib/auto/text.mjs");

const LANGS = ["ko", "en", "zh"];
const RUN = "20261225-000000";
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

const checks = ["Verify", "Verify (base checks)"].map((name) => `${JSON.stringify({ name, status: "completed", conclusion: "success", details_url: "https://github.com/o/r/actions/runs/1/job/55" })}\n`).join("");
const bin = tmp("sgr-bin-");
exe(path.join(bin, "gh"), `#!/bin/bash
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  "pr create"*) echo x >> "$FAKE_LOGS/prs"; echo "https://example.com/o/r/pull/$(grep -c x "$FAKE_LOGS/prs")" ;;
  *check-runs*) printf '%s' "$FAKE_CHECKS" ;;
  "pr merge"*)
    o() { git --git-dir="$FAKE_ORIGIN" "$@"; }
    o merge-base --is-ancestor refs/heads/main "$last" && o update-ref refs/heads/main "$last" && echo "$last" > "$FAKE_LOGS/merged-$3" ;;
  "pr view"*) [ -f "$FAKE_LOGS/merged-$3" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE_LOGS/merged-$3")\\"}}" ;;
esac
exit 0
`);
// For the fake claude and the frozen tools. common: the .git that all share. seen <name> waits for a mark that another
// session makes, back until the setting pmx.test is gone. person changes a setting of the person's repository.
const HELPERS = `
common=$(git rev-parse --path-format=absolute --git-common-dir)
mark() { touch "$FAKE_LOGS/$1"; }
seen() { for i in $(seq 1000); do [ -e "$FAKE_LOGS/$1" ] && return; sleep 0.02; done; }
back() { for i in $(seq 500); do [ -z "$(git -C "$PERSON" config pmx.test)" ] && mark "back-$id" && return; sleep 0.02; done; }
person() { git -C "$PERSON" config "$@"; mark changed; }
`;
// As a leader it runs $FAKE_LEADER ($id: its task), which may set `says`. Anyone else runs $FAKE_REVIEWER, finds nothing.
exe(path.join(bin, "claude"), `#!/bin/bash
id=$(basename "$PWD"); says=DONE
${HELPERS}
if [ "$PMX_AUTO_ROLE" = leader ]; then
  work() { mkdir -p "product/features/$id"; echo '{"feature":"f","items":[{"id":"a","description":"d","verify":"true"}]}' > "product/features/$id/acceptance.json"; seq 20 > "$id.txt"; git add -A; git commit -qm work; }
  echo "$id" >> "$FAKE_LOGS/leaders"
  eval "$FAKE_LEADER" >&2
  printf '{"type":"result","subtype":"success","is_error":false,"session_id":"s","result":"%s"}\\n' "$says"
  exit
fi
eval "$FAKE_REVIEWER" >&2
echo '{"type":"result","subtype":"success","is_error":false,"result":"seen","structured_output":{"findings":[],"resolved":[]}}'
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
Object.assign(process.env, { PATH: `${bin}${path.delimiter}${process.env.PATH}`, FAKE_CHECKS: checks });

const CONFIG = (lang) => JSON.stringify({ docsLanguage: lang, git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } });
function project({ lang = "en", judged = true, settings = [] } = {}) {
  const origin = path.join(tmp("sgr-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tmp("sgr-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  put(dir, "workflow.config.json", CONFIG(lang));
  put(dir, ".gitignore", ".pmaster/\n");
  put(dir, ".github/workflows/ci.yml", `jobs:\n  a:\n    name: Verify${judged ? " (base checks)" : ""}\n`);
  put(dir, "kept/a.txt", "a\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  for (const [k, v] of settings) g("config", "--add", k, v);
  return { dir, origin, g, lang, common: path.join(dir, ".git"), settings: () => g("config", "--local", "--list", "-z").split("\0").sort() };
}

const newTask = (id, beside) => ({ id, title: `title of ${id}`, why: "", depends: [], status: "todo", shas: [], ...(beside && { beside }) });
const apart = (...ids) => ids.map((id) => newTask(id, ids.filter((x) => x !== id)));

// The real runner with these tasks. leader, reviewer, verify and deps: the shell that each of them runs.
function runnerFor(p, tasks, { leader = "work", reviewer = "", verify = "", deps = "" } = {}) {
  const logs = tmp("sgr-logs-");
  Object.assign(process.env, { FAKE_LOGS: logs, FAKE_ORIGIN: p.origin, PERSON: p.dir, FAKE_LEADER: leader, FAKE_REVIEWER: reviewer });
  const r = new Runner(p.dir, "resume");
  const runDir = r.p.runDir(RUN);
  const frozen = path.join(runDir, "frozen");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\n${HELPERS}\n${verify}\necho "verify: VERIFIED"\n`);
  exe(path.join(frozen, "scripts", "audit-run"), "#!/bin/bash\nexit 0\n");
  exe(path.join(frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  exe(path.join(frozen, "scripts", "worktree-deps"), `#!/bin/bash\n${HELPERS}\n${deps}\nexit 0\n`);
  writeFileSync(path.join(frozen, "workflow.config.json"), CONFIG(p.lang));
  const main = p.g("rev-parse", "HEAD");
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang: p.lang, parallel: 2, tasks, merged: [], autoMerge: true, mainCi: "success", mainSha: main, mainAt: Date.now(), startMain: main, repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  Object.assign(r, { run, runDir, approval: { by: "person", runId: RUN }, report() {} });
  const x = { p, r, run, logs, runDir };
  x.task = (id) => run.tasks.find((t) => t.id === id);
  x.has = (n) => existsSync(path.join(logs, n));
  x.events = (event) => readLines(path.join(runDir, "log.jsonl")).filter((e) => e.event === event);
  x.stop = () => (existsSync(r.p.stop) ? readFileSync(r.p.stop, "utf8") : "");
  x.states = () => Object.fromEntries(run.tasks.map((t) => [t.id, t.status]));
  x.go = async () => (await quiet(() => r.pass()), x);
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
// The run as a person resumes it, with the real start and end of the runner.
async function resumed(x, leader = "work") {
  process.env.FAKE_LEADER = leader;
  writeJson(x.r.p.approval, { by: "person", runId: RUN, words: "w", resumedBy: "person", resumedAt: new Date().toISOString() });
  clearStop(x.r.dir);
  const r = new Runner(x.p.dir, "resume");
  await quiet(() => r.start());
  return r.run;
}
const wentOn = (x, ...ids) => {
  assert.equal(x.stop(), "", "the run goes on");
  assert.deepEqual(x.states(), Object.fromEntries(ids.map((id) => [id, "merged"])), x.run.tasks.map((t) => t.heldReason).join("; "));
};
const hasTest = (p) => p.settings().some((s) => s.startsWith("pmx.test\n"));
const BOTH = 'mark "in-$id"; seen in-T-1; seen in-T-2;';

// ---------- put back ----------

const MANY = [["pmx.keep", "a"], ["pmx.gone", "here"], ["pmx.many", "one"], ["pmx.many", "two\nlines"], ["pmx.many", "three"], ["url.https://a.b/c.insteadOf", "x:"]];
const CHANGE = "git config pmx.test x; git config pmx.keep b; git config --unset pmx.gone; git config --unset pmx.many one; git config --add url.https://a.b/c.insteadOf y:;";

test("put-back: settings that a leader adds, changes and removes are as before when its step ends, and both tasks are merged", async () => {
  const p = project({ settings: MANY });
  const before = p.settings();
  const x = await runnerFor(p, apart("T-1", "T-2"), { leader: `${BOTH} if [ $id = T-1 ]; then ${CHANGE} mark changed; else seen changed; back; fi; work` }).go();
  assert.ok(x.has("back-T-2"), "while the other leader is still at work");
  assert.deepEqual(p.settings(), before);
  wentOn(x, "T-1", "T-2");
});

test("put-back: also when one leader is at work", async () => {
  const p = project({ settings: MANY });
  const before = p.settings();
  const x = await runnerFor(p, [newTask("T-1")], { leader: `${CHANGE} work` }).go();
  assert.deepEqual(p.settings(), before);
  wentOn(x, "T-1");
});

test("put-back: what an install, the frozen checks or a reviewer changes beside a leader is put back when that step ends", async () => {
  const change = 'seen in-T-1; [ -e "$FAKE_LOGS/changed" ] || person pmx.test x';
  const cases = {
    install: { deps: `case "$PWD" in */wt/T-2) ${change};; esac` },
    checks: { verify: change, judged: false },
    reviewer: { reviewer: change },
  };
  for (const [name, { judged, ...opts }] of Object.entries(cases)) {
    const p = project({ judged });
    const before = p.settings();
    const x = await runnerFor(p, apart("T-1", "T-2"), { ...opts, leader: "if [ $id = T-1 ]; then mark in-T-1; seen changed; back; fi; work" }).go();
    assert.ok(x.has("changed") && x.has("back-T-1"), `${name}: put back while the leader beside it is still at work`);
    assert.deepEqual(p.settings(), before, name);
    wentOn(x, "T-1", "T-2");
  }
});

test("put-back: a change that is found right before a merge is put back, and the merge goes on", async () => {
  const p = project();
  const x = runnerFor(p, apart("T-1", "T-2"), { leader: "if [ $id = T-1 ]; then mark in-T-1; seen changed; back; else seen in-T-1; fi; work" });
  const merge = x.r.merge.bind(x.r);
  let first;
  x.r.merge = async (task, head) => {
    if (first) return merge(task, head);
    first = task.id;
    p.g("config", "pmx.test", "x");
    writeFileSync(path.join(x.logs, "changed"), "");
    await merge(task, head);
    assert.equal(task.status, "merged", "in the same try");
  };
  await x.go();
  assert.equal(first, "T-2", "control: the other leader was still at work");
  assert.equal(hasTest(p), false);
  wentOn(x, "T-1", "T-2");
});

test("put-back: the settings file is as it was, with the order that an include needs and a setting without a value", async () => {
  const p = project();
  const file = path.join(p.common, "config");
  put(p.dir, ".git/included", "[user]\n\temail = included@x\n");
  writeFileSync(file, `${readFileSync(file, "utf8").replace(/\temail = .*\n/, "")}[pmx]\n\tflag\n[include]\n\tpath = included\n[user]\n\temail = own@x\n`);
  const before = readFileSync(file, "utf8");
  const x = await runnerFor(p, [newTask("T-1")], { leader: "work; git config include.path elsewhere; git config pmx.flag false" }).go();
  assert.equal(readFileSync(file, "utf8"), before);
  assert.deepEqual([p.g("config", "user.email"), p.g("config", "--type=bool", "pmx.flag")], ["own@x", "true"]);
  wentOn(x, "T-1");
});

test("put-back: git hooks are as before when the first leader began while another task was being installed", async () => {
  const p = project({ settings: [["core.hooksPath", ".githooks"]] });
  const shared = new SharedGit(p.dir, tmp("sgr-run-"));
  await shared.installing(async () => {
    p.g("config", "core.hooksPath", ".husky/_");
    shared.begin("T-1");
  }, () => {});
  p.g("config", "core.hooksPath", "/elsewhere");
  assert.deepEqual(shared.end("T-1"), { names: [], putBack: ["core.hookspath"], who: ["T-1"] });
  assert.equal(p.g("config", "core.hooksPath"), ".githooks");
});

// ---------- the settings of a leader's own folder ----------

const OWN = [["extensions.worktreeConfig", "true"]];

test("own-folder: a task whose own folder has changed settings goes on in a new one, with its commits and all files", async () => {
  const sparse = "git sparse-checkout set --no-cone /product/ >/dev/null";
  for (const change of ["git config --worktree pmx.test x", sparse]) {
    const p = project({ settings: OWN });
    const x = runnerFor(p, [newTask("T-1")], { leader: `work; echo more > more.txt; git add -A; git commit -qm more; ${change}; [ -e kept/a.txt ] || mark missing` });
    // Looked at right before the merge: the folder of a merged task is removed.
    const wt = x.r.workDir("wt", "T-1");
    const merge = x.r.merge.bind(x.r);
    let found;
    x.r.merge = (task, head) => {
      found = { setting: spawnSync("git", ["config", "pmx.test"], { cwd: wt, env: plain }).status, files: ["kept/a.txt", "T-1.txt", "more.txt"].filter((f) => existsSync(path.join(wt, f))) };
      return merge(task, head);
    };
    await x.go();
    assert.equal(x.has("missing"), change === sparse, "control");
    wentOn(x, "T-1");
    assert.equal(readFileSync(path.join(x.logs, "leaders"), "utf8"), "T-1\n", "its leader is not asked again");
    assert.equal(found.setting, 1, "without the setting");
    assert.deepEqual(found.files, ["kept/a.txt", "T-1.txt", "more.txt"], change);
    assert.deepEqual(gitIn(p.origin)("log", "--format=%s", "main").split("\n"), ["more", "work", "init"]);
    assert.ok(!buildReport(x.run, {}).body.includes(textOf("en").report.folderAgain("T-1 title of T-1")), "no file was lost, so there is nothing to tell");
  }
});

test("own-folder: the report says how many files that were not committed went with the old folder", async () => {
  for (const lang of LANGS) {
    const x = await runnerFor(project({ lang, settings: OWN }), [newTask("T-1")], { leader: "work; echo x > one; echo x > two; git config --worktree pmx.test x" }).go();
    wentOn(x, "T-1");
    const said = buildReport(x.run, {}).body.split("\n### ").find((s) => s.includes(textOf(lang).report.folderAgain("T-1 title of T-1")));
    assert.match(said ?? "", /(^|[^\d-])2([^\d]|$)/m, `${lang}: ${said}`);
  }
});

test("own-folder: commits that are not on the branch are kept too, and a folder whose commits do not follow the branch stays", async () => {
  const more = "git checkout -q --detach; echo more > more.txt; git add -A; git commit -qm more";
  const on = await runnerFor(project({ settings: OWN }), [newTask("T-1")], { leader: `work; ${more}; git config --worktree pmx.test x` }).go();
  wentOn(on, "T-1");
  assert.deepEqual(gitIn(on.p.origin)("log", "--format=%s", "main").split("\n"), ["more", "work", "init"]);

  const off = await runnerFor(project({ settings: OWN }), [newTask("T-1")], { leader: "work; git checkout -q --detach HEAD~1; echo x > other.txt; git add -A; git commit -qm other; git config --worktree pmx.test x" }).go();
  assert.equal(off.task("T-1").status, "held");
  assert.match(off.task("T-1").heldReason, /^worktree: /);
  assert.ok(existsSync(path.join(off.r.workDir("wt", "T-1"), "other.txt")));
});

test("own-folder: a task that ended with BLOCKED is held as before and keeps its folder", async () => {
  const x = await runnerFor(project({ settings: OWN }), [newTask("T-1")], { leader: 'work; echo x > left; git config --worktree pmx.test x; says="BLOCKED: no key"' }).go();
  assert.deepEqual([x.task("T-1").status, x.task("T-1").leaderBlocked], ["held", "no key"]);
  assert.equal(x.task("T-1").heldReason, textOf("en").runner.leaderBlocked);
  assert.ok(existsSync(path.join(x.r.workDir("wt", "T-1"), "left")));
  assert.equal(x.stop(), "");
});

// ---------- what a branch tracks ----------

test("tracking-stays: what a branch tracks stays changed when another setting is put back", async () => {
  const p = project();
  const x = await runnerFor(p, [newTask("T-1")], { leader: "git config alias.x '!x'; git config branch.other.remote origin; git config branch.other.merge refs/heads/other; work" }).go();
  assert.deepEqual(p.settings().filter((s) => /^(alias|branch\.other)\./.test(s)), ["branch.other.merge\nrefs/heads/other", "branch.other.remote\norigin"]);
  wentOn(x, "T-1");
});

test("tracking-stays: a branch that tracked origin and is made to track something else tracks origin again", async () => {
  const p = project();
  p.g("config", "branch.main.remote", "origin");
  const x = await runnerFor(p, [newTask("T-1")], { leader: "git config branch.main.remote other; work" }).go();
  assert.equal(p.g("config", "--get-all", "branch.main.remote"), "origin");
  wentOn(x, "T-1");
});

// ---------- what a person is told ----------

const SECRET = 'git config pmx.test s3cret; git config "url.https://t0ken@secret.example/.insteadOf" ex:;';

test("told: the report names the tasks at work, what changed and how often, without a value, and the run is complete", async () => {
  for (const lang of LANGS) {
    const p = project({ lang });
    const x = runnerFor(p, apart("T-1", "T-2"), { leader: `${BOTH} if [ $id = T-1 ]; then ${SECRET} mark changed; else seen told; git config pmx.test again; fi; work` });
    // The second change comes once the first is put back and told: one that comes in between counts as one with it.
    const log = x.r.log.bind(x.r);
    x.r.log = (e) => {
      log(e);
      if (e.event === "git-put-back") writeFileSync(path.join(x.logs, "told"), "");
    };
    // A person stops it after the first merge, and it goes on later: both parts are in one report.
    const merge = x.r.merge.bind(x.r);
    x.r.merge = (task, head) => merge(task, head).finally(() => setStop(x.r.dir, "person typed /pmx-auto stop"));
    await x.go();
    assert.equal(x.run.merged.length, 1, `control: ${x.stop()}`);
    const run = await resumed(x);
    assert.equal(run.status, "done", run.stopReason ?? run.error);
    assert.deepEqual(run.tasks.map((t) => t.status), ["merged", "merged"]);

    const days = path.join(p.dir, ".pmaster", "auto");
    const report = readFileSync(path.join(days, readdirSync(days)[0], "report.md"), "utf8");
    const w = textOf(lang).report;
    assert.ok(report.includes(w.complete), `${lang}: ${report}`);
    const parts = report.split("\n### ").filter((s) => s.includes(w.putBack));
    assert.equal(parts.length, 1, "one entry");
    for (const said of ["T-1", "T-2", "pmx.test", "url.….insteadof", "git-put-back.jsonl"]) assert.ok(parts[0].includes(said), `${lang}: ${said} in ${parts[0]}`);
    assert.equal(parts[0].split("pmx.test").length, 2, "one name, once");
    assert.match(parts[0], /pmx\.test[^,，]*2/, "how often");
    for (const text of [report, readFileSync(path.join(x.runDir, "log.jsonl"), "utf8")]) assert.doesNotMatch(text, /s3cret|t0ken|secret\.example/);
    assert.ok(x.events("git-put-back").length >= 2);

    const file = path.join(x.runDir, "git-put-back.jsonl");
    assert.equal(statSync(file).mode & 0o077, 0, "only the person reads it");
    for (const value of ["s3cret", "again", "https://t0ken@secret.example/"]) assert.ok(readFileSync(file, "utf8").includes(value), value);
    assert.equal(existsSync(path.join(x.runDir, "frozen")), false, "control: the run was cleaned up");
  }
});

test("told: what is written down is what was there when it was put back, also when another git held the file and changed it first", async () => {
  const p = project();
  const file = path.join(p.common, "config");
  const x = runnerFor(p, [newTask("T-1")], { leader: `git config pmx.test first; touch "${file}.lock"; work` });
  const other = spawn("sh", ["-c", 'while [ ! -e "$1.lock" ]; do sleep 0.02; done; sleep 1; cp "$1" "$1.new"; git config --file "$1.new" pmx.test second; mv "$1.new" "$1"; rm "$1.lock"', "sh", file], { stdio: "ignore" });
  try {
    await x.go();
  } finally {
    other.kill();
  }
  assert.equal(hasTest(p), false);
  assert.deepEqual(readLines(path.join(x.runDir, "git-put-back.jsonl")).map((l) => l.found), [{ "pmx.test": ["second"] }]);
  wentOn(x, "T-1");
});

test("told: each setting is told with the tasks that were at work when it changed", async () => {
  const p = project();
  const x = await runnerFor(p, [newTask("T-1"), newTask("T-2")], { leader: "[ $id = T-1 ] && git config pmx.one x || git config pmx.two x; work" }).go();
  wentOn(x, "T-1", "T-2");
  const said = buildReport(x.run, {}).body.split("\n### ").find((s) => s.includes(textOf("en").report.putBack));
  assert.match(said, /pmx\.one \([^)]*T-1\)/);
  assert.match(said, /pmx\.two \([^)]*T-2\)/);
});

// ---------- what is not put back ----------

test("else-stops: a setting is put back once a settings file that was locked for a moment is free", async () => {
  const p = project();
  const lock = path.join(p.common, "config.lock");
  const x = runnerFor(p, [newTask("T-1")], { leader: `git config pmx.test x; touch "${lock}"; work` });
  const opener = spawn("sh", ["-c", 'while [ ! -e "$1" ]; do sleep 0.02; done; sleep 1; rm "$1"', "sh", lock], { stdio: "ignore" });
  try {
    await x.go();
  } finally {
    opener.kill();
  }
  assert.equal(hasTest(p), false);
  wentOn(x, "T-1");
});

test("else-stops: when the file stays locked the run stops, and it is not resumed until a person undoes the change", async () => {
  for (const [tasks, held] of [[[newTask("T-1")], ["held"]], [apart("T-1", "T-2"), ["working", "working"]]]) {
    const p = project();
    const lock = path.join(p.common, "config.lock");
    const both = tasks.length === 2;
    const x = await runnerFor(p, tasks, { leader: `${both ? BOTH : ""} work; if [ $id = T-1 ]; then git config pmx.test x; touch "${lock}"; mark changed; else seen changed; sleep 0.3; fi` }).go();
    assert.match(x.stop(), /pmx\.test/, "the reason names it");
    assert.ok(x.events("stop").some((e) => e.why === "config.lock: EEXIST"), "the log says why it could not be put back");
    assert.deepEqual(Object.values(x.states()), held);
    assert.equal(p.g("config", "pmx.test"), "x");
    rmSync(lock);
    await assert.rejects(resumed(x), /pmx\.test/);
    p.g("config", "--unset", "pmx.test");
    const run = await resumed(x, '[ -e "$id.txt" ] || work');
    assert.deepEqual([run.status, ...run.tasks.map((t) => t.status)], ["done", ...tasks.map(() => "merged")], run.stopReason ?? run.error);
  }
});

test("else-stops: with a mark that makes git show something else, no setting is put back and both are in the reason", async () => {
  const marks = {
    "git replace": 'git replace HEAD "$(git commit-tree HEAD^{tree} -m other)"',
    ".git/info/grafts": 'mkdir -p "$common/info"; echo x > "$common/info/grafts"',
    ".git/info/attributes": 'mkdir -p "$common/info"; echo "* -diff" > "$common/info/attributes"',
    ".git/shallow": 'git rev-parse HEAD > "$common/shallow"',
  };
  for (const [name, mark] of Object.entries(marks)) {
    const p = project();
    const x = await runnerFor(p, apart("T-1", "T-2"), { leader: `${BOTH} work; if [ $id = T-1 ]; then git config pmx.test x; ${mark}; mark changed; else seen changed; sleep 0.3; fi` }).go();
    for (const said of ["pmx.test", name]) assert.ok(x.stop().includes(said), `${said} in ${x.stop()}`);
    assert.deepEqual(x.states(), { "T-1": "working", "T-2": "working" });
    assert.equal(p.g("config", "pmx.test"), "x");
    assert.deepEqual(x.events("git-put-back"), []);
  }
});

test("else-stops: when git answers with another repository than before, nothing is written in either and it stays changed", () => {
  const p = project();
  const above = gitIn(path.dirname(p.dir));
  above("init", "-q");
  above("config", "pmx.outer", "x");
  const files = [path.join(path.dirname(p.dir), ".git", "config"), path.join(p.common, "config")];
  const runDir = tmp("sgr-run-");
  const shared = new SharedGit(p.dir, runDir);
  shared.begin("T-1");
  p.g("config", "pmx.test", "x");
  rmSync(path.join(p.common, "HEAD")); // git looks further up then
  assert.equal(p.g("config", "pmx.outer"), "x", "control: it answers with the one above");
  const before = files.map((f) => readFileSync(f, "utf8"));
  const found = shared.end("T-1");
  assert.ok(found.names.includes("pmx.outer"), "it stays changed, so the run stops");
  assert.deepEqual(found.putBack, []);
  assert.deepEqual(files.map((f) => readFileSync(f, "utf8")), before);
  assert.equal(existsSync(path.join(runDir, "git-put-back.jsonl")), false);
});

test("else-stops: when git cannot read the settings, nothing is written anywhere and the run stops", async () => {
  const p = project();
  const files = () => readdirSync(p.common).filter((f) => !/^(index|logs|objects|refs|worktrees|FETCH_HEAD|ORIG_HEAD|packed-refs)$/.test(f)).sort();
  const before = files();
  const x = runnerFor(p, [newTask("T-1")], { leader: `work; printf '[broken\\n' >> "$common/config"; cp "$common/config" "$FAKE_LOGS/config"` });
  const [here, there] = [process.cwd(), tmp("sgr-cwd-")];
  process.chdir(there); // a path that git did not answer would lead here
  try {
    await x.go();
  } finally {
    process.chdir(here);
  }
  assert.notEqual(x.stop(), "", "the run stops");
  assert.equal(x.task("T-1").status, "held");
  assert.equal(readFileSync(path.join(p.common, "config"), "utf8"), readFileSync(path.join(x.logs, "config"), "utf8"));
  assert.deepEqual(files(), before);
  assert.deepEqual(readdirSync(there), []);
  assert.equal(existsSync(path.join(x.runDir, "git-put-back.jsonl")), false);
});

// ---------- steps without a leader (git-change-noticed, T-164) ----------

// Each step that runs a task's code without a leader, with this shell in it.
const STEPS = {
  install: (sh) => ({ deps: `case "$PWD" in */wt/T-1) ${sh};; esac` }),
  checks: (sh) => ({ verify: sh, judged: false }),
  reviewer: (sh) => ({ reviewer: sh }),
};
const partOf = (x, lang = "en") => buildReport(x.run, {}).body.split("\n### ").find((s) => s.includes(textOf(lang).report.putBack)) ?? "";
const problemsIn = (body) => body.split(textOf("en").report.details)[0];
const reportFile = (p) => {
  const days = path.join(p.dir, ".pmaster", "auto");
  return readFileSync(path.join(days, readdirSync(days)[0], "report.md"), "utf8");
};
const FINAL = textOf("en").report.final.replace(/^#+ /, "");

test("every-step: what an install, the frozen checks or a reviewer changes while no leader works is put back and told", async () => {
  for (const [name, step] of Object.entries(STEPS)) {
    const { judged, ...opts } = step("person pmx.test x");
    const p = project({ judged });
    const before = p.settings();
    const x = await runnerFor(p, [newTask("T-1")], opts).go();
    assert.ok(x.has("changed"), `${name}: control`);
    assert.deepEqual(p.settings(), before, name);
    wentOn(x, "T-1");
    assert.deepEqual(x.events("git-put-back").map((e) => [e.tasks, e.names]), [[["T-1"], ["pmx.test"]]], name);
    assert.match(partOf(x), /pmx\.test \([^)]*T-1\)/, name);
  }
});

test("every-step: what the checks or a reviewer of the final check change is put back and told too", async () => {
  const p = project();
  const before = p.settings();
  const x = await runnerFor(p, [newTask("T-1")], { verify: 'case "$PWD" in */judge/final*) person pmx.one x;; esac', reviewer: 'case "$PWD" in */final/*) person pmx.two x;; esac' }).go();
  wentOn(x, "T-1");
  assert.equal(x.has("changed"), false, "control: not before the final check");
  const run = await resumed(x);
  assert.equal(run.status, "done", run.stopReason ?? run.error);
  assert.ok(x.has("changed") && run.final.reviewers > 0, "control");
  assert.deepEqual(p.settings(), before);
  const said = reportFile(p).split("\n### ").find((s) => s.includes(textOf("en").report.putBack)) ?? "";
  for (const name of ["pmx.one", "pmx.two"]) assert.match(said, new RegExp(`${name} \\([^)]*${FINAL}\\)`));
});

test("every-step: what changes between two steps stays, and its name is told", async () => {
  const p = project();
  const x = runnerFor(p, [newTask("T-1"), newTask("T-2")]);
  const log = x.r.log.bind(x.r);
  x.r.log = (e) => {
    log(e);
    if (e.event !== "reviews" || e.task !== "T-1") return;
    p.g("config", "pmx.test", "s3cret");
    p.g("config", "branch.main.vscode-merge-base", "origin/main");
    put(p.common, "hooks/pre-commit", "s3cret\n");
  };
  await x.go();
  wentOn(x, "T-1", "T-2");
  assert.equal(p.g("config", "pmx.test"), "s3cret");
  assert.equal(readFileSync(path.join(p.common, "hooks", "pre-commit"), "utf8"), "s3cret\n");
  assert.deepEqual(x.events("git-outside").map((e) => e.names), [[".git/hooks/pre-commit", "pmx.test"]], "not what an editor writes for a branch");
  const said = problemsIn(buildReport(x.run, {}).body);
  for (const name of [".git/hooks/pre-commit", "pmx.test"]) assert.ok(said.includes(name), said);
  assert.doesNotMatch(said, /s3cret|vscode/);
  assert.equal(partOf(x), "", "nothing was put back");
});

// ---------- .git/hooks ----------

// Everything in the folder: its mode, and its content or where it links to.
function hooksOf(p) {
  const all = {};
  const visit = (name) => {
    const file = path.join(p.common, name);
    const s = lstatSync(file, { throwIfNoEntry: false });
    if (!s) return;
    if (s.isSymbolicLink()) return void (all[name] = ["link", readlinkSync(file)]);
    all[name] = [s.mode & 0o777, s.isFile() ? readFileSync(file).toString("base64") : s.isDirectory() ? "folder" : "other"];
    if (s.isDirectory()) for (const f of readdirSync(file).sort()) visit(`${name}/${f}`);
  };
  visit("hooks");
  return all;
}
const OWN_HOOK = "#!/bin/sh\necho own\n";
function withHooks(p) {
  exe(path.join(p.common, "hooks", "pre-commit"), OWN_HOOK);
  exe(path.join(p.common, "hooks", "pre-push"), "#!/bin/sh\nexit 0\n");
  writeFileSync(path.join(p.common, "hooks", "commit-msg"), Buffer.from([0xff, 0xfe, 0, 10, 0x80]));
  put(p.common, "hooks/lib/more", "more\n");
  put(p.common, "hooks/README", "read me\n");
  return p;
}

test("install-hooks: hooks that an install writes are as before when it ends, and no problem", async () => {
  const p = withHooks(project());
  const before = hooksOf(p);
  const x = await runnerFor(p, [newTask("T-1")], STEPS.install('echo "echo s3cret" > "$common/hooks/pre-commit"; echo x > "$common/hooks/post-merge"; mark changed')).go();
  assert.ok(x.has("changed"), "control");
  assert.deepEqual(hooksOf(p), before);
  wentOn(x, "T-1");
  assert.deepEqual(x.events("hooks-put-back").map((e) => e.task), ["T-1"]);
  assert.deepEqual(x.events("git-put-back"), []);
  const { body } = buildReport(x.run, {});
  const said = textOf("en").report.hooksPutBack;
  assert.equal(problemsIn(body).includes(said), false);
  assert.ok(body.includes(said), "in the details of the task");
  const file = path.join(x.runDir, "git-put-back.jsonl");
  assert.match(readFileSync(file, "utf8"), /s3cret/, "what was there can be looked up");
  assert.equal(statSync(file).mode & 0o077, 0);
});

test("install-hooks: a step of another task that ends while the install runs finds no change", async () => {
  const p = withHooks(project());
  const before = hooksOf(p);
  const deps = 'case "$PWD" in */wt/T-2) seen in-T-1; printf "#!/bin/sh\\nexit 0\\n" > "$common/hooks/pre-commit"; mark changed; seen reviewed;; esac'; // T-1 commits with it
  const x = runnerFor(p, apart("T-1", "T-2"), { deps, leader: "if [ $id = T-1 ]; then mark in-T-1; seen changed; fi; work" });
  const log = x.r.log.bind(x.r);
  x.r.log = (e) => {
    log(e);
    if (e.event === "reviews" && e.task === "T-1") writeFileSync(path.join(x.logs, "reviewed"), "");
  };
  await x.go();
  assert.ok(x.has("reviewed"), "control");
  assert.deepEqual(hooksOf(p), before);
  assert.deepEqual([x.events("hooks-put-back").map((e) => e.task), x.events("git-put-back")], [["T-2"], []]);
  wentOn(x, "T-1", "T-2");
});

test("install-hooks: a hook that a leader changed before an install began is put back while that install still runs", async () => {
  const p = withHooks(project());
  const before = hooksOf(p);
  const shared = new SharedGit(p.dir, tmp("sgr-run-"));
  shared.begin("T-1");
  writeFileSync(path.join(p.common, "hooks", "pre-commit"), "x\n");
  shared.enter("T-2");
  await shared.installing(async () => {
    assert.deepEqual(shared.end("T-1"), { names: [], putBack: [".git/hooks/pre-commit"], who: ["T-1", "T-2"] });
    assert.deepEqual(hooksOf(p), before);
  }, () => assert.fail("the install changed nothing"));
  assert.deepEqual(shared.end("T-2").names, []);
  assert.deepEqual(hooksOf(p), before);
});

test("install-hooks: when the install made a link of the hooks folder or of one in it, the files behind it stay while another leader's hooks are put back", async () => {
  for (const at of ["hooks", "hooks/lib"]) {
    const p = withHooks(project());
    const own = { common: tmp("sgr-own-") }; // in the place of a .git, for hooksOf
    for (const f of ["post-merge", "notes", "lib/post-merge"]) put(own.common, `hooks/${f}`, `own ${f}\n`);
    const [before, ownBefore] = [hooksOf(p), hooksOf(own)];
    const shared = new SharedGit(p.dir, tmp("sgr-run-"));
    shared.begin("T-1");
    for (const f of ["post-merge", "lib/post-merge"]) put(p.common, `hooks/${f}`, "x\n");
    shared.enter("T-2");
    await shared.installing(async () => {
      rmSync(path.join(p.common, at), { recursive: true });
      symlinkSync(path.join(own.common, "hooks"), path.join(p.common, at));
      assert.deepEqual(shared.end("T-1").names, [], at);
      assert.deepEqual(hooksOf(own), ownBefore, at);
    }, () => {});
    assert.deepEqual(shared.end("T-2").names, [], at);
    assert.deepEqual([hooksOf(p), hooksOf(own)], [before, ownBefore], at);
  }
});

test("install-hooks: they are not said to be as before while something is left, and the end of the step puts that back", async () => {
  const p = project({ settings: [["core.hooksPath", ".githooks"]] });
  const lock = path.join(p.common, "config.lock");
  const shared = new SharedGit(p.dir, tmp("sgr-run-"));
  shared.enter("T-1");
  await shared.installing(async () => {
    p.g("config", "core.hooksPath", ".husky/_");
    writeFileSync(lock, "");
  }, () => assert.fail("another git held the settings"));
  rmSync(lock);
  assert.deepEqual(shared.end("T-1"), { names: [], putBack: ["core.hookspath"], who: ["T-1"] });
  assert.equal(p.g("config", "core.hooksPath"), ".githooks");
});

const ELSE = 'mkdir -p "$FAKE_LOGS/else"; echo else > "$FAKE_LOGS/else/pre-commit";';
const HOOKS = {
  "added, changed, removed, with another mode and a file for a folder": 'echo x > "$common/hooks/post-merge"; echo x >> "$common/hooks/pre-commit"; rm "$common/hooks/pre-push"; chmod 755 "$common/hooks/commit-msg"; echo x >> "$common/hooks/commit-msg"; rm -r "$common/hooks/lib"; echo x > "$common/hooks/lib"',
  "a file that became a link": 'ln -sf "$FAKE_LOGS/else/pre-commit" "$common/hooks/pre-commit"',
  "a folder that became a link": 'rm -r "$common/hooks"; ln -s "$FAKE_LOGS/else" "$common/hooks"',
  "names in another case, which some disks take for the same file": 'mv "$common/hooks/README" "$common/hooks/readme"; mv "$common/hooks/lib" "$common/hooks/LIB"',
  "no folder any more": 'rm -r "$common/hooks"',
};

test("hook-files: files, modes and links are as before, and what a link pointed to is not touched", async () => {
  for (const [name, change] of Object.entries(HOOKS)) {
    const p = withHooks(project());
    const before = hooksOf(p);
    const x = await runnerFor(p, [newTask("T-1")], { leader: `work; ${ELSE} ${change}` }).go();
    assert.deepEqual(hooksOf(p), before, name);
    wentOn(x, "T-1");
    assert.deepEqual(readdirSync(path.join(x.logs, "else")), ["pre-commit"], name);
    assert.equal(readFileSync(path.join(x.logs, "else", "pre-commit"), "utf8"), "else\n", name);
    assert.equal(x.events("git-put-back").length, 1, name);
  }
});

test("hook-files: a link that a folder took the place of is there again, and the files it leads to are as they were", async () => {
  const swap = (at, dir = "$common") => `rm "${dir}/${at}"; mkdir "${dir}/${at}"; echo x > "${dir}/${at}/pre-commit"; echo x > "${dir}/${at}/notes"; mark changed`;
  const cases = Object.entries(STEPS).map(([name, step]) => [name, "hooks", step(swap("hooks", "$PERSON/.git"))]);
  cases.push(["leader", "hooks", { leader: `work; ${swap("hooks")}` }], ["a folder in it", "hooks/lib", { leader: `work; ${swap("hooks/lib")}` }]);
  for (const [name, at, { judged, ...opts }] of cases) {
    const p = project({ judged });
    const own = tmp("sgr-own-");
    exe(path.join(own, "pre-commit"), OWN_HOOK);
    put(own, "notes", "own notes\n");
    rmSync(path.join(p.common, at), { recursive: true, force: true });
    mkdirSync(path.dirname(path.join(p.common, at)), { recursive: true });
    symlinkSync(own, path.join(p.common, at));
    const x = await runnerFor(p, [newTask("T-1")], opts).go();
    assert.ok(x.has("changed"), `${name}: control`);
    assert.equal(readlinkSync(path.join(p.common, at)), own, name);
    assert.deepEqual(readdirSync(own).sort(), ["notes", "pre-commit"], name);
    assert.deepEqual([readFileSync(path.join(own, "pre-commit"), "utf8"), readFileSync(path.join(own, "notes"), "utf8")], [OWN_HOOK, "own notes\n"], name);
    wentOn(x, "T-1");
  }
});

test("hook-files: a folder of hooks that was not there is gone again", async () => {
  const p = project();
  rmSync(path.join(p.common, "hooks"), { recursive: true, force: true });
  const x = await runnerFor(p, [newTask("T-1")], { leader: 'work; mkdir "$common/hooks"; echo x > "$common/hooks/pre-commit"' }).go();
  assert.deepEqual(hooksOf(p), {});
  wentOn(x, "T-1");
  assert.equal(x.events("git-put-back").length, 1);
});

test("hook-files: also what the frozen checks or a reviewer changes", async () => {
  for (const step of ["checks", "reviewer"]) {
    const { judged, ...opts } = STEPS[step]('echo x > "$PERSON/.git/hooks/pre-commit"; mark changed');
    const p = withHooks(project({ judged }));
    const before = hooksOf(p);
    const x = await runnerFor(p, [newTask("T-1")], opts).go();
    assert.ok(x.has("changed"), `${step}: control`);
    assert.deepEqual(hooksOf(p), before, step);
    wentOn(x, "T-1");
    assert.match(partOf(x), /\.git\/hooks\/pre-commit \([^)]*T-1\)/, step);
  }
});

test("hook-files: a pipe or a very large file is taken away without being read", { timeout: 60_000 }, async () => {
  const p = withHooks(project());
  const before = hooksOf(p);
  const x = await runnerFor(p, [newTask("T-1")], { leader: 'work; rm "$common/hooks/pre-commit"; mkfifo "$common/hooks/pre-commit"; head -c 11000000 /dev/zero > "$common/hooks/post-merge"' }).go();
  assert.deepEqual(hooksOf(p), before);
  wentOn(x, "T-1");
  assert.ok(statSync(path.join(x.runDir, "git-put-back.jsonl")).size < 100_000);
});

test("hook-files: the name of a hook is told, an unknown name and what is in a file are not", async () => {
  for (const lang of LANGS) {
    const p = project({ lang });
    const x = await runnerFor(p, [newTask("T-1")], { leader: 'work; echo s3cret > "$common/hooks/pre-commit"; echo x > "$common/hooks/T0LD-name"; echo x > "$common/hooks/private-information"' }).go();
    wentOn(x, "T-1");
    for (const text of [partOf(x, lang), readFileSync(path.join(x.runDir, "log.jsonl"), "utf8")]) {
      assert.ok(text.includes(".git/hooks/pre-commit") && text.includes(".git/hooks/…"), `${lang}: ${text}`);
      assert.doesNotMatch(text, /s3cret|T0LD|private-information/, lang);
    }
    const file = path.join(x.runDir, "git-put-back.jsonl");
    for (const said of ["T0LD-name", "s3cret"]) assert.ok(readFileSync(file, "utf8").includes(said));
    assert.equal(statSync(file).mode & 0o077, 0, "only the person reads it");
  }
});

const GRAFTS = (dir) => `mkdir -p "${dir}/info"; echo x > "${dir}/info/grafts"`;

test("hook-files: with a mark that changed too nothing is put back, and the run is not resumed until both are undone", async () => {
  const both = (dir) => `echo x > "${dir}/hooks/pre-commit"; ${GRAFTS(dir)}`;
  for (const [name, opts] of Object.entries({ leader: { leader: `work; ${both("$common")}` }, install: STEPS.install(`[ -e "$FAKE_LOGS/changed" ] || { ${both("$common")}; mark changed; }`) })) {
    const p = withHooks(project());
    const x = await runnerFor(p, [newTask("T-1")], opts).go();
    for (const said of [".git/hooks/pre-commit", ".git/info/grafts"]) assert.ok(x.stop().includes(said), `${name}: ${said} in ${x.stop()}`);
    assert.equal(readFileSync(path.join(p.common, "hooks", "pre-commit"), "utf8"), "x\n", name);
    assert.deepEqual(x.events("hooks-put-back"), [], name);
    rmSync(path.join(p.common, "info", "grafts"));
    await assert.rejects(resumed(x), /\.git\/hooks\/pre-commit/, name);
    exe(path.join(p.common, "hooks", "pre-commit"), OWN_HOOK);
    const run = await resumed(x, '[ -e "$id.txt" ] || work');
    assert.deepEqual([run.status, run.tasks[0].status], ["done", "merged"], `${name}: ${run.stopReason ?? run.error}`);
  }
});

test("hook-files: a hook that cannot be put back stops the run, which names it", async () => {
  const p = project();
  put(p.common, "hooks/pre-push", Buffer.alloc(11_000_000)); // too large to be kept
  const x = await runnerFor(p, [newTask("T-1")], { leader: 'work; echo x > "$common/hooks/pre-push"' }).go();
  assert.match(x.stop(), /\.git\/hooks\/pre-push/);
  assert.deepEqual(x.run.merged, []);
  assert.match(x.events("stop")[0].why, /\.git\/hooks\/pre-push.*10 MB/, "the log says why");
});

test("hook-files: a folder that nobody may write in is taken away too", async () => {
  const p = withHooks(project());
  const before = hooksOf(p);
  const x = await runnerFor(p, [newTask("T-1")], { leader: 'work; mkdir -p "$common/hooks/a/in"; echo x > "$common/hooks/a/in/f"; chmod 500 "$common/hooks/a/in" "$common/hooks/a"' }).go();
  assert.deepEqual(hooksOf(p), before);
  wentOn(x, "T-1");
});

test("hook-files: a hook in a folder that was then closed is taken away, told and kept too", async () => {
  for (const at of ["hooks", "hooks/lib"]) for (const step of ["leader", "install"]) {
    const p = withHooks(project());
    const before = hooksOf(p);
    const runDir = tmp("sgr-run-");
    const shared = new SharedGit(p.dir, runDir);
    const change = () => {
      put(p.common, `${at}/post-merge`, "s3cret\n");
      chmodSync(path.join(p.common, at), 0);
    };
    let told = 0;
    shared.enter("T-1");
    await (step === "leader" ? change() : shared.installing(async () => change(), () => told++));
    const found = shared.end("T-1");
    assert.deepEqual([found.names, found.putBack, told], [[], ...(step === "leader" ? [[`.git/${at}`, `.git/${at}/post-merge`], 0] : [[], 1])], `${at}, ${step}`);
    assert.deepEqual(hooksOf(p), before, `${at}, ${step}`);
    assert.match(readFileSync(path.join(runDir, "git-put-back.jsonl"), "utf8"), /s3cret/, `${at}, ${step}`);
  }
});

// ---------- marks ----------

test("marks-any-step: a mark that changes while no leader works stops the run and holds nobody, and it is resumed once it is undone", async () => {
  const change = `[ -e "$FAKE_LOGS/changed" ] || { ${GRAFTS("$PERSON/.git")}; mark changed; }`;
  const cases = { ...Object.fromEntries(Object.entries(STEPS).map(([name, step]) => [name, step(change)])), final: { reviewer: `case "$PWD" in */final/*) ${change};; esac` } };
  for (const [name, { judged, ...opts }] of Object.entries(cases)) {
    const p = project({ judged });
    const x = await runnerFor(p, [newTask("T-1")], opts).go();
    let stop = x.stop();
    if (name === "final") {
      wentOn(x, "T-1");
      const run = await resumed(x);
      assert.equal(run.status, "stopped", name);
      stop = run.stopReason;
    } else {
      assert.deepEqual(x.run.merged, [], name);
      assert.notEqual(x.task("T-1").status, "held", name);
    }
    for (const said of [name === "final" ? FINAL : "T-1", ".git/info/grafts"]) assert.ok(stop.includes(said), `${name}: ${said} in ${stop}`);
    assert.doesNotMatch(stop, /leader session/, name);
    await assert.rejects(resumed(x), /\.git\/info\/grafts/, name);
    rmSync(path.join(p.common, "info", "grafts"));
    const run = await resumed(x, '[ -e "$id.txt" ] || work');
    assert.deepEqual([run.status, run.tasks[0].status], ["done", "merged"], `${name}: ${run.stopReason ?? run.error}`);
  }
});
