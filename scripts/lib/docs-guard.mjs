#!/usr/bin/env node
// Docs guard (docs-guard). One hook file for three events:
//   PostToolUse  a Read records which lines of the file were read, with its content hash; reads in parts add up, and
//                the whole file counts as read once every line is covered. The agent's own Write records the new
//                content as read, and its Edit of a recorded doc moves the hash along (its own change never asks for
//                a re-read). A write to docs/topics or docs/adr rebuilds docs/INDEX.md.
//   PreToolUse   a change to a file whose required docs (scripts/lib/docs-index.mjs requiredDocs) are not read, or
//                changed since the read, is blocked with the doc names. progress.md is an append-only log the agent
//                and the Stop hook keep writing, so for it only "read in this session" counts.
//   SessionStart lists the docs (one line each, no bodies) and the task in progress; after compact or clear the
//                session's read records are dropped, so docs are read again.
// Records live in .pmaster/state/docs-read/<session_id>[__<agent_id>].json: one per agent, because a subagent's
// context is not the main agent's (its reads unlock only its own changes, and the main agent's reads not its). Reads only count through the Read tool (not cat). First layer like plan-gate: a script that
// writes files itself gets through. Fails open: an error never blocks work.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectDocs, docsOn, requiredDocs, writeIndex } from "./docs-index.mjs";
import { targets } from "./plan-gate.mjs";
import { activeState } from "./task-state.mjs";

const EDIT_TOOLS = ["Edit", "Write", "MultiEdit", "NotebookEdit"];
const WEEK = 7 * 24 * 3600 * 1000;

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
const hash = (root, r) => { try { return createHash("sha256").update(readFileSync(path.join(root, r))).digest("hex"); } catch { return null; } };
const stateDir = (root) => path.join(root, ".pmaster", "state", "docs-read");
const safe = (s) => String(s).replace(/[^\w.-]/g, "_");
const stateFile = (root, input) => path.join(stateDir(root), `${safe(input.session_id)}${input.agent_id ? `__${safe(input.agent_id)}` : ""}.json`);
function load(root, input) { try { return JSON.parse(readFileSync(stateFile(root, input), "utf8")); } catch { return {}; } }
function save(root, input, data) {
  mkdirSync(stateDir(root), { recursive: true });
  writeFileSync(stateFile(root, input), `${JSON.stringify(data, null, 1)}\n`);
}
// progress.md is an append-only log: any read in the session counts, and later appends do not ask for a re-read.
const isLog = (r) => /^product\/features\/[^/]+\/progress\.md$/.test(r);

// Merged [start, end] line ranges. A record is { hash, total, ranges }; full = one range covering 1..total.
function addRange(ranges, s, e) {
  const all = [...ranges, [s, e]].sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const r of all) {
    const last = out.at(-1);
    if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]);
    else out.push([...r]);
  }
  return out;
}
const isRead = (rec, r) => Boolean(rec) && (isLog(r) || (rec.ranges?.length === 1 && rec.ranges[0][0] <= 1 && rec.ranges[0][1] >= rec.total));

export function postToolUse(input, root) {
  if (!input.session_id) return;
  const ti = input.tool_input ?? {};
  const file = ti.file_path ?? ti.notebook_path;
  if (typeof file !== "string") return;
  const r = rel(path.resolve(input.cwd ?? root, file), root);
  if (r === null) return;
  const data = load(root, input);
  const h = hash(root, r);
  if (input.tool_name === "Read") {
    const f = input.tool_response?.file;
    // Text reads only (an image or PDF read has no line counts and does not count).
    if (!f || typeof f.totalLines !== "number" || typeof f.numLines !== "number") return;
    const start = f.startLine ?? 1;
    const old = data[r]?.hash === h ? data[r].ranges : [];
    data[r] = { hash: h, total: f.totalLines, ranges: addRange(old, start, start + Math.max(f.numLines, 1) - 1) };
  } else if (input.tool_name === "Write") {
    const total = readFileSync(path.join(root, r), "utf8").split("\n").length;
    data[r] = { hash: h, total, ranges: [[1, total]] };
  } else if (EDIT_TOOLS.includes(input.tool_name)) {
    if (!data[r]) return;
    const total = readFileSync(path.join(root, r), "utf8").split("\n").length;
    data[r] = isRead(data[r], r) ? { hash: h, total, ranges: [[1, total]] } : { ...data[r], hash: h };
  } else return;
  save(root, input, data);
  if (input.tool_name !== "Read" && /^docs\/(topics|adr)\/[^/]+\.md$/.test(r) && docsOn(root)) writeIndex(root);
}

export function preToolUse(input, root) {
  const data = input.session_id ? load(root, input) : {};
  const need = new Map();
  for (const abs of targets(input, { root, cwd: input.cwd ?? root })) {
    const r = rel(abs, root);
    if (r === null) continue;
    for (const { doc, why } of requiredDocs(root, r)) {
      if (need.has(doc)) continue;
      const rec = data[doc];
      if (!rec) need.set(doc, `${why}; not read in this session`);
      else if (!isLog(doc) && rec.hash !== hash(root, doc)) need.set(doc, `${why}; changed since you read it`);
      else if (!isRead(rec, doc)) need.set(doc, `${why}; only lines ${rec.ranges.map((x) => x.join("-")).join(", ")} of ${rec.total} read`);
    }
    if (need.size) return `${r} needs these docs read first with the Read tool (whole file): ` +
      [...need].map(([d, w]) => `${d} (${w})`).join(", ") + ". Read them, then retry.";
  }
  return null;
}

export function sessionStart(input, root) {
  const drop = ["compact", "clear"].includes(input.source) && input.session_id ? safe(input.session_id) : null;
  try {
    for (const f of readdirSync(stateDir(root))) {
      const p = path.join(stateDir(root), f);
      if ((drop && (f === `${drop}.json` || f.startsWith(`${drop}__`))) || Date.now() - statSync(p).mtimeMs > WEEK) rmSync(p, { force: true });
    }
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
