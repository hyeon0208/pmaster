// auto-handover (T-210): "나머지 작업들은 자율작업으로 진행해줘" typed by a person starts autonomous work, with no command
// and no button. Whether a person typed it is read from Claude Code's own transcript of the session: every message there
// says where it came from (origin), also one sent while the AI was at work, and also in a background window, whose
// environment says nobody is there. The hook input says which file that is, so only the hook (guard.mjs) can judge it; the
// guard keeps the agent from writing transcripts. What the sentence means is the model's to judge: the words here are wide
// and only keep out a question or an order that is no handing over.
import { closeSync, openSync, readFileSync } from "node:fs";
import path from "node:path";
import { linesOf } from "../transcript-lines.mjs";
import { paths, readJson, stateDir, writeJson } from "./state.mjs";
import { configLang, TEXT, textOf } from "./text.mjs";

// A window of Claude Code, not a headless or an autonomous session.
export const inCliWindow = (env) => env.CLAUDE_CODE_ENTRYPOINT === "cli" && !env.PMX_AUTO_RUN;

// The words of every language count in every project: a person may not write in the project's docsLanguage.
const any = (key) => new RegExp(Object.values(TEXT).map((x) => x.said[key]).join("|"), "i");
const [ABOUT, HANDS_OVER, TAKES_BACK, ALL] = ["about", "handsOver", "takesBack", "all"].map(any);
// In one sentence: "do my part. That commit came from autonomous work" hands nothing over.
const handsOver = (text) => text.split(/[.!?。！？\n]+/).some((s) => ABOUT.test(s) && HANDS_OVER.test(s));
const VALID_MS = 12 * 60 * 60_000;
const COMMAND = /<command-name>\/?([^<]*)<\/command-name>/;
const ARGS = /<command-args>([\s\S]*?)<\/command-args>/;

// Only the plain command: a variable, another folder or a second command could make it another one than the hook judged.
const PLAIN = /^\s*(\S*scripts\/pmx-auto)\s+handover\s+--tasks\s+(?:"([^"$`\\]+)"|'([^']+)'|([^\s"'$`\\;&|<>()*?#~]+))\s*$/;
export function handoverCommand(command) {
  const m = PLAIN.exec(command ?? "");
  return m && { script: m[1], file: m[2] ?? m[3] ?? m[4] };
}

const textIn = (content) => (typeof content === "string" ? content : Array.isArray(content) ? content.filter((c) => c?.type === "text").map((c) => c.text).join("\n") : "");
// Text a person pasted is not their words, whether or not the paste ends.
const withoutPasted = (text) => text.replace(/<pasted_content\b[^>]*>[\s\S]*?(?:<\/pasted_content[^>]*>|$)/g, " ");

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

const squash = (x) => String(x ?? "").replace(/\s+/g, " ").trim().toLowerCase();
function cameUp(task, said) {
  const id = String(task?.id ?? "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const title = squash(task?.title);
  return said.some((x) => (id && new RegExp(`(?<![\\w-])${id}(?![\\w-]*\\d)`, "i").test(x.text)) || (title.length > 2 && squash(x.text).includes(title)));
}

// The sentence of the person that hands work over: { words, at, all, before } (before: what was said until then), or
// { no: the reason's name in the texts }.
function handedOver(said, { lastStop, used, now = Date.now() }) {
  if (!said.some((x) => x.by === "person")) return { no: "noTranscript" };
  const mine = said.map((x, i) => ({ ...x, i, own: withoutPasted(x.text) })).filter((x) => x.by === "person" && x.command !== "pmx-auto" && ABOUT.test(x.own));
  const last = mine.findLast((x) => handsOver(x.own));
  if (!last) return { no: "noWords" };
  if (mine.some((x) => x.i > last.i && TAKES_BACK.test(x.own))) return { no: "takenBack" };
  if (used.includes(last.at)) return { no: "used" };
  if (Date.parse(last.at) <= Date.parse(lastStop)) return { no: "stopped" };
  if (now - Date.parse(last.at) > VALID_MS) return { no: "old" };
  return { words: last.own.trim(), at: last.at, all: ALL.test(last.own), before: said.slice(0, last.i + 1) };
}

// Called by the guard for the plain command: the reason it may not run, or null after writing what it may start with. The
// command reads that and not the task file, so a file changed in between changes nothing.
export function grantHandover(input, env, root) {
  const { script, file } = handoverCommand(input.tool_input.command);
  const cwd = input.cwd || root;
  const t = textOf(configLang(root)).handover;
  if (path.resolve(cwd, script) !== path.join(root, "scripts", "pmx-auto")) return t.no.otherScript;
  if (input.agent_id || !inCliWindow(env)) return t.no.session;
  const dir = stateDir(root, env);
  const p = paths(dir);
  const found = handedOver(conversation(input.transcript_path), { lastStop: readJson(p.lastStop), used: readJson(p.usedWords) ?? [] });
  if (found.no) return t.no[found.no];
  let data;
  try {
    data = JSON.parse(readFileSync(path.resolve(cwd, file), "utf8"));
  } catch (e) {
    return t.no.list(e.message);
  }
  const list = Array.isArray(data) ? data : data?.tasks;
  writeJson(p.handover, { root, sessionId: input.session_id, words: found.words, saidAt: found.at, all: found.all, data, cameUp: Array.isArray(list) ? list.map((x) => cameUp(x, found.before)) : [], at: new Date().toISOString() });
  return null;
}
