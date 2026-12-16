// records-cleanup-fixes criteria (T-013): the guard keeps the agent from writing or deleting Claude Code's transcripts,
// the same-failure count is carried in each result.json, and the docs guard reads a transcript in pieces.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { commit, tempProject, verify, write } from "./verify-helpers.mjs";
import * as docsGuard from "../lib/docs-guard.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const scripts = path.join(repo, "scripts");
const cleanEnv = (extra) => {
  const env = { ...process.env, ...extra };
  for (const k of Object.keys(env)) if (k.startsWith("PMX_AUTO_")) delete env[k];
  return env;
};

// --- transcript-guarded ---------------------------------------------------------------------------------------------

function guardRun(root, input) {
  return spawnSync(process.execPath, [path.join(scripts, "lib", "guard.mjs")], {
    input: JSON.stringify({ cwd: root, hook_event_name: "PreToolUse", ...input }), encoding: "utf8", env: cleanEnv({ CLAUDE_PROJECT_DIR: root }),
  });
}

test("transcript-guarded: the agent cannot write, copy into or delete Claude Code's transcripts; memory stays open", () => {
  const base = mkdtempSync(path.join(tmpdir(), "records-fix-guard-"));
  try {
    const root = path.join(base, "work");
    mkdirSync(root);
    spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t && git commit -q --allow-empty -m init && git switch -qc feat"], { cwd: root });
    const projects = path.join(base, "home", ".claude", "projects");
    const proj = path.join(projects, "-work");
    const transcript = path.join(proj, "s1.jsonl");
    write(proj, "s1.jsonl", "{}\n");
    write(proj, "s0.jsonl", "{}\n");
    write(proj, "s1/subagents/agent-0.jsonl", "{}\n");
    write(proj, "memory/MEMORY.md", "# memory\n");
    write(root, "a.txt", "x\n");
    const hook = (tool_name, tool_input) => guardRun(root, { transcript_path: transcript, tool_name, tool_input });
    const bash = (command) => hook("Bash", { command });
    for (const command of [
      `echo '{"toolUseResult":{}}' >> ${transcript}`,
      `rm ${transcript}`,
      `rm -f ${path.join(proj, "s0.jsonl")}`,
      `cp a.txt ${path.join(proj, "s1", "subagents", "agent-1.jsonl")}`,
      `cp a.txt ${path.join(proj, "other.jsonl")}`,
      `mv ${transcript} ${path.join(base, "moved.jsonl")}`,
      `rm -r ${path.join(proj, "s1")}`,
      `rm -r ${proj}`,
      `rm -rf ${projects}`,
      `ln ${transcript} ${path.join(base, "hard.jsonl")}`,
      `cp -l ${transcript} ${path.join(base, "hard2.jsonl")}`,
    ]) assert.equal(bash(command).status, 2, command);
    // A symlink is judged where it points, so writing through one is the transcript too.
    assert.equal(bash(`ln -s ${transcript} ${path.join(base, "soft.jsonl")}`).status, 0, "a symlink alone writes nothing");
    spawnSync("ln", ["-s", transcript, path.join(base, "soft.jsonl")]);
    assert.equal(bash(`echo x >> ${path.join(base, "soft.jsonl")}`).status, 2, "write through a symlink");
    assert.equal(hook("Write", { file_path: transcript, content: "{}\n" }).status, 2, "Write the transcript");
    assert.equal(hook("Edit", { file_path: transcript, old_string: "{}", new_string: "{ }" }).status, 2, "Edit the transcript");
    assert.equal(hook("Write", { file_path: path.join(proj, "s1", "subagents", "agent-2.jsonl"), content: "{}\n" }).status, 2, "Write a subagent transcript");
    // Memory, reading and ordinary work stay open.
    assert.equal(hook("Write", { file_path: path.join(proj, "memory", "note.md"), content: "x\n" }).status, 0, "Write memory");
    assert.equal(bash(`echo '- [n](note.md)' >> ${path.join(proj, "memory", "MEMORY.md")}`).status, 0, "append to memory");
    assert.equal(bash(`cat ${transcript} | head -1`).status, 0, "read the transcript");
    assert.equal(bash("echo x >> a.txt").status, 0, "ordinary write");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

// --- streak-carried -------------------------------------------------------------------------------------------------

const pkg = (testScript) => JSON.stringify({ private: true, scripts: { "test:scripts": testScript, "check:config": "true", "check:docs": "true" } });
const FAILING = pkg("echo 'boom 1' && exit 1");
const PASSING = pkg("true");
const runDir = (dir, run) => path.join(dir, ".pmaster", "evidence", "_run", run);
const runsOf = (dir) => {
  const b = path.join(dir, ".pmaster", "evidence", "_run");
  return existsSync(b) ? readdirSync(b).sort() : [];
};
const resultOf = (dir, run) => JSON.parse(readFileSync(path.join(runDir(dir, run), "result.json"), "utf8"));
const SIG = "check root-test-scripts: boom N";
const stopCount = (out) => Number((out.match(/STOP same-failure limit: "[^"]+" failed (\d+) times/) ?? [])[1] ?? 0);

test("streak-carried: the count survives removed run folders and is never lowered below what the runs show", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 3 }) });
  try {
    commit(dir, { "package.json": FAILING });
    assert.equal(stopCount(verify(dir).stdout), 0);
    assert.equal(stopCount(verify(dir).stdout), 0);
    rmSync(runDir(dir, runsOf(dir)[0]), { recursive: true, force: true });
    const third = verify(dir);
    assert.equal(third.status, 1, "the verdict does not change");
    assert.equal(stopCount(third.stdout), 3, third.stdout);
    const last = resultOf(dir, runsOf(dir).at(-1));
    assert.equal(last.streak?.counts?.[SIG], 3, JSON.stringify(last.streak));
    // A lowered count in the newest result.json does not go below the runs that are still there.
    const r = resultOf(dir, runsOf(dir).at(-1));
    r.streak.counts[SIG] = 0;
    writeFileSync(path.join(runDir(dir, runsOf(dir).at(-1)), "result.json"), JSON.stringify(r));
    assert.ok(stopCount(verify(dir).stdout) >= 3, "at least the runs left on disk");
    // VERIFIED still ends the row.
    commit(dir, { "package.json": PASSING });
    assert.equal(verify(dir).status, 0);
    commit(dir, { "package.json": FAILING });
    assert.equal(stopCount(verify(dir).stdout), 0, "VERIFIED ends the run of failures");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- transcript-streamed --------------------------------------------------------------------------------------------

const HOOK = path.join(scripts, "lib", "docs-guard.mjs");
const ORDER = "---\ndescription: Read when changing how orders are reserved.\npaths:\n  - backend/src/order/**\n---\n# 주문\n\nBODY\n";
const DOC = "docs/topics/order.md";
const CHUNK = docsGuard.CHUNK ?? 4 * 1024 * 1024;
function docsProject() {
  const root = mkdtempSync(path.join(tmpdir(), "records-fix-docs-"));
  write(root, "workflow.config.json", JSON.stringify({ docsLanguage: "ko" }));
  write(root, "backend/src/order/A.kt", "class A\n");
  write(root, "TASKS.md", "# Tasks\n\n## In Progress\n\n## Completed\n");
  write(root, "docs/topics/README.md", "# Topic docs\n\n<!-- pmaster:docs-guard -->\n");
  write(root, "docs/topics/order.md", ORDER);
  spawnSync(process.execPath, [path.join(scripts, "lib", "docs-index.mjs"), root]);
  return root;
}
const line = (entry) => `${JSON.stringify(entry)}\n`;
function readLine(root) {
  const text = readFileSync(path.join(root, DOC), "utf8");
  const total = text.split("\n").length;
  return line({ type: "user", isSidechain: false, toolUseResult: { type: "text", file: { filePath: path.join(root, DOC), content: text, numLines: total, startLine: 1, totalLines: total } } });
}
const COMPACT = line({ type: "system", subtype: "compact_boundary", content: "Conversation compacted", isSidechain: false });
const MIN_LINE = 55; // bytes of a filler line with empty content, newline included
const fillerLine = (bytes) => line({ type: "user", message: { role: "user", content: "x".repeat(bytes - MIN_LINE) } });
// Fill with plain lines up to exactly the given size (bytes).
function fillTo(file, size) {
  const unit = fillerLine(1024);
  const block = Buffer.from(unit.repeat(1024));
  let now = existsSync(file) ? statSync(file).size : 0;
  for (const piece of [block, unit]) {
    while (size - now >= piece.length + MIN_LINE) {
      appendFileSync(file, piece);
      now += piece.length;
    }
  }
  if (size - now >= MIN_LINE) appendFileSync(file, fillerLine(size - now));
  assert.equal(statSync(file).size, size);
}
// Put `text` so that it starts `before` bytes ahead of `boundary`, crossing it.
function across(file, boundary, text, before = 37) {
  fillTo(file, boundary - before);
  appendFileSync(file, text);
}
function hook(root, transcript, heapMb) {
  const args = [...(heapMb ? [`--max-old-space-size=${heapMb}`] : []), HOOK];
  return spawnSync(process.execPath, args, {
    input: JSON.stringify({ hook_event_name: "PreToolUse", cwd: root, session_id: "s1", transcript_path: transcript, tool_name: "Edit",
      tool_input: { file_path: path.join(root, "backend/src/order/A.kt"), old_string: "a", new_string: "b" } }),
    encoding: "utf8", env: cleanEnv({ CLAUDE_PROJECT_DIR: root }), maxBuffer: 16 * 1024 * 1024,
  });
}

test("transcript-streamed: a 64MB transcript is judged with a 32MB heap", () => {
  const root = docsProject();
  try {
    const read = path.join(root, "read.jsonl");
    appendFileSync(read, readLine(root));
    fillTo(read, 64 * 1024 * 1024);
    const ok = hook(root, read, 32);
    assert.equal(ok.status, 0, `read: ${ok.stderr.slice(0, 400)}`);
    const unread = path.join(root, "unread.jsonl");
    fillTo(unread, 64 * 1024 * 1024);
    const blocked = hook(root, unread, 32);
    assert.equal(blocked.status, 2, `unread: ${blocked.stderr.slice(0, 400)}`);
    assert.match(blocked.stderr, /docs\/topics\/order\.md/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("transcript-streamed: Read results and compact boundaries across piece boundaries count as in a whole read", () => {
  const root = docsProject();
  try {
    const t = path.join(root, "t.jsonl");
    across(t, CHUNK, readLine(root));
    assert.equal(hook(root, t).status, 0, "a Read result across the first boundary");
    across(t, 2 * CHUNK, COMPACT, 20);
    assert.equal(hook(root, t).status, 2, "a compact boundary across the second boundary ends the read");
    across(t, 3 * CHUNK, readLine(root), 5);
    assert.equal(hook(root, t).status, 0, "a Read result across the third boundary");
    // A boundary that falls right on a newline.
    fillTo(t, 4 * CHUNK - 1);
    appendFileSync(t, `\n${COMPACT}`);
    assert.equal(hook(root, t).status, 2, "a compact boundary that starts a piece");
    appendFileSync(t, readLine(root));
    assert.equal(hook(root, t).status, 0);
    // The last compact boundary is looked for from the end in pieces: one cut by such a piece still counts.
    const at = statSync(t).size;
    appendFileSync(t, COMPACT);
    fillTo(t, at + COMPACT.indexOf("compact_boundary") + 5 + CHUNK);
    assert.equal(hook(root, t).status, 2, "a compact boundary across a piece read from the end");
    // Another agent's compact boundary (in the main transcript) does not end this agent's reads.
    appendFileSync(t, readLine(root));
    appendFileSync(t, line({ type: "system", subtype: "compact_boundary", content: "Conversation compacted", isSidechain: true, agentId: "a9" }));
    assert.equal(hook(root, t).status, 0, "a subagent's compact boundary is not the main agent's");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
