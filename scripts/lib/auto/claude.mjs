// Runs `claude -p` without a screen (stage-1 test T1) and reads its stream-json output: the session id (to resume),
// the result, permission denials and the last rate_limit_event (T2). Usage limits: a "five_hour" limit waits until it
// resets and resumes; "seven_day" stops the run. The rejected shape was not seen in testing, so an error result with a
// non-allowed status, or an error result that mentions a limit, counts as a limit.
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export function limitOf(lastRate, result) {
  const info = lastRate?.rate_limit_info;
  const blocked = info && !["allowed", "allowed_warning"].includes(info.status);
  const errored = result?.is_error || (result && result.subtype !== "success");
  const mentions = /usage limit|rate limit|limit reached|resets? at/i.test(String(result?.result ?? ""));
  if (!blocked && !(errored && mentions)) return null;
  const windows = info?.unifiedWindows ?? {};
  const notAllowed = (s) => Boolean(s) && !String(s).startsWith("allowed");
  const weekly = (blocked && info.rateLimitType === "seven_day") || notAllowed(windows.seven_day?.status);
  const resetsAt = (weekly ? windows.seven_day?.resetsAt : windows.five_hour?.resetsAt) ?? info?.resetsAt ?? null;
  return { type: weekly ? "seven_day" : "five_hour", resetsAt };
}

// Why a tool call was refused, in one line: a hook's block message (guard, docs guard, plan gate) or the auto mode
// classifier's reason. Ordinary tool errors (a failing command) are not blocks.
function blockReason(content) {
  const t = Array.isArray(content) ? content.map((c) => c?.text ?? "").join("\n") : String(content ?? "");
  const hook = t.match(/hook error: \[[^\]]*\]: ([^\n]+)/);
  if (hook) return hook[1].replace(/^(?:agent-flow |pmaster )?(.*?) blocked: /, "$1: ").replace(/\. Protected paths, merges and deploys.*$/, "");
  const cls = t.match(/denied by the Claude Code auto mode classifier\. Reason: \[([^\]]+)\]/);
  if (cls) return `auto mode classifier: ${cls[1]}`;
  return /permission .*denied|denied permission/i.test(t) ? "permission denied" : null;
}

// Paths only, relative to the worktree, without the home folder: the report may be a public issue. Bash command text
// is never kept.
function blockEntry(tool, input, reason, cwd) {
  const home = os.homedir();
  const tidy = (s) => (cwd ? s.split(`${cwd}/`).join("") : s).split(home).join("~");
  const p = input?.file_path ?? input?.notebook_path ?? input?.relative_path ?? null;
  let where = null;
  if (typeof p === "string") {
    const abs = path.resolve(cwd ?? "/", p);
    const rel = cwd ? path.relative(cwd, abs) : abs;
    where = rel.startsWith("..") || path.isAbsolute(rel) ? tidy(abs) : rel;
  }
  return { tool, path: where, reason: tidy(reason).slice(0, 200) };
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
  const out = { sessionId: null, result: null, lastRate: null, denials: [], cost: 0, blocks: [], leaderBlocked: null };
  const uses = new Map();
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
    for (const c of Array.isArray(l.message?.content) ? l.message.content : []) {
      if (c.type === "tool_use") uses.set(c.id, c);
      if (c.type !== "tool_result" || !c.is_error) continue;
      const reason = blockReason(c.content);
      if (!reason) continue;
      const use = uses.get(c.tool_use_id);
      seen.add(c.tool_use_id);
      out.blocks.push(blockEntry(use?.name ?? "?", use?.input, reason, cwd));
    }
    if (l.type === "result") {
      out.result = l;
      out.denials = l.permission_denials ?? [];
      out.cost = l.total_cost_usd ?? 0;
      for (const d of out.denials) if (!seen.has(d.tool_use_id)) out.blocks.push(blockEntry(d.tool_name, d.tool_input, "permission denied", cwd));
      out.leaderBlocked = blockedReason(l.result);
    }
  }
  out.limit = limitOf(out.lastRate, out.result);
  out.ok = Boolean(out.result) && out.result.subtype === "success" && !out.result.is_error;
  out.text = out.result?.result ?? "";
  out.structured = out.result?.structured_output ?? null;
  return out;
}

// Sessions the runner starts get no GitHub login: no token variables and an empty gh config folder, so a leader
// cannot read CI through a forged path, open pull requests or merge with gh. The runner keeps its own login.
const GH_VARS = ["GH_TOKEN", "GITHUB_TOKEN", "GH_ENTERPRISE_TOKEN", "GITHUB_ENTERPRISE_TOKEN", "GH_HOST"];
let emptyGh = null;
export function sessionEnv(base, extra = {}) {
  emptyGh ??= mkdtempSync(path.join(os.tmpdir(), "pmx-auto-nogh-"));
  const env = { ...base };
  for (const k of GH_VARS) delete env[k];
  return { ...env, GH_CONFIG_DIR: emptyGh, ...extra };
}

// opts: cwd, prompt, settings (frozen settings file), env, model, resume, permissionMode, jsonSchema, timeoutMs, onLine
export function runClaude(opts) {
  const args = ["-p", opts.prompt, "--output-format", "stream-json", "--verbose", "--permission-mode", opts.permissionMode ?? "auto"];
  if (opts.settings) args.push("--settings", opts.settings);
  if (opts.model) args.push("--model", opts.model);
  if (opts.resume) args.push("--resume", opts.resume);
  if (opts.jsonSchema) args.push("--json-schema", JSON.stringify(opts.jsonSchema));
  for (const t of opts.disallowedTools ?? []) args.push("--disallowedTools", t);
  return new Promise((resolve) => {
    const child = spawn(opts.bin ?? "claude", args, { cwd: opts.cwd, env: sessionEnv(process.env, opts.env), stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    const timer = opts.timeoutMs ? setTimeout(() => child.kill("SIGTERM"), opts.timeoutMs) : null;
    // A person's stop ends the session within a few seconds (the work so far stays in the worktree and session).
    const poll = opts.shouldStop ? setInterval(() => { if (opts.shouldStop()) child.kill("SIGTERM"); }, 5000) : null;
    child.on("close", () => poll && clearInterval(poll));
    child.stdout.on("data", (d) => {
      out += d;
      opts.onData?.(String(d));
    });
    child.stderr.on("data", (d) => { err += d; });
    child.on("error", (e) => {
      if (timer) clearTimeout(timer);
      resolve({ ...parseStream(""), ok: false, error: e.code === "ENOENT" ? "claude CLI not found" : e.message });
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      const p = parseStream(out, { cwd: opts.cwd });
      resolve({ ...p, exitCode: code, error: p.ok ? null : (err.trim().split("\n").pop() || p.text.slice(0, 300) || `exit ${code}`) });
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs, and on a five-hour limit waits until it resets (plus a minute) and resumes the same session. The time spent
// waiting is returned so the per-task time limit can leave it out (intent 5). shouldStop() ends the wait early.
export async function runWithLimits(opts, { now = () => Date.now(), wait = sleep, shouldStop = () => false, log = () => {} } = {}) {
  let waited = 0;
  let r = await runClaude(opts);
  while (r.limit?.type === "five_hour" && !shouldStop()) {
    const until = r.limit.resetsAt ? r.limit.resetsAt * 1000 + 60_000 : now() + 30 * 60_000;
    log({ event: "limit-wait", until: new Date(until).toISOString() });
    while (now() < until && !shouldStop()) {
      const step = Math.min(60_000, until - now());
      await wait(step);
      waited += step;
    }
    if (shouldStop()) break;
    r = await runClaude({ ...opts, resume: r.sessionId ?? opts.resume, prompt: "Continue where you stopped (the usage limit has reset)." });
  }
  return { ...r, waitedMs: waited };
}
