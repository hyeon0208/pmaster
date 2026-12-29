// deps-limit (T-077): what calls scripts/worktree-deps goes on when an install is cut, and says which folder it was.
// The real runner loop, session opener and update run in temp repositories with fake npm, gh, claude and tmux.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cutLine, fakeTool, LIFE_MS, LIMIT, LOCK, NPM_SAID, soon, until } from "./deps-limit-helpers.mjs";
import { digestOf, git as gitAs, initProject, source, update } from "./pmx-update-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";
import { commit, sh, tempProject, write } from "./verify-helpers.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tempDir("dl-home-"), PMX_AUTO_WORK: tempDir("dl-work-"), PMX_AUTO_POLL_MS: "100" });
const { frozenChecks, Runner } = await import("../lib/auto/main.mjs");
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { buildReport } = await import("../lib/auto/report.mjs");
const { isStopped, setStop } = await import("../lib/auto/state.mjs");
const { textOf } = await import("../lib/auto/text.mjs");
const { formatEvent } = await import("../lib/auto/watch.mjs");

const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
// What a leader is told about a cut install, wherever it was.
const TOLD = /install[^\n]* cut [^\n]*: \., frontend\b[^\n]*[Dd]o not change code/;

// Runs fn with the environment that the runner, which is in this process, gives to its installs.
async function withEnv(env, fn) {
  const before = { ...process.env };
  Object.assign(process.env, env);
  const log = console.log;
  console.log = () => {};
  try {
    return await fn();
  } finally {
    console.log = log;
    for (const k of Object.keys(env)) if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k];
  }
}

// A project with origin, lockfiles in the root and frontend, main's CI as the judge, and a frozen copy of its scripts.
function project() {
  const dir = tempProject({ "package-lock.json": LOCK, "frontend/package-lock.json": LOCK, ".github/workflows/ci.yml": "jobs:\n  base:\n    name: Verify (base checks)\n" });
  const config = JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } });
  write(dir, "workflow.config.json", config);
  const origin = path.join(tempDir("dl-origin-"), "o.git");
  const r = sh(dir, `git switch -q main && git add -A && git commit -qm config && git init -q --bare -b main "${origin}" && git remote add origin "${origin}" && git push -q origin main && git fetch -q origin`);
  assert.equal(r.status, 0, r.stderr);
  const frozen = path.join(tempDir("dl-frozen-"), "frozen");
  cpSync(path.join(dir, "scripts"), path.join(frozen, "scripts"), { recursive: true });
  writeFileSync(path.join(frozen, "workflow.config.json"), config);
  return { dir, frozen, head: sh(dir, "git rev-parse HEAD").stdout.trim() };
}

// A runner with one task. lead(ctx) is one leader session; the reviewers find one critical problem, so nothing merges.
function runnerFor(lead) {
  const p = project();
  const bin = tempDir("dl-bin-");
  const logs = tempDir("dl-logs-");
  const passed = (name) => JSON.stringify({ name, status: "completed", conclusion: "success", details_url: "" });
  exe(path.join(bin, "gh"), `#!/bin/bash
case "$*" in
  "pr create"*) echo "https://example.com/o/r/pull/1" ;;
  *check-runs*) printf '%s\\n' '${passed("Verify (scripts/verify)")}' '${passed("Verify (base checks)")}' ;;
esac
exit 0
`);
  exe(path.join(bin, "claude"), `#!/bin/bash
echo review >> "${logs}/reviews"
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":[{"severity":"critical","title":"t","detail":"d"}],"resolved":[]}}'
`);
  const id = "20261223-000000";
  const task = { id: "T-1", title: "first task", why: "", depends: [], status: "todo", shas: [] };
  const run = { id, status: "running", words: "w", reviewers: "2", lang: "en", tasks: [task], merged: [], startedAt: new Date().toISOString(), autoMerge: true, mainCi: "success", mainSha: p.head, mainAt: Date.now(), repo: "o/r", frozenDir: p.frozen, frozenHash: hashDir(p.frozen) };
  const r = new Runner(p.dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(id), approval: { by: "person", runId: id }, report() {} });
  mkdirSync(r.runDir, { recursive: true });
  const prompts = [];
  r.leader = async (t, wt, prompt) => {
    prompts.push(prompt);
    Object.assign(t, { leaderBlocked: null, sessionId: "s" });
    lead({ t, wt, r, n: prompts.length });
    return { ok: true, text: "DONE" };
  };
  const events = () => readFileSync(path.join(r.runDir, "log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const reviewers = () => (existsSync(path.join(logs, "reviews")) ? readFileSync(path.join(logs, "reviews"), "utf8").trim().split("\n").length : 0);
  return { r, run, task, prompts, events, reviewers, play: (npm, sec = "") => withEnv({ PATH: `${npm.bin}${path.delimiter}${bin}${path.delimiter}${process.env.PATH}`, PMX_DEPS_LIMIT_SEC: sec }, () => r.task(task)) };
}
// The first session commits a change that needs reviewers; the next one ends the run.
const oneRound = ({ wt, r, n }) => {
  if (n > 1) return setStop(r.dir, "end of the test");
  commit(wt, { "app.js": "x\n".repeat(11), "product/features/t/acceptance.json": JSON.stringify({ feature: "t", items: [{ id: "a", description: "d", verify: "true" }] }) }, "work");
};

test("deps-runner: the frozen checks go on after a cut install, and the leader is told not to change code for it", LIMIT, async () => {
  const p = project();
  exe(path.join(p.frozen, "scripts", "verify"), "#!/bin/bash\nfor i in $(seq 100); do echo \"a line of a check that says a lot, so that its output is far over 4000 characters: $i\"; done\necho 'verify: INCONCLUSIVE'\nexit 2\n");
  exe(path.join(p.frozen, "scripts", "audit-run"), "#!/bin/bash\nexit 0\n");
  exe(path.join(p.frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  const npm = fakeTool("npm", "hang");
  const start = Date.now();
  const checks = await withEnv({ PATH: npm.path, PMX_DEPS_LIMIT_SEC: "2" }, () => frozenChecks(p.dir, p.frozen, p.head, path.join(tempDir("dl-judge-"), "wt"), p.head, { keepIn: tempDir("dl-checks-") }));
  soon(start);
  assert.equal(checks.verify, "INCONCLUSIVE");
  assert.match(checks.report, TOLD);
  assert.ok(!JSON.stringify(checks).includes(NPM_SAID), "npm's output went to the leader");
  assert.ok(await npm.dead());
});

test("deps-runner: a task starts after a cut install, which the leader, the log, the progress lines and the report name", LIMIT, async () => {
  const npm = fakeTool("npm", "hang");
  const x = runnerFor(({ t }) => (t.leaderBlocked = "end of the test"));
  const start = Date.now();
  await x.play(npm, "2");
  soon(start);
  assert.equal(x.prompts.length, 1);
  assert.match(x.prompts[0], TOLD);
  const cuts = x.events().filter((e) => e.event === "deps-cut");
  assert.deepEqual(cuts.map((e) => [e.task, e.folders]), [["T-1", [".", "frontend"]]]);
  for (const lang of ["ko", "en", "zh"]) {
    assert.match(formatEvent(cuts[0], {}, lang), /T-1.*\., frontend/, lang);
    const { problems, details } = textOf(lang).report;
    const { body } = buildReport({ ...x.run, lang }, { repo: "o/r" });
    assert.match(body.slice(body.indexOf(problems), body.indexOf(details)), /T-1 first task[^#]*\., frontend/, lang);
    assert.ok(!body.includes(NPM_SAID));
  }
  assert.ok(!readFileSync(path.join(x.r.runDir, "log.jsonl"), "utf8").includes(NPM_SAID), "npm's output is in the log");
  assert.ok(await npm.dead());
});

test("deps-runner: a stop during the install of a task's folder starts no leader, and a resume installs there again", LIMIT, async () => {
  const hangs = fakeTool("npm", "hang");
  const x = runnerFor(({ t }) => (t.leaderBlocked = "end of the test"));
  const folder = path.join(x.r.workDir("wt", "T-1"), "node_modules");
  const start = Date.now();
  const waiting = until(() => hangs.pids().length === 2).then(() => setStop(x.r.dir, "person typed /pmx-auto stop"));
  await x.play(hangs);
  await waiting;
  soon(start);
  assert.equal(x.prompts.length, 0, "the leader started after the stop");
  assert.ok(await hangs.dead());
  assert.ok(!existsSync(folder), "a half node_modules is left");
  rmSync(x.r.p.stop);
  await x.play(fakeTool("npm", "work"));
  assert.equal(x.prompts.length, 1);
  assert.doesNotMatch(x.prompts[0], TOLD);
  assert.ok(existsSync(folder), "not installed again");
});

test("deps-review: the installs of two reviewers run side by side, and both reviewers answer after they are cut", LIMIT, async () => {
  const npm = fakeTool("npm", "hang", { hangIn: "*review*" });
  const x = runnerFor(oneRound);
  await x.play(npm, "4");
  assert.equal(npm.pids().length, 4, "not both installs hung");
  assert.ok(npm.overlapped(), "the second install waited for the first");
  const round = x.events().find((e) => e.event === "reviews");
  assert.deepEqual(round?.answers.map((a) => a.ok), [true, true]);
  assert.ok(await npm.dead());
});

test("deps-review: a person's stop during a reviewer's install ends the round without any reviewer", LIMIT, async () => {
  const npm = fakeTool("npm", "hang", { hangIn: "*review*" });
  const x = runnerFor(oneRound);
  let stopped;
  const waiting = until(() => npm.pids().length >= 4, 2 * LIFE_MS).then((ok) => {
    stopped = Date.now();
    setStop(x.r.dir, "person typed /pmx-auto stop");
    return ok;
  });
  await x.play(npm);
  const ended = Date.now();
  assert.ok(await waiting, "the installs did not start");
  assert.ok(isStopped(x.r.dir));
  assert.ok(ended - stopped < LIFE_MS - 8000, `ended ${ended - stopped} ms after the stop`);
  assert.equal(x.reviewers(), 0, "a reviewer started after the stop");
  assert.ok(await npm.dead());
  const left = readdirSync(process.env.PMX_AUTO_WORK, { recursive: true }).filter((f) => /review\/.*node_modules\/half$/.test(f));
  assert.deepEqual(left, []);
});

// A project whose T-010 can be opened in a (fake) tmux window.
function opener(files = {}) {
  const dir = tempProject({ "package-lock.json": LOCK, ".gitignore": ".pmaster/\nnode_modules/\n", "AGENTS.md": "# rules\n", "TASKS.md": "# Tasks\n\n## Planned\n\n- [ ] T-010 [docs] Notes -> files: docs/ -> verify: x\n", ...files });
  sh(dir, "git switch -q main && git branch -q -D feat"); // its name is in the way of feat/T-010
  const bin = tempDir("dl-bin-");
  for (const name of ["claude", "tmux"]) exe(path.join(bin, name), `#!/bin/sh\necho ${name} >> "${bin}/calls"\n`);
  return {
    handoff: () => readFileSync(`${dir}-T-010/.pmaster/handoff.md`, "utf8"),
    windows: () => (existsSync(path.join(bin, "calls")) ? readFileSync(path.join(bin, "calls"), "utf8") : ""),
    open: (npm, env) => spawnSync(path.join(dir, "scripts", "pmx-session"), ["open", "T-010"], { cwd: dir, encoding: "utf8", timeout: 2 * LIFE_MS, env: { ...process.env, HOME: tempDir("dl-user-"), TMUX: "x", PATH: `${npm.bin}${path.delimiter}${bin}${path.delimiter}${process.env.PATH}`, ...env } }),
  };
}

test("deps-session: a session opens after a cut install, and both sides are told to run it again", LIMIT, async () => {
  const npm = fakeTool("npm", "hang");
  const s = opener();
  const start = Date.now();
  const r = s.open(npm, { PMX_DEPS_LIMIT_SEC: "2" });
  soon(start);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /up to 8 minutes/);
  assert.ok(r.stdout.split("\n").includes(cutLine(".", 2)), r.stdout);
  assert.match(r.stdout, /note: scripts\/worktree-deps failed; run it before scripts\/verify there/);
  assert.match(s.handoff(), /^- .*scripts\/worktree-deps/m);
  assert.match(s.windows(), /tmux/);
  assert.ok(await npm.dead());
});

test("deps-session: the install gets 8 minutes unless the person set a limit, and one that worked is not mentioned", LIMIT, () => {
  const npm = fakeTool("npm", "work");
  for (const [set, given] of [[undefined, "480"], ["", "480"], ["7", "7"]]) {
    const seen = path.join(tempDir("dl-seen-"), "limit");
    const s = opener({ "scripts/worktree-deps": `#!/bin/sh\nprintf %s "$PMX_DEPS_LIMIT_SEC" > "${seen}"\n` });
    const env = { PMX_DEPS_LIMIT_SEC: set };
    if (set === undefined) delete env.PMX_DEPS_LIMIT_SEC;
    const r = s.open(npm, env);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(readFileSync(seen, "utf8"), given);
    assert.doesNotMatch(s.handoff(), /worktree-deps/);
  }
});

test("deps-update: an update goes on to scripts/verify after a cut install and names the folder", LIMIT, async () => {
  const npm = fakeTool("npm", "hang");
  const proj = initProject();
  write(proj, "package-lock.json", LOCK);
  gitAs(proj, "add", "-A");
  gitAs(proj, "commit", "-q", "-m", "lockfile");
  const args = ["--source", source(), "--to", "v1.2.0"];
  const digest = digestOf(update(proj, args));
  const start = Date.now();
  const r = update(proj, [...args, "--yes", digest], { extraEnv: { PATH: npm.path, PMX_DEPS_LIMIT_SEC: "2" } });
  soon(start);
  assert.match(r.stdout, /verify: VERIFIED \(fixture\)/, r.stdout + r.stderr);
  assert.ok(r.stdout.split("\n").includes(cutLine(".", 2)), r.stdout);
  assert.ok(await npm.dead());
});
