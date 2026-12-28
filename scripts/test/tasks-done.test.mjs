// tasks-done: TASKS.md has what is left and in progress, TASKS-DONE.md what is finished. Whatever reads tasks reads both, and
// a project that still keeps its finished tasks in TASKS.md works as before.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { leaderPrompt } from "../lib/auto/main.mjs";
import { requiredDocs } from "../lib/docs-index.mjs";
import { redPhase } from "../lib/mistakes.mjs";
import { changeOf } from "../lib/review/change.mjs";
import { taskStage } from "../lib/status.mjs";
import { lineOf, parseTaskLines, readTaskLines } from "../lib/task-records.mjs";
import { acceptance, commit, fakeBin, item, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
// The numbers that pmaster's own TASKS.md had under Completed when they moved.
const MOVED = "006 007 008 009 010 011 012 013 014 015 017 018 019 020 021 022 024 025 026 027 028 029 030 032 035 037 038 040 041 042 043 045 046 047 048 049 050 051 053 054 055 056 060 061 062 063 064 065 067 068 070 071 072 073 074 075 076 077 078 081 085 086 087 088 090 093 096 097 098 099 100 101 102 105 106 110 112 113 114 115 116 118 119 120 122 127 128 129 133 134 137 138 139 140 142 144 145 146 150 151 153 155 156 157 158 159 160 167 169 170 172 173 180 182 184 185 188 200 203 205 206 207 208 209 210 211 213 214 215 216 218 221 226 227 229 230 232 234 235".split(" ").map((n) => `T-${n}`);

const read = (dir, file) => readFileSync(path.join(dir, file), "utf8");
const list = ({ planned = [], now = [], done } = {}) => ["# Tasks", "", "## Planned", "", ...planned, "", "## In Progress", "", ...now, ...(done ? ["", "## Completed", "", ...done] : []), ""].join("\n");
const doneList = (...lines) => ["# Finished tasks", "", "## Completed", "", ...lines, ""].join("\n");
const line = (id, title, { done = false, more = "" } = {}) => `- [${done ? "x" : " "}] ${id} [docs] ${title}${more} -> verify: x`;
const project = (files) => tempProject({ "workflow.config.json": JSON.stringify({ docsLanguage: "en" }), ...files });
const plan = (dir, ...ids) => sh(dir, `scripts/pmx-session plan ${ids.join(" ")}`).stdout;
const finish = (dir, ...args) => spawnSync(process.execPath, ["scripts/lib/task-done.mjs", ...args], { cwd: dir, encoding: "utf8" });
const both = (dir) => [read(dir, "TASKS.md"), read(dir, "TASKS-DONE.md")];

test("done-counts: a task that needs finished ones may start, whichever file has them", () => {
  const needs = line("T-003", "third", { more: " -> depends: T-001, T-002 -> files: docs/a.md" });
  const tasks = list({ planned: [needs], done: [line("T-002", "second", { done: true })] });
  assert.match(plan(project({ "TASKS.md": tasks }), "T-003"), /Waiting: T-003/, "T-001 is nowhere");
  const dir = project({ "TASKS.md": tasks, "TASKS-DONE.md": doneList(line("T-001", "first", { done: true })) });
  assert.match(plan(dir, "T-003"), /Round 1: T-003/);
  assert.doesNotMatch(plan(dir, "T-003"), /Waiting/);
  const status = sh(dir, "scripts/pmx-status all").stdout;
  for (const title of ["T-001 first", "T-002 second"]) assert.ok(status.split("Done")[1]?.includes(title), status);
});

test("done-counts: every line of TASKS-DONE.md is finished, and nothing in TASKS.md hides it", () => {
  const needs = line("T-003", "third", { more: " -> depends: T-001 -> files: docs/a.md" });
  const unticked = line("T-001", "first"), noBox = unticked.replace("[ ] ", "");
  assert.equal(noBox.slice(0, 7), "- T-001");
  for (const done of [unticked, noBox]) for (const tasks of [list({ planned: [needs] }), `${list({ planned: [needs] })}\n\`\`\`md\nnever closed\n`]) {
    assert.match(plan(project({ "TASKS.md": tasks, "TASKS-DONE.md": `${done}\n` }), "T-003"), /Round 1: T-003/, done);
  }
  // A note that names another task does not finish that one.
  const note = `${line("T-009", "ninth", { done: true })}\n  - T-001 comes next\n`;
  assert.match(plan(project({ "TASKS.md": list({ planned: [needs] }), "TASKS-DONE.md": note }), "T-003"), /Waiting: T-003/);
});

test("done-counts: a number that is open in TASKS.md too is not finished", () => {
  const needs = line("T-003", "third", { more: " -> depends: T-001 -> files: docs/a.md" });
  const dir = project({ "TASKS.md": list({ planned: [needs, line("T-001", "first")] }), "TASKS-DONE.md": doneList(line("T-001", "first", { done: true })) });
  assert.match(plan(dir, "T-003"), /Waiting: T-003/);
  assert.equal(lineOf(readTaskLines(dir), "T-001").section, "Planned");
});

test("done-counts: scripts/land takes the commit message of the task that just moved to TASKS-DONE.md", () => {
  const old = line("T-001", "first", { done: true, more: " -> commit: docs: first" });
  const now = line("T-002", "second", { more: " -> commit: docs: second" });
  const dir = project({ "TASKS.md": list({ now: [now] }), "TASKS-DONE.md": doneList(old) });
  write(dir, "TASKS.md", list());
  write(dir, "TASKS-DONE.md", doneList(now.replace("[ ]", "[x]"), old));
  const r = sh(dir, "scripts/land", { PATH: fakeBin(), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /git commit -m 'docs: second'/);
});

test("number-twice: a number of TASKS-DONE.md given to a new task fails; moving a finished line does not", () => {
  const cart = line("T-002", "old cart", { done: true });
  const dir = project({ "TASKS.md": list({ done: [cart] }) });
  commit(dir, { "TASKS.md": list(), "TASKS-DONE.md": doneList(cart) });
  const moved = verify(dir);
  assert.equal(moved.status, 0, moved.stdout);
  assert.deepEqual(lastResult(dir).tasks.twice, []);
  commit(dir, { "TASKS.md": list({ planned: [line("T-002", "new search")] }) });
  const twice = verify(dir);
  assert.equal(twice.status, 1, twice.stdout);
  assert.match(twice.stdout, /T-002 .*new search/);
  assert.match(twice.stdout, /old cart/);
});

test("number-twice: a finished task without a verify field fails wherever it is", () => {
  const dir = project({ "TASKS.md": list() });
  commit(dir, { "TASKS-DONE.md": doneList("- [x] T-004 no check") });
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /T-004 .*no verify field/);
});

test("finish-command: the line moves to the top of the finished ones with its notes, and every other line stays", () => {
  const [a, b, c] = [line("T-001", "first"), line("T-002", "second"), line("T-003", "third", { done: true })];
  const note = "  - a note of the second task";
  const dir = project({ "TASKS.md": list({ planned: [a], now: [b, note] }), "TASKS-DONE.md": doneList(c) });
  const r = finish(dir, "T-002");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(both(dir), [list({ planned: [a] }), doneList(b.replace("[ ]", "[x]"), note, c)]);
});

test("finish-command: a missing file is made, and a file without the heading gets it", () => {
  const b = line("T-002", "second");
  for (const lang of ["en", "ko", "zh"]) {
    const dir = project({ "workflow.config.json": JSON.stringify({ docsLanguage: lang }), "TASKS.md": list({ now: [b] }) });
    assert.equal(finish(dir, "T-002").status, 0);
    assert.match(read(dir, "TASKS-DONE.md"), /^# .+\n\n.*TASKS\.md.*\n\n## Completed\n\n- \[x\] T-002 /, lang);
  }
  const dir = project({ "TASKS.md": list({ now: [b] }), "TASKS-DONE.md": "# Mine\n\nkept\n" });
  assert.equal(finish(dir, "T-002").status, 0);
  assert.equal(read(dir, "TASKS-DONE.md"), `# Mine\n\nkept\n\n## Completed\n\n${b.replace("[ ]", "[x]")}\n`);
});

test("finish-command: what it cannot tell apart it leaves alone", () => {
  const b = line("T-002", "second");
  const done = doneList(line("T-009", "ninth", { done: true }), line("T-002", "another", { done: true }));
  const dir = project({ "TASKS.md": list({ planned: [line("T-005", "a"), line("T-005", "b")], now: [b] }), "TASKS-DONE.md": done });
  const before = both(dir);
  for (const [args, says] of [[["T-077"], /T-077 is not in TASKS\.md/], [["T-005"], /T-005 is on 2 lines/], [["T-002"], /T-002 .*not the same/], [[], /usage/i]]) {
    const r = finish(dir, ...args);
    assert.notEqual(r.status, 0, args[0]);
    assert.match(r.stderr, says);
  }
  const already = finish(dir, "T-009");
  assert.equal(already.status, 0);
  assert.match(already.stdout, /T-009 is already in TASKS-DONE\.md/);
  assert.deepEqual(both(dir), before);
});

test("finish-command: a move that was cut off is finished by the same command", () => {
  const b = line("T-002", "second");
  const done = doneList(b.replace("[ ]", "[x]"), "  - note");
  const dir = project({ "TASKS.md": list({ now: [b, "  - note"] }), "TASKS-DONE.md": done });
  const r = finish(dir, "T-002");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(both(dir), [list(), done]);
  // The notes are not the same: someone wrote on.
  write(dir, "TASKS.md", list({ now: [b, "  - a later note"] }));
  const other = both(dir);
  assert.notEqual(finish(dir, "T-002").status, 0);
  assert.deepEqual(both(dir), other);
});

test("finish-command: a line without a checkbox gets one, and is found where it is", () => {
  const dir = project({ "TASKS.md": list(), "TASKS-DONE.md": doneList("- T-002 [docs] second -> verify: x") });
  assert.match(finish(dir, "T-002").stdout, /T-002 is already in TASKS-DONE\.md/);
  assert.equal(finish(dir, "--undo", "T-002").status, 0);
  assert.deepEqual(both(dir), [list({ now: [line("T-002", "second")] }), doneList()]);
});

test("finish-command: what may be a part of the task is not left behind, and the line never goes where nothing reads it", () => {
  const b = line("T-002", "second");
  const tasks = (...now) => ({ "TASKS.md": list({ now: [b, ...now] }), "TASKS-DONE.md": doneList() });
  const cases = [
    [tasks(`  ${line("T-003", "third")}`, "  - a note after it"), /T-003 is indented under T-002/],
    [tasks("goes on here"), /the line after T-002 is not indented: "goes on here"/],
    [{ ...tasks(), "TASKS-DONE.md": "# Done\n\n## Completed\n\n```\nx\n" }, /code block .* not closed/],
  ];
  for (const [files, says] of cases) {
    const dir = project(files);
    const before = both(dir);
    const r = finish(dir, "T-002");
    assert.notEqual(r.status, 0, String(says));
    assert.match(r.stderr, says);
    assert.deepEqual(both(dir), before);
  }
});

test("finish-command: --undo brings the task back to In Progress", () => {
  const [a, b] = [line("T-001", "first"), line("T-002", "second")];
  const done = doneList(line("T-003", "third", { done: true }));
  const dir = project({ "TASKS.md": list({ planned: [a], now: [b, "  - note"] }), "TASKS-DONE.md": done });
  assert.equal(finish(dir, "T-002").status, 0);
  const r = finish(dir, "--undo", "T-002");
  assert.equal(r.status, 0, r.stderr);
  const now = parseTaskLines(read(dir, "TASKS.md")).filter((t) => t.section === "In Progress");
  assert.deepEqual(now.map((t) => [t.id, t.checked]), [["T-002", false]]);
  assert.match(read(dir, "TASKS.md"), /T-002 .*\n {2}- note\n/);
  assert.equal(read(dir, "TASKS-DONE.md"), done);
  assert.notEqual(finish(dir, "--undo", "T-001").status, 0, "it is not finished");
});

test("record-file: TASKS-DONE.md is a record, not code: no gate, no size, no overlap, no doc to read first", () => {
  const dir = project({
    "TASKS.md": list({ now: [line("T-001", "cart", { more: " -> feature: cart" })], planned: ["a", "b"].map((x, i) => line(`T-01${i}`, x, { more: ` -> feature: ${x} -> files: TASKS-DONE.md, docs/${x}.md` })) }),
    "docs/wiki/README.md": "# Wiki\n\n<!-- pmaster:docs-guard -->\n",
    "product/features/cart/intent.md": "# cart\n",
  });
  const gate = (file) => spawnSync(process.execPath, [path.join(repo, "scripts/lib/plan-gate.mjs")], { input: JSON.stringify({ cwd: dir, tool_name: "Write", tool_input: { file_path: path.join(dir, file), content: "x" } }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: dir } }).status;
  assert.deepEqual([gate("src/a.js"), gate("TASKS-DONE.md")], [2, 0]);
  assert.match(plan(dir, "T-010", "T-011"), /Round 1.*T-010, T-011/);
  assert.ok(requiredDocs(dir, "src/a.js").length > 0);
  assert.deepEqual(requiredDocs(dir, "TASKS-DONE.md"), []);
  commit(dir, { "TASKS-DONE.md": doneList(line("T-000", "zero", { done: true })), "docs/a.md": "a\n" });
  const { changed, lines } = changeOf(dir, "main", "HEAD");
  assert.deepEqual([changed, lines], [["docs/a.md"], 1]);
});

test("record-file: with the criteria just committed, a change of TASKS-DONE.md alone is still the red step", () => {
  const dir = project({ "TASKS.md": list() });
  const rel = "product/features/demo/acceptance.json";
  commit(dir, { [rel]: acceptance("demo", [item("a", "false")]) });
  const args = { top: dir, rootRel: "", root: dir, items: [{ rel, item: { id: "a" } }] };
  write(dir, "TASKS-DONE.md", doneList(line("T-000", "zero", { done: true })));
  assert.equal(redPhase(args), true);
  write(dir, "code.js", "x\n");
  assert.equal(redPhase(args), false);
});

test("told-where: whoever finishes a task is told the command, and whoever looks for one both files", () => {
  const skill = (name) => read(repo, `.claude/skills/${name}/SKILL.md`);
  const move = /node scripts\/lib\/task-done\.mjs <task/;
  assert.match(skill("pmx-run").split("## 4. ")[1].split("## 5. ")[0], move);
  assert.match(skill("pmx-run"), /task-done\.mjs --undo <task/);
  assert.match(skill("pmx-wiki"), move);
  assert.match(leaderPrompt({ id: "T-1", title: "t" }, { words: "w", reviewers: "1", lang: "en" }, "b"), /node scripts\/lib\/task-done\.mjs/);
  assert.match(skill("pmx-ask").split("\n").find((l) => l.includes("`feature: <folder name>`")), /`TASKS\.md` and `TASKS-DONE\.md`/);
});

test("told-where: a session that goes on with a task is told the command", () => {
  const dir = project({ "TASKS.md": list() });
  assert.match(taskStage(dir, { id: "T-001", feature: null, tags: [], files: [] }, { completed: true }).step, /node scripts\/lib\/task-done\.mjs <task>/);
});

test("told-where: the task list of a new or connected project has no place for finished tasks and says where they go", () => {
  for (const lang of ["en", "ko", "zh"]) for (const file of ["TASKS.md", "adopt-TASKS.md"]) {
    const text = read(repo, `scripts/lib/install/docs/${lang}/${file}`);
    assert.doesNotMatch(text, /^## Completed/m, `${lang} ${file}`);
    assert.match(text, /`TASKS-DONE\.md`/, `${lang} ${file}`);
  }
});

test("told-where: pmaster's own TASKS.md has no finished task, and none of the earlier ones is gone", () => {
  assert.deepEqual(parseTaskLines(read(repo, "TASKS.md")).filter((t) => t.checked || t.section === "Completed").map((t) => t.line), []);
  assert.ok(existsSync(path.join(repo, "TASKS-DONE.md")));
  const kept = new Set(parseTaskLines(read(repo, "TASKS-DONE.md")).map((t) => t.id));
  assert.deepEqual(MOVED.filter((id) => !kept.has(id)), []);
});
