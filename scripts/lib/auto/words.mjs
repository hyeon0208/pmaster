// auto-handover (T-213): "나머지 작업들은 자율작업으로 진행해줘" typed by a person starts autonomous work, with no command
// and no button. Whether a person typed it is read from Claude Code's own transcript of the session: every message there
// says where it came from (origin), also one sent while the AI was at work, and also in a background window, whose
// environment says nobody is there. The hook input says which file that is, so only the hook (guard.mjs) can judge it; the
// guard keeps the agent from writing transcripts. What the sentence means is the model's to judge: the words here are wide
// and only keep out a question or an order that is no handing over.
import { closeSync, openSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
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

// For comparing: one line, without a difference in spaces or capitals.
const squash = (x) => String(x ?? "").replace(/\s+/g, " ").trim().toLowerCase();
// The sentence of the person that hands work over: { words, at, all, before } (before: how much of said there is until then), or
// { no: the reason's name in the texts }.
function handedOver(said, { now = Date.now() } = {}) {
  if (!said.some((x) => x.by === "person")) return { no: "noTranscript" };
  const sentences = said.flatMap((x, i) => (x.by === "person" && x.command !== "pmx-auto" ? sentencesOf(x.text).map((y) => ({ ...y, i })) : []));
  const last = sentences.findLastIndex((x) => handsOver(x.s));
  if (last < 0) return { no: sentences.some((x) => ABOUT.test(x.s) && REFUSES.test(x.s)) ? "saidNo" : "noWords" };
  if (sentences.slice(last + 1).some((x) => takesBack(x.s))) return { no: "takenBack" };
  const { whole, i } = sentences[last];
  if (now - Date.parse(said[i].at) > VALID_MS) return { no: "old" };
  return { words: withoutPasted(said[i].text).trim(), at: said[i].at, all: ALL.test(whole), before: i + 1 };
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

const isFinished = (line) => line.checked || line.section === "Completed";
// The line of a number in one TASKS.md: the open one, if it is there twice.
const lineIn = (lines, id) => lines.find((l) => l.id === id && !isFinished(l)) ?? lines.find((l) => l.id === id);

// Whether one TASKS.md has the number, and only as finished.
export const finishedIn = (lines, id) => {
  const line = lineIn(lines, id);
  return Boolean(line) && isFinished(line);
};

// What the person handed over, for each task of the list that the hook kept (grant): { task, why }, why: null, or why it does
// not start. Only what came up in the conversation before their words does; with "all", also every task that is still open.
// here, onMain: the task lines of TASKS.md in their folder and on main as GitHub has it now, since the folder may be behind
// (T-216). A listed task goes by its title there: the model wrote the list, and nobody sees it before the start.
export function handedTasks({ data, all, transcript, saidBefore }, here, onMain) {
  const said = conversation(transcript).slice(0, saidBefore).map((x) => squash(x.text));
  return data.tasks.map((task) => pick(task, { said, all, here, onMain }));
}

function pick(task, { said, all, here, onMain }) {
  const id = String(task?.id ?? "").replace(/[^\w-]/g, "").toUpperCase(); // also without characters nobody sees
  const number = Boolean(id) && said.some((text) => new RegExp(`(?<![\\w-])${id}(?![\\w-]*\\d)`, "i").test(text));
  // longer: a title that this one may only be a part of.
  const named = (title, longer = "") => {
    const [name, other] = [title, longer].map((x) => squash(x).replace(/…$/, ""));
    return name.length > 2 && said.some((text) => (other.includes(name) ? text.replaceAll(other, " ") : text).includes(name));
  };
  const own = lineIn(here, id);
  const main = lineIn(onMain, id);
  // A number that nobody wrote down does not start, whatever title the list gives it. Work without one goes by its title, also when
  // the list gives it an id of its own.
  if (!own && !main && number && /^T-\d+$/.test(id)) return { task, why: { kind: "unlisted" } };
  if (!own && !main) return { task, why: named(task?.title) ? null : { kind: "unsaid" } };
  // A leader begins at main, or at the person's branch (from).
  const line = task.from ? own ?? main : main ?? own;
  const listed = { ...task, id, title: line.title };
  const cameUp = number || [own, main].some((l) => l && named(l.title));
  // Before unsaid: what needs this task does not wait for it, whether anybody named it or not.
  if (finishedIn(onMain, id)) return { task: listed, why: { kind: "finished" } };
  if (!cameUp && !all) return { task: listed, why: { kind: "unsaid" } };
  const twoTitles = own && main && !task.from && squash(own.title) !== squash(main.title);
  if (twoTitles) return { task: listed, why: named(main.title, own.title) ? null : { kind: "twoTitles", of: [own.title, main.title] } };
  // Finished in the folder but not on main: a leader that begins at main would make it again. Its branch may go on, when named.
  return { task: listed, why: own && isFinished(own) && !(task.from && cameUp) ? { kind: "finishedHere" } : null };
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
  const found = handedOver(conversation(input.transcript_path));
  const no = found.no ?? spent(p, found.at);
  if (no) return t.no[no];
  const from = listFile(cwd, file);
  let data;
  try {
    data = JSON.parse(readFileSync(from, "utf8"));
  } catch (e) {
    return t.no.list(e.message);
  }
  // Which tasks came up is worked out by the command (handedTasks): main's newest TASKS.md is not here yet.
  writeJson(p.handover(from), {
    root, sessionId: input.session_id, words: found.words, saidAt: found.at, all: found.all, transcript: input.transcript_path, saidBefore: found.before,
    data: { ...(Array.isArray(data) ? {} : data), tasks: [].concat(Array.isArray(data) ? data : data?.tasks ?? []) }, at: new Date().toISOString(),
  });
  return null;
}
