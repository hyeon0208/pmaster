#!/usr/bin/env node
// Parallel sessions (parallel-sessions). scripts/pmx-session:
//   plan [--json] <task...>  rounds of tasks that may run at the same time, and why the others wait
//   open <task>              worktree + branch from git.mergeInto, handoff file, claude in a new terminal session
//   results                  the commit commands every opened session left, gathered in one place
// A terminal is one file in ./terminals/ (name, order, detect(env), open(ctx)); unknown terminals get the command.
// claude starts with one argument, a short prompt pointing at the handoff file: the person's permission settings
// apply as they are.
import { spawnSync } from "node:child_process";
import { accessSync, constants, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gitConfig } from "./git-config.mjs";

const TASK = /^\s*- \[[ xX]\] (T-\d+)\b/;
// Bookkeeping every task touches; land stages only its own TASKS.md line. Not counted as overlap.
const SHARED = new Set(["TASKS.md", "CHANGELOG.md"]);
const HANDOFF = ".pmaster/handoff.md";
const RESULT = ".pmaster/session-result.md";
const REGISTRY = ".pmaster/sessions.json";
export const PROMPT = `Read ${HANDOFF} first and do the task it describes.`;

const field = (line, key) => line.match(new RegExp(`->\\s*${key}:\\s*(.*?)\\s*(?:->|$)`))?.[1] ?? "";
const norm = (f) => f.replace(/`/g, "").trim().replace(/^\.\//, "").replace(/\/+$/, "");
// A plain relative folder or file. Anything else (a glob, a space-separated list, ".", an absolute path) is
// treated as overlapping every task, so a bad files field never lets work run in parallel.
const PLAIN = /^(?!\.\.?(\/|$))[\w.@+-]+(\/[\w.@+-]+)*$/;

export function readTasks(root) {
  const tasks = new Map();
  let fence = false;
  let section = "";
  for (const raw of readFileSync(path.join(root, "TASKS.md"), "utf8").split("\n")) {
    if (raw.startsWith("```")) fence = !fence;
    if (!fence && /^##\s/.test(raw)) section = raw.replace(/^##\s+/, "").trim();
    const m = !fence && raw.match(TASK);
    if (!m) continue;
    tasks.set(m[1], {
      id: m[1],
      line: raw.replace(/^\s*- \[[ xX]\]\s*/, ""),
      done: /- \[[xX]\]/.test(raw) || section === "Completed",
      depends: field(raw, "depends").match(/T-\d+/g) ?? [],
      files: field(raw, "files").split(",").map(norm).filter(Boolean),
      feature: field(raw, "feature").match(/^[a-z0-9][a-z0-9-]*/)?.[0] ?? null,
      areas: [...raw.matchAll(/\[(frontend|backend|design|infra|docs)\]/g)].map((x) => x[1]),
    });
  }
  return tasks;
}

// Compared in lower case: APFS and NTFS are case-insensitive by default.
const overlaps = (a, b) => {
  const x = a.toLowerCase(), y = b.toLowerCase();
  return x === y || x.startsWith(`${y}/`) || y.startsWith(`${x}/`);
};

// Why a and b cannot run at the same time; empty when they can.
function conflicts(tasks, ancestors, a, b) {
  const why = [];
  if (ancestors.get(b).has(a)) why.push(`depends: ${b} needs ${a}`);
  if (ancestors.get(a).has(b)) why.push(`depends: ${a} needs ${b}`);
  const ta = tasks.get(a), tb = tasks.get(b);
  if (ta.feature && ta.feature === tb.feature) why.push(`feature: both are ${ta.feature} (one acceptance.json)`);
  const fa = ta.files.filter((f) => !SHARED.has(f)), fb = tb.files.filter((f) => !SHARED.has(f));
  for (const [t, f] of [[a, fa], [b, fb]]) {
    if (!f.length) why.push(`files: ${t} names no files (add "-> files: <folders or files>")`);
    for (const x of f.filter((x) => !PLAIN.test(x))) why.push(`files: ${t} has "${x}", not a plain folder or file path (comma-separated, relative, no wildcards)`);
  }
  for (const x of fa.filter((v) => PLAIN.test(v))) for (const y of fb.filter((v) => PLAIN.test(v))) if (overlaps(x, y)) why.push(`files: ${x} and ${y} overlap`);
  return why;
}

export function plan(tasks, ids) {
  const reach = (id, seen = new Set()) => {
    for (const d of tasks.get(id)?.depends ?? []) if (!seen.has(d)) { seen.add(d); reach(d, seen); }
    return seen;
  };
  const ancestors = new Map(ids.map((id) => [id, reach(id)]));
  // A task waits while something it needs is neither in this list nor done.
  const blocked = ids.map((id) => ({ id, waits: [...ancestors.get(id)].filter((d) => !ids.includes(d) && !tasks.get(d)?.done) }))
    .filter((b) => b.waits.length);
  const rounds = [];
  const done = new Set();
  let left = ids.filter((id) => !blocked.some((b) => b.id === id));
  while (left.length) {
    const round = [];
    for (const id of left) {
      if ([...ancestors.get(id)].some((d) => ids.includes(d) && !done.has(d))) continue;
      if (round.some((r) => conflicts(tasks, ancestors, r, id).length)) continue;
      round.push(id);
    }
    if (!round.length) round.push(left[0]); // a depends cycle: one at a time
    round.forEach((id) => done.add(id));
    left = left.filter((id) => !done.has(id));
    rounds.push(round);
  }
  const apart = [];
  ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => {
    const why = conflicts(tasks, ancestors, a, b);
    if (why.length) apart.push({ a, b, why: why.join("; ") });
  }));
  return { rounds, apart, blocked };
}

const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

function which(bin, env) {
  for (const dir of (env.PATH ?? "").split(path.delimiter).filter(Boolean)) {
    const p = path.join(dir, bin);
    try { accessSync(p, constants.X_OK); return p; } catch { /* next */ }
  }
  return null;
}

export async function terminals() {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "terminals");
  const mods = await Promise.all(readdirSync(dir).filter((f) => f.endsWith(".mjs")).sort()
    .map((f) => import(pathToFileURL(path.join(dir, f)).href)));
  return mods.sort((x, y) => (x.order ?? 100) - (y.order ?? 100));
}

function readConfig(root) {
  try { return JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")); } catch { return {}; }
}

export function sessionsConfig(cfg) {
  const s = cfg && typeof cfg.sessions === "object" && cfg.sessions !== null ? cfg.sessions : {};
  return { newTerminal: s.newTerminal !== false, closeWhenDone: s.closeWhenDone === true };
}

const git = (cwd, ...args) => spawnSync("git", args, { cwd, encoding: "utf8" });

// The feature's approved plan, when only this checkout has it (never committed), goes with the task.
function movePlan(root, wt, slug) {
  if (!slug) return null;
  const rel = path.join("product", "features", slug);
  const src = path.join(root, rel), dst = path.join(wt, rel);
  if (!existsSync(src) || existsSync(dst)) return null;
  if (git(root, "ls-files", "--", rel).stdout.trim()) return `note: ${rel} is tracked here but not in the worktree; commit it to the base or copy it yourself`;
  cpSync(src, dst, { recursive: true });
  rmSync(src, { recursive: true });
  return `moved ${rel} (not committed) to the worktree`;
}

function handoff(wt, task, branch, base, stack) {
  const docs = ["AGENTS.md", ...task.areas.map((a) => `${a}/AGENTS.md`)];
  if (task.feature) for (const f of ["intent.md", "acceptance.json", "implementation.md", "progress.md"]) docs.push(`product/features/${task.feature}/${f}`);
  // The reference guides of this project's stack (AGENTS.md "Reference Code").
  for (const area of ["backend", "frontend"]) if (task.areas.includes(area) && stack?.[area]) docs.push(`docs/reference-code/${area}/${stack[area]}/`);
  return `# Handoff: ${task.id}

- Task (TASKS.md line): ${task.line}
- Folder: ${wt} (branch ${branch}, from ${base}). Work only here.
- Read first: ${docs.filter((d) => existsSync(path.join(wt, d))).join(", ")}

Do the task with pmx-run. Put the task line above under "## In Progress" in TASKS.md (add it if it is missing).
When it is done, save your final report, with the commands scripts/land printed, to ${RESULT}: the session that
opened this one collects it. Do not open more sessions for this task.
`;
}

function register(root, entry) {
  const file = path.join(root, REGISTRY);
  let list = [];
  try { list = JSON.parse(readFileSync(file, "utf8")); } catch { /* first one */ }
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify([...list.filter((e) => e.id !== entry.id), entry], null, 2)}\n`);
}

async function open(root, id, env) {
  const task = readTasks(root).get(id);
  if (!task) return fail(`${id} is not in TASKS.md`);
  const cfg = readConfig(root);
  const base = gitConfig(cfg).mergeInto;
  const s = sessionsConfig(cfg);
  const branch = `feat/${id}${task.feature ? `-${task.feature}` : ""}`;
  const wt = path.join(path.dirname(root), `${path.basename(root)}-${id}`);
  if (existsSync(wt)) return fail(`${wt} already exists`);
  const add = git(root, "worktree", "add", "-q", "-b", branch, wt, base);
  if (add.status !== 0) return fail(`git worktree add failed: ${add.stderr.trim()}`);
  console.log(`${id}: worktree ${wt} (branch ${branch}, from ${base})`);
  const deps = path.join(wt, "scripts", "worktree-deps");
  if (existsSync(deps)) {
    const r = spawnSync(deps, [wt], { encoding: "utf8", env });
    if (r.status !== 0) console.log(`note: scripts/worktree-deps failed; run it before scripts/verify there:\n${r.stdout}${r.stderr}`);
  }
  const moved = movePlan(root, wt, task.feature);
  if (moved) console.log(moved);
  mkdirSync(path.join(wt, ".pmaster"), { recursive: true });
  writeFileSync(path.join(wt, HANDOFF), handoff(wt, task, branch, base, cfg.stack));

  const manual = `cd ${shq(wt)} && claude ${shq(PROMPT)}`;
  const tell = (why) => { console.log(`${why}. Run this in a new terminal:\n  ${manual}`); };
  let terminal = null;
  let code = 0;
  const claude = which("claude", env);
  if (!s.newTerminal) tell("sessions.newTerminal is false");
  else if (!(terminal = (await terminals()).find((t) => t.detect(env)))) tell("No supported terminal found (tmux, Herdr, cmux)");
  else if (!claude) { tell("claude is not on PATH"); terminal = null; }
  else {
    const res = terminal.open({
      cwd: wt, title: `${id}-${task.feature ?? "task"}`, claude, prompt: PROMPT, line: `${shq(claude)} ${shq(PROMPT)}`,
      closeWhenDone: s.closeWhenDone, env, which: (b) => which(b, env),
      run: (argv) => spawnSync(argv[0], argv.slice(1), { encoding: "utf8", env }),
    });
    if (res.ok) console.log(`${id}: opened in ${terminal.name}${res.note ? ` (${res.note})` : ""}`);
    else { tell(`${terminal.name} could not open it: ${res.error}`); code = 1; }
  }
  register(root, { id, worktree: wt, branch, terminal: terminal?.name ?? null, opened: new Date().toISOString() });
  return code;
}

// ids: only these tasks. A session whose worktree was removed (merged and cleaned up) is left out.
function results(root, ids) {
  let list = [];
  try { list = JSON.parse(readFileSync(path.join(root, REGISTRY), "utf8")); } catch { /* none */ }
  list = list.filter((e) => (!ids.length || ids.includes(e.id)) && existsSync(e.worktree));
  if (!list.length) { console.log("No open sessions from here."); return 0; }
  for (const e of list) {
    const file = path.join(e.worktree, RESULT);
    console.log(existsSync(file)
      ? `## ${e.id} (${e.worktree})\n\n${readFileSync(file, "utf8").trim()}\n`
      : `## ${e.id}: in progress (no ${RESULT} in ${e.worktree} yet)\n`);
  }
  return 0;
}

function fail(msg) { console.error(`pmx-session: ${msg}`); return 1; }

function printPlan(p) {
  p.rounds.forEach((r, i) => console.log(`Round ${i + 1}${r.length > 1 ? ` (parallel, ${r.length} worktrees)` : ""}: ${r.join(", ")}`));
  for (const b of p.blocked) console.log(`Waiting: ${b.id} needs ${b.waits.join(", ")} (not done and not in this list)`);
  if (p.apart.length) console.log("Not together:");
  for (const x of p.apart) console.log(`  ${x.a} / ${x.b}: ${x.why}`);
}

async function main(argv) {
  const rootAt = argv.indexOf("--root");
  const cwd = rootAt >= 0 ? path.resolve(argv[rootAt + 1]) : process.cwd();
  const args = rootAt >= 0 ? argv.filter((_, i) => i !== rootAt && i !== rootAt + 1) : argv;
  const top = git(cwd, "rev-parse", "--show-toplevel");
  const root = top.status === 0 ? top.stdout.trim() : cwd;
  const [cmd, ...rest] = args;
  if (cmd === "plan") {
    const json = rest.includes("--json");
    const ids = rest.filter((a) => a !== "--json");
    const tasks = readTasks(root);
    const unknown = ids.filter((id) => !tasks.has(id));
    if (!ids.length || unknown.length) return fail(unknown.length ? `not in TASKS.md: ${unknown.join(", ")}` : "usage: pmx-session plan [--json] <task...>");
    const p = plan(tasks, ids);
    if (json) console.log(JSON.stringify(p));
    else printPlan(p);
    return 0;
  }
  if (cmd === "open" && rest.length === 1) return open(root, rest[0], process.env);
  if (cmd === "results") return results(root, rest);
  return fail("usage: pmx-session plan [--json] <task...> | open <task> | results [task...]  [--root <path>]");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
