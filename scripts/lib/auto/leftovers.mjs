// What the commands of an autonomous session left running (T-210). Claude Code starts every command of the AI in a process
// group of its own, so a process whose parent ended is neither in claude's group nor its descendant. While the session
// runs, the groups of its commands and their descendants are noted; what is left of them is ended with the session.
// Not touched: what a plugin's hook or an MCP server started, since the person's other sessions may use it (the shared
// server of claude-mem was started by an autonomous session).
import { execFile, spawnSync } from "node:child_process";

const LOOK_MS = 1000; // what a command that ran shorter than this left can be missed
const GRACE_MS = 2000; // between SIGTERM and SIGKILL
const PS = ["-ww", "-A", "-o", "pid=,ppid=,pgid=,stat=,lstart=,args="];
const OPTS = { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 10_000, killSignal: "SIGKILL", env: { ...process.env, LC_ALL: "C" } };
// The shell of the AI's command reads the snapshot of the person's shell; no hook or MCP server does (seen 2026-12-27).
const COMMAND = /\/shell-snapshots\//;

const parse = (text) => text.split("\n").flatMap((l) => {
  const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(\S+\s+\S+\s+\S+\s+\S+\s+\S+)\s+(.*)$/.exec(l);
  return m && !m[4].startsWith("Z") ? [{ pid: +m[1], ppid: +m[2], pgid: +m[3], start: m[5], args: m[6] }] : [];
});

// Watches the commands of the claude with this pid. end() ends what they left and resolves when it is gone.
export function watchCommands(claude) {
  const noted = new Map(); // pid -> start time: a number given to another process since is not ours
  const groups = new Set();
  // Notes what is new in a list of all processes and returns the noted ones that still run.
  const note = (all) => {
    const now = new Map(all.map((p) => [p.pid, p]));
    for (const [pid, start] of noted) if (now.get(pid)?.start !== start) noted.delete(pid);
    // A group that nobody is in any more may be given to another program.
    for (const g of groups) if (!all.some((p) => p.pgid === g && noted.has(p.pid))) groups.delete(g);
    for (let before = -1; before !== noted.size; ) {
      before = noted.size;
      for (const p of all) {
        if (noted.has(p.pid)) continue;
        const command = p.ppid === claude && p.pid === p.pgid && COMMAND.test(p.args);
        if (!command && !groups.has(p.pgid) && !noted.has(p.ppid)) continue;
        noted.set(p.pid, p.start);
        if (p.pid === p.pgid) groups.add(p.pid);
      }
    }
    return all.filter((p) => noted.has(p.pid));
  };
  let looking = false;
  let ended = false;
  const timer = setInterval(() => {
    if (looking) return;
    looking = true;
    execFile("ps", PS, OPTS, (e, stdout) => {
      looking = false;
      if (!e && !ended) note(parse(stdout));
    });
  }, LOOK_MS);
  const left = () => {
    const r = spawnSync("ps", PS, OPTS);
    return r.status === 0 ? note(parse(r.stdout)) : [];
  };
  const signal = (procs, name) => {
    for (const p of procs) {
      try {
        process.kill(p.pid, name);
      } catch {} // already gone
    }
  };
  return {
    async end() {
      ended = true;
      clearInterval(timer);
      let procs = left();
      signal(procs, "SIGTERM");
      for (const until = Date.now() + GRACE_MS; procs.length && Date.now() < until; procs = left()) await new Promise((r) => setTimeout(r, 100));
      signal(procs, "SIGKILL");
    },
  };
}
