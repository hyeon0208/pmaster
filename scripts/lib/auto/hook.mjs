#!/usr/bin/env node
// Hooks for /pmx-auto (autonomous-work).
// UserPromptSubmit: "/pmx-auto stop|status|resume" are handled here without the model (cost 0, works at a usage limit) and
//   the prompt is blocked with the answer. "/pmx-auto <scope>" typed by a person is recorded as pending (prompt id) and
//   goes on to the skill. Stage-1 test T4: headless sessions show CLAUDE_CODE_ENTRYPOINT=sdk-cli and
//   CLAUDE_CODE_SESSION_ATTENDED=0 and cannot override them, so only an attended terminal session counts.
// PostToolUse(AskUserQuestion): the [시작] answer in the same prompt (T4-a) becomes the start approval, and the
//   runner starts in the background (T15: it outlives the session).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { onApproveAnswer } from "../approve.mjs";
import { gitConfig } from "../git-config.mjs";
import { statusCommand } from "../status-command.mjs";
import { summary } from "./report.mjs";
import { clearStop, isStopped, paths, pidAlive, readJson, setStop, stateDir, writeJson } from "./state.mjs";

export const START_QUESTION = "자율 작업을 시작할까요?";
export const START_LABEL = "시작";
// Tells the window's model to show the progress live (skill: "Watching").
export const WATCH_NOTE = "이제 진행 상황을 이 창에 실시간으로 보여 주세요: .claude/skills/pmx-auto/SKILL.md의 Watching 절대로. 이 창은 닫아도 작업은 계속됩니다. 다시 보려면 /pmx-auto watch, 정지는 /pmx-auto stop.";
// Subcommands are English only (one form to remember and to document).
const STOP_WORDS = /^stop$/i;
const STATUS_WORDS = /^status$/i;
const RESUME_WORDS = /^resume$/i;
const REPORT_WORDS = /^report$/i;

export const attended = (env) => env.CLAUDE_CODE_ENTRYPOINT === "cli" && env.CLAUDE_CODE_SESSION_ATTENDED === "1" && !env.PMX_AUTO_RUN;

export function parseCommand(prompt) {
  const m = String(prompt ?? "").trim().match(/^\/pmx-auto(?:\s+([\s\S]*))?$/);
  return m ? (m[1] ?? "").trim() : null;
}

function readCfg(root) {
  try {
    return JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
  } catch {
    return {};
  }
}

export function statusText(dir) {
  const run = readJson(paths(dir).run);
  if (!run) return "자율 작업 기록이 없습니다.";
  const alive = pidAlive(run.pid);
  const done = (run.tasks ?? []).filter((t) => t.status === "merged").length;
  const now = (run.tasks ?? []).find((t) => t.status === "working");
  return [
    `자율 작업 ${run.id}: ${alive ? "도는 중" : run.status}${isStopped(dir) ? " (정지 요청됨)" : ""}`,
    `작업 ${done}/${(run.tasks ?? []).length}개 머지${now ? ` · 지금: ${now.title} (${now.step ?? ""})` : ""}`,
    run.issue ? `보고서: ${run.issue}` : "",
  ].filter(Boolean).join("\n");
}

// A new run starts from the checkout the person approved (its tools are frozen at once); a resumed run starts from the
// frozen copy, so a merged pull request that edited the runner or the gate cannot judge the rest of the run.
export function runnerPath(dir, mode) {
  const frozen = mode === "resume" ? readJson(paths(dir).run)?.frozenDir : null;
  const copy = frozen && path.join(frozen, "scripts", "lib", "auto", "main.mjs");
  return copy && existsSync(copy) ? copy : path.join(path.dirname(fileURLToPath(import.meta.url)), "main.mjs");
}

export function startRunner(root, dir, mode = "run") {
  mkdirSync(dir, { recursive: true });
  const log = openSync(path.join(dir, "runner.log"), "a");
  const child = spawn(process.execPath, [runnerPath(dir, mode), mode, "--root", root], { cwd: root, detached: true, stdio: ["ignore", log, log], env: { ...process.env, PMX_AUTO_RUNNER: "1" } });
  child.unref();
  return child.pid;
}

// Returns { block: reason } to stop the prompt (shown to the person), { context } to add text, or null.
export function onPrompt(input, env = process.env, root = env.CLAUDE_PROJECT_DIR || input.cwd) {
  const args = parseCommand(input.prompt);
  if (args === null) return null;
  const dir = stateDir(root, env);
  if (STOP_WORDS.test(args)) {
    setStop(dir, "person typed /pmx-auto stop");
    return { block: "자율 작업 정지 요청을 기록했습니다. 새 머지는 바로 막히고, 하던 단계가 끝나면 저장하고 멈춥니다. 다시 이으려면 /pmx-auto resume" };
  }
  if (STATUS_WORDS.test(args)) return { block: statusText(dir) };
  if (REPORT_WORDS.test(args)) {
    const run = readJson(paths(dir).run);
    return { block: run ? summary(run) : "자율 작업 기록이 없습니다." };
  }
  if (!attended(env)) return { block: "/pmx-auto는 사람이 Claude Code 창에서 직접 쳐야 합니다 (화면 없는 세션·자율 작업 세션에서는 시작할 수 없음)." };
  if (!gitConfig(readCfg(root)).autoMerge) return { block: "자율 작업이 꺼져 있습니다. 터미널에서 scripts/pmx-config auto 로 먼저 켜 주세요." };
  if (RESUME_WORDS.test(args)) {
    const run = readJson(paths(dir).run);
    if (!run || run.status === "done") return { block: "이어 갈 자율 작업이 없습니다." };
    if (pidAlive(run.pid)) return { block: `이미 도는 중입니다.\n${statusText(dir)}` };
    clearStop(dir);
    writeJson(paths(dir).approval, { ...readJson(paths(dir).approval, {}), resumedAt: new Date().toISOString(), resumedBy: "person" });
    const pid = startRunner(root, dir, "resume");
    return { block: `자율 작업을 이어 갑니다 (pid ${pid}). 진행을 보려면 /pmx-auto watch\n${statusText(dir)}` };
  }
  const run = readJson(paths(dir).run);
  if (run && pidAlive(run.pid)) return { block: `이 저장소에서 이미 자율 작업이 돌고 있습니다.\n${statusText(dir)}` };
  writeJson(paths(dir).pending, { promptId: input.prompt_id, sessionId: input.session_id, words: args, at: new Date().toISOString() });
  return null;
}

// What the person approved with [시작]: the pending request as the start screen showed it, with the reviewer range.
export function approvalOf(pending) {
  return { by: "person", promptId: pending.promptId, sessionId: pending.sessionId, words: pending.words, tasks: pending.tasks, notes: pending.notes ?? [], reviewers: pending.reviewers, at: new Date().toISOString(), runId: null };
}

// The [시작] answer of the same prompt turns the pending request (with the task list the skill prepared) into the approval.
// A 안전장치 변경 question goes to protected-approve instead (this hook is already on AskUserQuestion; approve.mjs).
export function onAnswer(input, env = process.env, root = env.CLAUDE_PROJECT_DIR || input.cwd) {
  if (input.tool_name !== "AskUserQuestion") return null;
  const approval = onApproveAnswer(input, { person: attended(env), root });
  if (approval) return approval;
  const dir = stateDir(root, env);
  const pending = readJson(paths(dir).pending);
  if (!pending || pending.promptId !== input.prompt_id || pending.sessionId !== input.session_id) return null;
  if (!attended(env)) return null;
  const answers = input.tool_response?.answers ?? {};
  const key = Object.keys(answers).find((q) => q.startsWith(START_QUESTION));
  if (!key) return null;
  if (answers[key] !== START_LABEL) return { context: "사람이 시작하지 않았습니다. 자율 작업은 시작되지 않았습니다." };
  if (!pending.tasks?.length) return { context: "작업 목록이 준비되지 않아 시작하지 않았습니다 (scripts/pmx-auto prepare 먼저)." };
  if (Date.now() - Date.parse(pending.at) > 60 * 60_000) return { context: "요청한 지 1시간이 넘어 시작하지 않았습니다. /pmx-auto를 다시 쳐 주세요." };
  clearStop(dir);
  writeJson(paths(dir).approval, approvalOf(pending));
  writeJson(paths(dir).pending, null);
  const pid = startRunner(root, dir, "run");
  return { context: `자율 작업을 시작했습니다 (pid ${pid}). ${WATCH_NOTE}` };
}

// The report summary once, at the next prompt or session start after a run ends (intent 1-4: "끝나면 창에 나오고,
//창이 닫혀 있었으면 다음에 열 때 나온다").
export function unseenSummary(dir, env = process.env) {
  if (!attended(env)) return null; // a headless session must not use up the one showing
  const run = readJson(paths(dir).run);
  if (!run || !["done", "stopped", "failed"].includes(run.status) || pidAlive(run.pid)) return null;
  const key = `${run.id} ${run.endedAt}`;
  const shown = path.join(dir, "shown.json");
  if (readJson(shown)?.key === key) return null;
  writeJson(shown, { key, at: new Date().toISOString() });
  return `[pmx-auto] 자율 작업이 끝났습니다. 사람에게 이 요약과 보고서 링크를 그대로 먼저 보여 주세요.\n${summary(run)}`;
}

const isMain = (() => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    process.exit(0);
  }
  try {
    const event = input.hook_event_name;
    const root = process.env.CLAUDE_PROJECT_DIR || input.cwd;
    let r = event === "UserPromptSubmit" ? onPrompt(input) : event === "PostToolUse" ? onAnswer(input) : null;
    // /pmx-status is blocked by stage-line.mjs, which drops this prompt's context: keep the one-time summary for later.
    const listing = event === "UserPromptSubmit" && statusCommand(input.prompt) !== null;
    if (!r?.block && !listing && (event === "UserPromptSubmit" || event === "SessionStart")) {
      const seen = unseenSummary(stateDir(root));
      if (seen) r = { context: [seen, r?.context].filter(Boolean).join("\n\n") };
    }
    if (r?.block) process.stdout.write(JSON.stringify({ decision: "block", reason: r.block }));
    // systemMessage: shown to the person without the model in between (protected-approve [자세히 보기] and [적용]).
    else if (r?.context) process.stdout.write(JSON.stringify({ ...(r.system ? { systemMessage: r.system } : {}), hookSpecificOutput: { hookEventName: event, additionalContext: r.context } }));
  } catch (e) {
    if (parseCommand(input.prompt) !== null) process.stdout.write(JSON.stringify({ decision: "block", reason: `pmx-auto hook error: ${e.message}` }));
  }
  process.exit(0);
}
