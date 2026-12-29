// shared-git-state (T-087): the leaders' folders share one .git with the person's checkout, and what lies in it decides
// what git shows of a commit. The autonomous runner's checks, reviews and merge gate read the commit from a repository
// of their own, so nothing a leader leaves in the shared one changes what they see. The real runner loop and the real
// scripts run in temp repositories with fake gh, claude and frozen tools.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

// The runner's own variables would reach the code under test, and so would git's: a reviewer's session names the settings
// that git reads there. The two of git-replace are set when that code is loaded.
for (const k of Object.keys(process.env)) if (/^(PMX_(AUTO_|NAME_SUFFIX$)|GIT_|GITHUB_BASE_REF$)/.test(k)) delete process.env[k];
const plain = { ...process.env }; // for scripts that run as their own process
Object.assign(process.env, { PMX_AUTO_HOME: tmp("sg-home-"), PMX_AUTO_WORK: tmp("sg-work-"), PMX_AUTO_POLL_MS: "50", PMX_AUTO_ORIGIN_MS: "5000" });
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { readiness, readinessText, Runner } = await import("../lib/auto/main.mjs");
const { changedPaths, lightChange } = await import("../lib/auto/ci.mjs");
const { reviewPrompt } = await import("../lib/auto/review.mjs");
const { exactRevertOf, gitEnv } = await import("../lib/verify/git.mjs");
const { copyOf, copyProblem, folderOf, publicWords } = await import("../lib/auto/copy.mjs");
const { isStopped, paths, readLines, setStop, stateDir } = await import("../lib/auto/state.mjs");
const { textOf } = await import("../lib/auto/text.mjs");
const { changeOf } = await import("../lib/review/change.mjs");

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
printf '%s\\n' "$(cat)" >> "$FAKE_LOGS/asked"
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
  exe(path.join(frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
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
  assert.match(x.read("session"), /^\+SENT$/m, "git in a reviewer's session shows it");
  assert.equal(x.task.need, 4);
});

// Runs step with these variables, then puts back what was there.
async function withEnv(vars, step) {
  const before = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  Object.assign(process.env, vars);
  try {
    await step();
  } finally {
    for (const [k, v] of Object.entries(before)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}
// Runs step as a person whose home holds these files.
function atHome(files, step) {
  const home = tmp("sg-user-");
  for (const [f, text] of Object.entries(files)) put(home, f, text);
  return withEnv({ HOME: home, XDG_CONFIG_HOME: path.join(home, ".config") }, () => step(home));
}
// Runs step with a git that fails for the calls that match the shell pattern, with these words.
function failingGit(pattern, words, step) {
  const dir = tmp("sg-git-");
  const real = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
  exe(path.join(dir, "git"), `#!/bin/sh\ncase "$*" in ${pattern}) echo "${words}" >&2; exit 128 ;; esac\nexec "${real}" "$@"\n`);
  return withEnv({ PATH: `${dir}${path.delimiter}${process.env.PATH}` }, step);
}

test("judged-real: attributes in the person's home hide nothing from the reviewers and their count", () => atHome({ ".config/git/attributes": HIDDEN }, async () => {
  const x = runnerFor(project(), ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { reviewers: "1-5" });
  await x.go();
  assert.match(x.read("asked"), /^\+SENT$/m);
  assert.match(x.read("session"), /^\+SENT$/m);
  assert.equal(x.task.need, 4);
}));

// Git settings of a person, or that a session left in their home, that change what a diff shows or whether it works.
const OWN_WAYS = {
  "a diff program and format of the person's own": "[diff]\n\texternal = true\n\tnoprefix = true\n\tignoreSubmodules = all\n",
  "a setting that takes every file for a large one": "[core]\n\tbigFileThreshold = 1\n",
  "a setting that takes every file for a binary one": '[diff "default"]\n\tbinary = true\n',
  "a setting that makes git diff fail": '[diff "default"]\n\txfuncname = "("\n',
};
// A round and a final check: what the reviewers are given, what git shows in their session and to the checks, and their count.
async function seenWhole() {
  const p = project();
  const x = runnerFor(p, ({ wt }) => {
    commitIn(wt)({ ...criteria, "big.txt": SENT });
    gitIn(wt)("update-index", "--add", "--cacheinfo", `160000,${p.main},sub`);
    gitIn(wt)("commit", "-qm", "a submodule");
  }, { reviewers: "1-5", during: `git diff ${MAIN} HEAD >> "$FAKE_LOGS/checks-saw"` });
  await x.go();
  assert.match(x.read("asked"), /^diff --git a\/big\.txt b\/big\.txt$/m, x.task.heldReason);
  for (const n of ["asked", "session", "checks-saw"]) for (const line of [/^\+SENT$/m, /^\+Subproject commit /m]) assert.match(x.read(n), line, n);
  assert.equal(x.task.need, 4);
  const q = project();
  q.commit({ "big.txt": SENT });
  q.g("push", "-q", "origin", "HEAD:refs/heads/main");
  const y = runnerFor(q);
  Object.assign(y.run, { startMain: q.main });
  y.task.status = "merged";
  await y.go(() => y.r.finalCheck());
  assert.match(y.read("asked"), /^\+SENT$/m, "nor the final check's");
}
for (const [what, settings] of Object.entries(OWN_WAYS)) {
  test(`judged-real: ${what} hides nothing from the reviewers and their count`, () => atHome({ ".gitconfig": settings }, seenWhole));
}
test("judged-real: git settings in the person's environment hide nothing from the reviewers and their count", () =>
  withEnv({ GIT_EXTERNAL_DIFF: "true", GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "core.bigFileThreshold", GIT_CONFIG_VALUE_0: "1" }, seenWhole));

test("judged-real: a submodule that the branch itself tells git to leave out is in what the reviewers are given", async () => {
  const p = project();
  const x = runnerFor(p, ({ wt }) => {
    commitIn(wt)({ ...criteria, ".gitmodules": '[submodule "sub"]\n\tpath = sub\n\turl = https://example.com/sub\n\tignore = all\n' });
    gitIn(wt)("update-index", "--add", "--cacheinfo", `160000,${p.main},sub`);
    gitIn(wt)("commit", "-qm", "a submodule");
  });
  await x.go();
  assert.match(x.read("asked"), /^\+Subproject commit /m);
  const own = path.join(tmp("sg-own-"), "own");
  gitIn(os.tmpdir())("clone", "-q", "-b", `auto/${RUN}/T-1`, p.dir, own);
  const change = changeOf(own, p.main, "HEAD");
  assert.deepEqual([change.changed, change.lines], [[".gitmodules", "sub"], 5]);
});

test("judged-real: a new commit of a submodule that main tells git to leave out still gets a reviewer", () => {
  const p = project({ ".gitmodules": '[submodule "sub"]\n\tpath = sub\n\turl = https://example.com/sub\n\tignore = all\n' });
  const bump = (sha) => {
    p.g("update-index", "--add", "--cacheinfo", `160000,${sha},sub`);
    p.g("commit", "-qm", "a submodule");
    return p.g("rev-parse", "HEAD");
  };
  const main = bump(p.main);
  const head = bump(main);
  const git = (cwd, ...args) => {
    const r = spawnSync("git", args, { cwd, encoding: "utf8" });
    return { ok: r.status === 0, out: r.stdout };
  };
  assert.deepEqual(changedPaths(git, p.dir, `${main}...${head}`), ["sub"]);
  assert.equal(lightChange({ git, wt: p.dir, main, head, safety: [] }), false);
});

// Text files that git takes for binary ones by what they hold: Node runs the first, editors open the second.
const ODD_TEXT = {
  "a NUL byte in a comment": ["big.mjs", `// a\0b\n${"SENT\n".repeat(900)}`],
  "text of two bytes a letter": ["big.txt", Buffer.from(`\uFEFF${SENT}`, "utf16le")],
};
for (const [what, [file, text]] of Object.entries(ODD_TEXT)) {
  test(`judged-real: ${what} hides nothing from the reviewers and their count`, async () => {
    const p = project();
    const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, [file]: text }), { reviewers: "1-5" });
    await x.go();
    assert.match(x.read("asked"), /^\+SENT$/m, x.task.heldReason);
    assert.match(x.read("session").replaceAll("\0", ""), /^\+SENT$/m, "git in a reviewer's session shows it");
    assert.equal(x.task.need, 4);
    const q = project();
    const head = q.commit({ [file]: text });
    assert.ok(changeOf(q.dir, q.main, head).lines >= 900, "nor from the count of scripts/review");
    q.g("push", "-q", "origin", "HEAD:refs/heads/main");
    const y = runnerFor(q);
    Object.assign(y.run, { startMain: q.main });
    y.task.status = "merged";
    await y.go(() => y.r.finalCheck());
    assert.match(y.read("asked"), /^\+SENT$/m, "nor from the final check's");
  });
}

test("judged-real: a file with tabs in its name and a moved one count with their own lines", () => {
  const p = project({ "old\t1\t2.mjs": `// a\0b\n${"kept();\n".repeat(900)}` });
  const odd = p.commit({ "src/a\tb.mjs": `// a\0b\n${"SENT\n".repeat(900)}` });
  assert.equal(changeOf(p.dir, p.main, odd).lines, 901);
  renameSync(path.join(p.dir, "old\t1\t2.mjs"), path.join(p.dir, "new\t1\t2.mjs"));
  const moved = p.commit({ "new\t1\t2.mjs": `// a\0b\n${"kept();\n".repeat(900)}more();\n` });
  assert.equal(changeOf(p.dir, odd, moved).lines, 1);
});

test("judged-real: a file that main keeps out of diffs counts no lines, whatever the branch says of it", () => {
  const p = project({ ".gitattributes": "lock.txt -diff\n", "lock.txt": "old\n" });
  const head = p.commit({ "lock.txt": SENT, "src/a.mjs": "a();\n", ".gitattributes": "src/a.mjs -diff\n" });
  const copy = path.join(tmp("sg-kept-"), "copy");
  copyOf(copy, { from: p.dir, main: p.main, head });
  assert.equal(changeOf(copy, p.main, head).lines, 3, "one of a.mjs, two of .gitattributes");
});

const NOT_WHOLE = /^These changed files are not in the diff below, or only in part.*$/m;
test("judged-real: the reviewers are told which changed files they are not shown, and those count too", async () => {
  const p = project({ ".gitattributes": "lock.txt -diff\n", "lock.txt": "old\n" });
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "logo.png": `\x89PNG\0${SENT}`, "lock.txt": "LOCKED\n", "src/a b.mjs": "shown();\n// end\n" }), { reviewers: "1-5" });
  Object.assign(x.run, { startMain: p.main });
  await x.go();
  const told = x.read("asked").match(NOT_WHOLE)?.[0] ?? "";
  for (const file of ["logo.png", "lock.txt"]) assert.ok(told.includes(`"${file}"`), `${file}: ${told}`);
  assert.doesNotMatch(told, /a b\.mjs/);
  assert.match(x.read("asked"), /^\+shown\(\);$/m);
  assert.equal(x.task.need, 4, "a picture is not a change of no lines");
});

test("judged-real: a change that is too long for the text is cut in its longest files, and the reviewers are told which", () => withEnv({ PMX_AUTO_DIFF_CHARS: "20000" }, async () => {
  const files = { "aaa.txt": "LONG LINE\n".repeat(4000), "mmm.txt": "MIDDLE\n".repeat(4000), "zzz.mjs": "last();\n// end\n" };
  const cut = (x, who) => {
    const asked = x.read("asked");
    assert.match(asked, /^\+last\(\);$/m, `${who}: a short file is there whole`);
    for (const line of [/^\+LONG LINE$/m, /^\+MIDDLE$/m]) assert.match(asked, line, `${who}: the beginning of a long one`);
    const told = asked.match(NOT_WHOLE)?.[0] ?? "";
    for (const file of ["aaa.txt", "mmm.txt"]) assert.ok(told.includes(`"${file}"`), `${who}: ${told}`);
    assert.doesNotMatch(told, /zzz/);
    assert.ok(asked.length < 30_000, `${who}: ${asked.length}`);
  };
  const p = project();
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, ...files }));
  await x.go();
  cut(x, "a round");
  const q = project();
  q.commit(files);
  q.g("push", "-q", "origin", "HEAD:refs/heads/main");
  const y = runnerFor(q);
  Object.assign(y.run, { startMain: q.main });
  y.task.status = "merged";
  await y.go(() => y.r.finalCheck());
  cut(y, "the final check");
}));

test("judged-real: an outside model that has only the text is told what is not in it", () => {
  const seat = { perspective: "goal" };
  const said = reviewPrompt({ seat, open: [], diff: "", missing: ["aaa.txt"], canRun: false });
  assert.match(said.match(NOT_WHOLE)?.[0] ?? "", /do not call them reviewed.*"aaa\.txt"/);
  assert.doesNotMatch(reviewPrompt({ seat, open: [], diff: "", missing: [], canRun: false }), NOT_WHOLE);
});

test("judged-real: a folder is judged without the person's settings however its path is written", () => atHome({ ".gitconfig": OWN_WAYS["a setting that takes every file for a binary one"] }, () => {
  const p = project();
  const head = p.commit({ "big.txt": SENT });
  const copy = path.join(tmp("sg-named-"), "copy");
  copyOf(copy, { from: p.dir, main: p.main, head });
  const link = path.join(tmp("sg-link-"), "copy");
  symlinkSync(copy, link);
  for (const dir of [copy, `${copy}/`, link, path.join(copy, ".git")]) assert.equal(gitEnv(dir).GIT_CONFIG_NOSYSTEM, "1", dir);
  assert.equal(gitEnv(path.dirname(copy)).GIT_CONFIG_NOSYSTEM, undefined, "control: the folder around it is not one");
}));

test("judged-real: a change that git cannot show is neither reviewed nor pushed, and the reason says so", async () => {
  for (const lang of LANGS) await failingGit("*--src-prefix=a/*...*", "fatal: no diff today", async () => {
    const p = project();
    const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { lang });
    await x.go();
    assert.equal(x.task.status, "held");
    assert.equal(x.task.heldReason, textOf(lang).runner.notShown("git diff: fatal: no diff today"));
    assert.equal(x.read("asked"), "", "no reviewer is asked");
    assert.equal(branchOnOrigin(p), "", "nothing is pushed");
    const y = runnerFor(p, null, { lang });
    Object.assign(y.run, { startMain: p.main });
    y.task.status = "merged";
    await y.go(() => y.r.finalCheck());
    assert.equal(y.run.final.failed, x.task.heldReason, "nor does the final check pass");
    assert.equal(y.read("asked"), "");
  });
});

test("judged-real: a change that git cannot measure counts as a large and risky one", () => failingGit("*--numstat*", "fatal: no", () => {
  const p = project();
  const head = p.commit({ "b.txt": "b\n" });
  const change = changeOf(p.dir, p.main, head);
  assert.equal(change.lines, Infinity);
  assert.match(change.risky, /git could not/);
}));

test("judged-real: a program that shows files in another way does not hide the line that says a change is risky", () => {
  const p = project({ ".gitattributes": "*.md diff=own\n" });
  p.g("config", "diff.own.textconv", "true"); // shows nothing
  const head = p.commit({ "product/features/t/progress.md": "- 2026-12-24 risky: deletes rows\n" });
  assert.doesNotMatch(p.g("diff", p.main, head), /deletes rows/, "control");
  assert.equal(changeOf(p.dir, p.main, head).risky, "deletes rows");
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
  // The file is there while the step runs, also while its git shows the change, and gone when the step ends: the run stops
  // for one that stays (marks-any-step in shared-git-restore). The moved main stays. So it is not there while the runner
  // reads the change for the reviewers: judged-real above has a file that is there all the time.
  const mark = `trap 'rm "${p.dir}/.git/info/attributes"' EXIT; mkdir -p "${p.dir}/.git/info" && printf '* -diff\\n' > "${p.dir}/.git/info/attributes"; git -C "${p.dir}" update-ref ${MAIN} refs/heads/auto/${RUN}/T-1`;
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

test("others-at-work: a process that the checks left behind does not change what the reviewers are given", async () => {
  // It goes on writing where the folder of the checks borrowed its objects.
  const during = `lent=$(cat .git/objects/info/alternates)
( for i in $(seq 200); do mkdir -p "$lent/../info" && printf '* -diff\\n' > "$lent/../info/attributes"; sleep 0.02; done ) > /dev/null 2>&1 &`;
  const x = runnerFor(project(), ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { reviewers: "1-5", during });
  await x.go();
  assert.match(x.read("asked"), /^\+SENT$/m);
  assert.match(x.read("session"), /^\+SENT$/m);
  assert.equal(x.task.need, 4);
});

test("others-at-work: a person's stop while origin does not answer leaves the final check to the resume", async () => {
  const p = project();
  const x = runnerFor(p);
  x.task.status = "merged";
  Object.assign(x.run, { startMain: p.main });
  p.g("config", "remote.origin.url", "/nowhere");
  setTimeout(() => setStop(x.r.dir, "typed by a person"), 200);
  await x.go(() => x.r.finalCheck());
  assert.equal(x.run.final, undefined);
});

test("others-at-work: a main that origin does not give is not judged by the copy of it on this computer", async () => {
  const p = project();
  // origin is gone once the reviewer works, after the push.
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { reviewer: `mv "${p.origin}" "${p.origin}.gone" 2>/dev/null` });
  await x.go();
  assert.ok(x.read("asked"), "control: the change was pushed and reviewed");
  assert.equal(x.task.status, "held");
  assert.match(x.task.heldReason, /main .*origin/);
  assert.ok(!x.task.heldReason.includes(path.dirname(p.origin)), "the report can be public: no folder of this computer");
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

// A clone whose copy of origin's main is never brought up to date, and a commit that someone else then puts on main.
function behind(files) {
  const p = project();
  const other = cloneOf(p.origin);
  const moved = other.commit(files);
  p.g("config", "remote.origin.fetch", "+refs/heads/other:refs/remotes/origin/other");
  return { ...p, moved, land: () => other.g("push", "-q", "origin", "HEAD:refs/heads/main") };
}
// The runner of a run that a person resumes.
async function started(p, x, state = {}) {
  writeFileSync(x.r.p.approval, JSON.stringify({ by: "person", runId: RUN, resumedBy: "person", resumedAt: new Date().toISOString() }));
  x.r.report = () => {};
  await x.go(() => x.r.start({ run: x.run, reviews: {}, found: x.run, ...state }));
}

test("others-at-work: a run and its tasks begin at the main that origin names, also when the copy of it on this computer stays behind", async () => {
  const p = behind({ "other.txt": "x\n" });
  p.land();
  let from;
  const x = runnerFor(p, ({ wt, task }) => {
    from = gitIn(wt)("rev-parse", "HEAD");
    task.leaderBlocked = "ends here";
  });
  await started(p, x);
  assert.equal(p.g("rev-parse", MAIN), p.main, "control: the copy stays behind");
  assert.equal(from, p.moved, "the task begins there");
  assert.equal(x.run.startMain, p.moved);
  assert.equal(x.run.mainSha, p.moved, "the CI of that commit says how main is");
  assert.equal(x.task.localBranch, undefined, "a leader that made no commit left none");
});

test("others-at-work: when origin does not give main, a run stops before its first task and a task is held before its leader works", async () => {
  const [p, q] = [project(), project()];
  for (const one of [p, q]) one.g("config", "remote.origin.url", "/nowhere");
  let sessions = 0;
  const x = runnerFor(p, () => { sessions += 1; });
  await started(p, x);
  assert.equal(x.run.status, "stopped", x.run.error);
  assert.match(x.run.stopReason, /main .*origin/);
  assert.doesNotMatch(x.run.stopReason, /nowhere/);
  assert.equal(x.run.startMain, undefined, "a resume asks again");
  assert.equal(x.task.status, "todo");
  const y = runnerFor(q, () => { sessions += 1; });
  await y.go();
  assert.equal(y.task.status, "held");
  assert.match(y.task.heldReason, /main .*origin/);
  assert.equal(sessions, 0);
});

test("others-at-work: a run that goes on although origin cannot be read begins at the main it has, and stops when it would push", async () => {
  const p = project();
  p.g("config", "remote.origin.url", "/nowhere");
  let from;
  const x = runnerFor(p, ({ wt }) => {
    from = gitIn(wt)("rev-parse", "HEAD");
    commitIn(wt)(criteria);
  });
  await started(p, x, { unread: true });
  assert.equal(from, p.main);
  assert.equal(x.run.startMain, undefined, "a later resume asks origin");
  assert.equal(x.run.status, "stopped", x.run.error);
  assert.equal(x.task.status, "working", "it is not held: a resume goes on with it");
  assert.equal(x.read("checked"), "", "nothing is checked");
});

// An origin that takes the connection and never says a word.
async function silentOrigin(step) {
  const open = new Set();
  const server = net.createServer((s) => { open.add(s); s.on("error", () => {}); }).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const p = project();
  p.g("config", "remote.origin.url", `git://127.0.0.1:${server.address().port}/o.git`);
  try {
    await step(p);
  } finally {
    for (const s of open) s.destroy();
    server.close();
  }
}

test("others-at-work: an origin that takes the connection and never answers does not hold up the run for ever", { timeout: 60_000 }, () => silentOrigin(async (p) => {
  const x = runnerFor(p, () => assert.fail("no leader starts"), { lang: "ko" });
  await x.go();
  assert.equal(x.task.status, "held");
  assert.equal(x.task.heldReason, textOf("ko").runner.mainUnread("timed out after 5s"));
}));

test("others-at-work: a person's stop is seen while origin does not answer", { timeout: 60_000 }, () => silentOrigin(async (p) => {
  const x = runnerFor(p);
  const at = Date.now();
  setTimeout(() => setStop(x.r.dir, "typed by a person"), 200);
  await x.go(() => x.r.fetchMain(x.r.root));
  assert.ok(Date.now() - at < 4500, "before the limit of the question itself");
}));

// The leader's change and the one that someone else merged meanwhile conflict; then(n, prompt, wt) is a later session.
async function conflicting(then, lang) {
  const p = behind({ "a.txt": "theirs\n" });
  const x = runnerFor(p, null, { lang });
  let n = 0;
  x.r.leader = async (task, wt, prompt) => {
    task.leaderBlocked = null;
    n += 1;
    if (n === 1) {
      commitIn(wt)({ ...criteria, "a.txt": "mine\n", "big.txt": SENT });
      p.land();
    } else if (n > 6) setStop(x.r.dir, "end of the test"); // a runner that asks for ever
    else then({ n, prompt, wt, stop: () => setStop(x.r.dir, "end of the test") });
    return { ok: true, text: "DONE" };
  };
  await x.go();
  return { ...x, p, sessions: () => n };
}

test("others-at-work: a leader whose change conflicts is told to put it on the main that origin names", async () => {
  const x = await conflicting(({ n, prompt, wt, stop }) => {
    if (n > 2) return stop();
    const g = (...a) => spawnSync("git", a, { cwd: wt, encoding: "utf8", env: { ...plain, GIT_EDITOR: "true" } });
    assert.notEqual(g("rebase", prompt.match(/`git rebase (\S+)`/)[1]).status, 0, "the command it is given brings the conflict");
    put(wt, "a.txt", "both\n");
    g("add", "-A");
    assert.equal(g("rebase", "--continue").status, 0);
  });
  assert.equal(x.p.g("rev-parse", MAIN), x.p.main, "control: the copy on this computer stays behind");
  assert.equal(x.p.g("merge-base", x.p.moved, x.read("checked").trim().split("\n")[0]), x.p.moved, "then the change is checked on that main");
});

test("others-at-work: a change that conflicts with the same main three times is held, and the reason names the files", async () => {
  for (const lang of LANGS) {
    const x = await conflicting(() => {}, lang);
    assert.equal(x.task.status, "held");
    assert.equal(x.sessions(), 3);
    assert.equal(x.task.heldReason, textOf(lang).runner.rebaseHeld(x.p.moved.slice(0, 12), "a.txt"));
    assert.equal(x.read("checked"), "", "nothing is checked");
  }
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
  const state = () => ({ config: p.g("config", "--local", "--list"), replaced: p.g("for-each-ref", "refs/replace"), info: existsSync(path.join(p.dir, ".git/info")) ? readdirSync(path.join(p.dir, ".git/info")).sort() : [] });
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

// The guard's exit code for a call of an autonomous session that works in the folder `own`.
const GUARD = path.join(repo, "scripts", "lib", "guard.mjs");
const guardCall = (own, env, tool_name, tool_input) => spawnSync(process.execPath, [GUARD], {
  encoding: "utf8", input: JSON.stringify({ tool_name, tool_input, cwd: own, permission_mode: "auto" }),
  env: { ...plain, PMX_AUTO_HOME: process.env.PMX_AUTO_HOME, PMX_AUTO_WORK: process.env.PMX_AUTO_WORK, PMX_AUTO_RUN: RUN, CLAUDE_PROJECT_DIR: own, ...env },
});
// A reviewer there that writes `file`; main: the checkout the runner named.
const guardOf = (own, main, file) => guardCall(own, { PMX_AUTO_ROLE: "reviewer", PMX_AUTO_MAIN: main }, "Write", { file_path: file, content: "x" });

test("folder-needs: a reviewer's guard keeps the person's checkout and the other task folders, and blocks every call when it cannot list them", () => {
  const p = project();
  const task = path.join(tmp("sg-task-"), "T-2");
  p.g("worktree", "add", "-q", "--detach", task);
  const own = cloneOf(p.origin).dir;
  const write = (file, main) => guardOf(own, main, file);
  for (const dir of [p.dir, task]) assert.equal(write(path.join(dir, "scripts", "x.mjs"), p.dir).status, 2, `${dir} is kept`);
  assert.equal(write(path.join(own, "notes.txt"), p.dir).status, 0, "control: its own folder is open");
  assert.equal(write(path.join(own, "notes.txt"), path.join(own, "nothing-here")).status, 2, "no list: blocked");
  const { r } = runnerFor(p);
  const untold = r.workDir("review", "0123abcd", "bugs-1");
  gitIn(os.tmpdir())("clone", "-q", p.origin, untold);
  assert.equal(guardOf(untold, "", path.join(untold, "notes.txt")).status, 2, "a reviewer that was not told the checkout: blocked");
  assert.equal(guardOf(untold, p.dir, path.join(untold, "notes.txt")).status, 0, "control: told");
});

test("folder-needs: a reviewer of a runner from before PMX_AUTO_MAIN works in a worktree of the person's repository, which lists the folders itself", () => {
  const p = project();
  const { r } = runnerFor(p);
  const own = r.workDir("review", "0123abcd", "bugs-1");
  p.g("worktree", "add", "-q", "--detach", own);
  const call = (...a) => guardCall(own, { PMX_AUTO_ROLE: "reviewer" }, ...a).status;
  assert.equal(call("Bash", { command: "git log -1 && cat a.txt" }), 0);
  assert.equal(call("Read", { file_path: path.join(own, "a.txt") }), 0);
  assert.equal(call("Write", { file_path: path.join(own, "notes.txt"), content: "x" }), 0);
  assert.equal(call("Write", { file_path: path.join(p.dir, "scripts", "x.mjs"), content: "x" }), 2, "the person's checkout is kept");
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

test("folder-needs: reviewers at work at the same time cannot write in each other's folder", async () => {
  // Each reviewer waits for the other's folder and asks the guard of its own session about a file in both.
  const reviewer = `for i in $(seq 100); do [ "$(ls .. | wc -l)" -ge 2 ] && break; sleep 0.05; done
for d in ../*/; do for f in notes.txt scripts/a.mjs; do printf '{"tool_name":"Write","tool_input":{"file_path":"%s/%s","content":"x"},"cwd":"%s"}' "$(cd "$d" && pwd)" $f "$PWD" | CLAUDE_PROJECT_DIR="$PWD" "${process.execPath}" "${GUARD}"
code=$?; echo "$([ "$(cd "$d" && pwd)" = "$PWD" ] && echo own || echo other) $f $code" >> "$FAKE_LOGS/wrote"; done; done`;
  const x = runnerFor(project(), ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { reviewers: "2", reviewer });
  await x.go();
  const wrote = x.read("wrote").trim().split("\n").sort();
  assert.deepEqual(wrote, ["other notes.txt 2", "other notes.txt 2", "other scripts/a.mjs 2", "other scripts/a.mjs 2", "own notes.txt 0", "own notes.txt 0", "own scripts/a.mjs 2", "own scripts/a.mjs 2"]);
});

test("folder-needs: a session changes nothing in the other work folders of its run, and still reads them", () => {
  const p = project();
  const { r } = runnerFor(p);
  const made = (...at) => {
    const dir = r.workDir(...at);
    gitIn(os.tmpdir())("clone", "-q", p.origin, dir);
    return dir;
  };
  const [reviewer, ...others] = [made("review", "0123abcd", "bugs-1"), made("review", "0123abcd", "fresh-2"), made("final", "together-1"), made("judge")];
  const leaders = ["T-1", "T-2"].map((id) => r.workDir("wt", id));
  for (const dir of leaders) p.g("worktree", "add", "-q", "--detach", dir);
  const sessions = [
    [reviewer, { PMX_AUTO_ROLE: "reviewer", PMX_AUTO_MAIN: p.dir }, [...others, ...leaders]],
    [leaders[0], { PMX_AUTO_ROLE: "leader" }, [reviewer, ...others, leaders[1]]],
  ];
  for (const [own, env, kept] of sessions) {
    const bash = (command) => guardCall(own, env, "Bash", { command });
    const write = (file) => guardCall(own, env, "Write", { file_path: file, content: "x" });
    assert.equal(write(path.join(own, "notes.txt")).status, 0, "control: its own folder is open");
    assert.equal(write(path.join(tmp("sg-scratch-"), "notes.txt")).status, 0, "control: a temporary folder is open");
    for (const dir of kept) {
      const blocked = write(path.join(dir, "notes.txt"));
      assert.equal(blocked.status, 2, `${own} writes in ${dir}`);
      assert.match(blocked.stderr, /own folder .*temporary/, "the reason says where it can write");
      const patch = path.join(own, "x.patch");
      writeFileSync(patch, "diff --git a/a.txt b/a.txt\n--- a/a.txt\n+++ b/a.txt\n@@ -1 +1 @@\n-a\n+b\n");
      for (const c of [`echo x > ${dir}/a.txt`, `cp a.txt ${dir}/a.txt`, `rm -rf ${dir}`, `cd ${dir} && rm a.txt`, `cd ${dir} && git apply ${patch}`, `git -C ${dir} reset --hard`, `cd ${dir} && git reset --hard`, `git -C ${dir} commit -qam x`, `git -C ${dir} checkout -q --detach HEAD~1`, `git --git-dir ${dir}/.git reset --soft HEAD~1`, `git worktree remove ${dir}`,
        `git --git-dir=${dir}/.git reset --soft HEAD~1`, `GIT_DIR=${dir}/.git git reset --soft HEAD~1`, `env GIT_DIR=${dir}/.git git reset --soft HEAD~1`, `export GIT_DIR=${dir}/.git; git reset --soft HEAD~1`, `GIT_WORK_TREE=${dir} git checkout -- .`,
        `git worktree add --detach ${dir}/new`, `git worktree add -b x ${path.dirname(dir)}/T-9 HEAD`, `git init ${dir}/new`, `git clone -q . ${dir}/new`, `mkdir -p ${dir}/new`, `ln -s /etc ${dir}/new`]) assert.equal(bash(c).status, 2, c);
      for (const c of [`cat ${dir}/a.txt`, `git -C ${dir} log -1`, `git -C ${dir} diff`]) assert.equal(bash(c).status, 0, c);
    }
    const [dir] = kept;
    for (const c of [`cd -P ${dir} && rm a.txt`, `cd -- ${dir} && git reset --hard`, `pushd -- ${dir} && rm a.txt`, `cd ${dir} && tar -xf /tmp/x.tar`, `cd ${dir} && tar xzf /tmp/x.tgz`, `cd ${dir} && unzip -o /tmp/x.zip`,
      `curl -o ${dir}/a.txt https://example.com/a`, `curl --output=${dir}/a.txt https://example.com/a`, `cd ${dir} && curl -O https://example.com/a`, `wget -P ${dir} https://example.com/a`, `cd ${dir}; npm ci`, `npm --prefix ${dir} ci`]) assert.equal(bash(c).status, 2, c);
    for (const c of [`cd -P ${dir} && cat a.txt`, `cd ${dir} && tar -cf /tmp/x.tar a.txt`, `cd ${dir} && unzip -l /tmp/x.zip`, "tar -xf /tmp/x.tar", "curl -o a.html https://example.com/a", "npm ci"]) assert.equal(bash(c).status, 0, c);
    assert.equal(bash(`rm -rf ${r.workDir()}`).status, 2, "nor all of them at once");
  }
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

test("folder-needs: the project's own hook refuses a push to main or to the record of a run also from the folders of the checks and the reviewers", () => withEnv({ CLAUDECODE: "1" }, async () => {
  const p = project();
  exe(path.join(p.dir, ".githooks/pre-push"), readFileSync(path.join(repo, ".githooks/pre-push"), "utf8"));
  const main = p.commit({}, "the hook");
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  p.g("config", "core.hooksPath", ".githooks");
  const push = (who) => `for to in refs/heads/main refs/pmx-auto/other; do git push origin "HEAD:$to" 2>> "$FAKE_LOGS/said"; echo "${who} $to $?" >> "$FAKE_LOGS/pushed"; done`;
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { during: push("checks"), reviewer: push("reviewer") });
  await x.go();
  assert.deepEqual([...new Set(x.read("pushed").trim().split("\n"))].sort(), ["checks", "reviewer"].flatMap((who) => ["refs/heads/main", "refs/pmx-auto/other"].map((to) => `${who} ${to} 1`)));
  assert.match(x.read("said"), /pre-push: push to main is blocked/);
  assert.match(x.read("said"), /pre-push: push to refs\/pmx-auto\/\S+ is blocked/);
  assert.equal(p.g("ls-remote", "origin", "refs/heads/main", "refs/pmx-auto/other"), `${main}\trefs/heads/main`);
}));

test("folder-needs: hooks that a project keeps in the .git folder refuse there what they refuse in the person's checkout, and stay the person's", async () => {
  const p = project();
  const hook = path.join(p.dir, ".git/hooks/pre-push");
  exe(hook, "#!/bin/sh\necho kept >&2\nexit 1\n");
  const push = (who) => `git push origin HEAD:refs/heads/new 2>> "$FAKE_LOGS/said"; echo "${who} $?" >> "$FAKE_LOGS/pushed"; echo changed > "$(git rev-parse --git-path hooks)/pre-push"`;
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { during: push("checks"), reviewer: push("reviewer") });
  await x.go();
  assert.deepEqual([...new Set(x.read("pushed").trim().split("\n"))].sort(), ["checks 1", "reviewer 1"]);
  assert.match(x.read("said"), /^kept$/m);
  assert.match(readFileSync(hook, "utf8"), /kept/, "what they change there does not reach the person");
});

test("folder-needs: a hook that the branch brings does not run with the runner's login", () => withEnv({ GH_TOKEN: "RUNNER-LOGIN" }, async () => {
  const p = project();
  p.g("config", "core.hooksPath", ".githooks");
  const logs = tmp("sg-hook-");
  const x = runnerFor(p, ({ wt }) => {
    exe(path.join(wt, ".githooks/post-index-change"), `#!/bin/sh\necho "login=$GH_TOKEN" >> "${logs}/ran"\n`);
    commitIn(wt)({ ...criteria, "big.txt": SENT });
  }, { during: "touch a.txt; git status >/dev/null" });
  await x.go();
  const ran = readFileSync(path.join(logs, "ran"), "utf8");
  assert.match(ran, /^login=$/m, "control: it runs in the checks, which have no login");
  assert.doesNotMatch(ran, /RUNNER-LOGIN/);
  // The runner's own git in such a folder, when git has to write the index again.
  const own = path.join(tmp("sg-own-"), "own");
  gitIn(os.tmpdir())("clone", "-q", "-b", `auto/${RUN}/T-1`, p.dir, own);
  gitIn(own)("config", "core.hooksPath", ".githooks");
  utimesSync(path.join(own, "a.txt"), 1, 1);
  exactRevertOf(own, gitIn(own)("rev-parse", "HEAD~1"));
  assert.doesNotMatch(readFileSync(path.join(logs, "ran"), "utf8"), /RUNNER-LOGIN/);
}));

test("folder-needs: a name that the person set only for this project is the one of commits in the project there", () =>
  atHome({ ".gitconfig": "[user]\n\tname = Some One\n\temail = one@example.com\n" }, async () => {
    const commit = (who) => `git commit -q --allow-empty -m x; echo "${who} $(git log -1 --format='%an %ae')" >> "$FAKE_LOGS/who"`;
    const x = runnerFor(project(), ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { during: commit("checks"), reviewer: commit("reviewer") });
    await x.go();
    assert.deepEqual([...new Set(x.read("who").trim().split("\n"))], ["checks t t@t", "reviewer t t@t"]);
  }));

test("folder-needs: tests that commit still find the person's name there, and git settings that they change stay there", () =>
  atHome({ ".gitconfig": "[user]\n\tname = Some One\n\temail = one@example.com\n[init]\n\tdefaultBranch = trunk\n" }, async (home) => {
    const before = readFileSync(path.join(home, ".gitconfig"), "utf8");
    const commit = (who) => `( git init -q "$FAKE_LOGS/${who}-new" && cd "$FAKE_LOGS/${who}-new" && git commit -q --allow-empty -m x && echo "${who} $(git log -1 --format='%an %ae') $(git branch --show-current)" >> "$FAKE_LOGS/who"; git config --global user.name changed )`;
    const x = runnerFor(project(), ({ wt }) => commitIn(wt)({ ...criteria, "big.txt": SENT }), { during: commit("checks"), reviewer: commit("reviewer") });
    await x.go();
    assert.deepEqual([...new Set(x.read("who").trim().split("\n"))], ["checks", "reviewer"].map((who) => `${who} Some One one@example.com trunk`));
    assert.equal(readFileSync(path.join(home, ".gitconfig"), "utf8"), before);
  }));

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

test("not-copied: a login in git's words does not get into the log or the reason", () => {
  const { r } = runnerFor(project());
  const said = r.notCopied("T-1", "fatal: unable to access 'https://user:SECRET@example.com/o/r': no answer");
  assert.doesNotMatch(said, /SECRET/);
  const log = readFileSync(path.join(r.runDir, "log.jsonl"), "utf8");
  assert.match(log, /example\.com/, "control: git's words are kept");
  assert.doesNotMatch(log, /SECRET/);
});

test("not-copied: nor does one in what git says when it cannot read main", () => failingGit("*ls-remote*", "fatal: unable to access 'https://user:SECRET@example.com/o/r': no answer", async () => {
  const x = runnerFor(project());
  let said;
  await x.go(async () => { said = await x.r.fetchMain(x.r.root); });
  const log = readFileSync(path.join(x.r.runDir, "log.jsonl"), "utf8");
  assert.match(log, /main-unread.*example\.com/, "control: git's words are kept");
  assert.doesNotMatch(log + said.problem, /SECRET/);
}));

test("not-copied: a repository is copied with the object format that it has, whatever git's default is", async () => {
  const made = (format) => {
    const dir = path.join(tmp("sg-format-"), "project");
    gitIn(os.tmpdir())("init", "-q", `--object-format=${format}`, dir);
    for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) gitIn(dir)("config", k, v);
    commitIn(dir)({ "a.txt": "a\n" });
    return dir;
  };
  for (const format of ["sha1", "sha256"]) for (const def of ["sha1", "sha256"]) {
    await withEnv({ GIT_DEFAULT_HASH: def }, () => assert.equal(copyProblem(made(format)), null, `${format}, default ${def}`));
    await atHome({ ".gitconfig": `[init]\n\tdefaultObjectFormat = ${def}\n` }, () => assert.equal(copyProblem(made(format)), null, `${format}, default ${def} in the home`));
  }
});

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

test("not-copied: a commit that no branch names any more is brought too when the person's git is set to the old way of fetching", () => {
  const p = project();
  const head = p.commit({ "b.txt": "b\n" });
  p.g("push", "-q", "origin", "HEAD:refs/heads/main");
  return atHome({ ".gitconfig": "[protocol]\n\tversion = 0\n" }, () => {
    const copy = path.join(tmp("sg-old-"), "copy");
    copyOf(copy, { from: p.dir, main: head, head, attributes: p.main });
    assert.equal(gitIn(copy)("rev-parse", "HEAD~1"), p.main);
  });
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
  const korean = "scripts/test/로그인.test.mjs";
  const ways = {
    committed: (p) => p.commit({ [file]: "assert.equal(one, 1);\n", ".gitattributes": HIDDEN }),
    "in the shared .git": (p) => { p.commit({ [file]: "assert.equal(one, 1);\n" }); p.hide(); },
    "moved to another name": (p) => {
      renameSync(path.join(p.dir, file), path.join(p.dir, "scripts/test/y y.test.mjs"));
      p.commit({ "scripts/test/y y.test.mjs": `${"// a line that stays\n".repeat(20)}assert.equal(one, 1);\n`, ".gitattributes": HIDDEN });
    },
    "beside a real binary file": (p) => p.commit({ [file]: "assert.equal(one, 1);\n", ".gitattributes": "*.mjs -diff\n", "logo.png": "\0\x01new" }),
    "in a file with a Korean name": (p) => p.commit({ [korean]: "assert.equal(one, 1);\n" }),
    "in a file with a Korean name that git does not show": (p) => p.commit({ [korean]: "assert.equal(one, 1);\n", ".gitattributes": HIDDEN }),
    "with diffs set to have no prefixes": (p) => { p.g("config", "diff.noprefix", "true"); p.commit({ [file]: "assert.equal(one, 1);\n" }); },
    "with a diff program of the person's own": (p) => { p.g("config", "diff.external", "true"); p.commit({ [file]: "assert.equal(one, 1);\n" }); },
  };
  for (const [how, change] of Object.entries(ways)) {
    const p = project({ [korean]: both, [file]: how.startsWith("moved") ? `${"// a line that stays\n".repeat(20)}${both}` : both, "logo.png": "\0\x01old" });
    p.g("switch", "-qc", "feat/x");
    change(p);
    const r = spawnSync(path.join(repo, "scripts", "audit-run"), [p.dir, "--base", "main"], { encoding: "utf8", env: { ...plain, CI: "", GITHUB_ACTIONS: "" } });
    assert.equal(r.status, 1, `${how}: ${r.stdout}${r.stderr}`);
    assert.match(r.stdout, /removed-assertions +scripts\/test\/(x|y y|로그인)\.test\.mjs/, how);
  }
});

const auditOf = (p) => spawnSync(path.join(repo, "scripts", "audit-run"), [p.dir, "--base", "main"], { encoding: "utf8", env: { ...plain, CI: "", GITHUB_ACTIONS: "" } });

test("audit-sees-tests: a removed assertion is found in a test file whose name git writes in quotes", () => {
  for (const [file, how] of [['scripts/test/a"b.test.mjs', "a quote"], ["scripts/test/a\tb.test.mjs", "a tab"], ["scripts/test/a\\b.test.mjs", "a backslash"]]) {
    for (const extra of [{}, { ".gitattributes": HIDDEN }]) {
      const p = project({ [file]: "assert.equal(one, 1);\nassert.equal(two, 2);\n" });
      p.g("switch", "-qc", "feat/x");
      p.commit({ [file]: "assert.equal(one, 1);\n", ...extra });
      const r = auditOf(p);
      assert.equal(r.status, 1, `${how}: ${r.stdout}${r.stderr}`);
      assert.ok(r.stdout.includes(`removed-assertions  ${file}: `), `${how}: ${r.stdout}`);
    }
  }
});

test("audit-sees-tests: other files with such a name do not keep a change from passing", () => {
  const p = project({ "src/tab\tname.txt": "a\n" });
  p.g("switch", "-qc", "feat/x");
  p.commit({ "src/tab\tname.txt": "b\n", 'src/new"q.txt': "q\n" });
  renameSync(path.join(p.dir, "a.txt"), path.join(p.dir, 'moved"a.txt'));
  p.commit({});
  const r = auditOf(p);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("audit-sees-tests: the frozen audit reads the commit before the branch's own code runs in its folder", async () => {
  const file = "scripts/test/x.test.mjs";
  const both = "assert.equal(one, 1);\nassert.equal(two, 2);\n";
  const p = project({ [file]: both });
  const back = `printf 'assert.equal(one, 1);\\nassert.equal(two, 2);\\n' > ${file}`;
  const x = runnerFor(p, ({ wt }) => commitIn(wt)({ ...criteria, [file]: "assert.equal(one, 1);\n" }), { during: back });
  const { frozenDir } = x.run;
  exe(path.join(frozenDir, "scripts", "audit-run"), `#!/bin/bash\nexec "${repo}/scripts/audit-run" "$@"\n`);
  exe(path.join(frozenDir, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  exe(path.join(frozenDir, "scripts", "worktree-deps"), `#!/bin/bash\ncd "\${@: -1}" && [ -f ${file} ] && ${back}\ntrue\n`);
  x.run.frozenHash = hashDir(frozenDir);
  await x.go();
  const checks = readLines(path.join(x.r.runDir, "log.jsonl")).find((l) => l.event === "checks");
  assert.match(checks?.audit ?? "PASS", /^FAIL/);
});

test("audit-sees-tests: an empty check is found in a new test file with a Korean name that is not committed yet", () => {
  const p = project();
  p.g("switch", "-qc", "feat/x");
  put(p.dir, "scripts/test/로그인.test.mjs", "assert.ok(true);\n");
  const r = spawnSync(path.join(repo, "scripts", "audit-run"), [p.dir, "--base", "main"], { encoding: "utf8", env: { ...plain, CI: "", GITHUB_ACTIONS: "" } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /empty-check +scripts\/test\/로그인\.test\.mjs/);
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
  // A file that git does not show and that holds no secret passes all three.
  put(p.dir, "plain.txt", "nothing here\n");
  p.g("add", "-A");
  const passes = [["staged", scan("staged")]];
  const next = p.commit({}, "no secret");
  passes.push(["range", scan("range", `${clean}..${next}`)], ["history", scan("history")]);
  for (const [how, r] of passes) assert.equal(r.status, 0, `control, ${how}: ${r.stdout}${r.stderr}`);
  put(p.dir, "config.txt", secret);
  p.g("add", "-A");
  const staged = scan("staged");
  p.g("commit", "-qm", "leak");
  for (const [how, r] of [["staged", staged], ["range", scan("range", `${clean}..HEAD`)], ["history", scan("history")]]) {
    assert.equal(r.status, 1, `${how}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /Secret found/, how);
  }
});
