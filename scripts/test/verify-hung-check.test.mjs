// A hung check is cut with its whole process group, is named, and never counts as a pass or a code failure (T-042).
// Every fixture process ends by itself after about 15 s, so these tests also end (and fail) without the fix.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { runWithRetry, sh as run } from "../lib/verify/run.mjs";
import { acceptance, commit, fakeBin, item, lastResult, sh, tempProject } from "./verify-helpers.mjs";

const LIFE_MS = 15_000;
const temp = () => mkdtempSync(path.join(tmpdir(), "pmx-hung-"));
const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(ok, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (ok()) return true;
  return false;
}
// A killed orphan stays a zombie where PID 1 does not reap it (a container without an init): that is dead too.
const alive = (pid) => /^[^Z]/.test(spawnSync("ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8" }).stdout.trim());
const pidIn = (dir, name) => Number(read(path.join(dir, name)));
const dies = (pid) => until(() => !alive(pid), 5000);

// hang.mjs ignores SIGTERM and starts a grandchild; each writes its pid. Both sleep (no CPU).
const HANG = `import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
process.on("SIGTERM", () => {});
const g = spawn("sleep", ["${LIFE_MS / 1000}"], { stdio: "inherit" });
writeFileSync("grandchild.pid", String(g.pid));
writeFileSync("child.pid", String(process.pid));
setTimeout(() => process.exit(0), ${LIFE_MS});
`;
const hangDir = () => {
  const dir = temp();
  writeFileSync(path.join(dir, "hang.mjs"), HANG);
  return dir;
};

test("hung-check-cut: a child that ignores SIGTERM and its grandchild are gone soon after the limit", async () => {
  const dir = hangDir();
  const start = Date.now();
  const r = await run("node hang.mjs; true", dir, 2);
  assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);
  assert.ok(r.timedOut);
  assert.ok(await dies(pidIn(dir, "child.pid")), "the child is still running");
  assert.ok(await dies(pidIn(dir, "grandchild.pid")), "the grandchild is still running");
});

test("hung-check-cut: a background process that holds the output after the shell ended is cut too", async () => {
  const dir = temp();
  const start = Date.now();
  const r = await run(`sleep ${LIFE_MS / 1000} & echo $! > bg.pid`, dir, 2);
  assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);
  assert.ok(r.timedOut);
  assert.ok(await dies(pidIn(dir, "bg.pid")), "the background process is still running");
});

test("hung-check-cut: a background process that lets go of the output is left alone", async () => {
  const dir = temp();
  const r = await run(`sleep ${LIFE_MS / 1000} > /dev/null 2>&1 & echo $! > bg.pid`, dir, 10);
  const pid = pidIn(dir, "bg.pid");
  try {
    assert.equal(r.status, 0);
    assert.ok(!r.timedOut);
    assert.ok(alive(pid));
  } finally {
    process.kill(pid, "SIGKILL");
  }
});

test("hung-check-once: a timed out command runs once, is inconclusive, and the hung process is named", async () => {
  const dir = hangDir();
  const log = path.join(dir, "log");
  const r = await runWithRetry("echo run >> runs; node hang.mjs; exit 3", dir, log, 2);
  assert.equal(read(path.join(dir, "runs")), "run\n");
  assert.equal(r.status, "inconclusive");
  assert.equal(r.attempts, 1);
  const grandchild = r.timedOut.processes.find((p) => p.pid === pidIn(dir, "grandchild.pid"));
  assert.match(grandchild.command, /sleep/);
  assert.match(grandchild.elapsed, /\d/);
  assert.match(r.reason, new RegExp(`timed out.*pid ${grandchild.pid}`));
  assert.match(read(log), /pid \d+.*hang\.mjs|hang\.mjs.*pid \d+/);
});

test("hung-check-once: exit code 0 after the limit is not a pass", async () => {
  const dir = temp();
  writeFileSync(path.join(dir, "late.mjs"), `process.on("SIGTERM", () => process.exit(0)); setTimeout(() => {}, ${LIFE_MS});`);
  const r = await runWithRetry("node late.mjs", dir, path.join(dir, "log"), 2);
  assert.equal(r.status, "inconclusive");
});

test("hung-check-once: a real failure whose rerun hangs stays a failure", async () => {
  const dir = temp();
  const r = await runWithRetry(`[ -f ran ] && exec sleep ${LIFE_MS / 1000}; touch ran; echo "expected 1, got 2"; exit 1`, dir, path.join(dir, "log"), 2);
  assert.equal(r.status, "fail");
  assert.match(r.output, /expected 1, got 2/);
  assert.match(r.reason, /rerun timed out/);
});

// Runs fn with these variables set (the limits from the environment can only be lowered).
async function withEnv(env, fn) {
  const before = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  Object.assign(process.env, env);
  try {
    return await fn();
  } finally {
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("hung-check-idle: a command that does nothing is cut before its limit", async () => {
  const start = Date.now();
  const r = await withEnv({ PMX_VERIFY_IDLE_SEC: "2" }, () => runWithRetry(`sleep ${LIFE_MS / 1000}`, temp(), path.join(temp(), "log"), 60));
  assert.ok(Date.now() - start < LIFE_MS - 3000, `took ${Date.now() - start} ms`);
  assert.equal(r.status, "inconclusive");
  assert.match(r.reason, /timed out.*no CPU/);
});

test("hung-check-idle: a command that works or prints is not cut", async () => {
  const busy = `node -e "const e = Date.now() + 5000; while (Date.now() < e);"`;
  const prints = "for i in 1 2 3 4 5 6; do echo $i; sleep 1; done";
  await withEnv({ PMX_VERIFY_IDLE_SEC: "3" }, async () => {
    for (const r of await Promise.all([busy, prints].map((c) => run(c, temp(), 60)))) {
      assert.equal(r.status, 0);
      assert.ok(!r.timedOut);
    }
    // Guards the pass above: the same window does cut a command that does neither.
    assert.ok((await run(`sleep ${LIFE_MS / 1000}`, temp(), 60)).timedOut);
  });
});

test("hung-check-idle: a limit from the environment that is longer, zero or not a number is ignored", async () => {
  for (const value of ["600", "0", "soon"]) {
    const r = await withEnv({ PMX_VERIFY_LIMIT_SEC: value }, () => run(`sleep ${LIFE_MS / 1000}`, temp(), 1));
    assert.equal(r.timedOut?.afterSec, 1, value);
  }
});

const env = (extra = {}) => ({ ...process.env, PATH: fakeBin(), CI: "", GITHUB_ACTIONS: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "", PMX_VERIFY_LIMIT_SEC: "3", ...extra });
// Its own deadline: without the fix a run could wait for the real limits.
const verify = (dir, args = []) => spawnSync("scripts/verify", args, { cwd: dir, encoding: "utf8", env: env(), timeout: 90_000, killSignal: "SIGKILL" });
const pkg = (scripts) => JSON.stringify({ private: true, scripts });
const PASS = 'node -e ""';

test("hung-check-named: verify ends INCONCLUSIVE and names the check and the hung process; three in a row STOP", () => {
  const dir = tempProject();
  commit(dir, { "hang.mjs": HANG, "package.json": pkg({ "test:scripts": "echo '✖ some error line' && node hang.mjs --token s3cr3t-value", "check:config": PASS, "check:docs": PASS }) });
  let r = verify(dir);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  const grandchild = pidIn(dir, "grandchild.pid");
  assert.match(r.stdout, new RegExp(`inconclusive +check root-test-scripts: timed out after 3s.*sleep.*pid ${grandchild}`));
  assert.doesNotMatch(r.stdout, /Run scripts\/doctor/);
  const res = lastResult(dir);
  const [hung, ...others] = res.checks;
  assert.equal(hung.timedOut.afterSec, 3);
  assert.ok(hung.timedOut.processes.some((p) => p.pid === grandchild));
  assert.deepEqual(res.signatures, ["check root-test-scripts: timed out"]);
  assert.deepEqual(others.map((c) => c.status), ["pass", "pass", "pass"]);
  // npm echoes the command into its own output; the process list verify adds must not repeat the arguments.
  const log = read(hung.log);
  const list = log.slice(log.indexOf("[verify] timed out"));
  assert.match(list, /hang\.mjs/);
  assert.doesNotMatch(r.stdout + JSON.stringify(res) + list, /s3cr3t-value/);
  verify(dir);
  r = verify(dir);
  assert.match(r.stdout, /STOP same-failure limit: "check root-test-scripts: timed out"/);
});

test("hung-check-red: a new item that times out at the commit that added it is not a red result", () => {
  const dir = tempProject();
  const items = [item("one", "node t.mjs"), item("two", "node t.mjs"), item("three", "node t.mjs")];
  // Ends with exit 1 by itself, so without the limit it would look like a real red result.
  commit(dir, { "product/features/f/acceptance.json": acceptance("f", items), "t.mjs": `setTimeout(() => process.exit(1), ${LIFE_MS});\n` });
  commit(dir, { "t.mjs": "process.exit(0);\n" });
  const r = verify(dir);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  const { red } = lastResult(dir);
  assert.deepEqual(red.map((x) => x.status), ["inconclusive", "inconclusive", "inconclusive"]);
  assert.match(red[0].reason, /timed out/);
});

const runDir = (dir) => {
  const base = path.join(dir, ".pmaster", "evidence", "_run");
  return existsSync(base) ? path.join(base, readdirSync(base).sort().at(-1)) : null;
};

// Starts verify, waits for `ready`, sends SIGTERM and gives the result.
async function stopWhen(dir, ready) {
  const child = spawn("scripts/verify", [], { cwd: dir, env: env({ PMX_VERIFY_LIMIT_SEC: "60" }), stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  const closed = new Promise((r) => child.on("close", r));
  assert.ok(await until(ready, 30_000), `never got to the hanging command: ${out}`);
  const running = read(path.join(runDir(dir), "running.json"));
  const start = Date.now();
  child.kill("SIGTERM");
  const code = await closed;
  return { out, code, running, ms: Date.now() - start };
}

test("hung-check-stopped: SIGTERM during a check stops its processes and says where it was", async () => {
  const dir = tempProject();
  commit(dir, { "hang.mjs": HANG, "package.json": pkg({ "test:scripts": "node hang.mjs", "check:config": PASS, "check:docs": PASS }) });
  const r = await stopWhen(dir, () => pidIn(dir, "child.pid"));
  assert.ok(r.ms < LIFE_MS - 4000, `took ${r.ms} ms`);
  assert.equal(r.code, 143);
  assert.match(r.out, /stopped by SIGTERM.*root-test-scripts/);
  const running = JSON.parse(r.running);
  assert.equal(running.name, "root-test-scripts");
  assert.ok(Date.parse(running.startedAt));
  assert.ok(existsSync(path.join(runDir(dir), "running.json")));
  assert.ok(await dies(pidIn(dir, "child.pid")), "the child is still running");
  assert.ok(await dies(pidIn(dir, "grandchild.pid")), "the grandchild is still running");
});

test("hung-check-stopped: SIGTERM during the red check leaves no worktree behind", async () => {
  const dir = tempProject();
  const pidFile = path.join(temp(), "red.pid");
  const items = [item("one", "node t.mjs"), item("two", "node t.mjs"), item("three", "node t.mjs")];
  commit(dir, { "product/features/f/acceptance.json": acceptance("f", items), "t.mjs": `import fs from "node:fs"; fs.writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setTimeout(() => {}, ${LIFE_MS});` });
  commit(dir, { "t.mjs": "process.exit(0);\n" });
  const r = await stopWhen(dir, () => Number(read(pidFile)));
  assert.match(r.out, /stopped by SIGTERM.*red.*f.one/);
  assert.ok(await dies(Number(read(pidFile))));
  assert.equal(sh(dir, "git worktree list").stdout.trim().split("\n").length, 1);
});

test("hung-check-stopped: a finished run has no running.json", () => {
  const dir = tempProject();
  commit(dir, { "docs/a.md": "a\n" });
  assert.equal(verify(dir).status, 0);
  assert.ok(!existsSync(path.join(runDir(dir), "running.json")));
});
