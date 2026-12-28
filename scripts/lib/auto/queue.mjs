// Work that a person handed over while autonomous work was going (T-214): it waits in queue/ of the state folder, one file
// per handover, and the runner that finishes takes the next one (main.mjs release, startNext). Taking one is deleting its file, which only
// one process can do. What was not started after all is kept with its reason until the next fresh start, for status and the summary.
import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { notify } from "./notify.mjs";
import { paths, readJson, setStop, writeJson } from "./state.mjs";
import { textOf } from "./text.mjs";

const filesIn = (dir) => {
  const { queue } = paths(dir);
  return existsSync(queue) ? readdirSync(queue).filter((f) => f.endsWith(".json")).sort().map((f) => path.join(queue, f)) : [];
};

// An entry holds what a start needs: { root, sessionId, words, saidAt, all, lang, at, behind, data, pins, leftOut }.
// all: the words were about all the work. behind: the run it waits for. pins: the commit of each branch in data at the moment
// it was handed over. Each task in data has what the list is judged by again at its turn: handed (words.mjs handedOver) and
// sameAsMain. leftOut: { id, title, why, sameAsMain, from: { sha } } of each task that was left out when it was handed over.
export const waiting = (dir) => filesIn(dir).map((f) => readJson(f)).filter(Boolean);

// The names sort by time: the first one handed over is the first to start.
export function wait(dir, entry) {
  const file = path.join(paths(dir).queue, `${String(Date.now()).padStart(15, "0")}-${process.pid}.json`);
  writeJson(file, entry);
  return file;
}

// The entry, or null when somebody else took it.
export function take(file) {
  const entry = readJson(file);
  try {
    rmSync(file);
    return entry;
  } catch {
    return null;
  }
}

export function takeNext(dir) {
  for (const file of filesIn(dir)) {
    const entry = take(file);
    if (entry) return entry;
  }
  return null;
}

export const dropWaiting = (dir) => filesIn(dir).map(take).filter(Boolean);

// A person stops autonomous work: what is going and what waits. Returns the entries that were dropped.
export function stopAll(dir, reason) {
  setStop(dir, reason);
  return dropWaiting(dir);
}

export const namesOf = (tasks) => tasks.map((t) => `${t.id ? `${t.id} ` : ""}${t.title}`).join(", ");
const tasksOf = (entries) => entries.flatMap((e) => e.data.tasks);

// Entries that waited are not started: kept for status and the summary, and told at once.
export function notStarted(dir, entries, why) {
  const file = paths(dir).notStarted;
  for (const { lang, data, pins, leftOut } of entries) {
    writeJson(file, [...(readJson(file) ?? []), { tasks: data.tasks.map(({ id, title, sameAsMain, from }) => ({ id, title, sameAsMain, ...(from && { from: { sha: pins[from] } }) })), leftOut, why }]);
    notify(textOf(lang).notify.nextNotStarted, `${namesOf(data.tasks)}: ${why}`);
  }
}

export const vainOf = (dir) => readJson(paths(dir).notStarted) ?? [];

// A person starts something new: entries that a cut-off run left behind go, and so does the news of earlier ones. Returns a
// line that names those entries, or "".
export function clearWaiting(dir, lang) {
  rmSync(paths(dir).notStarted, { force: true });
  return droppedText(dropWaiting(dir), lang);
}

export const droppedText = (entries, lang) => (entries.length ? textOf(lang).hook.waitDropped(namesOf(tasksOf(entries))) : "");

export function vainText(dir, lang) {
  return vainOf(dir).map((x) => textOf(lang).hook.waitedInVain(namesOf(x.tasks), x.why)).join("\n");
}

// What waits and what was not started, for a person; "" when there is neither.
export function waitingText(dir, lang) {
  const entries = waiting(dir);
  return [entries.length ? textOf(lang).hook.waiting(namesOf(tasksOf(entries))) : "", vainText(dir, lang)].filter(Boolean).join("\n");
}
