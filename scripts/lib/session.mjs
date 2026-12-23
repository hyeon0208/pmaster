#!/usr/bin/env node
// Parallel sessions (parallel-sessions). scripts/pmx-session:
//   plan [--json] <task...>  rounds of tasks that may run at the same time, and the order to merge them in, with why
//   open <task>              worktree + branch from git.mergeInto, handoff file, claude in a new terminal session
//   results                  the commit commands every opened session left, gathered in one place, and the merge
//                            order that works from this folder
//   prs [task...]            the open pull requests of the tasks in TASKS.md, in the order to merge them (asks gh)
// A terminal is one file in ./terminals/ (name, order, detect(env), open(ctx)); unknown terminals get the command.
// claude starts with one argument, a short prompt pointing at the handoff file: the person's permission settings
// apply as they are.
import { spawnSync } from "node:child_process";
import { accessSync, constants, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gitConfig } from "./git-config.mjs";
import { clip, dependsOrder, readTaskLines } from "./task-records.mjs";
import { resolveBase } from "./verify/git.mjs";

// Bookkeeping every task touches; land stages only its own TASKS.md line. Not counted as overlap.
const SHARED = new Set(["TASKS.md", "CHANGELOG.md"]);
const HANDOFF = ".pmaster/handoff.md";
const RESULT = ".pmaster/session-result.md";
// One file per task: opens run at the same time never rewrite each other's record.
const REGISTRY = ".pmaster/sessions";
const ASIDE = ".pmaster/before-merge.patch";
// Claude Code's Bash tool ends a command after 10 minutes at most: the install has to end, and the session open, before.
const INSTALL_SEC = 8 * 60;
export const PROMPT = `Read ${HANDOFF} first and do the task it describes.`;

// A plain relative folder or file. Anything else (a glob, a space-separated list, ".", an absolute path) is
// treated as overlapping every task, so a bad files field never lets work run in parallel.
const PLAIN = /^(?!\.\.?(\/|$))[\w.@+-]+(\/[\w.@+-]+)*$/;

export function readTasks(root) {
  return new Map(readTaskLines(root).filter((t) => t.id).map((t) => [t.id, { ...t, done: t.checked || t.section === "Completed" }]));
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
  return { rounds, apart, blocked, order: mergeSteps(tasks, { rounds, apart, blocked }) };
}

// The order to merge in, and why each task has its place. One that waits for a task outside the list comes last.
function mergeSteps(tasks, { rounds, apart, blocked }) {
  const waits = new Map(blocked.map((b) => [b.id, b.waits]));
  const ids = [...rounds.flat(), ...dependsOrder([...waits.keys()].map((id) => tasks.get(id)), waits).map((t) => t.id)];
  return ids.map((id, i) => {
    const why = waits.has(id) ? [`waits for ${waits.get(id).join(", ")} (not done and not in this list)`] : [];
    for (const other of ids.slice(0, i)) for (const x of apart) if ([x.a, x.b].includes(id) && [x.a, x.b].includes(other)) why.push(`after ${other} (${x.why})`);
    return { id, why: why.join("; ") || "needs none of the others, may go first" };
  });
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

function handoff(wt, task, branch, base, stack, installed) {
  const docs = ["AGENTS.md", ...task.areas.map((a) => `${a}/AGENTS.md`)];
  if (task.feature) for (const f of ["intent.md", "acceptance.json", "implementation.md", "progress.md"]) docs.push(`product/features/${task.feature}/${f}`);
  // The reference guides of this project's stack (AGENTS.md "Reference Code").
  for (const area of ["backend", "frontend"]) if (task.areas.includes(area) && stack?.[area]) docs.push(`docs/reference-code/${area}/${stack[area]}/`);
  return `# Handoff: ${task.id}

- Task (TASKS.md line): ${task.line}
- Folder: ${wt} (branch ${branch}, from ${base}). Work only here.
- Read first: ${docs.filter((d) => existsSync(path.join(wt, d))).join(", ")}
${installed ? "" : "- The dependency install failed here. Run `scripts/worktree-deps .` (Bash timeout 600000) before any check.\n"}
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
  const { mergeInto } = gitConfig(cfg);
  const { base, ref } = resolveBase(root, mergeInto);
  if (!base) return fail(`no base branch found (${mergeInto}, here or on origin)`);
  const s = sessionsConfig(cfg);
  const branch = `feat/${id}${task.feature ? `-${task.feature}` : ""}`;
  const wt = path.join(path.dirname(root), `${path.basename(root)}-${id}`);
  if (existsSync(wt)) return fail(`${wt} already exists`);
  const from = git(root, "rev-parse", ref).stdout.trim();
  const add = git(root, "worktree", "add", "-q", "--no-track", "-b", branch, wt, from);
  if (add.status !== 0) return fail(`git worktree add failed: ${add.stderr.trim()}`);
  console.log(`${id}: worktree ${wt} (branch ${branch}, from ${base})`);
  const deps = path.join(wt, "scripts", "worktree-deps");
  let installed = true;
  if (existsSync(deps)) {
    console.log(`Preparing node_modules there (up to ${INSTALL_SEC / 60} minutes) …`);
    const r = spawnSync(deps, [wt], { encoding: "utf8", env: { ...env, PMX_DEPS_LIMIT_SEC: env.PMX_DEPS_LIMIT_SEC || String(INSTALL_SEC) }, maxBuffer: 64 * 1024 * 1024 });
    installed = r.status === 0;
    if (!installed) console.log(`note: scripts/worktree-deps failed; run it before scripts/verify there:\n${r.stdout}${r.stderr}`);
  }
  const moved = movePlan(root, wt, task.feature);
  if (moved) console.log(moved);
  mkdirSync(path.join(wt, ".pmaster"), { recursive: true });
  writeFileSync(path.join(wt, HANDOFF), handoff(wt, task, branch, base, cfg.stack, installed));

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
  if (g.needPR && done.length) console.log(`The pull requests in merge order: scripts/pmx-session prs ${done.map((e) => e.id).join(" ")}`);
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

// With git.autoMerge on, the guard refuses an open by the AI: the rounds only say what is separate.
function printPlan(p, tasks, autoMerge) {
  const together = (n) => (autoMerge ? " (separate work)" : ` (parallel, ${n} worktrees)`);
  p.rounds.forEach((r, i) => console.log(`Round ${i + 1}${r.length > 1 ? together(r.length) : ""}: ${r.join(", ")}`));
  if (p.blocked.length) console.log(`Waiting: ${p.blocked.map((b) => b.id).join(", ")}`);
  if (autoMerge) console.log("git.autoMerge is on, so the AI opens no sessions here: do these one after another, in the merge order.");
  console.log("Merge order:");
  p.order.forEach(({ id, why }, i) => console.log(`  ${i + 1}. ${id} ${tasks.get(id).title}: ${why}\n     files: ${tasks.get(id).files.join(", ") || "none named"}`));
}

// The task a branch is for: the first task number in its name (feat/T-010-orders, auto/<run>/T-010).
const taskOf = (branch) => branch.match(/(?:^|[/_-])(T-\d+)(?!\w)/)?.[1] ?? null;

function pullRequests(root, base, state, fields = []) {
  const r = spawnSync("gh", ["pr", "list", "--base", base, "--state", state, "--limit", "100", "--json", ["headRefName", "isCrossRepository", ...fields].join(",")], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`gh pr list failed: ${r.error?.message ?? r.stderr.trim()}`);
  return JSON.parse(r.stdout).map((pr) => ({ ...pr, task: taskOf(pr.headRefName) }));
}

// GitHub's check runs (status, conclusion) and commit statuses (state) in a few words. A failure counts at once.
function checksText(rollup) {
  const all = (rollup ?? []).map((c) => ({ name: clip(c.name ?? c.context, 60), state: c.status && c.status !== "COMPLETED" ? "PENDING" : c.conclusion || c.state }));
  const going = all.filter((c) => ["PENDING", "EXPECTED"].includes(c.state));
  const failed = all.filter((c) => !going.includes(c) && !["SUCCESS", "SKIPPED", "NEUTRAL"].includes(c.state));
  if (failed.length) return `failed (${failed.map((c) => c.name).join(", ")})`;
  if (going.length) return `running (${going.length} of ${all.length} not finished)`;
  return all.length ? `passed (${all.length})` : "none reported";
}

// Only GitHub knows what is merged: TASKS.md here may be older than the last merge. Anyone can name a branch of a fork
// after a task, so a fork's pull request never gets a place in the order.
function prs(root, tasks, asked) {
  const { mergeInto } = gitConfig(readConfig(root));
  const open = pullRequests(root, mergeInto, "open", ["number", "title", "url", "isDraft", "mergeable", "additions", "deletions", "changedFiles", "statusCheckRollup"]);
  const merged = new Set(pullRequests(root, mergeInto, "merged").filter((pr) => !pr.isCrossRepository).map((pr) => pr.task));
  const listed = open.filter((pr) => !pr.isCrossRepository && tasks.has(pr.task));
  const of = (id) => listed.filter((pr) => pr.task === id);
  const now = new Map([...tasks].map(([id, t]) => [id, { ...t, done: !of(id).length && (t.done || merged.has(id)) }]));
  const ids = asked.length ? asked.filter((id) => !now.get(id).done) : [...now.keys()].filter((id) => of(id).length);
  const landed = asked.filter((id) => !ids.includes(id));
  if (landed.length) console.log(`Merged, or Completed in TASKS.md with no open pull request: ${landed.join(", ")}`);
  console.log(ids.length ? `Pull requests to ${mergeInto}, in the order to merge them:` : `No open pull request to ${mergeInto} is for ${asked.length ? "these tasks" : "a task in TASKS.md (a branch names its task, such as feat/T-010-orders)"}.`);
  plan(now, ids).order.forEach(({ id, why }, i) => {
    console.log(`${i + 1}. ${id} ${now.get(id).title}${of(id).length ? "" : ": no open pull request yet"}`);
    for (const pr of of(id)) {
      console.log(`   ${pr.url}\n   Changes: ${clip(pr.title)} (${pr.changedFiles} files, +${pr.additions} -${pr.deletions})`);
      console.log(`   Checks: ${checksText(pr.statusCheckRollup)}${pr.isDraft ? "; a draft, not ready to merge" : ""}${pr.mergeable === "CONFLICTING" ? `; conflicts with ${mergeInto}` : ""}`);
    }
    console.log(`   Why here: ${why}`);
  });
  const left = open.filter((pr) => !listed.includes(pr) && (!asked.length || asked.includes(pr.task)))
    .map((pr) => `#${pr.number} (${pr.isCrossRepository ? "from a fork" : pr.task ? `${pr.task} is not in TASKS.md` : "its branch names no task"})`);
  if (left.length) console.log(`Not listed: ${left.join(", ")}`);
  return 0;
}

async function main(argv) {
  const rootAt = argv.indexOf("--root");
  const cwd = rootAt >= 0 ? path.resolve(argv[rootAt + 1]) : process.cwd();
  const args = rootAt >= 0 ? argv.filter((_, i) => i !== rootAt && i !== rootAt + 1) : argv;
  const top = git(cwd, "rev-parse", "--show-toplevel");
  const root = top.status === 0 ? top.stdout.trim() : cwd;
  const [cmd, ...rest] = args;
  if (cmd === "plan" || cmd === "prs") {
    const json = cmd === "plan" && rest.includes("--json");
    const ids = rest.filter((a) => !json || a !== "--json");
    const tasks = readTasks(root);
    const unknown = ids.filter((id) => !tasks.has(id));
    if (unknown.length) return fail(`not in TASKS.md: ${unknown.join(", ")}`);
    if (cmd === "prs") {
      try { return prs(root, tasks, ids); } catch (e) { return fail(e.message); }
    }
    if (!ids.length) return fail("usage: pmx-session plan [--json] <task...>");
    const p = plan(tasks, ids);
    if (json) console.log(JSON.stringify(p));
    else printPlan(p, tasks, gitConfig(readConfig(root)).autoMerge);
    return 0;
  }
  if (cmd === "open") {
    const m = rest.indexOf("--model");
    const model = m >= 0 ? rest[m + 1] : null;
    const ids = m >= 0 ? rest.filter((_, i) => i !== m && i !== m + 1) : rest;
    if (ids.length === 1 && (m < 0 || /^[\w.:[\]-]+$/.test(model ?? ""))) return open(root, ids[0], process.env, model);
  }
  if (cmd === "results") return results(root, rest);
  return fail("usage: pmx-session plan [--json] <task...> | open <task> [--model <id>] | results [task...] | prs [task...]  [--root <path>]");
}

// realpath on both sides: reached through a symbolic link, argv[1] keeps the link while import.meta.url does not.
const isMain = () => {
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
};
if (process.argv[1] && isMain()) process.exitCode = await main(process.argv.slice(2));
