// Claude Code Stop hook. Judging lives in scripts/verify; this only calls it and decides whether to block the stop.
// - No In Progress task in TASKS.md: allow (planning and question sessions are never blocked).
// - The feature's plan is not approved yet: allow (the agent is asking the person).
// - verify already found this very content VERIFIED: allow without running it again.
// - verify not VERIFIED: block with the failures, up to maxIterations (workflow.config.json) blocks in a row.
// - verify does not end within limitSec: end it and block too, before Claude Code cuts this hook (a cut hook blocks nothing).
// - After that: allow, and record the stop and its cause in the feature's progress.md (escape hatch).
// - CI judges the project's pull requests (ciJudges): allow without verify (CI runs the whole of it before the merge).
// - The leader of autonomous work ends with BLOCKED: allow without verify (the runner holds the task and never merges it).
import { appendFileSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { recordFromTasks } from "./active-record.mjs";
import { blockedReason } from "./auto/claude.mjs";
import { updateJson } from "./state-file.mjs";
import os from "node:os";
import path from "node:path";
import { ciJudges } from "./git-config.mjs";
import { featureState } from "./task-state.mjs";
import { alreadyVerified } from "./verify/last-verified.mjs";
import { runLimited } from "./verify/limited.mjs";
import { appendProgress, brokenList, subProjects } from "./records.mjs";
import { tasksHere } from "./tasks-here.mjs";

const root = process.env.CLAUDE_PROJECT_DIR ?? path.join(import.meta.dirname, "..", "..");
// How long Claude Code waits for this hook: its timeout in the settings, else Claude Code's own default (10 minutes).
function hookTimeoutSec() {
  try {
    const { hooks } = JSON.parse(readFileSync(path.join(root, ".claude", "settings.json"), "utf8"));
    return hooks.Stop.flatMap((g) => g.hooks).find((h) => h.command?.includes("stop-hook.mjs")).timeout || 600;
  } catch {
    return 600;
  }
}
// A minute before that (half of it when it is short), counted from this hook's start, to end verify and answer.
const timeoutSec = hookTimeoutSec();
const limitSec = Math.max(timeoutSec - 60, timeoutSec / 2);
// autonomous-work: a leader session runs both the project's hooks and the copy frozen at the start (stage-1 test T8).
// Only the frozen copy judges, so the stop is not counted twice; it calls its own verify, not the worktree's.
const autoHome = process.env.PMX_AUTO_HOME || path.join(os.homedir(), ".pmaster", "auto");
const real = (p) => { try { return realpathSync(p); } catch { return p; } };
const frozen = real(import.meta.dirname).startsWith(`${real(autoHome)}${path.sep}`);
if (process.env.PMX_AUTO_RUN && !frozen) process.exit(0);
let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  // A malformed payload must not trap the session; treat it as a fresh stop.
}

// The root TASKS.md first, then tracked sub-project ones (examples/<name>/TASKS.md): a session started at the root
// works on a sub-project with `scripts/verify --root <dir>`, and that project's task list is the one in progress.
// A list that has to be here and cannot be read blocks once: without it nobody knows whether a task is open.
const broken = brokenList(root);
if (broken) {
  if (!input.stop_hook_active) process.stdout.write(JSON.stringify({ decision: "block", reason: `The task list cannot be read: ${broken}. Tell the person.` }));
  process.exit(0);
}
let sub = "";
let active = [];
for (const dir of ["", ...subProjects(root)]) {
  active = tasksHere(path.join(root, dir)).tasks;
  if (active.length) {
    sub = dir;
    break;
  }
}
if (active.length === 0) process.exit(0);
// The record of the task and its branch (stage-records), also when no prompt follows the turn that started the task.
recordFromTasks(path.join(root, sub));
if (process.env.PMX_AUTO_RUN && process.env.PMX_AUTO_ROLE === "leader" && blockedReason(input.last_assistant_message) !== null) process.exit(0);
// CI checks the leader's pull request as soon as the session ends (auto-fast; the runner sets this, and says so to the
// leader), so verify does not run here first.
if (process.env.PMX_AUTO_RUN && process.env.PMX_AUTO_ROLE === "leader" && process.env.PMX_AUTO_CI === "1") process.exit(0);

let config = {};
try {
  config = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
} catch {
  // Defaults when the config is missing or unreadable.
}
const max = config.maxIterations ?? 3;
// CI runs the whole verify on the pull request before anything merges, so it does not run here at every stop. A leader
// follows what its runner decided (PMX_AUTO_CI above). A sub-project is checked here: ciJudges only knows the root's CI.
if (!process.env.PMX_AUTO_RUN && !sub && ciJudges(root, config)) process.exit(0);

const task = active.find((t) => t.feature);
const feature = task?.feature;

// Waiting for the person's answer or approval: the plan gate already blocks code, and land and the judge still verify.
if (feature && featureState(path.join(root, sub), feature, task.id ?? null).waiting) process.exit(0);

const stateDir = path.join(root, ".pmaster", "state");
const stateFile = path.join(stateDir, "stop-hook.json");
mkdirSync(stateDir, { recursive: true });
const session = input.session_id ?? null;

// --root is relative to root (the cwd below): a frozen copy's verify would otherwise judge its own folder.
const args = [path.join(import.meta.dirname, "..", "verify"), "--root", sub || ".", ...(feature ? ["--feature", feature] : [])];
const reset = () => updateJson(stateFile, () => ({ session, blocks: 0 }));
if (alreadyVerified(path.join(root, sub))) {
  reset();
  process.exit(0);
}

// verify runs in its own process group, so a signal to this hook is passed on as SIGTERM: verify then ends its checks
// and removes its temp folders itself.
let stopped = 0;
for (const [signal, n] of [["SIGHUP", 1], ["SIGINT", 2], ["SIGTERM", 15]]) process.on(signal, () => (stopped = 128 + n));
const left = Math.max(1, limitSec - performance.now() / 1000);
const r = await runLimited("bash", args, { cwd: root, limitSec: left, shouldStop: () => stopped > 0 });
if (stopped) process.exit(stopped);
const report = r.output.trim();
// A verify the agent started itself may have finished meanwhile.
if (r.cut ? alreadyVerified(path.join(root, sub)) : r.exit === 0) {
  reset();
  process.exit(0);
}
const verdict = r.cut ? "NOT FINISHED" : report.match(/^verify: (VERIFIED|NOT VERIFIED|INCONCLUSIVE)/m)?.[1] ?? `exit ${r.exit}`;

// verify reached the same-failure limit: blocking again would only repeat the failure. Let the agent stop and report.
if (/^\s+STOP same-failure limit/m.test(report)) {
  reset();
  process.exit(0);
}

// The count is read and written under the file's lock (after verify, which takes long), so two Stop hooks at once lose
// no block. A stop that was not caused by this hook, or a new session, starts the count again.
let blocks = null;
updateJson(stateFile, (cur) => {
  const n = input.stop_hook_active && cur?.session === session ? (cur.blocks ?? 0) : 0;
  if (n < max) blocks = n + 1;
  return { session, blocks: blocks ?? 0 };
});
if (blocks !== null) {
  const quoted = (s) => (/^[\w./-]+$/.test(s) ? s : `'${s.replaceAll("'", `'\\''`)}'`);
  const todo = r.cut
    ? `It did not finish in the ${Math.round(limitSec / 60)} minutes this hook has, so nothing was verified. Run it yourself to the end, from the project folder:\n  ${[frozen ? args[0] : "scripts/verify", ...args.slice(1)].map(quoted).join(" ")}\nRun it in the background with a long timeout (2 hours: a background command is cut after 10 minutes by default). Do not end your turn while it runs, or this hook starts another one: wait for it with calls of a few minutes each. Fix what it reports. When it says VERIFIED and nothing is changed or committed after that, the stop is allowed at once.`
    : "Fix the failures below, then finish.";
  const reason = `scripts/verify: ${verdict} (stop blocked ${blocks}/${max}). ${todo}\n${report.slice(-3000)}`;
  process.stdout.write(JSON.stringify({ decision: "block", reason }));
  process.exit(0);
}

// Escape hatch: allow the stop and leave a record for the human (the count was set back to 0 above).
const running = /^verify: stopped by \S+ (while running .*?)\. Nothing was verified/m.exec(report)?.[1];
const causes = r.cut ? `scripts/verify did not finish in time${running ? `, cut ${running}` : ""}` : [...report.matchAll(/^\s+(?:fail|inconclusive|flaky)\s+(\S+ \S+?):?\s/gm)].map((m) => m[1]).join(", ") || verdict;
const line = `- ${new Date().toISOString().slice(0, 16).replace("T", " ")} stop-hook: allowed stop after ${max} blocks, verdict ${verdict}, cause: ${causes} (human intervention needed)\n`;
if (!feature || !appendProgress(path.join(root, sub), feature, line)) appendFileSync(path.join(stateDir, "stop-hook.log"), line);
process.exit(0);
