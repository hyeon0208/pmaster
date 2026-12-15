// protected-approve: a protected-path patch is asked with a plain summary and [적용][자세히 보기][거절]; the hook records
// the person's [적용] and the guard lets the AI apply exactly that patch, once, in the same session.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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

function answer(dir, q, label, { env = {}, session = SESSION } = {}) {
  const input = {
    hook_event_name: "PostToolUse",
    tool_name: "AskUserQuestion",
    session_id: session,
    prompt_id: "p1",
    cwd: dir,
    tool_input: { questions: [{ question: q, header: "안전장치", multiSelect: false, options: [{ label: "적용", description: "" }, { label: "자세히 보기", description: "" }, { label: "거절", description: "" }] }] },
    tool_response: { answers: { [q]: label } },
  };
  const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(input), env: envFor(dir, env), encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout.trim() ? JSON.parse(r.stdout) : {};
  return out.hookSpecificOutput?.additionalContext ?? "";
}

function guard(dir, command, { session = SESSION, cwd = dir } = {}) {
  const input = { hook_event_name: "PreToolUse", tool_name: "Bash", session_id: session, cwd, tool_input: { command } };
  const r = spawnSync(process.execPath, [GUARD], { input: JSON.stringify(input), env: envFor(dir), encoding: "utf8" });
  return { allowed: r.status === 0, reason: r.stderr };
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
  assert.match(progress, /- \d{4}-\d{2}-\d{2} protected patch: approved \.pmaster\/patches\/fix\.patch \(sha256 [0-9a-f]{16}\) scripts\/lib\/x\.mjs by person — 요약: .*하는 일 한 줄을 바꿈 \/ 약해지나 아니요/);
  assert.ok(ctx.includes(applyCmd(sha)), ctx);
});

test("apply-once: the guard allows the approved copy once, then blocks it and any unapproved protected patch", () => {
  const { dir, g, sha } = approved();
  const first = guard(dir, applyCmd(sha));
  assert.ok(first.allowed, first.reason);
  assert.equal(approvals(dir)[0].used, true);
  assert.equal(g("apply", `.pmaster/state/approved/${sha}.patch`).status, 0);
  g("checkout", "-q", "--", ".");
  const second = guard(dir, applyCmd(sha));
  assert.equal(second.allowed, false);
  const other = makePatch({ dir, g }, { "scripts/lib/y.mjs": "export const y = 9;\n" }, "other");
  assert.equal(guard(dir, `git apply ${other.rel}`).allowed, false);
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
  assert.equal(guard(dir, applyCmd(sha), { session: "session-2" }).allowed, false, "another session");
  for (const cmd of [`GIT_DIR=x ${applyCmd(sha)}`, `git apply --index .pmaster/state/approved/${sha}.patch`, `${applyCmd(sha)} && echo hi > scripts/lib/y.mjs`, `git apply --directory=.claude .pmaster/state/approved/${sha}.patch`]) {
    assert.equal(guard(dir, cmd).allowed, false, cmd);
  }
  assert.equal(approvals(dir)[0].used, false, "blocked forms do not use the approval");
  const copy = path.join(dir, ".pmaster", "state", "approved", `${sha}.patch`);
  const saved = readFileSync(copy, "utf8");
  writeFileSync(copy, saved.replace("x = 2", "x = 4"));
  assert.equal(guard(dir, applyCmd(sha)).allowed, false, "a copy whose content is not its name");
  writeFileSync(copy, saved);
  const ok = guard(dir, applyCmd(sha));
  assert.ok(ok.allowed, ok.reason);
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

  answer(r.dir, question(p.rel, p.sha, ["scripts/lib/x.mjs", "scripts/lib/y.mjs"]), "적용");
  assert.equal(approvals(r.dir).length, 1);
});

test("detail-and-reject: [자세히 보기] gives the hook-read patch and asks again; [거절] and other answers record nothing", () => {
  const r = repo();
  const p = makePatch(r, { "scripts/lib/x.mjs": "export const x = 2;\n" });
  const q = question(p.rel, p.sha, ["scripts/lib/x.mjs"]);
  let ctx = answer(r.dir, q, "자세히 보기");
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
  const cases = {
    link: [["scripts/lib/l.mjs"], "diff --git a/scripts/lib/l.mjs b/scripts/lib/l.mjs\nnew file mode 120000\nindex 0000000..1111111\n--- /dev/null\n+++ b/scripts/lib/l.mjs\n@@ -0,0 +1 @@\n+/etc/passwd\n\\ No newline at end of file\n"],
    mode: [["scripts/lib/x.mjs"], "diff --git a/scripts/lib/x.mjs b/scripts/lib/x.mjs\nold mode 100644\nnew mode 100755\n"],
    rename: [["scripts/lib/x.mjs", "scripts/lib/z.mjs"], "diff --git a/scripts/lib/x.mjs b/scripts/lib/z.mjs\nsimilarity index 100%\nrename from scripts/lib/x.mjs\nrename to scripts/lib/z.mjs\n"],
    state: [[".pmaster/state/approvals.json"], "diff --git a/.pmaster/state/approvals.json b/.pmaster/state/approvals.json\nnew file mode 100644\nindex 0000000..1111111\n--- /dev/null\n+++ b/.pmaster/state/approvals.json\n@@ -0,0 +1 @@\n+{}\n"],
    stale: [["scripts/lib/y.mjs"], "diff --git a/scripts/lib/y.mjs b/scripts/lib/y.mjs\nindex 1111111..2222222 100644\n--- a/scripts/lib/y.mjs\n+++ b/scripts/lib/y.mjs\n@@ -1 +1 @@\n-export const y = 7;\n+export const y = 8;\n"],
  };
  for (const [name, [files, text]] of Object.entries(cases)) {
    const p = write(name, text);
    const ctx = answer(r.dir, question(p.rel, p.sha, files), "적용");
    assert.equal(approvals(r.dir).length, 1, `${name} must not be recorded`);
    assert.ok(ctx.length > 0, `${name} gives a reason`);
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

test("no-fake-hook: running a hook script from Bash is blocked in any form", () => {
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
  ]) {
    assert.equal(guard(dir, cmd).allowed, false, cmd);
  }
  const ok = guard(dir, "node scripts/lib/status-cli.mjs");
  assert.ok(ok.allowed, ok.reason);
});

test("check-before-consume: a patch that does not apply now is blocked without using the approval", () => {
  const { dir, sha } = approved();
  const target = path.join(dir, "scripts", "lib", "x.mjs");
  writeFileSync(target, "export const x = 5;\n");
  const blocked = guard(dir, applyCmd(sha));
  assert.equal(blocked.allowed, false);
  assert.equal(approvals(dir)[0].used, false);
  writeFileSync(target, "export const x = 1;\n");
  const ok = guard(dir, applyCmd(sha));
  assert.ok(ok.allowed, ok.reason);
  assert.equal(approvals(dir)[0].used, true);
});
