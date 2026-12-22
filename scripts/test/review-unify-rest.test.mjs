// review-unify-rest (T-026): what the review-unify (T-006) review left after T-019, issue #29.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { gateReasons } from "../lib/auto/gate.mjs";
import { leaderPrompt, rangeProblem, roundFacts, runFromApproval } from "../lib/auto/main.mjs";
import { roundPlan } from "../lib/auto/review.mjs";
import { paths, readJson, stateDir, writeJson } from "../lib/auto/state.mjs";
import { perspectiveText, seats } from "../lib/review/lineup.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const script = path.join(repo, "scripts", "review");
const TASKS = "# Tasks\n\n## In Progress\n\n- [ ] T-001 note -> feature: demo -> verify: `x`\n\n## Completed\n";

// The same in CI and inside an autonomous session: no inherited PMX_AUTO_* and no outside keys.
function env(extra = {}) {
  const e = { ...process.env, GEMINI_API_KEY: "", OPENROUTER_API_KEY: "", GROQ_API_KEY: "" };
  for (const k of Object.keys(e)) if (k.startsWith("PMX_AUTO_")) delete e[k];
  return { ...e, ...extra };
}

const put = (dir, f, t) => {
  mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
  writeFileSync(path.join(dir, f), t);
};

function commit(g, msg) {
  g("add", "-A");
  g("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", msg);
  return g("rev-parse", "HEAD").stdout.trim();
}

// A repository whose main (and origin/main) holds the files, on a feature branch.
function project(config = {}, files = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), "review-rest-"));
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  const all = {
    "workflow.config.json": JSON.stringify(config, null, 2),
    "TASKS.md": TASKS,
    "product/features/demo/intent.md": "# demo\n",
    "product/features/demo/acceptance.json": '{"items":[]}\n',
    "product/features/demo/progress.md": "# demo\n",
    "src/app.js": "export const a = 1;\n",
    ...files,
  };
  for (const [p, t] of Object.entries(all)) put(dir, p, t);
  commit(g, "init");
  g("update-ref", "refs/remotes/origin/main", "HEAD");
  g("switch", "-q", "-c", "feat/demo");
  return { dir, g };
}

function review(dir, args, e = env()) {
  return new Promise((resolve) => {
    const child = spawn(script, args, { cwd: dir, env: e });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.on("close", (code) => resolve({ code, out, err }));
  });
}

const reviewersLine = (out) => out.match(/^Reviewers: (\d+) \(size (\w+)/m)?.slice(1);

test("leader-plan-review: the leader runs the plan review with the approved range; scripts/review in the run uses that range", async () => {
  const text = leaderPrompt({ id: "T-1", title: "x" }, { words: "T-1 검토 2-4", reviewers: "2-4" }, "auto/x");
  assert.match(text, /2-4/);
  assert.match(text, /plan stage/i);
  assert.match(text, /code stage of pmx-review/i);
  assert.doesNotMatch(text, /Skip pmx-review,/);
  // The range comes from the approval, not from the quoted words.
  const other = leaderPrompt({ id: "T-1", title: "x" }, { words: "T-1", reviewers: "3-5", lang: "ko" }, "auto/x");
  assert.match(other, /approved the range 3-5/);
  assert.match(other, /reviewers: 3-5 \(by 자율 작업/);

  const { dir } = project();
  const home = mkdtempSync(path.join(tmpdir(), "auto-home-"));
  writeJson(paths(stateDir(dir, { PMX_AUTO_HOME: home })).run, { id: "20261217-000000", status: "running", reviewers: "2-4" });
  // In the run: the approved range wins over --reviewers and progress.md.
  put(dir, "product/features/demo/progress.md", "- 2026-12-17 reviewers: 1 (by 자율 작업)\n");
  let r = await review(dir, ["plan", "demo", "--size", "tiny", "--reviewers", "1"], env({ PMX_AUTO_HOME: home, PMX_AUTO_RUN: "20261217-000000" }));
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /^Reviewers: 2 \(size tiny, range 2-4 from /m);
  // Another run's session (or none): the usual order, --reviewers first.
  r = await review(dir, ["plan", "demo", "--size", "tiny", "--reviewers", "1"], env({ PMX_AUTO_HOME: home, PMX_AUTO_RUN: "20261217-999999" }));
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /^Reviewers: 1 \(size tiny, range 1 from --reviewers\)/m);
});

test("missing-range-stops: no approved range stops at the start and starts no reviewer in a round", () => {
  assert.match(rangeProblem({ id: "r" }) ?? "", /\/pmx-auto/);
  assert.match(rangeProblem({ id: "r", reviewers: "0-9" }) ?? "", /\/pmx-auto/);
  assert.equal(rangeProblem({ id: "r", reviewers: "2-4" }), null);
  assert.equal(rangeProblem({ id: "r", reviewers: "3" }), null);

  const { dir, g } = project();
  put(dir, "src/app.js", "export const a = 2;\n");
  const head = commit(g, "change");
  const task = { id: "T-1" };
  const plan = roundPlan({ wt: dir, head, run: { id: "r" }, task });
  assert.equal(plan.seats.length, 0);
  assert.match(plan.stop ?? "", /\/pmx-auto/);
  assert.equal(plan.need, undefined);
});

test("runner-size-shared: the runner and scripts/review give the same change the same size", async () => {
  // Code: one file, a few lines, plus the task's records.
  {
    const { dir, g } = project();
    put(dir, "src/app.js", "export const a = 2;\nexport const b = 3;\n");
    put(dir, "product/features/demo/progress.md", "# demo\n- 2026-12-17 a line\n- 2026-12-17 another\n");
    put(dir, "product/features/demo/acceptance.json", '{"items":[{"id":"a","verify":"true"}]}\n');
    put(dir, "TASKS.md", `${TASKS}\n- [x] T-000 done -> verify: \`x\`\n`);
    const head = commit(g, "change");
    const plan = roundPlan({ wt: dir, head, run: { reviewers: "1-5" }, task: {} });
    const r = await review(dir, ["code", "demo", "--reviewers", "1-5"]);
    assert.equal(r.code, 0, r.err);
    assert.deepEqual(reviewersLine(r.out), ["1", "tiny"]);
    assert.equal(plan.need, 1, "the runner leaves the records out too");
  }
  // A renamed screen file: both paths count, and the screen perspective is there.
  {
    const { dir, g } = project({}, { "ui/a.css": "a { color: red; }\n" });
    renameSync(path.join(dir, "ui/a.css"), path.join(dir, "ui/b.css"));
    const head = commit(g, "rename");
    const plan = roundPlan({ wt: dir, head, run: { reviewers: "1-5" }, task: {} });
    const r = await review(dir, ["code", "demo", "--reviewers", "1-5"]);
    assert.equal(r.code, 0, r.err);
    assert.deepEqual(reviewersLine(r.out), ["2", "small"]);
    assert.equal(plan.need, 2);
    assert.ok(plan.seats.some((s) => s.perspectives.includes("screen")), "the runner sees the renamed screen file");
    assert.match(r.out, /\| [^|]*screen[^|]* \|/);
  }
});

test("range-wiring: the approved range reaches the run, the round's count and seats, the next round, and the gate", () => {
  const run = runFromApproval({ by: "person", words: "w 검토 2-4", reviewers: "2-4", tasks: [{ id: "T-1", title: "a" }, { title: "b" }] });
  assert.equal(run.reviewers, "2-4");
  assert.deepEqual(run.tasks.map((t) => t.id), ["T-1", "t2"]);
  assert.equal(run.words, "w 검토 2-4");

  const { dir, g } = project();
  put(dir, "src/app.js", "export const a = 2;\n");
  const head = commit(g, "change");
  const task = run.tasks[0];
  let plan = roundPlan({ wt: dir, head, run, task });
  assert.equal(plan.need, 2, "tiny change, raised to the range minimum");
  assert.equal(plan.seats.length, 2);
  assert.equal(task.need, 2, "kept for the next round");
  task.need = 3;
  plan = roundPlan({ wt: dir, head, run, task });
  assert.equal(plan.need, 3, "a later round never needs fewer");
  assert.equal(plan.seats.length, 3);
  assert.equal(task.need, 3);

  const rev = (reviewer) => ({ reviewer, sha: head, ok: true, round: 1, findings: [], resolved: [] });
  const facts = {
    approval: { by: "person", runId: "r1" }, run: { id: "r1" }, autoMerge: true, stopped: false, inScope: true, mainCi: "success",
    alreadyMerged: false, frozenHashOk: true, acceptanceApproved: { a: [1] }, acceptanceNow: { a: [1] }, frozenVerify: "VERIFIED",
    frozenAudit: "PASS", verifiedSha: head, head, headContainsMain: true, ci: { sha: head, state: "success" },
    reviews: plan.seats.slice(0, 2).map((s) => rev(s.id)), safetyChanged: [], testsRemoved: false, autoMergeChanged: false, revertOf: null, need: plan.need,
  };
  assert.match(gateReasons(facts).join(" "), /2 reviewer\(s\) on the head commit, 3 needed/);
  assert.deepEqual(gateReasons({ ...facts, reviews: plan.seats.map((s) => rev(s.id)) }), []);

  // The runner's own facts for the round carry the plan's count to the gate.
  Object.assign(run, { autoMerge: true, mainCi: "success" });
  task.ci = { sha: head, state: "success" };
  const collected = (reviews) => roundFacts({
    approval: { by: "person", runId: run.id }, run, task, plan, head, checks: { verify: "VERIFIED", audit: "PASS", testsRemoved: false, revertOf: null },
    reviews, safety: [], stopped: false, frozenHashOk: true, acceptanceApproved: { a: [1] }, acceptanceNow: { a: [1] }, headContainsMain: true, autoMergeChanged: false,
  });
  assert.equal(collected([]).need, 3);
  assert.match(gateReasons(collected(plan.seats.slice(0, 2).map((s) => rev(s.id)))).join(" "), /2 reviewer\(s\) on the head commit, 3 needed/);
  assert.deepEqual(gateReasons(collected(plan.seats.map((s) => rev(s.id)))), []);
});

test("plan-review-order: the whole acceptance draft comes before the plan review, which comes before grilling", () => {
  const steps = readFileSync(path.join(repo, ".claude/skills/pmx-plan/SKILL.md"), "utf8").split("\n");
  const at = (re) => steps.findIndex((l) => re.test(l));
  const draft = at(/^\d+a?\. \*\*Intent draft\*\*/);
  const reviewStep = at(/^\d+a?\. \*\*Plan review\*\*.*pmx-review/);
  const grill = at(/^\d+a?\. \*\*Grilling\*\*/);
  const approval = at(/^\d+a?\. \*\*One-page approval\*\*/);
  assert.ok(draft >= 0 && reviewStep >= 0 && grill >= 0 && approval >= 0, "the steps are there");
  assert.ok(draft < reviewStep && reviewStep < grill, "draft, then plan review, then grilling");
  assert.match(steps[draft], /acceptance\.json/);
  assert.match(steps[draft], /every item/i);
  assert.match(steps[draft], /before the plan review/i);
  assert.match(steps[approval], /after the plan review/i);
  assert.match(steps[approval], /verify/);
});

test("ops-perspective: logs and performance are reviewed at every reviewer count", () => {
  for (const stage of ["plan", "code"]) {
    for (let count = 1; count <= 5; count++) {
      for (const screen of [false, true]) {
        const text = seats({ stage, count, screen }).map((s) => perspectiveText(s, stage)).join("\n");
        assert.match(text, /\blogs?\b/i, `${stage} ${count}`);
        assert.match(text, /performance/i, `${stage} ${count}`);
        if (stage === "code") assert.match(text, /logs?[^.\n]*(personal data|secret)/i, `${stage} ${count}`);
      }
    }
  }
});

test("range-text: the start screen says fixed or picked by size and where the range came from; a bad range names its source", async () => {
  const { dir } = project({ docsLanguage: "ko", review: { reviewers: "2-4" } });
  const e = env({ PMX_AUTO_HOME: mkdtempSync(path.join(tmpdir(), "auto-home-")) });
  const p = paths(stateDir(dir, e));
  const prepare = (data) => {
    writeJson(p.pending, { promptId: "p", sessionId: "s", words: "x", at: new Date().toISOString() });
    const f = path.join(dir, "tasks.json");
    writeFileSync(f, JSON.stringify(data));
    return spawnSync(process.execPath, [path.join(repo, "scripts/lib/auto/main.mjs"), "prepare", "--tasks", f, "--root", dir], { env: e, encoding: "utf8" });
  };
  let r = prepare({ tasks: [{ id: "T-1", title: "a" }], reviewers: "3" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readJson(p.pending).reviewers, "3");
  assert.match(r.stdout, /검토자 3명 \([^)]*고정/);
  assert.doesNotMatch(r.stdout, /그 안에서 고름/);
  r = prepare({ tasks: [{ id: "T-1", title: "a" }] });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /검토자 2-4명 \([^)]*review\.reviewers[^)]*그 안에서 고름/);
  r = prepare({ tasks: [{ id: "T-1", title: "a" }], reviewers: "4-2" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /greater than/);

  const bad = project({ review: { reviewers: { min: 1 } } });
  r = await review(bad.dir, ["plan", "demo"]);
  assert.equal(r.code, 2, r.out);
  assert.match(r.err, /workflow\.config\.json review\.reviewers/);
  r = await review(dir, ["plan", "demo", "--reviewers", "4-2"]);
  assert.equal(r.code, 2, r.out);
  assert.match(r.err, /--reviewers/);
  assert.match(r.err, /min \(4\) is greater than max \(2\)/);
});
