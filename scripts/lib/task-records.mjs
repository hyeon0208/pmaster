// TASKS.md, TASKS-DONE.md and progress.md records, read in one place: verify (tasks.mjs), /pmx-status (status.mjs), pmx-session
// (session.mjs) and the plan gate (task-state.mjs) all parse the same task lines and record lines with this module.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const LINE = /^\s*- \[([ xX])\] (?:(T-\d+)\b\s*)?(.*)$/;
// In TASKS-DONE.md a list line that starts with a number is a task without a checkbox too ("- T-012 …"), but not an indented one:
// a note may name another task.
const DONE_LINE = /^(?:\s*- \[([ xX])\] |- (?=T-\d+\b))(?:(T-\d+)\b\s*)?(.*)$/;

// Text from the records goes into the model's context: one line, no control characters, cut short.
export const clip = (s, n = 120) => {
  const t = String(s ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

// The value of "-> <key>: <value>" up to the next "->" or the line end.
export const field = (line, key) => line.match(new RegExp(`->\\s*${key}:\\s*(.*?)\\s*(?:->|$)`))?.[1] ?? "";
const norm = (f) => f.replace(/`/g, "").trim().replace(/^\.\//, "").replace(/\/+$/, "");

function title(rest) {
  const head = rest.split(/\s+->\s+/)[0].replace(/^(\[[^\]]*\]\s*)+/, "");
  return clip(head.split(/:\s/)[0], 40);
}

// The lines outside code blocks (the format example lives in one), each with its place among all lines of the text.
export function linesOutsideCode(text) {
  let fence = false;
  return text.split("\n").map((raw, at) => ({ raw, at })).filter(({ raw }) => {
    if (raw.startsWith("```")) fence = !fence;
    return !fence;
  });
}

// Every task line, in file order, with the "## " section it is in and its place (at). id is null for a line without a task
// number.
export function parseTaskLines(text, form = LINE) {
  const out = [];
  let section = "";
  for (const { raw, at } of linesOutsideCode(text)) {
    const h = raw.match(/^##\s+(.*)/);
    if (h) section = h[1].trim();
    const m = raw.match(form);
    if (!m) continue;
    const rest = m[3];
    out.push({
      id: m[2] ?? null,
      at,
      section,
      checked: m[1] !== " ",
      line: raw.replace(/^\s*- (\[[ xX]\])?\s*/, ""),
      title: title(rest),
      tags: [...(rest.match(/^(\[[^\]]*\]\s*)+/)?.[0] ?? "").matchAll(/\[([^\]]*)\]/g)].map((t) => t[1].toLowerCase()),
      areas: [...raw.matchAll(/\[(frontend|backend|design|infra|docs)\]/g)].map((x) => x[1]),
      verify: field(raw, "verify"),
      depends: field(raw, "depends").match(/T-\d+/g) ?? [],
      files: field(raw, "files").split(",").map(norm).filter(Boolean),
      feature: field(raw, "feature").match(/^[a-z0-9][a-z0-9-]*/)?.[0] ?? null,
    });
  }
  return out;
}

export const isOpen = (line) => !line.checked && line.section !== "Completed";
// The line that says how the task of a number stands: the one still open when there is one.
export function lineOf(lines, id) {
  const own = lines.filter((l) => l.id && l.id === id);
  return own.find(isOpen) ?? own[0];
}
// A task number as TASKS.md has it, also when it was written with characters nobody sees.
export const numberOf = (id) => String(id ?? "").replace(/[^\w-]/g, "").toUpperCase();
// Whether these lines have the number and none of them is open.
export function isFinished(lines, id) {
  const own = lines.filter((l) => l.id && l.id === numberOf(id));
  return own.length > 0 && !own.some(isOpen);
}
// What a task line says in full before its fields, without the number and the tags.
export const headOf = (line) => line.line.split(/\s+->\s+/)[0].replace(/^T-\d+\s*/, "").replace(/^(\[[^\]]*\]\s*)+/, "").trim();

// The tasks of a project: TASKS.md has what is left and in progress, TASKS-DONE.md what is finished. A project from before that
// has its finished tasks under Completed in TASKS.md, which counts too. The finished ones come first, so that of a number that
// both files have, a map by number keeps the line of TASKS.md: a task still open there is not finished.
export const TASKS = "TASKS.md";
export const TASKS_DONE = "TASKS-DONE.md";
export const TASK_FILE = /^TASKS(-DONE)?\.md$/;

// The task lines of one of the two files, with the section each has there.
export const linesIn = (file, text) => parseTaskLines(text, file === TASKS_DONE ? DONE_LINE : LINE);

// read: the text of a file of the project (on disk, in a commit), or null when it is not there. Each file is parsed on its own,
// and a line of TASKS-DONE.md is finished whatever stands above it.
export const taskLinesFrom = (read) => [
  ...linesIn(TASKS_DONE, read(TASKS_DONE) ?? "").map((t) => ({ ...t, section: "Completed", file: TASKS_DONE })),
  ...linesIn(TASKS, read(TASKS) ?? ""),
];

// Throws without TASKS.md.
export const readTaskLines = (root) => taskLinesFrom((file) =>
  file === TASKS || existsSync(path.join(root, file)) ? readFileSync(path.join(root, file), "utf8") : null);

// Tasks in depends order: repeatedly the first one (given order) whose open depends are already listed.
export function dependsOrder(tasks, open) {
  const left = [...tasks];
  const out = [];
  while (left.length) {
    let i = left.findIndex((t) => t.depends.every((d) => !open.has(d) || out.some((o) => o.id === d)));
    if (i < 0) i = 0; // a cycle: keep file order
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}

// ---------- which tasks may be made at the same time (scripts/pmx-session plan, autonomous work) ----------

// Bookkeeping every task touches; land stages only its own TASKS.md line. Not counted as overlap.
const SHARED = new Set([TASKS, TASKS_DONE, "CHANGELOG.md"]);

// A plain relative folder or file. Anything else (a glob, a space-separated list, ".", an absolute path) is
// treated as overlapping every task, so a bad files field never lets work run in parallel.
const PLAIN = /^(?!\.\.?(\/|$))[\w.@+-]+(\/[\w.@+-]+)*$/;

export function readTasks(root) {
  return new Map(readTaskLines(root).filter((t) => t.id).map((t) => [t.id, { ...t, done: t.checked || t.section === "Completed" }]));
}

// Compared in lower case: APFS and NTFS are case-insensitive by default.
const overlaps = (a, b) => {
  const x = a.toLowerCase(), y = b.toLowerCase();
  return x === y || x.startsWith(`${y}/`) || y.startsWith(`${x}/`);
};

// Every task that id needs, directly or through another one.
export function needed(tasks, id, seen = new Set()) {
  for (const d of tasks.get(id)?.depends ?? []) if (!seen.has(d)) { seen.add(d); needed(tasks, d, seen); }
  return seen;
}

// Why a and b cannot run at the same time; empty when they can. Each: kind, what it is about (of), and the words for it.
export function conflicts(tasks, ancestors, a, b) {
  const why = [];
  const add = (kind, of, text) => why.push({ kind, of, text });
  if (ancestors.get(b).has(a)) add("order", [b, a], `depends: ${b} needs ${a}`);
  if (ancestors.get(a).has(b)) add("order", [a, b], `depends: ${a} needs ${b}`);
  const ta = tasks.get(a), tb = tasks.get(b);
  if (ta.feature && ta.feature === tb.feature) add("feature", [ta.feature], `feature: both are ${ta.feature} (one acceptance.json)`);
  const fa = ta.files.filter((f) => !SHARED.has(f)), fb = tb.files.filter((f) => !SHARED.has(f));
  for (const [t, f] of [[a, fa], [b, fb]]) {
    if (!f.length) add("unknown", [t], `files: ${t} names no files (add "-> files: <folders or files>")`);
    for (const x of f.filter((x) => !PLAIN.test(x))) add("unknown", [t], `files: ${t} has "${x}", not a plain folder or file path (comma-separated, relative, no wildcards)`);
  }
  for (const x of fa.filter((v) => PLAIN.test(v))) for (const y of fb.filter((v) => PLAIN.test(v))) if (overlaps(x, y)) add("files", [x, y], `files: ${x} and ${y} overlap`);
  return why;
}

// progress.md record lines count only as dated list lines of their own ("- 2026-12-16 review: code …"): a decision
// line that quotes a format ("… the `review: code` line …") is not a record.
const DATED = String.raw`^[ \t]*-[ \t]*\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2})?[ \t]+`;
export const rec = (body, flags = "m") => new RegExp(`${DATED}${body}`, flags);
// Not global: a shared /g regex keeps lastIndex between .test() calls. matchAll callers add "g" (see allOf).
export const APPROVED = rec(String.raw`approved: (?:intent and acceptance|acceptance \(bug)\b`);
export const allOf = (re, text) => [...text.matchAll(new RegExp(re.source, `${re.flags.replace("g", "")}g`))];
export const APPROVED_FEATURE = rec(String.raw`approved: intent and acceptance\b`);
export const APPROVED_BUG = rec(String.raw`approved: acceptance \(bug\b`);
export const APPROVED_PLAN = rec(String.raw`approved: implementation plan\b`);
export const DESIGN_APPROVED = rec(String.raw`approv(?:al|ed): design\b`);
// The task goes without a design, with the reason.
export const DESIGN_SKIPPED = rec(String.raw`design:[ \t]+\S`);

// The lines of this task. pmx-run 1 writes "- <date> task: <id>" when the task starts; its lines run from the last one.
// Older records have no such line: then the stage rules read from the last approval line, and the approvals given to the
// model come only from a progress.md with a single approval (else from that cut, which may drop a reviewers line, so
// the model asks again rather than skips a question).
export function region(progress, id) {
  const marks = id ? [...progress.matchAll(rec(`task: ${id}\\b`, "gm"))] : [];
  if (marks.length) return { text: progress.slice(marks.at(-1).index), marked: true, single: false };
  const approvals = allOf(APPROVED, progress);
  const cut = approvals.at(-1);
  return { text: cut ? progress.slice(cut.index) : progress, marked: false, single: approvals.length <= 1 };
}

// Only the lines that are surely this task's: from its "task:" line to the next one of another task. Work that was taken up
// again has a second line of its own: the last run of them counts as one. "" when it has no such line. For an approval that
// may not come from another task.
export function ownRecords(progress, id) {
  const marks = [...progress.matchAll(rec("task: (T-\\d+)\\b", "gm"))];
  const last = marks.findLastIndex((mark) => mark[1] === id);
  if (last < 0) return "";
  const other = marks.slice(0, last).findLastIndex((mark) => mark[1] !== id);
  return progress.slice(marks[other + 1].index, marks[last + 1]?.index);
}
