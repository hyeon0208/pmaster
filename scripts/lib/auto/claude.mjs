// Runs `claude -p` without a screen (stage-1 test T1) and reads its stream-json output: the session id (to resume),
// the result, permission denials and the last rate_limit_event (T2). Usage limits: a "five_hour" limit waits until it
// resets and resumes; "seven_day" stops the run. The rejected shape was not seen in testing, so an error result with a
// non-allowed status, or an error result that mentions a limit, counts as a limit. A login that ended and an outage: troubleOf.
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { anyRunning, groupOf, signalAll } from "../verify/run.mjs";
import { watchCommands } from "./leftovers.mjs";

export function limitOf(lastRate, result) {
  const info = lastRate?.rate_limit_info;
  const blocked = info && !["allowed", "allowed_warning"].includes(info.status);
  const errored = result?.is_error || (result && result.subtype !== "success");
  // With an answer handed in, the text is that answer: a review may speak of a rate limit (T-157).
  const mentions = !result?.structured_output && /usage limit|rate limit|limit reached|resets? at/i.test(String(result?.result ?? ""));
  if (!blocked && !(errored && mentions)) return null;
  const windows = info?.unifiedWindows ?? {};
  const notAllowed = (s) => Boolean(s) && !String(s).startsWith("allowed");
  const weekly = (blocked && info.rateLimitType === "seven_day") || notAllowed(windows.seven_day?.status);
  const resetsAt = (weekly ? windows.seven_day?.resetsAt : windows.five_hour?.resetsAt) ?? info?.resetsAt ?? null;
  return { type: weekly ? "seven_day" : "five_hour", resetsAt };
}

// Did Claude answer with this line of the stream? A message that Claude Code wrote itself says why no answer came.
export const isAnswer = (l) => (l.type === "result" ? l.subtype === "success" && !l.is_error : l.type === "assistant" && !l.error && l.message?.model !== "<synthetic>");

// Reads a stream line by line as it comes in.
export function byLine(onLine) {
  let buf = "";
  return (d) => {
    buf += d;
    const lines = buf.split("\n");
    buf = lines.pop();
    for (const line of lines) {
      let l;
      try { l = JSON.parse(line); } catch { continue; }
      onLine(l);
    }
  };
}

// Why a failed session got no answer from Claude, when that is known (T-262): "login" and "account" (payment, a hold, the
// organization) only a person can put right; "down" (overload, network) passes. null: no such error, or one that this cannot
// tell. kind: the error of the session's last message, which older versions of Claude Code do not give. Only of a session
// without an answer: a review may speak of a failed login.
const TROUBLE = {
  authentication_failed: "login", cloud_credential_error: "login",
  oauth_org_not_allowed: "account", account_on_hold: "account", billing_error: "account",
  overloaded: "down", server_error: "down", rate_limit: "down",
};
const NO_LOGIN = /^(?:Failed to authenticate|Not logged in|Login expired|Invalid API key|OAuth (?:access )?token)\b/;
export function troubleOf(result, kind) {
  if (!result?.is_error || result.structured_output) return null;
  if (kind && kind !== "unknown") return TROUBLE[kind] ?? null;
  const status = result.api_error_status ?? null;
  if (status === 401 || NO_LOGIN.test(String(result.result ?? ""))) return "login";
  return result.terminal_reason === "api_error" && (status === null || status === 429 || status >= 500) ? "down" : null;
}

// Why a tool call was refused, in one line: the block message of one of pmaster's hooks (guard, docs guard, plan gate) or
// the auto mode classifier's label. Another hook's message, or a label that is not a few title words, may quote the call:
// fixed words stand for it. Ordinary tool errors (a failing command) are not blocks.
const OWN_HOOK = /^(?:agent-flow |pmaster )(guard|docs guard|plan gate) blocked: (.*)$/;
const LABEL = /^[A-Z][a-z]+(?: (?:[A-Z][a-z]+|and|by|for|in|of|or|the|to|with))*$/;
const fileOf = (input) => [input?.file_path, input?.notebook_path, input?.relative_path].find((p) => typeof p === "string") ?? null;
const saidIn = (content) => (Array.isArray(content) ? content.map((c) => c?.text ?? "").join("\n") : String(content ?? ""));
function blockReason(content, input) {
  const t = saidIn(content);
  const hook = t.match(/hook error: \[[^\]]*\]: ([^\n]+)/);
  if (hook) {
    const own = hook[1].match(OWN_HOOK);
    if (!own) return "refused by a hook that is not pmaster's";
    const said = own[2].replace(/\. Protected paths, merges and deploys.*$/, "");
    return `${own[1]}: ${fileOf(input) === null ? withoutCall(said, input) : said}`;
  }
  const cls = t.match(/denied by the Claude Code auto mode classifier\.(?: Reason: \[([^\]]+)\])?/);
  if (cls) return LABEL.test(cls[1] ?? "") ? `auto mode classifier: ${cls[1]}` : "auto mode classifier";
  return /permission .*denied|denied permission/i.test(t) ? "permission denied" : null;
}

// pmaster's own messages name parts of the call (a program, a path, a setting). Of a call without a file path, such as a
// command, only words stay that are plain and not in the call, or are in this list, where they tell nothing of it.
const TELLS_NOTHING = new Set(`a agent agent's an and any apply are as at be before bash blocked branch by call can cannot change changed changes check checked
  clean command commit commits config could cp delete deletes deploy directory discard docs does each fetch file files first folder for force from gate gh
  git glob grep guard has hook hooks in into is it its large link ln match merge mv needs no not of on one open or outside patch path paths person plan pre-commit
  progress protected publish pull push read reads redirect removes reset restore rm run runner runs secrets sed session setting skips tee temp that the them these
  they this to tool touch unpacks update user verify which with worktree write writes -D -f -i -rf --force --hard --no-verify .env AI CLAUDECODE core.hooksPath`.split(/\s+/));
const PLAIN = /^-{0,2}\p{L}[\p{Ll}\p{Lo}]*(?:['-][\p{Ll}\p{Lo}]+)*$/u;
function withoutCall(reason, input) {
  const given = new Set(JSON.stringify(input ?? {}).replace(/\\[nrt]/g, " ").split(/[^\p{L}\p{N}'-]+|(?<![\p{L}\p{N}])'|'(?![\p{L}\p{N}])/u));
  const kept = (word) => !word || TELLS_NOTHING.has(word) || (PLAIN.test(word) && !given.has(word));
  return reason
    .replace(/[^\s()[\]{}"`,;]+/g, (w) => (kept(w.replace(/^'+|[.:!?']+$/g, "")) ? w : "…"))
    .replace(/…(?:[\s,]*…)+/g, "…");
}

// Paths only, relative to the worktree, without the home folder: the report may be a public issue. Bash command text
// is never kept.
function blockEntry(tool, input, reason, cwd) {
  const home = os.homedir();
  const tidy = (s) => (cwd ? s.split(`${cwd}/`).join("") : s).split(home).join("~");
  const p = fileOf(input);
  let where = null;
  if (p !== null) {
    const abs = path.resolve(cwd ?? "/", p);
    const rel = cwd ? path.relative(cwd, abs) : abs;
    where = rel.startsWith("..") || path.isAbsolute(rel) ? tidy(abs) : rel;
  }
  return { tool, path: where, reason: tidy(reason).slice(0, 200) };
}

// Each refused call once, the last eight: what the records and the report keep.
export function distinctBlocks(blocks) {
  const key = (b) => `${b.tool} ${b.path} ${b.reason}`;
  return blocks.filter((b, i) => blocks.findIndex((x) => key(x) === key(b)) === i).slice(-8);
}

// The calls that could show the session the commit it works on: how many ran, and those that did not (T-124). A command that
// ended with an error did run. Everything else without a good result counts as refused, in whatever words: those are not
// kept, they may hold the command. A command that only tells the time or place, or prints its own words, shows nothing, and
// every reviewer is told to run date.
const LOOKS = ["Bash", "Read", "Grep", "Glob"];
const SHOWS_NOTHING = /^\s*(?:#.*|\$|(?:(?:env|export)\s+)?(?:\w+=\S*(?:\s+|$))*(?:(?:\/\S*\/)?(?:date|pwd|echo|printf|cd|true)(?:\s.*)?)?)$/;
function showsNothing(command) {
  const bare = String(command ?? "")
    .replace(/'[^']*'/g, "")
    .replace(/"([^"]*)"/g, (_, text) => (/`|\$\(/.test(text.replace(/\$\{[^}`(]*\}/g, "")) ? text : ""))
    .replace(/\$\{[^}`(]*\}/g, "")
    .replace(/(?:\d*|&)>+&?\s*[^\s;&|()<>`]*/g, " ");
  return bare.split(/[;&|(){}`\n]/).every((part) => SHOWS_NOTHING.test(part));
}
function looksOf(uses, results, cwd) {
  const looks = { ran: 0, refused: [] };
  for (const { id, name, input } of uses.values()) {
    if (!LOOKS.includes(name)) continue;
    const res = results.get(id);
    const ran = res && (!res.is_error || (name === "Bash" && /^\s*Exit code \d/.test(saidIn(res.content))));
    if (!ran) looks.refused.push(blockEntry(name, input, (res && blockReason(res.content, input)) ?? (res ? "refused or failed, for a reason not known here" : "no result came"), cwd));
    else if (name !== "Bash" || !showsNothing(input?.command)) looks.ran += 1;
  }
  return looks;
}

// How a leader's last answer ends: the reason when it says BLOCKED ("" without one), else null. The later of a BLOCKED
// line and a line that is just DONE counts; both may carry markdown. Read by the runner and the Stop hook alike.
export function blockedReason(text) {
  let reason = null;
  for (const line of String(text ?? "").split("\n")) {
    if (/^[\s*_`]*DONE[\s*_`.]*$/.test(line)) {
      reason = null;
      continue;
    }
    const m = line.match(/^[\s>*_`-]*BLOCKED[*_`]*(?:\s*[:：]|\s+[-–—]\s|\s*$)(.*)$/);
    if (m || reason === "") reason = (m ? m[1] : line).replace(/^[\s*_]+|[\s*_`]+$/g, "");
  }
  return reason?.split(os.homedir()).join("~") ?? null;
}

export function parseStream(text, { cwd = null } = {}) {
  // handedIn: the input of the StructuredOutput call, when that is the session's last word and Claude Code took it.
  const out = { sessionId: null, result: null, lastRate: null, denials: [], cost: 0, blocks: [], leaderBlocked: null, handedIn: null, answered: false };
  let lastSaid = null;
  let kind = null;
  const uses = new Map();
  const results = new Map();
  const seen = new Set();
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let l;
    try {
      l = JSON.parse(line);
    } catch {
      continue;
    }
    if (l.session_id) out.sessionId = l.session_id;
    if (l.type === "rate_limit_event") out.lastRate = l;
    if (l.type === "assistant" && !l.parent_tool_use_id) kind = l.error ?? null; // a sub-agent's error is not the session's
    out.answered ||= isAnswer(l);
    for (const c of Array.isArray(l.message?.content) ? l.message.content : []) {
      if (l.type === "assistant") {
        lastSaid = c;
        out.handedIn = null;
      }
      if (c.type === "tool_result" && !c.is_error && lastSaid?.name === "StructuredOutput" && c.tool_use_id === lastSaid.id) out.handedIn = lastSaid.input;
      if (c.type === "tool_use") uses.set(c.id, c);
      if (c.type === "tool_result") results.set(c.tool_use_id, c);
      if (c.type !== "tool_result" || !c.is_error) continue;
      const use = uses.get(c.tool_use_id);
      const reason = blockReason(c.content, use?.input);
      if (!reason) continue;
      seen.add(c.tool_use_id);
      out.blocks.push(blockEntry(use?.name ?? "?", use?.input, reason, cwd));
    }
    if (l.type === "result") {
      out.result = l;
      out.denials = l.permission_denials ?? [];
      out.cost = l.total_cost_usd || out.cost; // a crash may end with a result that says 0
      for (const d of out.denials) if (!seen.has(d.tool_use_id)) out.blocks.push(blockEntry(d.tool_name, d.tool_input, "permission denied", cwd));
      out.leaderBlocked = blockedReason(l.result);
    }
  }
  out.looks = looksOf(uses, results, cwd);
  out.trouble = troubleOf(out.result, kind);
  out.limit = ["login", "account"].includes(out.trouble) ? null : limitOf(out.lastRate, out.result);
  if (out.limit) out.trouble = null;
  out.ok = Boolean(out.result) && out.result.subtype === "success" && !out.result.is_error;
  out.text = out.result?.result ?? "";
  out.structured = out.result?.structured_output ?? null;
  return out;
}

// Sessions the runner starts, and every other step that runs a task's code, get no GitHub login: no token variables and an
// empty gh config folder, so a leader cannot read CI through a forged path, open pull requests or merge with gh. The runner
// keeps its own login (origin.mjs).
const GH_VARS = ["GH_TOKEN", "GITHUB_TOKEN", "GH_ENTERPRISE_TOKEN", "GITHUB_ENTERPRISE_TOKEN", "GH_HOST"];
let emptyGh = null;
// extra: more variables, undefined for one that is not to be there (apartVars).
export function sessionEnv(base, extra = {}) {
  emptyGh ??= mkdtempSync(path.join(os.tmpdir(), "pmx-auto-nogh-"));
  const env = { ...base };
  for (const k of GH_VARS) delete env[k];
  return withoutGitLogin({ ...env, GH_CONFIG_DIR: emptyGh, ...extra });
}

// Git's own login too (T-093, docs/adr/0041): git started with these variables reaches only repositories on this computer,
// wherever a login lies (keychain, SSH key, address, header, ~/.netrc). The empty helper and the two for prompts are for what
// asks git for a login and connects by itself (git-lfs). Set last: the person may have the same variables. Their other
// settings from GIT_CONFIG_COUNT stay, and so does SSH_AUTH_SOCK, which may sign commits. Code that starts git without
// these variables is not stopped.
function withoutGitLogin(env) {
  const n = Number(env.GIT_CONFIG_COUNT) || 0;
  return {
    ...env, GIT_ALLOW_PROTOCOL: "file", GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "false",
    GIT_CONFIG_COUNT: String(n + 2), [`GIT_CONFIG_KEY_${n}`]: "credential.helper", [`GIT_CONFIG_VALUE_${n}`]: "",
    // A rebase moves only its own branch, whatever the person has set: the commits may also be those of a branch of theirs.
    [`GIT_CONFIG_KEY_${n + 1}`]: "rebase.updateRefs", [`GIT_CONFIG_VALUE_${n + 1}`]: "false",
  };
}

const GRACE_MS = 10_000; // SIGTERM to SIGKILL: time for claude to write its session (resume) and git to drop index.lock
const LEFTOVER_MS = 5000; // after claude ended, how long a process it left may keep its output open

// opts: cwd, prompt, settings (frozen settings file), env, model, resume, permissionMode, jsonSchema, timeoutMs, onLine,
// shouldStop, resumeNote (told after a wait for the usage limit); graceMs and pollMs only shorten the waits for tests.
// The prompt goes in on standard input: the operating system limits how long arguments may be (T-127).
// claude runs in its own process group. At the time limit or a person's stop the group and every descendant are cut
// (SIGTERM, SIGKILL after graceMs) and the result is not ok (cut: "timeout" | "stopped"). When claude ended but a
// process it left still holds the output, that group is cut too and the result stands (cut: "leftover"). However it
// ended, what the AI's commands left running is ended before the result is given (leftovers.mjs).
export function runClaude(opts) {
  const args = ["-p", "--output-format", "stream-json", "--verbose", "--permission-mode", opts.permissionMode ?? "auto"];
  if (opts.settings) args.push("--settings", opts.settings);
  if (opts.model) args.push("--model", opts.model);
  if (opts.resume) args.push("--resume", opts.resume);
  if (opts.jsonSchema) args.push("--json-schema", JSON.stringify(opts.jsonSchema));
  for (const t of opts.disallowedTools ?? []) args.push("--disallowedTools", t);
  return new Promise((resolve) => {
    const child = spawn(opts.bin ?? "claude", args, { cwd: opts.cwd, env: sessionEnv(process.env, opts.env), stdio: ["pipe", "pipe", "pipe"], detached: true });
    let out = "";
    let err = "";
    let cut = null;
    let procs = [];
    let exitCode = null;
    let done = false;
    let leftover = null;
    const commands = child.pid > 0 ? watchCommands(child.pid) : null;
    const stopTimers = () => {
      clearTimeout(timer);
      clearTimeout(leftover);
      clearInterval(poll);
    };
    const end = async () => {
      if (done) return;
      done = true;
      stopTimers();
      if (cut) signalAll(child.pid, procs, "SIGKILL"); // what left the group and ignored SIGTERM
      child.stdout.destroy();
      child.stderr.destroy();
      const leftovers = (await commands?.end()) ?? null;
      const p = parseStream(out, { cwd: opts.cwd });
      const ok = p.ok && cut !== "timeout" && cut !== "stopped";
      const why = cut === "timeout" ? `timed out after ${Math.round(opts.timeoutMs / 1000)}s` : cut === "stopped" ? "stopped" : null;
      resolve({ ...p, ok, cut, leftovers, exitCode, error: ok ? null : (why ?? (err.trim().split("\n").pop() || p.text.slice(0, 300) || `exit ${exitCode}`)) });
    };
    // A pid only after a successful spawn: process.kill(-0) would signal the runner's own group.
    const kill = (why) => {
      if (cut || done || !(child.pid > 0)) return;
      cut = why;
      stopTimers();
      procs = groupOf(child.pid) ?? [];
      signalAll(child.pid, procs, "SIGTERM");
      setTimeout(() => {
        if (done) return;
        signalAll(child.pid, procs, "SIGKILL");
        setTimeout(end, 1000); // a process that left the group may still hold the output
      }, opts.graceMs ?? GRACE_MS);
    };
    const timer = opts.timeoutMs ? setTimeout(() => kill("timeout"), opts.timeoutMs) : null;
    // A person's stop ends the session within a few seconds (the work so far stays in the worktree and session).
    const poll = opts.shouldStop ? setInterval(() => { if (opts.shouldStop()) kill("stopped"); }, opts.pollMs ?? 5000) : null;
    child.stdout.on("data", (d) => {
      out += d;
      opts.onData?.(String(d));
    });
    child.stderr.on("data", (d) => { err += d; });
    child.on("error", (e) => {
      if (done) return;
      done = true;
      stopTimers();
      commands?.end();
      resolve({ ...parseStream(""), ok: false, error: e.code === "ENOENT" ? "claude CLI not found" : e.message });
    });
    child.stdin.on("error", () => {}); // claude ended before it read all of it: how it ended says why
    child.stdin.end(opts.prompt);
    child.on("exit", (code) => {
      exitCode = code;
      if (!cut && !done) leftover = setTimeout(() => kill("leftover"), LEFTOVER_MS);
    });
    child.on("close", (code) => {
      exitCode ??= code;
      // Cut: end early only when every process is gone, so one in another group still gets its grace before SIGKILL.
      if (!cut || (groupOf(child.pid)?.length === 0 && !anyRunning(procs))) end();
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// How long to rest after each failure of an outage. claude tried again for minutes by itself before each. Counted in rests,
// not by the clock: a computer that slept did not try.
export const REST_MINUTES = [1, 2, 5, 10, 15, 30, 30, 30, 30, 30];
const MINUTE_MS = Number(process.env.PMX_AUTO_REST_MS || 60_000); // shorter in tests

// Runs, and on a five-hour limit waits until it resets (plus a minute) and resumes the same session. When Claude cannot be
// reached it rests and resumes it too; when only a person can help it does so once, after a minute (sessions that renew the
// login at the same time can fail once), and again only if the session got an answer in between. gaveUp: none of that
// helped: { trouble, since: when the last rest began }. The time spent waiting, from when a wait began, is returned so the
// per-task time limit can leave it out (intent 5). shouldStop() ends the wait early. looks are those of the whole session:
// what it saw or was refused before the wait counts too. noteCost(result) is told every call, also those before a wait.
export async function runWithLimits(opts, { now = () => Date.now(), wait = sleep, shouldStop = () => false, log = () => {}, noteCost = () => {} } = {}) {
  let waited = 0;
  const looks = { ran: 0, refused: [] };
  const run = async (o) => {
    const res = await runClaude(o);
    noteCost(res);
    looks.ran += res.looks.ran;
    looks.refused.push(...res.looks.refused);
    if (res.leftovers) log({ event: "leftovers", ...res.leftovers });
    return res;
  };
  let r = await run(opts);
  let rests = 0;
  let refused = 0; // failures that only a person can end, since the session's last answer
  let since = null;
  while ((r.limit?.type === "five_hour" || r.trouble) && !shouldStop()) {
    const from = now();
    let until;
    let why;
    if (r.trouble) {
      const byPerson = r.trouble !== "down";
      refused = (r.answered ? 0 : refused) + (byPerson ? 1 : 0);
      if (refused > 1 || rests === REST_MINUTES.length) return { ...r, looks, waitedMs: waited, gaveUp: { trouble: r.trouble, since } };
      since = from;
      until = since + (byPerson ? 1 : REST_MINUTES[rests]) * MINUTE_MS;
      rests += 1;
      why = "Claude could not be reached for a while";
      log({ event: "rest", trouble: r.trouble, until: new Date(until).toISOString() });
    } else {
      until = r.limit.resetsAt ? r.limit.resetsAt * 1000 + 60_000 : from + 30 * 60_000;
      why = "the usage limit has reset";
      log({ event: "limit-wait", until: new Date(until).toISOString() });
    }
    while (now() < until && !shouldStop()) await wait(Math.min(60_000, until - now()));
    waited += now() - from;
    if (shouldStop()) break;
    const resume = r.sessionId ?? opts.resume;
    const prompt = resume ? `Continue where you stopped (${why}).${opts.resumeNote ? ` ${opts.resumeNote}` : ""}` : opts.prompt; // a new session knows nothing of it
    r = await run({ ...opts, resume, prompt });
  }
  return { ...r, looks, waitedMs: waited };
}
