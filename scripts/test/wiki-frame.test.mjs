// wiki-frame (T-139): the service wiki's folder, its one index, the page rules, the pages code needs read first, the order
// questions are answered in, and how new, connected and updated projects get them.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { INDEX_MARK, indexText } from "../lib/docs-index.mjs";
import { adoptProject, commitAll, digestOf, env, git, initProject, landAdopt, read, record, repo, source, sourceWith, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const INDEX = "docs/wiki/index.md";
const OLD = "docs/INDEX.md";
const GUIDE = "docs/wiki/README.md";
const KINDS = ["policy", "features", "screens", "architecture", "operations", "decisions", "lessons"];
const NONE = { en: "None yet.", ko: "아직 없음.", zh: "暂无。" };
const page = (title, description = `${title}에 관한 설명`, paths = []) =>
  `---\ndescription: ${description}\n${paths.length ? `paths:\n${paths.map((p) => `  - ${p}\n`).join("")}` : ""}---\n# ${title}\n\nBODY\n`;
const TOPIC = "---\ndescription: Read when changing the app.\npaths:\n  - src/**\n---\n# Our app\n";
const ADR = "---\ndescription: Read when you wonder why.\n---\n# 0001 Why\n";
const OLD_INDEX = `# Docs index\n\n${INDEX_MARK}\n\n## Topics (how it works now)\n\nNone yet.\n`;

// There with exactly that name: a case-insensitive disk also finds docs/index.md for docs/INDEX.md.
const exact = (root, rel) => { const dir = path.join(root, path.dirname(rel)); return existsSync(dir) && readdirSync(dir).includes(path.basename(rel)); };
const makeIndex = (root) => spawnSync(process.execPath, [path.join(repo, "scripts/lib/docs-index.mjs"), root], { encoding: "utf8", env });
// dir: whose check-docs.mjs judges (pmaster's, or the one the project got).
const check = (root, dir = repo) => { const r = spawnSync(process.execPath, [path.join(dir, "scripts/check-docs.mjs"), root], { encoding: "utf8", env }); return { status: r.status, text: r.stdout + r.stderr }; };
const passes = (root, dir) => { const r = check(root, dir); assert.equal(r.status, 0, r.text); };
const section = (index, name) => index.split(/^## /m).slice(1).find((s) => s.split("\n")[0].includes(name)) ?? "";

// A project with pmaster's docs check on.
function project(files = {}) {
  const root = tmp();
  const base = { "workflow.config.json": JSON.stringify({ docsLanguage: "ko" }), "TASKS.md": "# Tasks\n\n## In Progress\n\n## Completed\n", "src/app.js": "export {};\n", "src/pay/pay.js": "export {};\n", [GUIDE]: "# Wiki\n\n<!-- pmaster:docs-guard -->\n" };
  for (const [f, t] of Object.entries({ ...base, ...files })) write(root, f, t);
  assert.equal(makeIndex(root).status, 0);
  return root;
}

// The docs hook, with a transcript that holds the Reads of `docs` the way Claude Code writes them.
function hook(root, input, docs = [], dir = repo) {
  const transcript = path.join(root, ".t", "s1.jsonl");
  mkdirSync(path.dirname(transcript), { recursive: true });
  appendFileSync(transcript, `${JSON.stringify({ type: "user", isSidechain: false, message: { role: "user", content: "start" } })}\n`);
  for (const doc of docs) {
    const content = read(root, doc), n = content.split("\n").length;
    appendFileSync(transcript, `${JSON.stringify({ type: "user", isSidechain: false, toolUseResult: { type: "text", file: { filePath: path.join(root, doc), content, startLine: 1, numLines: n, totalLines: n } } })}\n`);
  }
  return spawnSync(process.execPath, [path.join(dir, "scripts/lib/docs-guard.mjs")], {
    input: JSON.stringify({ cwd: root, session_id: "s1", transcript_path: transcript, ...input }), encoding: "utf8", env: { ...env, CLAUDE_PROJECT_DIR: root },
  });
}
const edit = (root, rel, docs, dir) => hook(root, { hook_event_name: "PreToolUse", tool_name: "Edit", tool_input: { file_path: path.join(root, rel) } }, docs, dir);
const wrote = (root, rel) => hook(root, { hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: path.join(root, rel) }, tool_response: {} });

test("wiki-index: every page is under its kind, next to the places, the decisions and the topics still to be moved", () => {
  const words = [];
  for (const [lang, none] of Object.entries(NONE)) {
    const empty = indexText(project({ "workflow.config.json": JSON.stringify({ docsLanguage: lang }) }), lang);
    for (const name of [...KINDS.map((k) => `${k}/`), "overview.md"]) assert.ok(section(empty, name).includes(none), `${lang}: ${name} is there, with no page yet`);
    words.push(KINDS.map((k) => section(empty, `${k}/`).split("\n")[0]));
  }
  KINDS.forEach((k, i) => assert.equal(new Set(words.map((w) => w[i])).size, 3, `${k}: each language has its own word`));

  const pages = Object.fromEntries(KINDS.map((k) => [`docs/wiki/${k}/${k}-page.md`, page(`${k} 제목`)]));
  const root = project({ ...pages, "docs/wiki/overview.md": page("한눈에 보기"), "docs/adr/0001-why.md": ADR, "product/PRODUCT.md": "# P\n", "product/features/cart/intent.md": "# Cart\n" });
  const index = read(root, INDEX);
  for (const kind of KINDS) {
    const line = section(index, `${kind}/`).split("\n").find((l) => l.includes(`](${kind}/${kind}-page.md)`)) ?? "";
    assert.match(line, new RegExp(`\\[${kind} 제목\\].*${kind} 제목에 관한 설명`), kind);
  }
  assert.match(section(index, "overview.md"), /\[한눈에 보기\]\(overview\.md\).*한눈에 보기에 관한 설명/);
  assert.match(index, /\[0001 Why\]\(\.\.\/adr\/0001-why\.md\)/);
  assert.match(index, /product\/GLOSSARY\.md: 아직 없음\./);
  assert.doesNotMatch(index, /BODY|docs\/topics|\.\.\/topics/);
  const links = [...index.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  assert.equal(links.length, KINDS.length + 4, "the pages, the overview, the decision, the policy and the plans");
  for (const l of links) assert.ok(existsSync(path.join(root, "docs/wiki", l)), l);
  passes(root);

  // Topics not moved yet are listed while they are there, and a page the agent writes gets in by itself.
  write(root, "docs/topics/app.md", TOPIC);
  assert.equal(check(root).status, 1);
  wrote(root, "docs/topics/app.md");
  assert.match(read(root, INDEX), /\[Our app\]\(\.\.\/topics\/app\.md\)/);
  write(root, "docs/wiki/policy/refund.md", page("환불"));
  const stale = check(root);
  assert.equal(stale.status, 1);
  assert.match(stale.text, /docs\/wiki\/index\.md is out of date.*docs\/wiki\/policy\/refund\.md.*npm run docs:index/);
  wrote(root, "docs/wiki/policy/refund.md");
  assert.match(section(read(root, INDEX), "policy/"), /\[환불\]\(policy\/refund\.md\)/);
  passes(root);
});

test("one-index: the old index moves, and an index a person wrote stays", () => {
  const root = project({ "docs/topics/app.md": TOPIC });
  passes(root);
  write(root, OLD, OLD_INDEX);
  const two = check(root);
  assert.equal(two.status, 1);
  assert.match(two.text, /docs\/INDEX\.md.*docs\/wiki\/index\.md.*npm run docs:index/);
  assert.equal(makeIndex(root).status, 0);
  assert.ok(!exact(root, OLD), "the old index is gone");
  assert.match(read(root, INDEX), /Our app/);
  passes(root);

  // Each of pmaster's marks alone keeps the check on.
  for (const [file, text] of [[OLD, OLD_INDEX], [INDEX, OLD_INDEX], [GUIDE, "<!-- pmaster:docs-guard -->\n"], ["docs/topics/README.md", "<!-- pmaster:docs-guard -->\n"]]) {
    const dir = tmp();
    write(dir, file, text);
    write(dir, "docs/adr/bad name.md", "# x\n");
    assert.match(check(dir).text, /bad name\.md/, file);
  }

  for (const own of ["docs/index.md", OLD, INDEX, "docs/wiki/INDEX.md"]) {
    const dir = tmp();
    write(dir, own, "# mine\n");
    const r = makeIndex(dir);
    assert.notEqual(r.status, 0, own);
    assert.match(r.stderr, /docs\/wiki\/index\.md not written/, own);
    assert.equal(read(dir, own), "# mine\n", own);
  }
  assert.ok(exact(repo, INDEX), "pmaster's own index is at the new place");
  assert.ok(!exact(repo, OLD), "and only there");
});

test("page-rules: a page that breaks a rule fails the docs check with its name and what to do", () => {
  const front = (lines) => `---\n${lines}\n---\n# 환불\n`;
  const bad = {
    "docs/wiki/refund.md": [page("환불"), /policy, features/],
    "docs/wiki/billing/refund.md": [page("환불"), /policy, features/],
    "docs/wiki/policy/pay/refund.md": [page("환불"), /policy, features/],
    "docs/wiki/policy/환불.md": [page("환불"), /lower case/],
    "docs/wiki/policy/Refund.md": [page("환불"), /lower case/],
    "docs/wiki/policy/no-front.md": ["# 환불\n", /front matter/],
    "docs/wiki/policy/no-line.md": [front("paths:\n  - src/**"), /description/],
    "docs/wiki/policy/english.md": [page("환불", "Read when changing refunds."), /description.*\bko\b/],
    "docs/wiki/policy/long.md": [page("환불", "환".repeat(151)), /description.*150/],
    "docs/wiki/policy/ghost.md": [page("환불", undefined, ["src/ghost/**"]), /src\/ghost\/\*\* matches no file/],
    "docs/wiki/policy/empty-paths.md": [front("description: 환불 규칙\npaths:"), /paths/],
    "docs/wiki/policy/inline-paths.md": [front("description: 환불 규칙\npaths: [src/**]"), /paths/],
    "docs/wiki/policy/typo.md": [front("description: 환불 규칙\npath:\n  - src/**"), /only description and paths/],
    "docs/wiki/policy/flat-list.md": [front("description: 환불 규칙\npaths:\n- src/**"), /only description and paths|paths/],
  };
  for (const [rel, [text, why]] of Object.entries(bad)) {
    const r = check(project({ [rel]: text }));
    assert.equal(r.status, 1, rel);
    assert.match(r.text.split("\n").find((l) => l.includes(`${rel}:`)) ?? "", why, `${rel}: ${r.text}`);
  }
  passes(project({
    "docs/wiki/policy/refund.md": page("환불", "환".repeat(150)),
    "docs/wiki/operations/ci.md": page("CI", "GitHub Actions, gitleaks, Terraform 설정"),
    "docs/wiki/architecture/pay-flow.md": page("결제 흐름", undefined, ["src/pay/**"]),
  }));
  passes(project({ "workflow.config.json": "{}", "docs/wiki/policy/refund.md": page("Refunds", "How many days a refund takes") }));
  const guide = read(repo, GUIDE);
  for (const kind of KINDS) assert.ok(guide.includes(`\`${kind}/\``), kind);
});

test("read-first: code under a page's paths waits for that page, and for the topics not moved yet", () => {
  const PAY = "docs/wiki/architecture/pay-flow.md", APP = "docs/topics/app.md";
  const files = { [PAY]: page("결제 흐름", undefined, ["src/pay/**"]), "docs/wiki/policy/refund.md": page("환불") };
  const wiki = project(files);
  const blocked = edit(wiki, "src/pay/pay.js");
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /docs\/wiki\/architecture\/pay-flow\.md/);
  assert.doesNotMatch(blocked.stderr, /refund/);
  assert.equal(edit(wiki, "src/app.js").status, 0, "no page names this file");
  assert.equal(edit(wiki, "src/pay/pay.js", [PAY]).status, 0);

  const both = project({ ...files, [APP]: TOPIC });
  const two = edit(both, "src/pay/pay.js").stderr;
  for (const doc of [PAY, APP]) assert.ok(two.includes(doc), doc);
  const one = edit(both, "src/pay/pay.js", [PAY]);
  assert.equal(one.status, 2, "the topic is still needed");
  assert.ok(one.stderr.includes(APP));
  assert.equal(edit(both, "src/pay/pay.js", [APP]).status, 0, "both are read now");
});

test("wiki-first: questions look in the wiki first, and changes are written there", () => {
  const root = project({ "docs/wiki/architecture/pay-flow.md": page("결제 흐름", undefined, ["src/pay/**"]), "docs/wiki/policy/refund.md": page("환불") });
  const start = JSON.parse(hook(root, { hook_event_name: "SessionStart", source: "startup" }).stdout).hookSpecificOutput.additionalContext;
  assert.match(start, /docs\/wiki\/index\.md.*question/);
  assert.match(start, /docs\/wiki\/architecture\/pay-flow\.md — 결제 흐름에 관한 설명/);
  assert.doesNotMatch(start, /refund\.md|BODY/, "a page that blocks nothing is found through the index");

  const ask = read(repo, ".claude/skills/pmx-ask/SKILL.md");
  assert.match(ask, /^1\. Read `docs\/wiki\/index\.md`/m);
  assert.match(ask, /How it works now: wiki pages, then topic docs.*then `product\/PRODUCT\.md`, then the code/);
  assert.match(ask, /policy.*`product\/PRODUCT\.md` is right/i);
  const run = read(repo, ".claude/skills/pmx-run/SKILL.md");
  assert.match(run, /Project docs, before landing:.*`docs\/wiki\/`.*`docs\/wiki\/README\.md`/);
  const agents = read(repo, "AGENTS.md");
  assert.match(agents.split("## Project Initialization")[0], /`docs\/wiki\/`.*`docs\/wiki\/README\.md`/);
  for (const text of [ask, run, agents]) assert.doesNotMatch(text, /docs\/INDEX\.md/);
});

// A release whose wiki has a page of pmaster's own.
const withPage = () => sourceWith("v1.3.0", (d) => write(d, "docs/wiki/architecture/runner.md", page("실행기")));

test("new-projects: new and connected projects get the index and the rules, never pmaster's own pages", () => {
  const src = withPage();
  const fresh = initProject({ tag: "v1.3.0", src });
  const connected = adoptProject({ tag: "v1.3.0", src });
  for (const dir of [fresh, connected]) {
    assert.deepEqual(readdirSync(path.join(dir, "docs/wiki")).sort(), ["README.md", "index.md"]);
    assert.ok(!exact(dir, OLD));
    assert.doesNotMatch(read(dir, INDEX), /runner/);
    assert.ok(record(dir).files[GUIDE], "an update keeps the rules up to date");
    assert.match(read(dir, "AGENTS.md"), /docs\/wiki\//);
    passes(dir, dir);
  }
  assert.match(read(fresh, "README.md"), /\]\(docs\/wiki\/index\.md\)/);

  for (const [file, text] of [["docs/wiki/home.md", "# our wiki\n"], ["docs/Wiki/home.md", "# our wiki\n"], ["docs/index.md", "# ours\n"]]) {
    const own = adoptProject({ extra: { [file]: text } });
    assert.equal(read(own, file), text);
    assert.ok(!existsSync(path.join(own, GUIDE)) && !existsSync(path.join(own, INDEX)), file);
    assert.doesNotMatch(read(own, "AGENTS.md"), /docs\/wiki/, `${file}: the rules name no wiki that is not there`);
    passes(own, own);
  }
});

// Leaves a project as an earlier release did: the index at the old place, no wiki.
function before(proj) {
  rmSync(path.join(proj, "docs/wiki"), { recursive: true, force: true });
  write(proj, OLD, OLD_INDEX);
  write(proj, "docs/topics/app.md", TOPIC);
  write(proj, "src/app.js", "export {};\n");
  const rec = record(proj);
  delete rec.files[GUIDE];
  write(proj, ".pmaster/installed.json", `${JSON.stringify(rec, null, 2)}\n`);
}
function updated(proj, { src = source(), to = "v1.2.0" } = {}) {
  const args = ["--source", src, "--to", to];
  const p = update(proj, args);
  assert.equal(p.status, 0, p.stdout + p.stderr);
  const r = update(proj, [...args, "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const wt = wtOf(proj, to);
  assert.equal(git(wt, "diff", "--name-only").stdout + git(wt, "ls-files", "-o", "--exclude-standard").stdout, "", "all that was written is staged");
  return wt;
}

test("update-moves: an update moves the index and leaves the project's docs as they are", () => {
  const init = initProject();
  before(init);
  commitAll(init);
  const connected = adoptProject();
  before(connected);
  landAdopt(connected);
  for (const dir of [init, connected]) {
    const wt = updated(dir);
    assert.ok(!exact(wt, OLD));
    assert.match(read(wt, INDEX), /\[Our app\]\(\.\.\/topics\/app\.md\)/);
    assert.equal(read(wt, "docs/topics/app.md"), TOPIC);
    assert.ok(existsSync(path.join(wt, GUIDE)));
    passes(wt, wt);
  }

  // One that has wiki pages already keeps them byte for byte, and gets none of pmaster's.
  const wiki = initProject();
  const PAGE = page("Refunds", "How many days a refund takes");
  write(wiki, "docs/wiki/policy/refund.md", PAGE);
  assert.equal(makeIndex(wiki).status, 0);
  commitAll(wiki);
  const wt = updated(wiki, { src: withPage(), to: "v1.3.0" });
  assert.equal(read(wt, "docs/wiki/policy/refund.md"), PAGE);
  assert.deepEqual(readdirSync(path.join(wt, "docs/wiki")).sort(), ["README.md", "index.md", "policy"]);
  assert.match(read(wt, INDEX), /policy\/refund\.md/);
  passes(wt, wt);
});

test("update-moves: a project that keeps its own older index tool has one index too", () => {
  // Stands in for docs-index.mjs of an earlier release that the project changed: it has only what that one exported, and
  // knows only docs/INDEX.md.
  const TOOL = `import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const TEXT = ${JSON.stringify(OLD_INDEX)};
const file = (root) => path.join(root, "docs/INDEX.md");
export const docsLanguage = () => "en";
export const docErrors = (root) => (existsSync(file(root)) && readFileSync(file(root), "utf8") === TEXT ? [] : ["docs/INDEX.md is missing"]);
export const collectDocs = () => [{ rel: "docs/topics/app.md", kind: "topic", description: "Read when changing the app." }];
export const docsOn = () => true;
export const requiredDocs = (root, rel) => (rel.startsWith("src/") ? [{ doc: "docs/topics/app.md", why: "paths src/**" }] : []);
export const writeIndex = (root) => { writeFileSync(file(root), TEXT); return null; };
if (process.argv[1]?.endsWith("docs-index.mjs")) writeIndex(process.argv[2]);
`;
  const kept = initProject();
  before(kept);
  write(kept, "scripts/lib/docs-index.mjs", TOOL);
  commitAll(kept);
  const wt = updated(kept);
  assert.equal(read(wt, "scripts/lib/docs-index.mjs"), TOOL);
  assert.ok(exact(wt, OLD), "where its own tool puts it");
  assert.ok(!existsSync(path.join(wt, INDEX)), "and no second one");
  passes(wt, wt);
  const blocked = edit(wt, "src/app.js", [], wt);
  assert.equal(blocked.status, 2, "the new hook runs with the older tool");
  assert.match(blocked.stderr, /docs\/topics\/app\.md/);
});

test("update-moves: a wiki folder of the project's own stops the update before anything is written", () => {
  const on = initProject();
  before(on);
  write(on, "docs/wiki/home.md", "# our wiki\n");
  commitAll(on);
  const p = update(on, ["--source", source(), "--to", "v1.2.0"]);
  assert.notEqual(p.status, 0);
  assert.match(p.stdout + p.stderr, /docs\/wiki\/ is the project's own folder.*rename/i);
  assert.ok(!existsSync(wtOf(on)));
  assert.equal(git(on, "status", "--porcelain").stdout, "");

  // Where pmaster does not check the docs, the update goes on and leaves them alone.
  const off = adoptProject({ extra: { "docs/wiki/home.md": "# our wiki\n" } });
  landAdopt(off);
  const wt = updated(off);
  assert.deepEqual(readdirSync(path.join(wt, "docs/wiki")), ["home.md"]);
  passes(wt, wt);
});
