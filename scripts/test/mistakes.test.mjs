import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { acceptance, commit, item, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";
import { due, DEFAULTS, read, recordVerify } from "../lib/mistakes.mjs";

const fail = (msg) => JSON.stringify({ private: true, scripts: { "test:scripts": 'node -e "process.exit(0)"', "check:config": 'node -e "process.exit(0)"', "check:docs": `echo '${msg}' && exit 1` } });
const tasks = (...lines) => `# Tasks\n\n## In Progress\n\n${lines.join("\n")}\n\n## Completed\n`;
const task = (id, feature) => `- [ ] ${id} [x] work -> verify: scripts/verify${feature ? ` -> feature: ${feature}` : ""}`;
const log = (dir) => {
  const f = path.join(dir, ".pmaster", "mistakes.jsonl");
  return existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
};
const mistakes = (dir, args) => sh(dir, `scripts/mistakes ${args}`);

test("the same failure repeated in one task is one line", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": fail("heading 3 is wrong") });
  verify(dir);
  const r = verify(dir);
  assert.match(r.stdout, /verify: NOT VERIFIED/);
  const rows = log(dir);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].task, ".#T-001");
  assert.equal(rows[0].source, "agent");
  assert.match(rows[0].class, /^check root-check-docs: heading N is wrong$/);
  assert.equal(rows[0].symptom, "heading 3 is wrong");
});

test("the first run prints the new id and how to add the cause", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": fail("x failed") });
  assert.match(verify(dir).stdout, /mistake m-\S+ recorded\. After fixing it, add the cause: scripts\/mistakes note m-/);
});

test("red phase: new criteria not committed, or the red commit with only product/ changes, is not recorded", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001", "f")) });
  const items = ["a", "b", "c"].map((id) => item(id, `node -e "if(!require('fs').existsSync('impl.txt')){console.error('impl.txt is missing');process.exit(1)}"`));
  write(dir, "product/features/f/acceptance.json", acceptance("f", items));
  let r = verify(dir);
  assert.match(r.stdout, /verify: NOT VERIFIED/);
  assert.match(r.stdout, /red phase/);
  assert.equal(log(dir).length, 0);

  commit(dir, {}, "test: f acceptance criteria");
  write(dir, "product/features/f/progress.md", "- note\n");
  verify(dir);
  assert.equal(log(dir).length, 0, "red commit plus product/ notes is still the red phase");

  write(dir, "src/impl.js", "// started\n");
  r = verify(dir);
  assert.ok(log(dir).length > 0, `implementation started, so failures count\n${r.stdout}`);
});

test("judge and CI runs are not recorded: detached HEAD, GITHUB_ACTIONS", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": fail("broken") });
  verify(dir, "", { GITHUB_ACTIONS: "true" });
  assert.equal(log(dir).length, 0);
  sh(dir, "git switch -q --detach");
  verify(dir);
  assert.equal(log(dir).length, 0);
});

test("two In Progress tasks without --feature: not recorded, with a hint", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001"), task("T-002")), "package.json": fail("broken") });
  const r = verify(dir);
  assert.match(r.stdout, /2 tasks are In Progress; pass --feature/);
  assert.equal(log(dir).length, 0);
});

test("the same class in two tasks is due; threshold 3 is not; resolve clears it", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": fail("lint rule x") });
  verify(dir);
  commit(dir, { "TASKS.md": tasks(task("T-002")) });
  verify(dir);
  assert.equal(log(dir).length, 2);
  const groups = JSON.parse(mistakes(dir, "due --json").stdout);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].tasks.sort(), [".#T-001", ".#T-002"]);

  write(dir, "workflow.config.json", JSON.stringify({ selfCorrect: { threshold: 3 } }));
  assert.equal(mistakes(dir, "due").stdout.trim(), "nothing due");
  write(dir, "workflow.config.json", "{}");

  const r = mistakes(dir, `resolve ${groups[0].ids.join(" ")} --status already-enforced --by "check:docs"`);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(mistakes(dir, "due").stdout.trim(), "nothing due");
  assert.ok(log(dir).every((m) => m.status === "already-enforced" && m.by === "check:docs"));
});

test("due counts per root and only open agent lines, user rules per userThreshold", () => {
  const row = (task, root, extra = {}) => ({ id: task, status: "open", source: "agent", class: "c", task, root, stop: false, ...extra });
  assert.equal(due([row("a#1", "a"), row("b#1", "b")], DEFAULTS).length, 0, "different roots are counted apart");
  assert.equal(due([row("a#1", "a"), row("a#2", "a", { status: "resolved" })], DEFAULTS).length, 0);
  assert.equal(due([row("a#1", "a", { source: "user", scope: "rule" })], DEFAULTS).length, 1);
  assert.equal(due([row("a#1", "a", { source: "user", scope: "candidate" })], DEFAULTS).length, 0);
  assert.equal(due([row("a#1", "a", { source: "user", scope: "rule" })], { ...DEFAULTS, userThreshold: 2 }).length, 0);
});

test("user corrections: rule is due at once, task-only is recorded but not due, note adds the cause", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")) });
  assert.equal(mistakes(dir, `add --source user --rule "this time use a list" --scope task`).status, 0);
  assert.equal(mistakes(dir, "due").stdout.trim(), "nothing due");
  const r = mistakes(dir, `add --source user --rule "Service interface 만들지 마" --scope rule`);
  assert.match(r.stdout, /recorded m-/);
  const id = r.stdout.trim().split(" ").at(-1);
  assert.match(mistakes(dir, "due").stdout, /user Service interface 만들지 마/);
  assert.equal(mistakes(dir, `note ${id} --cause "copied a Java habit"`).status, 0);
  const rows = log(dir);
  assert.equal(rows.find((m) => m.id === id).cause, "copied a Java habit");
  assert.equal(rows.find((m) => m.scope === "task").status, "task-only");
  assert.equal(mistakes(dir, "add --source user --rule x --scope wrong").status, 2);
  assert.equal(mistakes(dir, "note m-none --cause y").status, 1);
});

test("a judge failure already recorded by verify for the task is not added twice", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": fail("heading 3 is wrong") });
  verify(dir);
  const cls = log(dir)[0].class;
  assert.match(mistakes(dir, `add --origin judge --class "${cls}"`).stdout, /already recorded/);
  assert.deepEqual(log(dir)[0].origin, ["verify", "judge"]);
});

test("a judge failure after the task moved to Completed: --task is required and matches the verify line", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": fail("heading 3 is wrong") });
  verify(dir);
  const cls = log(dir)[0].class;
  commit(dir, { "TASKS.md": "# Tasks\n\n## In Progress\n\n## Completed\n\n- [x] T-001 [x] work -> verify: scripts/verify\n" }, "done");
  const r = mistakes(dir, `add --origin judge --class "${cls}"`);
  assert.equal(r.status, 2);
  assert.match(r.stdout + r.stderr, /pass --task \.#<task id>/);
  assert.equal(log(dir).length, 1, "no #none line");
  assert.match(mistakes(dir, `add --origin judge --class "${cls}" --task .#T-001`).stdout, /already recorded/);
  assert.equal(log(dir).length, 1);
  assert.equal(due(log(dir), DEFAULTS, ".").length, 0, "one task is not a repeat");
});

test("parallel writers do not lose lines", async () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")) });
  const run = (n) => new Promise((resolve) => {
    const p = spawn("bash", ["-c", `for i in 1 2 3 4 5; do scripts/mistakes add --source user --rule "rule ${n}-$i" --scope rule >/dev/null; done`], { cwd: dir });
    p.on("close", resolve);
  });
  await Promise.all([run("a"), run("b"), run("c")]);
  assert.equal(log(dir).length, 15);
  assert.ok(!existsSync(path.join(dir, ".pmaster", "mistakes.jsonl.lock")));
});

test("a worktree writes to the main checkout's log", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": fail("broken") });
  const wt = `${dir}-wt`;
  sh(dir, `git worktree add -q -b feat2 "${wt}"`);
  verify(wt);
  assert.equal(log(dir).length, 1);
  assert.ok(!existsSync(path.join(wt, ".pmaster", "mistakes.jsonl")));
});

test("STOP (same failure limit) marks the line, even in the red phase", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001", "f")), "workflow.config.json": JSON.stringify({ maxSameFailure: 2 }) });
  write(dir, "product/features/f/acceptance.json", acceptance("f", ["a", "b", "c"].map((id) => item(id, `node -e "console.error('${id} failed');process.exit(1)"`))));
  verify(dir);
  assert.equal(log(dir).length, 0);
  const r = verify(dir);
  assert.match(r.stdout, /STOP same-failure limit/);
  const rows = log(dir);
  assert.ok(rows.length > 0 && rows.every((m) => m.stop && m.origin.includes("stop")), JSON.stringify(rows));
});

test("one failing test seen by a check row and its acceptance row is one line", () => {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "pmx-ml-")), "mistakes.jsonl");
  const symptom = "CountItemsTest > Then: 42를 돌려준다 FAILED";
  const failures = [
    { signature: "check backend-test: CountItemsTest > Then: N를 돌려준다 FAILED", symptom },
    { signature: "acceptance item-count/count-items: CountItemsTest > Then: N를 돌려준다 FAILED", symptom },
    { signature: "acceptance item-count/other: something else", symptom: "something else" },
  ];
  recordVerify({ file, task: ".#T-1", root: ".", commit: "a", failures, stopSigs: new Set(), files: ["x"], at: "t1" });
  assert.deepEqual(read(file).map((r) => r.class.split(":")[0]), ["check backend-test", "acceptance item-count/other"]);
});

test("node-echo-once: one failing node test seen by a check and its acceptance item is one line, whatever the durations", () => {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "pmx-ml-")), "mistakes.jsonl");
  const row = (name, symptom) => ({ signature: `${name}: ${symptom.replace(/\d+/g, "N")}`, symptom });
  const failures = [
    row("check root-test-scripts", "✖ case 1 (731.808375ms)"),
    row("acceptance demo/echo", "✖ case 1 (12ms)"),
    row("acceptance demo/other", "✖ case 2 (731.808375ms)"),
  ];
  recordVerify({ file, task: ".#T-1", root: ".", commit: "a", failures, stopSigs: new Set(), files: ["x"], at: "t1" });
  assert.deepEqual(read(file).map((r) => r.class.split(":")[0]), ["check root-test-scripts", "acceptance demo/other"]);
  assert.equal(read(file)[0].symptom, "✖ case 1 (731.808375ms)");
});

test("a line recorded with the old duration form counts as the same mistake as a new one", () => {
  const cfg = { threshold: 2, userThreshold: 1 };
  const file = path.join(mkdtempSync(path.join(tmpdir(), "pmx-ml-")), "mistakes.jsonl");
  const record = (task, cls) => recordVerify({ file, task, root: ".", commit: "a", failures: [{ signature: cls, symptom: "✖ x" }], stopSigs: new Set(), files: [], at: "t1" });
  record(".#T-1", "acceptance demo/a: ✖ links (N.Nms)");
  assert.equal(record(".#T-1", "acceptance demo/a: ✖ links (Nms)")[0].created, false);
  record(".#T-2", "acceptance demo/a: ✖ links (Nms)");
  record(".#T-2", "acceptance demo/a: ✖ other (Nms)");
  assert.deepEqual(due(read(file), cfg).map((g) => g.tasks), [[".#T-1", ".#T-2"]]);
});

test("a repeat refreshes the commit and changed files", () => {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "pmx-ml-")), "mistakes.jsonl");
  const failures = [{ signature: "check c: x", symptom: "x" }];
  recordVerify({ file, task: ".#T-1", root: ".", commit: "a", failures, stopSigs: new Set(), files: ["one"], at: "t1" });
  recordVerify({ file, task: ".#T-1", root: ".", commit: "b", failures, stopSigs: new Set(), files: ["one", "two"], at: "t2" });
  const rows = read(file);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].commit, "b");
  assert.deepEqual(rows[0].files, ["one", "two"]);
});

test("result.json carries the mistake ids verify recorded", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": fail("heading 3 is wrong") });
  verify(dir);
  const result = lastResult(dir);
  assert.equal(result.mistakes?.[0]?.id, log(dir)[0].id);
});

test("a flaky (INCONCLUSIVE) run is not recorded as a mistake", () => {
  const dir = tempProject();
  const flaky = `node -e "const f='.flaky';const fs=require('fs');if(fs.existsSync(f))process.exit(0);fs.writeFileSync(f,'');process.exit(1)"`;
  commit(dir, { "TASKS.md": tasks(task("T-001")), "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": flaky, "check:config": "true", "check:docs": "true" } }) });
  const r = verify(dir);
  assert.equal(r.status, 2, r.stdout);
  assert.equal(log(dir).length, 0);
});
