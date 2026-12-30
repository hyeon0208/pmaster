// no-topics-folder (T-240): new and connected projects get the service wiki without the older docs/topics/ folder, an update
// still knows which projects use pmaster's docs, and projects that have topic docs keep them.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { adoptProject, commitAll, digestOf, env, git, initProject, landAdopt, read, record, releasedThenHere, repo, source, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const TOPICS = "docs/topics", TOPICS_GUIDE = "docs/topics/README.md";
const GUIDE = "docs/wiki/README.md", INDEX = "docs/wiki/index.md", RECORD = ".pmaster/installed.json";
const PAGE = "---\ndescription: How the app starts\npaths:\n  - src/**\n---\n# The app\n";
const TOPIC = "---\ndescription: Read when changing the app.\npaths:\n  - src/**\n---\n# Our app\n";
const OWN_DOCS = { "docs/adr/0001-own.md": "# 0001 ours\n", "docs/index.md": "# our docs\n" };
const READ_RULE = "| Read a doc's whole file"; // the row of AGENTS.md that only projects with pmaster's docs have

const has = (root, rel) => existsSync(path.join(root, rel));
const node = (root, script, args = [], input) => spawnSync(process.execPath, [path.join(root, script), ...args], { cwd: root, encoding: "utf8", input, env: { ...env, CLAUDE_PROJECT_DIR: root } });
const passes = (root) => { const r = node(root, "scripts/check-docs.mjs", [root]); assert.equal(r.status, 0, r.stdout + r.stderr); };
const makeIndex = (root) => assert.equal(node(root, "scripts/lib/docs-index.mjs", [root]).status, 0);

// An edit of the app's code with the project's own docs guard, in a session that has read nothing.
function blockedBy(root, doc) {
  const transcript = path.join(tmp(), "s1.jsonl");
  writeFileSync(transcript, `${JSON.stringify({ type: "user", isSidechain: false, message: { role: "user", content: "start" } })}\n`);
  const input = { session_id: "s1", cwd: root, transcript_path: transcript, hook_event_name: "PreToolUse", tool_name: "Edit", tool_input: { file_path: path.join(root, "src/app.js"), old_string: "a", new_string: "b" } };
  const r = node(root, "scripts/lib/docs-guard.mjs", [], JSON.stringify(input));
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.ok(r.stderr.includes(doc), r.stderr);
}
function hasWikiOnly(root, what) {
  assert.ok(!has(root, TOPICS), `${what}: no docs/topics/`);
  assert.deepEqual(Object.keys(record(root).files).filter((f) => f.startsWith(TOPICS)), [], `${what}: none in the record`);
  for (const f of [GUIDE, INDEX]) assert.ok(has(root, f), `${what}: ${f}`);
  assert.ok(read(root, "AGENTS.md").includes(READ_RULE), `${what}: the rule to read docs first`);
  passes(root);
}

const connect = (options) => { const dir = adoptProject(options); git(dir, "config", "--unset", "core.hooksPath"); landAdopt(dir); return dir; };
const preview = (dir, args, script) => { const r = update(dir, args, { script }); assert.equal(r.status, 0, r.stdout + r.stderr); return r; };
function updated(dir, { src = source(), to = "v1.2.0", base } = {}) {
  const script = path.join(src, "scripts/pmx-update");
  const args = ["--project", dir, "--source", src, "--to", to, ...(base ? ["--base", base] : [])];
  const p = preview(dir, args, script);
  const r = update(dir, [...args, "--yes", digestOf(p), "--accept-weaker"], { script });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return { wt: wtOf(dir, to), preview: p.stdout };
}

// What an update can find of the install: all of the record, a record without what adopt decided, no record.
const RECORDS = {
  "with its record": () => ({}),
  "with a record that does not say what adopt decided": (dir) => {
    const { install, ...rest } = record(dir);
    write(dir, RECORD, `${JSON.stringify(rest, null, 2)}\n`);
    commitAll(dir, "an older record");
    return {};
  },
  "without a record": (dir) => {
    rmSync(path.join(dir, RECORD));
    commitAll(dir, "no record");
    return { base: "v1.1.0" };
  },
};

test("new-without-topics: new and connected projects have the wiki, its check and its guard, and no docs/topics", () => {
  const stacks = { backend: "spring-boot", kotlinPackage: "com.example.shop", frontend: "react-vite", design: "ai" };
  const made = { en: initProject(), ko: initProject({ answers: { docsLanguage: "ko", ...stacks } }), zh: initProject({ answers: { docsLanguage: "zh" } }), connected: adoptProject() };
  for (const [what, dir] of Object.entries(made)) hasWikiOnly(dir, what);
  for (const dir of [made.en, made.connected]) {
    write(dir, "src/app.js", "export const a = 1;\n");
    write(dir, "docs/wiki/architecture/app.md", PAGE);
    makeIndex(dir);
    passes(dir);
    blockedBy(dir, "docs/wiki/architecture/app.md");
  }
});

for (const [state, change] of Object.entries(RECORDS)) {
  test(`update-knows-whose-docs: a project with pmaster's docs keeps them, ${state}`, () => {
    for (const [what, dir] of Object.entries({ new: initProject(), connected: connect() })) {
      const { wt } = updated(dir, change(dir));
      hasWikiOnly(wt, `${what} ${state}`);
    }
  });

  test(`update-knows-whose-docs: a project with its own docs gets none of pmaster's, ${state}`, () => {
    const dir = connect({ extra: { ...OWN_DOCS, [TOPICS_GUIDE]: "# Our topics\n" } });
    const { wt } = updated(dir, change(dir));
    for (const f of [GUIDE, INDEX]) assert.ok(!has(wt, f), f);
    assert.equal(read(wt, TOPICS_GUIDE), "# Our topics\n");
    assert.ok(!read(wt, "AGENTS.md").includes(READ_RULE));
    passes(wt);
  });
}

let RELEASED;
const released = () => (RELEASED ??= releasedThenHere("v2.1.0", "v2.2.0"));
const older = () => ({ new: initProject({ tag: "v2.1.0", src: released() }), connected: connect({ tag: "v2.1.0", src: released() }) });

test("old-projects-keep-theirs: topic docs stay, with their guide and the docs guard", () => {
  for (const [what, dir] of Object.entries(older())) {
    write(dir, "src/app.js", "export const a = 1;\n");
    write(dir, "docs/topics/app.md", TOPIC);
    makeIndex(dir);
    commitAll(dir, "a topic doc");
    const { wt } = updated(dir, { src: released(), to: "v2.2.0" });
    assert.equal(read(wt, "docs/topics/app.md"), TOPIC, what);
    assert.equal(read(wt, TOPICS_GUIDE), read(repo, TOPICS_GUIDE), what);
    assert.ok(TOPICS_GUIDE in record(wt).files, what);
    passes(wt);
    blockedBy(wt, "docs/topics/app.md");
  }
});

test("old-projects-keep-theirs: a project that took the folder away is not asked about it and does not get it back", () => {
  for (const [what, dir] of Object.entries(older())) {
    rmSync(path.join(dir, TOPICS), { recursive: true });
    commitAll(dir, "all topics are in the wiki");
    const { wt, preview: text } = updated(dir, { src: released(), to: "v2.2.0" });
    assert.ok(!text.includes(TOPICS_GUIDE), `${what}: ${text}`);
    hasWikiOnly(wt, what);
  }
});
