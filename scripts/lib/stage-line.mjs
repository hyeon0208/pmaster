#!/usr/bin/env node
// UserPromptSubmit hook (skill-chain): prints one line with the stage of the task in progress, which Claude Code adds
// to the model's context on every prompt. Never blocks: any error prints nothing and exits 0.
import { readFileSync } from "node:fs";
import { activeState } from "./task-state.mjs";

export function stageLine(root) {
  const s = activeState(root);
  if (!s) return "pmaster stage: no task in progress (a change request starts with pmx-run).";
  const t = `pmaster stage: ${s.task.id}`;
  if (!s.feature) return `${t} (no feature; refactor rules) — loop until scripts/verify says VERIFIED.`;
  const { slug, missing } = s.feature;
  if (missing.length) return `${t} feature ${slug} — planning; code outside product/ is blocked until: ${missing.join("; ")}.`;
  return `${t} feature ${slug} — plan approved; red tests, build, loop until scripts/verify says VERIFIED.`;
}

try {
  const input = JSON.parse(readFileSync(0, "utf8") || "{}");
  process.stdout.write(`${stageLine(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd())}\n`);
} catch {}
process.exit(0);
