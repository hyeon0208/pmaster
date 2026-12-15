#!/usr/bin/env node
// Docs guard (docs-guard). One hook file for three events:
//   PreToolUse   a change to a file whose required docs (scripts/lib/docs-index.mjs requiredDocs) are not read, or
//                changed since the read, is blocked with the doc names. Whether a doc was read comes from the session's
//                own transcript (the hook input's transcript_path), not from a state file: the Read results there give
//                the lines the agent saw, and a doc counts as read when those lines, put together, are the whole file
//                as it is now. Reads in parts add up. The agent's own Write (its whole content) and Edit (applied to
//                what it already knew) count as known content, so its own change never asks for a re-read. Only what
//                comes after the last compact boundary counts, so a compacted conversation reads docs again; /clear
//                starts a new transcript. A subagent sees only its own transcript (<session>/subagents/agent-<id>.jsonl),
//                so its reads unlock only its own changes. progress.md is an append-only log the agent and the Stop hook
//                keep writing, so for it any read in the transcript counts.
//   PostToolUse  a write to docs/topics or docs/adr rebuilds docs/INDEX.md.
//   SessionStart lists the docs (one line each, no bodies) and the task in progress, and removes the read records of
//                earlier versions (.pmaster/state/docs-read/).
// Reads only count through the Read tool (not cat). First layer like plan-gate: a script that writes files itself gets
// through. Fails open: an error, or a transcript that cannot be read, never blocks work (the latter is warned).
import { existsSync, readFileSync, realpathSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectDocs, docsOn, requiredDocs, writeIndex } from "./docs-index.mjs";
import { targets } from "./plan-gate.mjs";
import { activeState } from "./task-state.mjs";

const EDIT_TOOLS = ["Edit", "Write", "MultiEdit", "NotebookEdit"];

function real(p) {
  let head = p;
  const tail = [];
  while (!existsSync(head) && path.dirname(head) !== head) { tail.unshift(path.basename(head)); head = path.dirname(head); }
  try { return path.join(realpathSync(head), ...tail); } catch { return p; }
}
function rel(abs, root) {
  const r = path.relative(real(root), real(abs)).split(path.sep).join("/");
  return r === "" || r.startsWith("..") || path.isAbsolute(r) ? null : r;
}
// progress.md is an append-only log: any read in the session counts, and later appends do not ask for a re-read.
const isLog = (r) => /^product\/features\/[^/]+\/progress\.md$/.test(r);

// The transcript of the agent making the call: a subagent's own file when there is one, else the session's file
// (filtered to that agent's entries). null when there is nothing to read.
function transcriptOf(input) {
  const main = input.transcript_path;
  if (typeof main !== "string" || !main) return null;
  if (!input.agent_id) return existsSync(main) ? { file: main, keep: (e) => e.isSidechain !== true } : null;
  const own = [input.agent_transcript_path, path.join(path.dirname(main), path.basename(main, ".jsonl"), "subagents", `agent-${input.agent_id}.jsonl`)]
    .find((f) => typeof f === "string" && existsSync(f));
  if (own) return { file: own, keep: () => true };
  return existsSync(main) ? { file: main, keep: (e) => e.agentId === input.agent_id } : null;
}

const fromText = (text) => {
  const lines = text.split("\n");
  return { total: lines.length, lines };
};
const complete = (k) => k.lines.length === k.total && k.lines.every((l) => l !== undefined);

// What the agent knows of each wanted doc: { total, lines } with undefined for lines it has not seen. Map or null.
export function knownDocs(input, root, wanted) {
  const t = transcriptOf(input);
  if (!t) return null;
  let text;
  try {
    text = readFileSync(t.file, "utf8");
  } catch {
    return null;
  }
  const names = [...new Set([...wanted].map((w) => path.basename(w)))];
  let known = new Map();
  for (const line of text.split("\n")) {
    if (line.includes('"compact_boundary"')) {
      try {
        const e = JSON.parse(line);
        if (e.type === "system" && e.subtype === "compact_boundary" && t.keep(e)) known = new Map();
      } catch {}
      continue;
    }
    if (!line.includes('"toolUseResult"') || !names.some((n) => line.includes(n))) continue;
    let e;
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    const r = e?.toolUseResult;
    if (!r || typeof r !== "object" || !t.keep(e)) continue;
    const file = r.file?.filePath ?? r.filePath;
    if (typeof file !== "string") continue;
    const doc = rel(path.resolve(input.cwd ?? root, file), root);
    if (!doc || !wanted.has(doc)) continue;
    const f = r.file;
    if (f && typeof f.content === "string" && typeof f.totalLines === "number" && typeof f.numLines === "number") {
      // A Read: its lines go into place; a different line count means another version of the file.
      let k = known.get(doc);
      if (!k || k.total !== f.totalLines) k = { total: f.totalLines, lines: new Array(f.totalLines).fill(undefined) };
      const start = (f.startLine ?? 1) - 1;
      const got = f.content.split("\n");
      for (let i = 0; i < Math.max(f.numLines, 1) && i < got.length; i++) k.lines[start + i] = got[i];
      known.set(doc, k);
    } else if (typeof r.content === "string" && (r.type === "create" || r.type === "update")) {
      known.set(doc, fromText(r.content)); // the agent's own Write
    } else if (typeof r.oldString === "string" && typeof r.newString === "string") {
      // The agent's own Edit carries what it knew over to the new content; a doc it had not read whole stays unread.
      const k = known.get(doc);
      const before = k && complete(k) ? k.lines.join("\n") : null;
      if (before === null || !before.includes(r.oldString)) known.delete(doc);
      else known.set(doc, fromText(r.replaceAll ? before.split(r.oldString).join(r.newString) : before.replace(r.oldString, () => r.newString)));
    }
  }
  return known;
}

const ranges = (k) => {
  const out = [];
  k.lines.forEach((l, i) => {
    if (l === undefined) return;
    const last = out.at(-1);
    if (last && last[1] === i) last[1] = i + 1;
    else out.push([i + 1, i + 1]);
  });
  return out;
};

export function postToolUse(input, root) {
  if (!EDIT_TOOLS.includes(input.tool_name)) return;
  const ti = input.tool_input ?? {};
  const file = ti.file_path ?? ti.notebook_path;
  if (typeof file !== "string") return;
  const r = rel(path.resolve(input.cwd ?? root, file), root);
  if (r !== null && /^docs\/(topics|adr)\/[^/]+\.md$/.test(r) && docsOn(root)) writeIndex(root);
}

export function preToolUse(input, root, warn = (m) => process.stderr.write(`${m}\n`)) {
  const need = new Map();
  for (const abs of targets(input, { root, cwd: input.cwd ?? root })) {
    const r = rel(abs, root);
    if (r === null) continue;
    const docs = requiredDocs(root, r).filter(({ doc }) => !need.has(doc));
    if (!docs.length) continue;
    const known = knownDocs(input, root, new Set(docs.map((d) => d.doc)));
    if (known === null) {
      warn(`pmaster docs guard: could not read this session's transcript, so whether ${docs.map((d) => d.doc).join(", ")} were read was not checked.`);
      return null;
    }
    for (const { doc, why } of docs) {
      if (need.has(doc)) continue;
      const k = known.get(doc);
      let now;
      try {
        now = readFileSync(path.join(root, doc), "utf8").split("\n");
      } catch {
        continue;
      }
      if (!k) need.set(doc, `${why}; not read in this session`);
      else if (isLog(doc)) continue;
      else if (k.total !== now.length || k.lines.some((l, i) => l !== undefined && l !== now[i])) need.set(doc, `${why}; changed since you read it`);
      else if (!complete(k)) need.set(doc, `${why}; only lines ${ranges(k).map((x) => x.join("-")).join(", ")} of ${k.total} read`);
    }
    if (need.size) return `${r} needs these docs read first with the Read tool (whole file): ` +
      [...need].map(([d, w]) => `${d} (${w})`).join(", ") + ". Read them, then retry.";
  }
  return null;
}

export function sessionStart(input, root) {
  // Read records of earlier versions: no longer used, and never counted as reads.
  try {
    rmSync(path.join(root, ".pmaster", "state", "docs-read"), { recursive: true, force: true });
  } catch {}
  const lines = [];
  const docs = docsOn(root) ? collectDocs(root) : [];
  if (docs.length) {
    lines.push("Project docs (read a doc with the Read tool when its line applies; editing code under a topic's paths is blocked until it is read):");
    for (const d of docs) lines.push(`- ${d.rel} — ${d.description || "(no description)"}`);
  }
  const state = activeState(root);
  if (state) lines.push(`In progress: ${state.task.id}${state.feature ? ` (feature ${state.feature.slug}: product/features/${state.feature.slug}/)` : ""}`);
  return lines.length ? lines.join("\n") : null;
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  let reason = null;
  try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
    const ev = input.hook_event_name;
    if (ev === "PostToolUse") postToolUse(input, root);
    else if (ev === "PreToolUse") reason = preToolUse(input, root);
    else if (ev === "SessionStart") {
      const text = sessionStart(input, root);
      if (text) process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } })}\n`);
    }
  } catch {}
  if (reason) {
    process.stderr.write(`pmaster docs guard blocked: ${reason}\n`);
    process.exit(2);
  }
  process.exit(0);
}
