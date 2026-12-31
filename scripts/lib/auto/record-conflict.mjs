// Resolves what a rebase of a task's branch conflicts in when that is only bookkeeping (T-132): every task moves its own line
// in TASKS.md and adds its text at the top of CHANGELOG.md, so the second of two tasks made at the same time nearly always
// conflicts there. The rules are narrow, and what comes out is compared with both changes apart from them (taskProblem,
// addedProblem). Whatever does not fit is a problem, and the leader resolves it as before.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { parseTaskLines } from "../task-records.mjs";

const isBlank = (line) => !line.trim();
const isUnder = (line) => /^\s+\S/.test(line); // belongs to the line above it

// ---------- the rules ----------

// The lines of TASKS.md, each with the heading it is under and the number of the task it is about.
function rowsOf(text) {
  let section = null;
  let fence = false;
  return text.split("\n").map((line) => {
    if (line.startsWith("```")) fence = !fence;
    if (!fence && /^##\s/.test(line)) section = line;
    return { line, section, id: (!fence && line.match(/^\s*- \[[ xX]\] (T-\d+)\b/)?.[1]) || null };
  });
}
const idsOf = (rows) => rows.flatMap((row) => row.id ?? []);
const isSame = (a, b) => a?.line === b?.line && a?.section === b?.section;
const isSameIn = (a, b, id) => isSame(a.find((row) => row.id === id), b.find((row) => row.id === id));
const others = (rows, ids) => rows.filter((row) => !ids.has(row.id) && !isBlank(row.line)).map((row) => row.line).join("\n");

// Puts a row under the nearest line that stands above it in its own section on the branch (above) and is on main too. false:
// main has no such section.
function place(out, row, above) {
  const near = above.findLast((x) => x.section === row.section && !isBlank(x.line) && out.some((y) => isSame(x, y)));
  if (!near || !row.section) return false;
  let at = out.findLastIndex((x) => isSame(x, near)) + 1;
  while (out[at] && isUnder(out[at].line) && !out[at].id) at++;
  const blank = { line: "", section: row.section, id: null };
  const isInList = near.id || isUnder(near.line);
  if (!isInList) while (at < out.length - 1 && isBlank(out[at].line)) at++;
  const first = !isInList && !isBlank(out[at - 1].line) ? [blank] : [];
  const last = out[at] && !isBlank(out[at].line) && !out[at].id ? [blank] : [];
  out.splice(at, 0, ...first, row, ...last);
  return true;
}

// theirs: the branch's TASKS.md, made from base. ours: main's. What the branch did to numbered lines, done to main's text.
export function mergeTaskLines(base, ours, theirs) {
  const [from, onMain, onBranch] = [base, ours, theirs].map(rowsOf);
  if ([from, onMain, onBranch].some((rows) => new Set(idsOf(rows)).size < idsOf(rows).length)) return { problem: "a task number is on two lines" };
  if (idsOf(from).some((id) => !idsOf(onBranch).includes(id))) return { problem: "the branch took a task line out" };
  const changed = new Set([...idsOf(from), ...idsOf(onBranch)].filter((id) => !isSameIn(from, onBranch, id)));
  if (others(from, changed) !== others(onBranch, changed)) return { problem: "the branch changed more than numbered task lines" };
  const both = [...changed].filter((id) => !isSameIn(from, onMain, id));
  if (both.length) return { problem: `main changed the same task: ${both.join(", ")}` };
  const out = [];
  for (const [i, row] of onMain.entries()) {
    if (!changed.has(row.id)) out.push(row);
    else if (out.length && isBlank(out.at(-1).line) && isBlank(onMain[i + 1]?.line ?? "")) out.pop(); // no two blank lines
  }
  for (const [i, row] of onBranch.entries())
    if (changed.has(row.id) && !place(out, row, onBranch.slice(0, i))) return { problem: `main has no section for ${row.id}` };
  return { text: out.map((row) => row.line).join("\n") };
}

// The one place where text has more lines than base, or null when it differs in another way.
function addedTo(base, text) {
  const [from, to] = [base, text].map((x) => x.split("\n"));
  const n = to.length - from.length;
  let at = 0;
  while (at < from.length && from[at] === to[at]) at++;
  return n > 0 && from.slice(at).join("\n") === to.slice(at + n).join("\n") ? { at, lines: to.slice(at, at + n) } : null;
}
// Only entries and what is indented under them, and no heading in any of the ways Markdown has: with #, underlined, as HTML.
const isHeading = (line) => /^[\s>*+-]*(#{1,6}(\s|$)|<h\d|(=+|-+)\s*$)/i.test(line);
const isEntries = (lines) => lines[0].startsWith("- ") && lines.every((line) => isBlank(line) || (/^(- |\s)/.test(line) && !isHeading(line)));

// Entries that both sides added at one place of CHANGELOG.md: the branch's go above main's, each side's in one piece.
export function mergeEntries(base, ours, theirs) {
  const [onMain, onBranch] = [ours, theirs].map((text) => addedTo(base, text));
  if (!onMain || !onBranch || onMain.at !== onBranch.at) return { problem: "both sides did not only add at one place" };
  if (![onMain, onBranch].every((x) => isEntries(x.lines))) return { problem: "what was added is more than new entries" };
  const from = base.split("\n");
  return { text: [...from.slice(0, onMain.at), ...onBranch.lines, ...onMain.lines, ...from.slice(onMain.at)].join("\n") };
}

// ---------- the check, which knows nothing of how the rules work ----------

const numberIn = (line) => line.match(/^\s*- \[[ xX]\] (T-\d+)\b/)?.[1];

// Each line that is not blank, without the lines of the tasks in ids. One that belongs to a line above it comes with that line,
// or with its number: the text of a task may change above its details.
function linesOf(text, ids = []) {
  let parent = "";
  return text.split("\n").filter((line) => !isBlank(line)).flatMap((line) => {
    const id = numberIn(line);
    if (isUnder(line) && !id) return [`${parent}\n${line}`];
    parent = id ?? line;
    return ids.includes(id) ? [] : [line];
  });
}

// The four texts of TASKS.md: where the branch began, main, the branch, and what came out. ids: the tasks whose lines the
// branch changed. problem: a line is not what the side that changed it made of it.
export function taskProblem({ base, main, branch, result }) {
  const [from, onMain, onBranch, now] = [base, main, branch, result].map((text) => {
    const lines = parseTaskLines(text).filter((l) => l.id);
    return { ids: lines.map((l) => l.id), of: new Map(lines.map((l) => [l.id, `${l.section}\n${l.checked}\n${l.line}`])) };
  });
  const all = [...new Set([from, onMain, onBranch, now].flatMap((x) => x.ids))];
  const ids = all.filter((id) => onBranch.of.get(id) !== from.of.get(id));
  if (now.of.size !== now.ids.length) return { ids, problem: "a task number is on two lines" };
  const wrong = all.filter((id) => now.of.get(id) !== (ids.includes(id) ? onBranch : onMain).of.get(id) || (ids.includes(id) && onMain.of.get(id) !== from.of.get(id)));
  if (wrong.length) return { ids, problem: `not as it was changed: ${wrong.join(", ")}` };
  const rest = (text) => linesOf(text, ids).join("\n\n");
  return rest(result) === rest(main) ? { ids } : { ids, problem: "main's other lines are not as they were" };
}

const isWithin = (part, whole) => {
  let i = 0;
  for (const line of whole) if (line === part[i]) i++;
  return i === part.length;
};
const countOf = (lines, line) => lines.filter((x) => x === line).length;

// The same for CHANGELOG.md: every line of both sides is there in its order, and no line more or less.
export function addedProblem({ base, main, branch, result }) {
  const [from, onMain, onBranch, now] = [base, main, branch, result].map((text) => linesOf(text));
  const inOrder = isWithin(from, onMain) && isWithin(from, onBranch) && isWithin(onMain, now) && isWithin(onBranch, now);
  const counts = [...new Set([...onMain, ...onBranch, ...now])].every((line) => countOf(now, line) === countOf(onMain, line) + countOf(onBranch, line) - countOf(from, line));
  return inOrder && counts ? {} : { problem: "the entries of both sides are not all there in their order" };
}

// ---------- the rebase ----------

const RECORDS = {
  "TASKS.md": { merge: mergeTaskLines, check: taskProblem },
  "CHANGELOG.md": { merge: mergeEntries, check: addedProblem },
};
export const RECORD_FILES = Object.keys(RECORDS);
const isPlainText = (text) => !/[\r\0\uFFFD]/.test(text); // else it would not be written back as it was

// Resolves the commit that a rebase in wt stands at. Returns the problem, or null.
function resolveStop(git, wt, solved) {
  const sides = new Map();
  for (const entry of git(wt, "ls-files", "-u", "-z").raw.split("\0").filter(Boolean)) {
    const [, mode, sha, file] = entry.match(/^(\d+) ([0-9a-f]+) \d\t(.*)$/s);
    sides.set(file, [...(sides.get(file) ?? []), { mode, sha }]);
  }
  if (!sides.size) return "the rebase stopped without a conflict";
  const other = [...sides.keys()].filter((file) => !Object.hasOwn(RECORDS, file));
  if (other.length) return `other files conflict too: ${other.slice(0, 10).join(", ")}`;
  for (const [file, three] of sides) {
    if (three.length !== 3 || three.some((x) => x.mode !== "100644")) return `${file} is not a plain file on both sides`;
    const texts = three.map((x) => git(wt, "cat-file", "blob", x.sha));
    if (!texts.every((t) => t.ok && isPlainText(t.raw))) return `${file} cannot be read as plain text`;
    const { text, problem } = RECORDS[file].merge(...texts.map((t) => t.raw));
    if (problem) return `${file}: ${problem}`;
    writeFileSync(path.join(wt, file), text);
    if (!git(wt, "add", "--", file).ok) return `${file} could not be added`;
    solved.add(file);
  }
  return null;
}

// For the rebase and for going on with it. Going on cleans the message as if a person had edited it, and then a line that begins
// with the comment character goes: a character that no message has.
export const KEEP_MESSAGE = ["-c", "core.commentChar=\u0001"];

// Goes on with a rebase that stands at a conflict in wt, to its end. base: where the branch's own commits begin. git: the
// runner's, which gives the untrimmed output too (raw). files, ids: what was resolved, and the tasks whose lines the branch
// changed. problem: why it is for the leader. over: the rebase was done by then, so there is nothing to abort and the caller
// puts the branch back.
export function resolveRecords(git, wt, { base, main, branch }) {
  const solved = new Set();
  do {
    const problem = resolveStop(git, wt, solved);
    if (problem) return { problem };
  } while (!git(wt, ...KEEP_MESSAGE, "rebase", "--continue").ok);
  let ids = [];
  for (const file of solved) {
    const texts = Object.entries({ base, main, branch, result: "HEAD" }).map(([side, at]) => [side, git(wt, "show", `${at}:${file}`)]);
    if (!texts.every(([, t]) => t.ok)) return { over: true, problem: `${file} cannot be read to check it` };
    const checked = RECORDS[file].check(Object.fromEntries(texts.map(([side, t]) => [side, t.raw])));
    if (checked.problem) return { over: true, problem: `${file}, checked afterwards: ${checked.problem}` };
    ids = checked.ids ?? ids;
  }
  return { files: [...solved].sort(), ids };
}
