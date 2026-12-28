#!/usr/bin/env node
// Hooks for /pmx-auto (autonomous-work).
// UserPromptSubmit: "/pmx-auto stop|status|report" are handled here without the model (cost 0, works at a usage limit) and
//   the prompt is blocked with the answer. "/pmx-auto resume" starts the runner here and goes on to the model, which
//   watches the run and tells its end in that window (auto-finish-notice). "/pmx-auto <scope>" typed by a person is recorded as pending (prompt id) and
//   goes on to the skill. Stage-1 test T4: headless sessions show CLAUDE_CODE_ENTRYPOINT=sdk-cli and
//   CLAUDE_CODE_SESSION_ATTENDED=0 and cannot override them. A background window has 0 too, though a person types in it:
//   there the transcript has to say that a person typed the command (words.mjs, auto-handover).
// PostToolUse(AskUserQuestion): the [시작] answer in the same prompt (T4-a) becomes the start approval, and the
//   runner starts in the background (T15: it outlives the session). The answer whether reviews may use the person's Codex
//   is saved here too (review/subscription.mjs), so the agent cannot give it.
// SessionStart: a window opened during a run watches it, after a cut-off run it says so, after an end it shows the summary.
import { spawn } from "node:child_process";
import { mkdirSync, openSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gitConfig } from "../git-config.mjs";
import { takeAnswer } from "../review/subscription.mjs";
import { statusCommand } from "../status-command.mjs";
import { summary } from "./report.mjs";
import { clearWaiting, droppedText, stopAll, vainText, waitingText } from "./queue.mjs";
import { clearStop, isStopped, paths, pendingStart, readJson, runAlive, stateDir, writeJson } from "./state.mjs";
import { configLang, TEXT, textOf } from "./text.mjs";
import { aboutAutonomousWork, inCliWindow, typedCommand } from "./words.mjs";

// Subcommands are English only (one form to remember and to document).
const STOP_WORDS = /^stop$/i;
const STATUS_WORDS = /^status$/i;
const RESUME_WORDS = /^resume$/i;
const REPORT_WORDS = /^report$/i;

export const attended = (env) => inCliWindow(env) && env.CLAUDE_CODE_SESSION_ATTENDED === "1";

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

const starting = (dir, run) => pendingStart(dir, run)?.failed === false;

// lang: the project's setting, for a run that has no language of its own (and when there is no run).
export function statusText(dir, lang) {
  const run = readJson(paths(dir).run);
  const t = textOf(run?.lang ?? lang).hook;
  if (!run) return t.noRun;
  const word = starting(dir, run) ? t.starting : runAlive(dir, run) ? t.running : run.status === "running" ? t.cutOff : run.status;
  const done = (run.tasks ?? []).filter((t) => t.status === "merged").length;
  const now = (run.tasks ?? []).filter((t) => t.status === "working").map((t) => `${t.title} (${t.step ?? ""})`).join(", ");
  return [
    t.status(run.id, word, isStopped(dir)),
    t.progress(done, (run.tasks ?? []).length, now),
    run.issue ? t.report(run.issue) : "",
    waitingText(dir, lang),
  ].filter(Boolean).join("\n");
}

// Always the runner beside this hook, in the person's checkout. A resumed run goes on with its frozen copy's runner, but
// this one checks that copy first: run.json, which names it, may have been changed (resume-record).
const RUNNER = path.join(path.dirname(fileURLToPath(import.meta.url)), "main.mjs");

export function startRunner(root, dir, mode = "run") {
  mkdirSync(dir, { recursive: true });
  const log = openSync(path.join(dir, "runner.log"), "a");
  const at = new Date().toISOString();
  const { CLAUDE_JOB_DIR: _, ...env } = process.env; // a background window's own folder, which ends with that window
  const child = spawn(process.execPath, [RUNNER, mode, "--root", root], { cwd: root, detached: true, stdio: ["ignore", log, log], env: { ...env, PMX_AUTO_RUNNER: "1" } });
  child.unref();
  // watch waits for this runner to take over run.json, or says that it could not start.
  writeJson(paths(dir).start, { pid: child.pid, at });
  return child.pid;
}

// Returns { block: reason } to stop the prompt (shown to the person), { context } to add text for the model (message: a
// line the person sees at once), or null.
export function onPrompt(input, env = process.env, root = env.CLAUDE_PROJECT_DIR || input.cwd) {
  const args = parseCommand(input.prompt);
  if (args === null) return null;
  const dir = stateDir(root, env);
  const lang = configLang(root);
  const t = textOf(lang).hook;
  if (STOP_WORDS.test(args)) {
    const dropped = stopAll(dir, "person typed /pmx-auto stop");
    return { block: [t.stopped, droppedText(dropped, lang)].filter(Boolean).join("\n") };
  }
  if (STATUS_WORDS.test(args)) return { block: statusText(dir, lang) };
  if (REPORT_WORDS.test(args)) {
    const run = readJson(paths(dir).run);
    return { block: run ? summary(run, lang) : t.noRun };
  }
  // In a background window the answer to the start screen is judged by the transcript, which may not have this prompt yet.
  if (!attended(env) && !(inCliWindow(env) && input.transcript_path && !RESUME_WORDS.test(args))) return { block: t.personOnly };
  const git = gitConfig(readCfg(root));
  if (!git.autoMerge) return { block: git.mergeInto === "dev" ? t.offDev : t.off };
  if (RESUME_WORDS.test(args)) {
    const run = readJson(paths(dir).run);
    if (!run || run.status === "done") return { block: t.nothingToResume };
    if (runAlive(dir, run) || starting(dir, run)) return { block: `${t.alreadyRunning}\n${statusText(dir, lang)}` };
    clearStop(dir);
    writeJson(paths(dir).approval, { ...readJson(paths(dir).approval, {}), resumedAt: new Date().toISOString(), resumedBy: "person" });
    // A cut-off run still names its old runner, whose number another program may have now.
    writeJson(paths(dir).run, { ...run, pid: null });
    const pid = startRunner(root, dir, "resume");
    const message = [t.resumed(pid), waitingText(dir, lang)].filter(Boolean).join("\n");
    return { context: `${message} ${t.watch}`, message };
  }
  const run = readJson(paths(dir).run);
  if (runAlive(dir, run) || starting(dir, run)) return { block: `${t.otherRunning}\n${statusText(dir, lang)}` };
  writeJson(paths(dir).pending, { promptId: input.prompt_id, sessionId: input.session_id, words: args, at: new Date().toISOString() });
  return null;
}

// What the person approved with [시작]: the pending request as the start screen showed it, with the reviewer range, how
// many tasks at once, the language and whether Codex reviews.
export function approvalOf(pending) {
  return { by: "person", promptId: pending.promptId, sessionId: pending.sessionId, words: pending.words, tasks: pending.tasks, notes: pending.notes ?? [], reviewers: pending.reviewers, parallel: pending.parallel, lang: pending.lang, codex: pending.codex ?? null, at: new Date().toISOString(), runId: null };
}

// Characters that break, hide or reorder a line: line and paragraph separators, controls, zero width, direction.
const HIDDEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu;
const squash = (x) => x.replace(/\s+/g, " ").trim();
// A text of the task list as one visible line, so it cannot add a line of its own to the start screen.
export const oneLine = (x) => squash(String(x ?? "").replace(HIDDEN, " "));
const linesOf = (x) => x.replace(/\t/g, " ").split(HIDDEN).map(squash).filter(Boolean);

// The first line where the question the person answered differs from the screen prepare printed, or null. Spacing and
// empty lines do not count; only the readiness line may go on after its label (the model adds the result of check).
export function screenDiff(screen, shown, ready) {
  const [want, got] = [linesOf(screen), linesOf(shown)];
  const same = (w, g) => w === g || (w === ready.trim() && g?.startsWith(w));
  for (let i = 0; i < Math.max(want.length, got.length); i++) if (!same(want[i], got[i])) return { want: want[i] ?? "", got: got[i] ?? "" };
  return null;
}

// Only the start question and [시작] label of the language prepare printed count, and only with the whole screen as
// prepare printed it and no other question beside it, so what the person saw is what is approved (start-binding). Any
// other start-like answer starts nothing and says so, also to the person (message), or they would go to sleep thinking
// the work runs. The pending request stays, so the same prompt can ask again.
// The [시작] answer of the same prompt turns the pending request (with the task list the skill prepared) into the approval.
export function onAnswer(input, env = process.env, root = env.CLAUDE_PROJECT_DIR || input.cwd) {
  if (input.tool_name !== "AskUserQuestion") return null;
  const dir = stateDir(root, env);
  const pending = readJson(paths(dir).pending);
  if (!inCliWindow(env)) return null;
  const answers = input.tool_response?.answers ?? {};
  const known = Object.values(TEXT).map((x) => x.start);
  const startLike = Object.entries(answers).some(([q, a]) => known.some((x) => q.startsWith(x.question) || a === x.start));
  if (!pending || pending.promptId !== input.prompt_id || pending.sessionId !== input.session_id) {
    const { hook: t } = textOf(configLang(root));
    return Object.entries(answers).some(([q, a]) => known.some((x) => q.startsWith(x.question) || (a === x.start && aboutAutonomousWork(q)))) ? { context: t.otherPrompt, message: t.refused } : null;
  }
  const { start, hook: t } = textOf(pending.lang ?? configLang(root));
  const refuse = (context) => ({ context, message: t.refused });
  const key = Object.keys(answers).find((q) => q.startsWith(start.question));
  if (!key) {
    return startLike ? refuse(t.wrongQuestion(start.question, start.start)) : null;
  }
  if (answers[key] !== start.start) return { context: t.notStarted };
  if (!pending.tasks?.length || !pending.screen) return refuse(t.noTasks);
  if (Date.now() - Date.parse(pending.at) > 60 * 60_000) return refuse(t.tooLate);
  // Counted, not joined: a screen split over two questions is not the screen. The answered and the asked text are each compared.
  const asked = (input.tool_input?.questions ?? []).map((q) => q.question);
  const other = [Object.keys(answers), asked].find((list) => list.length > 1)?.find((q) => q !== key);
  const diff = other !== undefined ? { want: "", got: oneLine(other) } : [key, ...asked].map((q) => screenDiff(pending.screen, q, start.ready)).find(Boolean);
  if (diff) return refuse(t.wrongScreen(diff.want, diff.got));
  if (!attended(env) && !typedCommand(input.transcript_path, pending.words, pending.at)) return refuse(t.notTyped);
  clearStop(dir);
  writeJson(paths(dir).approval, approvalOf(pending));
  writeJson(paths(dir).pending, null);
  const dropped = clearWaiting(dir, pending.lang);
  const pid = startRunner(root, dir, "run");
  return { context: `${[t.started(pid), dropped].filter(Boolean).join("\n")} ${t.watch}` };
}

// The person's answer whether this project's reviews may use their Codex. Other questions in the same call are fine: each
// answer belongs to its own question.
export function onReviewerAnswer(input, env = process.env, root = env.CLAUDE_PROJECT_DIR || input.cwd) {
  if (input.tool_name !== "AskUserQuestion" || !attended(env)) return null;
  return takeAnswer({ questions: input.tool_input?.questions, answers: input.tool_response?.answers, root, lang: configLang(root), sameText: (want, shown) => !screenDiff(want, shown ?? "", ""), env });
}

const both = (...results) => {
  const found = results.filter(Boolean);
  const join = (key) => found.map((r) => r[key]).filter(Boolean).join("\n\n") || undefined;
  return found.length ? { context: join("context"), message: join("message") } : null;
};

// The report summary once, at the next prompt or session start after a run ends (intent 1-4: "끝나면 창에 나오고,
//창이 닫혀 있었으면 다음에 열 때 나온다").
export function unseenSummary(dir, env = process.env, lang = undefined) {
  if (!attended(env)) return null; // a headless session must not use up the one showing
  const run = readJson(paths(dir).run);
  if (!run || !["done", "stopped", "failed"].includes(run.status) || runAlive(dir, run)) return null;
  const key = `${run.id} ${run.endedAt}`;
  const shown = path.join(dir, "shown.json");
  if (readJson(shown)?.key === key) return null;
  writeJson(shown, { key, at: new Date().toISOString() });
  return [textOf(run.lang ?? lang).hook.finished, summary(run, lang), vainText(dir, run.lang ?? lang)].filter(Boolean).join("\n");
}

// A window the person opens (not a compaction, which goes on in the same window): a run that is going is watched there,
// one that was cut off (the computer went off) is told every time until it is resumed or a new one starts.
export function onOpen(input, dir, env = process.env, lang = undefined) {
  if (!attended(env) || input.source === "compact") return null;
  const run = readJson(paths(dir).run);
  if (run?.status !== "running") return null;
  const t = textOf(run.lang ?? lang).hook;
  if (runAlive(dir, run)) return { context: `${t.live} ${t.watch}` };
  const text = statusText(dir, lang);
  return { context: `${t.tellFirst}\n${text}`, message: text };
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
    let r = event === "UserPromptSubmit" ? onPrompt(input) : event === "PostToolUse" ? both(onAnswer(input), onReviewerAnswer(input)) : event === "SessionStart" ? onOpen(input, stateDir(root), process.env, configLang(root)) : null;
    // /pmx-status is blocked by stage-line.mjs, which drops this prompt's context: keep the one-time summary for later.
    const listing = event === "UserPromptSubmit" && statusCommand(input.prompt) !== null;
    // A message at a prompt: it just resumed the run (or refused a start), so an old end is not news now.
    if (!r?.block && !(event === "UserPromptSubmit" && r?.message) && !listing && (event === "UserPromptSubmit" || event === "SessionStart")) {
      const seen = unseenSummary(stateDir(root), process.env, configLang(root));
      // At a session start the model says nothing until the person types, so the person gets the summary itself.
      if (seen) r = { context: [seen, r?.context].filter(Boolean).join("\n\n"), message: event === "SessionStart" ? seen.split("\n").slice(1).join("\n") : undefined };
    }
    if (r?.block) process.stdout.write(JSON.stringify({ decision: "block", reason: r.block }));
    else if (r?.context) process.stdout.write(JSON.stringify({ systemMessage: r.message, hookSpecificOutput: { hookEventName: event, additionalContext: r.context } }));
  } catch (e) {
    if (parseCommand(input.prompt) !== null) process.stdout.write(JSON.stringify({ decision: "block", reason: `pmx-auto hook error: ${e.message}` }));
  }
  process.exit(0);
}
