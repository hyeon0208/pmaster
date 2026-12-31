// docs-guard criteria: required docs must be read (whole file, by the main agent) before code changes; unrelated
// folders need nothing; a changed doc or a compacted conversation needs a new read; docs/wiki/index.md is generated and
// checked; the session start carries the doc list, never doc bodies. Reads come from the session transcript
// (records-cleanup), so these fixtures write transcript entries the way Claude Code does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

const scripts = path.join(import.meta.dirname, "..");
const HOOK = path.join(scripts, "lib", "docs-guard.mjs");
const INDEX = path.join(scripts, "lib", "docs-index.mjs");
const CHECK_DOCS = path.join(scripts, "check-docs.mjs");

const ORDER = "---\ndescription: Read when changing how orders are reserved.\npaths:\n  - backend/src/order/**\n---\n# 주문\n\nBODY-MARKER-ORDER\n";
const ADR = "---\ndescription: Read when you wonder why orders live in Postgres.\n---\n# 0001 주문 저장소\n\nBODY-MARKER-ADR\n";
const task = (line) => `# Tasks\n\n## Planned\n\n## In Progress\n\n${line}\n\n## Completed\n`;

function write(root, rel, text) {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), text);
}

function project({ docs = true, files = {} } = {}) {
  const root = tempDir("docs-guard-");
  write(root, "workflow.config.json", JSON.stringify({ docsLanguage: "ko" }));
  write(root, "backend/src/order/A.kt", "class A\n");
  write(root, "frontend/src/a.ts", "export {}\n");
  write(root, "TASKS.md", task(""));
  if (docs) {
    write(root, "docs/topics/README.md", "# Topic docs\n\n<!-- pmaster:docs-guard -->\n");
    write(root, "docs/topics/order.md", ORDER);
    write(root, "docs/adr/0001-orders-in-postgres.md", ADR);
  }
  for (const [rel, text] of Object.entries(files)) write(root, rel, text);
  if (docs) spawnSync(process.execPath, [INDEX, root], { encoding: "utf8" });
  return root;
}

// One transcript per session (<root>/.t/<session>.jsonl) and one per subagent (<root>/.t/<session>/subagents/agent-<id>.jsonl).
const transcript = (root, sid = "s1", agent) => path.join(root, ".t", ...(agent ? [sid, "subagents", `agent-${agent}.jsonl`] : [`${sid}.jsonl`]));
function record(root, entry, { sid = "s1", agent } = {}) {
  const f = transcript(root, sid, agent);
  mkdirSync(path.dirname(f), { recursive: true });
  appendFileSync(f, `${JSON.stringify({ isSidechain: Boolean(agent), ...(agent ? { agentId: agent } : {}), ...entry })}\n`);
}
function hook(root, input) {
  const full = { cwd: root, session_id: "s1", ...input };
  const t = transcript(root, full.session_id);
  if (!existsSync(t)) record(root, { type: "user", message: { role: "user", content: "start" } }, { sid: full.session_id });
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ transcript_path: t, ...full }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });
}
// The agent's own Edit of a doc: Claude Code's Edit result in the transcript, then the PostToolUse hook.
function ownEdit(root, rel, oldString, newString) {
  record(root, { type: "user", toolUseResult: { filePath: path.join(root, rel), oldString, newString, replaceAll: false, originalFile: null, structuredPatch: [] } });
  return hook(root, { hook_event_name: "PostToolUse", tool_name: "Edit", tool_input: { file_path: path.join(root, rel) }, tool_response: {} });
}
const edit = (root, rel, extra = {}) => hook(root, { hook_event_name: "PreToolUse", tool_name: "Edit", tool_input: { file_path: path.join(root, rel), old_string: "a", new_string: "b" }, ...extra });
const bash = (root, command) => hook(root, { hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command } });
function read(root, rel, { start = 1, partial = false, lines, agent } = {}) {
  const text = readFileSync(path.join(root, rel), "utf8");
  const total = text.split("\n").length;
  if (lines) partial = false;
  const numLines = lines ?? (partial ? 1 : total);
  const content = text.split("\n").slice(start - 1, start - 1 + numLines).join("\n");
  record(root, { type: "user", toolUseResult: { type: "text", file: { filePath: path.join(root, rel), content, startLine: start, numLines, totalLines: total } } }, { agent });
  return hook(root, {
    hook_event_name: "PostToolUse", tool_name: "Read", ...(agent ? { agent_id: agent, agent_type: "general-purpose" } : {}),
    tool_input: { file_path: path.join(root, rel) },
    tool_response: { type: "text", file: { filePath: path.join(root, rel), content: text, startLine: start, numLines: lines ?? (partial ? 1 : total), totalLines: total } },
  });
}
// compact writes a compact boundary into the transcript; clear starts a new transcript.
function session(root, source) {
  if (source === "compact") record(root, { type: "system", subtype: "compact_boundary", content: "Conversation compacted" });
  if (source === "clear" && existsSync(transcript(root))) renameSync(transcript(root), `${transcript(root)}.old`);
  return hook(root, { hook_event_name: "SessionStart", source });
}
const checkDocs = (root) => spawnSync(process.execPath, [CHECK_DOCS, root], { encoding: "utf8" });

test("criterion 1: editing code under a topic's paths without reading it is blocked and names the doc", () => {
  const root = project();
  const r = edit(root, "backend/src/order/A.kt");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /docs\/topics\/order\.md/);
});

test("criterion 1: after a whole-file Read the edit passes", () => {
  const root = project();
  assert.equal(read(root, "docs/topics/order.md").status, 0);
  assert.equal(edit(root, "backend/src/order/A.kt").status, 0);
});

test("criterion 1: a partial read or a subagent's read does not count", () => {
  const root = project();
  read(root, "docs/topics/order.md", { start: 2, partial: true });
  assert.equal(edit(root, "backend/src/order/A.kt").status, 2);
  read(root, "docs/topics/order.md", { agent: "a123" });
  assert.equal(edit(root, "backend/src/order/A.kt").status, 2);
});

test("criterion 1: a long doc read in parts counts once every line is covered", () => {
  const long = ORDER + Array.from({ length: 3000 }, (_, i) => `line ${i}`).join("\n") + "\n";
  const root = project({ files: { "docs/topics/order.md": long } });
  spawnSync(process.execPath, [INDEX, root]);
  read(root, "docs/topics/order.md", { start: 1, lines: 2000 });
  const r = edit(root, "backend/src/order/A.kt");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /only lines 1-2000/);
  read(root, "docs/topics/order.md", { start: 2001, lines: 2000 });
  assert.equal(edit(root, "backend/src/order/A.kt").status, 0);
});

test("criterion 1: a subagent's reads unlock only its own edits", () => {
  const root = project();
  read(root, "docs/topics/order.md");
  assert.equal(edit(root, "backend/src/order/A.kt", { agent_id: "a1" }).status, 2);
  read(root, "docs/topics/order.md", { agent: "a1" });
  assert.equal(edit(root, "backend/src/order/A.kt", { agent_id: "a1" }).status, 0);
});

test("criterion 1: editing a doc that was never read does not count as reading it", () => {
  const root = project();
  ownEdit(root, "docs/topics/order.md", "# 주문", "# 주문");
  assert.equal(edit(root, "backend/src/order/A.kt").status, 2);
});

test("criterion 1: a shell redirect into guarded code is blocked too", () => {
  const root = project();
  const r = bash(root, "echo x > backend/src/order/B.kt");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /docs\/topics\/order\.md/);
});

test("criterion 1: the feature in progress needs its intent, acceptance and progress read before code", () => {
  const root = project({
    files: {
      "TASKS.md": task("- [ ] T-001 cart -> verify: `scripts/verify` -> feature: cart -> commit: feat: cart"),
      "product/features/cart/intent.md": "# cart\n",
      "product/features/cart/acceptance.json": "{}\n",
      "product/features/cart/progress.md": "# progress\n",
    },
  });
  const r = edit(root, "frontend/src/a.ts");
  assert.equal(r.status, 2);
  for (const f of ["intent.md", "acceptance.json", "progress.md"]) assert.match(r.stderr, new RegExp(`product/features/cart/${f.replace(".", "\\.")}`));
  for (const f of ["intent.md", "acceptance.json", "progress.md"]) read(root, `product/features/cart/${f}`);
  assert.equal(edit(root, "frontend/src/a.ts").status, 0);
});

test("criterion 1: PLAN.md before infra or dependency changes, PRODUCT.md before writing a feature intent", () => {
  const root = project({ files: { "PLAN.md": "# Plan\n", "product/PRODUCT.md": "# Product\n" } });
  assert.match(edit(root, "infra/main.tf").stderr, /PLAN\.md/);
  assert.match(edit(root, "frontend/package.json").stderr, /PLAN\.md/);
  assert.match(edit(root, "product/features/cart/intent.md").stderr, /product\/PRODUCT\.md/);
  read(root, "PLAN.md");
  read(root, "product/PRODUCT.md");
  assert.equal(edit(root, "infra/main.tf").status, 0);
  assert.equal(edit(root, "product/features/cart/intent.md").status, 0);
});

test("criterion 2: files outside every topic's paths, docs and task files need nothing", () => {
  const root = project();
  for (const rel of ["frontend/src/a.ts", "docs/topics/order.md", "TASKS.md", "product/features/x/progress.md", ".pmaster/x"]) {
    assert.equal(edit(root, rel).status, 0, rel);
  }
});

// wiki-plans-guides: the expert guides tell the AI how to work, so they are not free like the other docs.
test("expert guides need the page whose paths name them; other docs and the project's own sentences stay free", () => {
  const page = "---\ndescription: 전문가 지침이 하는 일\npaths:\n  - docs/**\n  - product/experts/**\n---\n# 지침\n";
  const files = { "docs/experts/qa.md": "# QA\n", "docs/wiki/architecture/guides.md": page };
  const root = project({ files });
  const r = edit(root, "docs/experts/qa.md");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /docs\/wiki\/architecture\/guides\.md/);
  for (const rel of ["docs/wiki/architecture/guides.md", "docs/adr/0001-orders-in-postgres.md", "docs/reference-code/backend/a.md", "docs/experts-notes.md", "product/experts/qa.md"])
    assert.equal(edit(root, rel).status, 0, rel);
  read(root, "docs/wiki/architecture/guides.md");
  assert.equal(edit(root, "docs/experts/qa.md").status, 0);
  assert.equal(edit(project({ docs: false, files: { "docs/experts/qa.md": "# QA\n" } }), "docs/experts/qa.md").status, 0, "a project that has not opted in");
});

test("criterion 2: a project without docs/topics or docs/INDEX.md is never blocked (it has not opted in)", () => {
  const root = project({
    docs: false,
    files: {
      "PLAN.md": "# Plan\n", "product/PRODUCT.md": "# Product\n", "docs/adr/001-old.md": "# old\n",
      "TASKS.md": task("- [ ] T-001 cart -> verify: `scripts/verify` -> feature: cart -> commit: feat: cart"),
      "product/features/cart/intent.md": "# cart\n", "product/features/cart/progress.md": "# progress\n",
    },
  });
  for (const rel of ["backend/src/order/A.kt", "frontend/package.json", "infra/main.tf", "product/features/new/intent.md"]) {
    assert.equal(edit(root, rel).status, 0, rel);
  }
  assert.equal(session(root, "startup").stdout.includes("Project docs"), false);
});

test("criterion 3: a doc changed after the read must be read again", () => {
  const root = project();
  read(root, "docs/topics/order.md");
  appendFileSync(path.join(root, "docs/topics/order.md"), "새 줄\n");
  const r = edit(root, "backend/src/order/A.kt");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /changed/);
});

test("criterion 3: after compaction or clear every doc must be read again", () => {
  for (const source of ["compact", "clear"]) {
    const root = project();
    read(root, "docs/topics/order.md");
    session(root, source);
    const r = edit(root, "backend/src/order/A.kt");
    assert.equal(r.status, 2, source);
  }
});

test("criterion 3: the agent's own edit of a doc and progress.md appends do not lock it out", () => {
  const root = project({
    files: {
      "TASKS.md": task("- [ ] T-001 cart -> verify: `scripts/verify` -> feature: cart -> commit: feat: cart"),
      "product/features/cart/intent.md": "# cart\n",
      "product/features/cart/progress.md": "# progress\n",
    },
  });
  for (const f of ["docs/topics/order.md", "product/features/cart/intent.md", "product/features/cart/progress.md"]) read(root, f);
  // the agent edits the topic itself: the PostToolUse record follows the new content
  writeFileSync(path.join(root, "docs/topics/order.md"), ORDER.replace("# 주문", "# 주문 예약"));
  ownEdit(root, "docs/topics/order.md", "# 주문", "# 주문 예약");
  appendFileSync(path.join(root, "product/features/cart/progress.md"), "- 2026-12-10 verify: FAIL\n");
  assert.equal(edit(root, "backend/src/order/A.kt").status, 0);
  // a long progress log read in part still counts (it only grows)
  session(root, "compact");
  for (const f of ["docs/topics/order.md", "product/features/cart/intent.md"]) read(root, f);
  read(root, "product/features/cart/progress.md", { start: 2, partial: true });
  assert.equal(edit(root, "backend/src/order/A.kt").status, 0);
});

test("criterion 4: docs:index writes INDEX.md and check-docs passes", () => {
  const root = project();
  const index = readFileSync(path.join(root, "docs/wiki/index.md"), "utf8");
  assert.match(index, /docs\/topics\/order\.md|topics\/order\.md/);
  assert.match(index, /0001-orders-in-postgres\.md/);
  assert.match(index, /Read when changing how orders are reserved\./);
  assert.doesNotMatch(index, /BODY-MARKER/);
  const r = checkDocs(root);
  assert.equal(r.status, 0, r.stderr);
});

test("criterion 4: a doc missing from INDEX.md, or a removed one still listed, fails check-docs", () => {
  const root = project();
  write(root, "docs/topics/auth.md", "---\ndescription: Read when changing login.\npaths:\n  - frontend/src/**\n---\n# 인증\n");
  let r = checkDocs(root);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /wiki\/index\.md/);
  assert.match(r.stderr, /auth\.md/);
  spawnSync(process.execPath, [INDEX, root]);
  assert.equal(checkDocs(root).status, 0);
  spawnSync("rm", [path.join(root, "docs/topics/auth.md")]);
  assert.equal(checkDocs(root).status, 1);
});

test("criterion 4: paths that match no file, no paths, or no description fail check-docs", () => {
  const cases = {
    "docs/topics/ghost.md": "---\ndescription: Read when touching ghosts.\npaths:\n  - backend/src/ghost/**\n---\n# 유령\n",
    "docs/topics/nopaths.md": "---\ndescription: Read when anything.\n---\n# 경로 없음\n",
    "docs/topics/nodesc.md": "---\npaths:\n  - frontend/src/**\n---\n# 설명 없음\n",
  };
  for (const [rel, text] of Object.entries(cases)) {
    const root = project({ files: { [rel]: text } });
    const r = checkDocs(root);
    assert.equal(r.status, 1, rel);
    assert.match(r.stderr, new RegExp(path.basename(rel)), rel);
  }
});

test("criterion 4: the hook rebuilds INDEX.md when the agent writes a topic", () => {
  const root = project();
  write(root, "docs/topics/auth.md", "---\ndescription: Read when changing login.\npaths:\n  - frontend/src/**\n---\n# 인증\n");
  hook(root, { hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: path.join(root, "docs/topics/auth.md") }, tool_response: {} });
  assert.match(readFileSync(path.join(root, "docs/wiki/index.md"), "utf8"), /auth\.md/);
  assert.equal(checkDocs(root).status, 0);
});

test("criterion 5: the session start lists docs with one line each and no bodies", () => {
  const root = project({ files: { "TASKS.md": task("- [ ] T-001 cart -> verify: x -> feature: cart -> commit: feat: cart") } });
  const r = session(root, "startup");
  assert.equal(r.status, 0);
  const out = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  assert.match(out, /docs\/topics\/order\.md/);
  assert.match(out, /Read when changing how orders are reserved\./);
  assert.match(out, /T-001/);
  assert.doesNotMatch(out, /BODY-MARKER/);
});

test("criterion 5: a CLAUDE.md that imports doc bodies with @ fails check-docs", () => {
  const root = project({ files: { "CLAUDE.md": "@AGENTS.md\n", "backend/CLAUDE.md": "@AGENTS.md\n@../docs/topics/order.md\n" } });
  const r = checkDocs(root);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /backend\/CLAUDE\.md/);
  write(root, "backend/CLAUDE.md", "@AGENTS.md\n- Use @Transactional on services; packages come from @scope/ui.\n");
  assert.equal(checkDocs(root).status, 0, "prose with @ is not an import");
});

test("a hook error never blocks work", () => {
  const root = project();
  const r = spawnSync(process.execPath, [HOOK], { input: "not json", encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: root } });
  assert.equal(r.status, 0);
  assert.ok(!existsSync(path.join(root, ".pmaster", "state", "docs-read", "undefined.json")));
});

// New and connected projects get the doc folders, a generated INDEX.md, a README link to it and a one-page PLAN.md table.
import { normalize } from "../lib/install/answers.mjs";
import { planFiles, writeFiles } from "../lib/install/install.mjs";
import { adoptPlan, analyze } from "../lib/install/adopt.mjs";

const fixture = (n) => JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures", "pmx-init", `${n}.answers.json`), "utf8"));

test("new projects: docs/adr, docs/wiki without docs/topics, INDEX.md in docsLanguage, README link, PLAN.md table; check-docs passes", () => {
  for (const [lang, extra, heading] of [["en", {}, "Service wiki"], ["ko", {}, "서비스 위키"], ["zh", { frontend: "none" }, "服务 Wiki"], ["en", { backend: "none", kotlinPackage: undefined, infra: "none" }, "Service wiki"]]) {
    const { answers, errors } = normalize({ ...fixture("default"), docsLanguage: lang, ...extra });
    assert.deepEqual(errors, []);
    const files = planFiles(answers);
    for (const f of ["docs/adr/README.md", "docs/wiki/README.md", "docs/wiki/index.md"]) assert.ok(files.has(f), `${lang}: ${f}`);
    assert.ok(!files.has("docs/topics/README.md"), `${lang}: new docs go in the wiki`);
    const t = (f) => files.get(f).data.toString("utf8");
    assert.match(t("docs/wiki/index.md"), new RegExp(heading));
    assert.match(t("README.md"), /\]\(docs\/wiki\/index\.md\)/);
    assert.match(t("PLAN.md"), /^\|---\|---\|---\|---\|$/m, lang);
    assert.doesNotMatch(t("PLAN.md"), /\{\{|<!-- if:/);
    const out = tempDir("docs-guard-init-");
    writeFiles(out, files);
    const r = checkDocs(out);
    assert.equal(r.status, 0, `${lang}: ${r.stderr}`);
  }
});

function adoptTarget(files) {
  const dir = path.join(tempDir("docs-guard-adopt-"), "shop");
  for (const [f, t] of Object.entries({ "README.md": "# shop\n", "frontend/package.json": "{\"scripts\":{\"test\":\"vitest\"}}\n", ...files })) write(dir, f, t);
  spawnSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
  return dir;
}
const adoptFiles = (dir) => {
  const { answers, errors } = normalize({ ...analyze(dir).answers, githubOwner: "octo" }, { adopt: true });
  assert.deepEqual(errors, []);
  return adoptPlan(answers, dir);
};

test("connected projects: docs files are added only when the project has none of its own", () => {
  const fresh = adoptFiles(adoptTarget({}));
  for (const f of ["docs/adr/README.md", "docs/wiki/README.md", "docs/wiki/index.md"]) assert.ok(fresh.create.has(f), f);
  assert.ok(!fresh.create.has("docs/topics/README.md"), "new docs go in the wiki");
  assert.match(fresh.create.get("PLAN.md").data.toString("utf8"), /^\|---\|---\|---\|---\|$/m);
  const own = adoptFiles(adoptTarget({ "docs/adr/001-old.md": "# old\n" }));
  for (const f of ["docs/topics/README.md", "docs/adr/README.md", "docs/wiki/README.md", "docs/wiki/index.md"]) assert.ok(!own.create.has(f), f);
  assert.ok(own.notes.some((n) => /docs-guard/.test(n)));
  // A project's own docs/index.md (any case) also keeps pmaster's docs files out, on case-sensitive disks too.
  for (const name of ["docs/index.md", "docs/Index.md"]) {
    const dir = adoptTarget({ [name]: "# my index\n" });
    const plan = adoptFiles(dir);
    for (const f of ["docs/topics/README.md", "docs/adr/README.md", "docs/wiki/README.md", "docs/wiki/index.md"]) assert.ok(!plan.create.has(f), `${name}: ${f}`);
    assert.ok(plan.notes.some((n) => /docs-guard/.test(n)), name);
  }
});

// Review of PR #18 (coordination session): a connected project's own files are never overwritten or failed until it
// opts in, and parallel reads are all recorded.
import { spawn } from "node:child_process";

test("review 1: a project's own docs/index.md or docs/INDEX.md is never overwritten, and does not turn the guard on", () => {
  for (const own of ["docs/index.md", "docs/INDEX.md"]) {
    const root = project({ docs: false, files: { [own]: "# my own index\n" } });
    write(root, "docs/adr/0001-x.md", ADR);
    hook(root, { hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: path.join(root, "docs/adr/0001-x.md") }, tool_response: {} });
    const cli = spawnSync(process.execPath, [INDEX, root], { encoding: "utf8" });
    assert.equal(readFileSync(path.join(root, own), "utf8"), "# my own index\n", own);
    assert.match(cli.stdout + cli.stderr, /not written/, own);
    const r = checkDocs(root);
    assert.equal(r.status, 0, `${own}: ${r.stderr}`);
    assert.equal(edit(root, "infra/main.tf").status, 0, own);
  }
});

test("review 2: a project's own docs/topics stays unchecked until it opts in with npm run docs:index", () => {
  const root = project({ docs: false, files: { "docs/topics/Kafka_Topics.md": "# Kafka topics\n" } });
  let r = checkDocs(root);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(edit(root, "backend/src/order/A.kt").status, 0);
  spawnSync(process.execPath, [INDEX, root]);
  r = checkDocs(root);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Kafka_Topics\.md/);
});

test("review 2: once on (pmaster's topics guide is there), a deleted INDEX.md fails check-docs", () => {
  const root = project();
  spawnSync("rm", [path.join(root, "docs/wiki/index.md")]);
  const r = checkDocs(root);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /docs\/wiki\/index\.md is missing/);
});

test("review 3: CLAUDE.md @ lines fail only for docs/, PLAN.md and product/ in a project that is on", () => {
  const off = project({ docs: false, files: { "README.md": "# r\n", "PLAN.md": "# p\n", "CLAUDE.md": "@AGENTS.md\n@README.md\n@PLAN.md\n" } });
  assert.equal(checkDocs(off).status, 0, "not opted in: not checked");
  const on = project({ files: { "README.md": "# r\n", "CLAUDE.md": "@AGENTS.md\n@README.md\n" } });
  assert.equal(checkDocs(on).status, 0, "@README.md is not a project doc");
  write(on, "PLAN.md", "# p\n");
  write(on, "CLAUDE.md", "@AGENTS.md\n@PLAN.md\n");
  assert.equal(checkDocs(on).status, 1);
  write(on, "CLAUDE.md", "@AGENTS.md\n");
  write(on, "product/CLAUDE.md", "@AGENTS.md\n@PRODUCT.md\n");
  write(on, "product/PRODUCT.md", "# product\n");
  assert.equal(checkDocs(on).status, 1, "@PRODUCT.md from product/ is product/PRODUCT.md");
});

// Each read is a separate process appending its Read result to the same transcript at the same time (as parallel tool
// results do), with the PostToolUse hook run alongside.
const readAsync = (root, rel, sid) => new Promise((resolve) => {
  const text = readFileSync(path.join(root, rel), "utf8");
  const total = text.split("\n").length;
  const entry = JSON.stringify({ isSidechain: false, type: "user", toolUseResult: { type: "text", file: { filePath: path.join(root, rel), content: text, startLine: 1, numLines: total, totalLines: total } } });
  const t = transcript(root, sid);
  mkdirSync(path.dirname(t), { recursive: true });
  let left = 2;
  const done = () => --left === 0 && resolve();
  spawn(process.execPath, ["-e", "require('fs').appendFileSync(process.argv[1], process.argv[2] + '\\n')", t, entry]).on("close", done);
  const p = spawn(process.execPath, [HOOK], { env: { ...process.env, CLAUDE_PROJECT_DIR: root } });
  p.on("close", done);
  p.stdin.end(JSON.stringify({ cwd: root, session_id: sid, transcript_path: t, hook_event_name: "PostToolUse", tool_name: "Read", tool_input: { file_path: path.join(root, rel) },
    tool_response: { type: "text", file: { filePath: path.join(root, rel), content: text, startLine: 1, numLines: total, totalLines: total } } }));
});

test("review 4: four reads at the same time are all recorded", async () => {
  const root = project({
    files: {
      "TASKS.md": task("- [ ] T-001 cart -> verify: `scripts/verify` -> feature: cart -> commit: feat: cart"),
      "product/features/cart/intent.md": "# cart\n", "product/features/cart/acceptance.json": "{}\n", "product/features/cart/progress.md": "# progress\n",
    },
  });
  const docs = ["docs/topics/order.md", "product/features/cart/intent.md", "product/features/cart/acceptance.json", "product/features/cart/progress.md"];
  let blocked = 0;
  for (let i = 0; i < 10; i++) {
    const sid = `par-${i}`;
    await Promise.all(docs.map((d) => readAsync(root, d, sid)));
    if (edit(root, "backend/src/order/A.kt", { session_id: sid }).status !== 0) blocked++;
  }
  assert.equal(blocked, 0);
});
