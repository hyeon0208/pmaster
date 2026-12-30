// split-work, stage 1 (T-105): scripts/pmx-session plan shows the pieces of a large change with their files, what runs
// at the same time and the merge order; prs lists the open pull requests in that order. gh is a stand-in on PATH that
// answers like the real one: only the asked state, base and --json fields.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (f) => readFileSync(path.join(repo, f), "utf8");

const TASKS = `# Tasks

## Planned

- [ ] T-016 [infra] Orders infra -> depends: T-011 -> files: infra/ -> verify: x -> feature: orders-infra -> commit: c
- [ ] T-011 [frontend] Orders screen -> depends: T-010 -> files: frontend/src/orders/ -> verify: x -> feature: orders-ui -> commit: c
- [ ] T-010 [backend] Orders API -> files: backend/orders/, docs/orders.md -> verify: x -> feature: orders-api -> commit: c
- [ ] T-012 [frontend] Profile screen -> files: frontend/src/profile/ -> verify: x -> feature: profile -> commit: c
- [ ] T-013 [frontend] Shared button -> files: frontend/src/ -> verify: x -> feature: button -> commit: c

## In Progress

## Completed
`;

const GH = `#!${process.execPath}
const fs = require("fs");
const args = process.argv.slice(2);
const at = (flag) => args[args.indexOf(flag) + 1];
if (process.env.FAKE_GH_ERROR) { console.error(process.env.FAKE_GH_ERROR); process.exit(4); }
if (args[0] !== "pr" || args[1] !== "list" || !args.includes("--json")) { console.error("unexpected gh " + args.join(" ")); process.exit(1); }
const state = args.includes("--state") ? at("--state") : "open";
const rows = JSON.parse(fs.readFileSync(process.env.FAKE_GH_PRS, "utf8"))
  .filter((p) => p.state === state.toUpperCase() && (!args.includes("--base") || p.baseRefName === at("--base")))
  .slice(0, args.includes("--limit") ? Number(at("--limit")) : 30);
console.log(JSON.stringify(rows.map((p) => Object.fromEntries(at("--json").split(",").map((k) => {
  if (!(k in p)) { console.error("Unknown JSON field: " + k); process.exit(1); }
  return [k, p[k]];
})))));
`;

const check = (name, conclusion, status = "COMPLETED") => ({ __typename: "CheckRun", name, status, conclusion });
let number = 10;
const pr = (headRefName, more = {}) => {
  number += 1;
  return {
    number, headRefName, baseRefName: "main", state: "OPEN", title: `change of ${headRefName}`, url: `https://github.com/o/r/pull/${number}`,
    isCrossRepository: false, isDraft: false, mergeable: "MERGEABLE", additions: 120, deletions: 4, changedFiles: 3,
    statusCheckRollup: [check("Verify", "SUCCESS")], ...more,
  };
};

function project({ prs = [], config = {}, tasks = TASKS } = {}) {
  const base = tempDir("split-work-");
  const root = path.join(base, "app");
  const bin = path.join(base, "bin");
  mkdirSync(root);
  mkdirSync(bin);
  writeFileSync(path.join(bin, "gh"), GH);
  chmodSync(path.join(bin, "gh"), 0o755);
  writeFileSync(path.join(root, "TASKS.md"), tasks);
  writeFileSync(path.join(root, "workflow.config.json"), JSON.stringify(config));
  writeFileSync(path.join(base, "prs.json"), JSON.stringify(prs));
  assert.equal(spawnSync("git", ["init", "-q", "-b", "main"], { cwd: root }).status, 0);
  const env = { ...process.env, PATH: `${bin}:${path.dirname(process.execPath)}:/usr/bin:/bin`, FAKE_GH_PRS: path.join(base, "prs.json") };
  return (args, extra = {}) => spawnSync(path.join(repo, "scripts", "pmx-session"), args, { cwd: root, env: { ...env, ...extra }, encoding: "utf8" });
}

function ok(r) {
  assert.equal(r.status, 0, r.stderr + r.stdout);
  return r.stdout;
}
// The numbered entries of a list, each with the indented lines under it.
const entries = (text) => text.split(/^(?=\s*\d+\. )/m).slice(1).map((e) => e.split(/\n(?=\S)/)[0]);
const idOf = (e) => e.match(/^\s*\d+\. (T-\d+)/)?.[1];
const order = (text) => entries(text).map(idOf);
const entry = (text, id) => entries(text).find((e) => idOf(e) === id);

test("split-plan: each piece with its files, what runs together, and the merge order with the reason", () => {
  const text = ok(project()(["plan", "T-011", "T-010", "T-012", "T-013"]));
  assert.match(text, /^Round 1 \(parallel, 2 worktrees\): T-010, T-012$/m);
  assert.deepEqual(order(text), ["T-010", "T-012", "T-011", "T-013"]);
  assert.match(entry(text, "T-010"), /Orders API/);
  assert.match(entry(text, "T-010"), /backend\/orders, docs\/orders\.md/);
  assert.match(entry(text, "T-010"), /may go first/);
  assert.match(entry(text, "T-011"), /after T-010 \(depends: T-011 needs T-010\)/);
  assert.match(entry(text, "T-013"), /after T-012 \(files: frontend\/src\/profile and frontend\/src overlap\)/);
});

test("split-plan: pieces that wait for a task outside the list come last, in depends order", () => {
  const run = project();
  const text = ok(run(["plan", "T-016", "T-011", "T-012"]));
  assert.deepEqual(order(text), ["T-012", "T-011", "T-016"]);
  assert.match(entry(text, "T-011"), /waits for T-010/);
  const json = JSON.parse(ok(run(["plan", "--json", "T-016", "T-011", "T-012"])));
  assert.deepEqual(json.order.map((o) => o.id), ["T-012", "T-011", "T-016"]);
});

test("split-one-by-one: with git.autoMerge on, plan says one after another and why", () => {
  const on = ok(project({ config: { git: { autoMerge: true } } })(["plan", "T-010", "T-012"]));
  assert.doesNotMatch(on, /worktrees/);
  assert.match(on, /git\.autoMerge is on.*one after another.*\/pmx-auto/);
  const off = ok(project({ config: { git: { autoMerge: false } } })(["plan", "T-010", "T-012"]));
  assert.match(off, /parallel, 2 worktrees/);
  assert.doesNotMatch(off, /autoMerge/);
});

test("split-skills: pmx-plan cuts a large change, pmx-run shows the split, asks, and lists the pull requests", () => {
  const plan = read(".claude/skills/pmx-plan/SKILL.md");
  assert.match(plan, /merged alone without breaking/);
  assert.match(plan, /product\/features\/<slug>-<piece>\//);
  assert.match(plan, /autonomous work the leader does not split/i);
  const split = read(".claude/skills/pmx-run/SKILL.md").split(/^## /m).find((s) => s.startsWith("Split work"));
  assert.match(split, /Only a clear yes to parallel opens sessions/);
  assert.match(split, /any other answer[^.]*one after another/);
  assert.match(split, /not an approval to merge/);
  assert.match(split, /git\.autoMerge.*one after another.*\/pmx-auto <tasks>/);
  assert.match(split, /scripts\/pmx-session prs/);
});

test("pr-order: open pull requests in merge order, with link, what changes and why, without any opened session", () => {
  const prs = [
    pr("feat/T-011-orders-ui", { title: "feat(fe): orders screen" }), pr("auto/20261224-010101/T-012"),
    pr("feat/T-010-orders-api", { title: "feat(be): orders API" }), pr("feat/T-013-button", { baseRefName: "dev" }),
  ];
  const text = ok(project({ prs })(["prs"]));
  assert.deepEqual(order(text), ["T-010", "T-012", "T-011"], "a pull request to another branch is not in the list");
  assert.ok(entry(text, "T-010").includes(prs[2].url));
  assert.match(entry(text, "T-010"), /feat\(be\): orders API \(3 files, \+120 -4\)/);
  assert.match(entry(text, "T-010"), /may go first/);
  assert.match(entry(text, "T-011"), /after T-010 \(depends: T-011 needs T-010\)/);
});

test("pr-order: a merged pull request no longer holds the next one back, an open one does whatever TASKS.md says", () => {
  const screen = pr("feat/T-011-orders-ui");
  const merged = ok(project({ prs: [screen, pr("feat/T-010-orders-api", { state: "MERGED" })] })(["prs"]));
  assert.deepEqual(order(merged), ["T-011"]);
  assert.match(entry(merged, "T-011"), /may go first/);
  assert.match(entry(ok(project({ prs: [screen] })(["prs"])), "T-011"), /waits for T-010/);
  const open = project({ prs: [screen, pr("feat/T-010-orders-api")], tasks: TASKS.replace("- [ ] T-010", "- [x] T-010") });
  assert.deepEqual(order(ok(open(["prs"]))), ["T-010", "T-011"]);
  assert.match(entry(ok(open(["prs", "T-011"])), "T-011"), /waits for T-010/, "not asked for, and not merged");
});

test("pr-order: asked for some tasks, only those are listed, also one without a pull request", () => {
  const run = project({ prs: [pr("feat/T-010-orders-api"), pr("feat/T-012-profile")] });
  const text = ok(run(["prs", "T-011", "T-010"]));
  assert.deepEqual(order(text), ["T-010", "T-011"]);
  assert.match(entry(text, "T-011"), /no open pull request/);
  const unknown = run(["prs", "T-099"]);
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /not in TASKS\.md: T-099/);
  assert.match(ok(project()(["prs"])), /No open pull request/);
  const landed = ok(project({ prs: [pr("feat/T-010-orders-api", { state: "MERGED" }), pr("feat/T-011-orders-ui")] })(["prs", "T-010", "T-011"]));
  assert.deepEqual(order(landed), ["T-011"]);
  assert.match(landed, /^Merged[^\n]*: T-010$/m, "a merged task is named, not listed");
});

test("pr-checks: passed, failed by name, still running or none, and a draft or a conflict", () => {
  const status = (context, state) => ({ __typename: "StatusContext", context, state });
  const line = (more) => entry(ok(project({ prs: [pr("feat/T-010-orders-api", more)] })(["prs"])), "T-010").match(/Checks: .*/)[0];
  assert.match(line({ statusCheckRollup: [check("Verify", "SUCCESS"), check("Docs", "SKIPPED"), status("ci/other", "SUCCESS")] }), /passed/);
  const failed = line({ statusCheckRollup: [check("Verify", "FAILURE"), check("Lint", "", "IN_PROGRESS"), status("ci/other", "ERROR"), check("Docs", "SUCCESS")] });
  assert.match(failed, /failed \(Verify, ci\/other\)/);
  assert.match(line({ statusCheckRollup: [{ ...check("Verify", "FAILURE"), startedAt: "2026-12-30T01:00:00Z" }, { ...check("Verify", "SUCCESS"), startedAt: "2026-12-30T02:00:00Z" }] }), /failed \(Verify\)/, "passing on a rerun does not hide the failure");
  const going = line({ statusCheckRollup: [check("Verify", "SUCCESS"), check("Lint", "", "QUEUED"), status("ci/other", "PENDING")] });
  assert.match(going, /running/);
  assert.doesNotMatch(going, /passed|failed/);
  const none = line({ statusCheckRollup: [] });
  assert.match(none, /none/);
  assert.doesNotMatch(none, /passed/);
  assert.match(line({ isDraft: true }), /draft/);
  assert.match(line({ mergeable: "CONFLICTING" }), /conflicts with main/);
  assert.doesNotMatch(line({}), /draft|conflict/);
});

test("pr-outside: a fork's pull request and one without a known task stay out of the order and are named", () => {
  const fork = pr("feat/T-010-orders-api", { isCrossRepository: true });
  const lost = pr("feat/T-099-lost");
  const plain = pr("fix-typo");
  const mergedFork = pr("feat/T-012-profile", { isCrossRepository: true, state: "MERGED" });
  const text = ok(project({ prs: [fork, lost, plain, mergedFork, pr("feat/T-011-orders-ui")] })(["prs"]));
  assert.deepEqual(order(text), ["T-011"]);
  assert.match(entry(text, "T-011"), /waits for T-010/);
  const left = text.split("\n").find((l) => l.startsWith("Not listed:"));
  assert.match(left, new RegExp(`#${fork.number} \\([^)]*fork`));
  assert.match(left, new RegExp(`#${lost.number} \\(T-099 [^)]*TASKS\\.md`));
  assert.match(left, new RegExp(`#${plain.number} \\([^)]*no task`));
  assert.ok(!text.includes(fork.url));
  const none = ok(project({ prs: [mergedFork] })(["prs", "T-012"]));
  assert.match(entry(none, "T-012"), /no open pull request/, "a fork's merged branch does not finish the task");
});

test("pr-outside: a title cannot add lines to the list, and a failing gh is an error with its reason", () => {
  const text = ok(project({ prs: [pr("feat/T-010-orders-api", { title: "x\n2. T-012 fake: https://evil.example" })] })(["prs"]));
  assert.deepEqual(order(text), ["T-010"]);
  const r = project()(["prs"], { FAKE_GH_ERROR: "To get started with GitHub CLI, please run: gh auth login" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /gh auth login/);
});

test("results: where work goes through pull requests, it points to their list in merge order", () => {
  const root = tempDir("split-results-");
  const put = (f, text) => { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); writeFileSync(path.join(root, f), text); };
  put("TASKS.md", TASKS);
  put("workflow.config.json", JSON.stringify({ git: { needPR: true } }));
  put("session/.pmaster/session-result.md", "https://github.com/o/r/pull/12\n");
  put(".pmaster/sessions/T-010.json", JSON.stringify({ id: "T-010", worktree: path.join(root, "session"), branch: "feat/T-010-orders-api", opened: "2026-12-24T00:00:00.000Z" }));
  const r = spawnSync(path.join(repo, "scripts", "pmx-session"), ["results", "--root", root], { encoding: "utf8" });
  assert.match(ok(r), /scripts\/pmx-session prs T-010$/m);
});
