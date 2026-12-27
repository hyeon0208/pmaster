// A session of autonomous work leaves no process of the AI's commands behind (T-210).
// Every fixture process ends by itself after LIFE_SEC, so nothing stays when a test fails.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runClaude } from "../lib/auto/claude.mjs";
import { commandNotes } from "../lib/auto/leftovers.mjs";
import { tempDir } from "./temp-dir.mjs";

const LIFE_SEC = 40;
const LIMIT = { timeout: 120_000 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => /^[^Z]/.test(spawnSync("ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8" }).stdout.trim());
const pidsIn = (file) => (existsSync(file) ? readFileSync(file, "utf8").split(/\s+/).filter(Boolean).map(Number) : []);
async function allDie(pids) {
  for (const end = Date.now() + 5000; Date.now() < end; await sleep(50)) if (pids.every((p) => !alive(p))) return true;
  return false;
}
const started = [];
after(() => {
  for (const pid of started.flatMap(pidsIn)) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {}
  }
});

// A fake claude that starts processes as Claude Code does: every command of the AI, and every hook, is a child that leads
// its own group, and only the shell of a command reads a file in shell-snapshots (and runs pwd last, so it stays a shell).
// The command ends after 4 s and leaves three processes: one in its group, one there that ignores SIGTERM, one in a group of its own. The hook ends at once and
// leaves a server. FAKE_MODE "done" ends with success after 5 s, "stay" goes on, "last" is "done" with a command that
// leaves its processes in its last moment.
const FAKE = `import { spawn } from "node:child_process";
import path from "node:path";
const dir = import.meta.dirname;
const sh = (code) => spawn("/bin/sh", ["-c", code], { stdio: "ignore", detached: true });
const left = path.join(dir, "left");
const apart = 'const c = require("child_process").spawn("sleep", ["${LIFE_SEC}"], { stdio: "ignore", detached: true }); require("fs").appendFileSync(process.argv[1], c.pid + " "); setTimeout(() => process.exit(0), 3000);';
const last = process.env.FAKE_MODE === "last";
sh(\`: "\${dir}/shell-snapshots/snapshot-sh-1.sh"
\${last ? "sleep 3.5" : ":"}
sleep ${LIFE_SEC} & echo $! >> "\${left}"
(trap '' TERM; exec sleep ${LIFE_SEC}) & echo $! >> "\${left}"
\${last ? "sleep 0.1" : \`"\${process.execPath}" -e '\${apart}' "\${left}" & sleep 4\`} && pwd -P > /dev/null\`);
sh(\`sleep ${LIFE_SEC} & echo $! >> "\${path.join(dir, "server")}"\`);
console.log(JSON.stringify({ type: "result", subtype: "success", is_error: false, result: "DONE", session_id: "s-1" }));
setTimeout(() => process.exit(0), process.env.FAKE_MODE !== "stay" ? 5000 : ${LIFE_SEC * 1000});
`;
function fake(mode) {
  const dir = tempDir("pmx-leftovers-");
  writeFileSync(path.join(dir, "fake.mjs"), FAKE);
  const bin = path.join(dir, "claude");
  writeFileSync(bin, `#!/bin/sh\nexec "${process.execPath}" "${path.join(dir, "fake.mjs")}"\n`);
  chmodSync(bin, 0o755);
  const left = path.join(dir, "left");
  const server = path.join(dir, "server");
  started.push(left, server);
  return { left, server, opts: { bin, cwd: dir, prompt: "x", graceMs: 500, env: { FAKE_MODE: mode } } };
}
async function assertNoneLeft(f, n = 3) {
  const pids = pidsIn(f.left);
  assert.equal(pids.length, n);
  assert.ok(await allDie(pids), "a process that the command left is still running");
}

test("ended-session-leaves-none: what a command left ends with the session, and the result stands", LIMIT, async () => {
  const f = fake("done");
  const r = await runClaude({ ...f.opts, timeoutMs: 60_000 });
  assert.equal(r.ok, true);
  assert.equal(r.text, "DONE");
  assert.equal(r.cut, null);
  assert.equal(r.leftovers.ended, 3);
  await assertNoneLeft(f);
});

test("ended-session-leaves-none: what a long command left in its last moment ends too", LIMIT, async () => {
  const f = fake("last");
  await runClaude({ ...f.opts, timeoutMs: 60_000 });
  await assertNoneLeft(f, 2);
});

test("cut-session-leaves-none: at the time limit, what an ended command left ends too", LIMIT, async () => {
  const f = fake("stay");
  const r = await runClaude({ ...f.opts, timeoutMs: 6000 });
  assert.equal(r.ok, false);
  assert.equal(r.cut, "timeout");
  await assertNoneLeft(f);
});

test("cut-session-leaves-none: at a person's stop, what an ended command left ends too", LIMIT, async () => {
  const f = fake("stay");
  const start = Date.now();
  const r = await runClaude({ ...f.opts, pollMs: 200, shouldStop: () => Date.now() - start > 6000 });
  assert.equal(r.ok, false);
  assert.equal(r.cut, "stopped");
  await assertNoneLeft(f);
});

test("shared-server-kept: a server that a hook started and a process outside the session live on", LIMIT, async () => {
  const f = fake("done");
  const outside = spawn("sleep", [String(LIFE_SEC)], { stdio: "ignore", detached: true });
  try {
    await runClaude({ ...f.opts, timeoutMs: 60_000 });
    await assertNoneLeft(f);
    const [server] = pidsIn(f.server);
    assert.ok(alive(server), "the server of the hook was ended");
    assert.ok(alive(outside.pid), "a process outside the session was ended");
  } finally {
    outside.kill("SIGKILL");
  }
});

// Lists of processes, one look after another: [pid, ppid, pgid, args, start].
const look = (...rows) => rows.map(([pid, ppid, pgid, args, start = "t1"]) => ({ pid, ppid, pgid, args, start }));
const CLAUDE = [10, 1, 10, "claude -p"];
const SHELL = [20, 10, 20, "/bin/zsh -c source /h/.claude/shell-snapshots/s.sh && eval 'x'"];
const pids = (procs) => procs.map((p) => p.pid);

test("shared-server-kept: an MCP server, a hook and a build daemon with its workers are not noted", () => {
  const note = commandNotes(10);
  const all = look(CLAUDE, SHELL, [11, 10, 10, "node mcp.mjs"], [30, 10, 30, "/bin/sh -c hook"], [31, 30, 30, "server"], [22, 21, 22, "java org.gradle.launcher.daemon.bootstrap.GradleDaemon 8"], [23, 22, 20, "java worker"], [24, 21, 24, "/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/java -cp x org.jetbrains.kotlin.daemon.KotlinCompileDaemon"], [21, 20, 20, "java gradlew test"]);
  assert.deepEqual(pids(note(all)), [20, 21]);
});

test("ended-session-leaves-none: a command that only names a build daemon is noted", () => {
  const note = commandNotes(10);
  const names = [...SHELL.slice(0, 3), `${SHELL[3]} && eval 'pkill -f GradleDaemon; node server.js &'`];
  assert.deepEqual(pids(note(look(CLAUDE, names, [21, 20, 20, "node server.js"]))), [20, 21]);
});

test("shared-server-kept: a number that another program got since is not ours", () => {
  const note = commandNotes(10);
  note(look(CLAUDE, SHELL, [21, 20, 20, "sleep 9"]));
  assert.deepEqual(pids(note(look(CLAUDE, [21, 1, 99, "editor", "t2"]))), [], "the pid of an ended process");
  note(look(CLAUDE, SHELL));
  assert.deepEqual(pids(note(look(CLAUDE, [20, 1, 20, "editor", "t2"], [40, 20, 20, "its child", "t2"]))), [], "the group of an ended command");
});
