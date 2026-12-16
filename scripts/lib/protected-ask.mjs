// protected-approve (T-009): a protected source file edited with Edit, Write or MultiEdit is put to Claude Code's own
// permission prompt (PreToolUse "ask"), which shows the exact change; a person answers it. No approval record is kept:
// the only approval is the person's answer in that prompt, so nothing the agent can write or run changes the verdict.
// Everything else that writes protected paths stays blocked by the guard. Why: docs/adr/0007.
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { attended } from "./auto/hook.mjs";

export const ASK_TOOLS = new Set(["Edit", "Write", "MultiEdit"]);
// Modes where a person answers the prompt, and only in an attended terminal session (attended(): a headless, SDK or
// --permission-prompt-tool session may have a program answer it). bypassPermissions: the docs do not say what a hook's ask does there;
// dontAsk turns an ask into a denial; plan does not change files; acceptEdits: the docs do not say a hook's ask shows
// the prompt there (blocked until a person confirms it, T-023). A missing or unknown mode is blocked too.
export const ASK_MODES = new Set(["default", "auto"]);
// Git internals and check state are never asked about: the person reviews source, not state.
const NEVER_ASK = [/^\.git(\/|$)/, /(^|\/)\.pmaster\/state(\/|$)/];
// The checks themselves: changing these can turn a check off, so the prompt says so.
const CORE = [
  /^scripts\/lib\/guard\.mjs$/,
  /^scripts\/lib\/protected-ask\.mjs$/,
  /(^|\/)\.claude\/settings(\.local)?\.json$/,
  /^scripts\/lib\/verify(\/|$)/,
  /^scripts\/lib\/audit(\/|$)/,
  /^scripts\/lib\/land\.mjs$/,
  /^scripts\/lib\/stop-hook\.mjs$/,
  /^scripts\/(verify|audit-run|land)$/,
  /(^|\/)\.githooks(\/|$)/,
  /^\.github(\/|$)/,
  /(^|\/)workflow\.(config|schema)\.json$/,
  /^scripts\/lib\/(git-config|docs-guard|plan-gate|prove-check|mistakes)\.mjs$/,
  /^scripts\/lib\/auto(\/|$)/,
  /^scripts\/check-/,
  /(^|\/)eslint\.config\.[cm]?js$/,
  /^\.claude\/agents(\/|$)/,
];
// Control characters and bidi controls could make the path in the prompt read as another file.
const HIDDEN_CHARS = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/;

const TEXT = {
  ko: {
    ask: (rel, isNew) => `안전장치 파일을 바꿉니다: ${rel}${isNew ? " (새 파일)" : ""}`,
    core: "⚠ 검사 장치 자체를 바꿉니다(guard·verify·land·hook·CI 등). 검사가 약해지는지 변경을 꼭 읽으세요.",
    end: "위 변경을 읽고 Yes = 적용, No = 거절 (pmaster guard, 승인 기록 없음)",
    mode: (m) => `사람이 답할 허락 창이 없는 모드라 안전장치 파일을 바꿀 수 없습니다(permission_mode: ${m ?? "없음"}). 패치를 만들어 사람에게 \`! git apply <패치>\`를 부탁하세요`,
    headless: `화면 없는 세션(SDK·-p 등)이라 사람이 허락 창에 답한다고 볼 수 없어 안전장치 파일을 바꿀 수 없습니다. 패치를 만들어 사람에게 \`! git apply <패치>\`를 부탁하세요`,
  },
  en: {
    ask: (rel, isNew) => `Changes a safety file: ${rel}${isNew ? " (new file)" : ""}`,
    core: "⚠ Changes the checks themselves (guard, verify, land, hooks, CI). Read the change for anything that weakens a check.",
    end: "Read the change above: Yes = apply, No = refuse (pmaster guard, no approval record)",
    mode: (m) => `no person can answer a permission prompt in this mode, so a safety file cannot be changed (permission_mode: ${m ?? "none"}). Make a patch and ask a person to run \`! git apply <patch>\``,
    headless: `this is not an attended terminal session (SDK, -p and the like), so no person is known to answer the prompt and a safety file cannot be changed. Make a patch and ask a person to run \`! git apply <patch>\``,
  },
  zh: {
    ask: (rel, isNew) => `修改安全装置文件：${rel}${isNew ? "（新文件）" : ""}`,
    core: "⚠ 修改检查装置本身（guard、verify、land、hook、CI）。请阅读变更，确认检查没有变弱。",
    end: "阅读上面的变更：Yes = 应用，No = 拒绝（pmaster guard，不保存批准记录）",
    mode: (m) => `此模式下没有人能回答许可窗口，无法修改安全装置文件（permission_mode: ${m ?? "无"}）。请生成补丁，请人运行 \`! git apply <补丁>\``,
    headless: `这不是有人值守的终端会话（SDK、-p 等），无法确认由人回答许可窗口，因此不能修改安全装置文件。请生成补丁，请人运行 \`! git apply <补丁>\``,
  },
};

const realish = (p) => {
  for (let dir = p, rest = ""; ; rest = path.join(path.basename(dir), rest), dir = path.dirname(dir)) {
    try {
      return path.join(realpathSync.native(dir), rest); // native: the real spelling on a case-insensitive disk
    } catch {
      if (dir === path.dirname(dir)) return p;
    }
  }
};

// Returns { ask } for an edit a person may approve in the prompt, or the reason the call stays blocked.
// `blocked` is the guard's own reason; `isAutoHome` says whether a path is in autonomous work's records.
export function askOrBlock({ name, file, root, mode, lang, autoRun, isProtectedRel, isEvidence, isAutoHome, blocked }) {
  if (!ASK_TOOLS.has(name) || autoRun || typeof file !== "string") return blocked;
  if (HIDDEN_CHARS.test(file) || !path.isAbsolute(file) || path.normalize(file) !== file) return blocked;
  const rel = path.relative(root, file);
  if (!rel || rel === ".." || rel.startsWith("../") || path.isAbsolute(rel)) return blocked;
  // The prompt shows `file`; the write must land on exactly that file, not through a link.
  if (realish(file) !== path.join(realish(root), rel)) return blocked;
  const low = rel.split(path.sep).join("/").toLowerCase();
  if (!isProtectedRel(low) || NEVER_ASK.some((re) => re.test(low)) || isEvidence(low) || isAutoHome(file)) return blocked;
  const t = TEXT[lang] ?? TEXT.en;
  if (!ASK_MODES.has(mode)) return `${blocked}; ${t.mode(mode)}`;
  if (!attended(process.env)) return `${blocked}; ${t.headless}`;
  const shown = rel.split(path.sep).join("/");
  const lines = [t.ask(shown, !existsSync(file))];
  if (CORE.some((re) => re.test(low))) lines.push(t.core);
  lines.push(t.end);
  return { ask: lines.join("\n") };
}
