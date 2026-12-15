// records-cleanup criteria: evidence keeps a bounded number of runs, the same-failure count comes from the evidence
// (no attempts.json), docs reads come from the session transcript (no docs-read folder), state writes survive
// parallel runs, old resolved mistakes are pruned, and docs/documents.md lists pmaster's files in three languages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { commit, fakeBin, sh, tempProject, verify, write } from "./verify-helpers.mjs";
import { checkBash, decide } from "../lib/guard.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const scripts = path.join(repo, "scripts");
const pkg = (testScript) => JSON.stringify({ private: true, scripts: { "test:scripts": testScript, "check:config": "true", "check:docs": "true" } });
const FAILING = pkg("echo 'boom 1' && exit 1");
const PASSING = pkg("true");
const runsOf = (dir, feature = "_run") => {
  const base = path.join(dir, ".pmaster", "evidence", feature);
  return existsSync(base) ? readdirSync(base).sort() : [];
};
const resultOf = (dir, run, feature = "_run") => JSON.parse(readFileSync(path.join(dir, ".pmaster", "evidence", feature, run, "result.json"), "utf8"));
const daysAgo = (n) => new Date(Date.now() - n * 24 * 3600 * 1000);

test("evidence-pruned: a feature keeps its newest runs and its last pass; runs older than 30 days go", () => {
  const dir = tempProject();
  try {
    assert.equal(verify(dir).status, 0);
    const pass = runsOf(dir)[0];
    commit(dir, { "package.json": FAILING });
    for (let i = 0; i < 7; i++) verify(dir);
    const runs = runsOf(dir);
    assert.equal(runs.length, 6, runs.join(","));
    assert.ok(runs.includes(pass), "the last VERIFIED run stays");
    assert.equal(runs.filter((r) => resultOf(dir, r).verdict === "VERIFIED").length, 1);
    // A run from 31 days ago goes; the last pass stays even when it is that old; a fresh folder without result.json stays.
    const old = path.join(dir, ".pmaster", "evidence", "_run", "20000101-000000");
    write(old, "result.json", JSON.stringify({ verdict: "NOT VERIFIED", signatures: [] }));
    utimesSync(old, daysAgo(31), daysAgo(31));
    utimesSync(path.join(dir, ".pmaster", "evidence", "_run", pass), daysAgo(31), daysAgo(31));
    const drive = path.join(dir, ".pmaster", "evidence", "_run", "19990101-000000-drive");
    write(drive, "screenshots/a.png", "x");
    verify(dir);
    assert.ok(!existsSync(old), "a 31-day-old run is removed");
    assert.ok(existsSync(path.join(dir, ".pmaster", "evidence", "_run", pass)), "the last pass is never removed");
    assert.ok(existsSync(drive), "a folder changed in the last minutes is kept");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("evidence-pruned: other folders that sort after the runs never push runs out of the same-failure count", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 3 }) });
  try {
    commit(dir, { "package.json": FAILING });
    verify(dir);
    for (let i = 0; i < 6; i++) {
      const drive = path.join(dir, ".pmaster", "evidence", "_run", `29991231-00000${i}-drive`);
      write(drive, "screenshots/a.png", "x");
      utimesSync(drive, daysAgo(1), daysAgo(1));
    }
    verify(dir);
    assert.match(verify(dir).stdout, /STOP same-failure limit: .* failed 3 times/);
    assert.equal(runsOf(dir).filter((r) => r.endsWith("-drive")).length, 5, "other folders keep their own newest 5");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("evidence-pruned: a run whose verify is still going is kept even after 10 minutes", () => {
  const dir = tempProject();
  try {
    const running = path.join(dir, ".pmaster", "evidence", "_run", "20000101-000000-000-aaaa");
    write(running, "verify.pid", String(process.pid)); // this test process stands in for a long verify still running
    write(running, "logs/gradle.log", "...");
    utimesSync(running, daysAgo(31), daysAgo(31)); // old enough to be pruned if it were not running
    for (let i = 0; i < 2; i++) verify(dir);
    assert.ok(existsSync(running), "a live run is not pruned");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("evidence-pruned: each rule on its own: an old real run among the newest goes, a fresh folder outside the newest stays", () => {
  const dir = tempProject();
  try {
    verify(dir);
    const base = path.join(dir, ".pmaster", "evidence", "_run");
    const old = path.join(base, "20000101-000000-000-aaaa"); // a real run name and result, among the newest 5 runs
    write(old, "result.json", JSON.stringify({ verdict: "NOT VERIFIED", startedAt: "2000-01-01T00:00:00.000Z", signatures: [] }));
    utimesSync(old, daysAgo(31), daysAgo(31));
    const fresh = path.join(base, "19990101-000000-drive"); // sorts before 6 other folders, so only the 10-minute rule keeps it
    write(fresh, "screenshots/a.png", "x");
    for (let i = 0; i < 6; i++) {
      const d = path.join(base, `20990101-00000${i}-drive`);
      write(d, "screenshots/a.png", "x");
      utimesSync(d, daysAgo(1), daysAgo(1));
    }
    verify(dir);
    assert.ok(!existsSync(old), "a real run older than 30 days goes even among the newest 5");
    assert.ok(existsSync(fresh), "a folder changed in the last 10 minutes stays outside the newest 5");
    assert.ok(!existsSync(path.join(base, "20990101-000000-drive")), "other folders beyond the newest 5 go");
    assert.equal(runsOf(dir).filter((r) => /^2099.*-drive$/.test(r)).length, 5);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("same-failure-from-evidence: STOP comes from the evidence, without attempts.json", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 3 }) });
  try {
    commit(dir, { "package.json": FAILING });
    assert.doesNotMatch(verify(dir).stdout, /STOP/);
    assert.doesNotMatch(verify(dir).stdout, /STOP/);
    const third = verify(dir);
    assert.equal(third.status, 1, "the verdict does not change");
    assert.match(third.stdout, /STOP same-failure limit: "check root-test-scripts: boom N" failed 3 times/);
    assert.ok(!existsSync(path.join(dir, ".pmaster", "state", "attempts.json")), "no attempts.json");
    commit(dir, { "package.json": PASSING });
    assert.equal(verify(dir).status, 0);
    commit(dir, { "package.json": FAILING });
    assert.doesNotMatch(verify(dir).stdout, /STOP/, "VERIFIED ends the run of failures");
    verify(dir);
    // A broken result.json in the middle neither counts nor ends the run of failures.
    writeFileSync(path.join(dir, ".pmaster", "evidence", "_run", runsOf(dir).at(-1), "result.json"), "{ broken");
    assert.doesNotMatch(verify(dir).stdout, /STOP/, "a broken result.json is not counted as a failure");
    assert.match(verify(dir).stdout, /STOP same-failure limit/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("same-failure-from-evidence: a copied, linked or renamed VERIFIED folder does not end the run of failures", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 3 }) });
  const fake = mkdtempSync(path.join(tmpdir(), "pmx-fake-run-"));
  try {
    writeFileSync(path.join(fake, "result.json"), JSON.stringify({ verdict: "VERIFIED", signatures: [], acceptance: [] }));
    commit(dir, { "package.json": FAILING });
    verify(dir);
    const base = path.join(dir, ".pmaster", "evidence", "_run");
    // Both sort after every real run, so each would sit right before the next one.
    cpSync(fake, path.join(base, "29991231-zz"), { recursive: true });
    symlinkSync(fake, path.join(base, "29991231-235959-999-abcd"));
    verify(dir);
    assert.match(verify(dir).stdout, /STOP same-failure limit: .* failed 3 times/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(fake, { recursive: true, force: true });
  }
});

const verifyAsync = (dir) => new Promise((resolve) => {
  const p = spawn("bash", ["-c", "scripts/verify"], { cwd: dir, env: { ...process.env, PATH: fakeBin(), CI: "", GITHUB_ACTIONS: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" } });
  let out = "";
  p.stdout.on("data", (d) => (out += d));
  p.on("close", (code) => resolve({ code, out }));
});

test("same-failure-from-evidence: a real run folder dated in the future does not end the run of failures", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 3 }) });
  try {
    commit(dir, { "package.json": FAILING });
    verify(dir);
    write(path.join(dir, ".pmaster", "evidence", "_run", "29991231-235959-999-abcd"), "result.json",
      JSON.stringify({ verdict: "VERIFIED", startedAt: "2999-12-31T23:59:59.999Z", signatures: [], acceptance: [] }));
    verify(dir);
    assert.match(verify(dir).stdout, /STOP same-failure limit: .* failed 3 times/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("concurrent-verify: two verify runs at once keep separate evidence and lose no count", async () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 3 }) });
  try {
    commit(dir, { "package.json": FAILING });
    const both = await Promise.all([verifyAsync(dir), verifyAsync(dir)]);
    assert.deepEqual(both.map((r) => r.code), [1, 1]);
    const runs = runsOf(dir);
    assert.equal(runs.length, 2, runs.join(","));
    for (const r of runs) assert.equal(resultOf(dir, r).verdict, "NOT VERIFIED");
    assert.match(verify(dir).stdout, /STOP same-failure limit: .* failed 3 times/);
    // The state-file helper: 8 processes adding 1 twenty times each lose nothing.
    const file = path.join(mkdtempSync(path.join(tmpdir(), "pmx-state-")), "n.json");
    const mod = path.join(scripts, "lib", "state-file.mjs");
    const code = `import { updateJson } from ${JSON.stringify(mod)}; for (let i = 0; i < 20; i++) updateJson(${JSON.stringify(file)}, (o) => ({ n: (o?.n ?? 0) + 1 }));`;
    const codes = await Promise.all(Array.from({ length: 8 }, () => new Promise((resolve) => {
      spawn(process.execPath, ["--input-type=module", "-e", code], { stdio: "ignore" }).on("close", resolve);
    })));
    assert.deepEqual(codes, Array(8).fill(0));
    assert.equal(JSON.parse(readFileSync(file, "utf8")).n, 160);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// docs guard fixtures: a project with one topic doc and a transcript per session.
const HOOK = path.join(scripts, "lib", "docs-guard.mjs");
const ORDER = "---\ndescription: Read when changing how orders are reserved.\npaths:\n  - backend/src/order/**\n---\n# 주문\n\nBODY\n";
function docsProject() {
  const root = mkdtempSync(path.join(tmpdir(), "records-docs-"));
  write(root, "workflow.config.json", JSON.stringify({ docsLanguage: "ko" }));
  write(root, "backend/src/order/A.kt", "class A\n");
  write(root, "TASKS.md", "# Tasks\n\n## In Progress\n\n## Completed\n");
  write(root, "docs/topics/README.md", "# Topic docs\n\n<!-- pmaster:docs-guard -->\n");
  write(root, "docs/topics/order.md", ORDER);
  spawnSync(process.execPath, [path.join(scripts, "lib", "docs-index.mjs"), root]);
  return root;
}
const transcriptOf = (root, sid = "s1") => path.join(root, ".claude-projects", `${sid}.jsonl`);
const agentTranscript = (root, agent, sid = "s1") => path.join(root, ".claude-projects", sid, "subagents", `agent-${agent}.jsonl`);
function append(file, entry) {
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, `${JSON.stringify(entry)}\n`);
}
function readEntry(root, rel) {
  const text = readFileSync(path.join(root, rel), "utf8");
  const total = text.split("\n").length;
  return { type: "user", isSidechain: false, toolUseResult: { type: "text", file: { filePath: path.join(root, rel), content: text, numLines: total, startLine: 1, totalLines: total } } };
}
function guardHook(root, input) {
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ cwd: root, session_id: "s1", transcript_path: transcriptOf(root), ...input }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });
}
const editCode = (root, extra = {}) => guardHook(root, { hook_event_name: "PreToolUse", tool_name: "Edit", tool_input: { file_path: path.join(root, "backend/src/order/A.kt"), old_string: "a", new_string: "b" }, ...extra });

test("docs-read-transcript: the docs guard reads the session transcript, not a docs-read folder", () => {
  const root = docsProject();
  const doc = "docs/topics/order.md";
  append(transcriptOf(root), { type: "user", message: { role: "user", content: "start" } });
  assert.equal(editCode(root).status, 2, "not read yet");
  append(transcriptOf(root), readEntry(root, doc));
  assert.equal(editCode(root).status, 0, "read in the transcript");
  assert.ok(!existsSync(path.join(root, ".pmaster", "state", "docs-read")), "no docs-read folder");
  append(transcriptOf(root), { type: "system", subtype: "compact_boundary", content: "Conversation compacted", isSidechain: false });
  assert.equal(editCode(root).status, 2, "a compacted conversation reads again");
  append(transcriptOf(root), readEntry(root, doc));
  assert.equal(editCode(root).status, 0);
  // A subagent sees only its own transcript.
  assert.equal(editCode(root, { agent_id: "a1" }).status, 2, "the main agent's read does not unlock a subagent");
  append(agentTranscript(root, "a1"), { ...readEntry(root, doc), isSidechain: true, agentId: "a1" });
  assert.equal(editCode(root, { agent_id: "a1" }).status, 0);
  assert.equal(editCode(root, { agent_id: "a2" }).status, 2);
  // The agent's own Write and Edit are known content; someone else's change is not.
  const written = ORDER.replace("# 주문", "# 주문 예약");
  writeFileSync(path.join(root, doc), written);
  append(transcriptOf(root), { type: "user", isSidechain: false, toolUseResult: { type: "update", filePath: path.join(root, doc), content: written, structuredPatch: [], originalFile: null } });
  assert.equal(editCode(root).status, 0, "own Write");
  writeFileSync(path.join(root, doc), written.replace("BODY", "BODY2"));
  append(transcriptOf(root), { type: "user", isSidechain: false, toolUseResult: { filePath: path.join(root, doc), oldString: "BODY", newString: "BODY2", replaceAll: false, originalFile: null, structuredPatch: [] } });
  assert.equal(editCode(root).status, 0, "own Edit");
  appendFileSync(path.join(root, doc), "새 줄\n");
  const changed = editCode(root);
  assert.equal(changed.status, 2);
  assert.match(changed.stderr, /changed/);
  // No transcript to read: not blocked, but warned.
  const missing = editCode(root, { transcript_path: path.join(root, "nowhere.jsonl") });
  assert.equal(missing.status, 0);
  assert.match(missing.stderr, /transcript/);
});

test("docs-read-transcript: partial reads, the agent's own MultiEdit, progress.md appends and an unknown result format", () => {
  const root = docsProject();
  const doc = "docs/topics/order.md";
  const abs = path.join(root, doc);
  const edit = (r) => ({ type: "user", isSidechain: false, toolUseResult: { filePath: abs, originalFile: null, structuredPatch: [], ...r } });
  append(transcriptOf(root), { type: "user", message: { role: "user", content: "start" } });
  // A doc read in part, then edited by the agent, is not read.
  const text = readFileSync(abs, "utf8");
  append(transcriptOf(root), { type: "user", isSidechain: false, toolUseResult: { type: "text", file: { filePath: abs, content: text.split("\n").slice(0, 3).join("\n"), numLines: 3, startLine: 1, totalLines: text.split("\n").length } } });
  writeFileSync(abs, text.replace("BODY", "BODY2"));
  append(transcriptOf(root), edit({ oldString: "BODY", newString: "BODY2", replaceAll: false }));
  assert.equal(editCode(root).status, 2, "a partial read stays unread after an edit");
  // Read whole, then the agent's own MultiEdit keeps it read.
  append(transcriptOf(root), readEntry(root, doc));
  writeFileSync(abs, readFileSync(abs, "utf8").replace("BODY2", "BODY3").replace("# 주문", "# 주문 예약"));
  append(transcriptOf(root), edit({ edits: [{ old_string: "BODY2", new_string: "BODY3", replace_all: false }, { old_string: "# 주문", new_string: "# 주문 예약", replace_all: false }] }));
  assert.equal(editCode(root).status, 0, "own MultiEdit");
  // progress.md of the feature in progress: a tail read, then the agent's own append, still counts.
  write(root, "TASKS.md", "# Tasks\n\n## In Progress\n\n- [ ] T-001 cart -> verify: `scripts/verify` -> feature: cart -> commit: feat: cart\n\n## Completed\n");
  write(root, "product/features/cart/intent.md", "# cart\n");
  write(root, "product/features/cart/acceptance.json", "{}\n");
  write(root, "product/features/cart/progress.md", Array.from({ length: 30 }, (_, i) => `- line ${i}`).join("\n") + "\n");
  for (const f of ["intent.md", "acceptance.json"]) append(transcriptOf(root), readEntry(root, `product/features/cart/${f}`));
  const log = path.join(root, "product/features/cart/progress.md");
  const logText = readFileSync(log, "utf8");
  append(transcriptOf(root), { type: "user", isSidechain: false, toolUseResult: { type: "text", file: { filePath: log, content: logText.split("\n").slice(25).join("\n"), numLines: 6, startLine: 26, totalLines: 31 } } });
  appendFileSync(log, "- new line\n");
  append(transcriptOf(root), { type: "user", isSidechain: false, toolUseResult: { filePath: log, oldString: "- line 29\n", newString: "- line 29\n- new line\n", replaceAll: false, originalFile: null, structuredPatch: [] } });
  assert.equal(editCode(root).status, 0, "a tail read of progress.md stays read after the agent's own append");
  // A Read whose result the guard cannot understand (a changed transcript format) is warned about, not blocked.
  // A Read with no result yet (sent in the same response as the edit) or an error result stays unread.
  const other = docsProject();
  const call = (id) => ({ type: "assistant", isSidechain: false, message: { role: "assistant", content: [{ type: "tool_use", id, name: "Read", input: { file_path: path.join(other, doc) } }] } });
  const answer = (id, toolUseResult, isError) => ({ type: "user", isSidechain: false, message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: "…", ...(isError ? { is_error: true } : {}) }] }, toolUseResult });
  append(transcriptOf(other), call("t0"));
  assert.equal(editCode(other).status, 2, "a Read with no result yet does not count");
  append(transcriptOf(other), answer("t0", "Error: File content (36126 tokens) exceeds maximum allowed tokens (25000).", true));
  assert.equal(editCode(other).status, 2, "a Read that failed does not count");
  append(transcriptOf(other), call("t1"));
  append(transcriptOf(other), answer("t1", { type: "text", document: { path: path.join(other, doc), text: "?" } }));
  const drift = editCode(other);
  assert.equal(drift.status, 0, drift.stderr);
  assert.match(JSON.parse(drift.stdout).hookSpecificOutput.additionalContext, /could not be understood/);
  assert.equal(editCode(other, { transcript_path: transcriptOf(other, "nobody") }).status, 0);
});

test("mistakes-90-days: resolved lines older than 90 days are pruned on the next write", () => {
  const dir = tempProject();
  try {
    commit(dir, { "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-001 [x] work -> verify: scripts/verify\n\n## Completed\n" });
    const row = (id, status, resolvedAt) => JSON.stringify({ id, status, source: "agent", origin: ["verify"], class: id, task: ".#T-000", root: ".", at: daysAgo(200).toISOString(), ...(resolvedAt === undefined ? {} : { resolvedAt }) });
    write(dir, ".pmaster/mistakes.jsonl", [
      row("old-resolved", "resolved", daysAgo(100).toISOString()),
      row("old-enforced", "already-enforced", daysAgo(91).toISOString()),
      row("new-resolved", "resolved", daysAgo(10).toISOString()),
      row("old-task-only", "task-only", daysAgo(100).toISOString()),
      row("old-proposed", "proposed", daysAgo(100).toISOString()),
      row("no-date", "resolved"),
      row("bad-date", "resolved", "someday"),
      row("open", "open"),
    ].join("\n") + "\n");
    const r = sh(dir, 'scripts/mistakes add --source user --rule "keep tests" --scope candidate');
    assert.equal(r.status, 0, r.stderr);
    const ids = readFileSync(path.join(dir, ".pmaster", "mistakes.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id);
    assert.ok(!ids.includes("old-resolved") && !ids.includes("old-enforced"), ids.join(","));
    for (const id of ["new-resolved", "old-task-only", "old-proposed", "no-date", "bad-date", "open"]) assert.ok(ids.includes(id), id);
    assert.equal(ids.length, 7);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("old-state-ignored: a leftover attempts.json and docs-read folder change nothing and are removed", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 3 }) });
  try {
    commit(dir, { "package.json": FAILING });
    const mergeBase = sh(dir, "git merge-base main HEAD").stdout.trim();
    write(dir, ".pmaster/state/attempts.json", JSON.stringify({ branch: "feat", mergeBase, passed: 0, counts: { "check root-test-scripts: boom N": 10 } }));
    assert.doesNotMatch(verify(dir).stdout, /STOP/);
    assert.ok(!existsSync(path.join(dir, ".pmaster", "state", "attempts.json")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const root = docsProject();
  const text = readFileSync(path.join(root, "docs/topics/order.md"), "utf8");
  const total = text.split("\n").length;
  const key = createHash("sha256").update("docs/topics/order.md").digest("hex").slice(0, 16);
  write(path.join(root, ".pmaster", "state", "docs-read", "s1", key), "1-x.json", JSON.stringify({ hash: createHash("sha256").update(text).digest("hex"), total, ranges: [[1, total]], at: Date.now() }));
  append(transcriptOf(root), { type: "user", message: { role: "user", content: "start" } });
  assert.equal(guardHook(root, { hook_event_name: "SessionStart", source: "startup" }).status, 0);
  assert.ok(!existsSync(path.join(root, ".pmaster", "state", "docs-read")), "the old folder is removed");
  assert.equal(editCode(root).status, 2, "an old record does not count as a read");
});

test("evidence-guarded: the guard protects verify's result.json files but not drive screenshots", () => {
  const root = mkdtempSync(path.join(tmpdir(), "records-guard-"));
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t && git commit -q --allow-empty -m init"], { cwd: root });
  const run = ".pmaster/evidence/f/20261215-000000-000-abcd";
  const drive = ".pmaster/evidence/f/20261215-000100-drive";
  write(root, `${run}/result.json`, "{}\n");
  write(root, `${drive}/screenshots/a.png`, "x");
  const ctx = { root, cwd: root, cfg: {} };
  const tool = (name, rel) => decide({ tool_name: name, tool_input: { file_path: path.join(root, rel), old_string: "a", new_string: "b", content: "x" } }, ctx);
  assert.ok(tool("Write", `${run}/result.json`), "Write result.json");
  assert.ok(tool("Edit", `${run}/result.json`), "Edit result.json");
  for (const c of ["rm -r .pmaster", "rm -r .pmaster/evidence", "rm -r .pmaster/evidence/f", `rm -r ${run}`, "mv .pmaster/evidence old"]) assert.ok(checkBash(c, ctx), c);
  assert.equal(tool("Write", `${drive}/screenshots/b.png`), null);
  assert.equal(checkBash(`rm -r ${drive}`, ctx), null);
});

test("evidence-guarded: no new run folder can be copied, linked, moved or unpacked in; drive folders stay free", () => {
  const root = mkdtempSync(path.join(tmpdir(), "records-guard-"));
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t && git commit -q --allow-empty -m init"], { cwd: root });
  const drive = ".pmaster/evidence/f/20261215-000100-drive";
  write(root, ".pmaster/evidence/f/20261215-000000-000-abcd/result.json", "{}\n");
  write(root, `${drive}/api/result.json`, "{}\n"); // an API step named "result" in a drive folder
  const ctx = { root, cwd: root, cfg: {} };
  for (const c of [
    "cp -r /tmp/fake .pmaster/evidence/f/29991231-zz", "cp -r /tmp/fake .pmaster/evidence/f/", "cp -r /tmp/fake .pmaster/evidence/",
    "mkdir -p .pmaster/evidence/f/zz && cp /tmp/fake/result.json .pmaster/evidence/f/zz/", "ln -s /tmp/fake .pmaster/evidence/f/29991231-zz",
    "tar -xf x.tar -C .pmaster/evidence/f", "unzip x.zip -d .pmaster/evidence/f", "rsync -a /tmp/fake/ .pmaster/evidence/f/zz/", "mv /tmp/fake .pmaster/evidence/f/zz",
    "echo '{}' > .pmaster/evidence/f/zz/result.json",
  ]) assert.ok(checkBash(c, ctx), c);
  assert.ok(decide({ tool_name: "Write", tool_input: { file_path: path.join(root, ".pmaster/evidence/f/zz/result.json"), content: "{}" } }, ctx), "Write a new run");
  for (const c of [`mkdir -p ${drive}/screenshots`, `cp shot.png ${drive}/screenshots/`, `curl -s x > ${drive}/api/a.json`, `rm -r ${drive}`, "ls .pmaster/evidence/f"]) assert.equal(checkBash(c, ctx), null, c);
});

test("evidence-guarded: a symlink does not open a protected place (through a drive folder, from elsewhere, or to .pmaster/state)", () => {
  const root = mkdtempSync(path.join(tmpdir(), "records-guard-"));
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t && git commit -q --allow-empty -m init"], { cwd: root });
  const run = ".pmaster/evidence/f/20261215-000000-000-abcd";
  const drive = ".pmaster/evidence/f/20261215-000100-drive";
  write(root, `${run}/result.json`, "{}\n");
  mkdirSync(path.join(root, drive), { recursive: true });
  mkdirSync(path.join(root, ".pmaster/state"), { recursive: true });
  symlinkSync("..", path.join(root, drive, "up"));
  symlinkSync(".pmaster/evidence/f", path.join(root, "ev"));
  symlinkSync(".pmaster/state", path.join(root, "st"));
  const ctx = { root, cwd: root, cfg: {} };
  for (const c of [`cp -r /tmp/fake ${drive}/up/29991231-235959-999-abcd`, `echo '{}' > ${drive}/up/20261215-000000-000-abcd/result.json`,
    "cp -r /tmp/fake ev/29991231-235959-999-abcd", "echo '{}' > st/attempts.json"]) assert.ok(checkBash(c, ctx), c);
  assert.ok(decide({ tool_name: "Write", tool_input: { file_path: path.join(root, drive, "up/29991231-235959-999-abcd/result.json"), content: "{}" } }, ctx), "Write through the link");
  assert.equal(checkBash(`cp shot.png ${drive}/screenshots.png`, ctx), null, "the drive folder itself stays writable");
});

test("documents-guide: docs/documents.md in three languages lists pmaster's files and check-docs keeps it complete", () => {
  const checkDocs = (root) => spawnSync(process.execPath, [path.join(scripts, "check-docs.mjs"), root], { encoding: "utf8" });
  const own = checkDocs(repo);
  assert.equal(own.status, 0, own.stderr);
  for (const f of ["documents.md", "documents.ko.md", "documents.zh.md"]) {
    const text = readFileSync(path.join(repo, "docs", f), "utf8");
    for (const name of ["mistakes.jsonl", "red.json", "stop-hook.json", "evidence", "intent.md", "acceptance.json", "progress.md", "AGENTS.md", "workflow.config.json"]) assert.match(text, new RegExp(name.replace(".", "\\.")), `${f}: ${name}`);
  }
  for (const [f, link] of [["how-it-works.md", "documents.md"], ["how-it-works.ko.md", "documents.ko.md"], ["how-it-works.zh.md", "documents.zh.md"]]) {
    assert.match(readFileSync(path.join(repo, "docs", f), "utf8"), new RegExp(`\\]\\(${link.replace(/\./g, "\\.")}\\)`), f);
  }
  // A state file named in scripts but missing from the guide fails check-docs.
  const root = docsProject();
  write(root, "scripts/lib/a.mjs", 'const f = path.join(root, ".pmaster", "state", "red.json");\nconst g = ".pmaster/mistakes.jsonl";\n');
  write(root, "docs/documents.md", "# Documents\n<!-- pmaster:documents -->\n\n| What | Where |\n|---|---|\n| red record | `.pmaster/state/red.json` |\n| mistakes | `.pmaster/mistakes.jsonl` |\n");
  const ok = checkDocs(root);
  assert.equal(ok.status, 0, ok.stderr);
  write(root, "docs/documents.md", "# Documents\n<!-- pmaster:documents -->\n\n| What | Where |\n|---|---|\n| mistakes | `.pmaster/mistakes.jsonl` |\n");
  const r = checkDocs(root);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /red\.json/);
  write(root, "docs/documents.md", "# Documents\n<!-- pmaster:documents -->\n\nThe red.json file is described elsewhere.\n\n| What | Where |\n|---|---|\n| mistakes | `.pmaster/mistakes.jsonl` |\n");
  assert.equal(checkDocs(root).status, 1, "a bare name elsewhere in the guide is not a row for .pmaster/state/red.json");
  // A project's own docs/documents.md (no pmaster mark) is not checked.
  write(root, "docs/documents.md", "# Our documents\n");
  const theirs = checkDocs(root);
  assert.equal(theirs.status, 0, theirs.stderr);
  // New projects get the guide in English and in their docs language.
  const fixture = JSON.parse(readFileSync(path.join(scripts, "test", "fixtures", "pmx-init", "default.answers.json"), "utf8"));
  const ko = planFiles(normalize({ ...fixture, docsLanguage: "ko" }).answers);
  assert.ok(ko.has("docs/documents.md") && ko.has("docs/documents.ko.md"));
  assert.ok(!ko.has("docs/documents.zh.md"));
});
