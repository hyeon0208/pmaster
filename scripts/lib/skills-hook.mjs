#!/usr/bin/env node
// SessionStart hook (skill-chain): when the set of skills changed since the last session, look for duplicates
// (scripts/check-skills.mjs) and tell both the person (systemMessage) and the model (additionalContext).
// The fingerprint of names and descriptions is kept in .pmaster/state/skills-hash. It also shows the active task, its
// stage and next step (resume-and-list, status.mjs) in at most 4 lines, and a newer pmaster release in one line
// (pmx-update, update/notice.mjs), and my pull requests whose CI failed (failedPrs), in the same one JSON object. Never
// blocks: exit 0 always.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { collect, duplicates, report } from "../check-skills.mjs";

const parts = [];
const notes = []; // only for the model
let root = process.cwd();
let input = {};
try {
  try { input = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch {}
  root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const skills = collect(root);
  const hash = createHash("sha256").update(JSON.stringify(skills.map((s) => [s.file, s.name, s.description]).sort())).digest("hex");
  const file = path.join(root, ".pmaster", "state", "skills-hash");
  if (!(existsSync(file) && readFileSync(file, "utf8").trim() === hash)) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `${hash}\n`);
    const dups = duplicates(skills);
    if (dups.length) parts.push(`pmaster: ${dups.length} pair(s) of skills do the same job (npm run check:skills):\n${report(dups)}`);
  }
} catch {}
try {
  // Loaded here, so an error in status.mjs (even at import time) never costs the duplicate-skills notice.
  const { sessionSummary } = await import("./status.mjs");
  const summary = sessionSummary(root);
  if (summary) parts.push(summary);
} catch {}
try {
  // pmx-update (T-018): one line when the connected project's pmaster has a newer release.
  const { updateNotice } = await import("./update/notice.mjs");
  const line = updateNotice(root);
  if (line) parts.push(line);
} catch {}
try {
  // Not after a compaction or /clear: the window has already said it, and GitHub would be asked again.
  const { failedPrs } = await import("./status.mjs");
  const failed = ["compact", "clear"].includes(input.source) ? null : failedPrs(root);
  if (failed) {
    parts.push(failed.line);
    notes.push(failed.note);
  }
} catch {}
if (parts.length) {
  const text = parts.join("\n\n");
  process.stdout.write(`${JSON.stringify({ systemMessage: text, hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: [...parts, ...notes].join("\n\n") } })}\n`);
}
process.exit(0);
