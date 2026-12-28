// leftover-tasks: only what really happens becomes a task. What a review leaves over is written in TASKS.md on one
// condition, and the three texts that tell an AI to write it there say the same condition.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as runner from "../lib/auto/main.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// The condition: it happens in normal use, and the harm can be told.
const saysWhen = (text) => {
  assert.match(text, /TASKS\.md`? only when it really happens in normal use/);
  assert.match(text, /what harm it does/);
};
const saysSecurity = (text) => {
  assert.match(text, /security problem that someone can cause on purpose counts/);
  assert.match(text, /say what has to be protected, never how to break it, in any file of the repository/);
};

test("review-rule: pmx-review says which leftovers become tasks and where the others stay", () => {
  const act = readFileSync(path.join(repo, ".claude/skills/pmx-review/SKILL.md"), "utf8").split("## 3. Act")[1];
  saysWhen(act);
  saysSecurity(act);
  assert.match(act, /seen, or you can name the ordinary step where it happens/);
  assert.match(act, /[Rr]are cases, matters of taste and other designs stay in `cross-review\.md`/);
});

test("record-rule: the record scripts/review writes gives the condition for a next task", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "leftover-tasks-"));
  try {
    cpSync(path.join(repo, "scripts"), path.join(dir, "scripts"), { recursive: true, filter: (f) => !f.includes(`${path.sep}test`) });
    cpSync(path.join(repo, "docs/experts"), path.join(dir, "docs/experts"), { recursive: true });
    const feature = path.join(dir, "product/features/demo");
    mkdirSync(feature, { recursive: true });
    writeFileSync(path.join(feature, "intent.md"), "# demo\n");
    writeFileSync(path.join(feature, "acceptance.json"), '{"feature":"demo","items":[]}\n');
    writeFileSync(path.join(dir, "workflow.config.json"), "{}\n");
    spawnSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
    const r = spawnSync(process.execPath, ["scripts/lib/review/main.mjs", "plan", "demo", "--size", "small", "--reviewers", "2"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const decision = r.stdout.split("### Fresh start decision")[1].split("| Alternative |")[0];
    for (const choice of [/keep/, /change now/, /next task/, /reason/]) assert.match(decision, choice);
    saysWhen(decision);
    saysSecurity(decision);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("leader-rule: the leader's first text and the text that sends findings back give the same condition", () => {
  const run = { id: "20270101-000000", reviewers: "default", parallel: 1, tasks: [], lang: "en" };
  const first = runner.leaderPrompt({ id: "T-1", title: "x" }, run, "auto/x");
  const fix = runner.fixPrompt(1, "a".repeat(40), ["reason"], [{ severity: "minor", id: "bugs-1-r1-1", title: "t", detail: "d" }]);
  for (const text of [first, fix]) {
    saysWhen(text);
    saysSecurity(text);
    assert.match(text, /progress\.md/);
    assert.match(text, /what a person asked for is always a task/i);
    assert.match(text, /[Rr]are cases, matters of taste and other designs/);
    assert.doesNotMatch(text, /write (it|them) in TASKS\.md( only)?\./);
  }
  assert.match(first, /if the goal cannot be met without it, run `scripts\/pmx-auto add-task/);
});
