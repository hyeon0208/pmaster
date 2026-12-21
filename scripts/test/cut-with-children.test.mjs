// prove-check and the autonomous runner's claude sessions cut a hung command with its children (T-048).
// Every fixture process ends by itself after LIFE_MS, so these tests also end (and fail) without the fix.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { runClaude } from "../lib/auto/claude.mjs";
import { sh, tempProject } from "./verify-helpers.mjs";

const LIFE_MS = 20_000;
const LIMIT = { timeout: 120_000 };
const temp = (p = "pmx-cut-") => mkdtempSync(path.join(tmpdir(), p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(ok, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (ok()) return true;
  return false;
}
// A killed orphan stays a zombie where PID 1 does not reap it (a container without an init): that is dead too.
const alive = (pid) => /^[^Z]/.test(spawnSync("ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8" }).stdout.trim());
const pidsIn = (file) => (existsSync(file) ? readFileSync(file, "utf8").split(/\s+/).filter(Boolean).map(Number) : []);
const allDie = (pids) => until(() => pids.every((p) => !alive(p)), 5000);
const started = [];
after(() => {
  for (const pid of started.flatMap((f) => pidsIn(f))) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {}
  }
});

// hang.mjs <mode>: "ignore" ignores SIGTERM and ends with 0 after LIFE_MS; "exit3" ends with 3 on SIGTERM or after
// LIFE_MS. Both start a grandchild that holds the output and append their pids to the pids file.
const HANG = (pids) => `import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
const mode = process.argv[2];
process.on("SIGTERM", () => { if (mode === "exit3") process.exit(3); });
const g = spawn("sleep", ["${LIFE_MS / 1000}"], { stdio: "inherit" });
appendFileSync(${JSON.stringify(pids)}, process.pid + " " + g.pid + " ");
setTimeout(() => process.exit(mode === "exit3" ? 3 : 0), ${LIFE_MS});
`;
function hang() {
  const dir = temp();
  const pids = path.join(dir, "pids");
  writeFileSync(path.join(dir, "hang.mjs"), HANG(pids));
  started.push(pids);
  return { script: path.join(dir, "hang.mjs"), pids };
}

// A patch made on the base commit: write files, diff, reset (as in prove-check.test.mjs).
function patch(dir, name, files) {
  for (const [f, t] of Object.entries(files)) writeFileSync(path.join(dir, f), t);
  const file = path.join(dir, ".pmaster", "corrections", "m-1", name);
  sh(dir, `mkdir -p .pmaster/corrections/m-1 && git add -A && git diff --cached > "${file}" && git reset -q --hard`);
  return file;
}
function proveProject() {
  const dir = tempProject({ "src/a.txt": "ok\n" });
  sh(dir, "git switch -q main");
  const check = patch(dir, "check.patch", { "check.cjs": "process.exit(0)\n" });
  const repro = patch(dir, "repro.patch", { "src/c.txt": "forbidden\n" });
  sh(dir, "git switch -q feat");
  return { dir, check, repro, tmp: temp("pmx-cut-tmp-") };
}
// By its real path: called through a symlinked folder (/var on macOS) the script's main check does not match.
const proveBin = (p) => path.join(realpathSync(p.dir), "scripts/prove-check");
const proveArgs = (p, run) => ["--check", p.check, "--repro", p.repro, "--run", run, "--base", "main"];
const proveEnv = (p, extra = {}) => ({ ...process.env, TMPDIR: p.tmp, ...extra });
const leftWorktrees = (p) => readdirSync(p.tmp).filter((f) => f.startsWith("pmx-prove-")).length + sh(p.dir, "git worktree list").stdout.trim().split("\n").length - 1;
const proof = (p) => JSON.parse(readFileSync(path.join(path.dirname(p.check), "proof.json"), "utf8"));

test("prove-check-cut: a run that ignores SIGTERM is cut with its grandchild, and the other cases do not run", LIMIT, async () => {
  const p = proveProject();
  const h = hang();
  const start = Date.now();
  const r = spawnSync(proveBin(p), proveArgs(p, `node ${h.script} ignore`), { cwd: p.dir, encoding: "utf8", env: proveEnv(p, { PMX_PROVE_LIMIT_SEC: "2" }) });
  assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /NOT PROVEN \(the run did not finish \(timed out/);
  const j = proof(p);
  assert.equal(j.proven, false);
  assert.equal(j.cases[0].ok, false);
  assert.match(j.reason, /timed out/);
  assert.deepEqual(j.cases.slice(1).map((c) => c.notRun), [true, true]);
  assert.equal((r.stdout.match(/not run/g) ?? []).length, 2, r.stdout);
  assert.equal((readFileSync(path.join(path.dirname(p.check), "proof.md"), "utf8").match(/not run/g) ?? []).length, 2);
  const pids = pidsIn(h.pids);
  assert.equal(pids.length, 2);
  assert.ok(await allDie(pids), "the child or grandchild is still running");
  assert.equal(leftWorktrees(p), 0);
});

test("prove-check-cut: a cut run that exits nonzero on SIGTERM is not 'the check caught it'", LIMIT, async () => {
  const p = proveProject();
  const h = hang();
  // Only case 3 (check + repro) hangs; cases 1 and 2 pass.
  const run = `if test -f check.cjs && test -f src/c.txt; then exec node ${h.script} exit3; fi`;
  const r = spawnSync(proveBin(p), proveArgs(p, run), { cwd: p.dir, encoding: "utf8", env: proveEnv(p, { PMX_PROVE_LIMIT_SEC: "2" }) });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /NOT PROVEN/);
  const j = proof(p);
  assert.deepEqual(j.cases.map((c) => c.ok), [true, true, false]);
  assert.match(j.reason, /timed out/);
  assert.ok(await allDie(pidsIn(h.pids)), "the child or grandchild is still running");
});

test("prove-check-cut: PMX_PROVE_LIMIT_SEC can only lower the limit", async () => {
  const { proveLimitSec } = await import("../lib/prove-check.mjs");
  assert.equal(proveLimitSec({ PMX_PROVE_LIMIT_SEC: "2" }), 2);
  for (const v of [undefined, "", "0", "abc", "-5", "1800", "99999"]) assert.equal(proveLimitSec({ PMX_PROVE_LIMIT_SEC: v }), 1800, String(v));
});

test("prove-check-stopped: a prove-check stopped from outside leaves no processes, worktree or proof", LIMIT, async () => {
  const p = proveProject();
  const h = hang();
  const child = spawn(proveBin(p), proveArgs(p, `node ${h.script} ignore`), { cwd: p.dir, env: proveEnv(p), stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  const code = new Promise((r) => child.on("close", (c, s) => r(c ?? s)));
  assert.ok(await until(() => pidsIn(h.pids).length === 2, 30_000), "the run did not start");
  const start = Date.now();
  child.kill("SIGTERM");
  const c = await code;
  assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);
  assert.notEqual(c, 0);
  assert.match(out, /stopped by SIGTERM/);
  assert.ok(!existsSync(path.join(path.dirname(p.check), "proof.json")), "a proof was written");
  assert.ok(await allDie(pidsIn(h.pids)), "the child or grandchild is still running");
  assert.equal(leftWorktrees(p), 0);
});

// A fake claude: prints a successful result line, then per FAKE_MODE:
//   hang:  ignores SIGTERM, starts a grandchild that holds the output and a descendant in a group of its own, lives LIFE_MS
//   leave: exits at once and leaves a process that holds the output
//   quiet: exits at once and leaves a process with its output sent elsewhere
//   polite: ends on SIGTERM; a descendant in a group of its own needs 300 ms after SIGTERM to write FAKE_MARK
const FAKE = `import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
const mode = process.env.FAKE_MODE;
const pids = process.env.FAKE_PIDS;
console.log(JSON.stringify({ type: "result", subtype: "success", is_error: false, result: "DONE", session_id: "s-1" }));
const life = String(${LIFE_MS / 1000});
if (mode === "hang") {
  process.on("SIGTERM", () => {});
  const g = spawn("sleep", [life], { stdio: "inherit" });
  const d = spawn("sleep", [life], { stdio: "ignore", detached: true });
  appendFileSync(pids, process.pid + " " + g.pid + " " + d.pid + " ");
  setTimeout(() => process.exit(0), ${LIFE_MS});
} else if (mode === "polite") {
  const code = 'process.on("SIGTERM", () => setTimeout(() => { require("fs").writeFileSync(process.env.FAKE_MARK, "done"); process.exit(0); }, 300)); setTimeout(() => {}, ' + ${LIFE_MS} + ');';
  const d = spawn(process.execPath, ["-e", code], { stdio: "ignore", detached: true });
  appendFileSync(pids, process.pid + " " + d.pid + " ");
  setTimeout(() => process.exit(0), ${LIFE_MS});
} else {
  const b = spawn("sleep", [life], { stdio: mode === "leave" ? "inherit" : "ignore" });
  appendFileSync(pids, b.pid + " ");
  process.exit(0);
}
`;
function fake(mode) {
  const dir = temp();
  writeFileSync(path.join(dir, "fake.mjs"), FAKE);
  const bin = path.join(dir, "claude");
  writeFileSync(bin, `#!/bin/sh\nexec "${process.execPath}" "${path.join(dir, "fake.mjs")}" "$@"\n`);
  chmodSync(bin, 0o755);
  const pids = path.join(dir, "pids");
  started.push(pids);
  return { bin, pids, opts: { bin, cwd: dir, prompt: "x", env: { FAKE_MODE: mode, FAKE_PIDS: pids } } };
}

test("claude-timeout-cut: past the limit, a claude that ignores SIGTERM and all its descendants are cut", LIMIT, async () => {
  const f = fake("hang");
  const start = Date.now();
  const r = await runClaude({ ...f.opts, timeoutMs: 2000, graceMs: 500 });
  assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);
  assert.equal(r.ok, false);
  assert.equal(r.cut, "timeout");
  const pids = pidsIn(f.pids);
  assert.equal(pids.length, 3);
  assert.ok(await allDie(pids), "claude, its grandchild or its detached descendant is still running");
});

test("claude-stop-cut: a person's stop cuts claude and its descendants", LIMIT, async () => {
  const f = fake("hang");
  const start = Date.now();
  const r = await runClaude({ ...f.opts, graceMs: 500, pollMs: 200, shouldStop: () => Date.now() - start > 1500 });
  assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);
  assert.equal(r.ok, false);
  assert.equal(r.cut, "stopped");
  const pids = pidsIn(f.pids);
  assert.equal(pids.length, 3);
  assert.ok(await allDie(pids), "claude or a descendant is still running");
});

test("claude-exit-cut: a process left holding the output after claude ended is cut and the result stands", LIMIT, async () => {
  const f = fake("leave");
  const start = Date.now();
  const r = await runClaude({ ...f.opts, timeoutMs: 3600_000, graceMs: 500 });
  assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);
  assert.equal(r.ok, true);
  assert.equal(r.text, "DONE");
  assert.equal(r.cut, "leftover");
  assert.ok(await allDie(pidsIn(f.pids)), "the leftover process is still running");
});

test("claude-exit-cut: a process left without the output is not touched", LIMIT, async () => {
  const f = fake("quiet");
  const start = Date.now();
  const r = await runClaude({ ...f.opts, timeoutMs: 3600_000, graceMs: 500 });
  assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);
  assert.equal(r.ok, true);
  assert.ok(!r.cut);
  const [pid] = pidsIn(f.pids);
  assert.ok(alive(pid), "the background process was killed");
});

test("cut grace: a descendant in another group gets the grace after SIGTERM even when claude itself ended at once", LIMIT, async () => {
  const f = fake("polite");
  const mark = path.join(path.dirname(f.pids), "mark");
  f.opts.env.FAKE_MARK = mark;
  const r = await runClaude({ ...f.opts, timeoutMs: 1500, graceMs: 3000 });
  assert.equal(r.cut, "timeout");
  assert.ok(existsSync(mark), "the descendant was killed before it could finish its SIGTERM handler");
  assert.ok(await allDie(pidsIn(f.pids)));
});
