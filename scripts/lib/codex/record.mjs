// Reads Codex's record of a conversation ($CODEX_HOME/sessions/…/rollout-*.jsonl, the hook input's transcript_path), as
// codex-cli 0.163.0 writes it: which folder a shell command runs in, and which docs the AI has read (codex-basic-flow).
import { closeSync, fstatSync, openSync, readFileSync } from "node:fs";
import path from "node:path";
import { linesOf } from "../transcript-lines.mjs";
import { parsePatch } from "./patch.mjs";

const NEAR_THE_END = 8 * 1024 * 1024;
const parsed = (text) => { try { return JSON.parse(text); } catch { return null; } };

function* entries(file, needles, from) {
  const fd = openSync(file, "r");
  try {
    for (const line of linesOf(fd, needles, from(fstatSync(fd).size))) {
      const entry = needles().some((n) => line.includes(n)) ? parsed(line) : null;
      if (entry?.payload) yield entry;
    }
  } finally {
    closeSync(fd);
  }
}

// The arguments of the shell call with this id ({ cmd, workdir, tty, shell, … }), or null. Codex writes a call down before
// it runs the hook, so it is near the end.
export function shellCall(file, id) {
  if (typeof file !== "string" || !id) return null;
  try {
    for (const from of [(size) => Math.max(0, size - NEAR_THE_END), () => 0]) {
      for (const { payload } of entries(file, () => [id], from)) if (payload.type === "function_call" && payload.call_id === id) return parsed(payload.arguments);
    }
  } catch {
    // no record: the caller blocks
  }
  return null;
}

// The text the model got for a call; null when it is in a form not known here.
function textOf(output) {
  const text = typeof output === "string" ? output : Array.isArray(output) && output.every((x) => typeof x?.text === "string") ? output.map((x) => x.text).join("\n") : null;
  const at = text?.indexOf("Output:\n") ?? -1;
  return at < 0 ? text : text.slice(at + "Output:\n".length);
}

const NUMBERED = [/^\s*\d+\t/, /^\d+:/]; // cat -n and nl, grep -n and rg -n
function* readings(text) {
  const lines = text.replace(/\n$/, "").split("\n");
  yield lines;
  for (const re of NUMBERED) if (lines.some((l) => re.test(l))) yield lines.map((l) => l.replace(re, ""));
}

const ENOUGH = 5; // a shorter run of lines may be the same by chance
// Which lines of the doc as it is now were shown. An output has no line numbers, so runs of its lines are looked up in
// the doc: the whole output, the whole doc, or a run long enough. Two runs that follow each other in the doc but had other
// lines between them when they were shown mean that someone took those lines out since, unless the AI did (removed).
function linesShown(now, shown, removed) {
  const known = new Array(now.length).fill(undefined);
  const size = now.at(-1) === "" ? now.length - 1 : now.length;
  const places = new Map();
  for (let i = 0; i < size; i++) places.set(now[i], [...(places.get(now[i]) ?? []), i]);
  const runAt = (lines, from) => {
    let best = { length: 0, starts: [] };
    for (const p of places.get(lines[from]) ?? []) {
      let n = 1;
      while (from + n < lines.length && p + n < size && lines[from + n] === now[p + n]) n++;
      if (n > best.length) best = { length: n, starts: [p] };
      else if (n === best.length) best.starts.push(p);
    }
    return best;
  };
  for (const lines of shown) {
    let last = null;
    for (let at = 0; at < lines.length;) {
      const { length, starts } = runAt(lines, at);
      if (length < ENOUGH && length !== lines.length && length !== size) { at++; continue; }
      const cut = last && starts.includes(last.next) && lines.slice(last.at, at).some((l) => !removed.has(l));
      if (!cut) for (const p of starts) for (let i = p; i < p + length; i++) known[i] = now[i];
      at += length;
      last = { at, next: starts[0] + length };
    }
  }
  if (size < now.length && (size === 0 || known[size - 1] !== undefined)) known[size] = "";
  return known;
}

// What the AI knows of each wanted doc, in the form of docs-guard.mjs knownDocs: the outputs of shell commands that name the
// doc, and the AI's own patches, since the conversation was last compacted. null when the record cannot be read.
export function docsRead(input, root, wanted) {
  const docs = [...wanted].map((doc) => ({ doc, name: path.basename(doc), shown: [], removed: new Set(), drift: false }));
  const forget = () => { calls.clear(); for (const d of docs) Object.assign(d, { shown: [], removed: new Set(), drift: false }); };
  const calls = new Map(); // call id -> the docs it names, until its output comes
  const patched = (text, cwd) => {
    for (const part of parsePatch(text) ?? []) {
      const d = docs.find((x) => path.resolve(root, x.doc) === path.resolve(cwd, part.to ?? part.file));
      for (const hunk of d ? part.hunks : []) {
        if (hunk.lines.length) d.shown.push(hunk.lines);
        for (const l of hunk.removed) d.removed.add(l);
      }
    }
  };
  try {
    for (const { type, payload } of entries(input.transcript_path, () => ['"compacted"', ...docs.map((d) => d.name), ...calls.keys()], () => 0)) {
      if (type === "compacted") forget();
      else if (payload.type === "function_call") calls.set(payload.call_id, docs.filter((d) => String(payload.arguments).includes(d.name)));
      else if (payload.type === "custom_tool_call" && payload.name === "apply_patch") patched(payload.input, input.cwd ?? root);
      else if (/_output$/.test(payload.type) && calls.has(payload.call_id)) {
        const text = textOf(payload.output);
        for (const d of calls.get(payload.call_id)) {
          if (text === null) d.drift = true;
          else d.shown.push(...readings(text));
        }
        calls.delete(payload.call_id);
      }
    }
  } catch {
    return null;
  }
  const known = new Map();
  for (const d of docs) {
    let now;
    try { now = readFileSync(path.join(root, d.doc), "utf8").split("\n"); } catch { continue; }
    const lines = linesShown(now, d.shown, d.removed);
    if (lines.some((l) => l !== undefined)) known.set(d.doc, { total: now.length, lines });
  }
  known.drift = new Set(docs.filter((d) => d.drift).map((d) => d.doc));
  return known;
}
