// auto-handover (T-213): "나머지 작업들은 자율작업으로 진행해줘" typed by a person starts autonomous work, with no command
// and no button. Whether a person typed it is read from Claude Code's own transcript of the session: every message there
// says where it came from (origin), also one sent while the AI was at work, and also in a background window, whose
// environment says nobody is there. The hook input says which file that is, so only the hook (guard.mjs) can judge it; the
// guard keeps the agent from writing transcripts. What the sentence means is the model's to judge: the words here are wide
// and only keep out a question or an order that is no handing over.
import { closeSync, existsSync, openSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { headOf, isFinished, isOpen, numberOf, readTaskLines } from "../task-records.mjs";
import { linesOf } from "../transcript-lines.mjs";
import { paths, readJson, stateDir, writeJson } from "./state.mjs";
import { configLang, TEXT, textOf } from "./text.mjs";

// A window of Claude Code, not a headless or an autonomous session.
export const inCliWindow = (env) => env.CLAUDE_CODE_ENTRYPOINT === "cli" && !env.PMX_AUTO_RUN;

// The words of every language count in every project: a person may not write in the project's docsLanguage.
const any = (key, flags = "i") => new RegExp(Object.values(TEXT).map((x) => x.said[key]).join("|"), flags);
const [ABOUT, HANDS_OVER, REFUSES, TAKES_BACK, ASKS, ALL] = ["about", "handsOver", "refuses", "takesBack", "asks", "all"].map((x) => any(x));
export const aboutAutonomousWork = (text) => ABOUT.test(text);
const HARMLESS = any("harmless", "gi");
// One sentence has to hold it all: "do my part. That commit came from autonomous work" hands nothing over. Any no in it
// counts, but for those about something else ("without asking"): work that was not wanted costs more than saying it again.
const handsOver = (s) => ABOUT.test(s) && HANDS_OVER.test(s) && !REFUSES.test(s) && (!/[?？]$/.test(s) || ASKS.test(s));
const takesBack = (s) => REFUSES.test(s) || TAKES_BACK.test(s);
const VALID_MS = 12 * 60 * 60_000;
const COMMAND = /<command-name>\/?([^<]*)<\/command-name>/;
const ARGS = /<command-args>([\s\S]*?)<\/command-args>/;

// Only the plain command: a variable, another folder or a second command could make it another one than the hook judged.
// The path has only letters that mean nothing to a shell, and no "..".
const PLAIN = /^[ \t]*((?!\S*\.\.)[\p{L}\p{N}_./@+-]*scripts\/pmx-auto)[ \t]+handover[ \t]+--tasks[ \t]+(?:"([^"$`\\\n]+)"|'([^'\n]+)'|([\p{L}\p{N}_./@+:,=-]+))\s*$/u;
export function handoverCommand(command) {
  const m = PLAIN.exec(command ?? "");
  return m && { script: m[1], file: m[2] ?? m[3] ?? m[4] };
}

const textIn = (content) => (typeof content === "string" ? content : Array.isArray(content) ? content.filter((c) => c?.type === "text").map((c) => c.text).join("\n") : "");
// Text a person pasted is not their words, whether or not the paste ends. It ends where the tag has the id it began with.
const withoutPasted = (text) => text.replace(/<pasted_content\b([^>]*)>[\s\S]*?(?:<\/pasted_content\1>|$)/g, "\n");
const sentencesOf = (text) => (withoutPasted(text).replace(/’/g, "'").match(/[^.!?。！？\n]+[.!?。！？]?/g) ?? []).map((whole) => ({ whole, s: whole.replace(HARMLESS, " ").trim() }));

// What a transcript line says to or by the person: { by: "person", text, command, at } or { by: "ai", text }; else null.
// Only the origin "human" is a person: one that is missing or not known is not.
function spoken(entry) {
  if (!entry || entry.isSidechain || entry.isMeta || entry.isCompactSummary) return null;
  if (entry.type === "assistant") return { by: "ai", text: textIn(entry.message?.content) };
  const sent = entry.type === "attachment" && entry.attachment?.type === "queued_command" && entry.attachment.commandMode === "prompt" ? { ...entry.attachment, content: entry.attachment.prompt }
    : entry.type === "user" ? { origin: entry.origin, content: entry.message?.content } : null;
  if (sent?.origin?.kind !== "human" || !Date.parse(entry.timestamp)) return null;
  const text = textIn(sent.content);
  const command = COMMAND.exec(text)?.[1];
  return { by: "person", text: command ? ARGS.exec(text)?.[1] ?? "" : text, command, at: entry.timestamp };
}

// Everything said in the session, oldest first, also what came before a compaction; empty when it cannot be read.
function conversation(file) {
  let fd;
  try {
    fd = openSync(file, "r");
  } catch {
    return [];
  }
  const said = [];
  try {
    for (const line of linesOf(fd, () => ['"human"', '"assistant"'], 0)) {
      if (!line.includes('"human"') && !line.includes('"assistant"')) continue;
      try {
        const x = spoken(JSON.parse(line));
        if (x?.text || x?.command) said.push(x);
      } catch {} // a line that is not whole yet
    }
  } finally {
    closeSync(fd);
  }
  return said;
}

// Whether a person typed /pmx-auto with these words, at or after `since`: for a window whose environment cannot tell.
export function typedCommand(file, words, since) {
  const from = Date.parse(since) - 60_000; // the transcript has the time the prompt was sent, a moment earlier
  return conversation(file).some((x) => x.by === "person" && x.command === "pmx-auto" && x.text.trim() === words && Date.parse(x.at) >= from);
}

const squash = (x) => String(x ?? "").replace(/`/g, "").replace(/\s+/g, " ").trim().toLowerCase();
// A title as it is compared: without the task's own number, tags or a full stop around it. "" when nothing else is there.
const nameOf = (title, id) => squash(title).replace(id ? new RegExp(`^${id}(?![\\w-])[:.]?\\s*`, "i") : /^$/, "").replace(/^(\[[^\]]*\]\s*)+/, "").replace(/[\s.…。!?！？]+$/, "");
const TASK_WORD = any("task"); // says nothing about which task
const wordsOf = (name) => name.split(/[\s,:;()"']+/).filter((w) => w.length > 1 && !TASK_WORD.test(w));

const NEXT_NUMBER = /(?=(?<![\w-])T-\d)(?<=T-\d.*)/i; // where the second task number of a line begins, and each one after it

// What came up of a task in what was said (heard: each text, also squashed). numberSaid, titleSaid: the number, and the title,
// long enough not to be there by chance: each tells that the task was talked about. titleSaidAnyLength, wordsNearNumber (the words
// of the title that were said with the number, on its line and up to the next number) only tell one task from another (otherTask).
function cameUp(task, heard) {
  const id = numberOf(task.id);
  const number = new RegExp(`(?<![\\w-])${id}(?![\\w-]*\\d)`, "i");
  const withNumber = id === "" ? [] : heard.filter((x) => number.test(x.text));
  const name = nameOf(task.title, id);
  const titleSaidAnyLength = name !== "" && !TASK_WORD.test(name) && heard.some((x) => x.squashed.includes(name));
  const around = withNumber.flatMap((x) => x.text.split("\n")).filter((line) => number.test(line)).flatMap((line) => line.split(NEXT_NUMBER)).filter((part) => number.test(part)).map(squash);
  return { numberSaid: withNumber.length > 0, titleSaid: titleSaidAnyLength && name.length > 2, titleSaidAnyLength, wordsNearNumber: wordsOf(name).filter((w) => around.some((part) => part.includes(w))) };
}

// The sentence of the person that hands work over: { words, at, all, before } (before: what was said until then), or
// { no: the reason's name in the texts }.
function handingWords(said, { now = Date.now() } = {}) {
  if (!said.some((x) => x.by === "person")) return { no: "noTranscript" };
  const sentences = said.flatMap((x, i) => (x.by === "person" && x.command !== "pmx-auto" ? sentencesOf(x.text).map((y) => ({ ...y, i })) : []));
  const last = sentences.findLastIndex((x) => handsOver(x.s));
  if (last < 0) return { no: sentences.some((x) => ABOUT.test(x.s) && REFUSES.test(x.s)) ? "saidNo" : "noWords" };
  if (sentences.slice(last + 1).some((x) => takesBack(x.s))) return { no: "takenBack" };
  const { whole, i } = sentences[last];
  if (now - Date.parse(said[i].at) > VALID_MS) return { no: "old" };
  return { words: withoutPasted(said[i].text).trim(), at: said[i].at, all: ALL.test(whole), before: said.slice(0, i + 1) };
}

// Why words said at this time start nothing any more, by the reason's name in the texts; null while they still count.
export const stoppedSince = (p, at) => Date.parse(at) <= Date.parse(readJson(p.lastStop));
export function spent(p, saidAt) {
  if (readJson(p.usedWords)?.includes(saidAt)) return "used";
  return stoppedSince(p, saidAt) ? "stopped" : null;
}

// The task list file as the hook and the command both name it, whatever folder each was called from.
export function listFile(cwd, file) {
  const at = path.resolve(cwd, file);
  try {
    return realpathSync(at);
  } catch {
    return at;
  }
}

// A task TASKS.md has goes by its title there: the model wrote this list, and nobody sees it before the start.
function titledByFolder(root, list) {
  const lines = existsSync(path.join(root, "TASKS.md")) ? readTaskLines(root) : [];
  return list.map((task) => {
    const id = numberOf(task?.id);
    const own = lines.filter((l) => l.id && l.id === id);
    return { task: own.length ? { ...task, id, title: own[0].title } : task, inFolder: own.length > 0, openInFolder: own.some(isOpen) };
  });
}

// Whether a title is the one that a line of TASKS.md has: its title as it is shown, up to the colon or up to the fields, with
// or without the note in brackets in front. Not a part of it: "Coupon page removal" is not "Coupon page". Spaces and characters
// that nobody sees do not count: a list has a space where TASKS.md may have such a character (oneLine).
export function sameTask(title, line) {
  const head = headOf(line);
  const titles = [line.title, ...[head, head.replace(/^\([^)]*\)\s*/, "")].flatMap((x) => [x, x.split(/:\s/)[0]])];
  const seen = (x) => nameOf(x, line.id).replace(/[\s\p{Cf}]+/gu, "");
  return titles.map(seen).includes(seen(title));
}

// Whether main has this very task of a list under its number: by the title in the list, or the one that the folder has for it.
export function isOnMain(root, onMain, task) {
  const titles = [task.title, titledByFolder(root, [task])[0].task.title];
  return onMain.some((l) => l.id && l.id === numberOf(task.id) && titles.some((x) => sameTask(x, l)));
}

// Whether main has finished this very task: the number alone does not say so, since this folder may have it for another one.
// sameAsMain: it was main's when it was accepted (planOf), so a new title there since then makes no other task of it.
export const hasFinished = (onMain, { id, title, sameAsMain }) => isFinished(onMain, id) && (Boolean(sameAsMain) || onMain.some((l) => l.id === numberOf(id) && sameTask(title, l)));

// Whether the talk was about another task than the one of this line: the list's title was said, or, when the AI put it in other
// words, at least half of the words that the line does not have were said next to the number.
function otherTask({ listTitle, titleSaidAnyLength, wordsNearNumber }, line) {
  if (titleSaidAnyLength) return true;
  const own = squash(headOf(line));
  const others = wordsOf(nameOf(listTitle, line.id)).filter((w) => !own.includes(w));
  return others.length > 0 && others.filter((w) => wordsNearNumber.includes(w)).length * 2 >= others.length;
}

// What the person handed over (handover-by-number): { task, why, there } for each task of the list. why: as in leftOutWhy, or null.
// there: main has finished this very task, so what needs it lacks nothing.
// The folder may be behind main, so this compares with main's TASKS.md (onMain: its lines): when the work is handed over, and
// again when its turn comes after a run. task.handed: what the hook saw, { inFolder, openInFolder, listTitle, listWhy } and cameUp;
// sameAsMain: main had this very task when it was accepted, so a new title there since then makes no other task of it.
// What main has finished is not done again, and a number that the folder does not have is looked up there. A task without a
// number is only looked up among what main has finished, by its title.
// stale: main could not be fetched now. texts: the words that say where a task was found.
// A number alone says nothing about a task that is not written down anywhere, and a title that was said under a number that
// main has for another task means that other task was not. A branch that the task goes on from says itself which one it is.
export function handedOver({ all, tasks }, onMain, { stale, texts }) {
  return tasks.map((handedTask) => {
    const { inFolder, openInFolder, numberSaid, titleSaid, listTitle, listWhy, sameAsMain } = handedTask.handed;
    const id = numberOf(handedTask.id);
    const own = onMain.filter((l) => (id ? l.id === id : sameTask(listTitle, l)));
    if (!id && (own.length > 1 || own.some(isOpen))) own.length = 0; // which one, or whether it is finished, is not known
    const hasTitle = (l) => nameOf(listTitle, id) === "" || sameTask(listTitle, l);
    const line = own.find(isOpen) ?? own.find(hasTitle) ?? own[0];
    const titled = !line || hasTitle(line);
    const same = titled || Boolean(sameAsMain);
    const done = Boolean(line) && !isOpen(line);
    const found = !inFolder && Boolean(line);
    const task = { ...handedTask, handed: { ...handedTask.handed, sameAsMain: Boolean(line) && same } };
    const out = (kind, of) => ({ task, why: { kind, of }, there: done && same });
    if (!same && !(inFolder && task.from && !done) && otherTask(task.handed, line)) return out("other", line.title);
    if (!inFolder && !line && id && (numberSaid || all) && !titleSaid) return out("noNumber", stale);
    if (!numberSaid && !titleSaid && !(all && (inFolder ? openInFolder : line))) return out("unsaid");
    if (done) return out("done", line.title);
    const notes = [...(found ? [texts.foundOnMain] : []), ...(titled ? [] : [inFolder ? texts.onMainAs(line.title) : texts.listedAs(listTitle)])];
    const why = squash(listWhy) && notes.length ? `${listWhy} (${notes.join(", ")})` : listWhy; // one that is missing stays missing: the list is refused for it
    return { task: { ...task, ...(found && { id, title: line.title }), why, handed: { ...task.handed, sameAsMain: found || task.handed.sameAsMain } }, why: null, there: false };
  });
}

// Called by the guard for the plain command: the reason it may not run, or null after writing what it may start with. The
// command reads that and not the task file, so a file changed in between changes nothing.
export function grantHandover(input, env, root) {
  const { script, file } = handoverCommand(input.tool_input.command);
  const cwd = input.cwd || root;
  const t = textOf(configLang(root)).handover;
  if (path.resolve(cwd, script) !== path.join(root, "scripts", "pmx-auto")) return t.no.otherScript(path.join(root, "scripts", "pmx-auto"));
  if (input.agent_id || !inCliWindow(env)) return t.no.session;
  const dir = stateDir(root, env);
  const p = paths(dir);
  const found = handingWords(conversation(input.transcript_path));
  const no = found.no ?? spent(p, found.at);
  if (no) return t.no[no];
  const from = listFile(cwd, file);
  let data;
  try {
    data = JSON.parse(readFileSync(from, "utf8"));
  } catch (e) {
    return t.no.list(e.message);
  }
  const heard = found.before.map((x) => ({ text: x.text, squashed: squash(x.text) }));
  const list = titledByFolder(root, [].concat(Array.isArray(data) ? data : data?.tasks ?? []));
  writeJson(p.handover(from), {
    root, sessionId: input.session_id, words: found.words, saidAt: found.at, all: found.all,
    data: { ...(Array.isArray(data) ? {} : data), tasks: list.map(({ task, ...seen }) => ({ ...task, handed: { ...seen, ...cameUp(task ?? {}, heard), listTitle: task?.title, listWhy: task?.why } })) }, at: new Date().toISOString(),
  });
  return null;
}
