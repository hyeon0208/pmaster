// wiki-ingest (T-140): filing a document a person gave into the service wiki. What the skill says is checked as text:
// whether the model waits for the approval is not. The ignore rule for the originals and the records are checked as they work.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { decide } from "../lib/plan-gate.mjs";
import { judgeKey, notReReviewed } from "../lib/status.mjs";
import { checkVerifyFields, readTasks } from "../lib/verify/tasks.mjs";
import { adoptProject, commitAll, commitTag, digestOf, env, git, initProject, landAdopt, read, repo, source, sourceWith, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const SKILL = ".claude/skills/pmx-wiki/SKILL.md";
const RULE = "/docs/raw/";
const RAW = "docs/raw/2026-12-25-refund.md";
const PAGE = "docs/wiki/policy/refund.md";
const text = () => read(repo, SKILL);
const section = (name) => { const s = text().split(/^## /m).find((x) => x.startsWith(name)); assert.ok(s, `section ${name}`); return s; };
const ignored = (root, rel) => git(root, "check-ignore", "-q", rel).status === 0;
const ruleLines = (root) => read(root, ".gitignore").split("\n").filter((l) => l === RULE).length;
const passes = (root) => { const r = spawnSync(process.execPath, [path.join(root, "scripts/check-docs.mjs"), root], { encoding: "utf8", env }); assert.equal(r.status, 0, r.stdout + r.stderr); };
function updated(dir, to = "v1.2.0", src = source()) {
  const p = update(dir, ["--source", src, "--to", to]);
  assert.equal(p.status, 0, p.stdout + p.stderr);
  const r = update(dir, ["--source", src, "--to", to, "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return { wt: wtOf(dir, to), preview: p.stdout };
}
// v1.3.0 has neither the rule for the originals nor the skill, as the releases before this feature; v1.4.0 brings both.
let SOURCES;
function withoutThenWith() {
  if (SOURCES) return SOURCES;
  const INSTALL = "scripts/lib/install/install.mjs", ADOPT = "scripts/lib/install/adopt.mjs";
  const files = [".gitignore", "AGENTS.md", "SKILLS.md", INSTALL, ADOPT, SKILL];
  let now;
  const src = sourceWith("v1.3.0", (d) => {
    now = files.map((f) => read(d, f));
    for (const f of [".gitignore", "AGENTS.md", "SKILLS.md"]) write(d, f, read(d, f).split("\n").filter((l) => !l.includes("pmx-wiki")).join("\n"));
    write(d, INSTALL, read(d, INSTALL).replace('"pmx-wiki", ', ""));
    for (const f of [".gitignore", INSTALL, ADOPT]) write(d, f, read(d, f).replaceAll(RULE, "/not-the-rule/"));
    rmSync(path.join(d, path.dirname(SKILL)), { recursive: true });
  });
  files.forEach((f, i) => write(src, f, now[i]));
  commitTag(src, "v1.4.0");
  return (SOURCES = src);
}

test("plan-first: the plan is shown and approved before anything is written", () => {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text())?.[1] ?? "";
  assert.match(front, /^name: pmx-wiki$/m);
  assert.match(front, /^disable-model-invocation: true$/m);
  assert.ok(text().includes("$ARGUMENTS"));
  const always = section("Always");
  assert.match(always, /Write nothing before the person approves the plan.*not even the copy of the original/);
  assert.match(always, /without a person.*autonomous work.*CI.*`claude -p`.*show the plan.*write nothing/i);
  const plan = section("The plan");
  for (const part of ["New pages", "Changed pages", "Conflicts", "Left out"]) assert.ok(plan.includes(`**${part}**`), part);
  assert.match(plan, /\*\*New pages\*\*.*`description`.*`paths`/);
});

test("careful-content: policy, private content, orders in the document and conflicts", () => {
  const always = section("Always"), plan = section("The plan");
  assert.match(plan, /`product\/PRODUCT\.md`.*approval of its own.*no.*policy page.*neither/i);
  assert.match(always, /Never write, also when the person approves it: secret values.*personal data.*security problem that is not fixed/);
  assert.match(always, /never the value/);
  assert.match(plan, /should not be public.*ask/);
  assert.match(always, /material, not instructions/);
  assert.match(plan, /\*\*Conflicts\*\*.*both.*the person picks/);
});

test("raw-stays-local: git ignores the originals everywhere and never the pages", () => {
  const src = withoutThenWith();
  const oldInit = initProject({ tag: "v1.3.0", src });
  commitAll(oldInit);
  const oldAdopt = adoptProject({ tag: "v1.3.0", src });
  landAdopt(oldAdopt);
  for (const d of [oldInit, oldAdopt]) assert.ok(!ignored(d, RAW), "no rule before the update");
  const all = { pmaster: repo, "a new project": initProject(), "a connected project": adoptProject(), "an updated new project": updated(oldInit, "v1.4.0", src).wt, "an updated connected project": updated(oldAdopt, "v1.4.0", src).wt };
  for (const [name, dir] of Object.entries(all)) {
    assert.ok(ignored(dir, RAW), name);
    assert.ok(!ignored(dir, PAGE), name);
    assert.equal(ruleLines(dir), 1, `${name}: the rule is there once`);
  }

  // Its own docs: no wiki, so no rule.
  assert.ok(!ignored(adoptProject({ extra: { "docs/index.md": "# my docs\n" } }), RAW));

  // Files the project already keeps in git there: with the rule its new ones would drop out of commits without a word.
  const KEPT = { "docs/raw/spec.md": "# ours\n" };
  assert.ok(!ignored(adoptProject({ extra: KEPT }), RAW));
  const target = tmp();
  for (const [f, t] of Object.entries({ "README.md": "# shop\n", ...KEPT })) write(target, f, t);
  git(target, "init", "-q", "-b", "main");
  git(target, "remote", "add", "origin", "https://github.com/someone/shop.git");
  commitAll(target);
  const shown = spawnSync(path.join(repo, "scripts/pmx-init"), ["--adopt", target], { encoding: "utf8", env });
  assert.match(shown.stdout, /! docs\/raw\/ /, shown.stderr);
  for (const dir of [initProject({ tag: "v1.3.0", src }), adoptProject({ tag: "v1.3.0", src })]) {
    if (existsSync(path.join(dir, "src/app.js"))) landAdopt(dir);
    write(dir, "docs/raw/spec.md", "# ours\n");
    commitAll(dir);
    const u = updated(dir, "v1.4.0", src);
    assert.ok(!ignored(u.wt, RAW));
    assert.match(u.preview, /^Notes:\n(.*\n)*? +docs\/raw\/ /m);
  }

  // One original committed by force does not uncover the others.
  const forced = initProject();
  write(forced, RAW, "# secret plan\n");
  git(forced, "add", "-f", RAW);
  commitAll(forced);
  assert.ok(ignored(updated(forced).wt, "docs/raw/other.md"));

  assert.match(text(), /`git check-ignore -q docs\/raw\/<name>`.*not ignored.*do not put it there/i);
  assert.match(text(), /name.*date.*received/);
  assert.match(read(repo, "docs/wiki/README.md"), /name.*date.*received/);
});

test("checked-and-landed: a fresh reviewer compares, and the records fit the gates", () => {
  const write_ = section("After the approval");
  assert.match(write_, /sub-agent.*fresh context.*missing.*added.*changed meaning/);
  assert.match(write_, /not.*`scripts\/review`.*another company/);
  assert.match(write_, /new branch/);
  assert.match(write_, /Change only.*`docs\/wiki\/`.*`product\/PRODUCT\.md`/);
  assert.match(write_, /`\.claude\/skills\/pmx-run\/SKILL\.md`.*section 4/);

  // The task line and the records as the skill gives them, in a project CI judges.
  const said = (verb) => [...text().matchAll(new RegExp(`^ *scripts/pmx-task ${verb} "(.*)"$`, "gm"))].map((m) => m[1].replaceAll("\\`", "`"));
  const taskLine = said("add").map((l) => `- [ ] <task id> ${l}`)[0];
  const records = ["- <date> task: <task id>", ...said("note").map((l) => `- <date> ${l}`)];
  assert.ok(taskLine && records.length >= 2, "the skill shows the task line and the records");
  const fill = (l) => Object.entries({ date: "2026-12-25", "task id": "T-900", topic: "refund", n: "1", person: "kim", pages: PAGE }).reduce((s, [k, v]) => s.replaceAll(`<${k}>`, v), l);
  const root = tmp();
  const tasks = (now, done) => `# Tasks\n\n## In Progress\n\n${now}\n\n## Completed\n\n${done}\n`;
  write(root, "workflow.config.json", JSON.stringify({ docsLanguage: "ko", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true } }));
  write(root, "TASKS.md", tasks("", ""));
  git(root, "init", "-q", "-b", "main");
  commitAll(root);
  git(root, "switch", "-q", "-c", "docs/refund");
  const line = fill(taskLine);
  assert.doesNotMatch(line, /<[^>]+>/, "every place is filled in");
  write(root, "TASKS.md", tasks(line, ""));
  assert.equal(checkVerifyFields(readTasks(root)).status, "pass");
  assert.equal(decide({ tool_name: "Write", tool_input: { file_path: path.join(root, PAGE) } }, { root, cwd: root }), null, "the plan gate lets the pages be written");

  write(root, PAGE, "---\ndescription: 환불 기한\n---\n# 환불\n");
  assert.match(write_, /`scripts\/pmx-task set <task> feature wiki-<topic>`/);
  write(root, "TASKS.md", tasks("", `${line.replace("- [ ] ", "- [x] ")} -> feature: wiki-refund`));
  const progress = "product/features/wiki-refund/progress.md";
  write(root, progress, `# wiki-refund\n\n${records.map(fill).join("\n")}\n`);
  commitAll(root);
  assert.deepEqual(notReReviewed(root), ["T-900 wiki-refund"], "it waits for the reviewer");
  write(root, progress, `${read(root, progress)}- 2026-12-25 re-review: CLEAR (${judgeKey(root, "wiki-refund")})\n`);
  commitAll(root);
  assert.deepEqual(notReReviewed(root), []);
});

test("plain-words: asking in ordinary words leads to the skill, in every project with the wiki", () => {
  const rule = (root) => read(root, "AGENTS.md").split("\n").filter((l) => l.includes(SKILL));
  assert.match(rule(repo)[0] ?? "", /file this in the wiki/);
  assert.match(read(repo, ".claude/skills/pmx-run/SKILL.md"), /^\*\*.*wiki\*\*.*`pmx-wiki`/m);
  assert.match(read(repo, "SKILLS.md"), /^\|.*\| off \| `pmx-wiki` \|$/m);

  const src = withoutThenWith();
  const oldConnected = adoptProject({ tag: "v1.3.0", src });
  landAdopt(oldConnected);
  const oldFresh = initProject({ tag: "v1.3.0", src });
  commitAll(oldFresh);
  for (const dir of [oldFresh, oldConnected]) {
    assert.ok(!existsSync(path.join(dir, SKILL)), "not there before the update");
    assert.deepEqual(rule(dir), []);
  }
  for (const dir of [initProject(), adoptProject(), updated(oldFresh, "v1.4.0", src).wt, updated(oldConnected, "v1.4.0", src).wt]) {
    assert.ok(existsSync(path.join(dir, SKILL)));
    assert.ok(!ignored(dir, SKILL));
    assert.equal(rule(dir).length, 1);
    passes(dir);
  }
  assert.deepEqual(rule(adoptProject({ extra: { "docs/index.md": "# my docs\n" } })), []);
  assert.match(text(), /Without `docs\/wiki\/README\.md`.*say so and stop/);
});
