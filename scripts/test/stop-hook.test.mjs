import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { canvasFiles, signed, TASKS as SHOP_TASKS } from "./design-canvas-shop.mjs";
import { commit, fakeBin, tempProject, write } from "./verify-helpers.mjs";

// Run as in CI even inside an autonomous session: the hook exits early when it inherits PMX_AUTO_RUN.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const TASKS = (line) => `# Tasks\n\n## Planned\n\n## In Progress\n\n${line}\n\n## Completed\n`;
const failingDocs = JSON.stringify({ scripts: { "check:docs": "echo 'heading mismatch' && exit 1" } });

const APPROVED = "- 2026-12-10 approved: intent and acceptance (3 items) by owner\n";

function hook(dir, payload) {
  const r = spawnSync("node", [path.join(dir, "scripts/lib/stop-hook.mjs")], {
    input: JSON.stringify({ session_id: "s1", hook_event_name: "Stop", ...payload }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" },
  });
  return { ...r, json: r.stdout ? JSON.parse(r.stdout) : null };
}

// maxSameFailure is set high here so these tests see maxIterations alone; the same-failure limit has its own test.
function failingProject(taskLine, cfg = { maxIterations: 3, maxSameFailure: 99 }) {
  const dir = tempProject({ "workflow.config.json": JSON.stringify(cfg), "product/features/demo/progress.md": APPROVED });
  commit(dir, { "package.json": failingDocs, "TASKS.md": TASKS(taskLine) });
  return dir;
}

test("no In Progress task: allows the stop without running verify", () => {
  const dir = tempProject();
  commit(dir, { "package.json": failingDocs, "TASKS.md": TASKS("") });
  const r = hook(dir, { stop_hook_active: false });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, "");
  assert.equal(existsSync(path.join(dir, ".pmaster/evidence")), false);
});

test("verify fails: blocks 3 times, then allows and records the stop in progress.md", () => {
  const dir = failingProject("- [ ] T-001 demo -> verify: scripts/verify -> feature: demo");
  const first = hook(dir, { stop_hook_active: false });
  assert.equal(first.json.decision, "block");
  assert.match(first.json.reason, /NOT VERIFIED \(stop blocked 1\/3\)[\s\S]*root-check-docs/);
  assert.match(hook(dir, { stop_hook_active: true }).json.reason, /blocked 2\/3/);
  assert.match(hook(dir, { stop_hook_active: true }).json.reason, /blocked 3\/3/);
  const fourth = hook(dir, { stop_hook_active: true });
  assert.equal(fourth.status, 0);
  assert.equal(fourth.stdout, "");
  assert.match(readFileSync(path.join(dir, "product/features/demo/progress.md"), "utf8"),
    /stop-hook: allowed stop after 3 blocks, verdict NOT VERIFIED, cause: .*check root-check-docs/);
});

test("where CI judges pull requests, the stop is allowed without running verify; anywhere else it still runs", () => {
  const git = { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true };
  const stop = (g, job) => {
    const dir = failingProject("- [ ] T-001 demo -> verify: scripts/verify -> feature: demo", { maxIterations: 3, maxSameFailure: 99, git: g });
    if (job) write(dir, ".github/workflows/ci.yml", `jobs:\n  base:\n    name: ${job}\n`);
    const r = hook(dir, { stop_hook_active: false });
    assert.equal(r.status, 0, r.stderr);
    return { blocked: r.json?.decision === "block", ran: existsSync(path.join(dir, ".pmaster/evidence")) };
  };
  assert.deepEqual(stop(git, "Verify (base checks)"), { blocked: false, ran: false });
  const checked = { blocked: true, ran: true };
  assert.deepEqual(stop(git, "Verify"), checked, "no base checks in CI");
  assert.deepEqual(stop({ ...git, autoPush: false }, "Verify (base checks)"), checked, "a person opens the pull request");

  // A task in a sub-project keeps the check: ciJudges only knows the root's CI.
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxIterations: 1, maxSameFailure: 99, git }) });
  write(dir, ".github/workflows/ci.yml", "jobs:\n  base:\n    name: Verify (base checks)\n");
  commit(dir, { "TASKS.md": TASKS(""), "examples/app/package.json": failingDocs, "examples/app/TASKS.md": TASKS("- [ ] T-001 demo -> verify: scripts/verify") });
  assert.equal(hook(dir, { stop_hook_active: false }).json?.decision, "block");
});

test("a stop not caused by the hook starts the count again", () => {
  const dir = failingProject("- [ ] T-001 demo -> verify: scripts/verify -> feature: demo");
  hook(dir, { stop_hook_active: false });
  hook(dir, { stop_hook_active: true });
  assert.match(hook(dir, { stop_hook_active: false }).json.reason, /blocked 1\/3/);
});

test("verify passes: allows the stop", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": TASKS("- [ ] T-001 demo -> verify: scripts/verify") });
  const r = hook(dir, { stop_hook_active: false });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "");
});

test("task without a feature: the escape-hatch record goes to .pmaster/state/stop-hook.log", () => {
  const dir = failingProject("- [ ] T-001 docs -> verify: scripts/verify");
  write(dir, "workflow.config.json", JSON.stringify({ maxIterations: 1 }));
  assert.equal(hook(dir, { stop_hook_active: false }).json.decision, "block");
  assert.equal(hook(dir, { stop_hook_active: true }).stdout, "");
  assert.match(readFileSync(path.join(dir, ".pmaster/state/stop-hook.log"), "utf8"), /allowed stop after 1 blocks/);
});

test("a ticked task still under In Progress is checked, not skipped", () => {
  const dir = failingProject("- [x] T-001 demo -> verify: scripts/verify -> feature: demo");
  assert.equal(hook(dir, { stop_hook_active: false }).json.decision, "block");
});

test("the same failure reaching maxSameFailure lets the agent stop with a progress.md record", () => {
  const dir = failingProject("- [ ] T-001 demo -> verify: scripts/verify -> feature: demo", { maxIterations: 10, maxSameFailure: 2 });
  assert.equal(hook(dir, { stop_hook_active: false }).json.decision, "block");
  const second = hook(dir, { stop_hook_active: true });
  assert.equal(second.status, 0);
  assert.equal(second.stdout, "", "not blocked again");
  assert.match(readFileSync(path.join(dir, "product/features/demo/progress.md"), "utf8"), /same-failure: check root-check-docs: .*×2 \(limit 2\)/);
});

test("a sub-project task in progress: verify runs with --root and the record goes to its progress.md", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxIterations: 1, maxSameFailure: 99 }) });
  commit(dir, {
    "TASKS.md": TASKS(""),
    "examples/demo/TASKS.md": TASKS("- [ ] T-001 demo -> feature: demo"),
    "examples/demo/product/features/demo/progress.md": APPROVED,
  });
  const first = hook(dir, { stop_hook_active: false });
  assert.equal(first.json.decision, "block");
  assert.match(first.json.reason, /T-001 in TASKS\.md has no verify field/);
  assert.equal(hook(dir, { stop_hook_active: true }).stdout, "");
  assert.match(readFileSync(path.join(dir, "examples/demo/product/features/demo/progress.md"), "utf8"), /allowed stop after 1 blocks/);
});

test("a plan waiting for approval: allows the stop, also with unrelated uncommitted files, until it is approved", () => {
  const dir = tempProject();
  commit(dir, { "src/earlier.mjs": "export {};\n" }, "an earlier task");
  write(dir, "TASKS.md", TASKS("- [ ] T-001 demo -> verify: scripts/verify -> feature: demo"));
  write(dir, "product/features/demo/화면.md", "# draft\n");
  write(dir, "notes.txt", "mine\n");
  const r = hook(dir, { stop_hook_active: false });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "");
  assert.equal(existsSync(path.join(dir, ".pmaster/evidence")), false, "verify did not run, so no red run is recorded");
  write(dir, "product/features/demo/progress.md", APPROVED);
  assert.equal(hook(dir, { stop_hook_active: false }).json.decision, "block", "an approved plan is checked");
  write(dir, "product/features/demo/implementation.md", "# plan\n");
  assert.equal(hook(dir, { stop_hook_active: false }).stdout, "", "the implementation plan waits for approval too");
});

// real-use F11: after the plan was approved, the design page waiting for approval made the hook run verify and record
// a false same-failure STOP. A design page with no "approval: design" line is waiting too.
test("a design page waiting for approval: allows the stop until the design is approved", () => {
  const dir = failingProject("- [ ] T-001 demo -> verify: scripts/verify -> feature: demo");
  write(dir, "frontend/design/demo/index.html", "<!doctype html>\n");
  const r = hook(dir, { stop_hook_active: false });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "", "waiting for the design approval");
  assert.equal(existsSync(path.join(dir, ".pmaster/evidence")), false, "verify did not run");
  write(dir, "product/features/demo/progress.md", `${APPROVED}- 2026-12-10 approval: design demo\n`);
  assert.equal(hook(dir, { stop_hook_active: false }).json.decision, "block", "an approved design is checked");
  // Review: the "approved:" spelling of the other approval lines counts too, or the hook would stay off for good.
  write(dir, "product/features/demo/progress.md", `${APPROVED}- 2026-12-10 approved: design demo by owner\n`);
  assert.equal(hook(dir, { stop_hook_active: false }).json.decision, "block", "approved: design counts");
});

// The canvas (T-205) holds the drafts of every task: only the one of the task in progress may let the stop through.
test("a draft on the design canvas: the task in progress waits for its own, not for another task's of the same feature", () => {
  const dir = failingProject("- [ ] T-031 쿠폰 -> verify: scripts/verify -> feature: coupon");
  for (const [file, text] of Object.entries(canvasFiles())) write(dir, file, text);
  write(dir, "TASKS.md", SHOP_TASKS.replace("feature: reasons", "feature: coupon"));
  write(dir, "product/features/coupon/intent.md", "<!-- pmx:ai-assumptions -->\n<!-- pmx:hard-decisions -->\n");
  const plan = `- 2026-12-20 task: T-031\n${APPROVED}`;
  write(dir, "product/features/coupon/progress.md", plan);
  assert.equal(hook(dir, { stop_hook_active: false }).stdout, "", "its own draft waits");
  write(dir, "product/features/coupon/progress.md", `${plan}- 2026-12-21 approval: design coupon\n`);
  signed(dir);
  assert.equal(hook(dir, { stop_hook_active: false }).json?.decision, "block", "only the draft of T-040 waits");
});

test("a feature approved before the plan sections existed is still checked", () => {
  const dir = failingProject("- [ ] T-001 demo -> verify: scripts/verify -> feature: demo");
  write(dir, "product/features/demo/intent.md", "# old plan without markers\n");
  assert.equal(hook(dir, { stop_hook_active: false }).json.decision, "block");
});
