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
// Records live in .pmaster/state/docs-read/<session_id>[__<agent_id>]/<doc key>/<entry>.json: one folder per agent,
// because a subagent's context is not the main agent's (its reads unlock only its own changes, and the main agent's
// reads not its), and one new file per read, so hooks running at the same time never overwrite each other's record. Reads only count through the Read tool (not cat). First layer like plan-gate: a script that
// writes files itself gets through. Fails open: an error never blocks work.
import { createHash } from "node:crypto";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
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
const agentDir = (root, input) => path.join(stateDir(root), `${safe(input.session_id)}${input.agent_id ? `__${safe(input.agent_id)}` : ""}`);
const docDir = (root, input, r) => path.join(agentDir(root, input), createHash("sha256").update(r).digest("hex").slice(0, 16));

// Entries for one doc, oldest first: { hash, total, ranges, at }.
function entries(root, input, r) {
  const dir = docDir(root, input, r);
  let names = [];
  try { names = readdirSync(dir).filter((n) => n.endsWith(".json")); } catch { return []; }
  return names.flatMap((n) => { try { return [JSON.parse(readFileSync(path.join(dir, n), "utf8"))]; } catch { return []; } })
    .sort((a, b) => a.at - b.at);
}
// A new entry file, written whole and then renamed in, so a reader never sees half of it.
function addEntry(root, input, r, entry) {
  const dir = docDir(root, input, r);
  mkdirSync(dir, { recursive: true });
  const name = `${Date.now()}-${randomUUID()}`;
  writeFileSync(path.join(dir, `${name}.tmp`), JSON.stringify({ ...entry, at: Date.now() }));
  renameSync(path.join(dir, `${name}.tmp`), path.join(dir, `${name}.json`));
}
// The record of a doc for content `h`: all ranges read while it had that content, or null.
function record(list, h) {
  const same = list.filter((e) => e.hash === h);
  if (!same.length) return null;
  return { hash: h, total: same.at(-1).total, ranges: same.reduce((acc, e) => e.ranges.reduce((a, [s, t]) => addRange(a, s, t), acc), []) };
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
  const h = hash(root, r);
  if (input.tool_name === "Read") {
    const f = input.tool_response?.file;
    // Text reads only (an image or PDF read has no line counts and does not count).
    if (!f || typeof f.totalLines !== "number" || typeof f.numLines !== "number") return;
    const start = f.startLine ?? 1;
    addEntry(root, input, r, { hash: h, total: f.totalLines, ranges: [[start, start + Math.max(f.numLines, 1) - 1]] });
  } else if (input.tool_name === "Write") {
    const total = readFileSync(path.join(root, r), "utf8").split("\n").length;
    addEntry(root, input, r, { hash: h, total, ranges: [[1, total]] });
  } else if (EDIT_TOOLS.includes(input.tool_name)) {
    // The agent's own edit carries what it had read over to the new content (an unread doc stays unread).
    const list = entries(root, input, r);
    if (!list.length) return;
    const before = record(list, list.at(-1).hash);
    const total = readFileSync(path.join(root, r), "utf8").split("\n").length;
    addEntry(root, input, r, isRead(before, r) ? { hash: h, total, ranges: [[1, total]] } : { hash: h, total: before.total, ranges: before.ranges });
  } else return;
  if (input.tool_name !== "Read" && /^docs\/(topics|adr)\/[^/]+\.md$/.test(r) && docsOn(root)) writeIndex(root);
}

export function preToolUse(input, root) {
  const need = new Map();
  for (const abs of targets(input, { root, cwd: input.cwd ?? root })) {
    const r = rel(abs, root);
    if (r === null) continue;
    for (const { doc, why } of requiredDocs(root, r)) {
      if (need.has(doc)) continue;
      const list = input.session_id ? entries(root, input, doc) : [];
      const rec = isLog(doc) ? list.at(-1) : record(list, hash(root, doc));
      if (!list.length) need.set(doc, `${why}; not read in this session`);
      else if (!rec) need.set(doc, `${why}; changed since you read it`);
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
      if ((drop && (f === drop || f.startsWith(`${drop}__`))) || Date.now() - statSync(p).mtimeMs > WEEK) rmSync(p, { recursive: true, force: true });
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
