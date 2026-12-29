// verify-needs-base (T-082): without a commit to compare with, scripts/verify and scripts/prove-check look at nothing that
// was committed, so neither says that all is well.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { acceptance, commit, fakeBin, item, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const APPROVED = "- 2026-12-29 approved: intent and acceptance (3 items) by owner\n";
const criteria = (...commands) => ({ "product/features/demo/acceptance.json": acceptance("demo", commands.map((c, i) => item(`i${i}`, c))) });
const TASKS = "# Tasks\n\n## In Progress\n\n- [ ] T-001 demo -> verify: scripts/verify -> feature: demo\n\n## Completed\n";

// A branch with committed work whose way to main is cut off, as in a clone with --depth.
function cutOff(files = {}) {
  const dir = tempProject();
  commit(dir, { "notes.txt": "work\n", ...files });
  writeFileSync(path.join(dir, ".git", "shallow"), sh(dir, "git rev-parse HEAD").stdout);
  return dir;
}
// The same work where the branch it began from has a name that nobody told pmaster.
function onTrunk(files = {}) {
  const dir = tempProject(files);
  commit(dir, { "notes.txt": "work\n" });
  sh(dir, "git branch -m main trunk");
  return dir;
}

test("no-base-inconclusive: a cut history is no pass, and the way out is told", () => {
  const dir = cutOff();
  const r = verify(dir);
  assert.match(r.stdout, /^verify: INCONCLUSIVE/, r.stdout);
  assert.equal(r.status, 2);
  assert.match(r.stdout, /git fetch --unshallow/);
  assert.equal(lastResult(dir).verdict, "INCONCLUSIVE");
});

test("no-base-inconclusive: without a base branch the person is told to get one or to name it, and naming it decides", () => {
  const dir = onTrunk();
  const r = verify(dir);
  assert.match(r.stdout, /^verify: INCONCLUSIVE/, r.stdout);
  assert.equal(r.status, 2);
  assert.match(r.stdout, /main/);
  assert.match(r.stdout, /--base/);
  assert.doesNotMatch(r.stdout, /--unshallow/);
  assert.match(r.stdout, /Stop hook and scripts\/land need the branch itself.*git remote set-head origin -a/, "--base helps one run only");
  const named = verify(dir, "--base trunk");
  assert.equal(named.status, 0, named.stdout);
  assert.match(named.stdout, /^verify: VERIFIED/);
});

test("no-base-inconclusive: a check that fails is still a failure, told together with the missing base", () => {
  const r = verify(cutOff(criteria("true", "echo broken; exit 1", "true")));
  assert.match(r.stdout, /^verify: NOT VERIFIED/, r.stdout);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /demo\/i1/);
  assert.match(r.stdout, /git fetch --unshallow/);
});

function stopHook(dir) {
  return spawnSync("node", [path.join(dir, "scripts/lib/stop-hook.mjs")], {
    input: JSON.stringify({ session_id: "s1", hook_event_name: "Stop", stop_hook_active: false }), encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" },
  });
}

test("no-base-inconclusive: the Stop hook does not let the work end on it, nor on a run that was given HEAD for a base", () => {
  const dir = cutOff({ ...criteria("true", "true", "true"), "TASKS.md": TASKS, "product/features/demo/progress.md": APPROVED });
  const r = stopHook(dir);
  assert.match(r.stdout, /"decision":"block"/, r.stdout + r.stderr);
  assert.match(r.stdout, /INCONCLUSIVE/);
  const named = verify(dir, "--base HEAD");
  assert.match(named.stdout, /^verify: VERIFIED/, named.stdout);
  const again = stopHook(dir);
  assert.match(again.stdout, /"decision":"block"/, again.stdout + again.stderr);
  assert.match(again.stdout, /INCONCLUSIVE/);
});

test("no-base-inconclusive: a new project without any commit is judged, with its staged files", () => {
  const dir = tempProject();
  rmSync(path.join(dir, ".git"), { recursive: true });
  sh(dir, "git init -q -b main");
  write(dir, "staged.txt", "new\n");
  sh(dir, "git add staged.txt");
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(lastResult(dir).changed.includes("staged.txt"), "a staged file counts as changed");
});

test("no-base-inconclusive: a branch without a commit in a project that has commits is no new project", () => {
  const dir = tempProject();
  sh(dir, "git checkout -q --orphan fresh");
  const r = verify(dir);
  assert.match(r.stdout, /^verify: INCONCLUSIVE/, r.stdout);
  assert.equal(r.status, 2);
});

test("no-base-not-proven: without a base nothing is proven, and with one it is as before", () => {
  const dir = onTrunk({ "src/a.txt": "ok\n" });
  const patch = (name, file, text) => {
    write(dir, file, text);
    sh(dir, `mkdir -p .pmaster/c && git add -A && git diff --cached > .pmaster/c/${name} && git reset -q --hard`);
  };
  patch("check.patch", "check.cjs", 'process.exit(require("fs").existsSync("src/bad.txt") ? 1 : 0);\n');
  patch("repro.patch", "src/bad.txt", "bad\n");
  const prove = (more) => sh(dir, `scripts/prove-check --check .pmaster/c/check.patch --repro .pmaster/c/repro.patch --run 'test ! -f check.cjs || node check.cjs' ${more}`);
  const r = prove("");
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /--base/);
  assert.ok(!existsSync(path.join(dir, ".pmaster/c/proof.json")), "no proof is written");
  const named = prove("--base trunk");
  assert.equal(named.status, 0, named.stdout + named.stderr);
  assert.match(named.stdout, /PROVEN/);
});
