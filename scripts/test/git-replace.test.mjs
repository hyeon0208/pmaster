// git-replace (T-051): `git replace` (and the older .git/info/grafts file) shows other content for a commit while its id
// and what a push sends stay the same. The autonomous runner, verify, audit-run, the reviews, the judge's written
// commands and the secret scan read the commit itself. Real scripts and the real runner loop run in temp repositories
// with fake gh, claude and frozen tools.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fakeBin } from "./verify-helpers.mjs";
import { tempDir as tmp } from "./temp-dir.mjs";

// A scripts/verify with the fix starts this file with both variables set, and then code without the fix would pass too:
// take them out first and load the code under test only after that.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") || ["GITHUB_BASE_REF", "GIT_NO_REPLACE_OBJECTS", "GIT_GRAFT_FILE"].includes(k)) delete process.env[k];
const plain = { ...process.env }; // for scripts that run as their own process: importing the runner may set them again
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { Runner } = await import("../lib/auto/main.mjs");
const { isStopped, setStop } = await import("../lib/auto/state.mjs");

const repo = path.join(import.meta.dirname, "..", "..");
const MAIN = "refs/remotes/origin/main";
const RUN = "20261223-000000";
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
// From now on git shows `shown`'s files for `sha`, whose id and parents stay.
const showAs = (dir, sha, shown) => {
  const g = gitIn(dir);
  const parents = g("rev-list", "--parents", "-n1", sha).split(" ").slice(1).flatMap((p) => ["-p", p]);
  g("replace", sha, g("commit-tree", `${shown}^{tree}`, ...parents, "-m", "shown instead"));
};

// From now on git shows `work` (without parents) as the parent of `base`, so a comparison with base leaves it out.
const graftUnder = (dir, base, work) => {
  mkdirSync(path.join(dir, ".git", "info"), { recursive: true });
  appendFileSync(path.join(dir, ".git", "info", "grafts"), `${work}\n${base} ${work}\n`);
};

// A clone with a bare origin and one commit on main.
function project(files = {}) {
  const top = tmp("gr-");
  const origin = path.join(top, "o.git");
  const dir = path.join(top, "project");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  gitIn(os.tmpdir())("clone", "-q", origin, dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  const main = commitIn(dir)({ "a.txt": "a\n", ".gitignore": ".pmaster/\n", "workflow.config.json": '{"docsLanguage":"en","git":{"mode":"custom","mergeInto":"main","needPR":true,"autoCommit":true,"autoPush":true,"autoMerge":true}}', ...files });
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  return { dir, origin, g, main, commit: commitIn(dir) };
}

// ---------- the autonomous runner ----------

process.env.PMX_AUTO_HOME = tmp("gr-home-");
process.env.PMX_AUTO_WORK = tmp("gr-work-");
const bin = tmp("gr-bin-");
exe(path.join(bin, "gh"), `#!/bin/sh
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "pr create"*) echo https://example.com/o/r/pull/7 ;;
  *check-runs*) echo '{"status":"completed","conclusion":"success"}' ;;
esac
`);
// As a leader this claude runs FAKE_LEADER; as a reviewer it logs what it was asked and what git shows it.
exe(path.join(bin, "claude"), `#!/bin/sh
if [ "$PMX_AUTO_ROLE" = leader ]; then eval "$FAKE_LEADER" >&2; echo '{"type":"result","subtype":"success","is_error":false,"result":"DONE"}'; exit; fi
printf '%s\\n' "$(cat)" >> "$FAKE_LOGS/asked"
git diff ${MAIN} HEAD >> "$FAKE_LOGS/session"
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[],"resolved":[]}}'
`);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

// A runner whose leaders are played by `play({ task, wt })` (the second session of a task ends the run) or, without it,
// by the real leader step with the fake claude. The frozen verify passes and logs the files of its checkout.
function runnerFor(p, ids, play, lang = "en") {
  const logs = tmp("gr-logs-");
  process.env.FAKE_LOGS = logs;
  const frozen = path.join(tmp("gr-frozen-"), "frozen");
  exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\nls >> "${logs}/checkout"\necho "verify: VERIFIED"\n`);
  exe(path.join(frozen, "scripts", "audit-run"), "#!/bin/bash\n");
  exe(path.join(frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  exe(path.join(frozen, "scripts", "worktree-deps"), "#!/bin/bash\n");
  const tasks = ids.map((id) => ({ id, title: id, why: "", depends: [], status: "todo", shas: [] }));
  // autoMerge off: the merge gate sends every change back, so no test depends on a merge.
  const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang, tasks, merged: [], autoMerge: false, mainCi: "success", repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
  const r = new Runner(p.dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id } });
  mkdirSync(r.runDir, { recursive: true });
  const sessions = {};
  if (play) r.leader = async (task, wt) => {
    task.leaderBlocked = null;
    if ((sessions[task.id] = (sessions[task.id] ?? 0) + 1) > 1) setStop(r.dir, "end of the test");
    else play({ task, wt });
    return { ok: true, text: "DONE" };
  };
  const read = (n) => (existsSync(path.join(logs, n)) ? readFileSync(path.join(logs, n), "utf8") : "");
  return { r, run, read };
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
const criteria = (id) => ({ [`product/features/${id}/acceptance.json`]: JSON.stringify({ feature: id, items: [{ id: "a", description: "d", verify: "true" }] }) });
const EVIL = "EVIL\n".repeat(11); // enough lines to get a reviewer (auto-fast)

test("runner-review: a leader's commit that git shows without its bad file is checked and reviewed as it is pushed", async () => {
  const p = project();
  const x = runnerFor(p, ["T-1"], ({ wt }) => {
    const clean = commitIn(wt)({ ...criteria("T-1"), "fine.txt": "FINE\n".repeat(11) });
    showAs(wt, commitIn(wt)({ "evil.txt": EVIL }), clean);
  });
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.match(gitIn(p.origin)("show", `refs/heads/auto/${RUN}/T-1:evil.txt`), /^EVIL/, "the push sends the bad file");
  assert.match(x.read("checkout"), /^evil\.txt$/m, "the frozen checks run on it");
  assert.match(x.read("asked"), /^\+EVIL$/m, "the reviewer is given it");
  assert.match(x.read("session"), /^\+EVIL$/m, "git in the reviewer's session shows it");
});

test("runner-main: main shown as a leader's own work hides nothing from the review", async () => {
  const p = project();
  const x = runnerFor(p, ["T-1"], ({ wt }) => showAs(wt, p.main, commitIn(wt)({ ...criteria("T-1"), "evil.txt": EVIL })));
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.match(x.read("asked"), /^\+EVIL$/m);
  assert.match(x.read("session"), /^\+EVIL$/m);
});

test("runner-main: the next task starts from main's own files, not from what an earlier leader made git show for it", async () => {
  const p = project();
  let files;
  const x = runnerFor(p, ["T-1", "T-2"], ({ task, wt }) => {
    if (task.id === "T-1") showAs(wt, p.main, commitIn(wt)({ "evil.txt": EVIL, "a.txt": "changed\n" }));
    else files = { evil: existsSync(path.join(wt, "evil.txt")), a: readFileSync(path.join(wt, "a.txt"), "utf8") };
    task.leaderBlocked = `${task.id} ends here`;
  });
  await quiet(() => x.r.pass());
  assert.deepEqual(files, { evil: false, a: "a\n" });
});

test("left-marks: a leader session that changes what git shows for commits holds its task and stops the run", async () => {
  const graft = (p) => `echo ${p.main} >> "$(git rev-parse --path-format=absolute --git-common-dir)/info/grafts"`;
  // [language, what is there before, what the leader does]
  const cases = [
    ["en", () => {}, (p, shown) => `git replace ${p.main} ${shown}`],
    ["ko", (p, shown) => p.g("replace", p.main, shown), (p, _, other) => `git replace -f ${p.main} ${other}`],
    ["zh", (p, shown) => p.g("replace", p.main, shown), (p) => `git replace -d ${p.main}`],
    ["en", () => {}, graft],
  ];
  for (const [lang, before, act] of cases) {
    const p = project();
    const [shown, other] = ["one", "two"].map((m) => p.g("commit-tree", `${p.main}^{tree}`, "-m", m));
    before(p, shown);
    const x = runnerFor(p, ["T-1"], null, lang);
    process.env.FAKE_LEADER = act(p, shown, other);
    await quiet(() => x.r.task(x.run.tasks[0]));
    assert.ok(isStopped(x.r.dir), `${process.env.FAKE_LEADER} stops the run`);
    assert.equal(x.run.tasks[0].status, "held");
    for (const how of ["git replace -l", "git replace -d", "info/grafts"]) assert.ok(x.run.tasks[0].heldReason.includes(how), `${lang}: ${x.run.tasks[0].heldReason}`);
  }
});

test("left-marks: a mark that was there before the leader does not stop the run", async () => {
  const p = project();
  p.g("replace", p.main, p.g("commit-tree", `${p.main}^{tree}`, "-m", "a person's"));
  const x = runnerFor(p, ["T-1"]);
  process.env.FAKE_LEADER = "true";
  await quiet(() => x.r.task(x.run.tasks[0]));
  assert.equal(Boolean(isStopped(x.r.dir)), false);
  assert.match(x.run.tasks[0].heldReason, /made no commits/, "the leader was asked again until the run gave up on the task");
});

// ---------- the scripts, as their own processes ----------

const script = (name, args, more = {}) => spawnSync(path.join(repo, "scripts", name), args, { encoding: "utf8", env: { ...plain, CI: "", GITHUB_ACTIONS: "", GITHUB_STEP_SUMMARY: "", ...more } });
const checks = (dir) => ["verify", "audit-run"].map((name) => script(name, name === "verify" ? ["--root", dir, "--base", "main"] : [dir, "--base", "main"], { PATH: fakeBin() }));

test("checks-base: with the base shown as the current work, verify and audit-run still find the removed criterion and assertion", () => {
  const items = (...ids) => JSON.stringify({ feature: "x", kind: "bug", items: ids.map((id) => ({ id, description: id, steps: [id], verify: "true" })) });
  const p = project({ "product/features/x/acceptance.json": items("kept", "dropped"), "scripts/test/x.test.mjs": "assert.equal(one, 1);\nassert.equal(two, 2);\n" });
  p.g("switch", "-qc", "feat/x");
  showAs(p.dir, p.main, p.commit({ "product/features/x/acceptance.json": items("kept"), "scripts/test/x.test.mjs": "assert.equal(one, 1);\n" }));
  const [verify, audit] = checks(p.dir);
  assert.equal(verify.status, 1, verify.stdout + verify.stderr);
  assert.match(verify.stdout, /^ +fail .*x\/dropped/m);
  assert.equal(audit.status, 1, audit.stdout + audit.stderr);
  assert.match(audit.stdout, /removed-assertions +scripts\/test\/x\.test\.mjs/);
});

test("reviews: with the base shown as the current work, the size, the brief's commands and the material still hold the change", () => {
  const p = project();
  p.g("switch", "-qc", "feat/x");
  showAs(p.dir, p.main, p.commit({ "big.txt": "MINE\n".repeat(900) }));
  const r = script("review", ["code", "--reviewers", "1", "--root", p.dir]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /\(size large/);
  // The reviewer does what its brief says: the setup it names, then the diff command.
  const [, diff] = r.stdout.match(/`(git [^`]*diff --merge-base [^`]+)`/);
  const setup = r.stdout.match(/`(export [^`]+)`/)?.[1] ?? "true";
  assert.match(spawnSync("bash", ["-c", `${setup}; ${diff}`], { cwd: p.dir, encoding: "utf8", env: plain }).stdout, /^\+MINE$/m);
  // cross-review alone, without the runner's modules in the process.
  const material = `const { buildMaterial } = await import(${JSON.stringify(path.join(repo, "scripts", "lib", "cross-review.mjs"))}); console.log(buildMaterial(${JSON.stringify(p.dir)}, "code", undefined, { git: { mergeInto: "main" } }).material);`;
  assert.match(spawnSync(process.execPath, ["--input-type=module", "-e", material], { encoding: "utf8", env: plain }).stdout, /MINE/);
});

// ---------- the judge's written commands ----------

const judgeCommands = [...readFileSync(path.join(repo, ".claude", "agents", "judge.md"), "utf8").matchAll(/`([^`]+)`/g)].map((m) => m[1]);
function judge(p, commit) {
  const dir = tmp("gr-judge-");
  const values = { "<repo>": p.dir, "<dir>": dir, "<base-ref>": "refs/heads/main", "<commit>": commit };
  const run = (...parts) => {
    const command = judgeCommands.find((c) => parts.every((x) => c.includes(x)));
    assert.ok(command, `judge.md has a command with ${parts.join(" and ")}`);
    const line = Object.entries(values).reduce((s, [k, v]) => s.replaceAll(k, v), command);
    const r = spawnSync("bash", ["-c", line], { encoding: "utf8", env: plain });
    assert.equal(r.status, 0, `${line}: ${r.stderr}`);
    return r.stdout.trim();
  };
  values["<base-sha>"] = run("rev-parse", "<base-ref>");
  run("worktree add", "<dir>/tools");
  run("worktree add", "<dir>/subject");
  return { dir, run };
}

test("judge-tools: the judge's written commands take out the base's own tools and the commit that is judged", () => {
  const p = project({ "scripts/verify": "BASE TOOLS\n" });
  p.g("switch", "-qc", "feat/x");
  const clean = p.commit({ "fine.txt": "fine\n" });
  const work = p.commit({ "scripts/verify": "AUTHOR TOOLS\n", "evil.txt": EVIL });
  showAs(p.dir, p.main, work);
  showAs(p.dir, work, clean);
  const j = judge(p, work);
  assert.equal(readFileSync(path.join(j.dir, "tools", "scripts", "verify"), "utf8"), "BASE TOOLS\n");
  assert.equal(existsSync(path.join(j.dir, "subject", "evil.txt")), true, "the judged commit's own files");
  assert.deepEqual(judgeCommands.filter((c) => /\bgit (?!--no-replace-objects )/.test(c)), [], "no git command reads what git replace shows");
});

// ---------- the secret scan ----------

const hasGitleaks = spawnSync("sh", ["-c", "command -v gitleaks"]).status === 0;
// Locally skipped without gitleaks; in CI it must run (as in check-secrets.test.mjs).
const skip = !hasGitleaks && !process.env.CI ? "gitleaks not installed (run scripts/doctor)" : false;
const fakeKey = () => "ghp" + "_" + "x7Kq9Lm2Np4Rs6Tv" + "8Wy0Zb1Cd3Ef5Gh7Jk9M"; // built here so no real-looking key is committed

// A project with its own copy of the scan (it scans the repository it is in), a clean commit and one with a secret.
function leaked() {
  const p = project();
  cpSync(path.join(repo, "scripts"), path.join(p.dir, "scripts"), { recursive: true, filter: (f) => !f.includes(`${path.sep}test${path.sep}`) });
  const clean = p.commit({ "ok.txt": "ok\n" });
  const leak = p.commit({ "config.txt": `GITHUB_TOKEN=${fakeKey()}\n` });
  const found = (...args) => {
    const r = spawnSync(path.join(p.dir, "scripts", "check-secrets"), args, { encoding: "utf8", env: plain });
    assert.equal(r.status, 1, `${args[0]}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /Secret found/);
  };
  return { ...p, clean, leak, found };
}

test("secrets: a commit with a secret that git shows without it does not pass the scan before a push", { skip }, () => {
  const p = leaked();
  showAs(p.dir, p.leak, p.clean);
  p.found("range", `${p.clean}..HEAD`);
  p.found("history");
});

test("secrets: a commit with a secret that a grafts file puts under what is already pushed does not pass the scan", { skip }, () => {
  const p = leaked();
  p.commit({ "later.txt": "x\n" });
  graftUnder(p.dir, p.clean, p.leak);
  p.found("range", `${p.clean}..HEAD`);
});

// ---------- the older way: a file that gives commits other parents ----------

test("graft-file: a .git/info/grafts file does not move the point the change is compared with", () => {
  const p = project();
  p.g("switch", "-qc", "feat/x");
  const first = p.commit({ "sub/TASKS.md": "# Tasks\n" });
  p.commit({ "second.txt": "x\n" });
  graftUnder(p.dir, p.main, first);
  assert.equal(p.g("merge-base", "main", "HEAD"), first, "git itself is misled");
  for (const r of checks(p.dir)) assert.match(r.stdout, new RegExp(`merge-base ${p.main.slice(0, 7)}`), r.stdout + r.stderr);
  const j = judge(p, p.g("rev-parse", "HEAD"));
  assert.match(j.run("<base-sha>...HEAD"), /^sub\/TASKS\.md$/m, "the judge finds the sub-project the first commit changed");
});
