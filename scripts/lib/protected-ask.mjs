// protected-approve (T-009): a protected source file edited with Edit, Write or MultiEdit is put to Claude Code's own
// permission prompt (PreToolUse "ask"), which shows the exact change; a person answers it. No approval record is kept:
// the only approval is the person's answer in that prompt, so nothing the agent can write or run changes the verdict.
// Everything else that writes protected paths stays blocked by the guard. Why: docs/adr/0007.
import { existsSync } from "node:fs";
import path from "node:path";
import { attended } from "./auto/hook.mjs";
import { realish } from "./protected-paths.mjs";

export const ASK_TOOLS = new Set(["Edit", "Write", "MultiEdit"]);
// Modes where a person answers the prompt, and only in an attended terminal session (attended(): a headless, SDK or
// --permission-prompt-tool session may have a program answer it). bypassPermissions: the docs do not say what a hook's ask does there;
// dontAsk turns an ask into a denial; plan does not change files; acceptEdits: the docs do not say a hook's ask shows
// the prompt there (blocked until a person confirms it, T-023). A missing or unknown mode is blocked too.
export const ASK_MODES = new Set(["default", "auto"]);
// Which protected paths are asked about, and which get the ⚠ line, is the `ask` and `core` of their row in
// protected-paths.mjs; the guard passes that row in as `classify`.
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

// Returns { ask } for an edit a person may approve in the prompt, or the reason the call stays blocked.
// `blocked` is the guard's own reason; `classify` gives a relative path's row ({ ask, core } or null);
// `isAutoHome` says whether a path is in autonomous work's records.
export function askOrBlock({ name, file, root, mode, lang, autoRun, classify, isAutoHome, blocked }) {
  if (!ASK_TOOLS.has(name) || autoRun || typeof file !== "string") return blocked;
  if (HIDDEN_CHARS.test(file) || !path.isAbsolute(file) || path.normalize(file) !== file) return blocked;
  const rel = path.relative(root, file);
  if (!rel || rel === ".." || rel.startsWith("../") || path.isAbsolute(rel)) return blocked;
  // The prompt shows `file`; the write must land on exactly that file, not through a link.
  if (realish(file) !== path.join(realish(root), rel)) return blocked;
  const row = classify(rel);
  if (!row?.ask || isAutoHome(file)) return blocked;
  const t = TEXT[lang] ?? TEXT.en;
  if (!ASK_MODES.has(mode)) return `${blocked}; ${t.mode(mode)}`;
  if (!attended(process.env)) return `${blocked}; ${t.headless}`;
  const shown = rel.split(path.sep).join("/");
  const lines = [t.ask(shown, !existsSync(file))];
  if (row.core) lines.push(t.core);
  lines.push(t.end);
  return { ask: lines.join("\n") };
}

// pmx-update (T-018): an agent's Bash call that applies a pmaster update (`scripts/pmx-update … --yes <digest>`, or the
// release's engine scripts/lib/install/update.mjs run directly) is put to the same prompt: the person reads the preview
// the agent showed and answers. The update script, not the agent, copies pmaster's safety files. Blocked where nobody
// can answer, in autonomous work, and when chained with other commands (the prompt must show one plain call).
const UPDATE_TEXT = {
  ko: {
    ask: (cmd) => `pmaster 업데이트를 반영합니다: ${cmd}\n안전장치 파일(scripts/·.claude/·.githooks/ 등)을 업데이트 스크립트가 pmaster 원본으로 바꾸고, 새 브랜치에서 scripts/verify를 돌립니다.`,
    weaker: "⚠ 안전장치를 약하게 하는 변경(--accept-weaker)도 함께 반영합니다. 미리보기의 WEAKER 줄을 꼭 읽으세요.",
    end: "미리보기를 읽고 Yes = 적용, No = 거절 (pmaster guard, 승인 기록 없음)",
    chained: "pmx-update 적용은 감싸는 명령(time·sudo·bash -c 등)이나 다른 명령 없이 그 한 줄만 실행해야 허락 창에 그대로 보입니다",
    auto: "자율 작업 중에는 pmx-update를 적용하지 않습니다. 사람이 직접 실행합니다",
    nobody: (m) => `사람이 답할 허락 창이 없어 pmx-update를 적용할 수 없습니다(permission_mode: ${m ?? "없음"}). 사람에게 \`! scripts/pmx-update … --yes <지문>\`을 부탁하세요`,
  },
  en: {
    ask: (cmd) => `Applies a pmaster update: ${cmd}\nThe update script replaces safety files (scripts/, .claude/, .githooks/ …) with pmaster's originals and runs scripts/verify on a new branch.`,
    weaker: "⚠ Also applies changes that weaken safety checks (--accept-weaker). Read the WEAKER lines of the preview.",
    end: "Read the preview: Yes = apply, No = refuse (pmaster guard, no approval record)",
    chained: "run pmx-update --yes as one plain call (no wrapper such as time, sudo or bash -c, nothing chained), so the prompt shows exactly that call",
    auto: "pmx-update is not applied in autonomous work; a person runs it",
    nobody: (m) => `no person can answer a permission prompt here, so pmx-update cannot be applied (permission_mode: ${m ?? "none"}). Ask a person to run \`! scripts/pmx-update … --yes <digest>\``,
  },
  zh: {
    ask: (cmd) => `应用 pmaster 更新：${cmd}\n更新脚本用 pmaster 原件替换安全装置文件（scripts/、.claude/、.githooks/ 等），并在新分支上运行 scripts/verify。`,
    weaker: "⚠ 同时应用会削弱安全检查的变更（--accept-weaker）。请阅读预览中的 WEAKER 行。",
    end: "阅读预览：Yes = 应用，No = 拒绝（pmaster guard，不保存批准记录）",
    chained: "pmx-update --yes 须作为单独的一条普通命令运行（不用 time、sudo、bash -c 等包装，也不连接其他命令），许可窗口才会如实显示",
    auto: "自主工作中不应用 pmx-update，由人运行",
    nobody: (m) => `此处无人能回答许可窗口，无法应用 pmx-update（permission_mode: ${m ?? "无"}）。请人运行 \`! scripts/pmx-update … --yes <摘要>\``,
  },
};

// `call`: the guard's reading of the command (guard.mjs updateCall: shell-parsed, heredoc bodies as data): `hit` when
// it runs pmx-update, its launcher or an engine with --yes, `plain` when it is one plain call, `words` its words with
// quotes removed. null for any other command; otherwise { ask } or the reason the call is blocked.
export function updateApply(command, call, { mode, lang, autoRun, env = process.env }) {
  if (!call.hit) return null;
  const t = UPDATE_TEXT[lang] ?? UPDATE_TEXT.en;
  if (autoRun) return t.auto;
  if (!call.plain || HIDDEN_CHARS.test(command)) return t.chained;
  if (!ASK_MODES.has(mode) || !attended(env)) return t.nobody(mode);
  const lines = [t.ask(command.trim())];
  if (call.words.includes("--accept-weaker")) lines.push(t.weaker); // the shell's words: a quoted flag counts too
  lines.push(t.end);
  return { ask: lines.join("\n") };
}
