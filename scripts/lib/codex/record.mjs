// Reads Codex's record of a conversation ($CODEX_HOME/sessions/…/rollout-*.jsonl, the hook input's transcript_path), as
// codex-cli 0.163.0 writes it: which folder a shell command runs in, and which docs the AI has read (codex-basic-flow).
import { closeSync, fstatSync, openSync, readFileSync } from "node:fs";
import path from "node:path";
import { realish } from "../protected-paths.mjs";
import { linesOf } from "../transcript-lines.mjs";
import { shellCallsOf } from "./script.mjs";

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

// What an `exec` script or a wait for it wrote says first: "Script completed", or "Script running with cell ID 3". A call
// that was interrupted says something else.
const cellOf = (text) => /^Script running with cell ID (\S+)/.exec(text ?? "")?.[1];
const endedIn = (text) => /^Script (?!running)/.test(text ?? "");
const isScript = (payload) => payload.type === "custom_tool_call" && payload.name === "exec";
const isWait = (payload) => payload.type === "function_call" && payload.name === "wait";
const SCRIPTS = ['"name":"exec"', '"name":"wait"'];
const firstText = (output) => (typeof output === "string" ? output : output?.find?.((x) => typeof x?.text === "string")?.text);

// The scripts that have not ended yet, as { text, cell }: any of them may make the next call. A script has a cell once it
// went on in the background; until then the turn waits for it, so it ends with its own output, whatever that says, and with
// the turn. In the background it ends when a wait says so.
function runningScripts(file) {
  const running = new Map(); // by call id
  const waits = new Map(); // call id of a wait -> the call id of its script
  const ofCell = (cell) => [...running].find(([, script]) => script.cell === cell)?.[0];
  for (const { payload } of entries(file, () => [...SCRIPTS, '"task_started"', ...running.keys(), ...waits.keys()], () => 0)) {
    if (isScript(payload)) running.set(payload.call_id, { text: String(payload.input) });
    else if (isWait(payload)) waits.set(payload.call_id, ofCell(String(parsed(payload.arguments)?.cell_id)));
    else if (payload.type === "task_started") for (const [id, script] of running) { if (!script.cell) running.delete(id); }
    else if (/_output$/.test(payload.type)) {
      const said = firstText(payload.output);
      const own = running.get(payload.call_id);
      if (own && cellOf(said)) {
        running.delete(ofCell(cellOf(said))); // a session opened again counts its cells anew
        own.cell = cellOf(said);
      } else if (own) running.delete(payload.call_id);
      else if (endedIn(said)) running.delete(waits.get(payload.call_id));
      waits.delete(payload.call_id);
    }
  }
  return [...running.values()];
}

// { calls }: every way the record allows for this shell call, as [{ workdir, tty, shell }], none when the record does not
// have it. A model that calls tools itself leaves the call under the hook's id, written down before the hook runs, so near
// the end. A model that calls them from an `exec` script leaves only the script, and the calls in it that can be this
// command count. { how }: a script that may make the call cannot be read, and what to do about it.
export function shellCalls(file, id, command) {
  if (typeof file !== "string" || !id) return { calls: [] };
  try {
    for (const from of [(size) => Math.max(0, size - NEAR_THE_END), () => 0]) {
      for (const { payload } of entries(file, () => [id], from)) if (payload.type === "function_call" && payload.call_id === id) return { calls: [parsed(payload.arguments)].filter(Boolean) };
    }
    const scripts = runningScripts(file).filter(({ text }) => /exec_command|tools/.test(text)).map(({ text, cell }) => ({ cell, ...shellCallsOf(text) }));
    const unread = scripts.find(({ how }) => how);
    if (unread) return { how: unread.cell ? `the script that still runs as cell ${unread.cell} cannot be read. Wait for it to end, or end it: the wait tool with cell_id "${unread.cell}" and terminate: true` : `in the script, ${unread.how}` };
    return { calls: scripts.flatMap(({ calls }) => calls).filter((c) => c.cmd === null || c.cmd === command) };
  } catch {
    return { calls: [] }; // no record: the caller blocks
  }
}

const afterHeader = (text) => {
  const at = text.indexOf("Output:\n");
  return at < 0 ? text : text.slice(at + "Output:\n".length);
};
const textsIn = (value) => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(textsIn) : []);
// The texts the model got for a call; null when they are in a form not known here. A script shows each text apart, and an
// object (the whole result of a command) as JSON.
function textsOf(output) {
  if (typeof output === "string") return [afterHeader(output)];
  if (!Array.isArray(output)) return null;
  const texts = output.filter((x) => typeof x?.text === "string").map((x) => x.text);
  if (!texts.length) return output.length ? null : [];
  return [afterHeader(texts[0]), ...texts.slice(1)].flatMap((text) => { const value = parsed(text); return value && typeof value === "object" ? textsIn(value) : [text]; }).filter(Boolean);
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

// What a patch left in a file, piece by piece, from the record of the change (a new file whole, else a unified diff).
function piecesOf({ type, content, unified_diff: diff }) {
  if (type === "add") return [{ lines: String(content).split("\n"), removed: [] }];
  return String(diff ?? "").split(/^@@.*\n/m).slice(1).map((piece) => {
    const lines = piece.replace(/\n$/, "").split("\n");
    return { lines: lines.filter((l) => /^[ +]/.test(l)).map((l) => l.slice(1)), removed: lines.filter((l) => l.startsWith("-")).map((l) => l.slice(1)) };
  });
}

// What the AI knows of each wanted doc, in the form of docs-guard.mjs knownDocs: the outputs of shell commands and scripts
// that name the doc, and the AI's own patches, since the conversation was last compacted. null when the record cannot be read.
export function docsRead(input, root, wanted) {
  const docs = [...wanted].map((doc) => ({ doc, name: path.basename(doc), file: realish(path.resolve(root, doc)), shown: [], removed: new Set(), drift: false }));
  const calls = new Map(); // call id -> the docs it names; a script may give more than one output
  const cells = new Map(); // cell id of a script that still runs -> the docs it names
  const forget = () => { calls.clear(); cells.clear(); for (const d of docs) Object.assign(d, { shown: [], removed: new Set(), drift: false }); };
  const changed = (changes) => {
    for (const [file, change] of Object.entries(changes)) {
      const d = docs.find((x) => x.file === realish(change.move_path ?? file));
      for (const { lines, removed } of d ? piecesOf(change) : []) {
        if (lines.length) d.shown.push(lines);
        for (const l of removed) d.removed.add(l);
      }
    }
  };
  const answered = (payload) => {
    const texts = textsOf(payload.output);
    const cell = cellOf(firstText(payload.output));
    if (cell) cells.set(cell, calls.get(payload.call_id));
    for (const d of calls.get(payload.call_id)) {
      if (texts === null) d.drift = true;
      else d.shown.push(...texts.flatMap((t) => [...readings(t)]));
    }
  };
  const naming = (text) => docs.filter((d) => String(text).includes(d.name));
  try {
    const needles = () => ['"compacted"', '"name":"wait"', ...docs.map((d) => d.name), ...calls.keys()];
    for (const { type, payload } of entries(input.transcript_path, needles, () => 0)) {
      if (type === "compacted") forget();
      else if (isWait(payload)) calls.set(payload.call_id, cells.get(String(parsed(payload.arguments)?.cell_id)) ?? []);
      else if (payload.type === "function_call") calls.set(payload.call_id, naming(payload.arguments));
      else if (isScript(payload)) calls.set(payload.call_id, naming(payload.input));
      else if (payload.item?.type === "FileChange" && payload.item.status === "completed") changed(payload.item.changes ?? {});
      else if (/_output$/.test(payload.type) && calls.has(payload.call_id)) answered(payload);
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
