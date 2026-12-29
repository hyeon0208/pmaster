// wiki-task-end (T-135): a finished feature or bug task records which wiki pages it changed, or why none. scripts/verify
// checks it; scripts/lib/verify/wiki-record.mjs runs the same check alone, which most cases here use because it is fast.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { leaderPrompt } from "../lib/auto/main.mjs";
import { docsOn, GUIDE_MARK, INDEX, INDEX_MARK, OLD_INDEX } from "../lib/docs-index.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { ANSWERS } from "./pmx-update-helpers.mjs";
import { commit, sh, tempProject, verify, write } from "./verify-helpers.mjs";

const COMMAND = "node scripts/lib/verify/wiki-record.mjs";
const PROGRESS = "product/features/shop/progress.md";
const PAGE = "docs/wiki/architecture/orders.md";
const DOCS_ON = { "docs/wiki/README.md": "# Wiki rules\n\n<!-- pmaster:docs-guard -->\n" };
const page = (text) => `---\ndescription: 주문이 저장되는 법\n---\n# 주문\n\n${text}\n`;

const taskLine = (id, { done = false, feature = "shop" } = {}) => `- [${done ? "x" : " "}] ${id} [backend] order lock -> verify: \`true\`${feature ? ` -> feature: ${feature}` : ""} -> commit: feat: lock`;
const tasks = ({ open = [], done = [] }) => `# Tasks\n\n## In Progress\n\n${open.join("\n")}\n\n## Completed\n\n${done.join("\n")}\n`;
const OPEN = tasks({ open: [taskLine("T-1")] });
const DONE = tasks({ done: [taskLine("T-1", { done: true })] });
const progress = (...records) => `# shop\n\n${records.map((r) => `- 2026-12-30 ${r}`).join("\n")}\n`;

const within = (folder, files) => Object.fromEntries(Object.entries(files).map(([f, text]) => [folder ? `${folder}/${f}` : f, text]));

// Given a project whose T-1 is in progress on main, when a branch finishes it with these progress records and files.
function finished(records, { base = {}, files = {}, tasksAfter = DONE, folder = "" } = {}) {
  const dir = tempProject(within(folder, { ...DOCS_ON, "TASKS.md": OPEN, [PAGE]: page("before"), ...base }));
  commit(dir, within(folder, { "TASKS.md": tasksAfter, ...(records ? { [PROGRESS]: progress(...records) } : {}), ...files }));
  return dir;
}
const alone = (dir, args = "") => sh(dir, `${COMMAND} ${args}`, { GITHUB_BASE_REF: "" });
const checkOf = (...given) => alone(finished(...given));

function fails(run, ...said) {
  assert.equal(run.status, 1, run.stdout + run.stderr);
  for (const text of said) assert.ok(run.stdout.includes(text), `says ${text}:\n${run.stdout}${run.stderr}`);
}
const passes = (run) => assert.equal(run.status, 0, run.stdout + run.stderr);

// ---------- record-needed ----------

test("record-needed: verify fails a finished feature or bug task without a wiki line and says what to write", () => {
  for (const kind of ["feature", "bug"]) {
    const run = verify(finished([`task: T-1 (${kind})`]));
    fails(run, "NOT VERIFIED", "T-1", PROGRESS, "wiki: docs/wiki/", "wiki: none, ");
  }
});

test("record-needed: the same change with a wiki line is VERIFIED", () => {
  const run = verify(finished(["task: T-1 (feature)", `wiki: ${PAGE}`], { files: { [PAGE]: page("after") } }));
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^verify: VERIFIED/);
});

test("record-needed: changes that are not committed count, and so does a project inside the repository", () => {
  const dir = tempProject({ ...DOCS_ON, "TASKS.md": OPEN });
  write(dir, "TASKS.md", DONE);
  write(dir, PROGRESS, progress("task: T-1 (feature)"));
  fails(verify(dir), "NOT VERIFIED", "T-1", PROGRESS);

  const outer = finished(["task: T-1 (feature)"], { folder: "app", base: { "package.json": "{}" } });
  fails(verify(outer, "--root app"), "NOT VERIFIED", "T-1", PROGRESS);
  fails(alone(outer, "--root app"), "T-1");
  const recorded = finished(["task: T-1 (feature)", `wiki: ${PAGE}`], { folder: "app", files: { [PAGE]: page("after") } });
  passes(alone(recorded, "--root app"));
});

test("record-needed: the wiki line of another task of the same feature does not count", () => {
  fails(checkOf(["task: T-1 (feature)", "task: T-2 (feature)", "wiki: none, only a label changed"]), "T-1");
  fails(checkOf(["wiki: none, written before the task began", "task: T-1 (feature)"]), "T-1");
});

test("record-needed: a task that the base does not know and that is finished at once is the same", () => {
  fails(checkOf(["task: T-7 (bug)"], { tasksAfter: tasks({ open: [taskLine("T-1")], done: [taskLine("T-7", { done: true })] }) }), "T-7");
});

test("record-needed: the kind is taken from every task line of the task", () => {
  for (const later of [["task: T-2 (other)", "task: T-1"], ["task: T-1"], ["task: T-1 (other)"], ["task: T-1 (이어서, 사람 세션)"]]) {
    fails(checkOf(["task: T-1 (feature)", ...later]), "T-1");
  }
  passes(checkOf(["task: T-1 (feature)", "task: T-2 (other)", "task: T-1", "wiki: none, only a label changed"]));
});

test("record-needed: a kind that the base has stays, whatever the change does to the line", () => {
  const base = { [PROGRESS]: progress("task: T-1 (feature)", "decision: x") };
  const noFeature = tasks({ done: [taskLine("T-1", { done: true, feature: null })] });
  const moved = tasks({ done: [taskLine("T-1", { done: true, feature: "other-shop" })] });
  fails(checkOf(["task: T-1 (refactor)"], { base }), "T-1", PROGRESS, "feature");
  fails(checkOf(["decision: x"], { base }), "T-1", "task: T-1");
  fails(checkOf(["task: T-1"], { base }), "T-1");
  fails(checkOf(null, { base, tasksAfter: noFeature }), "T-1", PROGRESS);
  fails(checkOf(null, { base, tasksAfter: moved, files: { "product/features/other-shop/progress.md": progress("task: T-1 (other)") } }), "T-1", "product/features/other-shop/progress.md");
  const gone = finished(null, { base });
  sh(gone, `git rm -q ${PROGRESS} && git commit -qm gone`);
  fails(alone(gone), "T-1", PROGRESS);
  passes(checkOf(["task: T-1 (refactor)", "wiki: none, it turned out to change no behavior"], { base }));
});

// ---------- record-true ----------

test("record-true: a changed page of the wiki, decision record, glossary, PRODUCT.md or topic passes", () => {
  const record = (what) => `---\ndescription: Read when ${what}\npaths:\n  - src/**\n---\n# ${what}\n`;
  const changed = {
    [PAGE]: page("after"), "docs/wiki/overview.md": page("new"), "docs/adr/0001-order-lock.md": record("locking"), "docs/topics/orders.md": record("orders"),
    "product/GLOSSARY.md": "# Glossary\n", "product/PRODUCT.md": "# Product\n",
  };
  const dir = finished(["task: T-1 (feature)", `wiki: ${Object.keys(changed).map((f, i) => (i % 2 ? `\`${f}\`` : f)).join(", ")}`], { files: changed });
  passes(alone(dir));
});

test("record-true: a page that is new and not added to git yet passes", () => {
  const dir = finished(["task: T-1 (feature)", "wiki: docs/wiki/policy/refunds.md"]);
  fails(alone(dir), "docs/wiki/policy/refunds.md");
  write(dir, "docs/wiki/policy/refunds.md", page("new"));
  passes(alone(dir));
});

test("record-true: one path that is missing, unchanged or no page fails and is named", () => {
  const files = { [PAGE]: page("after"), "src/order.js": "1\n", "docs/wiki/index.md": "# Index\n", "docs/wiki/README.md": `${DOCS_ON["docs/wiki/README.md"]}More.\n`, "docs/notes.md": "# Notes\n" };
  const base = { "docs/wiki/policy/refunds.md": page("same"), "docs/wiki/policy/gone.md": page("gone") };
  const wrong = ["docs/wiki/policy/missing.md", "docs/wiki/policy/refunds.md", "docs/wiki/policy/gone.md", "src/order.js", "docs/notes.md", "docs/wiki/index.md", "docs/wiki/README.md", "../outside.md", "/etc/hosts", "주문 페이지"];
  const dir = finished(null, { files, base });
  sh(dir, "git rm -q docs/wiki/policy/gone.md && git commit -qm gone");
  for (const bad of wrong) {
    write(dir, PROGRESS, progress("task: T-1 (feature)", `wiki: ${PAGE}, ${bad}`));
    const run = alone(dir);
    fails(run, "T-1", bad);
    assert.ok(!run.stdout.includes(`${PAGE} `), `only the wrong one is named:\n${run.stdout}`);
  }
});

test("record-true: none passes with a reason and fails without one", () => {
  const dir = finished(["task: T-1 (feature)"]);
  const none = (value) => {
    write(dir, PROGRESS, progress("task: T-1 (feature)", `wiki: ${value}`));
    return alone(dir);
  };
  for (const value of ["none, 화면의 글자만 고침", `none, ${PAGE} was changed in an earlier pull request`, "none — only `<Button>` got a colour"]) passes(none(value));
  for (const value of ["", "none", "none,", "none, .", "none, \u200b\u2060", "none, \u3164", "none, <이유>", "none, <why no page had to change>"]) fails(none(value), "T-1", "wiki: none, ");
});

test("record-true: the last wiki line of the task is the one that counts", () => {
  passes(checkOf(["task: T-1 (feature)", "wiki: docs/wiki/policy/missing.md", "wiki: none, only a label changed"]));
  fails(checkOf(["task: T-1 (feature)", "wiki: none, only a label changed", "wiki: docs/wiki/policy/missing.md"]), "docs/wiki/policy/missing.md");
});

// ---------- not-blocked ----------

test("not-blocked: a task line without a kind is VERIFIED, with the words to use when this change wrote it", () => {
  for (const mark of ["task: T-1", "task: T-1 (이어서, 사람 세션)"]) {
    const run = verify(finished([mark]));
    assert.equal(run.status, 0, run.stdout + run.stderr);
    assert.match(run.stdout, /^verify: VERIFIED/);
    assert.match(run.stdout, /^ {2}note: T-1\b.*feature, bug, refactor or other/m);
  }
  const older = finished(["task: T-1", "decision: later"], { base: { [PROGRESS]: progress("task: T-1") } });
  const run = alone(older);
  passes(run);
  assert.doesNotMatch(run.stdout, /note:/);
});

test("not-blocked: one unknown word as the kind fails when this change wrote the line", () => {
  for (const word of ["featrue", "docs", "기능", "机能", "función"]) fails(checkOf([`task: T-1 (${word})`]), "T-1", word, "feature, bug, refactor or other");
  passes(checkOf(["task: T-1 (featrue)", "decision: later"], { base: { [PROGRESS]: progress("task: T-1 (featrue)") } }));
});

test("not-blocked: refactor and other pass without a word", () => {
  for (const kind of ["refactor", "other"]) {
    const run = checkOf([`task: T-1 (${kind})`]);
    passes(run);
    assert.doesNotMatch(run.stdout, /note:|wiki: /);
  }
  fails(checkOf(["task: T-1 (feature)"]), "T-1");
});

test("not-blocked: tasks in progress, tasks finished on the base and a push on main are not looked at", () => {
  passes(checkOf(["task: T-1 (feature)"], { tasksAfter: OPEN }));
  passes(checkOf(["task: T-1 (feature)"], { base: { "TASKS.md": DONE } }));
  const dir = finished(["task: T-1 (feature)"]);
  fails(alone(dir), "T-1");
  sh(dir, "git switch -q main && git merge -q --ff-only feat");
  passes(alone(dir));
});

// Given a project that gathers its changes on dev, where T-1 changed a page that T-2 then moved, when dev goes to main.
test("not-blocked: a release from dev to main does not look again at tasks that dev had already finished", () => {
  const config = { "workflow.config.json": JSON.stringify({ git: { mergeInto: "dev" } }) };
  const dir = tempProject({ ...DOCS_ON, ...config, "TASKS.md": OPEN, [PAGE]: page("before") });
  sh(dir, "git update-ref refs/remotes/origin/main main && git switch -qc dev");
  commit(dir, { "TASKS.md": DONE, [PROGRESS]: progress("task: T-1 (feature)", `wiki: ${PAGE}`), [PAGE]: page("after") });
  sh(dir, `git mv ${PAGE} docs/wiki/architecture/moved.md && git commit -qm moved && git update-ref refs/remotes/origin/dev dev`);
  const release = () => sh(dir, COMMAND, { GITHUB_BASE_REF: "main" });
  passes(release());
  const whole = verify(dir, "", { GITHUB_BASE_REF: "main" });
  assert.equal(whole.status, 0, whole.stdout + whole.stderr);

  const both = tasks({ done: [taskLine("T-1", { done: true }), taskLine("T-2", { done: true })] });
  commit(dir, { "TASKS.md": both, [PROGRESS]: progress("task: T-1 (feature)", `wiki: ${PAGE}`, "task: T-2 (bug)") });
  const later = release();
  fails(later, "T-2");
  assert.doesNotMatch(later.stdout, /T-1\b/, "only what dev has not finished");

  write(dir, "workflow.config.json", "{}");
  fails(release(), "T-1", "T-2");
});

test("not-blocked: a task without a feature, a progress.md or a task line only gets a notice", () => {
  const noFeature = tasks({ done: [taskLine("T-1", { done: true, feature: null })] });
  for (const dir of [finished(null, { tasksAfter: noFeature }), finished(null), finished(["decision: no task line"])]) {
    const run = alone(dir);
    passes(run);
    assert.match(run.stdout, /note: T-1\b/);
  }
});

// ---------- own-docs ----------

test("own-docs: only a project that has pmaster's docs check on is held to the record", () => {
  const records = ["task: T-1 (feature)"];
  fails(verify(finished(records)), "NOT VERIFIED", "T-1");
  const off = verify(finished(records, { base: { "docs/wiki/README.md": "# Our own wiki\n" } }));
  assert.equal(off.status, 0, off.stdout + off.stderr);
  assert.doesNotMatch(off.stdout, /T-1\b/);
});

test("own-docs: taking the mark away in the same change does not turn the check off", () => {
  const files = { "docs/wiki/README.md": "# Wiki rules\n" };
  fails(checkOf(["task: T-1 (feature)"], { files }), "T-1");
  const index = "# Index\n\n<!-- pmaster:docs-index -->\n";
  for (const place of ["docs/wiki/index.md", "docs/INDEX.md"]) {
    fails(checkOf(["task: T-1 (feature)"], { base: { "docs/wiki/README.md": "# Ours\n", [place]: index }, files: { [place]: "# Index\n" } }), "T-1");
  }
});

test("own-docs: a project that keeps an older docs-index.mjs of its own is checked too", () => {
  // What every release since 2.0.0 exported, and nothing newer; it knows only docs/INDEX.md and no wiki pages.
  const older = `export const docsLanguage = () => "en";
export const docErrors = () => [];
export const collectDocs = () => [];
export const docsOn = () => true;
export const requiredDocs = () => [];
export const writeIndex = () => null;
`;
  const base = { "docs/wiki/README.md": "# Ours\n", "docs/INDEX.md": `# Index\n\n${INDEX_MARK}\n`, "scripts/lib/docs-index.mjs": older };
  const missing = verify(finished(["task: T-1 (feature)"], { base }));
  fails(missing, "NOT VERIFIED", "T-1", PROGRESS);
  const good = verify(finished(["task: T-1 (feature)", `wiki: ${PAGE}`], { base, files: { [PAGE]: page("after") } }));
  assert.equal(good.status, 0, good.stdout + good.stderr);
});

test("own-docs: each mark that turns pmaster's docs check on turns this one on", () => {
  for (const [place, mark] of [[INDEX, INDEX_MARK], [OLD_INDEX, INDEX_MARK], ["docs/wiki/README.md", GUIDE_MARK], ["docs/topics/README.md", GUIDE_MARK]]) {
    const dir = finished(["task: T-1 (feature)"], { base: { "docs/wiki/README.md": "# Ours\n", [place]: `# Docs\n\n${mark}\n` } });
    assert.ok(docsOn(dir), place);
    fails(alone(dir), "T-1");
  }
});

// ---------- before-the-pr ----------

test("before-the-pr: the command tells the same problem as verify, and which tasks it looked at when all is well", () => {
  const dir = finished(["task: T-1 (feature)"]);
  const own = alone(dir);
  fails(own, "T-1", PROGRESS);
  const reason = own.stdout.split("\n").find((l) => l.includes("T-1")).trim();
  assert.ok(verify(dir).stdout.includes(reason.replace(/^.*?T-1:? /, "")), "the same words");

  const good = checkOf(["task: T-1 (feature)", "wiki: none, only a label changed"]);
  passes(good);
  assert.match(good.stdout, /T-1\b/);
});

test("before-the-pr: it says when there is nothing to look at, and names tasks still in progress", () => {
  const nothing = alone(tempProject({ ...DOCS_ON, "TASKS.md": tasks({}) }));
  passes(nothing);
  assert.match(nothing.stdout, /no task/i);

  const open = checkOf(["task: T-1 (feature)"], { tasksAfter: OPEN });
  passes(open);
  assert.match(open.stdout, /T-1\b.*In Progress.*Completed/);
});

test("before-the-pr: without a base branch it ends with 2", () => {
  const dir = finished(["task: T-1 (feature)"]);
  sh(dir, "git branch -qD main");
  const run = alone(dir);
  assert.equal(run.status, 2, run.stdout + run.stderr);
  assert.match(run.stderr, /no base branch/);
});

test("before-the-pr: it runs no other check and no test", () => {
  const touch = "touch ran.txt";
  const base = { "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": touch, "check:config": touch, "check:docs": touch } }) };
  const dir = finished(["task: T-1 (feature)", "wiki: none, only a label changed"], { base, files: { "scripts/x.mjs": "1;\n" } });
  passes(alone(dir));
  assert.deepEqual(["ran.txt", ".pmaster/evidence"].filter((f) => existsSync(path.join(dir, f))), []);
  verify(dir);
  assert.ok(existsSync(path.join(dir, "ran.txt")), "verify does run them");
});

test("before-the-pr: the skill of a new project and the leader of autonomous work say how to record and check it", () => {
  const skill = planFiles(ANSWERS).get(".claude/skills/pmx-run/SKILL.md").data.toString("utf8");
  for (const text of ["task: <task id> (feature|bug|refactor|other)", "wiki: none, <why", "wiki: <page>"]) assert.ok(skill.includes(text), `pmx-run has ${text}`);
  const moved = skill.indexOf("move the task to `## Completed`");
  assert.ok(moved > 0 && skill.indexOf(COMMAND) > moved, "the command comes after the move");
  for (const ci of [true, false]) {
    const text = leaderPrompt({ id: "T-1", title: "t" }, { words: "w", reviewers: "1", lang: "en" }, "b", { ci });
    assert.ok(text.includes(COMMAND), `ci ${ci}`);
    assert.match(text, /Completed/);
  }
});
