#!/usr/bin/env node
// UserPromptSubmit hook (skill-chain): prints one line with the stage of the task in progress, which Claude Code adds
// to the model's context on every prompt. Two prompts get more (resume-and-list):
// - exactly "/pmx-status" or "/pmx-status all": the prompt is blocked and the task list (status.mjs) is the answer the
//   person sees, without the model (as /pmx-auto status).
// - "이어서 해줘" and the like (status.mjs isResume): the stage line plus what the model needs to resume.
// Any error prints nothing and exits 0, so a normal prompt is never blocked.
import { readFileSync } from "node:fs";
import { activeState } from "./task-state.mjs";
import { isResume, parseTasks, resumeContext, statusText, taskStage } from "./status.mjs";

const STATUS = /^\/pmx-status(?:\s+(all))?$/;

export function stageLine(root) {
  const s = activeState(root);
  if (!s) return "pmaster stage: no task in progress (a change request starts with pmx-run).";
  const t = `pmaster stage: ${s.task.id}`;
  if (!s.feature) return `${t} (no feature; refactor rules) — loop until scripts/verify says VERIFIED.`;
  const { slug, missing } = s.feature;
  if (missing.length) return `${t} feature ${slug} — planning; code outside product/ is blocked until: ${missing.join("; ")}.`;
  let stage = "";
  try {
    const task = parseTasks(root)?.inProgress.find((x) => x.id === s.task.id);
    const st = task && taskStage(root, task);
    if (st) stage = ` Stage ${st.label} (${st.key})${st.detail ? `: ${st.detail}` : ""}; next: ${st.step}.`;
  } catch {}
  return `${t} feature ${slug} — plan approved; red tests, build, loop until scripts/verify says VERIFIED.${stage}`;
}

try {
  const input = JSON.parse(readFileSync(0, "utf8") || "{}");
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const prompt = String(input.prompt ?? "").trim();
  const status = prompt.match(STATUS);
  if (status) process.stdout.write(JSON.stringify({ decision: "block", reason: statusText(root, { all: !!status[1] }) }));
  else {
    const line = stageLine(root);
    process.stdout.write(`${line}\n${isResume(prompt) ? `${resumeContext(root)}\n` : ""}`);
  }
} catch {}
process.exit(0);
