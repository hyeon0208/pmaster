// review (review-unify): one pmx-review for plans and code. 1 to 5 reviewers (the person's min-max range, the size of
// the work inside it), every perspective covered by an expert persona, outside models where they answer and Claude
// sub-agents in every other seat, and a "fresh start" view. The autonomous runner uses the same range and lineup.
// No real network or keys: a loopback server answers like an OpenAI-compatible API.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { ORDER, PERSPECTIVES, parseRange, reviewerCount, seats, sizeOf } from "../lib/review/lineup.mjs";
import { pickStage } from "../lib/review/main.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const script = path.join(repo, "scripts", "review");
const hasGitleaks = spawnSync("sh", ["-c", "command -v gitleaks"]).status === 0;
const skip = !hasGitleaks && !process.env.CI ? "gitleaks not installed (run scripts/doctor)" : false;
const KEY = `sk-test-${randomBytes(12).toString("hex")}`;
const read = (f) => readFileSync(path.join(repo, f), "utf8");
const TASKS = "# Tasks\n\n## In Progress\n\n- [ ] T-001 note -> feature: demo -> verify: `x`\n\n## Completed\n";
const ALL = ORDER.filter((p) => p !== "screen");

function project(config, files = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), "review-"));
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  const all = {
    ".gitignore": "/.env\n",
    "workflow.config.json": JSON.stringify(config, null, 2),
    "TASKS.md": TASKS,
    "product/features/demo/intent.md": "# demo intent\n\nSave a note.\n\n<!-- pmx:ai-assumptions -->\n\n<!-- pmx:hard-decisions -->\n",
    "product/features/demo/acceptance.json": '{"items":[]}\n',
    "src/app.js": "export const a = 1;\n",
    ...files,
  };
  for (const [p, t] of Object.entries(all)) {
    mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
    writeFileSync(path.join(dir, p), t);
  }
  g("add", "-A");
  g("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "init");
  return dir;
}

async function server(behave) {
  const requests = [];
  const s = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => { body += d; });
    req.on("end", () => {
      const parsed = JSON.parse(body || "{}");
      requests.push(parsed);
      const r = behave(parsed);
      res.writeHead(r.status ?? 200, { "content-type": "application/json" });
      res.end(r.status && r.status !== 200 ? r.text : JSON.stringify({ choices: [{ message: { content: r.text } }] }));
    });
  });
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${s.address().port}`, requests, close: () => { s.closeAllConnections(); s.close(); } };
}

function run(dir, args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn(script, args, { cwd: dir, env: { ...process.env, GEMINI_API_KEY: "", OPENROUTER_API_KEY: "", GROQ_API_KEY: "", ...env } });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.on("close", (code) => resolve({ code, out, err }));
  });
}

const local = (name, url, extra = {}) => ({ name, provider: "openai-compatible", model: `${name}-model`, baseUrl: url, keyEnv: "LOCAL_API_KEY", ...extra });
// Lineup table rows: | seat | perspectives | persona | by | note |
const lineupRows = (text) => [...text.matchAll(/^\| ([a-z]+-\d+) \| ([a-z, ]+) \| ([^|]+?) \| ([^|]+?) \| ([^|]*?) \|$/gm)].map((m) => ({ id: m[1], perspectives: m[2].split(", "), persona: m[3], by: m[4], note: m[5] }));
const progress = (dir, text) => writeFileSync(path.join(dir, "product/features/demo/progress.md"), text);

// Criterion 1: cross review off -> the chosen number of Claude sub-agents, each leading a different perspective.
test("off-all-claude: with cross review off every seat is a Claude sub-agent with its own lead perspective and brief, nothing is sent", async () => {
  const srv = await server(() => ({ text: "should not be called" }));
  try {
    const dir = project({ crossReview: { enabled: false, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo", "--reviewers", "3"]);
    assert.equal(r.code, 0, r.err);
    assert.equal(srv.requests.length, 0);
    const rows = lineupRows(r.out);
    assert.equal(rows.length, 3, r.out);
    assert.ok(rows.every((m) => m.by === "Claude sub-agent"), r.out);
    assert.equal(new Set(rows.map((m) => m.perspectives[0])).size, 3);
    assert.match(r.out, /### Claude sub-agent briefs/);
    for (const m of rows) assert.match(r.out, new RegExp(`#### ${m.id} \\(Claude sub-agent\\)\\n`));
    const saved = readFileSync(path.join(dir, "product/features/demo/cross-review.md"), "utf8");
    assert.match(saved, /## Review \(plan\) [\d-]+ [\d:]+ demo/);
    assert.match(saved, /### Lineup/);
    assert.equal(lineupRows(saved).length, 3);
    assert.doesNotMatch(saved, /### Claude sub-agent briefs/, "briefs are printed, not committed");
  } finally {
    srv.close();
  }
});

// Criterion 1-1: one min-max range (command, then progress.md, then config); the size picks inside it.
test("range-size: the range comes from the command, progress.md or config, and the size picks the count inside it", async () => {
  assert.deepEqual([reviewerCount({ size: "tiny" }), reviewerCount({ size: "small" }), reviewerCount({ size: "normal" }), reviewerCount({ size: "large" }), reviewerCount({ size: "large", screen: true })], [1, 2, 3, 4, 5]);
  assert.equal(reviewerCount({}), 3);
  assert.equal(reviewerCount({ size: "tiny", range: "2-4" }), 2);
  assert.equal(reviewerCount({ size: "large", screen: true, range: "2-4" }), 4);
  assert.equal(reviewerCount({ size: "large", range: 1 }), 1);
  assert.throws(() => reviewerCount({ size: "huge" }), /size/);
  assert.deepEqual(parseRange("2-4"), { min: 2, max: 4 });
  assert.deepEqual(parseRange(3), { min: 3, max: 3 });
  assert.deepEqual(parseRange({ min: 1, max: 5 }), { min: 1, max: 5 });
  for (const bad of [0, 6, "4-2", "many", "1-6", { min: 0, max: 2 }]) assert.throws(() => parseRange(bad), /1 to 5/, JSON.stringify(bad));
  assert.equal(sizeOf({ changed: ["a.js"], lines: 5 }), "tiny");
  assert.equal(sizeOf({ changed: ["a.js", "b.js", "c.js"], lines: 100 }), "small");
  assert.equal(sizeOf({ changed: ["a.js", "b.js", "c.js", "d.js", "e.js"], lines: 300 }), "normal");
  assert.equal(sizeOf({ changed: ["frontend/src/A.tsx", "backend/src/main/A.kt"], lines: 20 }), "large");
  assert.equal(sizeOf({ changed: ["backend/src/main/resources/db/migration/V2__a.sql"], lines: 5 }), "large");
  assert.equal(sizeOf({ changed: ["a.js"], lines: 900 }), "large");

  const dir = project({ review: { reviewers: { min: 2, max: 2 } } });
  let r = await run(dir, ["plan", "demo"]);
  assert.equal(r.code, 0, r.err);
  assert.equal(lineupRows(r.out).length, 2, r.out);
  assert.match(r.out, /Reviewers: 2 \(size normal, range 2 from config\)/);
  progress(dir, "- 2026-12-15 reviewers: 4-5 (by 사람)\n");
  r = await run(dir, ["plan", "demo"]);
  assert.equal(lineupRows(r.out).length, 4, r.out);
  assert.match(r.out, /range 4-5 from progress\.md/);
  r = await run(dir, ["plan", "demo", "--reviewers", "1-5", "--size", "large"]);
  assert.equal(lineupRows(r.out).length, 4, r.out);
  assert.match(r.out, /range 1-5 from --reviewers/);
  progress(dir, "- 2026-12-15 reviewers: 4-5 (by 사람)\n- 2026-12-15 reviewers: 9 (by 사람)\n");
  r = await run(dir, ["plan", "demo"]);
  assert.equal(r.code, 2);
  assert.match(r.err, /reviewers/);
  // Code review: the size comes from the diff (one changed line is tiny).
  const code = project({});
  writeFileSync(path.join(code, "src/app.js"), "export const a = 2;\n");
  r = await run(code, ["code", "demo"]);
  assert.equal(r.code, 0, r.err);
  assert.equal(lineupRows(r.out).length, 1, r.out);
  assert.match(r.out, /size tiny/);

  const { validate: check } = await import("../lib/json-schema.mjs");
  const schema = JSON.parse(read("workflow.schema.json"));
  const validate = (v) => check(schema, v).length === 0;
  for (const v of [1, 5, { min: 1, max: 3 }]) assert.ok(validate({ review: { reviewers: v } }), `review.reviewers ${JSON.stringify(v)}`);
  for (const v of [0, 6, "auto", { min: 0, max: 2 }, { min: 1 }]) assert.equal(validate({ review: { reviewers: v } }), false, `review.reviewers ${JSON.stringify(v)}`);
});

// Criterion 1-2: every perspective is assigned whatever the count; the record shows perspectives and persona per seat.
test("all-perspectives: every perspective is covered by someone, and the record names each seat's perspectives and persona", async () => {
  for (const screen of [false, true]) {
    const want = ORDER.filter((p) => p !== "screen" || screen);
    for (let count = 1; count <= 5; count++) {
      for (const stage of ["plan", "code"]) {
        const s = seats({ stage, count, screen });
        assert.equal(s.length, count);
        assert.deepEqual(s.flatMap((x) => x.perspectives).sort(), [...want].sort(), `${stage} ${count} screen=${screen}`);
        assert.ok(s.every((x) => x.persona === PERSPECTIVES[x.lead].persona));
      }
    }
  }
  assert.deepEqual(seats({ stage: "code", count: 1 })[0].perspectives, ALL);
  assert.ok(seats({ stage: "plan", count: 3 }).every((x) => x.perspectives.length === 2));
  const dir = project({});
  const r = await run(dir, ["plan", "demo", "--reviewers", "2"]);
  assert.equal(r.code, 0, r.err);
  const rows = lineupRows(r.out);
  assert.deepEqual(rows.flatMap((m) => m.perspectives).sort(), [...ALL].sort());
  for (const m of rows) assert.equal(m.persona, PERSPECTIVES[m.perspectives[0]].persona);
  assert.match(r.out, /You review as a senior developer/);
  assert.match(r.out, /You review as a chief architect/);
});

// Criterion 2: a missing key or a rate limit puts Claude in that seat, recorded with the reason.
test("external-fallback: an outside model without a key or over its limit is replaced by Claude, and the record says why", { skip }, async () => {
  const srv = await server((body) => (body.model === "limited-model" ? { status: 429, text: '{"error":"rate limit"}' } : { text: "good: the error case is missing" }));
  try {
    const reviewers = [local("good", srv.url), local("limited", srv.url), local("nokey", srv.url, { keyEnv: "MISSING_API_KEY" })];
    const dir = project({ crossReview: { enabled: true, reviewers } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo", "--reviewers", "4"]);
    assert.equal(r.code, 0, r.err);
    const rows = lineupRows(r.out);
    assert.equal(rows.length, 4, r.out);
    assert.equal(rows.filter((m) => m.by === "Claude sub-agent").length, 3, r.out);
    assert.ok(rows.some((m) => m.by === "good (good-model)"), r.out);
    assert.ok(rows.some((m) => /^replaced limited: HTTP 429/.test(m.note)), r.out);
    assert.ok(rows.some((m) => /^replaced nokey: no API key/.test(m.note)), r.out);
    assert.match(r.out, /good: the error case is missing/);
    assert.doesNotMatch(r.out, new RegExp(KEY));
    const leads = srv.requests.map((q) => q.messages[0].content.match(/^Lead perspective: (\w+)/m)?.[1]);
    assert.ok(leads.every(Boolean), "each outside prompt names its lead perspective");
    assert.equal(new Set(leads).size, leads.length, "the outside models that were called lead different perspectives");
    assert.match(readFileSync(path.join(dir, "product/features/demo/cross-review.md"), "utf8"), /replaced limited: HTTP 429/);

    // More models than seats: a code review keeps bugs for Claude, so two seats call one model and leave two unused.
    srv.requests.length = 0;
    writeFileSync(path.join(dir, "src/app.js"), "export const a = 2;\n");
    const c = await run(dir, ["code", "demo", "--reviewers", "2"]);
    assert.equal(c.code, 0, c.err);
    assert.equal(srv.requests.length, 1);
    const cr = lineupRows(c.out);
    assert.equal(cr.find((m) => m.perspectives[0] === "bugs").by, "Claude sub-agent");
    assert.match(c.out, /Not used \(more models than seats\): limited, nokey/);
  } finally {
    srv.close();
  }
});

// Criterion 3: two or more reviewers include the fresh-start view, and the leader picks one of three with a reason.
test("fresh-start: two or more reviewers give fresh start its own seat; the record asks the leader to keep, change now or leave it for a next task", async () => {
  for (const stage of ["plan", "code"]) {
    for (const count of [2, 3, 4, 5]) assert.ok(seats({ stage, count }).some((s) => s.lead === "fresh"), `${stage} ${count}`);
  }
  const dir = project({});
  const r = await run(dir, ["plan", "demo", "--size", "small"]);
  assert.equal(r.code, 0, r.err);
  assert.equal(lineupRows(r.out).length, 2);
  assert.match(r.out, /from scratch today/i);
  assert.match(r.out, /### Fresh start decision[\s\S]*keep[\s\S]*change now[\s\S]*next task/);
  assert.match(r.out, /\| Alternative \| Choice \| Reason \|/);
  const one = await run(dir, ["plan", "demo", "--reviewers", "1"]);
  assert.doesNotMatch(one.out, /### Fresh start decision/);
});

// Criterion 3-2: in planning, findings the plan answers are fixed; what the person must decide joins the grilling round.
test("plan-grill: planning reviews come before grilling, and their open points join the grilling questions", async () => {
  const plan = read(".claude/skills/pmx-plan/SKILL.md");
  const grill = read(".claude/skills/pmx-grill/SKILL.md");
  const review = read(".claude/skills/pmx-review/SKILL.md");
  assert.doesNotMatch(plan, /scripts\/cross-review plan/);
  assert.ok(plan.indexOf("pmx-review") >= 0 && plan.indexOf("pmx-review") < plan.indexOf("**Grilling**"), "the review runs before grilling");
  // The step itself, not the "Fixed order" summary line above the steps (review-unify-rest).
  const stepAt = (re) => plan.split("\n").findIndex((l) => re.test(l));
  const planReviewStep = stepAt(/^\d+a?\. \*\*Plan review\*\*.*pmx-review/);
  assert.ok(planReviewStep >= 0 && planReviewStep < stepAt(/^\d+a?\. \*\*Grilling\*\*/), "the plan review step comes before the grilling step");
  assert.match(grill, /review findings/i);
  assert.match(review, /scripts\/review/);
  const dir = project({});
  const r = await run(dir, ["plan", "demo"]);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /fix in the plan/);
  assert.match(r.out, /needs the person's decision/);
  assert.match(r.out, /recommended answer/);
});

// Criterion 4: no arguments picks the stage from the state of the task in progress.
test("auto-stage: with no arguments the review picks the task in progress, plan before approval and code after", async () => {
  const dir = project({ git: { mergeInto: "main" } });
  assert.equal(pickStage(dir, "demo"), "plan");
  let r = await run(dir, []);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /## Review \(plan\) [\d-]+ [\d:]+ demo/);
  progress(dir, "- 2026-12-15 approved: intent and acceptance (3 items) by 자율 작업\n");
  writeFileSync(path.join(dir, "src/app.js"), "export const a = 2;\n");
  assert.equal(pickStage(dir, "demo"), "code");
  r = await run(dir, []);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /## Review \(code\) [\d-]+ [\d:]+ demo/);
  const main = spawnSync("git", ["rev-parse", "refs/heads/main"], { cwd: dir, encoding: "utf8" }).stdout.trim();
  assert.ok(r.out.includes(`The change against main: \`git diff --merge-base ${main} `), r.out);
  writeFileSync(path.join(dir, "TASKS.md"), "# Tasks\n\n## In Progress\n\n## Completed\n");
  r = await run(dir, []);
  assert.equal(r.code, 2);
  assert.match(r.err, /plan\|code <slug>/);
});

test("secret-stays-local: a secret in the material sends nothing outside and every seat goes to Claude", { skip }, async () => {
  const srv = await server(() => ({ text: "x" }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    writeFileSync(path.join(dir, "src/app.js"), `// ${KEY}\n`);
    const r = await run(dir, ["code", "demo", "--reviewers", "2"]);
    assert.equal(r.code, 0, r.err);
    assert.equal(srv.requests.length, 0);
    const rows = lineupRows(r.out);
    assert.equal(rows.filter((m) => m.by === "Claude sub-agent").length, 2);
    assert.ok(rows.some((m) => /not sent: the material contains the value of LOCAL_API_KEY/.test(m.note)), r.out);
    assert.match(r.out + r.err, /WARNING: a secret is in the change/);
    assert.doesNotMatch(r.out + r.err, new RegExp(KEY));
  } finally {
    srv.close();
  }
});

// Autonomous work uses the same range: approved on the start screen, the runner picks inside it, the gate counts it.
test("auto-range: the approved range reaches the run, the runner's count is the gate's reviewer number, final check and decide use personas", async () => {
  const { gateReasons } = await import("../lib/auto/gate.mjs");
  const { lineup, reviewNeed, finalSeats } = await import("../lib/auto/review.mjs");
  const { approvalOf } = await import("../lib/auto/hook.mjs");
  const { VIEWS } = await import("../lib/auto/main.mjs");
  const { paths, readJson, stateDir, writeJson } = await import("../lib/auto/state.mjs");

  // Start screen -> approval -> run.
  assert.equal(approvalOf({ promptId: "p", sessionId: "s", words: "T-1 검토 2-4", tasks: [{ title: "a" }], reviewers: "2-4" }).reviewers, "2-4");
  const dir = project({ docsLanguage: "ko", review: { reviewers: { min: 1, max: 3 } } });
  const env = { ...process.env, PMX_AUTO_HOME: mkdtempSync(path.join(tmpdir(), "auto-home-")) };
  const p = paths(stateDir(dir, env));
  const prepare = (data) => {
    writeJson(p.pending, { promptId: "p", sessionId: "s", words: "x", at: new Date().toISOString() });
    const f = path.join(dir, "tasks.json");
    writeFileSync(f, JSON.stringify(data));
    return spawnSync("node", [path.join(repo, "scripts/lib/auto/main.mjs"), "prepare", "--tasks", f, "--root", dir], { env, encoding: "utf8" });
  };
  let r = prepare({ tasks: [{ id: "T-1", title: "a" }], reviewers: "2-4" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readJson(p.pending).reviewers, "2-4");
  assert.match(r.stdout, /검토자 2-4명/);
  r = prepare({ tasks: [{ id: "T-1", title: "a" }] });
  assert.equal(readJson(p.pending).reviewers, "1-3", "the config default when the person named none");
  r = prepare({ tasks: [{ id: "T-1", title: "a" }], reviewers: "0-9" });
  assert.equal(r.status, 2);

  // The runner's count: inside the range, by the whole diff, never lower than an earlier round.
  assert.equal(reviewNeed({ range: "2-4", changed: ["a.js"], lines: 3 }), 2);
  assert.equal(reviewNeed({ range: "2-4", changed: ["a.js"], lines: 3, prev: 3 }), 3);
  assert.equal(reviewNeed({ range: "2-4", changed: ["frontend/A.tsx", "backend/A.kt"], lines: 50 }), 4);
  assert.equal(reviewNeed({ range: undefined, changed: ["a.js"], lines: 3 }), undefined);
  const s = lineup({ count: 2, changed: ["src/a.js"], external: [{ name: "a" }, { name: "b" }, { name: "c" }] });
  assert.equal(s.length, 2);
  assert.equal(s.find((x) => x.perspective === "bugs").kind, "claude");
  assert.equal(s.filter((x) => x.kind === "external").length, 1);

  // The gate: the runner's count replaces "3, or 5 for safety files"; no count means no merge.
  const HEAD = "b".repeat(40);
  const rev = (reviewer) => ({ reviewer, sha: HEAD, ok: true, round: 1, findings: [], resolved: [] });
  const good = {
    approval: { by: "person", runId: "r1" }, run: { id: "r1" }, autoMerge: true, stopped: false, inScope: true, mainCi: "success",
    alreadyMerged: false, frozenHashOk: true, acceptanceApproved: { a: [1] }, acceptanceNow: { a: [1] }, frozenVerify: "VERIFIED",
    frozenAudit: "PASS", verifiedSha: HEAD, head: HEAD, headContainsMain: true, ci: { sha: HEAD, state: "success" },
    reviews: [rev("bugs-1"), rev("fresh-2")], safetyChanged: ["scripts/verify"], testsRemoved: false, autoMergeChanged: false, revertOf: null, need: 2,
  };
  assert.deepEqual(gateReasons(good), []);
  assert.match(gateReasons({ ...good, need: 3 }).join(" "), /2 reviewer\(s\) on the head commit, 3 needed/);
  assert.match(gateReasons({ ...good, need: undefined }).join(" "), /reviewer count/);
  assert.match(gateReasons({ ...good, need: 6 }).join(" "), /reviewer count/);

  // Final check and decide: personas; the final seats follow the range and still cover all three views.
  const two = finalSeats("1-2");
  assert.equal(two.length, 2);
  assert.deepEqual(two.flatMap((x) => x.perspectives).sort(), ["goal", "security", "together"]);
  assert.ok(two.every((x) => x.persona));
  assert.equal(finalSeats("1-5").length, 3);
  assert.match(VIEWS.user, /product manager/i);
  assert.match(VIEWS.tech, /senior developer/i);
  assert.match(VIEWS.risk, /security engineer/i);
});
