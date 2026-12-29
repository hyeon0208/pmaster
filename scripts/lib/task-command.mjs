#!/usr/bin/env node
// scripts/pmx-task: the one way to change the task list and the progress records (local-tasks). The rules are in
// task-flow.mjs, the files in records.mjs.
import { realpathSync, renameSync } from "node:fs";
import path from "node:path";
import { ciJudges } from "./git-config.mjs";
import { connectRecords, isLocal, listText, makeRecords, placeOf, tildePath } from "./records.mjs";
import { moveRecords } from "./records-move.mjs";
import { reReviewProblem } from "./status.mjs";
import { addTask, backTask, configOf, decideTask, doneTask, noteTask, readyTask, setTask, showTask, startTask } from "./task-flow.mjs";
import { parseTaskLines } from "./task-records.mjs";
import { alreadyVerified } from "./verify/last-verified.mjs";

const USAGE = `usage: scripts/pmx-task <command> [--root <dir>]
  show [<task>]                    the list, or one task with its progress record
  add "<title> -> verify: <how>"   a new planned task; prints its number
  start <task>                     in progress on this branch
  ready <task>                     its checks passed: it waits for its merge
  back <task> --why "<reason>"     back to work, or to planned
  set <task> <field> "<value>"     title, files, depends, verify, commit, feature, skill
  note [--feature <feature>] "<text>"   one dated line in the progress record
  move                             shows what would move out of the repository
A person only: decided <task> "<what>", done <task> "<why>" (in the chat: ! scripts/pmx-task ...);
  move --yes, connect <records folder>, connect --new (in a terminal outside Claude Code)
`;
const say = (t) => process.stdout.write(t + "\n");
const args = process.argv.slice(2);
const take = (name) => {
  const at = args.indexOf(name);
  if (at < 0) return undefined;
  if (args[at + 1] === undefined) throw new Error(name + " needs a value");
  return args.splice(at, 2)[1];
};

// Why this content may not wait for its merge yet, or null.
function notPassed(root, task) {
  if (ciJudges(root, configOf(root))) return reReviewProblem(root, task);
  return alreadyVerified(root) ? null : "scripts/verify has not passed for what is here now. Run it, fix what it reports, then try again";
}
const terminalOnly = (what) => {
  if (process.env.CLAUDECODE) throw new Error(what + " is run by a person in a terminal outside Claude Code");
};

try {
  const root = realpathSync(path.resolve(take("--root") ?? "."));
  const [cmd, ...given] = args.splice(0, 1);
  const need = (n) => {
    if (args.length !== n || given.length) throw new Error("wrong arguments\n" + USAGE);
    return args;
  };
  const env = process.env;
  const told = (r, text) => { say(text); if (r.warning) say(r.warning); };
  if (cmd === "show") say(showTask(root, args[0], env).trimEnd());
  else if (cmd === "add") { const [text] = need(1); const r = addTask(root, text, env); told(r, r.id); }
  else if (cmd === "start") { const [id] = need(1); const r = startTask(root, id, env); told(r, "started\n" + showTask(root, id, env)); }
  else if (cmd === "ready") {
    const [id] = need(1);
    if (env.PMX_AUTO_RUN && isLocal(root, env)) say("The runner of the autonomous work does this after the merge. Nothing to do.");
    else { const r = readyTask(root, id, (t) => notPassed(root, t), env); told(r, r.task.id + " passed its checks"); }
  } else if (cmd === "back") { const why = take("--why") ?? ""; const [id] = need(1); const r = backTask(root, id, why, env); told(r, r.task.id + " is back in " + r.to); }
  else if (cmd === "set") { const [id, key, value] = need(3); told(setTask(root, id, key, value, env), numberText(id) + " " + key + " set"); }
  else if (cmd === "note") { const slug = take("--feature"); const [text] = need(1); const r = noteTask(root, text, slug, env); told(r, "noted on " + r.feature); }
  else if (cmd === "decided") { const [id, what] = need(2); told(decideTask(root, id, what, env), numberText(id) + " is decided"); }
  else if (cmd === "done") { const [id, why] = need(2); told(doneTask(root, id, why, env), numberText(id) + " is completed"); }
  else if (cmd === "move") {
    const yes = args.includes("--yes");
    if (yes) terminalOnly("move --yes");
    moveRecords(root, yes, say, env);
  } else if (cmd === "connect") {
    terminalOnly("connect");
    const [from] = need(1);
    const unread = from === "--new" && placeOf(root, env).kind === "repo" && parseTaskLines(listText(root, env)).some((t) => t.id);
    const r = from === "--new" ? makeRecords(root, undefined, env) : connectRecords(root, path.resolve(from), env, renameSync);
    told(r, "The task list is in " + tildePath(r.dir) + (unread ? "\nIt is empty, and TASKS.md in the repository is not read any more. To take its tasks over instead, move that folder away and run: scripts/pmx-task move" : ""));
  } else throw new Error(cmd ? "unknown command " + cmd + "\n" + USAGE : USAGE);
} catch (e) {
  process.stderr.write("pmx-task: " + e.message + "\n");
  process.exitCode = 1;
}
function numberText(id) { return id.toUpperCase(); }
