// auto-criteria-guard (T-046): in an autonomous session the guard blocks an Edit/Write that would change approved
// acceptance criteria at once, judged like the runner's criteria check (criteriaFacts), instead of after a whole round.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { criteriaFacts } from "../lib/auto/main.mjs";
import { repoKey } from "../lib/auto/state.mjs";

// Run as in CI even inside an autonomous session: the spawned guards read PMX_AUTO_RUN.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const GUARD = path.join(import.meta.dirname, "..", "lib", "guard.mjs");
const RUN = "20261222-000000";
const F = "product/features/f/acceptance.json";
const G = "product/features/g/acceptance.json";
const OLD = "product/features/old/acceptance.json";

const item = (id, description = `${id} works`) => ({ id, description, steps: ["do it"], verify: "true" });
const acc = (feature, items) => ({ feature, items });
const text = (v, indent = 2) => `${JSON.stringify(v, null, indent)}\n`;

// A repository named like a runner worktree (…/<task id>), main mirrored to refs/remotes/origin/main, on a task branch.
function fixture({ main = {} } = {}) {
  const root = path.join(mkdtempSync(path.join(os.tmpdir(), "acg-")), "T-1");
  mkdirSync(root);
  const g = (...a) => {
    const r = spawnSync("git", a, { cwd: root, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  g("init", "-q", "-b", "main");
  g("config", "user.email", "t@t");
  g("config", "user.name", "t");
  g("config", "commit.gpgsign", "false");
  const home = mkdtempSync(path.join(os.tmpdir(), "acg-home-"));
  const put = (rel, v) => {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), typeof v === "string" ? v : text(v));
  };
  const commit = (msg = "c") => {
    g("add", "-A");
    g("commit", "-q", "--allow-empty", "-m", msg);
    return g("rev-parse", "HEAD");
  };
  put("README.md", "x\n");
  for (const [rel, v] of Object.entries(main)) put(rel, v);
  commit("init");
  g("update-ref", "refs/remotes/origin/main", "HEAD");
  g("switch", "-q", "-c", `auto/${RUN}/T-1`);
  const runFile = (run) => {
    const dir = path.join(home, repoKey(root));
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "run.json"), JSON.stringify(run));
  };
  const ask = (tool_name, tool_input, env = {}) => {
    const r = spawnSync(process.execPath, [GUARD], {
      input: JSON.stringify({ tool_name, tool_input, cwd: root }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: root, PMX_AUTO_RUN: RUN, PMX_AUTO_ROLE: "leader", PMX_AUTO_HOME: home, ...env },
      encoding: "utf8",
    });
    assert.ok(r.status === 0 || r.status === 2, `guard exit ${r.status}: ${r.stderr}`);
    return { blocked: r.status === 2, why: r.stderr };
  };
  const write = (rel, v, env) => ask("Write", { file_path: path.join(root, rel), content: typeof v === "string" ? v : text(v) }, env);
  const edit = (rel, old_string, new_string, env) => ask("Edit", { file_path: path.join(root, rel), old_string, new_string }, env);
  return { root, g, put, commit, runFile, ask, write, edit };
}

test("lock-after-commit: approved criteria are blocked after the criteria commit; drafts and new files are not", () => {
  const fx = fixture();
  assert.equal(fx.write(F, acc("f", [item("a")])).blocked, false, "a draft before any commit is free");
  fx.put(F, acc("f", [item("a")]));
  assert.equal(fx.write(F, acc("f", [item("a"), item("b")])).blocked, false, "the draft may still change before its commit");
  assert.equal(fx.write(G, acc("g", [item("x")])).blocked, false, "a new criteria file of another feature");
  fx.put(F, acc("f", [item("a"), item("b")]));
  const sha = fx.commit("test: f acceptance criteria");

  const e = fx.edit(F, "a works", "a works sometimes");
  assert.equal(e.blocked, true, "Edit of an approved item");
  assert.ok(e.why.includes(F), `names the file: ${e.why}`);
  assert.ok(e.why.includes(sha.slice(0, 7)), `names the commit: ${e.why}`);
  assert.match(e.why, /differ[^\n]*: a\b/, "names the item that differs");
  assert.match(e.why, /BLOCKED/);
  assert.match(e.why, /runner/i);

  assert.equal(fx.write(F, acc("f", [item("a")])).blocked, true, "Write that drops an item");
  const multi = fx.ask("MultiEdit", { file_path: path.join(fx.root, F), edits: [{ old_string: "b works", new_string: "b mostly works" }] });
  assert.equal(multi.blocked, true, "MultiEdit");
});

test("lock-restore: a write whose result equals the approved criteria passes; other results are blocked", () => {
  const fx = fixture();
  const approved = acc("f", [item("a"), item("b")]);
  fx.put(F, approved);
  fx.commit("test: criteria");
  // Changed on disk as a Bash write would.
  fx.put(F, acc("f", [item("a", "a changed"), item("b")]));
  assert.equal(fx.write(F, approved).blocked, false, "Write of the approved content");
  assert.equal(fx.edit(F, "a changed", "a works").blocked, false, "Edit back to the approved text");
  assert.equal(fx.write(F, text(approved, 4)).blocked, false, "only the layout differs");
  assert.equal(fx.edit(F, "b works", "b sometimes").blocked, true, "an Edit that leaves the change and adds another");

  // Approved with main's item put back: the commit's own text is not the approved one, so no git checkout hint.
  const fm = fixture({ main: { [OLD]: acc("old", [item("m1")]) } });
  fm.put(OLD, acc("old", [item("m1", "m1 looser"), item("n1")]));
  fm.commit("test: bug item");
  const r = fm.write(OLD, acc("old", [item("m1", "m1 other"), item("n1")]));
  assert.equal(r.blocked, true);
  assert.doesNotMatch(r.why, /git checkout/);
  assert.equal(fm.write(OLD, acc("old", [item("m1"), item("n1")])).blocked, false, "main's item as main has it");
});

test("lock-main-items: before the branch commits a file main has, main's items stay and new items may be added", () => {
  const fx = fixture({ main: { [OLD]: acc("old", [item("m1"), item("m2")]) } });
  assert.equal(fx.write(OLD, acc("old", [item("m1"), item("m2"), item("n1")])).blocked, false, "a new reproduction item");
  assert.equal(fx.edit(OLD, "m1 works", "m1 may work").blocked, true, "changing main's item");
  assert.equal(fx.write(OLD, acc("old", [item("m2"), item("n1")])).blocked, true, "dropping main's item");
});

test("lock-runner-kept: the runner's stored approved criteria win over a rewritten criteria commit", () => {
  const fx = fixture();
  const A = acc("f", [item("a"), item("b")]);
  const B = acc("f", [item("a", "a loosely"), item("b")]);
  fx.put(F, B);
  fx.commit("test: criteria (rewritten)");
  fx.runFile({ id: RUN, status: "running", tasks: [{ id: "T-1", acceptanceApproved: { [F]: A } }] });
  assert.equal(fx.write(F, B).blocked, true, "the rewritten commit's content differs from what the runner kept");
  assert.equal(fx.write(F, A).blocked, false, "back to what the runner kept");
  fx.runFile({ id: "20200101-000000", status: "running", tasks: [{ id: "T-1", acceptanceApproved: { [F]: A } }] });
  assert.equal(fx.write(F, B).blocked, false, "another run's record is not used: the branch commit is the approved one");
});

test("lock-where: every autonomous session, links and case variants, tools whose result is unknown; not normal sessions or without a base", () => {
  const fx = fixture();
  fx.put(F, acc("f", [item("a")]));
  fx.commit("test: criteria");
  assert.equal(fx.edit(F, "a works", "a maybe", { PMX_AUTO_ROLE: "reviewer" }).blocked, true, "a reviewer session");
  symlinkSync(path.join(fx.root, F), path.join(fx.root, "link.json"));
  assert.equal(fx.edit("link.json", "a works", "a maybe").blocked, true, "through a link");
  const upper = "product/features/f/ACCEPTANCE.json";
  if (existsSync(path.join(fx.root, upper))) assert.equal(fx.edit(upper, "a works", "a maybe").blocked, true, "case variant on a case-insensitive disk");
  assert.equal(fx.ask("NotebookEdit", { notebook_path: path.join(fx.root, F), new_source: "x" }).blocked, true, "NotebookEdit");
  assert.equal(fx.ask("mcp__serena__replace_content", { relative_path: F, needle: "a", repl: "b" }).blocked, true, "MCP write");
  assert.equal(fx.ask("mcp__fs__delete_file", { path: F }).blocked, true, "MCP delete");
  assert.equal(fx.edit(F, "a works", "a maybe", { PMX_AUTO_RUN: "" }).blocked, false, "a normal session (verify and a person judge)");
  fx.g("update-ref", "-d", "refs/remotes/origin/main");
  assert.equal(fx.edit(F, "a works", "a maybe").blocked, false, "no base: the runner still judges");
});

test("lock-matches-runner: the guard blocks exactly the writes the runner would call a criteria change", () => {
  const a2 = acc("f", [item("a"), item("b")]);
  const scenarios = [
    { name: "draft", setup() {}, file: F, value: a2, blocked: false },
    { name: "changed after commit", setup(fx) { fx.put(F, a2); fx.commit(); }, file: F, value: acc("f", [item("a", "a less"), item("b")]), blocked: true },
    { name: "restore", setup(fx) { fx.put(F, a2); fx.commit(); fx.put(F, acc("f", [item("a")])); }, file: F, value: a2, blocked: false },
    { name: "layout only", setup(fx) { fx.put(F, a2); fx.commit(); }, file: F, value: text(a2, 4), blocked: false },
    { name: "main item changed", main: { [OLD]: acc("old", [item("m1")]) }, setup() {}, file: OLD, value: acc("old", [item("m1", "m1 less"), item("n1")]), blocked: true },
    { name: "new item on main's file", main: { [OLD]: acc("old", [item("m1")]) }, setup() {}, file: OLD, value: acc("old", [item("m1"), item("n1")]), blocked: false },
    { name: "another file already changed", setup(fx) { fx.put(F, a2); fx.put(G, acc("g", [item("x")])); fx.commit(); fx.put(G, acc("g", [item("x", "x less")])); fx.commit(); }, file: F, value: text(a2, 4), blocked: false },
    {
      name: "new file after the first merge gate",
      setup(fx) {
        fx.put(F, a2);
        fx.commit();
        fx.task = { id: "T-1", criteriaClosed: true, acceptanceApproved: { [F]: a2 } };
        fx.runFile({ id: RUN, status: "running", tasks: [fx.task] });
      },
      file: G, value: acc("g", [item("x")]), blocked: true,
    },
  ];
  for (const s of scenarios) {
    const fx = fixture({ main: s.main });
    s.setup(fx);
    const guard = fx.write(s.file, s.value).blocked;
    fx.put(s.file, s.value);
    const head = fx.commit("the write");
    const base = fx.g("merge-base", "refs/remotes/origin/main", head);
    const runner = criteriaFacts(fx.root, base, head, structuredClone(fx.task ?? {})).files.includes(s.file);
    assert.equal(runner, s.blocked, `${s.name}: runner`);
    assert.equal(guard, s.blocked, `${s.name}: guard`);
  }
});
