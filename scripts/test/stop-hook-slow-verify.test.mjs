// The Stop hook and a scripts/verify that takes longer than Claude Code waits for the hook (T-211).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync } from "node:fs";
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
const checkPid = (dir) => Number(readFileSync(path.join(dir, ".pmaster/check.pid"), "utf8"));
const stateFile = ".pmaster/state/last-verified.json";

function hook(dir, { active = false, env = {}, from = dir } = {}) {
  const r = spawnSync("node", [path.join(from, "scripts/lib/stop-hook.mjs")], {
    input: JSON.stringify({ session_id: "s1", hook_event_name: "Stop", stop_hook_active: active }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "", ...env },
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).reason : null;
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

test("slow-verify-blocks: a verify that outlasts the hook is ended and the stop is blocked with what to do", () => {
  const dir = project(slow(45000), { maxIterations: 1 });
  const env = { PMX_STOP_HOOK_LIMIT_SEC: "15" }; // enough for a busy computer to get to the check
  const reason = hook(dir, { env });
  assert.match(reason ?? "", /did not finish/);
  assert.match(reason, /stop blocked 1\/1/);
  assert.match(reason, /root-check-docs/, "names the check that was running");
  assert.match(reason, /scripts\/verify --root \. --feature demo/);
  assert.match(reason, /background[\s\S]*timeout/);
  assert.match(reason, /Do not end your turn/);
  assert.throws(() => process.kill(checkPid(dir), 0), { code: "ESRCH" }, "the check is gone");

  assert.equal(hook(dir, { env, active: true }), null, "maxIterations still ends the blocking");
  assert.match(readFileSync(path.join(dir, "product/features/demo/progress.md"), "utf8"), /allowed stop after 1 blocks, verdict NOT FINISHED, cause: .*root-check-docs/);
});

test("a hook that is ended takes its verify and the check along", async () => {
  const dir = project(slow(25000));
  const child = spawn("node", [path.join(dir, "scripts/lib/stop-hook.mjs")], { stdio: ["pipe", "ignore", "ignore"], env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "" } });
  child.stdin.end("{}");
  const ended = new Promise((resolve) => child.on("exit", resolve));
  while (!existsSync(path.join(dir, ".pmaster/check.pid")) && child.exitCode === null) await new Promise((r) => setTimeout(r, 100));
  child.kill("SIGTERM");
  assert.equal(await ended, 143);
  assert.throws(() => process.kill(checkPid(dir), 0), { code: "ESRCH" }, "the check is gone");
});

test("slow-verify-blocks: the hook's own limit is shorter than the one Claude Code gives it", () => {
  const repo = path.join(import.meta.dirname, "..", "..");
  const own = Number(/^const LIMIT_SEC = (\d+) \* 60;/m.exec(readFileSync(path.join(repo, "scripts/lib/stop-hook.mjs"), "utf8"))?.[1]) * 60;
  const { hooks } = JSON.parse(readFileSync(path.join(repo, ".claude/settings.json"), "utf8"));
  const given = hooks.Stop.flatMap((g) => g.hooks).find((h) => h.command.includes("stop-hook.mjs")).timeout;
  assert.ok(own > 0 && own + 30 <= given, `${own}s of ${given}s`);
});

test("verified-content-allows: content that verify already passed is not verified again; changed content is", () => {
  const dir = project(pass);
  assert.equal(verify(dir).status, 0);
  assert.equal(runs(dir), 1);
  assert.equal(hook(dir), null);
  assert.equal(runs(dir), 1, "verify did not run again");

  sh(dir, "git add -A && git commit -qm work");
  assert.equal(hook(dir), null);
  assert.equal(runs(dir), 1, "the same content, committed");

  write(dir, "new.txt", "x\n");
  assert.equal(hook(dir), null);
  assert.equal(runs(dir), 2, "changed content is verified");
});

test("verified-content-allows: a sub-project's result counts from its own folder", () => {
  const dir = tempProject({ "examples/app/product/features/demo/progress.md": APPROVED, "examples/app/product/features/demo/acceptance.json": CRITERIA });
  commit(dir, { "examples/app/package.json": pkg(pass), "examples/app/TASKS.md": TASKS });
  assert.equal(verify(dir, "--root examples/app").status, 0);
  assert.equal(hook(dir), null);
  assert.equal(runs(path.join(dir, "examples/app")), 1);
});

test("verified-content-allows: a result for other content, another base or another verify, or an unreadable one, does not count", () => {
  const rerun = (dir, why, opts) => {
    const before = runs(dir);
    hook(dir, opts);
    assert.equal(runs(dir), before + 1, why);
  };
  const changing = project(`node -e "require('fs').appendFileSync('made.txt','x')"`);
  const said = verify(changing);
  assert.equal(said.status, 0);
  assert.match(said.stdout, /note: files changed while verify ran/);
  rerun(changing, "a file changed while verify ran");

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
  const after = runs(dir);
  hook(dir, auto);
  assert.equal(runs(dir), after, "the frozen verify's own result counts");
  write(dir, "package.json", pkg(slow(15000)));
  const reason = hook(dir, { ...auto, env: { ...auto.env, PMX_STOP_HOOK_LIMIT_SEC: "4" } });
  assert.ok(reason?.includes(`${path.join("frozen", "scripts", "verify")}" --root .`), `names the verify that counts: ${reason}`);
});
