// protected-approve, guard side (docs/topics/protected-approval.md): may the agent run
// `git apply .pmaster/state/approved/<sha256>.patch` now? Kept small: the guard runs on every tool call and fails closed.
// The answer for the exact approved command is { ask }: Claude Code puts it to the person in its own permission prompt.
// The prompt's text is computed here from the approved copy's bytes (files git reads, new executables), never taken from
// the record, which a `node -e` could have written. Per the Claude Code docs a hook's ask is not settled by the auto-mode
// classifier and is refused where nobody can be asked (`claude -p`); a PermissionRequest hook or a mod the person installed
// can still answer it, and what bypassPermissions does with it is not confirmed (T-018), so in that mode it is blocked.
// The hook side (recording the person's [적용]) is scripts/lib/approve.mjs.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { withLock, writeAtomic } from "./state-file.mjs";

export const APPROVED_DIR = ".pmaster/state/approved";
export const APPROVALS = ".pmaster/state/approvals.json";
export const APPLY_COMMAND = (sha) => `git apply ${APPROVED_DIR}/${sha}.patch`;
const APPLY = /^git apply (\.pmaster\/state\/approved\/([0-9a-f]{64})\.patch)$/;
// Any other command that applies an approved copy (options, wrappers, a second command, another folder).
const APPLY_LIKE = /\.pmaster\/state\/approved\//;
const APPLIES = /(^|[\s;&|(`])(git\b[^;&|]*\b(apply|am)\b|patch\b)/;

export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
export const real = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return null;
  }
};
export const firstLine = (s) => String(s ?? "").trim().split("\n")[0];
const git = (root, args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });

// What git reads from a patch file: the files it writes (both sides of a rename), whether any entry is binary
// ("-" counts) and the files it creates executable (`create mode 100755`).
export function patchFacts(root, file) {
  const r = git(root, ["apply", "--numstat", "--summary", "-z", file]);
  if (r.status !== 0) return { error: firstLine(r.stderr) || "git apply --numstat failed" };
  const files = [];
  const executables = [];
  let binary = false;
  const tokens = r.stdout.split("\0");
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    for (const m of t.matchAll(/^\s*create mode 100755 (.+)$/gm)) executables.push(m[1]);
    const m = t.match(/^(\S+)\t(\S+)\t([\s\S]*)$/);
    if (!m) continue;
    if (m[1] === "-" || m[2] === "-") binary = true;
    if (m[3]) files.push(m[3]);
    else files.push(tokens[++i], tokens[++i]);
  }
  return { files: [...new Set(files.filter(Boolean).map((f) => f.split("\n")[0]))], binary, executables: [...new Set(executables)] };
}

export function readApprovals(root) {
  try {
    const data = JSON.parse(readFileSync(path.join(root, APPROVALS), "utf8"));
    return { approvals: Array.isArray(data.approvals) ? data.approvals : [], shown: Array.isArray(data.shown) ? data.shown : [] };
  } catch {
    return { approvals: [], shown: [] };
  }
}

const KEEP_DAYS = 30;
// Records older than KEEP_DAYS go, with their copies; [자세히 보기] marks older than a day go.
function prune(root, data, now = Date.now()) {
  const old = (at, days) => now - Date.parse(at ?? 0) > days * 86_400_000;
  for (const a of data.approvals.filter((x) => old(x.usedAt ?? x.at, KEEP_DAYS))) {
    if (/^[0-9a-f]{64}$/.test(a.sha ?? "") && !data.approvals.some((x) => x !== a && x.sha === a.sha && !old(x.usedAt ?? x.at, KEEP_DAYS))) rmSync(path.join(root, APPROVED_DIR, `${a.sha}.patch`), { force: true });
  }
  data.approvals = data.approvals.filter((x) => !old(x.usedAt ?? x.at, KEEP_DAYS));
  data.shown = data.shown.filter((x) => !old(x.at, 1));
}

export function updateApprovals(root, fn) {
  const store = path.join(root, APPROVALS);
  return withLock(store, () => {
    const data = readApprovals(root);
    prune(root, data);
    const out = fn(data);
    if (out?.write !== false) writeAtomic(store, `${JSON.stringify(data, null, 2)}\n`);
    return out?.value;
  });
}

// git reads a private copy of the bytes that were hashed, not the path, which could change between the two reads.
function onBytes(buf, fn) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-apply-"));
  try {
    const file = path.join(dir, "patch");
    writeFileSync(file, buf);
    return fn(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// null: not about an approved copy (the usual checks decide). { ask }: exactly the approved command, from the project's
// top folder, for an unused approval of this session whose copy still has its content and applies now; the approval is
// used and the person confirms in Claude Code's prompt. { block }: everything else that applies an approved copy.
export function approvedApply(command, ctx, env = process.env) {
  if (env.PMX_AUTO_RUN) return null; // autonomous work never records approvals; its own rules decide
  const cmd = String(command ?? "").trim();
  const m = cmd.match(APPLY);
  if (!m) {
    if (APPLY_LIKE.test(cmd) && APPLIES.test(cmd)) return { block: `an approved patch is applied only by the exact command \`git apply ${APPROVED_DIR}/<sha256>.patch\`, alone, from the project's top folder (no options, wrappers or other commands)` };
    return null;
  }
  if (ctx.permissionMode === "bypassPermissions") return { block: "in bypassPermissions mode the person's confirmation cannot be relied on; a person applies the patch with `! git apply …`, or switch the permission mode and run it again (the approval stays unused)" };
  if (!ctx.root || real(ctx.cwd) !== real(ctx.root)) return { block: `run \`${cmd}\` from the project's top folder (${ctx.root}); the approval stays unused` };
  const file = path.join(ctx.root, m[1]);
  const dir = real(path.join(ctx.root, APPROVED_DIR));
  if (!dir || path.dirname(real(file) ?? "") !== dir) return { block: "there is no approved copy of this patch (ask the person with the 안전장치 변경 question)" };
  const buf = readFileSync(file);
  if (sha256(buf) !== m[2]) return { block: "the approved copy no longer has the content it was approved with" };
  if (!ctx.session) return { block: "the session is unknown, so its approval cannot be found" };
  const facts = onBytes(buf, (copy) => ({ ...patchFacts(ctx.root, copy), check: git(ctx.root, ["apply", "--check", copy]) }));
  if (facts.error) return { block: `git cannot read the approved patch (${facts.error})` };
  return updateApprovals(ctx.root, (data) => {
    const rec = data.approvals.find((a) => a.sha === m[2] && a.session === ctx.session && !a.used);
    if (!rec) return { write: false, value: { block: "no unused approval for this patch in this session; ask the person again with the 안전장치 변경 question ([적용])" } };
    if (facts.check.status !== 0) return { write: false, value: { block: `the approved patch does not apply to the working tree now (${firstLine(facts.check.stderr)}); the approval stays unused` } };
    rec.used = true;
    rec.usedAt = new Date().toISOString();
    const exec = facts.executables.length ? ` 새 실행 파일: ${facts.executables.join(", ")}.` : "";
    const summary = typeof rec.summary === "string" && rec.summary ? ` 기록된 요약(AI가 쓴 글): ${rec.summary.slice(0, 600)}` : "";
    return { value: { ask: `안전장치 변경 적용 확인. 기록에 따르면 이 대화에서 [적용]을 골랐습니다(기록은 증명이 아닙니다). 이 명령이 적용하는 패치: ${m[1]} (sha256 ${m[2].slice(0, 16)}). git이 이 패치에서 읽은 바뀌는 파일: ${facts.files.join(", ")}.${exec}${summary} 이 대화에서 이 패치에 [적용]을 고르지 않았다면 거절하세요.` } };
  });
}
