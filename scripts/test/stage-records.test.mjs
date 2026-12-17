// stage-records: the prompt hook records the task in progress and its branch in the git common dir
// (pmaster/active/<id>.json); /pmx-status, the session start and resume find a task on another branch from that record
// only, never by scanning branch names.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const scripts = path.join(import.meta.dirname, "..");
const STATUS = path.join(scripts, "pmx-status");
const STAGE = path.join(scripts, "lib", "stage-line.mjs");
const SESSION = path.join(scripts, "lib", "skills-hook.mjs");
const STOP = path.join(scripts, "lib", "stop-hook.mjs");

// The leader of an autonomous run has these set; the hooks under test must not see them.
const baseEnv = () => {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("PMX_AUTO_") || k === "CLAUDE_PROJECT_DIR") delete env[k];
  return env;
};
const git = (root, ...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const tasksMd = ({ progress = [], done = [] } = {}) =>
  `# Tasks\n\n## Planned\n\n\n## In Progress\n\n${progress.join("\n")}\n\n## Completed\n\n${done.join("\n")}\n`;
const task = (id, title = "작업") => `- [ ] ${id} ${title} -> feature: f-${id.toLowerCase()} -> verify: x`;

function repo() {
  const root = mkdtempSync(path.join(tmpdir(), "stage-records-"));
  git(root, "init", "-q", "-b", "main");
  git(root, "config", "user.email", "t@example.com");
  git(root, "config", "user.name", "t");
  writeFileSync(path.join(root, "workflow.config.json"), JSON.stringify({ design: "none", docsLanguage: "ko" }));
  writeFileSync(path.join(root, "TASKS.md"), tasksMd());
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "init");
  return root;
}
// A branch from main with the task In Progress in its TASKS.md, committed. The checkout stays on that branch.
function start(root, branch, id, from = "main") {
  git(root, "switch", "-q", "-c", branch, from);
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ progress: [task(id)] }));
  git(root, "commit", "-q", "-am", `start ${id}`);
}
const env = (root, extra = {}) => ({ ...baseEnv(), CLAUDE_PROJECT_DIR: root, PMX_AUTO_HOME: path.join(root, ".auto-home"), ...extra });
const prompt = (root, text = "다음", extra = {}) =>
  spawnSync(process.execPath, [STAGE], { input: JSON.stringify({ cwd: root, hook_event_name: "UserPromptSubmit", prompt: text }), encoding: "utf8", env: env(root, extra) });
const session = (root) =>
  spawnSync(process.execPath, [SESSION], { input: JSON.stringify({ cwd: root, hook_event_name: "SessionStart", source: "startup" }), encoding: "utf8",
    env: env(root, { HOME: mkdtempSync(path.join(tmpdir(), "stage-records-home-")) }) }).stdout;
const status = (root) => {
  const r = spawnSync("bash", [STATUS], { cwd: root, encoding: "utf8", env: env(root) });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const activeDir = (root) => path.join(git(root, "rev-parse", "--path-format=absolute", "--git-common-dir"), "pmaster", "active");
const record = (root, id) => path.join(activeDir(root), `${id}.json`);

test("record-written: the prompt hook records the task and its branch once, not on the base, detached, auto/ or in a run", () => {
  const root = repo();
  start(root, "feat/T-001-cart", "T-001");
  prompt(root);
  const file = record(root, "T-001");
  assert.ok(existsSync(file), "no record after a prompt on the task branch");
  const rec = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(rec.id, "T-001");
  assert.equal(rec.branch, "feat/T-001-cart");
  assert.equal(rec.feature, "f-t-001");
  assert.match(String(rec.at), /^\d{4}-\d{2}-\d{2}T/);
  const before = statSync(file).mtimeMs;
  const text = readFileSync(file, "utf8");
  prompt(root);
  assert.equal(statSync(file).mtimeMs, before, "the same record was written again");
  assert.equal(readFileSync(file, "utf8"), text);

  // main with a task In Progress in its own TASKS.md (no task branch): no record.
  const onMain = repo();
  writeFileSync(path.join(onMain, "TASKS.md"), tasksMd({ progress: [task("T-002")] }));
  git(onMain, "commit", "-q", "-am", "T-002 on main");
  prompt(onMain);
  assert.ok(!existsSync(record(onMain, "T-002")), "recorded on main");
  // Detached HEAD.
  const detached = repo();
  start(detached, "feat/T-003-x", "T-003");
  git(detached, "switch", "-q", "--detach", "HEAD");
  prompt(detached);
  assert.ok(!existsSync(record(detached, "T-003")), "recorded on a detached HEAD");
  // The autonomous runner's branch, and any session of an autonomous run.
  const auto = repo();
  start(auto, "auto/r1/T-004", "T-004");
  prompt(auto);
  assert.ok(!existsSync(record(auto, "T-004")), "recorded on an auto/ branch");
  const run = repo();
  start(run, "feat/T-005-y", "T-005");
  prompt(run, "다음", { PMX_AUTO_RUN: "r1", PMX_AUTO_ROLE: "leader" });
  assert.ok(!existsSync(record(run, "T-005")), "recorded in an autonomous run");
});

test("found-from-record: after a prompt on the task branch, main shows the task as switch branch, any branch name", () => {
  const root = repo();
  start(root, "cart-work", "T-001");
  prompt(root);
  git(root, "switch", "-q", "main");
  assert.match(status(root), /T-001 작업\s+단계: 브랜치 옮기기/);
  assert.match(session(root), /T-001/);
  const note = prompt(root, "이어서 해줘").stdout;
  assert.match(note, /pmaster resume: T-001/);
  assert.match(note, /git switch cart-work/);
});

test("no-guess: without a record a task branch named T-… is not guessed", () => {
  const root = repo();
  start(root, "feat/T-004-open", "T-004");
  git(root, "switch", "-q", "main");
  const out = status(root);
  assert.match(out, /진행 중\s+없음/, out);
  assert.match(prompt(root, "이어서 해줘").stdout, /nothing to resume/);
});

test("stale-record: deleted, merged, completed and broken records are skipped; the hook removes completed ones", () => {
  const root = repo();
  // T-001: valid, the oldest record.
  start(root, "feat/T-001-ok", "T-001");
  prompt(root);
  // T-002: its branch deleted afterwards.
  start(root, "feat/T-002-gone", "T-002", "main");
  prompt(root);
  // T-003: its branch merged into main.
  start(root, "feat/T-003-merged", "T-003", "main");
  prompt(root);
  // T-006: completed on main.
  start(root, "feat/T-006-done", "T-006", "main");
  prompt(root);
  git(root, "switch", "-q", "main");
  git(root, "branch", "-q", "-D", "feat/T-002-gone");
  git(root, "merge", "-q", "--ff-only", "feat/T-003-merged");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ done: ["- [x] T-003 작업 -> verify: x", "- [x] T-006 작업 -> verify: x"] }));
  git(root, "commit", "-q", "-am", "T-003, T-006 done");
  // Broken records, newer than all of the above.
  mkdirSync(activeDir(root), { recursive: true });
  writeFileSync(path.join(activeDir(root), "T-007.json"), "{ not json");
  writeFileSync(path.join(activeDir(root), "T-008.json"), JSON.stringify({ id: "T-008", at: new Date(Date.now() + 60_000).toISOString() }));
  const out = status(root);
  assert.match(out, /T-001 작업\s+단계: 브랜치 옮기기/, out);
  assert.match(out, /git switch feat\/T-001-ok/, out);
  // A prompt on main, whose TASKS.md lists T-003 and T-006 as completed, removes their records.
  assert.ok(existsSync(record(root, "T-006")), "no record of T-006 to remove");
  prompt(root);
  assert.ok(!existsSync(record(root, "T-006")), "the completed task's record is still there");
  assert.ok(!existsSync(record(root, "T-003")));
  assert.ok(existsSync(record(root, "T-001")));
});

test("shared-worktrees: a record written in another worktree of the repository is seen from the main checkout", () => {
  const root = repo();
  const wt = path.join(mkdtempSync(path.join(tmpdir(), "stage-records-wt-")), "T-005");
  git(root, "worktree", "add", "-q", "-b", "feat/T-005-wt", wt, "main");
  writeFileSync(path.join(wt, "TASKS.md"), tasksMd({ progress: [task("T-005")] }));
  git(wt, "commit", "-q", "-am", "start T-005");
  prompt(wt);
  assert.ok(existsSync(record(root, "T-005")), "the worktree's record is not in the common dir");
  assert.match(status(root), /T-005 작업\s+단계: 브랜치 옮기기/);
});

test("record-at-stop: a task started within one turn (no prompt after it) is recorded by the Stop hook", () => {
  const root = repo();
  start(root, "feat/T-009-one", "T-009");
  // The plan of f-t-009 is not approved: the Stop hook allows the stop without running verify.
  const r = spawnSync(process.execPath, [STOP], { input: JSON.stringify({ session_id: "s1", hook_event_name: "Stop" }), encoding: "utf8", env: env(root) });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(record(root, "T-009")), "no record after the Stop hook");
  git(root, "switch", "-q", "main");
  assert.match(status(root), /T-009 작업\s+단계: 브랜치 옮기기/);
});

test("planning-in-worktree: a task in planning (In Progress not committed) in another worktree is found from main", () => {
  const root = repo();
  const wt = path.join(mkdtempSync(path.join(tmpdir(), "stage-records-wt-")), "T-010");
  git(root, "worktree", "add", "-q", "-b", "feat/T-010-plan", wt, "main");
  // pmx-run 1 moves the task to In Progress without a commit; the session stops to ask for the plan approval.
  writeFileSync(path.join(wt, "TASKS.md"), tasksMd({ progress: [task("T-010")] }));
  const r = spawnSync(process.execPath, [STOP], { input: JSON.stringify({ session_id: "s1", hook_event_name: "Stop" }), encoding: "utf8", env: env(wt) });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(record(root, "T-010")), "no record after the Stop hook");
  assert.match(status(root), /T-010 작업\s+단계: 브랜치 옮기기/);
});

test("merged-branch: a record whose branch is already in the base is skipped even when the base does not list the task as completed", () => {
  const root = repo();
  start(root, "feat/T-011-merged", "T-011");
  prompt(root);
  git(root, "switch", "-q", "main");
  git(root, "merge", "-q", "--ff-only", "feat/T-011-merged");
  // The base dropped the In Progress line without listing the task as completed.
  writeFileSync(path.join(root, "TASKS.md"), tasksMd());
  git(root, "commit", "-q", "-am", "T-011 line removed");
  assert.ok(existsSync(record(root, "T-011")));
  assert.match(status(root), /진행 중\s+없음/);
});

test("sub-project-records: a sub-project's record does not collide with the root's record of the same task id", () => {
  const root = repo();
  start(root, "feat/T-001-root", "T-001");
  prompt(root);
  const sub = path.join(root, "examples", "demo");
  mkdirSync(sub, { recursive: true });
  writeFileSync(path.join(sub, "TASKS.md"), tasksMd({ progress: [task("T-001", "하위")] }));
  writeFileSync(path.join(sub, "workflow.config.json"), JSON.stringify({ design: "none", docsLanguage: "ko" }));
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "sub-project T-001");
  prompt(sub);
  const rootRec = JSON.parse(readFileSync(record(root, "T-001"), "utf8"));
  assert.equal(rootRec.branch, "feat/T-001-root");
  assert.equal(rootRec.prefix, "");
  assert.ok(existsSync(path.join(activeDir(root), "examples_demo__T-001.json")), "the sub-project's record is not apart");
  // The root's Completed T-001 removes only the root's record.
  git(root, "switch", "-q", "main");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ done: ["- [x] T-001 작업 -> verify: x"] }));
  prompt(root);
  assert.ok(!existsSync(record(root, "T-001")));
  assert.ok(existsSync(path.join(activeDir(root), "examples_demo__T-001.json")));
});
