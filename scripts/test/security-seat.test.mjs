// security-seat (T-116): in risky work the security perspective leads the second seat, and a model that cannot run code
// never holds the seat that has it.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { gateReasons } from "../lib/auto/gate.mjs";
import { noteCodex, roundModels, roundPlan } from "../lib/auto/review.mjs";
import { PERSPECTIVES, seats } from "../lib/review/lineup.mjs";
import { markCodexFailed } from "../lib/review/subscription.mjs";
import { tempDir } from "./temp-dir.mjs";

const COUNTS = [1, 2, 3, 4, 5];
const STAGES = ["plan", "code"];
const REFUSED = { name: "codex", provider: "codex", refused: "the person chose this" };
const outsideOf = (n) => Array.from({ length: n }, (_, i) => ({ name: `m${i}` }));
const shape = (list) => list.map((s) => `${s.kind}: ${s.perspectives.join(", ")}`);
const places = (list) => list.map((s) => [s.id, s.perspectives]);
const holders = (list) => list.map((s) => [s.id, s.kind]);
const lines = (n) => Array.from({ length: n }, (_, i) => `echo ${i}`).join("\n") + "\n";

// A repository on a feature branch whose task names the risky file, for the plan stage too.
function project() {
  const dir = tempDir("security-seat-");
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  const put = (files) => {
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      writeFileSync(path.join(dir, f), text);
    }
  };
  const commit = (files = {}) => {
    put(files);
    g("add", "-A");
    g("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "x");
    return g("rev-parse", "HEAD").stdout.trim();
  };
  g("init", "-q", "-b", "main");
  commit({
    "workflow.config.json": "{}",
    "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-001 note -> files: scripts/land -> feature: demo -> verify: `x`\n\n## Completed\n",
    "product/features/demo/intent.md": "# demo\n",
    "product/features/demo/acceptance.json": '{"items":[]}\n',
    "scripts/land": "echo land\n",
  });
  g("update-ref", "refs/remotes/origin/main", "HEAD");
  g("switch", "-q", "-c", "feat/demo");
  return { dir, put, commit };
}

// scripts/review without outside models: its record's "Reviewers:" line and seats.
function review(dir, ...args) {
  const env = { ...process.env, XDG_CONFIG_HOME: tempDir("no-answer-") };
  for (const k of Object.keys(env)) if (k.startsWith("PMX_AUTO_")) delete env[k];
  const r = spawnSync(path.join(import.meta.dirname, "..", "review"), args, { cwd: dir, encoding: "utf8", env });
  assert.equal(r.status, 0, r.stderr);
  const rows = [...r.stdout.matchAll(/^\| ([a-z]+-\d) \| ([^|]+) \| ([^|]+) \| [^|]+ \|/gm)];
  return { line: r.stdout.match(/^Reviewers: .*$/m)[0], seats: rows.map(([, id, list, persona]) => ({ id, perspectives: list.split(", "), persona })) };
}

test("security-second: scripts/review gives the second seat of risky work to a security engineer, at both stages", () => {
  const { dir, put } = project();
  put({ "scripts/land": "echo changed\n" });
  for (const stage of STAGES) {
    const { line, seats: got } = review(dir, stage, "demo");
    assert.match(line, /^Reviewers: 2 \(.*range default, risky: scripts\/land\)$/, stage);
    assert.deepEqual(got.map((s) => s.perspectives[0]), ["bugs", "security"], stage);
    assert.equal(got[1].persona, PERSPECTIVES.security.persona, stage);
  }
});

test("security-second: a number the person set stays, and the record says why the work is risky", () => {
  const { dir, put } = project();
  put({ "scripts/land": "echo changed\n" });
  const { line, seats: got } = review(dir, "code", "demo", "--reviewers", "4");
  assert.match(line, /^Reviewers: 4 \(.*range 4 from --reviewers, risky: scripts\/land\)$/);
  assert.equal(got.length, 4);
  assert.equal(got[1].perspectives[0], "security");
});

test("security-second: whatever the count, every perspective has one seat, and ordinary work has the seats it had", () => {
  for (const stage of STAGES) {
    for (const screen of [false, true]) {
      for (const count of COUNTS) {
        const at = `${stage} ${count} ${screen}`;
        const risky = seats({ stage, count, screen, risky: true });
        assert.deepEqual(risky.flatMap((s) => s.perspectives).sort(), Object.keys(PERSPECTIVES).filter((p) => p !== "screen" || screen).sort(), at);
        assert.equal(risky.length, count, at);
        assert.equal(risky[0].lead, "bugs", at);
        if (count === 1) continue;
        assert.equal(risky[1].lead, "security", at);
        assert.equal(seats({ stage, count, screen })[1].lead, "fresh", at);
      }
    }
  }
});

test("claude-holds-security: no outside model gets the seat with security, and one still gets a seat", () => {
  for (const stage of STAGES) {
    for (const count of COUNTS) {
      for (const external of [outsideOf(1), outsideOf(6)]) {
        const at = `${stage} ${count}, ${external.length} outside`;
        const got = seats({ stage, count, external, risky: true });
        assert.equal(got.find((s) => s.perspectives.includes("security")).kind, "claude", at);
        if (stage === "code") assert.equal(got[0].kind, "claude", at);
        if (count > 1) assert.ok(got.some((s) => s.kind === "external"), at);
      }
    }
  }
  assert.deepEqual(shape(seats({ stage: "code", count: 3, external: outsideOf(1), risky: true })), ["claude: bugs, goal", "claude: security, structure", "external: fresh, tests"]);
  assert.deepEqual(shape(seats({ stage: "code", count: 3, external: outsideOf(1) })), ["claude: bugs, structure", "external: fresh, security", "claude: goal, tests"], "ordinary work as before");
});

test("claude-holds-security: a code review with two seats keeps the outside model's seat, but not for a Codex the person left out", () => {
  const two = (external) => shape(seats({ stage: "code", count: 2, external, risky: true }));
  assert.deepEqual(two(outsideOf(1)), ["claude: bugs, goal, security", "external: fresh, structure, tests"]);
  assert.deepEqual(two([REFUSED]), ["claude: bugs, fresh, structure", "claude: security, goal, tests"]);
});

// The runner's rounds of one task, in a run whose person said yes to Codex.
function rounds(p) {
  const run = { reviewers: "default", codex: "yes" };
  const task = {};
  const runDir = tempDir("security-run-");
  const next = (head) => roundPlan({ wt: p.dir, head, run, task, external: roundModels(run, task, [], runDir) });
  return { runDir, next, answered: (plan) => noteCodex(run, task, plan.seats, runDir) };
}

test("same-in-runner: the runner gives a risky change the seats scripts/review gives it", () => {
  for (const [n, count] of [[30, 2], [900, 3]]) {
    const p = project();
    p.put({ "scripts/land": lines(n) });
    const { seats: want } = review(p.dir, "code", "demo");
    const got = roundPlan({ wt: p.dir, head: p.commit(), run: { reviewers: "default" }, task: {} }).seats;
    assert.equal(got.length, count);
    assert.equal(got[1].perspective, "security");
    assert.deepEqual(places(got), places(want));
  }
});

test("same-in-runner: a commit keeps its seats in every round, and security leads from the next commit on", () => {
  const p = project();
  const { next, answered } = rounds(p);
  const first = p.commit({ "scripts/land": lines(30) });
  const one = next(first);
  assert.deepEqual(holders(one.seats), [["bugs-1", "claude"], ["fresh-2", "external"]]);
  answered(one);
  const again = next(first);
  assert.deepEqual(places(again.seats), places(one.seats));
  assert.deepEqual(again.seats.map((s) => s.kind), ["claude", "claude"]);
  // The second seat answered in both rounds on this commit, the bugs seat in none.
  const reviews = [one, again].map((plan, i) => ({ reviewer: "x", seat: plan.seats[1].id, sha: first, ok: true, round: i + 1, findings: [], resolved: [] }));
  assert.match(gateReasons({ head: first, need: again.need, reviews }).join(), /1 reviewer\(s\) on the head commit, 2 needed/);

  const second = p.commit({ "scripts/land": lines(40) });
  assert.deepEqual(holders(next(second).seats), [["bugs-1", "claude"], ["security-2", "claude"]]);
  assert.deepEqual(places(next(first).seats), places(one.seats), "back on the first commit");
});

test("same-in-runner: when Codex failed earlier in the run, security leads from the first commit", () => {
  const p = project();
  const { runDir, next } = rounds(p);
  markCodexFailed(runDir, "usage limit");
  assert.deepEqual(holders(next(p.commit({ "scripts/land": lines(30) })).seats), [["bugs-1", "claude"], ["security-2", "claude"]]);
});
