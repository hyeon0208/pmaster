// service-wiki (T-134): asking the project docs. The index names every kind of doc, /pmx-ask says how to answer from them,
// and new and connected projects get both. What the skill says is checked as text: whether an answer is right is not.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { INDEX_MARK, indexText } from "../lib/docs-index.mjs";
import { adoptProject, commitAll, digestOf, env, git, initProject, landAdopt, read, repo, source, sourceWith, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const SKILL = ".claude/skills/pmx-ask/SKILL.md";
const AGENT = ".claude/agents/pmx-ask.md";
const INDEX = "docs/wiki/index.md";
const PLACES = ["product/PRODUCT.md", "product/GLOSSARY.md", "frontend/design/", "product/features/"];
const NONE = { en: "None yet.", ko: "아직 없음.", zh: "暂无。" };
const row = (text, place) => text.split("\n").find((l) => l.startsWith("|") && l.includes(place)) ?? "";
const links = (text, place) => row(text, place).includes(`](../../${place})`);
const checkDocs = (root) => spawnSync(process.execPath, [path.join(root, "scripts/check-docs.mjs"), root], { encoding: "utf8", env });
const hook = (root, input) => spawnSync(process.execPath, [path.join(repo, "scripts/lib/docs-guard.mjs")], {
  input: JSON.stringify({ cwd: root, session_id: "s1", ...input }), encoding: "utf8", env: { ...env, CLAUDE_PROJECT_DIR: root },
});
const sessionStart = (root) => {
  const r = hook(root, { hook_event_name: "SessionStart", source: "startup" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.additionalContext : "";
};
const passes = (root) => { const r = checkDocs(root); assert.equal(r.status, 0, r.stdout + r.stderr); };

test("index-all-kinds: every kind has a place in the index, and one more plan or screen does not change it", () => {
  for (const lang of Object.keys(NONE)) {
    const root = tmp();
    write(root, "frontend/design/AGENTS.md", "# rules\n");
    write(root, "product/features/.gitkeep", "");
    const empty = indexText(root, lang);
    for (const place of PLACES) {
      assert.ok(row(empty, place).includes(NONE[lang]), `${lang}: ${place} is not there yet`);
      assert.ok(!links(empty, place), `${lang}: ${place} has no link yet`);
    }
    write(root, "product/PRODUCT.md", "# Policy\n");
    write(root, "product/GLOSSARY.md", "# Terms\n");
    write(root, "frontend/design/cart/index.html", "<html></html>\n");
    write(root, "product/features/cart/intent.md", "# Cart\n");
    const full = indexText(root, lang);
    for (const place of PLACES) {
      assert.ok(links(full, place), `${lang}: ${place} is linked`);
      assert.ok(!row(full, place).includes(NONE[lang]), `${lang}: ${place}`);
    }
    assert.equal(full.split("\n").filter((l) => l.startsWith("## ")).length, 10, "the overview, seven kinds of wiki page, decisions, places");
    write(root, "frontend/design/pay/index.html", "<html></html>\n");
    write(root, "product/features/pay/intent.md", "# Pay\n");
    assert.equal(indexText(root, lang), full, `${lang}: one more plan or screen`);
  }

  // The first plan and the first screen change the index: the hook writes it again.
  const project = initProject({ answers: { frontend: "react-vite", design: "ai" } });
  passes(project);
  for (const [file, place] of [["product/features/cart/intent.md", "product/features/"], ["frontend/design/cart/index.html", "frontend/design/"]]) {
    assert.ok(!links(read(project, INDEX), place), `${place} before`);
    write(project, file, "# Cart\n");
    const r = hook(project, { hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: path.join(project, file) }, tool_response: {} });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(links(read(project, INDEX), place), `${place} after`);
    passes(project);
    write(project, INDEX, read(project, INDEX).replace(`[${place}](../../${place})`, place));
    assert.match(checkDocs(project).stderr, /out of date.*the first or last policy, glossary, screen or plan/, "the check names this reason");
    hook(project, { hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: path.join(project, file) }, tool_response: {} });
  }
});

test("ask-command: the skill answers with sources, says what is not written, and changes nothing", () => {
  const text = read(repo, SKILL);
  const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  assert.match(front, /^name: pmx-ask$/m);
  assert.match(front, /^disable-model-invocation: true$/m);
  // An agent of its own that can only read and search: with Bash denied in the conversation itself, Claude Code on macOS and
  // Linux has no Grep and Glob either, and gives them back only to an agent that lists them without Bash.
  for (const l of ["context: fork", "agent: pmx-ask", "background: false"]) assert.ok(front.split("\n").includes(l), l);
  assert.match(read(repo, AGENT), /^name: pmx-ask$/m);
  assert.match(read(repo, AGENT), /^tools: Read, Grep, Glob$/m);
  assert.ok(body.includes("$ARGUMENTS"));

  const steps = body.split("\n").filter((l) => /^\d+\. /.test(l));
  const step = (re) => { const i = steps.findIndex((l) => re.test(l)); assert.ok(i >= 0, `no step for ${re}`); return i; };
  assert.ok(step(/docs\/wiki\/index\.md/) < step(/not in the docs/), "the docs come before the code");
  assert.match(steps[step(/not in the docs/)], /say so.*code.*say that the answer comes from the code/);
  assert.match(body, /How it works now: wiki pages, then topic docs .*then `product\/PRODUCT\.md`, then the code/);
  assert.match(body, /Why: decision records, then the feature's `intent\.md`/);
  assert.match(body, /disagree.*say so/);
  assert.match(body, /`file:line`/);
  assert.match(body, /`TASKS\.md`.*planned.*being built.*done/);
  assert.match(body, /`\.env`/);
  assert.match(body, /security finding/);
  assert.match(body, /Change no file/);
  assert.match(read(repo, "SKILLS.md"), /^\|.*\| off \| `pmx-ask` \|$/m);
});

test("plain-question: a new session is told to answer questions the same way", () => {
  const line = (root) => sessionStart(root).split("\n").filter((l) => l.includes(SKILL));
  const fresh = initProject();
  assert.equal(line(fresh).length, 1, "a new project with no topics or decisions yet");
  assert.match(line(fresh)[0], /question/i);
  assert.equal(line(repo).length, 1, "pmaster itself");
  const own = adoptProject({ extra: { "docs/index.md": "# my docs\n" } });
  assert.deepEqual(line(own), [], "a project with its own docs");

  // The rule itself is in AGENTS.md, which is in every session from its start and after a compaction.
  for (const dir of [repo, fresh, own]) {
    const rule = read(dir, "AGENTS.md").split(/^#+ Questions About the Service$/m)[1]?.split(/^#+ /m)[0] ?? "";
    assert.match(rule, /search the project docs before you answer, every time.*without `\/pmx-ask`/);
    assert.ok(rule.includes(SKILL));
    assert.match(rule, /Do not answer from memory/);
    assert.match(rule, /tell the person so first/);
  }
});

test("every-project: new and connected projects can ask, and a project's own index stays as it is", () => {
  const fresh = initProject();
  const connected = adoptProject();
  const planned = adoptProject({ extra: { "product/features/cart/intent.md": "# Cart\n" } });
  for (const dir of [fresh, connected, planned]) {
    for (const f of [SKILL, AGENT]) assert.ok(existsSync(path.join(dir, f)), f);
    assert.match(read(dir, ".gitignore"), /^!\.claude\/skills\/pmx-ask\/$/m);
    assert.ok(links(read(dir, INDEX), "product/PRODUCT.md"));
    passes(dir);
  }
  assert.ok(links(read(planned, INDEX), "product/features/"), "plans that were there before connecting");

  // An index an earlier release wrote: no places section. The update writes it again from the project's own docs.
  const TOPIC = "---\ndescription: Read when changing the app.\npaths:\n  - src/**\n---\n# Our app\n";
  const old = `# Docs index\n\n${INDEX_MARK}\n\n## Topics (how it works now)\n\n| Doc | Read when |\n|---|---|\n| [Our app](topics/app.md) | Read when changing the app. |\n`;
  const OWN = "# my docs\n";
  landAdopt(connected);
  write(connected, "docs/topics/app.md", TOPIC);
  write(connected, INDEX, old);
  commitAll(connected);
  const own = adoptProject({ extra: { "docs/index.md": OWN } });
  landAdopt(own);
  for (const dir of [connected, own]) {
    const p = update(dir, ["--source", source(), "--to", "v1.2.0"]);
    assert.equal(p.status, 0, p.stdout + p.stderr);
    const r = update(dir, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
  const index = read(wtOf(connected), INDEX);
  assert.ok(links(index, "product/PRODUCT.md"));
  assert.match(index, /\[Our app\]\(\.\.\/topics\/app\.md\)/);
  passes(wtOf(connected));
  assert.equal(readFileSync(path.join(wtOf(own), "docs/index.md"), "utf8"), OWN);
});

test("every-project: the index fits what a clone has, not what lies in one person's folder", () => {
  // Plans and screens git ignores are not in a clone, so they do not count.
  const ignored = adoptProject({ extra: { ".gitignore": "frontend/design/\n", "frontend/design/cart/index.html": "<html></html>\n" } });
  assert.ok(existsSync(path.join(ignored, "frontend/design/cart/index.html")));
  assert.ok(!links(read(ignored, INDEX), "frontend/design/"));
  commitAll(ignored);
  const clone = path.join(tmp(), "clone");
  assert.equal(git(path.dirname(clone), "clone", "-q", ignored, clone).status, 0);
  passes(ignored);
  passes(clone);

  // The update writes on a branch cut from HEAD: a plan that is not committed is not there.
  const dirty = initProject();
  commitAll(dirty);
  write(dirty, "product/features/cart/intent.md", "# Cart\n");
  // A project that keeps its own docs-index.mjs gets the index that one writes, not the release's.
  const LIB = "scripts/lib/docs-index.mjs";
  const src = sourceWith("v1.3.0", (d) => write(d, LIB, read(d, LIB).replace('title: "Service wiki"', 'title: "Docs of v1.3.0"')));
  const kept = initProject();
  write(kept, LIB, `${read(kept, LIB)}// ours\n`);
  commitAll(kept);
  for (const [dir, title] of [[dirty, "# Docs of v1.3.0"], [kept, "# Service wiki"]]) {
    const p = update(dir, ["--source", src, "--to", "v1.3.0"]);
    const r = update(dir, ["--source", src, "--to", "v1.3.0", "--yes", digestOf(p)]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const wt = wtOf(dir, "v1.3.0");
    assert.equal(read(wt, INDEX).split("\n")[0], title);
    assert.ok(!links(read(wt, INDEX), "product/features/"));
    assert.equal(git(wt, "diff", "--name-only").stdout, "", "what was written is staged");
    passes(wt);
  }
});
