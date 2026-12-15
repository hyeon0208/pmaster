// protected-approve, guard side (docs/topics/protected-approval.md): may the agent run
// `git apply .pmaster/state/approved/<sha256>.patch` now? Kept small: the guard runs on every tool call and fails closed.
// The answer for the exact approved command is { ask }: Claude Code puts it to the person in its own prompt (a hook's
// ask is never settled by a classifier or a bypass mode, and is refused where nobody can be asked), so a made-up [적용]
// record cannot apply anything by itself.
// The hook side (recording the person's [적용]) is scripts/lib/approve.mjs.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, rmSync } from "node:fs";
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
  if (!ctx.root || real(ctx.cwd) !== real(ctx.root)) return { block: `run \`${cmd}\` from the project's top folder (${ctx.root}); the approval stays unused` };
  const file = path.join(ctx.root, m[1]);
  const dir = real(path.join(ctx.root, APPROVED_DIR));
  if (!dir || path.dirname(real(file) ?? "") !== dir) return { block: "there is no approved copy of this patch (ask the person with the 안전장치 변경 question)" };
  if (sha256(readFileSync(file)) !== m[2]) return { block: "the approved copy no longer has the content it was approved with" };
  if (!ctx.session) return { block: "the session is unknown, so its approval cannot be found" };
  return updateApprovals(ctx.root, (data) => {
    const rec = data.approvals.find((a) => a.sha === m[2] && a.session === ctx.session && !a.used);
    if (!rec) return { write: false, value: { block: "no unused approval for this patch in this session; ask the person again with the 안전장치 변경 question ([적용])" } };
    const check = spawnSync("git", ["apply", "--check", file], { cwd: ctx.root, encoding: "utf8" });
    if (check.status !== 0) return { write: false, value: { block: `the approved patch does not apply to the working tree now (${firstLine(check.stderr)}); the approval stays unused` } };
    rec.used = true;
    rec.usedAt = new Date().toISOString();
    const exec = (rec.executables ?? []).length ? ` 새 실행 파일: ${rec.executables.join(", ")}.` : "";
    return { value: { ask: `안전장치 변경 적용 확인: [적용]으로 승인한 ${rec.patch} (sha256 ${m[2].slice(0, 16)})를 적용합니다. git이 읽은 바뀌는 파일: ${(rec.files ?? []).join(", ")}.${exec} 이 창에서 허락해야 적용됩니다.` } };
  });
}
