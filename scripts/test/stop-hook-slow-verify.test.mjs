// The Stop hook and a scripts/verify that takes longer than Claude Code waits for the hook (T-211).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";
import { commit, fakeBin, item, sh, tempProject, verify, write } from "./verify-helpers.mjs";

// Run as in CI even inside an autonomous session: the hook exits early when it inherits PMX_AUTO_RUN.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const TASKS = "# Tasks\n\n## In Progress\n\n- [ ] T-001 demo -> verify: scripts/verify -> feature: demo\n";
const APPROVED = "- 2026-12-10 approved: acceptance (bug, 1 items) by owner\n";
const pkg = (docs) => JSON.stringify({ private: true, scripts: { "check:docs": docs } });
const pass = "node -e 0";
const CRITERIA = JSON.stringify({ feature: "demo", kind: "bug", items: [item("works", pass)] });
// Ignores SIGTERM. It ends by itself, so a hook that waits for it fails the test instead of hanging it.
const slow = (ms) => `node -e "process.on('SIGTERM',()=>{});require('fs').writeFileSync('.pmaster/check.pid',String(process.pid));setTimeout(()=>{},${ms})"`;
const gone = (dir, file = "check.pid") => assert.throws(() => process.kill(Number(readFileSync(path.join(dir, ".pmaster", file), "utf8")), 0), { code: "ESRCH" }, `${file}: it is gone`);
// The time Claude Code gives the hook; the hook takes half of such a short one.
const settings = (timeout) => JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: "command", command: "node scripts/lib/stop-hook.mjs", timeout }] }] } });
const stateFile = ".pmaster/state/last-verified.json";

const hookEnv = (dir, env = {}) => ({ ...process.env, CLAUDE_PROJECT_DIR: dir, PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "", ...env });
function hook(dir, { active = false, env = {}, from = dir } = {}) {
  const r = spawnSync("node", [path.join(from, "scripts/lib/stop-hook.mjs")], {
    input: JSON.stringify({ session_id: "s1", hook_event_name: "Stop", stop_hook_active: active }),
    encoding: "utf8",
    env: hookEnv(dir, env),
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).reason : null;
}
// A hook that goes on beside the test; resolves once its verify has got to the slow check.
async function hookBeside(dir, env) {
  const child = spawn("node", [path.join(dir, "scripts/lib/stop-hook.mjs")], { stdio: ["pipe", "pipe", "ignore"], env: hookEnv(dir, env) });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stdin.end("{}");
  const ended = new Promise((resolve) => child.on("close", (code) => resolve({ code, out })));
  while (!existsSync(path.join(dir, ".pmaster/check.pid")) && child.exitCode === null) await new Promise((r) => setTimeout(r, 100));
  return { child, ended };
}

// The work is not committed, as with git.autoCommit false.
function project(docs, config = {}) {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 99, ...config }), "product/features/demo/progress.md": APPROVED, "product/features/demo/acceptance.json": CRITERIA });
  write(dir, "package.json", pkg(docs));
  write(dir, "TASKS.md", TASKS);
  return dir;
}

const runs = (dir) => {
  const base = path.join(dir, ".pmaster/evidence/demo");
  return existsSync(base) ? readdirSync(base).length : 0;
};
const rerun = (dir, why, opts) => {
  const before = runs(dir);
  const reason = hook(dir, opts);
  assert.equal(runs(dir), before + 1, `verify runs again: ${why}`);
  return reason;
};
const allowedAtOnce = (dir, why, opts) => {
  const before = runs(dir);
  assert.equal(hook(dir, opts), null, why);
  assert.equal(runs(dir), before, `verify does not run again: ${why}`);
};

test("slow-verify-blocks: a verify that outlasts the hook is ended and the stop is blocked with what to do", () => {
  const dir = project(slow(45000), { maxIterations: 1 });
  const given = 30; // half of it is enough for a busy computer to get to the check
  write(dir, ".claude/settings.json", settings(given));
  const started = Date.now();
  const reason = hook(dir);
  assert.ok(Date.now() - started < given * 1000, "the hook answers before Claude Code would cut it");
  assert.match(reason ?? "", /did not finish/);
  assert.match(reason, /stop blocked 1\/1/);
  assert.match(reason, /root-check-docs/, "names the check that was running");
  assert.match(reason, /scripts\/verify --root \. --feature demo/);
  assert.match(reason, /background[\s\S]*timeout/);
  assert.match(reason, /Do not end your turn/);
  gone(dir);

  assert.equal(hook(dir, { active: true }), null, "maxIterations still ends the blocking");
  assert.match(readFileSync(path.join(dir, "product/features/demo/progress.md"), "utf8"), /allowed stop after 1 blocks, verdict NOT FINISHED, cause: .*root-check-docs/);
});

test("slow-verify-blocks: the command to run works for a sub-project folder with a space", () => {
  const app = "examples/my app";
  const dir = tempProject({ ".claude/settings.json": settings(8), [`${app}/product/features/demo/progress.md`]: APPROVED, [`${app}/product/features/demo/acceptance.json`]: CRITERIA });
  commit(dir, { [`${app}/package.json`]: pkg(slow(15000)), [`${app}/TASKS.md`]: TASKS });
  const command = /^ {2}(scripts\/verify .*)$/m.exec(hook(dir))?.[1];
  write(dir, `${app}/package.json`, pkg(pass));
  const r = sh(dir, command, { PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" });
  assert.match(r.stdout, /verify: VERIFIED \(root examples\/my app/, `${command}: ${r.stderr}`);
});

test("a hook that is ended lets verify end its checks and remove its temp folders", async () => {
  const dir = project(`node -e "setTimeout(()=>{},25000)" & echo $! > .pmaster/server.pid; ${slow(25000)}`);
  const TMPDIR = tempDir("pmx-hook-tmp-");
  const { child, ended } = await hookBeside(dir, { TMPDIR });
  assert.ok(readdirSync(TMPDIR).some((f) => f.startsWith("pmx-tmp-")), "the check has a temp folder");
  child.kill("SIGTERM");
  assert.equal((await ended).code, 143);
  gone(dir);
  gone(dir, "server.pid");
  assert.deepEqual(readdirSync(TMPDIR).filter((f) => f.startsWith("pmx-tmp-")), []);
});

test("verified-content-allows: a verify of the agent that passes while the hook waits counts", async () => {
  // The first run of the check is slow, any later one is quick.
  const dir = project(`node -e "require('fs').mkdirSync('.pmaster/first')" 2>/dev/null || exit 0; ${slow(45000)}`);
  write(dir, ".claude/settings.json", settings(40));
  const { ended } = await hookBeside(dir);
  assert.equal(verify(dir).status, 0);
  assert.deepEqual(await ended, { code: 0, out: "" });
});

test("verified-content-allows: content that verify already passed is not verified again; changed content is", () => {
  const dir = project(pass);
  assert.equal(verify(dir).status, 0);
  assert.equal(runs(dir), 1);
  allowedAtOnce(dir, "the same content");
  write(dir, "product/features/demo/progress.md", `${APPROVED}- 2026-12-11 a note\n`);
  allowedAtOnce(dir, "only a progress record changed");

  write(dir, "new.txt", "x\n");
  assert.equal(rerun(dir, "changed content"), null);
  sh(dir, "git add -A && git commit -qm work");
  assert.equal(rerun(dir, "a new commit: verify also judges commits"), null);
  allowedAtOnce(dir, "the commit was verified");
});

test("verified-content-allows: a later run that is not VERIFIED takes the pass back", () => {
  const dir = project(`node -e "process.exit(require('fs').existsSync('.pmaster/broken')?1:0)"`);
  assert.equal(verify(dir).status, 0);
  write(dir, ".pmaster/broken", "");
  assert.equal(verify(dir).status, 1);
  assert.match(rerun(dir, "the newest verdict was not VERIFIED") ?? "", /NOT VERIFIED \(stop blocked/);
});

test("verified-content-allows: every change git tracks counts, not only the bytes of a file", () => {
  const lib = tempDir("pmx-lib-");
  const git = "git -c user.email=t@t -c user.name=t -c protocol.file.allow=always";
  assert.equal(sh(lib, `git init -q -b main && echo 1 > a.txt && git add -A && ${git} commit -qm 1`).status, 0);
  const dir = project(pass);
  write(dir, "run.sh", "#!/bin/sh\n");
  chmodSync(path.join(dir, "run.sh"), 0o755);
  for (const f of ["one", "two"]) write(dir, `${f}/a.txt`, "a\n");
  symlinkSync("one", path.join(dir, "current"));
  mkdirSync(path.join(dir, "nested"));
  const made = sh(dir, `git init -q nested && echo 1 > nested/a.txt && ${git} submodule add -q "${lib}" sub && git add -A -- . ':!nested' && ${git} commit -qm work`);
  assert.equal(made.status, 0, made.stderr);
  assert.equal(verify(dir).status, 0);
  allowedAtOnce(dir, "nothing changed");
  for (const [change, why] of [
    ["chmod -x run.sh", "a script that can no longer be run"],
    ["ln -sfn two current", "a link to another folder"],
    ["echo 2 > nested/a.txt", "a file of a repository inside the project"],
    ["echo 2 > sub/a.txt", "a file of a submodule"],
    [`cd sub && ${git} commit -qam 2`, "another commit of a submodule"],
  ]) {
    assert.equal(sh(dir, change).status, 0, change);
    rerun(dir, why);
    allowedAtOnce(dir, `after ${why}`);
  }
});

test("verified-content-allows: a sub-project's result counts from its own folder", () => {
  const dir = tempProject({ "examples/app/product/features/demo/progress.md": APPROVED, "examples/app/product/features/demo/acceptance.json": CRITERIA });
  commit(dir, { "examples/app/package.json": pkg(pass), "examples/app/TASKS.md": TASKS });
  assert.equal(verify(dir, "--root examples/app").status, 0);
  assert.equal(hook(dir), null);
  assert.equal(runs(path.join(dir, "examples/app")), 1);
});

test("verified-content-allows: a result for other content, another base or another verify, or an unreadable one, does not count", () => {
  const changing = project(`node -e "require('fs').appendFileSync('made.txt','x')"`);
  const said = verify(changing);
  assert.equal(said.status, 0);
  assert.match(said.stdout, /note: files changed while verify ran/);
  rerun(changing, "a file changed while verify ran");

  const unreadable = project(pass);
  write(unreadable, "\uFFFD.txt", "x\n"); // stands for a name git gives that is no UTF-8
  assert.match(verify(unreadable).stdout, /note: a file of the project could not be read/);
  rerun(unreadable, "content that cannot be told");

  const dir = project(pass);
  commit(dir, {});
  assert.equal(verify(dir, "--base HEAD").status, 0);
  rerun(dir, "another base");
  const good = readFileSync(path.join(dir, stateFile), "utf8"); // of the hook's own run, which passed
  for (const [text, why] of [["{", "broken"], ["null", "not a record"], [JSON.stringify({ commit: "x", at: "x", root: "." }), "written by an older verify"]]) {
    write(dir, stateFile, text);
    rerun(dir, why);
  }
  write(dir, stateFile, good);

  // Autonomous work: only the frozen copy's own verify counts, not the one in the work folder.
  const home = tempDir("pmx-auto-home-");
  const frozen = path.join(home, "frozen");
  cpSync(path.join(dir, "scripts"), path.join(frozen, "scripts"), { recursive: true });
  const auto = { from: frozen, env: { PMX_AUTO_HOME: home, PMX_AUTO_RUN: "r1", PMX_AUTO_ROLE: "leader" } };
  rerun(dir, "the work folder's verify", auto);
  allowedAtOnce(dir, "the frozen verify's own result", auto);
  write(dir, "package.json", pkg(slow(15000)));
  write(dir, ".claude/settings.json", settings(8));
  assert.match(hook(dir, auto) ?? "", /^ {2}'?\S.*\/frozen\/scripts\/verify'? --root \./m, "names the verify that counts");
});
