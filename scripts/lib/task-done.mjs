// Moves a finished task's line from TASKS.md to the top of TASKS-DONE.md, ticked, with the notes indented under it, or back
// to In Progress. Nobody has to read or rewrite the list of finished tasks, and no line gets lost: the file that receives the
// line is written first, so a move that was cut off leaves the line in both, and the same command then finishes it.
//   node scripts/lib/task-done.mjs [--undo] <task>      from the project's folder
import { existsSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { docsLanguage } from "./docs-index.mjs";
import { writeAtomic } from "./state-file.mjs";
import { linesIn, linesOutsideCode, TASKS, TASKS_DONE } from "./task-records.mjs";

const HEAD = {
  en: "# Finished tasks\n\nWhat is finished, the newest first. What is left and in progress is in `TASKS.md`. `node scripts/lib/task-done.mjs <task>` moves a line here.\n",
  ko: "# 끝난 작업\n\n끝난 작업을 새것부터 적는다. 남은 작업과 진행 중인 작업은 `TASKS.md`에 있다. `node scripts/lib/task-done.mjs <작업 번호>`가 줄을 여기로 옮긴다.\n",
  zh: "# 已完成的任务\n\n已完成的任务，最新的在前。剩余和进行中的任务在 `TASKS.md`。`node scripts/lib/task-done.mjs <任务编号>` 会把任务行移到这里。\n",
};

const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
const ticked = ([line, ...notes], mark) => [line.replace(/^(\s*- )(\[[ xX]\] )?/, `$1[${mark}] `), ...notes];
const same = (a, b) => ticked(a, "x").join("\n") === ticked(b, "x").join("\n");

const NOT_CLOSED = "a code block (```) is not closed. Close it, then run this again.";
const indentOf = (line) => line.match(/^\s*/)[0].length;

// The lines of the task in a file, each with the notes: the lines under it that are indented more. problem: what is there that
// may belong to the task too, and would stay behind.
function entriesOf({ file, text }, id) {
  const all = text.split("\n");
  const tasks = linesIn(file, text).filter((t) => t.id);
  return tasks.filter((t) => t.id === id).map(({ at }) => {
    const deeper = (i) => i < all.length && (!all[i].trim() || indentOf(all[i]) > indentOf(all[at]));
    let end = at + 1, i = end;
    for (; deeper(i) && !tasks.some((t) => t.at === i); i++) if (all[i].trim()) end = i + 1;
    const inside = deeper(i) && tasks.find((t) => t.at === i);
    const after = i === end && i < all.length && !/^\s*([-*+] |#|```|<!--|$)/.test(all[i]);
    const problem = inside ? `${inside.id} is indented under ${id}. Move its line out first, so that each keeps its own notes.`
      : after ? `the line after ${id} is not indented: "${all[i].trim().slice(0, 60)}". Indent it when it belongs to the task, or put an empty line before it.` : null;
    return { at, lines: all.slice(at, end), problem };
  });
}

const without = (text, { at, lines }) => text.split("\n").toSpliced(at, lines.length).join("\n");

// The lines before the first task of the section, or after what the section says when it has none. A missing section is made.
function onTopOf(section, { file, text }, lines) {
  const headings = (t) => linesOutsideCode(t).filter(({ raw }) => /^##\s/.test(raw));
  const isIt = ({ raw }) => raw.slice(2).trim() === section;
  const whole = headings(text).some(isIt) ? text : `${text}${text.endsWith("\n") ? "" : "\n"}\n## ${section}\n`;
  const heading = headings(whole).find(isIt);
  if (!heading) throw new Error(NOT_CLOSED);
  const all = whole.split("\n");
  const first = linesIn(file, whole).find((t) => t.section === section);
  if (first) return all.toSpliced(first.at, 0, ...lines).join("\n");
  const end = headings(whole).find(({ at }) => at > heading.at)?.at ?? all.length;
  const said = all.slice(0, end).findLastIndex((l) => l.trim()) + 1;
  return all.toSpliced(said, end - said, "", ...lines, "").join("\n");
}

// from, to: { file, text }. What is said when it worked; throws with the reason when nothing was changed.
function move(id, from, to, { section, mark }) {
  const [left, there] = [from, to].map((place) => {
    const entries = entriesOf(place, id);
    if (entries.length > 1) throw new Error(`${id} is on ${entries.length} lines of ${place.file}. Different tasks: give one a new number. The same task: delete the line that is left over.`);
    return entries[0];
  });
  if (!left && there && mark === "x") return `${id} is already in ${to.file}.`;
  if (!left) throw new Error(`${id} is not in ${from.file}.`);
  if (left.problem) throw new Error(left.problem);
  if (there && !same(left.lines, there.lines)) throw new Error(`${id} is in ${from.file} and in ${to.file}, and the two are not the same. Leave one of them.`);
  if (!there) {
    const text = onTopOf(section, to, ticked(left.lines, mark));
    if (!entriesOf({ file: to.file, text }, id).length) throw new Error(NOT_CLOSED); // it would be where nothing reads it
    writeAtomic(to.file, text);
  }
  writeAtomic(from.file, without(from.text, left));
  return `${id} moved to ${to.file}.`;
}

function main() {
  const { values, positionals } = parseArgs({ options: { undo: { type: "boolean", default: false } }, allowPositionals: true });
  const [id] = positionals;
  if (positionals.length !== 1 || !/^T-\d+$/.test(id)) throw new Error("usage: node scripts/lib/task-done.mjs [--undo] <task>, such as T-012");
  const tasks = { file: TASKS, text: read(TASKS) };
  const done = { file: TASKS_DONE, text: read(TASKS_DONE) || (HEAD[docsLanguage(process.cwd())] ?? HEAD.en) };
  return values.undo ? move(id, done, tasks, { section: "In Progress", mark: " " }) : move(id, tasks, done, { section: "Completed", mark: "x" });
}

try {
  console.log(main());
} catch (e) {
  console.error(`task-done: ${e.message}`);
  process.exitCode = 1;
}
