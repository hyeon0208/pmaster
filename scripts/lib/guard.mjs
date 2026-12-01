#!/usr/bin/env node
// PreToolUse guard (agent-flow). Reads the hook JSON on stdin and exits 2 to block a call that would
// write protected paths or bypass the workflow. First line of defence only: branch protection and CODEOWNERS are the real enforcement.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

// Protected paths (intent: 보호 경로). Relative to the project root.
const PROTECTED = [
  /^\.claude\//,
  /^\.githooks\//,
  /^scripts\/verify$/,
  /^scripts\/lib\//,
  /^scripts\/check-[^/]+$/,
  /^workflow\.(config|schema)\.json$/,
  /(^|\/)acceptance\.json$/,
  /^\.pmaster\/state\//,
  /(^|\/)eslint\.(config|rules)\.[cm]?[jt]s$/,
  /(^|\/)eslint-rules\.test\.ts$/,
];

export function isProtected(file) {
  if (!file) return false;
  const rel = path.relative(root, path.resolve(root, file)).split(path.sep).join("/");
  if (rel.startsWith("..")) return false;
  return PROTECTED.some((re) => re.test(rel));
}

function config() {
  const f = path.join(root, "workflow.config.json");
  try {
    return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
  } catch {
    return {};
  }
}

// Whether a direct push to main/dev is allowed. Only main strategy with autoPush may push main.
export function pushAllowed(branch, cfg = config()) {
  if (branch === "main") return cfg.branchStrategy !== "gitflow" && cfg.autoPush === true;
  if (branch === "dev") return false;
  return true;
}

const shellSplit = (cmd) => cmd.split(/&&|\|\||;|\||\n/).map((s) => s.trim()).filter(Boolean);
const tokens = (seg) => seg.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)?.map((t) => t.replace(/^["']|["']$/g, "")) ?? [];

// Returns a reason string when the command must be blocked, else null. Exported for tests.
export function checkBash(command, cfg = config(), depth = 0) {
  if (depth > 3) return null;
  for (const seg of shellSplit(command)) {
    // Output redirection into a protected file.
    for (const m of seg.matchAll(/(?:^|\s)\d?>>?\s*([^\s;&|]+)/g)) {
      if (isProtected(m[1])) return `writes a protected path (${m[1]})`;
    }
    const t = tokens(seg);
    if (t.length === 0) continue;
    const [bin, ...args] = t;
    const bare = path.basename(bin);

    // Nested shell: check the inner command too.
    if (/^(bash|sh|zsh)$/.test(bare) && (args[0] === "-c" || args[0] === "-lc")) {
      const inner = checkBash(args[1] ?? "", cfg, depth + 1);
      if (inner) return inner;
    }
    if (["tee", "mv", "cp", "sed", "truncate", "dd", "install"].includes(bare)) {
      const targets = bare === "sed" ? args.filter((a) => !a.startsWith("-")).slice(1) : args.filter((a) => !a.startsWith("-"));
      if (bare === "sed" && !args.some((a) => /^-i/.test(a))) continue;
      if (targets.some(isProtected)) return `${bare} writes a protected path`;
    }
    if (bare === "rm" && args.some((a) => /^-[a-zA-Z]*[rR]/.test(a) && /f/.test(a))) return "rm -rf is a large delete (not allowed through the agent)";
    if (bare === "git") {
      const [sub, ...rest] = args;
      if (sub === "push") {
        for (const r of rest.filter((a) => !a.startsWith("-"))) {
          const branch = r.split(":").pop().replace(/^refs\/heads\//, "");
          if (!pushAllowed(branch, cfg)) return `direct push to ${branch} is not allowed (open a PR)`;
        }
      }
      if (sub === "commit" && args.some((a) => a === "--no-verify" || a === "-n")) return "git commit --no-verify is not allowed";
      if (sub === "config" && rest.some((a) => /core\.hookspath|^alias\./i.test(a))) return "changing core.hooksPath or git aliases is not allowed";
      if (sub === "push" && args.some((a) => a === "--force" || a === "-f" || a === "--force-with-lease")) return "force push is not allowed";
    }
    if (bare === "gh") {
      if (args[0] === "pr" && args[1] === "merge") return "gh pr merge is not allowed (the user merges)";
      if (args[0] === "api" && args.some((a) => /merge/i.test(a))) return "gh api merge is not allowed (the user merges)";
    }
  }
  return null;
}

export function decide(input, cfg = config()) {
  const name = input.tool_name;
  const ti = input.tool_input ?? {};
  if (name === "Edit" || name === "Write" || name === "MultiEdit" || name === "NotebookEdit") {
    if (isProtected(ti.file_path ?? ti.notebook_path)) return `${name} writes a protected path (${ti.file_path ?? ti.notebook_path})`;
    return null;
  }
  if (name === "Bash") return checkBash(ti.command ?? "", cfg);
  return null;
}

// CLI entry: stdin hook JSON -> exit 2 with a reason on stderr when blocked.
if (import.meta.url === `file://${process.argv[1]}`) {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    process.exit(0);
  }
  const reason = decide(input);
  if (reason) {
    process.stderr.write(`agent-flow guard blocked: ${reason}. Protected paths and direct merges are changed by a person through review.\n`);
    process.exit(2);
  }
  process.exit(0);
}
