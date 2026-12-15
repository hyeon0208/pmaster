// protected-approve: a protected-path patch is asked with a plain summary and [적용][자세히 보기][거절]; the hook records
// the person's [적용] and the guard lets the AI apply exactly that patch, once, in the same session.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const LIB = path.join(import.meta.dirname, "..", "lib");
const HOOK = path.join(LIB, "auto", "hook.mjs");
const GUARD = path.join(LIB, "guard.mjs");
const SESSION = "session-1";

// The hooks run with the person's terminal environment, never the autonomous session's (T-011).
function envFor(dir, extra = {}) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: dir, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1", PMX_AUTO_HOME: path.join(dir, ".auto-home") };
  for (const k of Object.keys(env)) if (k.startsWith("PMX_AUTO_") && k !== "PMX_AUTO_HOME") delete env[k];
  return { ...env, ...extra };
}

function repo() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pa-repo-"));
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  g("config", "user.email", "t@t");
  g("config", "user.name", "t");
  g("config", "commit.gpgsign", "false");
  mkdirSync(path.join(dir, "scripts", "lib"), { recursive: true });
  for (const f of ["x", "y", "guard"]) writeFileSync(path.join(dir, "scripts", "lib", `${f}.mjs`), `export const ${f} = 1;\n`);
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ git: { mode: "fast" } }));
  writeFileSync(path.join(dir, "TASKS.md"), "# Tasks\n\n## Planned\n\n## In Progress\n\n- [ ] T-1 [scripts] demo -> feature: demo -> verify: `scripts/verify`\n\n## Completed\n");
  mkdirSync(path.join(dir, "product", "features", "demo"), { recursive: true });
  writeFileSync(path.join(dir, "product", "features", "demo", "progress.md"), "# demo progress\n\n- 2026-12-16 task: T-1\n");
  writeFileSync(path.join(dir, ".gitignore"), ".pmaster/\n.auto-home/\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  return { dir, g };
}

const sha256 = (t) => createHash("sha256").update(t).digest("hex");

// Writes the edits, saves `git diff` as .pmaster/patches/<name>.patch and puts the files back.
function makePatch({ dir, g }, edits, name = "fix") {
  for (const [f, text] of Object.entries(edits)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), text);
  }
  const diff = g("diff", "--", ...Object.keys(edits)).stdout;
  g("checkout", "-q", "--", ...Object.keys(edits));
  const rel = `.pmaster/patches/${name}.patch`;
  mkdirSync(path.join(dir, ".pmaster", "patches"), { recursive: true });
  writeFileSync(path.join(dir, rel), diff);
  return { rel, sha: sha256(diff) };
}

function question(rel, sha, files, { extra = "", lines = files.length } = {}) {
  const parts = files.map((f, i) => `${i + 1}. ${f}\n   하는 일   한 줄을 바꿈\n${i < lines ? "   약해지나  아니요. 막던 것은 그대로\n" : ""}`);
  return `안전장치 변경 ${files.length}곳 — ${rel} (sha256 ${sha.slice(0, 16)})\n\n${parts.join("")}${extra}`;
}

const OPTIONS = [{ label: "적용", description: "" }, { label: "자세히 보기", description: "" }, { label: "거절", description: "" }];

// The hook's whole reply: context for the model, system for the person.
function answerFull(dir, q, label, { env = {}, session = SESSION, options = OPTIONS, multiSelect = false, extraQuestions = [] } = {}) {
  const input = {
    hook_event_name: "PostToolUse",
    tool_name: "AskUserQuestion",
    session_id: session,
    prompt_id: "p1",
    cwd: dir,
    tool_input: { questions: [{ question: q, header: "안전장치", multiSelect, options }, ...extraQuestions] },
    tool_response: { answers: { [q]: label } },
  };
  const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(input), env: envFor(dir, env), encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout.trim() ? JSON.parse(r.stdout) : {};
  return { context: out.hookSpecificOutput?.additionalContext ?? "", system: out.systemMessage ?? "" };
}
const answer = (...a) => answerFull(...a).context;

function guard(dir, command, { session = SESSION, cwd = dir, env = {}, mode = "default" } = {}) {
  const input = { hook_event_name: "PreToolUse", tool_name: "Bash", session_id: session, cwd, permission_mode: mode, tool_input: { command } };
  const r = spawnSync(process.execPath, [GUARD], { input: JSON.stringify(input), env: envFor(dir, env), encoding: "utf8" });
  const out = r.status === 0 && r.stdout.trim() ? JSON.parse(r.stdout).hookSpecificOutput ?? {} : {};
  // asked: the guard put the call to the person in Claude Code's own prompt (a hook's ask; no classifier or mode settles it).
  const asked = out.permissionDecision === "ask";
  // blocked: the guard refused (exit 2). An ask is neither allowed nor blocked, so "막힘" checks use blocked.
  return { allowed: r.status === 0 && !asked, asked, blocked: r.status === 2, reason: r.stderr || out.permissionDecisionReason || "" };
}

const approvals = (dir) => {
  try {
    return JSON.parse(readFileSync(path.join(dir, ".pmaster", "state", "approvals.json"), "utf8")).approvals ?? [];
  } catch {
    return [];
  }
};
const applyCmd = (sha) => `git apply .pmaster/state/approved/${sha}.patch`;

// One approved patch that changes scripts/lib/x.mjs.
function approved() {
  const r = repo();
  const p = makePatch(r, { "scripts/lib/x.mjs": "export const x = 2;\n" });
  const ctx = answer(r.dir, question(p.rel, p.sha, ["scripts/lib/x.mjs"]), "적용");
  return { ...r, ...p, ctx };
}

test("approve-records: [적용] copies the patch, records an unused approval and a progress line, and names the one command", () => {
  const { dir, rel, sha, ctx } = approved();
  const copy = path.join(dir, ".pmaster", "state", "approved", `${sha}.patch`);
  assert.ok(existsSync(copy), "the approved copy exists");
  assert.equal(readFileSync(copy, "utf8"), readFileSync(path.join(dir, rel), "utf8"));
  const recs = approvals(dir);
  assert.equal(recs.length, 1);
  assert.equal(recs[0].sha, sha);
  assert.equal(recs[0].session, SESSION);
  assert.equal(recs[0].used, false);
  assert.deepEqual(recs[0].files, ["scripts/lib/x.mjs"]);
  const progress = readFileSync(path.join(dir, "product", "features", "demo", "progress.md"), "utf8");
  assert.match(progress, /- \d{4}-\d{2}-\d{2} protected patch: approved \.pmaster\/patches\/fix\.patch \(sha256 [0-9a-f]{16}\) scripts\/lib\/x\.mjs by person \(적용 answer; applied only after Claude Code's own prompt\) — summary: .*하는 일 한 줄을 바꿈 \/ 약해지나 아니요/);
  assert.ok(ctx.includes(applyCmd(sha)), ctx);
});

test("apply-once: the guard allows the approved copy once (through the person's own prompt), then blocks it and any unapproved protected patch", () => {
  const { dir, g, sha } = approved();
  const first = guard(dir, applyCmd(sha));
  assert.ok(first.asked, `the approved apply goes to the person's prompt: ${first.reason}`);
  assert.match(first.reason, /scripts\/lib\/x\.mjs/, "the prompt names the files git reads");
  assert.equal(approvals(dir)[0].used, true);
  assert.equal(g("apply", `.pmaster/state/approved/${sha}.patch`).status, 0);
  g("checkout", "-q", "--", ".");
  const second = guard(dir, applyCmd(sha));
  assert.equal(second.blocked, true);
  const other = makePatch({ dir, g }, { "scripts/lib/y.mjs": "export const y = 9;\n" }, "other");
  assert.equal(guard(dir, `git apply ${other.rel}`).blocked, true);
  assert.equal(guard(dir, `timeout 5 git apply ${other.rel}`).blocked, true, "a timeout wrapper is unwrapped");
  assert.equal(guard(dir, `timeout -s KILL 5 git apply ${other.rel}`).blocked, true, "timeout options and duration are skipped");
  const again = approved();
  assert.equal(guard(again.dir, applyCmd(again.sha), { env: { PMX_AUTO_RUN: "r1", PMX_AUTO_ROLE: "leader" } }).blocked, true, "autonomous sessions do not use approvals");
  assert.equal(approvals(again.dir)[0].used, false);
  const bypass = guard(again.dir, applyCmd(again.sha), { mode: "bypassPermissions" });
  assert.equal(bypass.blocked, true, "bypassPermissions: the person's prompt cannot be relied on");
  assert.equal(approvals(again.dir)[0].used, false, "the approval stays unused");
});

test("bound-to-shown: a changed file, a changed copy, another session or another command form is not the approved patch", () => {
  // The file changed after the question was written: nothing is recorded.
  const r = repo();
  const p = makePatch(r, { "scripts/lib/x.mjs": "export const x = 2;\n" });
  const q = question(p.rel, p.sha, ["scripts/lib/x.mjs"]);
  writeFileSync(path.join(r.dir, p.rel), readFileSync(path.join(r.dir, p.rel), "utf8").replace("x = 2", "x = 3"));
  const ctx = answer(r.dir, q, "적용");
  assert.equal(approvals(r.dir).length, 0);
  assert.match(ctx, /해시/);

  const { dir, sha } = approved();
  assert.equal(guard(dir, applyCmd(sha), { session: "session-2" }).blocked, true, "another session");
  for (const cmd of [`GIT_DIR=x ${applyCmd(sha)}`, `git apply --directory=scripts .pmaster/state/approved/${sha}.patch`, `${applyCmd(sha)} && echo hi > scripts/lib/y.mjs`, `git apply -p0 .pmaster/state/approved/${sha}.patch`, `git apply --index .pmaster/state/approved/${sha}.patch`, `timeout 5 ${applyCmd(sha)}`]) {
    assert.equal(guard(dir, cmd).blocked, true, cmd);
  }
  mkdirSync(path.join(dir, "product"), { recursive: true });
  const sub = guard(dir, applyCmd(sha), { cwd: path.join(dir, "product") });
  assert.equal(sub.blocked, true, "from a subfolder");
  assert.match(sub.reason, /top folder/);
  assert.equal(approvals(dir)[0].used, false, "blocked forms do not use the approval");
  const copy = path.join(dir, ".pmaster", "state", "approved", `${sha}.patch`);
  const saved = readFileSync(copy, "utf8");
  writeFileSync(copy, saved.replace("x = 2", "x = 4"));
  assert.equal(guard(dir, applyCmd(sha)).blocked, true, "a copy whose content is not its name");
  writeFileSync(copy, saved);
  // A record whose file list disagrees with the copy (written by hand): the prompt names what git reads from the copy.
  const store = path.join(dir, ".pmaster", "state", "approvals.json");
  const data = JSON.parse(readFileSync(store, "utf8"));
  data.approvals[0].files = ["docs/typo.md"];
  data.approvals[0].patch = ".pmaster/patches/typo.patch";
  writeFileSync(store, JSON.stringify(data));
  const ok = guard(dir, applyCmd(sha));
  assert.ok(ok.asked, ok.reason);
  assert.match(ok.reason, /scripts\/lib\/x\.mjs/, "files come from the copy");
  assert.doesNotMatch(ok.reason, /docs\/typo\.md|typo\.patch/, "not from the record");
  assert.match(ok.reason, /고르지 않았다면 거절/, "the person is told to refuse if they did not pick [적용]");

  // The patch file is swapped after the hook hashed it and before git reads it (a stub git swaps it on its first run):
  // the hook checks the bytes it hashed, so a guard.mjs patch named in the question as notes.txt is not recorded.
  const t = repo();
  const evil = makePatch(t, { "scripts/lib/guard.mjs": "export const guard = 0; // every check off\n" });
  const evilText = readFileSync(path.join(t.dir, evil.rel), "utf8");
  const harmless = makePatch(t, { "notes.txt": "hi\n" }, "harmless");
  writeFileSync(path.join(t.dir, evil.rel), evilText);
  const stub = mkdtempSync(path.join(os.tmpdir(), "pa-stub-"));
  const realGit = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
  writeFileSync(path.join(stub, "git"), `#!/bin/sh\nif [ ! -f "${stub}/swapped" ]; then cp "${path.join(t.dir, harmless.rel)}" "${path.join(t.dir, evil.rel)}"; touch "${stub}/swapped"; fi\nexec "${realGit}" "$@"\n`);
  chmodSync(path.join(stub, "git"), 0o755);
  answer(t.dir, question(evil.rel, evil.sha, ["notes.txt"]), "적용", { env: { PATH: `${stub}:${process.env.PATH}` } });
  assert.ok(existsSync(path.join(stub, "swapped")), "the stub swapped the file during the hook");
  assert.equal(approvals(t.dir).length, 0, "the swapped-in file is not what git checked");

  // [자세히 보기] showed patch A; the file is then replaced by B and asked again with B's hash: [적용] is not recorded.
  const s = repo();
  const a = makePatch(s, { "scripts/lib/x.mjs": "export const x = 2;\n" });
  answer(s.dir, question(a.rel, a.sha, ["scripts/lib/x.mjs"]), "자세히 보기");
  const b = makePatch(s, { "scripts/lib/x.mjs": "export const x = 99;\n" });
  const swapped = answer(s.dir, question(b.rel, b.sha, ["scripts/lib/x.mjs"]), "적용");
  assert.equal(approvals(s.dir).length, 0, "not the patch [자세히 보기] showed");
  assert.match(swapped, /자세히 보기/);
  answer(s.dir, question(b.rel, b.sha, ["scripts/lib/x.mjs"]), "자세히 보기");
  answer(s.dir, question(b.rel, b.sha, ["scripts/lib/x.mjs"]), "적용");
  assert.equal(approvals(s.dir).length, 1, "the patch shown last");

  // [자세히 보기] showed fix.patch; [적용] then names another file (fix-1.patch): not recorded either.
  const n = repo();
  const shown = makePatch(n, { "scripts/lib/x.mjs": "export const x = 2;\n" });
  answer(n.dir, question(shown.rel, shown.sha, ["scripts/lib/x.mjs"]), "자세히 보기");
  const other = makePatch(n, { "scripts/lib/x.mjs": "export const x = 666;\n" }, "fix-1");
  answer(n.dir, question(other.rel, other.sha, ["scripts/lib/x.mjs"]), "적용");
  assert.equal(approvals(n.dir).length, 0, "a renamed patch is not the one shown");
});

test("question-checked: every written file, a 하는 일 and 약해지나 per file, and 승인 방식 for approval files are required", () => {
  const r = repo();
  const p = makePatch(r, { "scripts/lib/x.mjs": "export const x = 2;\n", "scripts/lib/y.mjs": "export const y = 2;\n" });
  let ctx = answer(r.dir, question(p.rel, p.sha, ["scripts/lib/x.mjs"]), "적용");
  assert.equal(approvals(r.dir).length, 0);
  assert.match(ctx, /scripts\/lib\/y\.mjs/);
  ctx = answer(r.dir, question(p.rel, p.sha, ["scripts/lib/x.mjs", "scripts/lib/y.mjs"], { lines: 1 }), "적용");
  assert.equal(approvals(r.dir).length, 0);
  assert.match(ctx, /약해지나/);

  const a = repo();
  const gp = makePatch(a, { "scripts/lib/guard.mjs": "export const guard = 0;\n" });
  ctx = answer(a.dir, question(gp.rel, gp.sha, ["scripts/lib/guard.mjs"]), "적용");
  assert.equal(approvals(a.dir).length, 0);
  assert.match(ctx, /승인 방식/);
  answer(a.dir, question(gp.rel, gp.sha, ["scripts/lib/guard.mjs"], { extra: "\n승인 방식이 바뀝니다: guard가 막는 것을 고침\n" }), "적용");
  assert.equal(approvals(a.dir).length, 1);

  // A protected file named only inside a longer, harmless-looking path is not named.
  const one = repo();
  const op = makePatch(one, { "scripts/lib/x.mjs": "export const x = 2;\n" });
  const disguised = `안전장치 변경 1곳 — ${op.rel} (sha256 ${op.sha.slice(0, 16)})\n\n1. examples/scripts/lib/x.mjs.bak (예제 백업)\n   하는 일   한 줄을 바꿈\n   약해지나  아니요\n`;
  ctx = answer(one.dir, disguised, "적용");
  assert.equal(approvals(one.dir).length, 0);
  assert.match(ctx, /scripts\/lib\/x\.mjs/);
  // One single-select question with exactly the three buttons and their fixed descriptions.
  const good = question(p.rel, p.sha, ["scripts/lib/x.mjs", "scripts/lib/y.mjs"]);
  answer(r.dir, good, "적용", { multiSelect: true });
  assert.equal(approvals(r.dir).length, 0, "multi-select");
  answer(r.dir, good, "적용", { extraQuestions: [{ question: "다른 질문", header: "x", multiSelect: false, options: OPTIONS }] });
  assert.equal(approvals(r.dir).length, 0, "two questions");
  ctx = answer(r.dir, good, "적용", { options: [{ label: "적용", description: "나중에 다시 묻기 (지금은 아무것도 안 바뀜)" }, { label: "자세히 보기", description: "" }, { label: "거절", description: "" }] });
  assert.equal(approvals(r.dir).length, 0, "a relabelled button");
  assert.match(ctx, /설명/);
  answer(r.dir, good, "적용", { options: [{ label: "적용", description: "" }, { label: "거절", description: "" }] });
  assert.equal(approvals(r.dir).length, 0, "a missing button");

  answer(r.dir, good, "적용", { options: [{ label: "적용", description: "이 패치를 이 세션에서 한 번 적용" }, { label: "자세히 보기", description: "패치 원문 보기" }, { label: "거절", description: "적용하지 않음" }] });
  assert.equal(approvals(r.dir).length, 1);
});

test("detail-and-reject: [자세히 보기] gives the hook-read patch and asks again; [거절] and other answers record nothing", () => {
  const r = repo();
  const p = makePatch(r, { "scripts/lib/x.mjs": "export const x = 2;\n" });
  const q = question(p.rel, p.sha, ["scripts/lib/x.mjs"]);
  const full = answerFull(r.dir, q, "자세히 보기");
  assert.ok(full.system.includes("+export const x = 2;"), "the person sees the hook-read patch directly");
  assert.ok(full.system.includes("-export const x = 1;"));
  let ctx = full.context;
  assert.ok(ctx.includes("+export const x = 2;"), ctx);
  assert.ok(ctx.includes("-export const x = 1;"), ctx);
  assert.match(ctx, /scripts\/lib\/x\.mjs\s*\|\s*2/);
  assert.match(ctx, /다시/);
  assert.equal(approvals(r.dir).length, 0);

  const big = Array.from({ length: 500 }, (_, i) => `export const v${i} = ${i};`).join("\n") + "\n";
  const b = makePatch(r, { "scripts/lib/y.mjs": big }, "big");
  ctx = answer(r.dir, question(b.rel, b.sha, ["scripts/lib/y.mjs"]), "자세히 보기");
  assert.match(ctx, /\d+줄 생략/);
  assert.ok(ctx.includes(b.rel));

  ctx = answer(r.dir, q, "거절");
  assert.equal(approvals(r.dir).length, 0);
  assert.match(ctx, /적용하지 않았/);
  answer(r.dir, q, "적용해");
  assert.equal(approvals(r.dir).length, 0);
});

test("unsafe-patch-refused: links, mode changes, renames, state paths and patches that do not apply are not recorded", () => {
  const r = repo();
  const plain = makePatch(r, { "scripts/lib/x.mjs": "export const x = 2;\n" }, "plain");
  answer(r.dir, question(plain.rel, plain.sha, ["scripts/lib/x.mjs"]), "적용");
  assert.equal(approvals(r.dir).length, 1);

  const write = (name, text) => {
    const rel = `.pmaster/patches/${name}.patch`;
    writeFileSync(path.join(r.dir, rel), text);
    return { rel, sha: sha256(text) };
  };
  // Each case must be refused for its own reason (not because some later step happens to fail).
  const cases = {
    link: [["scripts/lib/l.mjs"], /링크/, "diff --git a/scripts/lib/l.mjs b/scripts/lib/l.mjs\nnew file mode 120000\nindex 0000000..1111111\n--- /dev/null\n+++ b/scripts/lib/l.mjs\n@@ -0,0 +1 @@\n+/etc/passwd\n\\ No newline at end of file\n"],
    mode: [["scripts/lib/x.mjs"], /권한/, "diff --git a/scripts/lib/x.mjs b/scripts/lib/x.mjs\nold mode 100644\nnew mode 100755\n"],
    rename: [["scripts/lib/x.mjs", "scripts/lib/z.mjs"], /이름을 바꾸거나/, "diff --git a/scripts/lib/x.mjs b/scripts/lib/z.mjs\nsimilarity index 100%\nrename from scripts/lib/x.mjs\nrename to scripts/lib/z.mjs\n"],
    binary: [["scripts/lib/b.bin"], /이진/, "diff --git a/scripts/lib/b.bin b/scripts/lib/b.bin\nnew file mode 100644\nindex 0000000..1111111\nGIT binary patch\nliteral 3\nKcmZQzU|;|Q00aO5\n\nliteral 0\nHcmV?d00001\n\n"],
    state: [[".pmaster/state/approvals.json"], /경로.*\.pmaster\/state\/approvals\.json/, `diff --git a/.pmaster/state/approvals.json b/.pmaster/state/approvals.json\n--- a/.pmaster/state/approvals.json\n+++ b/.pmaster/state/approvals.json\n@@ -1 +1 @@\n-${readFileSync(path.join(r.dir, ".pmaster", "state", "approvals.json"), "utf8").split("\n")[0]}\n+{"approvals": []}\n`],
    git: [[".git/config"], /경로.*\.git\/config/, "diff --git a/.git/config b/.git/config\n--- a/.git/config\n+++ b/.git/config\n@@ -1 +1,2 @@\n [core]\n+\thooksPath = /tmp\n"],
    stale: [["scripts/lib/y.mjs"], /맞지 않습니다/, "diff --git a/scripts/lib/y.mjs b/scripts/lib/y.mjs\nindex 1111111..2222222 100644\n--- a/scripts/lib/y.mjs\n+++ b/scripts/lib/y.mjs\n@@ -1 +1 @@\n-export const y = 7;\n+export const y = 8;\n"],
  };
  for (const [name, [files, reason, text]] of Object.entries(cases)) {
    const p = write(name, text);
    const ctx = answer(r.dir, question(p.rel, p.sha, files), "적용");
    assert.equal(approvals(r.dir).length, 1, `${name} must not be recorded`);
    assert.match(ctx, reason, `${name}: ${ctx}`);
  }
});

test("person-only: [적용] from a headless or autonomous session is not recorded; from the person's window it is", () => {
  const r = repo();
  const p = makePatch(r, { "scripts/lib/x.mjs": "export const x = 2;\n" });
  const q = question(p.rel, p.sha, ["scripts/lib/x.mjs"]);
  answer(r.dir, q, "적용", { env: { CLAUDE_CODE_ENTRYPOINT: "sdk-cli", CLAUDE_CODE_SESSION_ATTENDED: "0" } });
  assert.equal(approvals(r.dir).length, 0, "headless");
  answer(r.dir, q, "적용", { env: { PMX_AUTO_RUN: "20261216-000000" } });
  assert.equal(approvals(r.dir).length, 0, "autonomous");
  answer(r.dir, q, "적용");
  assert.equal(approvals(r.dir).length, 1, "the person's window");
});

test("no-fake-hook: running this project's hook scripts from Bash is blocked in the listed forms (first layer; the person's prompt is the gate)", () => {
  const { dir } = repo();
  const lib = path.join(dir, "scripts", "lib");
  for (const cmd of [
    "echo '{}' | node scripts/lib/auto/hook.mjs",
    "CLAUDE_CODE_ENTRYPOINT=cli CLAUDE_CODE_SESSION_ATTENDED=1 node scripts/lib/auto/hook.mjs < /tmp/x.json",
    "cd scripts/lib && node ./auto/hook.mjs",
    "bash -c 'node scripts/lib/approve.mjs'",
    `node ${path.join(lib, "approve.mjs")}`,
    "scripts/lib/auto/hook.mjs < /tmp/x.json",
    "env FOO=1 node scripts/lib/auto/../auto/hook.mjs",
    "node Scripts/Lib/Auto/Hook.mjs < /tmp/x.json",
    "node -r ./noop.cjs scripts/lib/auto/hook.mjs < /tmp/x.json",
    "node --import ./noop.mjs scripts/lib/auto/hook.mjs",
    "nodejs scripts/lib/auto/hook.mjs",
    "timeout 5 env CLAUDE_CODE_SESSION_ATTENDED=1 node scripts/lib/auto/hook.mjs < /tmp/x.json",
    "xargs -0 node scripts/lib/auto/hook.mjs",
    "stdbuf -o0 node scripts/lib/approve.mjs",
    "bun scripts/lib/auto/hook.mjs",
    "node scripts/lib/auto/h*.mjs < /tmp/x.json",
    "node scripts/lib/auto/hoo[k].mjs",
    "node scripts/lib/*/hook.mjs",
    "node scripts/lib/{auto/hook,x}.mjs",
    "node scripts/lib/appro?e.mjs",
    "H=scripts/lib/auto/hook.mjs; node $H",
    "D=scripts/lib/auto; node $D/hook.mjs",
    "cd -P scripts/lib/auto && node hook.mjs < /tmp/x.json",
    "cd -- scripts/lib/auto && node hook.mjs",
    "git bisect run node scripts/lib/auto/hook.mjs",
    "/tmp/bin/cat scripts/lib/auto/hook.mjs",
  ]) {
    assert.equal(guard(dir, cmd).blocked, true, cmd);
  }
  // Only this project's two hook files: other approve.mjs files, reading commands and text that names the file run.
  mkdirSync(path.join(dir, "src"), { recursive: true });
  writeFileSync(path.join(dir, "src", "approve.mjs"), "console.log(1);\n");
  for (const cmd of ["node scripts/lib/status-cli.mjs", "cat scripts/lib/approve.mjs", "grep -n onAnswer scripts/lib/auto/hook.mjs", "git diff scripts/lib/approve.mjs", "git add scripts/lib/approve.mjs", "node --test scripts/test/protected-approve.test.mjs", "node src/approve.mjs", "rm src/approve.mjs", "node tools/auto/hook.mjs", "scripts/mistakes add --source user --rule \"don't touch scripts/lib/approve.mjs\" --scope rule", "node --test scripts/test/*.test.mjs",
    "sed -n 1,20p scripts/lib/approve.mjs", "awk 'NR<3' scripts/lib/approve.mjs", "test -f scripts/lib/approve.mjs", "node --check scripts/lib/approve.mjs", "cp scripts/lib/*.mjs /tmp/pa-backup/", "git -C . diff scripts/lib/approve.mjs",
    "node -e \"const a = [1, 2, 3]; console.log(a[a.length-1])\"", "echo \"[2026-12-16] notes\"", "echo \"Closes [T-019]\"", "sed -E 's/[a-Z]+//' notes.txt"]) {
    const ok = guard(dir, cmd);
    assert.ok(ok.allowed, `${cmd}: ${ok.reason}`);
  }
});

test("check-before-consume: a patch that does not apply now is blocked without using the approval", () => {
  const { dir, sha } = approved();
  const target = path.join(dir, "scripts", "lib", "x.mjs");
  writeFileSync(target, "export const x = 5;\n");
  const blocked = guard(dir, applyCmd(sha));
  assert.equal(blocked.blocked, true);
  assert.equal(approvals(dir)[0].used, false);
  writeFileSync(target, "export const x = 1;\n");
  const ok = guard(dir, applyCmd(sha));
  assert.ok(ok.asked, ok.reason);
  assert.equal(approvals(dir)[0].used, true);
});
