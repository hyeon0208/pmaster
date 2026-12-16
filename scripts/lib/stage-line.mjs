#!/usr/bin/env node
// UserPromptSubmit hook (skill-chain): prints one line with the stage of the task in progress, which Claude Code adds
// to the model's context on every prompt. Two prompts get more (resume-and-list):
// - exactly "/pmx-status" or "/pmx-status all" (status-command.mjs): the prompt is blocked and the task list
//   (status.mjs) is the answer the person sees, without the model (as /pmx-auto status).
// - a request to resume ("이어서 해줘", status.mjs isResume): the stage line plus what the model needs to resume.
// It also keeps the record of the task in progress and its branch (active-record.mjs), which /pmx-status and resume
// read to find the task from another branch.
// status.mjs is loaded inside the try: an error there (even at import time) leaves the plain stage line, and any other
// error prints nothing. Always exits 0, so a normal prompt is never blocked.
import { readFileSync } from "node:fs";
import path from "node:path";
import { activeState } from "./task-state.mjs";
import { statusCommand } from "./status-command.mjs";

export function stageLine(root, status = null) {
  const s = activeState(root);
  if (!s) return "pmaster stage: no task in progress (a change request starts with pmx-run).";
  const t = `pmaster stage: ${s.task.id}`;
  if (!s.feature) return `${t} (no feature; refactor rules) — loop until scripts/verify says VERIFIED.`;
  const { slug, missing } = s.feature;
  if (missing.length) return `${t} feature ${slug} — planning; code outside product/ is blocked until: ${missing.join("; ")}.`;
  let stage = "";
  try {
    const task = status?.parseTasks(root)?.inProgress.find((x) => x.id === s.task.id);
    const st = task && status.taskStage(root, task);
    if (st) stage = ` Stage ${st.label} (${st.key})${st.detail ? `: ${st.detail}` : ""}; next: ${st.step}.`;
  } catch {}
  return `${t} feature ${slug} — plan approved; red tests, build, loop until scripts/verify says VERIFIED.${stage}`;
}

try {
  const input = JSON.parse(readFileSync(0, "utf8") || "{}");
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  let status = null;
  try {
    status = await import("./status.mjs");
  } catch {}
  try {
    const { recordActive } = await import("./active-record.mjs");
    const { readTaskLines } = await import("./task-records.mjs");
    const lines = readTaskLines(root);
    let base = "main";
    try { base = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")).git?.mergeInto ?? "main"; } catch {}
    recordActive(root, {
      task: lines.find((t) => t.section === "In Progress" && t.id),
      completed: lines.filter((t) => t.section === "Completed" && t.id).map((t) => t.id),
      base,
    });
  } catch {}
  const command = statusCommand(input.prompt);
  if (command && status) process.stdout.write(JSON.stringify({ decision: "block", reason: status.statusText(root, command) }));
  else {
    let resume = "";
    try {
      if (status?.isResume(input.prompt)) resume = `${status.resumeContext(root)}\n`;
    } catch {}
    process.stdout.write(`${stageLine(root, status)}\n${resume}`);
  }
} catch {}
process.exit(0);
