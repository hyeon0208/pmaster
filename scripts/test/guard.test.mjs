import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { checkBash, decide, isProtected } from "../lib/guard.mjs";

const guard = path.join(import.meta.dirname, "..", "lib", "guard.mjs");
const bash = (command, cfg = {}) => checkBash(command, cfg);
const edit = (file_path, tool_name = "Edit") => decide({ tool_name, tool_input: { file_path } }, {});

test("editing a protected path is blocked, ordinary code is not", () => {
  assert.ok(edit(".claude/settings.json"));
  assert.ok(edit("workflow.config.json", "Write"));
  assert.ok(edit("scripts/verify"));
  assert.ok(edit("backend/src/test/resources/x/acceptance.json"));
  assert.equal(edit("backend/src/main/kotlin/App.kt"), null);
});

test("protected paths are recognised as relative paths", () => {
  assert.equal(isProtected("product/features/x/acceptance.json"), true);
  assert.equal(isProtected("README.md"), false);
});

test("shell writes to protected files are blocked", () => {
  assert.ok(bash('echo "{}" > workflow.config.json'));
  assert.ok(bash("sed -i 's/3/9/' workflow.config.json"));
  assert.ok(bash("tee .claude/settings.json"));
  assert.ok(bash("cp x.json product/features/a/acceptance.json"));
  assert.equal(bash("grep maxIterations workflow.config.json"), null);
  assert.equal(bash("echo hi > notes.txt"), null);
});

test("nested shell and -c writes are checked too", () => {
  assert.ok(bash("bash -c 'echo > workflow.config.json'"));
});

test("direct push to main or dev is blocked, feature pushes are allowed", () => {
  assert.ok(bash("git push origin HEAD:main"));
  assert.ok(bash("git push origin HEAD:dev"));
  assert.equal(bash("git push origin feat/agent-flow"), null);
  assert.ok(bash("git push origin HEAD:main", { branchStrategy: "gitflow", autoPush: true }));
  assert.equal(bash("git push origin HEAD:main", { branchStrategy: "main", autoPush: true }), null);
});

test("no-verify, hooksPath, alias, force push, merges and rm -rf are blocked", () => {
  assert.ok(bash("git commit --no-verify -m x"));
  assert.ok(bash("git config core.hooksPath /tmp/x"));
  assert.ok(bash("git config alias.p 'push origin HEAD:main'"));
  assert.ok(bash("git push --force origin feat/x"));
  assert.ok(bash("gh pr merge 12 --squash"));
  assert.ok(bash("gh api repos/o/r/pulls/1/merge -X PUT"));
  assert.ok(bash("rm -rf build"));
  assert.equal(bash("git status"), null);
});

test("a blocked command exits 2 with a reason on stderr through the CLI", () => {
  const r = spawnSync(process.execPath, [guard], { input: JSON.stringify({ tool_name: "Bash", tool_input: { command: "gh pr merge 1" } }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd() } });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /gh pr merge is not allowed/);
});

test("an allowed command exits 0 and invalid stdin does not block", () => {
  const ok = spawnSync(process.execPath, [guard], { input: JSON.stringify({ tool_name: "Read", tool_input: {} }), encoding: "utf8" });
  assert.equal(ok.status, 0);
  const bad = spawnSync(process.execPath, [guard], { input: "not json", encoding: "utf8" });
  assert.equal(bad.status, 0);
});
