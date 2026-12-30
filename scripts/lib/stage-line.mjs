#!/usr/bin/env node
// UserPromptSubmit hook (skill-chain): prints one line with the stage of the task in progress and the three lines a last
// answer starts with (answer-first-lines), which Claude Code adds to the model's context on every prompt.
// Two prompts get more (resume-and-list):
// - exactly "/pmx-status" or "/pmx-status all" (in Codex "$pmx-status") (status-command.mjs): the prompt is blocked and the task list
//   (status.mjs) is the answer the person sees, without the model (as /pmx-auto status).
// - a request to resume ("이어서 해줘", status.mjs isResume): the stage line plus what the model needs to resume.
// It also keeps the record of the task in progress and its branch (active-record.mjs), which /pmx-status and resume
// read to find the task from another branch.
// status.mjs is loaded inside the try: an error there (even at import time) leaves the plain stage line, and any other
// error prints nothing. Always exits 0, so a normal prompt is never blocked.
import { readFileSync } from "node:fs";
import { activeState } from "./task-state.mjs";
import { statusCommand } from "./status-command.mjs";

export function stageLine(root, status = null) {
  const s = activeState(root);
  if (!s) return "pmaster stage: no task in progress (a change request starts with pmx-run).";
  const t = `pmaster stage: ${s.task.id}`;
  let ci = false;
  try {
    ci = status.ciDecides(root);
  } catch {}
  const loop = ci ? "loop until the feature's acceptance commands and the tests of what changed pass (CI runs the full verify on the pull request)" : "loop until scripts/verify says VERIFIED";
  if (!s.feature) return `${t} (no feature; refactor rules) — ${loop}.`;
  const { slug, missing } = s.feature;
  if (missing.length) return `${t} feature ${slug} — planning; code outside product/ is blocked until: ${missing.join("; ")}.`;
  let stage = "";
  try {
    const task = status?.parseTasks(root)?.inProgress.find((x) => x.id === s.task.id);
    const st = task && status.taskStage(root, task, { ci });
    if (st) stage = ` Stage ${st.label} (${st.key})${st.detail ? `: ${st.detail}` : ""}; next: ${st.step}.`;
  } catch {}
  return `${t} feature ${slug} — plan approved; red tests, build, ${loop}.${stage}`;
}

// The runner reads an autonomous session's answer in a form of its own, and no person sees it.
function answerLines(root, status) {
  try {
    return process.env.PMX_AUTO_RUN ? "" : ` ${status.answerLines(root)}`;
  } catch {
    return "";
  }
}

try {
  const input = JSON.parse(readFileSync(0, "utf8") || "{}");
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  let status = null;
  try {
    status = await import("./status.mjs");
  } catch {}
  try {
    (await import("./active-record.mjs")).recordFromTasks(root);
  } catch {}
  const command = statusCommand(input.prompt);
  if (command && status) process.stdout.write(JSON.stringify({ decision: "block", reason: status.statusText(root, command) }));
  else {
    let resume = "";
    try {
      if (status?.isResume(input.prompt)) resume = `${status.resumeContext(root)}\n`;
    } catch {}
    process.stdout.write(`${stageLine(root, status)}${answerLines(root, status)}\n${resume}`);
  }
} catch {}
process.exit(0);
