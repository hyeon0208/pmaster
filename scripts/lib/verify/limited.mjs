// Runs one command in its own process group and cuts it, with every descendant, at a time limit or a stop (SIGTERM,
// then SIGKILL). scripts/prove-check and autonomous work import it; scripts/worktree-deps runs it as
//   node limited.mjs <seconds> <command> [args…]
// which passes the output through and ends with the command's exit code, or with 124 when the command was cut or no time
// was left for it. Stopped from outside (SIGHUP, SIGINT, SIGTERM), it kills the command first: the signal does not reach
// another group.
import { spawn } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { anyRunning, groupOf, signalAll } from "./run.mjs";

const GRACE_MS = 2000; // between SIGTERM and SIGKILL, as in verify
const STOP_POLL_MS = 500;
const MAX_OUTPUT = 64 * 1024 * 1024;
const CUT = 124; // as timeout(1)
// How long a process that an ended install left may keep the output open; it is killed then and the result stands.
export const LEFTOVER_MS = 5000;

// Kills the command's group and descendants at once and waits until they are gone.
export function killNow(pid) {
  if (!(pid > 0)) return;
  signalAll(pid, groupOf(pid) ?? [], "SIGKILL");
  for (let i = 0; i < 40 && groupOf(pid)?.length; i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
}

// Resolves to { exit, signal, cut, output, stdout }; cut says why it was cut (timeout, stop, output limit), else null.
// limitSec: no limit without it. shouldStop: asked twice a second. leftoverMs: without it, a process that the ended
// command left is waited for. echo: the output goes to this process's own and is not kept.
export function runLimited(command, args, { cwd, env = process.env, limitSec, graceMs = GRACE_MS, leftoverMs, shouldStop, onStart = () => {}, echo = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    onStart(child.pid);
    const chunks = [];
    const stdout = [];
    const timers = [];
    const later = (fn, ms) => timers[timers.push(setTimeout(fn, ms)) - 1];
    let size = 0;
    let cut = null;
    let procs = [];
    let exit = null;
    let signal = null;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      clearInterval(stopPoll);
      if (cut) signalAll(child.pid, procs, "SIGKILL"); // what left the group and ignored SIGTERM
      child.stdout.destroy();
      child.stderr.destroy();
      resolve({ exit, signal, cut, output: Buffer.concat(chunks).toString(), stdout: Buffer.concat(stdout).toString() });
    };
    const kill = (why) => {
      if (cut || done || !(child.pid > 0)) return;
      cut = why;
      procs = groupOf(child.pid) ?? [];
      signalAll(child.pid, procs, "SIGTERM");
      later(() => {
        signalAll(child.pid, procs, "SIGKILL");
        later(finish, 1000); // a process that left the group may still hold the output
      }, graceMs);
    };
    const limit = limitSec === undefined ? null : later(() => kill(`timed out after ${limitSec}s`), limitSec * 1000);
    const stopPoll = shouldStop && setInterval(() => shouldStop() && kill("stopped"), STOP_POLL_MS);
    for (const [stream, own] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
      stream.on("data", (d) => {
        if (echo) return own.write(d);
        if (size > MAX_OUTPUT) return;
        chunks.push(d);
        if (stream === child.stdout) stdout.push(d);
        size += d.length;
        if (size > MAX_OUTPUT) kill("more than 64 MB of output");
      });
    }
    child.on("error", (e) => {
      if (echo) console.error(e.message);
      chunks.push(Buffer.from(`\n${e.message}\n`));
      finish();
    });
    child.on("exit", (code, sig) => {
      exit = code;
      signal = sig;
      if (cut) return;
      const killLeft = () => signalAll(child.pid, groupOf(child.pid) ?? [], "SIGKILL"); // what it left may hold the output
      if (sig) return killLeft();
      if (leftoverMs === undefined) return;
      clearTimeout(limit); // it ended in time
      later(() => {
        killLeft();
        later(finish, 1000);
      }, leftoverMs);
    });
    child.on("close", () => {
      // Cut: end early only when every process is gone, so one in another group still gets its grace before SIGKILL.
      if (!cut || (groupOf(child.pid)?.length === 0 && !anyRunning(procs))) finish();
    });
  });
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  const [sec, command, ...args] = process.argv.slice(2);
  const limitSec = Number(sec);
  if (!command || !Number.isInteger(limitSec)) {
    console.error("usage: node limited.mjs <seconds> <command> [args…]");
    process.exit(2);
  }
  if (limitSec <= 0) process.exit(CUT);
  let pid;
  let stopping = false;
  for (const signal of ["SIGHUP", "SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      if (stopping) return;
      stopping = true;
      killNow(pid);
      process.removeAllListeners(signal);
      process.kill(process.pid, signal);
    });
  }
  for (const own of [process.stdout, process.stderr]) own.on("error", () => {}); // nobody reads any more: the install goes on
  const r = await runLimited(command, args, { limitSec, leftoverMs: LEFTOVER_MS, echo: true, onStart: (p) => (pid = p) });
  process.exitCode = r.cut ? CUT : r.exit ?? 1;
}
