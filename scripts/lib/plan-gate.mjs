#!/usr/bin/env node
// PreToolUse plan gate (skill-chain): while a feature task is In Progress and its plan is not approved, writes outside
// product/, TASKS.md and .pmaster/ are blocked with the reason. After that the code of the apps with screens stays closed until
// the design is approved, and closes again when the approved drafts change (design-gate, docs/adr/0053); the design folder is
// open. A task without a feature (a refactor) is not gated.
// First layer only, like guard.mjs: file tools and shell redirects are checked; a script that writes files itself
// gets through. The approval line is written by the agent after a person approves, so it records, not proves, approval.
// Fails open: a gate error never blocks work (the guard is the layer that fails closed).
import { existsSync, readFileSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { designFolder, isScreenCode } from "./apps.mjs";
import { GAPS, howToApprove } from "./design-canvas.mjs";
import { parse } from "./guard.mjs";
import { brokenList } from "./records.mjs";
import { activeState } from "./task-state.mjs";

const FILE_TOOLS = ["Edit", "Write", "MultiEdit", "NotebookEdit"];
const PLANNING = [/^product(\/|$)/, /^TASKS\.md$/, /^\.pmaster(\/|$)/];

// The real path of p, resolving symlinks in the part that exists (/tmp -> /private/tmp, a linked checkout), spelled as on the
// disk (native): Web/ is web/ where the disk takes both.
function real(p) {
  let head = p;
  const tail = [];
  while (!existsSync(head) && path.dirname(head) !== head) { tail.unshift(path.basename(head)); head = path.dirname(head); }
  try { return path.join(realpathSync.native(head), ...tail); } catch { return p; }
}

// Project-relative path of an absolute path, or null when it is outside the project.
function rel(abs, ctx) {
  const r = path.relative(real(ctx.root), real(abs)).split(path.sep).join("/");
  return r === "" || r.startsWith("..") || path.isAbsolute(r) ? null : r;
}

// A shell word as an absolute path, or null when it cannot be known without running the shell (an unknown variable).
function word(w, ctx, cwd) {
  const e = w.replace(/^~(?=\/|$)/, os.homedir()).replace(/\$\{?HOME\}?/g, os.homedir())
    .replace(/\$\{?CLAUDE_PROJECT_DIR\}?/g, ctx.root).replace(/\$\{?PWD\}?/g, cwd);
  return /[$`]/.test(e) ? null : path.resolve(cwd, e);
}

// Absolute paths the call writes. Bash: redirect and tee targets, following `cd` within the command.
export function targets(input, ctx) {
  const ti = input.tool_input ?? {};
  if (FILE_TOOLS.includes(input.tool_name)) return [ti.file_path ?? ti.notebook_path].filter((p) => typeof p === "string").map((p) => path.resolve(ctx.cwd, p));
  if (input.tool_name !== "Bash") return [];
  const out = [];
  let cwd = ctx.cwd;
  for (const seg of parse(ti.command ?? "", { comments: true })) {
    const [first, second] = seg.words;
    if ((first === "cd" || first === "pushd") && second && !second.startsWith("-")) {
      const to = word(second, ctx, cwd);
      if (to === null) return out; // unknown directory: stop checking (fail open)
      cwd = to;
      continue;
    }
    const ws = [...seg.redirs.filter((t) => !/^&?\d*$/.test(t) && t !== "/dev/null")];
    if (first === "tee") ws.push(...seg.words.slice(1).filter((w) => !w.startsWith("-")));
    for (const w of ws) {
      const abs = word(w, ctx, cwd);
      if (abs !== null) out.push(abs);
    }
  }
  return out;
}

export function decide(input, ctx) {
  const paths = targets(input, ctx).map((p) => rel(p, ctx)).filter((r) => r !== null && !PLANNING.some((re) => re.test(r)));
  if (!paths.length) return null;
  const broken = brokenList(ctx.root);
  if (broken) return `whether a plan is approved is unknown, so ${paths[0]} cannot change yet: ${broken}`;
  const state = activeState(ctx.root);
  if (!state?.feature) return null;
  const { slug, missing, design } = state.feature;
  if (!missing.length) return design ? screenReason(state, paths, ctx) : null;
  return `the plan of feature "${slug}" (${state.task.id}) is not approved, so ${paths[0]} cannot change yet. Missing: ${missing.join("; ")}. ` +
    "Finish planning with .claude/skills/pmx-plan/SKILL.md and record the person's approval; only product/, TASKS.md and .pmaster/ may change until then.";
}

function screenReason({ task, feature: { slug, design } }, paths, ctx) {
  const file = paths.find((p) => isScreenCode(ctx.root, p));
  if (!file) return null;
  const how = design === "gone" ? "" : ` ${howToApprove(ctx.root, slug, task.id, design)}`;
  const orSkip = design === "missing" || design === "unkeyed" ? ` Only when the task has no drafts and design-sync says it needs no design (a small feature without a new screen, or nothing a user sees changes), write "- <date> design: <why>" there instead.` : "";
  return `the design of feature "${slug}" (${task.id}) is not approved, so ${file}, code of an app with screens, cannot change yet: ${GAPS[design]}. ` +
    `Follow .claude/skills/design-sync/SKILL.md; ${designFolder(ctx.root)}/ is open.${how}${orSkip}`;
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  let reason = null;
  try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
    reason = decide(input, { root, cwd: input.cwd || root });
  } catch {}
  if (reason) {
    process.stderr.write(`pmaster plan gate blocked: ${reason}\n`);
    process.exit(2);
  }
  process.exit(0);
}
