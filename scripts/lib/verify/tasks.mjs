// TASKS.md and TASKS-DONE.md: every task line needs a verify field, and a number names one task; the In Progress section names
// the active task and its feature.
import { existsSync } from "node:fs";
import path from "node:path";
import { readTaskLines, TASKS } from "../task-records.mjs";

export function readTasks(root) {
  if (!existsSync(path.join(root, TASKS))) return null;
  return readTaskLines(root).filter((t) => t.id).map((t) => ({ ...t, open: !t.checked }));
}

export function inProgress(tasks) {
  // A ticked line still in In Progress counts: ticking it is not the same as passing verify.
  return (tasks ?? []).filter((t) => t.section === "In Progress");
}

export function checkVerifyFields(tasks) {
  if (tasks === null) return { status: "not-present", missingVerify: [] };
  const missing = tasks.filter((t) => !t.verify);
  return {
    status: missing.length ? "fail" : "pass",
    missingVerify: missing.map((t) => t.id),
    reason: missing.length ? `${missing.map((t) => `${t.id} in ${t.file ?? TASKS}`).join(", ")} has no verify field. Add "-> verify: <command or check>".` : undefined,
  };
}

// The numbers that more than one task line has, each with its lines. added: this change made it so (more lines than
// baseTasks, the task lines of the base, counted per number). Two branches cannot see each other's numbers, so the later one
// finds out here. Everything that looks a task up by its number takes one of the lines and loses the other.
export function numbersUsedTwice(tasks, baseTasks) {
  const byId = (list) => {
    const map = new Map();
    for (const t of list) if (t.id) map.set(t.id, [...(map.get(t.id) ?? []), t]);
    return map;
  };
  const before = byId(baseTasks);
  return [...byId(tasks ?? [])].filter(([, lines]) => lines.length > 1).map(([id, lines]) => {
    const old = before.get(id) ?? [];
    const completed = (list) => list.filter((t) => t.section === "Completed").length;
    return { id, lines: lines.map((t) => ({ section: t.section, title: t.title })), added: lines.length > old.length, completes: completed(lines) > completed(old) };
  });
}

export const twiceText = (list) => `${list.map((t) => `${t.id} is on ${t.lines.length} task lines (${t.lines.map((l) => `${l.section} "${l.title}"`).join(", ")})`).join("; ")}. Different tasks: give the one that is not merged yet a new number, also where its feature's files name it. The same task: delete the line that is left over; when it is finished and its line did not leave TASKS.md yet, run \`node scripts/lib/task-done.mjs <task>\` again.`;
