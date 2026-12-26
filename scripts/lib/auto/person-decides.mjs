// Which tasks of a start a person has to decide, so autonomous work leaves them out (T-110): an open [decision] task of
// TASKS.md, a task whose feature has a hard-to-reverse decision nobody confirmed yet, and a task that needs one of those.
// The records say so, never the task file, which the model writes.
import { clip, parseTaskLines } from "../task-records.mjs";
import { MARKERS } from "../task-state.mjs";
import { TEXT } from "./text.mjs";

// What pmx-plan's template writes until a person confirms. A plan without these words is not guessed about.
const UNCONFIRMED = new RegExp(`(?:${Object.values(TEXT).map((t) => t.start.unconfirmed.join("\\s*[:：]?\\s*")).join("|")})(?!\\p{L})`, "iu");

const SECTION = new RegExp(`^${MARKERS[1]}`, "m"); // on a line of its own: a plan may also speak of the marker

function unconfirmed(intent) {
  const section = (intent ?? "").split(SECTION)[1]?.split(/^#{1,2} /m)[0] ?? "";
  return UNCONFIRMED.test(section.replace(/`[^`]*`/g, "").replace(/[*<>]/g, ""));
}

const isOpen = (line) => !line.checked && line.section !== "Completed";
const headOf = (line) => line.line.split(/\s+->\s+/)[0].replace(/^T-\d+\s*/, "").replace(/^(\[[^\]]*\]\s*)+/, "").trim();

// The open lines of TASKS.md that an entry of the list is about. An entry without a known number is looked up by the
// numbers and the title it has, so leaving the number out does not hide it.
function linesFor(entry, lines) {
  const own = lines.filter((l) => l.id && l.id === entry.id);
  if (own.length) return own;
  const named = `${entry.id ?? ""} ${entry.title}`.toUpperCase().match(/\bT-\d+\b/g) ?? [];
  return lines.filter((l) => named.includes(l.id) || [l.title, headOf(l), clip(headOf(l))].includes(entry.title));
}

// read(path): the text of a file of the project, or null. For each task of the list the reason a person decides it, or
// null: { kind: "decision" | "unconfirmed" | "behind", of: the task or feature it is about }.
export function personDecides(read, tasks) {
  const lines = parseTaskLines(read("TASKS.md") ?? "").filter(isOpen);
  const firstOf = (list, find) => list.reduce((found, x) => found ?? find(x), null);
  const ofLine = (line, seen) => {
    if (seen.has(line)) return null;
    seen.add(line);
    if (line.tags.includes("decision")) return { kind: "decision", of: line.id ?? line.title };
    if (line.feature && unconfirmed(read(`product/features/${line.feature}/intent.md`))) return { kind: "unconfirmed", of: line.feature };
    return firstOf(line.depends, (id) => behind(id, seen));
  };
  const ofEntry = (entry, seen) => {
    if (seen.has(entry)) return null;
    seen.add(entry);
    return firstOf(linesFor(entry, lines), (l) => ofLine(l, seen)) ?? firstOf(entry.depends ?? [], (id) => behind(id, seen));
  };
  const behind = (id, seen) => {
    const why = firstOf(tasks.filter((t) => t.id === id), (t) => ofEntry(t, seen)) ?? firstOf(lines.filter((l) => l.id === id), (l) => ofLine(l, seen));
    return why && { kind: "behind", of: why.kind === "behind" ? why.of : id };
  };
  return tasks.map((entry) => ofEntry(entry, new Set()));
}
