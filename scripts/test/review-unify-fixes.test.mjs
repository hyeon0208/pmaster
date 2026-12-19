// review-unify-fixes (T-019): correctness bugs left from the review-unify (T-006) review, issue #29.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { buildReport } from "../lib/auto/report.mjs";
import { findingPerspective } from "../lib/auto/review.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const script = path.join(repo, "scripts", "review");
const TASKS = "# Tasks\n\n## In Progress\n\n- [ ] T-001 note -> feature: demo -> verify: `x`\n\n## Completed\n";

function project(config = {}, files = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), "review-fix-"));
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  const all = {
    "workflow.config.json": JSON.stringify(config, null, 2),
    "TASKS.md": TASKS,
    "product/features/demo/intent.md": "# demo\n",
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
  return { dir, g };
}

function run(dir, args) {
  return new Promise((resolve) => {
    const child = spawn(script, args, { cwd: dir, env: { ...process.env, GEMINI_API_KEY: "", OPENROUTER_API_KEY: "", GROQ_API_KEY: "" } });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.on("close", (code) => resolve({ code, out, err }));
  });
}
const put = (dir, f, t) => { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), t); };

test("range-line-malformed: a reviewers line like '2 - 4' is an error, not 2", async () => {
  const { dir } = project();
  put(dir, "product/features/demo/progress.md", "- 2026-12-16 reviewers: 2 - 4 (by x)\n");
  put(dir, "src/app.js", "export const a = 2;\n");
  const r = await run(dir, ["code", "demo"]);
  assert.equal(r.code, 2, r.out);
  assert.match(r.err, /reviewers line/);
  for (const ok of ["2-4 (by x)", "3", "1-2 (by 지휘 세션, 위임 — 이유)"]) {
    put(dir, "product/features/demo/progress.md", `- 2026-12-16 reviewers: ${ok}\n`);
    const good = await run(dir, ["code", "demo"]);
    assert.equal(good.code, 0, `${ok}: ${good.err}`);
  }
});

test("schema-min-max: check:config rejects review.reviewers {min:4,max:2}", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "review-fix-config-"));
  const file = path.join(dir, "workflow.config.json");
  writeFileSync(file, JSON.stringify({ review: { reviewers: { min: 4, max: 2 } } }));
  const r = spawnSync(process.execPath, [path.join(repo, "scripts", "check-config.mjs"), file], { encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /review\.reviewers|reviewers/);
  writeFileSync(file, JSON.stringify({ review: { reviewers: { min: 2, max: 4 } } }));
  assert.equal(spawnSync(process.execPath, [path.join(repo, "scripts", "check-config.mjs"), file], { encoding: "utf8" }).status, 0);
});

test("two-in-progress-code: scripts/review code with two feature tasks in progress asks which feature", async () => {
  const { dir } = project({}, { "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-001 a -> feature: demo -> verify: `x`\n- [ ] T-002 b -> feature: other -> verify: `x`\n\n## Completed\n" });
  put(dir, "src/app.js", "export const a = 2;\n");
  const r = await run(dir, ["code"]);
  assert.equal(r.code, 2, r.out);
  assert.match(r.err, /2 In Progress tasks/);
  const named = await run(dir, ["code", "demo"]);
  assert.equal(named.code, 0, named.err);
});

test("rename-paths: a renamed screen file still counts as a screen change", async () => {
  const { dir, g } = project({}, { "ui/a.css": "a { color: red; }\n" });
  g("mv", "ui/a.css", "ui/b.css");
  const r = await run(dir, ["code", "demo", "--reviewers", "5"]);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /\| [a-z]+-\d+ \| [a-z, ]*screen/);
});

test("security-label-kept: a finding the reviewer marked security stays security", () => {
  const seat = { perspective: "bugs", perspectives: ["bugs", "goal"], lead: "bugs" };
  assert.equal(findingPerspective({ perspective: "security" }, seat), "security");
  assert.equal(findingPerspective({ perspective: "style" }, seat), "bugs");
});

test("misconfigured-model-recorded: a broken outside model is named with its reason, not dropped silently", async () => {
  const { dir } = project({ crossReview: { enabled: true, reviewers: [{ name: "broken-one", provider: "openrouter" }] } });
  put(dir, "src/app.js", "export const a = 2;\n");
  const r = await run(dir, ["code", "demo", "--reviewers", "1"]);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /broken-one[^\n]*(not used|쓰지 않음)[^\n]*model/);
});

test("size-ignores-records: records do not count toward the code size", async () => {
  const { dir } = project();
  put(dir, "src/app.js", "export const a = 2;\n");
  put(dir, "TASKS.md", TASKS + "\n- [ ] T-009 later -> verify: `x`\n");
  put(dir, "product/features/demo/progress.md", "- 2026-12-16 note: a\n- 2026-12-16 note: b\n");
  put(dir, "product/features/demo/acceptance.json", '{"items":[{"id":"a"}]}\n');
  put(dir, "CHANGELOG.md", "# c\n");
  const r = await run(dir, ["code", "demo", "--reviewers", "1-5"]);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /Reviewers: 1 \(size tiny/);
  // Code still counts: two code files and 40 lines are not tiny.
  put(dir, "src/app.js", Array.from({ length: 20 }, (_, i) => `export const a${i} = ${i};`).join("\n") + "\n");
  put(dir, "src/b.js", Array.from({ length: 20 }, (_, i) => `export const b${i} = ${i};`).join("\n") + "\n");
  assert.match((await run(dir, ["code", "demo", "--reviewers", "1-5"])).out, /Reviewers: 2 \(size small/);
});

test("size-ignores-records: a moved file counts only its edits", async () => {
  const big = Array.from({ length: 200 }, (_, i) => `export const v${i} = ${i};`).join("\n") + "\n";
  const { dir, g } = project({}, { "src/big.js": big });
  g("mv", "src/big.js", "src/moved.js");
  const r = await run(dir, ["code", "demo", "--reviewers", "1-5"]);
  assert.equal(r.code, 0, r.err);
  assert.doesNotMatch(r.out, /size (normal|large)/);
});

test("reviewer-count-wording: the report names the approved reviewers", () => {
  const t = new Date().toISOString();
  const { body } = buildReport({ lang: "ko", status: "done", startedAt: t, endedAt: t, tasks: [{ id: "T-1", title: "x", status: "merged" }] }, { repo: "o/r" });
  assert.match(body, /승인된 범위의 검토자/);
  assert.doesNotMatch(body, /3명 이상/);
});

test("reviewer-count-wording: no text promises the removed 3-or-more / 3-5 / five reviewer rule", () => {
  for (const f of ["scripts/lib/auto/report.mjs", "scripts/lib/auto/text.mjs", "scripts/lib/pmx-config.mjs", "scripts/lib/guard.mjs"]) {
    const t = readFileSync(path.join(repo, f), "utf8");
    assert.doesNotMatch(t, /3명 이상|3~5명|five reviewers/, f);
  }
});
