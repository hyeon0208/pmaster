// Which tasks of a run may be made at the same time, which one starts next, and whose turn it is to be merged (T-106).
// Two tasks overlap by the rules of scripts/pmx-session plan (task-records.mjs); one that does not say what it changes is made
// alone.
import { existsSync } from "node:fs";
import path from "node:path";
import { conflicts, needed, readTasks } from "../task-records.mjs";

const MOST = 4; // how many at once; two can already reach the usage limit

// The number of tasks at once that a person set, or 2.
export function parallelOf(value = 2) {
  if (!Number.isInteger(value) || value < 1 || value > MOST) throw new Error(`"parallel" (how many tasks are made at the same time) has to be a whole number from 1 to ${MOST}, not ${JSON.stringify(value)}`);
  return value;
}

// tasks: the list of a start, each with its id. beside: for each id the ones it may be made beside. apart: the pairs that
// may not, with the first reason. unknown: the ids whose files nobody named. What TASKS.md says of a task goes before what
// the list says; depends there and after in the list only set the order. onMain: the task lines of main, which go before those of
// the folder, since the folder may be behind.
export function pairsOf(root, tasks, onMain = []) {
  const known = existsSync(path.join(root, "TASKS.md")) ? readTasks(root) : new Map();
  const main = new Map(onMain.filter((l) => l.id).map((l) => [l.id, l]));
  const all = new Map([...known, ...main]);
  for (const t of tasks) {
    const lines = [main.get(t.id), known.get(t.id)].filter(Boolean);
    all.set(t.id, { id: t.id, feature: lines.find((l) => l.feature)?.feature, files: lines.find((l) => l.files.length)?.files ?? t.files ?? [], depends: [...lines.flatMap((l) => l.depends), ...(t.depends ?? []), ...(t.after ?? [])] });
  }
  const ids = tasks.map((t) => t.id);
  const ancestors = new Map(ids.map((id) => [id, needed(all, id)]));
  const beside = Object.fromEntries(ids.map((id) => [id, []]));
  const unknown = new Set();
  const apart = [];
  for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) {
    const why = conflicts(all, ancestors, a, b);
    if (!why.length) beside[a].push(b), beside[b].push(a);
    const nobodyKnows = why.filter((w) => w.kind === "unknown");
    for (const w of nobodyKnows) unknown.add(w.of[0]);
    if (why.length && !nobodyKnows.length) apart.push({ a, b, ...why[0] });
  }
  for (const id of ids) beside[id].sort((x, y) => ids.indexOf(x) - ids.indexOf(y));
  return { beside, apart, unknown: [...unknown] };
}

export const isOver = (task) => ["merged", "held", "skipped"].includes(task.status);

const besideEach = (a, b) => (a.beside ?? []).includes(b.id) && (b.beside ?? []).includes(a.id);

// What to do now, while the tasks in going (a Map by task) are at work: start a task, or skip one because of a task it depends on
// (missing). null: wait for one of them. A task starts once every earlier one that it may not be made beside is over. The
// task that fixes main is no part of this: it goes before all (Runner.startable).
export function nextTask(run, going) {
  const open = run.tasks.filter((t) => !isOver(t));
  const missing = (task) => run.tasks.filter((t) => (task.depends ?? []).includes(t.id) && t.status !== "merged");
  const skip = (task) => ({ skip: task, missing: missing(task).map((t) => t.id) });
  for (const [i, task] of open.entries()) {
    if (going.has(task)) continue;
    if (missing(task).some(isOver)) return skip(task);
    if (!missing(task).length && [...open.slice(0, i), ...going.keys()].every((t) => besideEach(task, t))) return { start: task };
  }
  // It depends on one that comes later in the list.
  return open.length && !going.size ? skip(open[0]) : null;
}

// One task at a time, in the order they came. One that has it may take it again.
export class Turns {
  #line = [];
  #again = null; // the task that has the turn while it goes round again

  // Does it have to wait for another one?
  waits(task) {
    return this.#line.length > 0 && !this.#line.some((x) => x.task === task);
  }

  async take(task) {
    if (this.#again === task) this.#again = null;
    if (this.#line.some((x) => x.task === task)) return;
    await new Promise((go) => {
      this.#line.push({ task, go });
      this.#line[0].go();
    });
  }

  give(task) {
    if (this.#again === task) this.#again = null;
    this.#line = this.#line.filter((x) => x.task !== task);
    this.#line[0]?.go();
  }

  // It keeps its turn while it is brought onto the new main, checked and reviewed again ...
  goAgain(task) {
    this.#again = task;
  }

  // ... unless something more urgent needs the turn meanwhile.
  giveWay() {
    if (this.#again) this.give(this.#again);
  }
}
