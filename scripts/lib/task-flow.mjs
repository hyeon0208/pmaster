// How a task goes from planned to completed (local-tasks): who may change what, and the text of the list after it. The
// files are read and written by records.mjs; scripts/pmx-task, land and the autonomous runner call this.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { personDecides } from "./auto/person-decides.mjs";
import { secretProblem } from "./cross-review.mjs";
import { gitConfig } from "./git-config.mjs";
import { headNow, madeHere, mergedState, takenBack } from "./merged.mjs";
import { changeRecords, listText, placeOf, progressPath, recordOf, tildePath } from "./records.mjs";
import { editLine, moveLine, putLine, withField, withFields } from "./task-lines.mjs";
import { field, headOf, numberOf, ownRecords, parseTaskLines, region } from "./task-records.mjs";
import { followRename, gone, hereOf, isHere, tasksHere } from "./tasks-here.mjs";

export function configOf(root) {
  try {
    return JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
  } catch {
    return {};
  }
}
const today = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD here

// ---------- the merge ----------

// Completes every waiting task (or only these) whose merge git or GitHub confirms, and keeps the commit of the others up
// to date. { waiting: [{ id, title, why }], completed: [id] }
export function settle(root, only = null, env = process.env) {
  const text = listText(root, env);
  if (text === null || placeOf(root, env).kind !== "local") return { waiting: [], completed: [] };
  const g = gitConfig(configOf(root));
  const found = parseTaskLines(text).filter((t) => t.section === "Waiting for Merge" && t.id && (!only || only.includes(t.id))).map((t) => ({ ...t, ...mergedState(root, t.line, g) }));
  const changed = found.filter((t) => t.merged || t.head !== field(t.line, "head"));
  if (changed.length && !(env.PMX_AUTO_RUN && env.PMX_AUTO_ROLE === "reviewer")) {
    changeRecords(root, ({ list }) => {
      const now = new Map(parseTaskLines(list).map((t) => [t.id, t]));
      const same = changed.filter((t) => now.get(t.id)?.line === t.line && now.get(t.id).section === t.section); // another session may have been first
      return { message: "check the merges", list: same.reduce((l, t) => (t.merged ? moveLine(l, t.id, "Completed", (x) => withFields(x, { head: "", folder: "", from: "", merged: t.merged })) : editLine(l, t.id, (x) => withField(x, "head", t.head))), list) };
    }, env);
  }
  return { waiting: found.filter((t) => !t.merged).map(({ id, title, why }) => ({ id, title, why })), completed: found.filter((t) => t.merged).map((t) => t.id) };
}
// Completed tasks whose merge was taken back on the base since: [{ id, title, by }]. Looks at the newest ones.
export function takenBackTasks(root, env = process.env, max = 20) {
  if (placeOf(root, env).kind !== "local") return [];
  const { mergeInto } = gitConfig(configOf(root));
  return parseTaskLines(listText(root, env) ?? "").filter((t) => t.section === "Completed" && field(t.line, "merged")).slice(0, max)
    .map((t) => ({ id: t.id, title: t.title, by: takenBack(root, field(t.line, "merged"), mergeInto) })).filter((t) => t.by);
}

// ---------- the changes ----------

const refuse = (text) => { throw new Error(text); };
export function checked(text, what = "the text") {
  const t = String(text ?? "").trim();
  if (!t) refuse(what + " is empty");
  if (/[\r\n\u2028\u2029]/.test(t)) refuse(what + " has a line break; write one line");
  if (/[\u0000-\u0008\u000b-\u001f\u007f]/.test(t) || t.includes("<!-- pmaster:")) refuse(what + " has characters or a marker that only pmaster writes");
  const secret = secretProblem(t, {});
  if (secret) refuse("not written, the check for a secret says: " + secret);
  return t;
}
const OWNED = ["branch", "folder", "from", "head", "pr", "merged", "decided"];
const taskIn = (list, id) => parseTaskLines(list).find((t) => t.id === numberOf(id)) ?? refuse(numberOf(id) + " is not in the task list");
const elsewhere = (t) => refuse(t.id + " is on branch " + field(t.line, "branch") + " (" + field(t.line, "folder") + "); only that branch changes it, until the branch and the folder are gone");

export function addTask(root, text, env) {
  const line = checked(text.replace(/^\s*- \[ \]\s*/, ""), "the task");
  if (/^T-\d+\b/.test(line)) refuse("leave the number out: the command gives it");
  if (!field(line, "verify")) refuse('the task has no verify field. Add "-> verify: <command or check>"');
  const own = OWNED.find((k) => field(line, k));
  if (own) refuse('"-> ' + own + ':" is written by pmaster');
  return changeRecords(root, ({ list }) => {
    const id = "T-" + String(Math.max(0, ...[...list.matchAll(/\bT-(\d+)\b/g)].map((m) => Number(m[1]))) + 1).padStart(3, "0");
    return { id, list: putLine(list, "Planned", "- [ ] " + id + " " + line, { last: true }), message: "add " + id };
  }, env);
}

// The line that marks where this task's part of the progress record begins.
// "(continued)": it goes on after another task of its feature wrote there.
const taskNote = (at, t) => {
  if (!t.feature) return [];
  const file = progressPath(at, t.feature);
  const marks = existsSync(file) ? [...readFileSync(file, "utf8").matchAll(/^\s*-\s*\d{4}-\d\d-\d\d[^\n]*? task: (T-\d+)\b/gm)] : [];
  return marks.at(-1)?.[1] === t.id ? [] : [{ slug: t.feature, line: "- " + today() + " task: " + t.id + (marks.some((m) => m[1] === t.id) ? " (continued)" : "") }];
};
// A line in the record of this task. A task without a feature has one of its own, in the records folder only.
const lineFor = (at, t, line) => (t.feature || at.kind === "local" ? [...taskNote(at, t), { slug: recordOf(t), line: "- " + today() + " " + line }] : []);

// by: the autonomous runner starts a task for the branch and folder it made.
export function startTask(root, id, env, by = null) {
  const here = by ?? hereOf(root);
  const { mergeInto } = gitConfig(configOf(root));
  if (!here.branch || ["main", "dev", mergeInto].includes(here.branch)) refuse("a task is not started on " + (here.branch ?? "a detached commit") + ". Make its branch first: git switch -c feat/" + numberOf(id) + "-<name>");
  const local = placeOf(root, env).kind === "local";
  const first = taskIn(listText(root, env) ?? refuse(placeOf(root, env).why), id);
  const { waiting } = local && first.depends.length ? settle(root, first.depends, env) : { waiting: [] };
  return changeRecords(root, ({ list, at }) => {
    const t = taskIn(list, id);
    if (t.section === "In Progress") {
      if (!local || isHere(root, t.line, here)) return { task: t, message: "start " + t.id, notes: taskNote(at, t) };
      if (!gone(root, t.line) && !by) elsewhere(t);
    } else if (t.section === "Waiting for Merge") refuse(t.id + " waits for its merge; to change it again: scripts/pmx-task back " + t.id + " --why <reason>");
    else if (t.checked || t.section === "Completed") refuse(t.id + " is completed");
    if (local) for (const d of t.depends) {
      const need = parseTaskLines(list).find((x) => x.id === d);
      if (need && need.section !== "Completed") refuse(t.id + " needs " + d + " first, which is " + (waiting.find((w) => w.id === d)?.why ?? "in " + need.section));
    }
    // Taken up again on the branch that has its commits: they are still its work.
    const from = t.section === "Planned" && field(t.line, "branch") === here.branch && field(t.line, "from") ? field(t.line, "from") : here.head;
    const next = moveLine(list, t.id, "In Progress", (l) => (local ? withFields(l, { branch: here.branch, folder: here.folder, from, head: "", pr: "", merged: "" }) : l));
    return { task: t, list: next, notes: taskNote(at, t), message: "start " + t.id };
  }, env);
}

// passed(task): why this content may not wait for its merge yet, or null (scripts/pmx-task asks verify or the re-review).
export function readyTask(root, id, passed, env, more = {}) {
  const local = placeOf(root, env).kind === "local";
  followRename(root, env);
  const here = hereOf(root);
  const g = gitConfig(configOf(root));
  const t0 = taskIn(listText(root, env) ?? refuse(placeOf(root, env).why), id);
  if (local && t0.section === "In Progress" && !isHere(root, t0.line, here)) elsewhere(t0);
  if (t0.section !== "In Progress") refuse(t0.id + " is not in progress (" + t0.section + ")");
  const why = local ? passed(t0) : null;
  if (why) refuse(why);
  return changeRecords(root, ({ list }) => {
    const t = taskIn(list, id);
    return { task: t, message: "ready " + t.id, list: local ? moveLine(list, t.id, "Waiting for Merge", (l) => withFields(l, { head: headNow(root, l, g), ...more })) : moveLine(list, t.id, "Completed") };
  }, env);
}

export function backTask(root, id, why, env, by = null) {
  const reason = checked(why, "--why");
  const here = hereOf(root);
  const local = placeOf(root, env).kind === "local";
  return changeRecords(root, ({ list, at }) => {
    const t = taskIn(list, id);
    const open = ["In Progress", "Waiting for Merge"].includes(t.section) && !t.checked;
    if (!open && t.section !== "Completed") refuse(t.id + " is planned already");
    const mine = !local || by || isHere(root, t.line, here);
    if (open && !mine && !gone(root, t.line)) elsewhere(t);
    const to = t.section === "Waiting for Merge" && mine && !by ? "In Progress" : "Planned";
    // Where its commits are stays in the line, for when it is taken up again there.
    const keep = open && local && madeHere(root, field(t.line, "branch"), field(t.line, "from")) ? ["decided", "branch", "from"] : ["decided"];
    const clean = (l) => (to === "Planned" ? withFields(l, Object.fromEntries(OWNED.filter((k) => !keep.includes(k)).map((k) => [k, ""]))) : l);
    return { task: t, to, list: moveLine(list, t.id, to, clean), notes: lineFor(at, t, "back to " + to + ": " + t.id + ", " + reason), message: "back " + t.id };
  }, env);
}

const SETTABLE = ["title", "files", "depends", "verify", "commit", "feature", "skill"];
export function setTask(root, id, key, value, env) {
  if (!SETTABLE.includes(key)) refuse("set changes " + SETTABLE.join(", "));
  const v = value.trim() ? checked(value, key) : "";
  if (v.includes("->") || (!v && ["title", "verify"].includes(key))) refuse(key + ": not a value for one field");
  return changeRecords(root, ({ list, at }) => {
    const t = taskIn(list, id);
    if (at.kind === "local" && t.section !== "Planned" && !isHere(root, t.line, hereOf(root))) elsewhere(t);
    const next = editLine(list, t.id, (l) => (key === "title" ? l.replace(/^(\s*- \[[ xX]\] T-\d+ ).*?(?=\s+->|$)/, (_, a) => a + v) : withField(l, key, v)));
    const decides = (text) => personDecides([(rel) => (rel === "TASKS.md" ? text : existsSync(path.join(root, rel)) ? readFileSync(path.join(root, rel), "utf8") : null)], parseTaskLines(list).filter((x) => x.id).map(({ id: number, title }) => ({ id: number, title }))); // not their own depends: this change may drop them
    const [before, after] = [decides(list), decides(next)];
    if (before.some((w, i) => w && !after[i])) refuse("this would take " + t.id + " out of what a person has to decide. The person types: ! scripts/pmx-task decided <task> \"<what was decided>\"");
    return { task: t, list: next, notes: key === "feature" ? carriedNotes(at, t, taskIn(next, id)) : [], message: "set " + key + " of " + t.id };
  }, env);
}

// What a task wrote goes with it to the record of its new feature, but not what was approved or left out (design:) for
// the old one: that would open the new feature's code.
function carriedNotes(at, t, now) {
  if (at.kind !== "local" || recordOf(now) === recordOf(t)) return [];
  const read = (slug) => (existsSync(progressPath(at, slug)) ? readFileSync(progressPath(at, slug), "utf8") : "");
  const old = read(recordOf(t));
  const said = (ownRecords(old, t.id) || (t.feature ? "" : old)).split("\n").filter((l) => l.trim() && !/^# /.test(l) && !/^- \S+ task: T-\d+/.test(l) && !(t.feature && /^- \S+(?: \d\d:\d\d)? (?:approved|approval|design):/.test(l)));
  return said.length ? [...(now.feature ? [{ slug: now.feature, line: "- " + today() + " task: " + t.id }] : []), ...said.map((line) => ({ slug: recordOf(now), line }))] : [];
}

export function noteTask(root, text, slug, env) {
  const line = "- " + today() + " " + checked(text.replace(/^\s*-\s*(\d{4}-\d\d-\d\d\s+)?/, ""), "the note");
  const mine = [...tasksHere(root, "In Progress", env).tasks, ...tasksHere(root, "Waiting for Merge", env).tasks];
  const feature = slug ?? (mine.length ? recordOf(mine.find((t) => t.feature) ?? mine[0]) : refuse("no task is in progress on this branch; add --feature <feature>"));
  if (!/^[a-z0-9][a-z0-9-]*$/.test(feature)) refuse("bad feature name " + feature);
  const theirs = tasksHere(root, "In Progress", env).others.find((t) => t.feature === feature);
  if (theirs && !mine.some((t) => t.feature === feature)) elsewhere(theirs);
  const own = mine.find((t) => t.feature === feature);
  return changeRecords(root, ({ at }) => ({ feature, notes: [...(own ? taskNote(at, own) : []), { slug: feature, line }], message: "note on " + feature }), env);
}

// The runner of autonomous work: to "start" (by: the branch and folder it made), "back" (from its own branch only) or
// "merged". Returns the number in the list. A task that has none there (added in the run, or named only by its title) gets
// a line when it starts, or its records would be nobody's.
export function runnerTask(root, id, to, by, env = process.env) {
  if (placeOf(root, env).kind !== "local") return null;
  const lines = parseTaskLines(listText(root, env));
  const title = String(by.title ?? "").replace(/\s*->\s*/g, " ").replace(/\s+/g, " ").trim();
  let t = lines.find((x) => x.id === numberOf(id));
  if (!t && to === "start" && title) {
    t = lines.find((x) => x.id && !x.checked && x.section !== "Completed" && headOf(x) === title);
    if (!t) {
      const added = addTask(root, title + " -> verify: `scripts/verify`", env).id;
      t = { id: added };
    }
  }
  if (!t) return null;
  if (to === "start") startTask(root, t.id, env, by);
  else if (to === "back" && t.section === "In Progress" && field(t.line, "branch") === by.branch) backTask(root, t.id, String(by.why || "stopped").replace(/\s+/g, " "), env, by);
  else if (to === "merged" && t.section !== "Completed") {
    changeRecords(root, ({ list }) => ({ message: "merged " + t.id, list: moveLine(list, t.id, "Completed", (l) => withFields(l, { folder: "", from: "", head: "", merged: by.merged ?? "", pr: by.pr ? String(by.pr) : "" })) }), env);
  }
  return t.id;
}

export function doneTask(root, id, why, env) {
  const reason = checked(why, "the reason");
  return changeRecords(root, ({ list, at }) => {
    const t = taskIn(list, id);
    // Planned too: autonomous work gave it back, and a person merged its pull request afterwards.
    if (!["Planned", "Waiting for Merge"].includes(t.section)) refuse(t.id + " is " + (t.section === "Completed" ? "completed already" : "in progress; first: scripts/pmx-task ready " + t.id + " or back " + t.id));
    return { task: t, list: moveLine(list, t.id, "Completed", (l) => withFields(l, { folder: "", from: "", head: "" })), notes: lineFor(at, t, "completed by a person: " + t.id + ", " + reason), message: "done " + t.id };
  }, env);
}
export function decideTask(root, id, what, env) {
  const text = checked(what, "what was decided");
  if (text.includes("->")) refuse('leave "->" out');
  return changeRecords(root, ({ list }) => {
    const t = taskIn(list, id);
    if (!t.tags.includes("decision")) refuse(t.id + " has no [decision]");
    return { task: t, list: editLine(list, t.id, (l) => withField(l.replace(/\[decision\]\s*/gi, ""), "decided", today() + " " + text)), message: "decided " + t.id };
  }, env);
}

export function showTask(root, id, env = process.env) {
  const at = placeOf(root, env);
  if (at.why) refuse(at.why);
  const list = readFileSync(at.list, "utf8");
  if (!id) return list;
  const t = taskIn(list, id);
  const file = progressPath(at, recordOf(t));
  return "[" + t.section + "] " + t.line + "\n" + (existsSync(file) ? "\n" + tildePath(file) + ":\n" + region(readFileSync(file, "utf8"), t.id).text.trimEnd() + "\n" : "");
}
