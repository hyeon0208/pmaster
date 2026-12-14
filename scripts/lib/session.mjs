#!/usr/bin/env node
// Parallel sessions (parallel-sessions). scripts/pmx-session:
//   plan [--json] <task...>  rounds of tasks that may run at the same time, and why the others wait
//   open <task>              worktree + branch from git.mergeInto, handoff file, claude in a new terminal session
//   results                  the commit commands every opened session left, gathered in one place, and the merge
//                            order that works from this folder
// A terminal is one file in ./terminals/ (name, order, detect(env), open(ctx)); unknown terminals get the command.
// claude starts with one argument, a short prompt pointing at the handoff file: the person's permission settings
// apply as they are.
import { spawnSync } from "node:child_process";
import { accessSync, constants, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gitConfig } from "./git-config.mjs";

const TASK = /^\s*- \[[ xX]\] (T-\d+)\b/;
// Bookkeeping every task touches; land stages only its own TASKS.md line. Not counted as overlap.
const SHARED = new Set(["TASKS.md", "CHANGELOG.md"]);
const HANDOFF = ".pmaster/handoff.md";
const RESULT = ".pmaster/session-result.md";
// One file per task: opens run at the same time never rewrite each other's record.
const REGISTRY = ".pmaster/sessions";
const ASIDE = ".pmaster/before-merge.patch";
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
When it is done, save your final report, with the commit commands scripts/land printed, to ${RESULT}: the session that
opened this one collects it and prints the merge order (land's merge command does not work from this folder).
Do not open more sessions for this task.
`;
}

function register(root, entry) {
  mkdirSync(path.join(root, REGISTRY), { recursive: true });
  writeFileSync(path.join(root, REGISTRY, `${entry.id}.json`), `${JSON.stringify(entry, null, 2)}\n`);
}

async function open(root, id, env, model = null) {
  const task = readTasks(root).get(id);
  if (!task) return fail(`${id} is not in TASKS.md`);
  const cfg = readConfig(root);
  const base = gitConfig(cfg).mergeInto;
  const s = sessionsConfig(cfg);
  const branch = `feat/${id}${task.feature ? `-${task.feature}` : ""}`;
  const wt = path.join(path.dirname(root), `${path.basename(root)}-${id}`);
  if (existsSync(wt)) return fail(`${wt} already exists`);
  const from = git(root, "rev-parse", base).stdout.trim();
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

  // --model: the model the opening session uses, so the new one does not fall back to the default (real-use F14).
  const flags = model ? ["--model", model] : [];
  const manual = `cd ${shq(wt)} && ${["claude", ...flags, PROMPT].map(shq).join(" ")}`;
  const tell = (why) => { console.log(`${why}. Run this in a new terminal:\n  ${manual}`); };
  let terminal = null;
  let code = 0;
  const claude = which("claude", env);
  if (!s.newTerminal) tell("sessions.newTerminal is false");
  else if (!(terminal = (await terminals()).find((t) => t.detect(env)))) tell("No supported terminal found (tmux, Herdr, cmux)");
  else if (!claude) { tell("claude is not on PATH"); terminal = null; }
  else {
    const res = terminal.open({
      cwd: wt, title: `${id}-${task.feature ?? "task"}`, claude, prompt: PROMPT, argv: [claude, ...flags, PROMPT],
      line: [claude, ...flags, PROMPT].map(shq).join(" "),
      closeWhenDone: s.closeWhenDone, env, which: (b) => which(b, env),
      run: (argv) => spawnSync(argv[0], argv.slice(1), { encoding: "utf8", env }),
    });
    if (res.ok) console.log(`${id}: opened in ${terminal.name}${res.note ? ` (${res.note})` : ""}`);
    else { tell(`${terminal.name} could not open it: ${res.error}`); code = 1; }
  }
  register(root, { id, worktree: wt, branch, from, terminal: terminal?.name ?? null, opened: new Date().toISOString() });
  return code;
}

// ids: only these tasks. A session whose worktree was removed (merged and cleaned up) is left out.
function results(root, ids) {
  const dir = path.join(root, REGISTRY);
  let list = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith(".json")).flatMap((n) => {
    try { return [JSON.parse(readFileSync(path.join(dir, n), "utf8"))]; } catch { return []; }
  }) : [];
  list = list.filter((e) => (!ids.length || ids.includes(e.id)) && existsSync(e.worktree))
    .sort((a, b) => (ids.length ? ids.indexOf(a.id) - ids.indexOf(b.id) : a.opened.localeCompare(b.opened)));
  if (!list.length) { console.log("No open sessions from here."); return 0; }
  const g = gitConfig(readConfig(root));
  const done = [];
  for (const e of list) {
    const file = path.join(e.worktree, RESULT);
    if (!existsSync(file)) { console.log(`## ${e.id}: in progress (no ${RESULT} in ${e.worktree} yet)\n`); continue; }
    // land's merge command (git switch <base> && git merge --ff-only) fails in a session folder, where <base> is
    // checked out elsewhere, and for every branch after the first: the merge order below replaces it.
    const report = readFileSync(file, "utf8").trim().split("\n").filter((l) => g.needPR || !/git merge --ff-only/.test(l));
    if (/^\s*Then:\s*$/.test(report.at(-1))) report.pop();
    console.log(`## ${e.id} (${e.worktree})\n\n${report.join("\n")}\n`);
    done.push(e);
  }
  if (!g.needPR && done.length) console.log(mergeOrder(root, g.mergeInto, done).join("\n"));
  return 0;
}

// Commands (4 spaces) run here one after another; a line of 6 spaces is how to go on when the one above stops.
// Safe to run again partway: merged branches are skipped and changes set aside earlier are never overwritten.
function mergeOrder(root, base, done) {
  const out = [`Merge order (run these in ${root}, one after another, not the merge commands of the reports):`];
  let n = 0;
  const step = (text) => out.push(`${++n}. ${text}`);
  const cmd = (c) => out.push(`    ${c}`);
  const ok = (...a) => git(root, ...a).status === 0;
  const push = git(root, "remote").stdout.trim() ? ` && git push origin ${base}` : "";
  const tasks = done.map((e) => {
    const commits = e.from ? Number(git(root, "rev-list", "--count", `${e.from}..${e.branch}`).stdout.trim() || 0) : 1;
    return { e, commits, merged: commits > 0 && ok("merge-base", "--is-ancestor", e.branch, base) };
  });
  for (const t of tasks.filter((x) => x.merged)) out.push(`${t.e.id}: already in ${base}.`);
  const pending = tasks.filter((x) => !x.merged);
  // Uncommitted changes here (TASKS.md with the tasks just written) stop the merge. Saved to a file, not the stash
  // every worktree shares.
  const aside = existsSync(path.join(root, ASIDE));
  const changed = git(root, "diff", "--name-only", "--diff-filter=M", "HEAD").stdout.split("\n").filter(Boolean);
  const files = changed.map(shq).join(" ");
  if (pending.length) {
    if (git(root, "branch", "--show-current").stdout.trim() !== base) { step(`Switch this folder to ${base}:`); cmd(`git switch ${base}`); }
    if (changed.length && !aside) {
      step(`Set aside the changes not committed here (${changed.join(", ")}): they stop the merge.`);
      cmd(`git diff HEAD -- ${files} > ${ASIDE} && git checkout HEAD -- ${files}`);
    } else if (changed.length) {
      out.push(`   ${changed.join(", ")} changed again here after ${ASIDE} was saved: commit or set those aside yourself first.`);
    }
  }
  let moved = false;
  for (const { e, commits } of pending) {
    const wt = shq(e.worktree);
    step(`${e.id} (${e.branch}):`);
    if (!commits) out.push(`   Nothing is committed on it yet: run its commit commands above in ${wt} first.`);
    if (moved || !ok("merge-base", "--is-ancestor", base, e.branch)) {
      out.push(`   ${base} has moved: put the branch on top of it in its folder and verify again.`);
      cmd(`git -C ${wt} rebase ${base}`);
      out.push("   If the rebase stops on TASKS.md (both tasks added a line), keep both sides' lines, then:");
      out.push(`      git -C ${wt} add TASKS.md && git -C ${wt} -c core.editor=true rebase --continue`);
      cmd(`(cd ${wt} && scripts/verify)`);
    }
    cmd(`git merge --ff-only ${shq(e.branch)}${push}`);
    moved = true;
  }
  if (aside || (pending.length && changed.length)) {
    step("Bring back the changes set aside (keep both sides' lines if it reports a conflict), then delete the merged tasks' lines still under Planned in TASKS.md:");
    cmd(`git apply --3way ${ASIDE} && git reset -q && rm ${ASIDE}`);
  }
  return out;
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
  if (cmd === "open") {
    const m = rest.indexOf("--model");
    const model = m >= 0 ? rest[m + 1] : null;
    const ids = m >= 0 ? rest.filter((_, i) => i !== m && i !== m + 1) : rest;
    if (ids.length === 1 && (m < 0 || /^[\w.:[\]-]+$/.test(model ?? ""))) return open(root, ids[0], process.env, model);
  }
  if (cmd === "results") return results(root, rest);
  return fail("usage: pmx-session plan [--json] <task...> | open <task> [--model <id>] | results [task...]  [--root <path>]");
}

// realpath on both sides: reached through a symbolic link, argv[1] keeps the link while import.meta.url does not.
const isMain = () => {
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
};
if (process.argv[1] && isMain()) process.exitCode = await main(process.argv.slice(2));
