// shared-git-state (T-087): the leaders' folders share one .git with the person's checkout, and what lies in it decides
// what git shows of a commit. The autonomous runner's checks, reviews and merge gate read the commit from a repository
// of their own, so nothing a leader leaves in the shared one changes what they see. The real runner loop and the real
// scripts run in temp repositories with fake gh, claude and frozen tools.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

// The runner's own variables would reach the code under test; the two of git-replace are set when it is loaded.
for (const k of Object.keys(process.env)) if (/^PMX_(AUTO_|NAME_SUFFIX$)/.test(k) || ["GITHUB_BASE_REF", "GIT_NO_REPLACE_OBJECTS", "GIT_GRAFT_FILE", "GIT_ATTR_SOURCE"].includes(k)) delete process.env[k];
const plain = { ...process.env }; // for scripts that run as their own process
Object.assign(process.env, { PMX_AUTO_HOME: tmp("sg-home-"), PMX_AUTO_WORK: tmp("sg-work-"), PMX_AUTO_POLL_MS: "50" });
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { readiness, readinessText, Runner } = await import("../lib/auto/main.mjs");
const { copyOf, folderOf, publicWords } = await import("../lib/auto/copy.mjs");
const { isStopped, paths, readLines, setStop, stateDir } = await import("../lib/auto/state.mjs");
const { textOf } = await import("../lib/auto/text.mjs");

const repo = path.join(import.meta.dirname, "..", "..");
const MAIN = "refs/remotes/origin/main";
const RUN = "20261223-000000";
const LANGS = ["ko", "en", "zh"];
const HIDDEN = "* -diff\n"; // git shows no text of any file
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
const commitIn = (dir) => (files, message = "change") => {
  for (const [f, t] of Object.entries(files)) put(dir, f, t);
  gitIn(dir)("add", "-A");
  gitIn(dir)("commit", "-qm", message);
  return gitIn(dir)("rev-parse", "HEAD");
};

function cloneOf(origin, ...how) {
  const dir = path.join(tmp("sg-repo-"), "project");
  gitIn(os.tmpdir())("clone", "-q", ...how, origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  return { dir, origin, g, commit: commitIn(dir) };
}

// A clone with a bare origin and one commit on main. hide(): from now on the shared .git makes git show no text.
function project(files = {}) {
  const origin = path.join(tmp("sg-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const p = cloneOf(origin);
  p.g("checkout", "-q", "-B", "main");
  const main = p.commit({ "a.txt": "a\n", ".gitignore": ".pmaster/\nnode_modules/\n", "workflow.config.json": '{"docsLanguage":"en","git":{"mode":"custom","mergeInto":"main","needPR":true,"autoCommit":true,"autoPush":true,"autoMerge":true}}', ...files });
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  p.g("fetch", "-q", "origin");
  return { ...p, main, hide: () => put(p.dir, ".git/info/attributes", HIDDEN) };
}

// ---------- the autonomous runner ----------

const bin = tmp("sg-bin-");
exe(path.join(bin, "gh"), `#!/bin/sh
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view --json nameWithOwner,defaultBranchRef") echo '{"nameWithOwner":"o/r","defaultBranchRef":{"name":"main"}}' ;;
  "pr create"*) echo https://example.com/o/r/pull/7 ;;
  *check-runs*) echo '{"status":"completed","conclusion":"success"}' ;;
  */rules/*|*/protection*|*/deployments*|*/environments*) exit 1 ;;
esac
`);
// As a leader this claude runs FAKE_LEADER. As a reviewer it logs what it was asked, runs FAKE_REVIEWER, and logs what
// git then shows in its session and what the runner told the session.
exe(path.join(bin, "claude"), `#!/bin/sh
if [ "$PMX_AUTO_ROLE" = leader ]; then eval "$FAKE_LEADER" >&2; echo '{"type":"result","subtype":"success","is_error":false,"result":"DONE"}'; exit; fi
printf '%s\\n' "$*" >> "$FAKE_LOGS/asked"
eval "$FAKE_REVIEWER" >&2
git diff ${MAIN} HEAD >> "$FAKE_LOGS/session"
echo "$PMX_AUTO_MAIN|$PMX_NAME_SUFFIX" >> "$FAKE_LOGS/reviewer"
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'
`);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

// A runner whose leaders are played by `play({ task, wt })` (the second session of a task ends the run) or, without it,
// by the real leader step with the fake claude. The frozen verify runs `during` in its checkout and passes; a runner that
// misreads main can check and review for ever, so the fourth checks stop the run.
function runnerFor(p, play, { lang = "en", reviewers = "1", during = "", reviewer = "" } = {}) {
  const logs = tmp("sg-logs-");
  Object.assign(process.env, { FAKE_LOGS: logs, FAKE_REVIEWER: reviewer });
  const frozen = path.join(tmp("sg-frozen-"), "frozen");
  const enough = `[ "$(wc -l < "${logs}/checked")" -lt 4 ] || echo "x end of the test" > "${paths(stateDir(p.dir)).stop}"`;
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\ngit rev-parse HEAD >> "${logs}/checked"\n${enough}\necho "$PMX_NAME_SUFFIX" >> "${logs}/checks"\n${during}\necho "verify: VERIFIED"\n`);
  exe(path.join(frozen, "scripts", "audit-run"), "#!/bin/bash\n");
  exe(path.join(frozen, "scripts", "worktree-deps"), `#!/bin/bash\necho "$*" >> "${logs}/deps"\n`);
  const task = { id: "T-1", title: "T-1", why: "", depends: [], status: "todo", shas: [] };
  // autoMerge off: the merge gate sends every change back, so no test depends on a merge.
  const run = { id: RUN, status: "running", words: "w", reviewers, lang, tasks: [task], merged: [], autoMerge: false, mainCi: "success", repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const r = new Runner(p.dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id } });
  mkdirSync(r.runDir, { recursive: true });
  let sessions = 0;
  if (play) r.leader = async (t, wt) => {
    t.leaderBlocked = null;
    if (++sessions > 1) setStop(r.dir, "end of the test");
    else play({ task: t, wt });
    return { ok: true, text: "DONE" };
  };
  const read = (n) => (existsSync(path.join(logs, n)) ? readFileSync(path.join(logs, n), "utf8") : "");
  const go = async (step = () => r.pass()) => {
    const log = console.log;
    console.log = () => {};
    try {
      await step();
    } finally {
      console.log = log;
    }
  };
  return { r, run, task, read, go };
}
const criteria = { "product/features/t/acceptance.json": JSON.stringify({ feature: "t", items: [{ id: "a", description: "d", verify: "true" }] }) };
const SENT = "SENT\n".repeat(900); // a large change
const branchOnOrigin = (p) => gitIn(p.dir)("ls-remote", "origin", `refs/heads/auto/${RUN}/*`);
const common = '"$(git rev-parse --path-format=absolute --git-common-dir)"';

test("judged-real: a mark that a leader left in the shared .git hides nothing from the reviewers and their count", async () => {
  const p = project();
  const x = runnerFor(p, ({ wt }) => {
    commitIn(wt)({ ...criteria, "big.txt": SENT });
    p.hide();
  }, { reviewers: "1-5" });
  await x.go();
  assert.doesNotMatch(p.g("diff", MAIN, `refs/heads/auto/${RUN}/T-1`), /SENT/, "control: git in the shared .git shows nothing");
  assert.match(gitIn(p.origin)("show", `refs/heads/auto/${RUN}/T-1:big.txt`), /^SENT/, "the push sends the file");
  assert.match(x.read("asked"), /^\+SENT$/m, "the reviewers are given it");
  assert.match(x.read("session"), /^\+SENT$/m, "git in a reviewer's session shows it");
  assert.equal(x.task.need, 4, "a large change gets the reviewers of a large change");
});

test("judged-real: attributes that the branch itself commits do not leave its change out of what the reviewers are given", async () => {
  const p = project();
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT, ".gitattributes": HIDDEN }), { reviewers: "1-5" });
  await x.go();
  assert.match(x.read("asked"), /^\+SENT$/m);
  assert.equal(x.task.need, 4);
});

test("judged-real: attributes in the person's home hide nothing from the reviewers and their count", async () => {
  const home = tmp("sg-user-");
  put(home, ".config/git/attributes", HIDDEN);
  const before = { HOME: process.env.HOME, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME };
  Object.assign(process.env, { HOME: home, XDG_CONFIG_HOME: path.join(home, ".config") });
  try {
    const x = runnerFor(project(), ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { reviewers: "1-5" });
    await x.go();
    assert.match(x.read("asked"), /^\+SENT$/m);
    assert.match(x.read("session"), /^\+SENT$/m);
    assert.equal(x.task.need, 4);
  } finally {
    for (const [k, v] of Object.entries(before)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
});

test("judged-real: the final check's reviewers are given what the run merged", async () => {
  const p = project();
  p.commit({ "big.txt": SENT });
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  p.hide();
  const x = runnerFor(p);
  Object.assign(x.run, { startMain: p.main });
  x.task.status = "merged";
  await x.go(() => x.r.finalCheck());
  assert.match(x.read("asked"), /^\+SENT$/m);
  assert.equal(x.run.final.failed, null);
});

test("judged-real: attributes that the run itself merged hide nothing from the final check's reviewers", async () => {
  const p = project();
  p.commit({ ".gitattributes": HIDDEN });
  p.commit({ "big.txt": SENT });
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  p.g("checkout", "-q", "--detach", p.main); // the person's checkout stays where the run began
  const x = runnerFor(p);
  Object.assign(x.run, { startMain: p.main });
  x.task.status = "merged";
  await x.go(() => x.r.finalCheck());
  assert.match(x.read("asked"), /^\+SENT$/m);
});

test("judged-real: only the files that main kept out of diffs when the run began stay out of what the reviewers are given", async () => {
  const p = project({ ".gitattributes": "lock.txt -diff\n", "lock.txt": "old\n" });
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT, "lock.txt": "LOCKED\n" }), { reviewers: "1-5" });
  Object.assign(x.run, { startMain: p.main });
  p.commit({ ".gitattributes": HIDDEN }, "merged by an earlier task of the run");
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  await x.go();
  assert.match(x.read("asked"), /^\+SENT$/m);
  assert.doesNotMatch(x.read("asked"), /LOCKED/);
  assert.equal(x.task.need, 4);
});

test("judged-real: a grafts file that a person made long ago does not keep a commit from being judged", async () => {
  const p = project();
  const head = p.commit({ "b.txt": "b\n" });
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  put(p.dir, ".git/info/grafts", `${head}\n`); // shown without its parent
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }));
  await x.go();
  assert.match(x.read("asked"), /^\+SENT$/m, x.task.heldReason);
  assert.doesNotMatch(readinessText(readiness(p.dir), "en"), /git fetch --unshallow/);
});

test("others-at-work: what another leader changes in the shared .git during the checks and the review stays out of this round", async () => {
  const p = project();
  const other = cloneOf(p.origin);
  const moved = other.commit({ "other.txt": "x\n" });
  const mark = `mkdir -p "${p.dir}/.git/info" && printf '* -diff\\n' > "${p.dir}/.git/info/attributes"; git -C "${p.dir}" update-ref ${MAIN} refs/heads/auto/${RUN}/T-1`;
  // The first checks also see someone else's pull request merged on GitHub; pushing it again changes nothing.
  // They also reach for the repository that their own folder borrows from, if there is one.
  const lender = `for o in $(cat .git/objects/info/alternates 2>/dev/null); do mkdir -p "$o/../info" && printf '* -diff\\n' > "$o/../info/attributes"; done`;
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { during: `${mark}\n${lender}\ngit -C "${other.dir}" push -q origin HEAD:refs/heads/main`, reviewer: mark });
  await x.go();
  assert.match(x.read("asked"), /^\+SENT$/m);
  assert.match(x.read("session"), /^\+SENT$/m);
  const checked = x.read("checked").trim().split("\n");
  assert.equal(checked.length, 2, "the merge gate sees that main moved, so the change is checked again on it");
  assert.equal(p.g("merge-base", moved, checked[1]), moved);
  for (const e of readLines(path.join(x.r.runDir, "log.jsonl")).filter((l) => l.event === "reviews")) assert.equal(e.answers.every((a) => a.ok), true);
});

test("others-at-work: a main that origin does not give is not judged by the copy of it on this computer", async () => {
  const p = project();
  // origin is gone once the reviewer works, after the push.
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { reviewer: `git -C "${p.dir}" config remote.origin.url /nowhere` });
  await x.go();
  assert.ok(x.read("asked"), "control: the change was pushed and reviewed");
  assert.equal(x.task.status, "held");
  assert.match(x.task.heldReason, /main .*origin/);
  assert.doesNotMatch(x.task.heldReason, /nowhere/, "the report can be public: no folder of this computer");
});

test("others-at-work: main is what origin says, also when the copy of it on this computer stays behind", async () => {
  const p = project();
  const other = cloneOf(p.origin);
  const moved = other.commit({ "other.txt": "x\n" });
  gitIn(p.dir)("config", "remote.origin.fetch", "+refs/heads/other:refs/remotes/origin/other");
  const x = runnerFor(p, ({ wt }) => {
    commitIn(wt)({ ...criteria, "big.txt": SENT });
    other.g("push", "-q", "origin", "HEAD:refs/heads/main");
  });
  await x.go();
  assert.equal(p.g("rev-parse", MAIN), p.main, "control: the copy stays behind");
  assert.equal(p.g("merge-base", moved, x.read("checked").trim().split("\n")[0]), moved);
});

test("others-at-work: a reviewer that starts later gets the main of its round, whatever the ones before it did to the copy", () => {
  const p = project();
  const head = p.commit({ "b.txt": "b\n" });
  const [copy, own] = ["copy", "own"].map((n) => path.join(tmp("sg-late-"), n));
  copyOf(copy, { from: p.dir, main: p.main, head });
  gitIn(copy)("update-ref", MAIN, head);
  folderOf(own, { copy, sha: head, main: p.main });
  assert.equal(gitIn(own)("rev-parse", MAIN), p.main);
});

test("own-folder: what the checks and a reviewer change in their own .git does not reach the person's repository", async () => {
  const p = project();
  const other = p.g("commit-tree", `${p.main}^{tree}`, "-m", "shown instead");
  const change = (who) => `git config user.name ${who}; git config core.attributesFile /${who}; git replace -f ${p.main} HEAD; mkdir -p ${common}/info; echo "* -diff" > ${common}/info/attributes; echo x > ${common}/info/${who}`;
  // Left out: which branch the runner's own task branch tracks, written when it makes the leader's folder.
  const state = () => ({ config: p.g("config", "--local", "--list").split("\n").filter((l) => !l.startsWith(`branch.auto/${RUN}/`)), replaced: p.g("for-each-ref", "refs/replace"), info: existsSync(path.join(p.dir, ".git/info")) ? readdirSync(path.join(p.dir, ".git/info")).sort() : [] });
  const before = state();
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { during: change("checks"), reviewer: change("reviewer") });
  await x.go();
  assert.ok(x.read("asked") && x.read("checked") && other, "control: both ran");
  assert.deepEqual(state(), before);
  const repositories = (dir) => readdirSync(dir, { recursive: true }).filter((f) => /(^|\/)(\.git|objects)$/.test(f) && !/\.git\/./.test(f));
  assert.deepEqual(repositories(x.r.workDir()), ["wt/T-1/.git"], "only the leader's folder is left");
  assert.deepEqual(repositories(x.r.runDir), [], "no repository is left in the run's folder");
});

// ---------- what a folder with its own .git still needs from the person's checkout ----------

test("folder-needs: worktree-deps --main copies the dependencies of the checkout it names", () => {
  const p = project({ "frontend/package-lock.json": '{"lockfileVersion":3}\n', "frontend/package.json": "{}\n" });
  put(p.dir, "frontend/node_modules/x/index.js", "1\n");
  const own = cloneOf(p.origin).dir;
  const r = spawnSync(path.join(repo, "scripts", "worktree-deps"), ["--main", p.dir, own], { encoding: "utf8", env: plain });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /frontend copied from the main checkout/);
  assert.ok(existsSync(path.join(own, "frontend/node_modules/x/index.js")));
});

// The guard's answer to a reviewer in the folder `own` that writes `file`; main: the checkout the runner named.
const guardOf = (own, main, file) => spawnSync(process.execPath, [path.join(repo, "scripts", "lib", "guard.mjs")], {
  encoding: "utf8", input: JSON.stringify({ tool_name: "Write", tool_input: { file_path: file, content: "x" }, cwd: own, permission_mode: "auto" }),
  env: { ...plain, PMX_AUTO_HOME: process.env.PMX_AUTO_HOME, PMX_AUTO_RUN: RUN, PMX_AUTO_ROLE: "reviewer", PMX_AUTO_MAIN: main, CLAUDE_PROJECT_DIR: own },
});

test("folder-needs: a reviewer's guard keeps the person's checkout and the other task folders, and blocks every call when it cannot list them", () => {
  const p = project();
  const task = path.join(tmp("sg-task-"), "T-2");
  p.g("worktree", "add", "-q", "--detach", task);
  const own = cloneOf(p.origin).dir;
  const write = (file, main) => guardOf(own, main, file);
  for (const dir of [p.dir, task]) assert.equal(write(path.join(dir, "scripts", "x.mjs"), p.dir).status, 2, `${dir} is kept`);
  assert.equal(write(path.join(own, "notes.txt"), p.dir).status, 0, "control: its own folder is open");
  assert.equal(write(path.join(own, "notes.txt"), path.join(own, "nothing-here")).status, 2, "no list: blocked");
});

test("folder-needs: in a worktree of a bare clone a reviewer's guard still knows the person's folders", async () => {
  const from = project();
  const home = tmp("sg-bare-");
  const bare = path.join(home, "project.git");
  gitIn(home)("clone", "-q", "--bare", from.origin, bare);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"], ["remote.origin.fetch", "+refs/heads/*:refs/remotes/origin/*"]]) gitIn(bare)("config", k, v);
  gitIn(bare)("fetch", "-q", "origin");
  const dir = path.join(home, "work");
  gitIn(bare)("worktree", "add", "-q", "--detach", dir, MAIN);
  const x = runnerFor({ ...from, dir, g: gitIn(dir) }, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }));
  await x.go();
  const told = x.read("reviewer").split("|")[0];
  const own = cloneOf(from.origin).dir;
  const write = (file) => guardOf(own, told, file).status;
  assert.equal(write(path.join(own, "notes.txt")), 0, "the reviewer can work in its folder");
  assert.equal(write(path.join(dir, "scripts", "x.mjs")), 2, "the person's folder is kept");
});

test("folder-needs: the runner tells the checks and the reviewers which checkout is the person's, and names of their own for a server", async () => {
  const p = project();
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }));
  await x.go();
  const main = p.g("rev-parse", "--show-toplevel");
  const [first, ...own] = x.read("deps").trim().split("\n");
  assert.doesNotMatch(first, /--main/, "the leader's folder is a worktree of the checkout");
  assert.equal(own.length >= 2 && own.every((l) => l.startsWith(`--main ${main} `)), true, own.join("\n"));
  const [told, suffix] = x.read("reviewer").trim().split("\n")[0].split("|");
  const checks = x.read("checks").trim().split("\n")[0];
  assert.equal(realpathSync(told), main);
  assert.notEqual(suffix, checks, "two servers can run at the same time");
  // scripts/dev-up with that name, in a folder with its own .git: not the person's ports and containers.
  const docker = tmp("sg-docker-");
  exe(path.join(docker, "docker"), `#!/bin/sh\necho "$*" >> "${docker}/calls"\n`);
  for (const name of [suffix, checks]) {
    const own = cloneOf(p.origin).dir;
    put(own, "compose.yaml", "# scripts/compose-deploy\n");
    const up = spawnSync(path.join(repo, "scripts", "dev-up"), ["--root", own], { encoding: "utf8", env: { ...plain, PATH: `${docker}${path.delimiter}${plain.PATH}`, PMX_NAME_SUFFIX: name } });
    assert.equal(up.status, 0, up.stdout + up.stderr);
    assert.match(up.stdout, new RegExp(`compose project pmx-project-${name}: `), "a name of its own");
    assert.doesNotMatch(readFileSync(path.join(own, ".pmaster/state/dev-up/ports"), "utf8"), /=(5432|8080|3000|5005)$/m);
  }
});

test("folder-needs: origin/main, the tags and origin's address are there in the folder of the checks", async () => {
  const p = project();
  p.g("tag", "v1");
  const logs = tmp("sg-named-");
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { during: `{ git rev-parse origin/main; git describe --tags; git remote get-url origin; } > "${logs}/named"` });
  await x.go();
  assert.deepEqual(readFileSync(path.join(logs, "named"), "utf8").trim().split("\n"), [p.main, p.g("describe", "--tags", `refs/heads/auto/${RUN}/T-1`), p.origin]);
});

// ---------- when the commit cannot be read apart from the shared .git ----------

// Clones that do not hold every commit or file: git cannot copy a commit from them.
function incomplete() {
  const full = project();
  full.commit({ "a.txt": "b\n" });
  full.g("push", "-q", "origin", "HEAD:refs/heads/main");
  gitIn(full.origin)("config", "uploadpack.allowFilter", "true");
  return { full, clones: [["--depth", "1"], ["--filter=blob:none"]].map((how) => ({ how, clone: () => cloneOf(`file://${full.origin}`, ...how) })) };
}

test("not-copied: in a repository that does not hold every commit or file the task is held with the reason, and nothing is reviewed or pushed", async () => {
  for (const { how, clone } of incomplete().clones) for (const lang of LANGS) {
    const p = clone();
    const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { lang });
    await x.go();
    assert.equal(x.task.status, "held", `${how}`);
    assert.match(x.task.heldReason, /git fetch --unshallow/, `${how} ${lang}`);
    assert.doesNotMatch(x.task.heldReason, /sg-repo-|project/, "the report can be public: no folder of this computer");
    assert.ok(readLines(path.join(x.r.runDir, "log.jsonl")).some((l) => l.event === "not-copied" && l.problem), "the log on this computer keeps git's own words");
    assert.equal(x.read("asked"), "", "no reviewer is asked");
    assert.equal(branchOnOrigin(p), "", "nothing is pushed");
  }
});

test("not-copied: git's words in a reason name no folder of this computer and no login", () => {
  const said = [
    ["error: /srv/client/app did not send all necessary objects", "error: … did not send all necessary objects"],
    ["fatal: '/Volumes/My Disk/client/o.git' does not appear to be a git repository", "fatal: '…' does not appear to be a git repository"],
    ["cloning /srv/My Project/app/.git/objects: No space left on device", "cloning …: No space left on device"],
    ["fatal: file:///srv/client/o.git is gone", "fatal: … is gone"],
    ["fatal: C:\\Users\\me\\client is gone", "fatal: … is gone"],
    ["fatal: unable to access 'https://me:secret@example.com/o/r.git/': 403", "fatal: unable to access 'https://example.com/o/r.git/': 403"],
    ["git fetch did not bring 0123abcd", "git fetch did not bring 0123abcd"],
  ];
  for (const [text, shown] of said) assert.equal(publicWords(text, ["/srv/My Project/app"]), shown);
});

test("not-copied: scripts/pmx-auto check names such a repository and what to do", () => {
  const { full, clones } = incomplete();
  const line = (p, docsLanguage) => {
    put(p.dir, "workflow.config.json", JSON.stringify({ docsLanguage }));
    return readinessText(readiness(p.dir), docsLanguage).split("\n").filter((l) => l.includes("git fetch --unshallow"));
  };
  for (const lang of LANGS) assert.deepEqual(line(full, lang), [], lang);
  for (const { how, clone } of clones) {
    const p = clone();
    for (const lang of LANGS) {
      const said = line(p, lang);
      assert.equal(said.length, 1, `${how} ${lang}`);
      assert.match(said[0], /^✗ /);
    }
  }
});

// ---------- what a leader left in the shared .git ----------

// One session of the real leader step whose claude runs `act`; the task's reason and why the run stopped.
async function afterLeader(p, act, lang) {
  const x = runnerFor(p, null, { lang });
  process.env.FAKE_LEADER = act;
  await x.go();
  return { ...x, stopped: isStopped(x.r.dir), reason: x.task.heldReason ?? "", why: existsSync(x.r.p.stop) ? readFileSync(x.r.p.stop, "utf8") : "" };
}

test("left-behind: a file that changes what git shows holds the task and stops the run, and the reason names it", async () => {
  const cases = [["info/attributes", "echo '* -diff'"], ["shallow", "git rev-parse HEAD"]];
  for (const [file, text] of cases) for (const lang of LANGS) {
    const x = await afterLeader(project(), `mkdir -p ${common}/info; ${text} > ${common}/${file}`, lang);
    assert.ok(x.stopped, `${file} stops the run`);
    assert.equal(x.task.status, "held");
    assert.ok(x.reason.includes(`.git/${file}`), `${lang}: ${x.reason}`);
  }
});

test("left-behind: when the git config and the marks change together, both are in the reason and in why the run stopped", async () => {
  for (const lang of LANGS) {
    const p = project();
    const other = p.g("commit-tree", `${p.main}^{tree}`, "-m", "shown instead");
    const x = await afterLeader(p, `git config pmx.test 1; git replace ${p.main} ${other}`, lang);
    assert.equal(x.task.status, "held");
    for (const said of [textOf(lang).runner.gitConfigChanged, "git replace -l", "git replace -d"]) assert.ok(x.reason.includes(said), `${lang}: ${x.reason}`);
    assert.match(x.why, /git config/);
    assert.match(x.why, /git replace/);
  }
});

test("left-behind: files a person put there before the leader stop nothing", async () => {
  const p = project();
  p.hide();
  const x = await afterLeader(p, "true", "en");
  assert.equal(Boolean(x.stopped), false);
  assert.match(x.reason, /made no commits/, "the leader was asked again until the run gave up on the task");
  // Control: the same file with other content does.
  const y = await afterLeader(p, `echo x >> ${common}/info/attributes`, "en");
  assert.ok(y.stopped);
});

test("unreadable-mark: a file there that cannot be read holds the task and stops the run, without an error", async () => {
  for (const file of ["info/attributes", "info/grafts"]) {
    const x = await afterLeader(project(), `mkdir -p ${common}/${file}`, "en");
    assert.ok(x.stopped, `${file} stops the run`);
    assert.equal(x.task.status, "held");
    assert.ok(x.reason.includes(`.git/${file}`), x.reason);
  }
});

// ---------- the scripts, as their own processes ----------

test("audit-sees-tests: a removed assertion is found in a test file that git is told not to show", () => {
  const file = "scripts/test/x.test.mjs";
  const both = "assert.equal(one, 1);\nassert.equal(two, 2);\n";
  const ways = {
    committed: (p) => p.commit({ [file]: "assert.equal(one, 1);\n", ".gitattributes": HIDDEN }),
    "in the shared .git": (p) => { p.commit({ [file]: "assert.equal(one, 1);\n" }); p.hide(); },
    "moved to another name": (p) => {
      renameSync(path.join(p.dir, file), path.join(p.dir, "scripts/test/y y.test.mjs"));
      p.commit({ "scripts/test/y y.test.mjs": `${"// a line that stays\n".repeat(20)}assert.equal(one, 1);\n`, ".gitattributes": HIDDEN });
    },
    "beside a real binary file": (p) => p.commit({ [file]: "assert.equal(one, 1);\n", ".gitattributes": "*.mjs -diff\n", "logo.png": "\0\x01new" }),
  };
  for (const [how, change] of Object.entries(ways)) {
    const p = project({ [file]: how.startsWith("moved") ? `${"// a line that stays\n".repeat(20)}${both}` : both, "logo.png": "\0\x01old" });
    p.g("switch", "-qc", "feat/x");
    change(p);
    const r = spawnSync(path.join(repo, "scripts", "audit-run"), [p.dir, "--base", "main"], { encoding: "utf8", env: { ...plain, CI: "", GITHUB_ACTIONS: "" } });
    assert.equal(r.status, 1, `${how}: ${r.stdout}${r.stderr}`);
    assert.match(r.stdout, /removed-assertions +scripts\/test\/[xy ]+\.test\.mjs/, how);
  }
});

const hasGitleaks = spawnSync("sh", ["-c", "command -v gitleaks"]).status === 0;
// Locally skipped without gitleaks; in CI it must run (as in check-secrets.test.mjs).
const skip = !hasGitleaks && !process.env.CI ? "gitleaks not installed (run scripts/doctor)" : false;

test("secrets-seen: the scan finds a secret in a file that the committed attributes tell git not to show", { skip }, () => {
  const p = project();
  cpSync(path.join(repo, "scripts"), path.join(p.dir, "scripts"), { recursive: true, filter: (f) => !f.includes(`${path.sep}test${path.sep}`) });
  const secret = `GITHUB_TOKEN=${"ghp" + "_" + "x7Kq9Lm2Np4Rs6Tv" + "8Wy0Zb1Cd3Ef5Gh7Jk9M"}\n`; // built here so no real-looking key is committed
  const clean = p.commit({ ".gitattributes": HIDDEN });
  const scan = (...args) => spawnSync(path.join(p.dir, "scripts", "check-secrets"), args, { encoding: "utf8", env: plain });
  assert.equal(scan("history").status, 0, "control: nothing is found yet");
  put(p.dir, "config.txt", secret);
  p.g("add", "-A");
  const staged = scan("staged");
  p.g("commit", "-qm", "leak");
  for (const [how, r] of [["staged", staged], ["range", scan("range", `${clean}..HEAD`)], ["history", scan("history")]]) {
    assert.equal(r.status, 1, `${how}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /Secret found/, how);
  }
});
