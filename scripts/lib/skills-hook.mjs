#!/usr/bin/env node
// SessionStart hook (skill-chain): when the set of skills changed since the last session, look for duplicates
// (scripts/check-skills.mjs) and tell both the person (systemMessage) and the model (additionalContext).
// The fingerprint of names and descriptions is kept in .pmaster/state/skills-hash. Never blocks: exit 0 always.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { collect, duplicates, report } from "../check-skills.mjs";

try {
  let input = {};
  try { input = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch {}
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const skills = collect(root);
  const hash = createHash("sha256").update(JSON.stringify(skills.map((s) => [s.file, s.name, s.description]).sort())).digest("hex");
  const file = path.join(root, ".pmaster", "state", "skills-hash");
  if (!(existsSync(file) && readFileSync(file, "utf8").trim() === hash)) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `${hash}\n`);
    const dups = duplicates(skills);
    if (dups.length) {
      const text = `pmaster: ${dups.length} pair(s) of skills do the same job (npm run check:skills):\n${report(dups)}`;
      process.stdout.write(`${JSON.stringify({ systemMessage: text, hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } })}\n`);
    }
  }
} catch {}
process.exit(0);
