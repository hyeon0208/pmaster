// Runs shell commands, cuts the ones that hang, tells tool problems apart from real failures, and retries once.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { failuresShown } from "./signature.mjs";
import { openReports, removeOpenReports, withReporter } from "./test-reports.mjs";

// Output that means the environment is missing something, not that the code is wrong.
// verify reports these as INCONCLUSIVE and points to scripts/doctor; it never fixes the environment.
const TOOL_ERRORS = [
  /command not found/,
  /^(?:sh|bash|zsh)(?:: line \d+)?: .*: not found$/m,
  /will be installed/, // npx about to download a package that should come from node_modules
  /npx canceled due to missing packages/, // the same with --no-install
  /This is not the tsc command you are looking for/, // npx tsc without typescript runs another package named tsc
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
  /gitleaks could not run/,
];

export function isToolError(status, output) {
  return status === 127 || TOOL_ERRORS.some((re) => re.test(output));
}

export function hasCommand(name) {
  return spawnSync("sh", ["-c", `command -v ${name}`], { stdio: "ignore" }).status === 0;
}

// For a check and for an acceptance item. Long enough for one that is only slow: pmaster's own suite takes 23 minutes on a
// laptop, and an item of 3 minutes there took more than 10 on CI, beside three others. A hung one is cut sooner (IDLE_SEC).
export const LIMIT_SEC = 40 * 60;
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

// The commands running now (acceptance items may run side by side) and the temp folder of each, for stopRunning.
const current = new Map();

// Kills every running command (verify itself was told to stop). Its processes are in their own group, so a Ctrl-C does
// not reach them. Returns the processes that were still running.
export function stopRunning() {
  const left = [...current.keys()].flatMap((leader) => {
    const procs = groupOf(leader) ?? [];
    signalAll(leader, procs, "SIGKILL");
    return procs.map((p) => describe({ ...p, command: shortCommand(p.args) }));
  });
  for (const temp of current.values()) removeTemp(temp);
  removeOpenReports();
  return left;
}

// What a command leaves in its temp folder (test fixtures) goes with it. A folder that cannot be removed changes no
// result, but is named: folders left here once filled the disk.
const REMOVE = { recursive: true, force: true, maxRetries: 3 };
const notRemoved = (temp, e) => console.error(`[verify] could not remove the temp folder ${temp}: ${e.code ?? e.message}`);
export function removeTemp(temp) {
  try {
    rmSync(temp, REMOVE);
  } catch (e) {
    notRemoved(temp, e);
  }
}

// Runs a command in its own process group, with a temp folder of its own that is removed when it ends.
// Past timeoutSec, or when no process of it used any CPU or printed for IDLE_SEC, the whole group is killed and
// timedOut says after how long and which processes were still there ({ afterSec, idle, processes }: the ones with no child of their own, where the command hung).
export function sh(cmd, cwd, timeoutSec = 600, env = {}) {
  const limit = lowered(timeoutSec, "PMX_VERIFY_LIMIT_SEC");
  const idleLimit = lowered(IDLE_SEC, "PMX_VERIFY_IDLE_SEC");
  const pollSec = Math.min(POLL_SEC, idleLimit / 4);
  let temp;
  try {
    temp = mkdtempSync(path.join(os.tmpdir(), "pmx-tmp-"));
  } catch (e) {
    // The machine's problem (a full disk, a wrong TMPDIR), not the code's: 127 is a tool error.
    return Promise.resolve({ status: 127, output: `[verify] could not make a temp folder for the command: ${e.message}\n`, timedOut: null });
  }
  return new Promise((resolve) => {
    const child = spawn("sh", ["-c", cmd], { cwd, detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: process.env.CI ?? "", ...env, TMPDIR: temp, TMP: temp, TEMP: temp } });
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
      const result = { status: status ?? 1, output: `${Buffer.concat(out)}${Buffer.concat(err)}${note}`, timedOut };
      rm(temp, REMOVE).catch((e) => notRemoved(temp, e)).then(() => {
        current.delete(child.pid);
        resolve(result);
      });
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
    if (child.pid) current.set(child.pid, temp);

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

// One attempt, plus one retry after a failure. Pass after a failure is "flaky" (INCONCLUSIVE, not a pass).
// A timeout is not run again (a pass then would not count either) and is never a pass, whatever the exit code.
// Which tests failed is worked out here, once for each attempt: what the test tool reported (test-reports.mjs), or else what
// the output shows (signature.mjs). failures and output are of the attempt that failed, tests has the names of all attempts.
export async function runWithRetry(cmd, cwd, logPath, timeoutSec, env = {}) {
  const attempts = [];
  const { command, env: extra } = withReporter(cmd, cwd);
  for (let i = 0; i < 2; i++) {
    const folder = `${logPath.replace(/\.log$/, "")}.reports-${i + 1}`;
    const reports = openReports(folder, cmd, cwd);
    const r = await sh(command, cwd, timeoutSec, { ...env, ...extra, PMX_TEST_REPORTS: folder });
    const failed = r.status !== 0 || r.timedOut;
    const reported = reports.end(failed);
    attempts.push({ ...r, failures: reported.length || !failed ? reported : failuresShown(r.output, cwd) });
    if (r.status === 0 || r.timedOut) break;
    if (isToolError(r.status, r.output)) break;
  }
  const log = attempts.map((a, i) => `### attempt ${i + 1}: ${a.timedOut ? "timed out" : `exit ${a.status}`}\n$ ${command}\n${a.output}`).join("\n");
  writeFileSync(logPath, log);
  const last = attempts.at(-1);
  const named = new Set(attempts.filter((a) => a.status !== 0).flatMap((a) => a.failures.map((f) => f.name)));
  const tests = named.size ? [...named] : undefined;
  if (last.timedOut) {
    const reason = timeoutReason(last.timedOut);
    // The first run did fail: that stays the result.
    if (attempts.length > 1) return { status: "fail", exitCode: attempts[0].status, attempts: 2, output: attempts[0].output, reason: `failed, and the rerun ${reason}`, tests, failures: attempts[0].failures };
    return { status: "inconclusive", exitCode: last.status, attempts: 1, output: last.output, timedOut: last.timedOut, reason, tests };
  }
  const { failures, output } = attempts.findLast((a) => a.status !== 0) ?? last;
  let status;
  if (last.status === 0) status = attempts.length === 1 ? "pass" : "flaky";
  else if (isToolError(last.status, last.output)) status = "inconclusive";
  else status = "fail";
  const reason = status === "inconclusive" ? "a tool is missing or the wrong version. Run scripts/doctor." : undefined;
  return { status, exitCode: last.status, attempts: attempts.length, output, reason, tests, failures };
}

export function tail(text, lines = 15) {
  return text.trimEnd().split("\n").slice(-lines).join("\n");
}
