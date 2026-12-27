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
//   PostToolUse  a write to a doc the index (docs/wiki/index.md) is made from rebuilds it.
//   SessionStart lists the docs (one line each, no bodies; of the wiki only the pages code needs read first), how to answer a question and the task in progress, and removes the read records of
//                earlier versions (.pmaster/state/docs-read/).
// Reads only count through the Read tool (not cat). First layer like plan-gate: a script that writes files itself gets
// through. Fails open: an error, or a transcript that cannot be read, never blocks work (the latter is warned).
import { closeSync, existsSync, fstatSync, openSync, readFileSync, readSync, realpathSync, rmSync } from "node:fs";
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

// A transcript can be hundreds of MB, so it is read in pieces and never whole (records-cleanup-fixes). Reading starts
// after the agent's last compact boundary (all before it is forgotten anyway), found by looking backwards. The lines
// come in runs of whole lines; a run that holds none of the needles (doc names, compact_boundary, ids of Reads waiting
// for their result) has no line the loop below would look at, so it is skipped without being decoded.
export const CHUNK = 4 * 1024 * 1024;
const BOUNDARY = Buffer.from('"compact_boundary"');
const MAX_BOUNDARY_LINE = 1024 * 1024; // a compact boundary entry is a short line; a longer one is something else

// The entry of the line holding byte o, and where the next line starts; null when it is not a short JSON line.
function lineAt(fd, o, size) {
  const from = Math.max(0, o - MAX_BOUNDARY_LINE);
  const b = Buffer.alloc(Math.min(size, o + MAX_BOUNDARY_LINE) - from);
  readSync(fd, b, 0, b.length, from);
  const s = o > from ? b.lastIndexOf(10, o - from - 1) : -1;
  const e = b.indexOf(10, o - from);
  if ((s === -1 && from > 0) || (e === -1 && from + b.length < size)) return null;
  try {
    return { entry: JSON.parse(b.subarray(s + 1, e === -1 ? b.length : e).toString("utf8")), next: e === -1 ? size : from + e + 1 };
  } catch {
    return null;
  }
}

// Where the lines after the agent's last compact boundary start (0 when there is none).
function afterLastBoundary(fd, keep) {
  const size = fstatSync(fd).size;
  const buf = Buffer.alloc(CHUNK + BOUNDARY.length);
  for (let end = size; end > 0; end -= CHUNK) {
    const start = Math.max(0, end - CHUNK);
    const win = buf.subarray(0, readSync(fd, buf, 0, Math.min(size, end + BOUNDARY.length - 1) - start, start));
    for (let i = win.lastIndexOf(BOUNDARY); i !== -1; i = i > 0 ? win.lastIndexOf(BOUNDARY, i - 1) : -1) {
      const at = lineAt(fd, start + i, size);
      if (at && at.entry?.type === "system" && at.entry.subtype === "compact_boundary" && keep(at.entry)) return at.next;
    }
  }
  return 0;
}

function* linesOf(fd, needles, pos) {
  const buf = Buffer.alloc(CHUNK);
  let carry = []; // pieces of a line not finished yet
  const lines = function* (bytes) {
    if (bytes.length && needles().some((n) => bytes.includes(n))) yield* bytes.toString("utf8").split("\n");
  };
  for (let n; (n = readSync(fd, buf, 0, CHUNK, pos)) > 0; pos += n) {
    const piece = buf.subarray(0, n);
    const nl = piece.lastIndexOf(10);
    if (nl === -1) {
      carry.push(Buffer.from(piece));
      continue;
    }
    const whole = Buffer.concat([...carry, piece.subarray(0, nl + 1)]);
    carry = [Buffer.from(piece.subarray(nl + 1))];
    yield* lines(whole);
  }
  yield* lines(Buffer.concat(carry));
}

const fromText = (text) => {
  const lines = text.split("\n");
  return { total: lines.length, lines };
};
const complete = (k) => k.lines.length === k.total && k.lines.every((l) => l !== undefined);

// What the agent knows of each wanted doc: { total, lines } with undefined for lines it has not seen. Map or null.
// `drift` holds the docs whose Read (after the last compact boundary) got a result that is not an error but whose shape is
// not understood (Claude Code's transcript format changed). A Read with no result yet, or an error result, is not read.
export function knownDocs(input, root, wanted) {
  const t = transcriptOf(input);
  if (!t) return null;
  let fd;
  try {
    fd = openSync(t.file, "r");
  } catch {
    return null;
  }
  const names = [...new Set([...wanted].map((w) => path.basename(w)))];
  let known = new Map();
  let calls = new Map(); // tool_use id of a Read of a wanted doc -> the doc, until its result comes
  let drift = new Set();
  try {
    for (const line of linesOf(fd, () => [...names, '"compact_boundary"', ...calls.keys()], afterLastBoundary(fd, t.keep))) {
      if (line.includes('"compact_boundary"')) {
        try {
          const e = JSON.parse(line);
          if (e.type === "system" && e.subtype === "compact_boundary" && t.keep(e)) {
            known = new Map();
            calls = new Map();
            drift = new Set();
          }
        } catch {}
        continue;
      }
      if (line.includes('"tool_use"') && line.includes('"Read"') && names.some((n) => line.includes(n))) {
        try {
          const e = JSON.parse(line);
          if (e.type === "assistant" && t.keep(e)) {
            for (const c of e.message?.content ?? []) {
              if (c?.type !== "tool_use" || c.name !== "Read" || typeof c.input?.file_path !== "string") continue;
              const doc = rel(path.resolve(input.cwd ?? root, c.input.file_path), root);
              if (doc && wanted.has(doc) && typeof c.id === "string") calls.set(c.id, doc);
            }
          }
        } catch {}
        continue;
      }
      if (!line.includes('"toolUseResult"') || !(names.some((n) => line.includes(n)) || [...calls.keys()].some((id) => line.includes(id)))) continue;
      let e;
      try {
        e = JSON.parse(line);
      } catch {
        continue;
      }
      if (!t.keep(e)) continue;
      const res = Array.isArray(e.message?.content) ? e.message.content.find((x) => x?.type === "tool_result") : null;
      const callDoc = res?.tool_use_id ? calls.get(res.tool_use_id) : undefined;
      if (callDoc) calls.delete(res.tool_use_id);
      const r = e.toolUseResult;
      if (!r || typeof r !== "object" || res?.is_error) continue; // an error result (a string) reads nothing
      const file = r.file?.filePath ?? r.filePath;
      const doc = typeof file === "string" ? rel(path.resolve(input.cwd ?? root, file), root) : null;
      if (!doc || !wanted.has(doc)) {
        if (callDoc) drift.add(callDoc); // a Read answered without an error, in a shape this guard does not know
        continue;
      }
      const f = r.file;
      if (callDoc && !(f && typeof f.content === "string" && typeof f.totalLines === "number" && typeof f.numLines === "number")) {
        drift.add(callDoc);
      } else if (f && typeof f.content === "string" && typeof f.totalLines === "number" && typeof f.numLines === "number") {
        // A Read: its lines go into place; a different line count means another version of the file.
        let k = known.get(doc);
        if (!k || k.total !== f.totalLines) k = { total: f.totalLines, lines: new Array(f.totalLines).fill(undefined) };
        const start = (f.startLine ?? 1) - 1;
        const got = f.content.split("\n");
        for (let i = 0; i < Math.max(f.numLines, 1) && i < got.length; i++) k.lines[start + i] = got[i];
        known.set(doc, k);
      } else if (typeof r.content === "string" && (r.type === "create" || r.type === "update")) {
        known.set(doc, fromText(r.content)); // the agent's own Write
      } else if ((typeof r.oldString === "string" && typeof r.newString === "string") || Array.isArray(r.edits)) {
        // The agent's own Edit (or MultiEdit) carries what it knew over to the new content; a doc it had not read whole
        // stays unread. progress.md is an append-only log: whatever read it had stays.
        if (isLog(doc)) continue;
        const edits = Array.isArray(r.edits)
          ? r.edits.map((x) => ({ from: x?.old_string ?? x?.oldString, to: x?.new_string ?? x?.newString, all: x?.replace_all ?? x?.replaceAll }))
          : [{ from: r.oldString, to: r.newString, all: r.replaceAll }];
        const k = known.get(doc);
        let text = k && complete(k) ? k.lines.join("\n") : null;
        for (const x of edits) {
          if (text === null || typeof x.from !== "string" || typeof x.to !== "string" || !text.includes(x.from)) {
            text = null;
            break;
          }
          text = x.all ? text.split(x.from).join(x.to) : text.replace(x.from, () => x.to);
        }
        if (text === null) known.delete(doc);
        else known.set(doc, fromText(text));
      }
    }
  } catch {
    return null;
  } finally {
    closeSync(fd);
  }
  known.drift = drift;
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
  if (r !== null && /^(docs\/((topics|adr)\/[^/]+|wiki\/.+)\.md|product\/.+|(frontend\/)?design\/.+)$/.test(r) && docsOn(root)) writeIndex(root);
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
      if (!k && known.drift.has(doc)) {
        // Read answered without an error, but in a shape this guard does not know: Claude Code's transcript format has
        // probably changed, and re-reading would not help, so this is not blocked. A Read with no result yet (sent in the
        // same response) or an error result stays unread and blocks.
        warn(`pmaster docs guard: ${doc} was read, but its Read result in the transcript could not be understood (has Claude Code's transcript format changed? see docs/adr/0003); not checked.`);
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

const WIKI_INDEX = "docs/wiki/index.md"; // not from docs-index.mjs: a project may keep an older one that does not export it
const ASK_SKILL = ".claude/skills/pmx-ask/SKILL.md";
export function sessionStart(input, root) {
  // Read records of earlier versions: no longer used, and never counted as reads.
  try {
    rmSync(path.join(root, ".pmaster", "state", "docs-read"), { recursive: true, force: true });
  } catch {}
  const lines = [];
  const docs = docsOn(root) ? collectDocs(root).filter((d) => d.kind !== "wiki" || d.paths.length) : [];
  if (docs.length) {
    lines.push("Project docs (read a doc with the Read tool when its line applies; editing code under the paths of a topic or wiki page is blocked until it is read):");
    for (const d of docs) lines.push(`- ${d.rel} — ${d.description || "(no description)"}`);
  }
  if (docsOn(root) && existsSync(path.join(root, WIKI_INDEX))) lines.push(`${WIKI_INDEX} lists every page of the service wiki (policy, features, screens, architecture, operations, decisions, lessons): look there before you answer a question about this service, plan, or change how it behaves.`);
  if (docsOn(root) && existsSync(path.join(root, ASK_SKILL))) lines.push(`When the person asks a question about this service or its code (how it works, why it is so, what is planned), read ${ASK_SKILL} and answer that way.`);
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
    else if (ev === "PreToolUse") {
      // A warning reaches the agent as additional context (stderr of an allowed call is not shown to it).
      const warnings = [];
      reason = preToolUse(input, root, (m) => warnings.push(m));
      if (warnings.length) {
        process.stderr.write(`${warnings.join("\n")}\n`);
        if (!reason) process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: warnings.join("\n") } })}\n`);
      }
    }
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
