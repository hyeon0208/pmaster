// Runs shell commands, cuts the ones that hang, tells tool problems apart from real failures, and retries once.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Output that means the environment is missing something, not that the code is wrong.
// verify reports these as INCONCLUSIVE and points to scripts/doctor; it never fixes the environment.
const TOOL_ERRORS = [
  /command not found/,
  /^(?:sh|bash|zsh)(?:: line \d+)?: .*: not found$/m,
  /will be installed/, // npx about to download a package that should come from node_modules
  // Only bare package names: a missing relative module (./Page) is code not written yet, which counts as red.
  /Cannot find (module|package) '(?![./])/,
  /Could not resolve '(?![./])/,
  /Cannot find a Java installation/,
  /No locally installed toolchains match/,
  /JAVA_HOME is (set to an invalid directory|not set)/,
  /Unable to locate a Java Runtime/,
  /Executable doesn't exist at .*playwright/i,
  /is already used, make sure that nothing is running on the port/, // Playwright webServer: another server holds the port
  /Cannot connect to the Docker daemon/,
  /gitleaks not found/,
];

export function isToolError(status, output) {
  return status === 127 || TOOL_ERRORS.some((re) => re.test(output));
}

export function hasCommand(name) {
  return spawnSync("sh", ["-c", `command -v ${name}`], { stdio: "ignore" }).status === 0;
}

const POLL_SEC = 5;
const IDLE_SEC = 300; // no CPU at all and no output for this long: the command hangs
const GRACE_MS = 2000; // between SIGTERM and SIGKILL
const MAX_OUTPUT = 64 * 1024 * 1024;

// PMX_VERIFY_LIMIT_SEC and PMX_VERIFY_IDLE_SEC (tests) can only lower a limit: a cut command never counts as a pass.
const lowered = (sec, name) => {
  const n = Number(process.env[name]);
  return n > 0 && n < sec ? n : sec;
};

// The program's name and the script it runs. Other arguments may hold secrets, and CI uploads the evidence.
function shortCommand(args) {
  const [program = "", ...rest] = args.split(/\s+/);
  const script = rest.find((a) => /^[\w@.+/-]+\.([cm]?[jt]sx?|sh|py|jar)$/.test(a) || (a.startsWith("/") && existsSync(a)));
  return [path.basename(program), script].filter(Boolean).join(" ");
}

// CPU time that also moves for a nearly idle process: ps on Linux counts whole seconds, /proc counts 0.01 s.
function cpuTicks(pid, psTime) {
  try {
    return readFileSync(`/proc/${pid}/stat`, "utf8").replace(/^.*\) /s, "").split(" ").slice(11, 13).join("+");
  } catch {
    return psTime;
  }
}

// The live processes of a command: its process group (leader pid) and every descendant, also in another group.
// null when ps does not work.
export function groupOf(leader) {
  const r = spawnSync("ps", ["-ww", "-A", "-o", "pid=,ppid=,pgid=,stat=,etime=,time=,args="], { encoding: "utf8", maxBuffer: MAX_OUTPUT, timeout: 10_000, killSignal: "SIGKILL" });
  if (r.status !== 0) return null;
  const all = r.stdout.split("\n").flatMap((l) => {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(.*)$/.exec(l);
    return m && !m[4].startsWith("Z") ? [{ pid: +m[1], ppid: +m[2], pgid: +m[3], elapsed: m[5], cpu: m[6], args: m[7] }] : [];
  });
  const pids = new Set(all.filter((p) => p.pgid === leader).map((p) => p.pid));
  for (let before = -1; before !== pids.size; ) {
    before = pids.size;
    for (const p of all) if (pids.has(p.ppid)) pids.add(p.pid);
  }
  return all.filter((p) => pids.has(p.pid));
}

// Whether a process of a snapshot is still running (zombies count as gone).
export function anyRunning(procs) {
  if (!procs.length) return false;
  const r = spawnSync("ps", ["-o", "stat=", "-p", procs.map((p) => p.pid).join(",")], { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" });
  return (r.stdout ?? "").split("\n").some((l) => /^\s*[^Z\s]/.test(l));
}

export const signalAll = (leader, procs, signal) => {
  for (const pid of [-leader, ...procs.filter((p) => p.pgid !== leader).map((p) => p.pid)]) {
    try {
      process.kill(pid, signal);
    } catch {} // already gone
  }
};

const describe = (p) => `${p.command} (pid ${p.pid}, running ${p.elapsed}, CPU ${p.cpu})`;

// The command running now, for stopRunning.
let current = null;

// Kills the running command (verify itself was told to stop). Its processes are in their own group, so a Ctrl-C does
// not reach them. Returns the processes that were still running.
export function stopRunning() {
  if (!current) return [];
  const procs = groupOf(current) ?? [];
  signalAll(current, procs, "SIGKILL");
  return procs.map((p) => describe({ ...p, command: shortCommand(p.args) }));
}

// Runs a command in its own process group. Past timeoutSec, or when no process of it used any CPU or printed for
// IDLE_SEC, the whole group is killed and timedOut says after how long and which processes were still there
// ({ afterSec, idle, processes }: the ones with no child of their own, where the command hung).
export function sh(cmd, cwd, timeoutSec = 600, env = {}) {
  const limit = lowered(timeoutSec, "PMX_VERIFY_LIMIT_SEC");
  const idleLimit = lowered(IDLE_SEC, "PMX_VERIFY_IDLE_SEC");
  const pollSec = Math.min(POLL_SEC, idleLimit / 4);
  return new Promise((resolve) => {
    const child = spawn("sh", ["-c", cmd], { cwd, detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: process.env.CI ?? "", ...env } });
    const out = [];
    const err = [];
    const started = Date.now();
    let size = 0;
    let status = null;
    let note = "";
    let timedOut = null;
    let cut = false;
    let idleSec = 0;
    let seen = "";
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearInterval(poll);
      child.stdout?.destroy();
      child.stderr?.destroy();
      current = null;
      resolve({ status: status ?? 1, output: `${Buffer.concat(out)}${Buffer.concat(err)}${note}`, timedOut });
    };
    const kill = (procs) => {
      cut = true;
      clearTimeout(timer);
      clearInterval(poll);
      signalAll(child.pid, procs, "SIGTERM");
      setTimeout(() => {
        if (done) return;
        signalAll(child.pid, procs, "SIGKILL");
        setTimeout(finish, 1000); // a process that left the group may still hold the output
      }, GRACE_MS);
    };
    const timeOut = (idle, procs) => {
      if (cut || done) return;
      const named = procs.map((p) => ({ pid: p.pid, ppid: p.ppid, command: shortCommand(p.args), elapsed: p.elapsed, cpu: p.cpu }));
      timedOut = { afterSec: idle ? Math.round((Date.now() - started) / 1000) : limit, idle, processes: named.filter((p) => !named.some((c) => c.ppid === p.pid)) };
      note = `\n[verify] ${timeoutReason(timedOut)}\n${named.map((p) => `[verify]   ${describe(p)}\n`).join("")}`;
      kill(procs);
    };
    const timer = setTimeout(() => timeOut(false, groupOf(child.pid) ?? []), limit * 1000);
    // Counted in samples, not by the clock, so a computer that slept does not look like a hang.
    const poll = setInterval(() => {
      const procs = groupOf(child.pid);
      const now = procs && `${size} ${procs.map((p) => `${p.pid}:${cpuTicks(p.pid, p.cpu)}`).join(" ")}`;
      idleSec = procs?.length && now === seen ? idleSec + pollSec : 0;
      seen = now;
      if (idleSec >= idleLimit) timeOut(true, procs);
    }, pollSec * 1000);
    current = child.pid ?? null;

    for (const [stream, chunks] of [[child.stdout, out], [child.stderr, err]]) {
      stream.on("data", (d) => {
        if (cut && size > MAX_OUTPUT) return;
        chunks.push(d);
        size += d.length;
        if (size > MAX_OUTPUT && !cut) {
          note = "\n[verify] stopped: more than 64 MB of output\n";
          status = 1;
          kill(groupOf(child.pid) ?? []);
        }
      });
    }
    child.on("error", (e) => {
      note = `\n${e.message}\n`;
      finish();
    });
    child.on("exit", (code) => (status ??= code ?? 1));
    // Cut: wait for the SIGKILL too while a process is left that closed the output but ignored SIGTERM.
    child.on("close", () => {
      if (!cut || groupOf(child.pid)?.length === 0) finish();
    });
  });
}

// What verify says about a command it cut. Hung code and a hung environment look the same from here.
export function timeoutReason({ afterSec, idle, processes }) {
  const where = processes.length ? `still running: ${processes.slice(0, 3).map(describe).join("; ")}${processes.length > 3 ? ` and ${processes.length - 3} more` : ""}` : "its processes could not be listed";
  return `timed out after ${afterSec}s${idle ? " (no CPU use and no output: it hangs)" : ""}; ${where}`;
}

// structured-test-report: a command that runs node --test gets, through NODE_OPTIONS, a reporter that appends its
// failures to a file in the evidence (node-test-report.mjs), and a module that takes it away again inside the tests
// (node-test-env.mjs). The command's own text is not changed. node puts NODE_OPTIONS' reporters and destinations before
// the command line's and pairs them in order, failing at start when the counts differ; so the reporter is added only
// when the command (and an npm script it names) runs on node 23 or later and has no reporter (spec to stdout as node's
// default, ours to stderr), or
// one reporter without a destination (ours to stderr, theirs to stdout). The report only signs failures: the result is
// still the exit code.
const REPORTER = pathToFileURL(path.join(import.meta.dirname, "node-test-report.mjs")).href;
const RESTORE = pathToFileURL(path.join(import.meta.dirname, "node-test-env.mjs")).href;
// node refused the added options: a reporter verify could not see (deeper in the scripts), or a node too old for them.
// Also a reporter module that is not there (a partial copy of scripts/).
const REPORT_CLASH = /must match the number of specified '--test-reporter-destination'|is not allowed in NODE_OPTIONS|bad option: --(?:test-reporter|import)|Cannot find module '[^']*node-test-(?:env|report)\.mjs'/;

const runsNodeTest = (text) => text.split(/\s+/).some((w) => w === "--test" || w.startsWith("--test="));

// The scripts of the package.json in cwd that the command runs by name (npm run x, npm run-script x, npm test, npm t).
function npmScripts(cmd, cwd) {
  let scripts = {};
  try {
    scripts = JSON.parse(readFileSync(path.join(cwd, "package.json"), "utf8")).scripts ?? {};
  } catch {}
  const names = [...cmd.matchAll(/\bnpm\s+(?:-\S+\s+)*(?:run(?:-script)?\s+(?:-\S+\s+)*([^\s;&|-][^\s;&|]*)|(?:test|t)(?=$|[\s;&|]))/g)].map((m) => m[1] ?? "test");
  return names.map((n) => scripts[n]).filter((s) => typeof s === "string");
}

// The reporter stands in for node's default (spec) only where spec is the default when stdout is not a terminal, as
// under verify: node 23 and later. node 22 and older print TAP there (nodejs.org/docs/latest-v22.x/api/test.html), and
// a command grepping that TAP would pass or fail differently, so they get nothing added (the output is read as before).
export const MIN_REPORT_NODE = 23;

// The major version of the node a command in cwd runs (PATH, and version managers that read cwd), or null. Asked once
// per folder and PATH in a verify run.
const majors = new Map();
export function nodeMajor(cwd) {
  const key = `${cwd}\0${process.env.PATH ?? ""}`;
  if (!majors.has(key)) {
    const r = spawnSync("sh", ["-c", "node -p process.versions.node"], { cwd, encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" });
    const m = r.status === 0 ? /^(\d+)\./.exec(r.stdout.trim()) : null;
    majors.set(key, m ? Number(m[1]) : null);
  }
  return majors.get(key);
}

// The NODE_OPTIONS that adds the reporter to cmd, or null when it is not added. major: the node that will run it.
export function testReportOptions(cmd, cwd, nodeOptions = "", major) {
  const text = [cmd, ...npmScripts(cmd, cwd)].join("\n");
  if (!runsNodeTest(text)) return null;
  if (!((major === undefined ? nodeMajor(cwd) : major) >= MIN_REPORT_NODE)) return null;
  const all = `${text}\n${nodeOptions}`;
  const reporters = (all.match(/--test-reporter(?=[=\s])/g) ?? []).length;
  const destinations = (all.match(/--test-reporter-destination(?=[=\s])/g) ?? []).length;
  let added;
  if (reporters === 0 && destinations === 0) added = ["--test-reporter=spec", "--test-reporter-destination=stdout", `--test-reporter=${REPORTER}`, "--test-reporter-destination=stderr"];
  else if (reporters === 1 && destinations === 0 && !/--test-reporter/.test(nodeOptions)) added = [`--test-reporter=${REPORTER}`, "--test-reporter-destination=stderr", "--test-reporter-destination=stdout"];
  else return null;
  return [nodeOptions.trim(), `--import=${RESTORE}`, ...added].filter(Boolean).join(" ");
}

// The failures in a report, with file paths relative to the command's folder (node names files by their real path).
export function readTestReport(file, cwd) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return [];
  }
  let base = cwd;
  try {
    base = realpathSync(cwd);
  } catch {}
  return text.split("\n").flatMap((line) => {
    try {
      const f = JSON.parse(line);
      if ((f.kind !== "test" && f.kind !== "file") || typeof f.file !== "string") return [];
      return [{ ...f, file: path.relative(base, f.file).split(path.sep).join("/") || f.file }];
    } catch {
      return [];
    }
  });
}

// One attempt with the test report when the command runs node --test (see above). When node refuses the added options
// before any test reported, the attempt is run again without them, and so are the attempts after it.
async function attempt(cmd, cwd, timeoutSec, state, reportFile) {
  if (state.nodeOptions) {
    writeFileSync(reportFile, "");
    const r = await sh(cmd, cwd, timeoutSec, { NODE_OPTIONS: state.nodeOptions, PMX_VERIFY_NODE_OPTIONS: process.env.NODE_OPTIONS ?? "", PMX_VERIFY_TEST_REPORT: reportFile });
    if (r.status === 0 || r.timedOut || !REPORT_CLASH.test(r.output) || readTestReport(reportFile, cwd).length) return { ...r, report: reportFile };
    state.nodeOptions = null;
    state.note = `[verify] ran again without the test report: node refused the reporter verify added (${REPORT_CLASH.exec(r.output)[0]})\n`;
  }
  return sh(cmd, cwd, timeoutSec);
}

// One attempt, plus one retry after a failure. Pass after a failure is "flaky" (INCONCLUSIVE, not a pass).
// A timeout is not run again (a pass then would not count either) and is never a pass, whatever the exit code.
export async function runWithRetry(cmd, cwd, logPath, timeoutSec) {
  const attempts = [];
  const state = { nodeOptions: testReportOptions(cmd, cwd, process.env.NODE_OPTIONS ?? ""), note: "" };
  for (let i = 0; i < 2; i++) {
    const r = await attempt(cmd, cwd, timeoutSec, state, logPath.replace(/\.log$/, "") + (i === 0 ? ".tests.jsonl" : `.tests.${i + 1}.jsonl`));
    attempts.push(r);
    if (r.status === 0 || r.timedOut) break;
    if (isToolError(r.status, r.output)) break;
  }
  const log = attempts.map((a, i) => `### attempt ${i + 1}: ${a.timedOut ? "timed out" : `exit ${a.status}`}\n$ ${cmd}\n${a.output}`).join("\n");
  writeFileSync(logPath, state.note + log);
  // A report with no failure says nothing: it is not kept in the evidence.
  for (const a of attempts) {
    let text = "";
    try {
      text = a.report ? readFileSync(a.report, "utf8") : "x";
    } catch {}
    if (a.report && !text.trim()) {
      rmSync(a.report, { force: true });
      a.report = null;
    }
  }
  // The report of the attempt whose output is kept.
  const report = (a) => (a.report ? { testReport: a.report, testFailures: readTestReport(a.report, cwd) } : {});
  const last = attempts.at(-1);
  if (last.timedOut) {
    const reason = timeoutReason(last.timedOut);
    // The first run did fail: that stays the result.
    if (attempts.length > 1) return { status: "fail", exitCode: attempts[0].status, attempts: 2, output: attempts[0].output, ...report(attempts[0]), reason: `failed, and the rerun ${reason}` };
    return { status: "inconclusive", exitCode: last.status, attempts: 1, output: last.output, ...report(last), timedOut: last.timedOut, reason };
  }
  let status;
  if (last.status === 0) status = attempts.length === 1 ? "pass" : "flaky";
  else if (isToolError(last.status, last.output)) status = "inconclusive";
  else status = "fail";
  const reason = status === "inconclusive" ? "a tool is missing or the wrong version. Run scripts/doctor." : undefined;
  return { status, exitCode: last.status, attempts: attempts.length, output: last.output, ...report(last), reason };
}

export function tail(text, lines = 15) {
  return text.trimEnd().split("\n").slice(-lines).join("\n");
}
