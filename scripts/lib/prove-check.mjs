// Proof that a new check catches the mistake it is meant for (self-correct SC11). Three clean worktrees outside the
// repository, all at the base commit (the merge-base with the base branch, not HEAD: a correction arrives mid-task,
// where HEAD's own checks may fail anyway):
//   1. base + check          -> the run passes (the check does not flag the existing code)
//   2. base + repro          -> the run passes (the repro is not broken for another reason)
//   3. base + check + repro  -> the run fails  (2 and 3 differ only by the check, so the check caught it)
// That holds only while the dependency install ends the same in all three: when it fails in other folders than in case 1,
// or without naming one, nothing is proven and the run and the later cases do not start. A folder that fails in every
// case (one the check does not need) blocks nothing and is named in the proof.
// Writes proof.md and proof.json next to the check patch (or --out). Exit 0 when all three hold, 1 otherwise, 2 on usage.
// Each run is its own process group: past the limit the group and every descendant are cut (SIGTERM, then SIGKILL), the
// run proves nothing whatever its exit code, and the cases after it do not run. The dependency install before each run
// is cut the same way, with a limit of its own. Stopped from outside (SIGINT, SIGTERM, SIGHUP), the running case is
// killed, its worktree removed and no proof written.
// Usage: scripts/prove-check --check <patch> --repro <patch> --run "<command>" [--root <path>] [--base <commit>] [--out <dir>]
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gitConfig } from "./git-config.mjs";
import { git, resolveBase } from "./verify/git.mjs";
import { anyRunning, groupOf, signalAll } from "./verify/run.mjs";

const SCRIPTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const tail = (s, n = 20) => s.trimEnd().split("\n").slice(-n).join("\n");
// Lines that name what failed (Gradle, vitest, node:test), so the proof shows it even when the tail is a summary.
const failing = (s) => s.split("\n").filter((l) => /\bFAILED\b|^\s*(✖|×|FAIL\b|not ok\b)/.test(l)).slice(0, 20).join("\n");
const LIMIT_SEC = 30 * 60;
const INSTALL_LINES = 120; // npm ci puts about 100 lines of usage after the cause
const GRACE_MS = 2000; // between SIGTERM and SIGKILL, as in verify
const MAX_OUTPUT = 64 * 1024 * 1024;
// PMX_PROVE_LIMIT_SEC (tests) can only lower the limit: a cut run never proves anything.
export function proveLimitSec(env = process.env) {
  const n = Number(env.PMX_PROVE_LIMIT_SEC);
  return n > 0 && n < LIMIT_SEC ? n : LIMIT_SEC;
}
function mergeInto(root, top) {
  for (const dir of [root, top]) {
    try {
      return gitConfig(JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8"))).mergeInto;
    } catch {}
  }
  return undefined;
}

const CASES = [
  { name: "1 base + check", patches: ["check"], expect: "pass", why: "the base fails with the check: propose only, do not apply" },
  { name: "2 base + repro", patches: ["repro"], expect: "pass", why: "the repro breaks the run without the check: rewrite the repro" },
  { name: "3 base + check + repro", patches: ["check", "repro"], expect: "fail", why: "the check does not catch the repro" },
];

// The folders whose install failed and what each left, as scripts/worktree-deps says (stdout alone: npm's stderr could
// cut into a line); ["?"] when it failed without naming one.
function failedInstalls({ exit, stdout }) {
  if (exit === 0) return [];
  const named = [...stdout.matchAll(/^worktree-deps: (.+) install failed, (.+)$/gm)].map(([, folder, left]) => `${folder} (${left})`);
  return named.length ? named : ["?"];
}

const installNote = (r) => (r.installFailed?.length ? `install failed: ${r.installFailed.join(", ")}` : "");

// Why these installs prove nothing, or null. first: the folders that failed in case 1.
function installReason(failed, first) {
  if (failed.includes("?")) return "the dependency install failed and named no folder: see its output, fix it and run it again";
  const differ = [...failed.filter((f) => !first.includes(f)), ...first.filter((f) => !failed.includes(f))];
  return differ.length ? `the dependency install failed in some cases only: ${differ.join(", ")}. Run it again; if it fails again, a patch breaks the install` : null;
}

// The case running now, for the signal handler: { name, top, wt, pid }.
let current = null;

// Runs the command with bash in its own process group; args are its $0, $1, … cut says why it was cut (timeout, output
// limit), else null.
function runCommand(run, cwd, limitSec, args = []) {
  return new Promise((resolve) => {
    const child = spawn("bash", ["-c", run, ...args], { cwd, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    if (current) current.pid = child.pid;
    const chunks = [];
    const stdout = [];
    let size = 0;
    let cut = null;
    let procs = [];
    let exit = null;
    let signal = null;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (cut) signalAll(child.pid, procs, "SIGKILL"); // what left the group and ignored SIGTERM
      child.stdout.destroy();
      child.stderr.destroy();
      resolve({ exit, signal, cut, output: Buffer.concat(chunks).toString(), stdout: Buffer.concat(stdout).toString() });
    };
    const kill = (why) => {
      if (cut || done || !(child.pid > 0)) return;
      cut = why;
      clearTimeout(timer);
      procs = groupOf(child.pid) ?? [];
      signalAll(child.pid, procs, "SIGTERM");
      setTimeout(() => {
        if (done) return;
        signalAll(child.pid, procs, "SIGKILL");
        setTimeout(finish, 1000); // a process that left the group may still hold the output
      }, GRACE_MS);
    };
    const timer = setTimeout(() => kill(`timed out after ${limitSec}s`), limitSec * 1000);
    for (const stream of [child.stdout, child.stderr]) {
      stream.on("data", (d) => {
        if (size > MAX_OUTPUT) return;
        chunks.push(d);
        if (stream === child.stdout) stdout.push(d);
        size += d.length;
        if (size > MAX_OUTPUT) kill("more than 64 MB of output");
      });
    }
    child.on("error", (e) => {
      chunks.push(Buffer.from(`\n${e.message}\n`));
      finish();
    });
    child.on("exit", (code, sig) => {
      exit = code;
      signal = sig;
      if (sig && !cut) signalAll(child.pid, groupOf(child.pid) ?? [], "SIGKILL"); // what it left may hold the output
    });
    child.on("close", () => {
      // Cut: end early only when every process is gone, so one in another group still gets its grace before SIGKILL.
      if (!cut || (groupOf(child.pid)?.length === 0 && !anyRunning(procs))) finish();
    });
  });
}

function removeWorktree(top, wt) {
  git(top, ["worktree", "remove", "--force", wt]);
  rmSync(path.dirname(wt), { recursive: true, force: true });
  git(top, ["worktree", "prune"]);
}

// first: the result of case 1, once it is there.
async function runCase(top, base, rootRel, run, patchFiles, c, first) {
  const wt = path.join(mkdtempSync(path.join(tmpdir(), "pmx-prove-")), "wt");
  current = { name: c.name, top, wt, pid: null };
  try {
    const add = git(top, ["worktree", "add", "-q", "--detach", wt, base]);
    if (!add.ok) return { ...c, exit: null, ok: false, output: `git worktree add failed: ${add.err}` };
    for (const p of c.patches) {
      const a = git(wt, ["apply", patchFiles[p]]);
      if (!a.ok) return { ...c, exit: null, ok: false, output: `${p} patch does not apply at ${base.slice(0, 7)}: ${a.err}` };
    }
    // An install that did not finish proves nothing.
    const deps = await runCommand('exec "$0" "$1"', wt, proveLimitSec(), [path.join(SCRIPTS, "worktree-deps"), wt]);
    if (deps.cut || deps.exit === null) return { ...c, exit: null, ok: false, cut: true, why: `the dependency install did not finish (${deps.cut ?? `signal ${deps.signal}`})`, failing: "", output: tail(deps.output) };
    const installFailed = failedInstalls(deps);
    c = { ...c, installFailed, ...(installFailed.length ? { installOutput: tail(deps.output, INSTALL_LINES) } : {}) };
    const why = installReason(installFailed, first?.installFailed ?? installFailed);
    if (why) return { ...c, exit: null, ok: false, badInstall: true, why, failing: "", output: "" };
    const r = await runCommand(run, path.join(wt, rootRel), proveLimitSec());
    const { exit, output: all } = r;
    // A cut, a signal or the limit is not a verdict: the run did not finish, so it proves nothing either way, whatever
    // its exit code (a run that exits 3 on SIGTERM is not "the check caught it").
    if (r.cut || exit === null) return { ...c, exit, ok: false, cut: Boolean(r.cut), why: `the run did not finish (${r.cut ?? `signal ${r.signal}`})`, failing: failing(all), output: tail(all) };
    return { ...c, exit, ok: c.expect === "pass" ? exit === 0 : exit !== 0, failing: failing(all), output: tail(all) };
  } finally {
    current = null;
    removeWorktree(top, wt);
  }
}

// Stopped from outside: the run is in its own group, so the signal does not reach it. Kill it, wait until it is gone,
// remove its worktree, write no proof.
function onStop(signal, n) {
  const at = current;
  if (at?.pid > 0) {
    signalAll(at.pid, groupOf(at.pid) ?? [], "SIGKILL");
    for (let i = 0; i < 40 && groupOf(at.pid)?.length; i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
  }
  if (at) removeWorktree(at.top, at.wt);
  console.error(`prove-check: stopped by ${signal}${at ? ` while running case ${at.name}` : ""}. Nothing was proven; no proof was written.`);
  process.exit(128 + n);
}

const USAGE = "usage: scripts/prove-check --check <patch> --repro <patch> --run \"<command>\" [--root <path>] [--base <commit>] [--out <dir>]";

export async function proveCheck(argv, cwd = process.cwd()) {
  // --help is not an error, and an unknown option gets the usage, not a stack trace (real-use K3).
  if (argv.includes("--help") || argv.includes("-h")) return { code: 0, out: USAGE };
  let v;
  try {
    ({ values: v } = parseArgs({ args: argv, options: {
      check: { type: "string" }, repro: { type: "string" }, run: { type: "string" },
      root: { type: "string" }, base: { type: "string" }, out: { type: "string" },
    } }));
  } catch (e) {
    return { code: 2, out: `prove-check: ${e.message}\n${USAGE}` };
  }
  if (!v.check || !v.repro || !v.run) return { code: 2, out: USAGE };
  const root = path.resolve(cwd, v.root ?? ".");
  const top = git(root, ["rev-parse", "--show-toplevel"]).out;
  if (!top) return { code: 2, out: `prove-check: ${root} is not inside a git repository.` };
  const rootRel = path.relative(realpathSync(top), realpathSync(root));
  const patchFiles = { check: path.resolve(cwd, v.check), repro: path.resolve(cwd, v.repro) };
  const baseRef = v.base ?? resolveBase(top, mergeInto(root, top)).mergeBase;
  const base = git(top, ["rev-parse", "--verify", `${baseRef}^{commit}`]).out;
  if (!base) return { code: 2, out: `prove-check: base ${baseRef} is not a commit.` };

  const results = [];
  for (const c of CASES) {
    // A cut run or a bad install already decides NOT PROVEN: the later cases would only wait for the limit again.
    if (results.some((r) => r.cut || r.badInstall)) results.push({ ...c, exit: null, ok: false, notRun: true, failing: "", output: "" });
    else results.push(await runCase(top, base, rootRel, v.run, patchFiles, c, results[0]));
  }
  // The install first: a case may have failed only because of it.
  const failed = results.find((r) => r.badInstall) ?? results.find((r) => !r.ok);
  const proven = !failed;
  const out = path.resolve(cwd, v.out ?? path.dirname(patchFiles.check));
  mkdirSync(out, { recursive: true });
  const proof = { proven, reason: failed ? failed.why : "", base, root: rootRel || ".", run: v.run, check: patchFiles.check, repro: patchFiles.repro,
    cases: results.map(({ name, patches, expect, exit, ok, notRun, installFailed, installOutput, failing, output }) => ({ name, patches, expect, exit, ok, ...(notRun ? { notRun } : {}), installFailed, installOutput, failing, output })) };
  writeFileSync(path.join(out, "proof.json"), JSON.stringify(proof, null, 2) + "\n");
  writeFileSync(path.join(out, "proof.md"), [
    `# proof: ${proven ? "PROVEN" : "NOT PROVEN"}`, "",
    `- base: ${base}`, `- root: ${proof.root}`, `- run: \`${v.run}\``, ...(failed ? [`- reason: ${failed.why}`] : []), "",
    ...results.flatMap((r) => r.notRun ? [`## ${r.name}: expect ${r.expect}, not run`, ""] : [`## ${r.name}: expect ${r.expect}, exit ${r.exit ?? "-"} ${r.ok ? "ok" : "WRONG"}`, "",
      ...(installNote(r) ? [installNote(r), "", "```", r.installOutput, "```", ""] : []),
      ...(r.failing ? ["failing lines:", "", "```", r.failing, "```", ""] : []), "output (last 20 lines):", "", "```", r.output, "```", ""]),
  ].join("\n"));
  const lines = results.map((r) => (r.notRun ? `  -     ${r.name}: expect ${r.expect}, not run` : `  ${r.ok ? "ok   " : "WRONG"} ${r.name}: expect ${r.expect}, exit ${r.exit ?? "-"}${installNote(r) && `, ${installNote(r)}`}`));
  return { code: proven ? 0 : 1, out: [`prove-check: ${proven ? "PROVEN" : `NOT PROVEN (${failed.why})`}`, ...lines, `Proof: ${path.join(out, "proof.md")}`].join("\n") };
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  for (const [signal, n] of [["SIGHUP", 1], ["SIGINT", 2], ["SIGTERM", 15]]) process.once(signal, () => onStop(signal, n));
  const r = await proveCheck(process.argv.slice(2));
  console.log(r.out);
  process.exit(r.code);
}
