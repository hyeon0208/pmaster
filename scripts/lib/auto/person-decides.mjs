// Which tasks of a start a person has to decide, so autonomous work leaves them out (T-110): an open [decision] task of
// TASKS.md, a task whose feature has a hard-to-reverse decision nobody confirmed yet, and a task that needs one of those.
// The records say so, never the task file, which the model writes.
import { clip, headOf, isFinished as finishedIn, isOpen, numberOf, parseTaskLines } from "../task-records.mjs";
import { MARKERS } from "../task-state.mjs";
import { TEXT } from "./text.mjs";
import { sameTask } from "./words.mjs";

// What pmx-plan's template writes until a person confirms. A plan without these words is not guessed about.
const UNCONFIRMED = new RegExp(`(?:${Object.values(TEXT).map((t) => t.start.unconfirmed.join("\\s*[:：]?\\s*")).join("|")})`, "iu");

// The marker on a line of its own (a plan may also speak of it), below or above its heading, up to the next heading.
const SECTION = new RegExp(`^[ \\t]*${MARKERS[1]}[ \\t]*\\n(?:\\s*#+ .*\\n)?`, "m");

function unconfirmed(intent) {
  const section = (intent ?? "").replace(/\r\n?/g, "\n").split(SECTION)[1]?.split(/^#{1,2} /m)[0] ?? "";
  return UNCONFIRMED.test(section.replace(/`[^`\n]*`/g, "").replace(/[*_<>]/g, ""));
}

// The open lines that an entry of the list is about. One whose number TASKS.md does not know is looked up by the numbers
// and the title it has, so leaving the number out does not hide it.
function linesFor(entry, lines) {
  const own = lines.filter((l) => l.id && l.id === numberOf(entry.id));
  if (own.length) return own.filter(isOpen);
  const named = `${entry.id ?? ""} ${entry.title}`.toUpperCase().match(/\bT-\d+\b/g) ?? [];
  return lines.filter(isOpen).filter((l) => named.includes(l.id) || sameTask(entry.title, l) || entry.title === clip(headOf(l)));
}

// A new task whose own title says that a person decides it, written as a line of TASKS.md is.
const saysDecision = (entry) => !entry.id && /^(T-\d+\b[:.]?\s*)?(\[[^\]]*\]\s*)*\[decision\]/i.test(entry.title);

// copies: the project's files as the folder has them, as origin/main has them, each a function that gives the text of a
// path or null. They make one set of records: what either says counts, and depends lead from one to the other. For each
// task of the list the reason a person decides it, or null: { kind: "decision" | "unconfirmed" | "behind", of: the task or
// feature it is about }. A task that no copy has open is finished: nothing beyond it counts. plansFor: the copies whose plans
// count for the task of that number, when they are not the same for all.
export function personDecides(copies, tasks, plansFor = () => copies) {
  const lines = copies.flatMap((read) => parseTaskLines(read("TASKS.md") ?? ""));
  const numbered = (id) => lines.filter((l) => l.id && l.id === numberOf(id));
  const isFinished = (id) => finishedIn(lines, id);
  const firstOf = (list, find) => list.reduce((found, x) => found ?? find(x), null);
  const ofLine = (line, seen) => {
    if (seen.has(line)) return null;
    seen.add(line);
    if (line.tags.includes("decision")) return { kind: "decision", of: line.id ?? line.title };
    if (line.feature && plansFor(line.id).some((read) => unconfirmed(read(`product/features/${line.feature}/intent.md`)))) return { kind: "unconfirmed", of: line.feature };
    return firstOf(line.depends, (id) => behind(id, seen));
  };
  const ofEntry = (entry, seen) => {
    if (seen.has(entry) || isFinished(entry.id)) return null;
    seen.add(entry);
    if (saysDecision(entry)) return { kind: "decision", of: entry.title };
    return firstOf(linesFor(entry, lines), (l) => ofLine(l, seen)) ?? firstOf(entry.depends ?? [], (id) => behind(id, seen));
  };
  const behind = (id, seen) => {
    if (isFinished(id)) return null;
    const listed = tasks.filter((t) => t.id && numberOf(t.id) === numberOf(id));
    const why = firstOf(listed, (t) => ofEntry(t, seen)) ?? firstOf(numbered(id).filter(isOpen), (l) => ofLine(l, seen));
    return why && { kind: "behind", of: why.kind === "behind" ? why.of : numberOf(id) };
  };
  return tasks.map((entry) => ofEntry(entry, new Set()));
}
