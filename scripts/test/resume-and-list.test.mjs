// resume-and-list: /pmx-status lists the tasks and the stage of the task in progress, computed from the records
// (no model); the session start shows the same summary; "이어서 해줘" gives the model the stage to resume from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import path from "node:path";
import { repoKey } from "../lib/auto/state.mjs";
import { commit, item, acceptance as acceptanceJson, tempProject, verify } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

const scripts = path.join(import.meta.dirname, "..");
const STATUS = path.join(scripts, "pmx-status");
const STAGE = path.join(scripts, "lib", "stage-line.mjs");
const SESSION = path.join(scripts, "lib", "skills-hook.mjs");

const INTENT_OK = "# cart\n\n## AI가 혼자 정한 것\n<!-- pmx:ai-assumptions -->\n- 없음\n\n## ⚠ 되돌리기 어려운 결정\n<!-- pmx:hard-decisions -->\n- 없음\n";
const APPROVED = "- 2026-12-10 approved: intent and acceptance (5 items) by kim\n";
const ITEMS = ["a", "b", "c", "d", "e"].map((id) => ({ id, description: id, steps: [id], verify: "false" }));

// The leader of an autonomous run has these set; the hooks under test must not see them.
const baseEnv = () => {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("PMX_AUTO_") || k === "CLAUDE_PROJECT_DIR") delete env[k];
  return env;
};

const git = (root, ...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const tasksMd = ({ planned = [], progress = [], done = [] }) =>
  `# Tasks\n\n## Planned\n\n${planned.join("\n")}\n\n## In Progress\n\n${progress.join("\n")}\n\n## Completed\n\n${done.join("\n")}\n`;

// A run folder name verify itself would write for this time (evidence.mjs newRunDir).
const runName = (d) => `${d.toISOString().replace(/[-:]/g, "").replace("T", "-").replace(".", "-").slice(0, 19)}-abcd`;

function repo({ tasks, branch = "feat/T-001-cart", config = { design: "ai", docsLanguage: "ko" }, features = {} } = {}) {
  const root = tempDir("resume-list-");
  git(root, "init", "-q", "-b", "main");
  git(root, "config", "user.email", "t@example.com");
  git(root, "config", "user.name", "t");
  writeFileSync(path.join(root, "workflow.config.json"), JSON.stringify(config));
  // The base has an empty task list; the task branch has the given one (as on a real feature branch).
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({}));
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "init");
  if (branch !== "main") git(root, "switch", "-q", "-c", branch);
  writeFileSync(path.join(root, "TASKS.md"), tasks ?? tasksMd({}));
  for (const [slug, f] of Object.entries(features)) {
    const dir = path.join(root, "product", "features", slug);
    mkdirSync(dir, { recursive: true });
    if (f.intent !== undefined) writeFileSync(path.join(dir, "intent.md"), f.intent);
    if (f.progress !== undefined) writeFileSync(path.join(dir, "progress.md"), f.progress);
    if (f.acceptance !== undefined) writeFileSync(path.join(dir, "acceptance.json"), JSON.stringify({ feature: slug, items: f.acceptance }));
    if (f.commit) {
      git(root, "add", "-A");
      git(root, "commit", "-q", "-m", `test: ${slug} acceptance criteria`);
    }
    if (f.red) {
      mkdirSync(path.join(root, ".pmaster", "state"), { recursive: true });
      writeFileSync(path.join(root, ".pmaster", "state", "red.json"), JSON.stringify({ items: { [`${slug}/a`]: { verify: "false", exitCode: 1, at: "2026-12-10T00:00:00Z", tests: {} } } }));
    }
    (f.runs ?? []).forEach((r, i) => {
      const at = new Date(Date.now() - (f.runs.length - i) * 120_000);
      const run = path.join(root, ".pmaster", "evidence", slug, runName(at));
      mkdirSync(run, { recursive: true });
      writeFileSync(path.join(run, "result.json"), JSON.stringify({ branch, mergeBase: "x", startedAt: at.toISOString(), signatures: [], ...r }));
    });
  }
  return root;
}

const status = (root, args = [], env = {}) => {
  const r = spawnSync("bash", [STATUS, ...args], { cwd: root, encoding: "utf8", env: { ...baseEnv(), PMX_AUTO_HOME: path.join(root, ".auto-home"), ...env } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const hook = (script, root, input, env = {}) =>
  spawnSync(process.execPath, [script], { input: JSON.stringify({ cwd: root, ...input }), encoding: "utf8", env: { ...baseEnv(), CLAUDE_PROJECT_DIR: root, PMX_AUTO_HOME: path.join(root, ".auto-home"), ...env } });
const prompt = (root, text) => hook(STAGE, root, { hook_event_name: "UserPromptSubmit", prompt: text });

const cartTask = (tag = "scripts") => `- [ ] T-001 [${tag}] 장바구니: 담고 빼기 -> feature: cart -> verify: \`scripts/verify\` -> commit: feat: cart`;
const cart = (feature, tag) => repo({ tasks: tasksMd({ progress: [cartTask(tag)] }), features: { cart: { intent: INTENT_OK, acceptance: ITEMS, ...feature } } });
const acceptanceRun = (pass) => ITEMS.map((it, i) => ({ feature: "cart", id: it.id, status: i < pass ? "pass" : "fail" }));

function snapshot(dir, out = {}, rel = "") {
  for (const name of readdirSync(path.join(dir, rel))) {
    if (name === ".git") continue;
    const f = path.join(rel, name);
    const st = statSync(path.join(dir, f));
    if (st.isDirectory()) snapshot(dir, out, f);
    else out[f] = `${st.mtimeMs} ${readFileSync(path.join(dir, f), "utf8")}`;
  }
  return out;
}

test("status-list: in progress, next in depends order, the 5 latest completed, and no file changes", () => {
  const dates = { 10: "12-01", 11: "12-07", 12: "12-03", 13: "12-05", 14: "12-02", 15: "12-06", 16: "12-04" };
  const features = Object.fromEntries(Object.entries(dates).map(([n, d]) => [`f${n}`, { progress: `- 2026-${d} approved: intent and acceptance (3 items) by kim\n- 2026-${d} 구현 → VERIFIED\n` }]));
  features.cart = { intent: INTENT_OK, acceptance: ITEMS, progress: APPROVED };
  const root = repo({
    tasks: tasksMd({
      planned: ["- [ ] T-003 [scripts] 세 번째 작업: 긴 설명 -> depends: T-004 -> verify: x", "- [ ] T-004 네 번째 작업 -> verify: x", "- [ ] T-005 다섯 번째 작업 -> verify: x"],
      progress: [cartTask()],
      done: Object.keys(dates).map((n) => `- [x] T-0${n} 완료 작업 ${n} -> feature: f${n} -> verify: x`),
    }),
    features,
  });
  const before = snapshot(root);
  const out = status(root);
  assert.deepEqual(snapshot(root), before, "pmx-status changed a file");
  const at = (s) => out.indexOf(s);
  assert.ok(at("진행 중") >= 0 && at("진행 중") < at("다음 작업") && at("다음 작업") < at("완료"), out);
  assert.match(out, /T-001 장바구니/);
  assert.match(out, /단계: /);
  assert.ok(at("T-004") < at("T-003") && at("T-003") < at("T-005"), out);
  assert.match(out, /T-003 세 번째 작업.*\(T-004 뒤\)/);
  const shown = ["T-011", "T-015", "T-013", "T-016", "T-012"].map(at);
  assert.ok(shown.every((p, i) => p > at("완료") && (i === 0 || p > shown[i - 1])), out);
  assert.match(out, /T-011 완료 작업 11 \(12-07\)/);
  assert.equal(at("T-010"), -1);
  assert.equal(at("T-014"), -1);
  assert.match(out, /2개 더/);
  const all = status(root, ["all"]);
  for (const n of Object.keys(dates)) assert.match(all, new RegExp(`T-0${n} `));
  assert.deepEqual(snapshot(root), before, "pmx-status all changed a file");
});

test("stage-from-records: plan, design, tests first, build with the pass count, review and judge", () => {
  assert.match(status(cart({})), /단계: 기획/);
  assert.match(status(cart({ progress: APPROVED }, "frontend")), /단계: 디자인/);
  const drawn = cart({ progress: `${APPROVED}- 2026-12-10 approval: design cart\n` }, "frontend");
  mkdirSync(path.join(drawn, "design", "cart"), { recursive: true }); // the page that was approved
  writeFileSync(path.join(drawn, "design", "cart", "index.html"), "<p>x</p>");
  assert.match(status(drawn), /단계: 테스트 먼저/);
  assert.match(status(cart({ progress: `${APPROVED}- 2026-12-10 design: 작은 기능이라 생략\n` }, "frontend")), /단계: 테스트 먼저/);
  assert.match(status(cart({ progress: APPROVED })), /단계: 테스트 먼저/);
  const build = status(cart({ progress: APPROVED, red: true, runs: [{ verdict: "NOT VERIFIED", acceptance: acceptanceRun(1) }, { verdict: "NOT VERIFIED", acceptance: acceptanceRun(3) }] }));
  assert.match(build, /단계: 구현 \(수용 기준 5개 중 3개 통과\)/);
  assert.match(build, /남은 기준 2개/);
  assert.match(status(cart({ progress: APPROVED, commit: true })), /단계: 구현/, "committed criteria count as the red commit");
  const review = status(cart({ progress: APPROVED, red: true, runs: [{ verdict: "VERIFIED", acceptance: acceptanceRun(5) }] }));
  assert.match(review, /단계: 검토·판정/);
  assert.match(review, /pmx-review/);
  const judge = status(cart({ progress: `${APPROVED}- 2026-12-11 review: code 2 reviewers, 1 findings (1 fixed)\n`, red: true, runs: [{ verdict: "VERIFIED", acceptance: acceptanceRun(5) }] }));
  assert.match(judge, /단계: 검토·판정/);
  assert.match(judge, /다음: 완료로 옮기고 판정/);
  assert.doesNotMatch(judge, /pmx-review/);
  // Only dated record lines count: a decision line quoting a format is not a record.
  const quoted = `${APPROVED}- 2026-12-11 decision: write the \`review: code\` line after the review, and \`design: <why>\` when skipped\n`;
  const q = status(cart({ progress: quoted, red: true, runs: [{ verdict: "VERIFIED", acceptance: acceptanceRun(5) }] }));
  assert.match(q, /다음: 코드 검토 \(pmx-review\)/, "a quoted review: code line does not skip the review");
  assert.match(status(cart({ progress: quoted }, "frontend")), /단계: 디자인/, "a quoted design: line does not skip the design");
});

test("stage-stopped: the same-failure limit or a stop the Stop hook let through shows 멈춤 and asks a person", () => {
  const stopped = status(cart({ progress: APPROVED, red: true, runs: [{ verdict: "NOT VERIFIED", acceptance: acceptanceRun(2), sameFailure: [{ signature: "acceptance cart/c 1a2b", count: 3 }] }] }));
  assert.match(stopped, /단계: 멈춤/);
  assert.match(stopped, /사람에게 물을 것/);
  const later = new Date(Date.now() + 60_000).toISOString().slice(0, 16).replace("T", " ");
  const earlier = new Date(Date.now() - 3600_000).toISOString().slice(0, 16).replace("T", " ");
  const hookLine = (t) => `- ${t} stop-hook: allowed stop after 3 blocks, verdict NOT VERIFIED, cause: acceptance cart/c (human intervention needed)\n`;
  const runs = [{ verdict: "NOT VERIFIED", acceptance: acceptanceRun(2) }];
  assert.match(status(cart({ progress: `${APPROVED}${hookLine(later)}`, red: true, runs })), /단계: 멈춤/);
  assert.match(status(cart({ progress: `${APPROVED}${hookLine(earlier)}`, red: true, runs })), /단계: 구현/, "a run after the stop resumes the work");
});

test("judge-and-land: a completed task on its branch waits for the judge, then for landing at the judged commit", () => {
  const progress = `${APPROVED}- 2026-12-11 review: code 2 reviewers, 0 findings (0 fixed)\n`;
  const root = repo({
    branch: "feat/T-002-cart",
    tasks: tasksMd({ done: ["- [x] T-002 장바구니 -> feature: cart -> verify: x"] }),
    features: { cart: { intent: INTENT_OK, acceptance: ITEMS, progress, commit: true } },
  });
  const head = git(root, "rev-parse", "HEAD");
  const file = path.join(root, "product", "features", "cart", "progress.md");
  let out = status(root);
  assert.match(out, /T-002 장바구니/);
  assert.match(out, /단계: 검토·판정/);
  assert.match(out, /다음: 판정 \(judge 에이전트\)/);
  writeFileSync(file, `${progress}- 2026-12-12 judge: VERIFIED (${head.slice(0, 12)})\n`);
  out = status(root);
  assert.match(out, /단계: 반영/);
  assert.match(out, /scripts\/land/);
  writeFileSync(file, `${progress}- 2026-12-12 judge: VERIFIED (0123456789ab)\n`);
  assert.match(status(root), /단계: 검토·판정/, "a verdict on another commit does not count");
  writeFileSync(file, `${progress}- 2026-12-12 judge: VERIFIED (${head.slice(0, 12)})\n- 2026-12-12 decision: the format is "judge: NOT VERIFIED (abc1234)"\n`);
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "chore: cart progress");
  assert.match(status(root), /단계: 반영/, "only progress.md changed since the judged commit (pmx-run 6), and a quoted format is not a verdict");
  writeFileSync(path.join(root, "extra.txt"), "x");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "more");
  assert.match(status(root), /단계: 검토·판정/, "another file changed after the judged commit");
  git(root, "switch", "-q", "main");
  assert.doesNotMatch(status(root), /단계: /, "on the base branch nothing waits to land");
});

test("slash-without-model: /pmx-status is answered by the prompt hook, other prompts only get the stage line", () => {
  const root = repo({
    tasks: tasksMd({ progress: [cartTask()], done: Array.from({ length: 7 }, (_, i) => `- [x] T-02${i} 끝난 ${i} -> verify: x`) }),
    features: { cart: { intent: INTENT_OK, acceptance: ITEMS, progress: APPROVED } },
  });
  for (const [text, args] of [["/pmx-status", []], ["  /pmx-status all ", ["all"]]]) {
    const r = prompt(root, text);
    assert.equal(r.status, 0);
    const out = JSON.parse(r.stdout);
    assert.equal(out.decision, "block");
    assert.equal(out.reason.trim(), status(root, args).trim());
  }
  assert.match(JSON.parse(prompt(root, "/pmx-status all").stdout).reason, /T-026/);
  for (const text of ["/pmx-status 해줘", "hi"]) {
    const r = prompt(root, text);
    assert.equal(r.status, 0);
    assert.doesNotMatch(r.stdout, /"decision"/);
    assert.equal(r.stdout.trim().split("\n").length, 1);
    assert.match(r.stdout, /^pmaster stage: T-001/);
  }
});

test("session-start-summary: the session start shows the task, stage and next step in at most 4 lines", () => {
  const root = cart({ progress: APPROVED, red: true, runs: [{ verdict: "NOT VERIFIED", acceptance: acceptanceRun(3) }] });
  // The skills check also reads ~/.claude: an empty home keeps the person's own skills out of this test.
  const home = { HOME: tempDir("resume-list-home-") };
  const r = hook(SESSION, root, { hook_event_name: "SessionStart", source: "startup" }, home);
  assert.equal(r.status, 0);
  const lines = r.stdout.trim().split("\n");
  assert.equal(lines.length, 1, "one JSON object");
  const out = JSON.parse(lines[0]);
  assert.match(out.systemMessage, /T-001/);
  assert.match(out.systemMessage, /구현/);
  assert.match(out.systemMessage, /다음/);
  assert.match(out.systemMessage, /이어서 해줘/);
  assert.ok(out.systemMessage.trim().split("\n").length <= 4, out.systemMessage);
  assert.match(out.hookSpecificOutput.additionalContext, /T-001/);
  const none = repo({ tasks: tasksMd({ planned: ["- [ ] T-009 나중 -> verify: x"] }) });
  assert.equal(hook(SESSION, none, { hook_event_name: "SessionStart", source: "startup" }, home).stdout.trim(), "");
});

test("resume-context: 이어서 해줘 gives the stage, recorded approvals and uncommitted files; main and no task are told", () => {
  const root = cart({ progress: `- 2026-12-10 reviewers: 2-3 (by kim)\n${APPROVED}` });
  // A tracked file changed and not committed (the usual state of interrupted work), listed before an untracked one.
  mkdirSync(path.join(root, "src"));
  writeFileSync(path.join(root, "src", "app.js"), "v1");
  git(root, "add", "src/app.js");
  git(root, "commit", "-q", "-m", "app");
  writeFileSync(path.join(root, "src", "app.js"), "v2");
  mkdirSync(path.join(root, "notes"));
  writeFileSync(path.join(root, "notes", "wip.txt"), "half done");
  assert.match(status(root), /커밋 안 한 파일 \d+개: .*(?<![\w/])src\/app\.js/);
  assert.match(status(root), /(?<![\w/])TASKS\.md/);
  const r = prompt(root, "이어서 해줘");
  assert.match(r.stdout, /Uncommitted files \(\d+\): (?:[^\n]*, )?(?<![\w/])(?:TASKS\.md|src\/app\.js)/);
  assert.match(r.stdout, /(?<![\w/])src\/app\.js/);
  assert.match(r.stdout, /(?<![\w/])TASKS\.md/);
  assert.doesNotMatch(r.stdout, /(?<![\w/])(rc\/app\.js|ASKS\.md)/);
  assert.equal(r.status, 0);
  assert.doesNotMatch(r.stdout, /"decision"/);
  assert.match(r.stdout, /테스트 먼저/);
  assert.match(r.stdout, /pmx-tdd/);
  assert.match(r.stdout, /approved: intent and acceptance/);
  assert.match(r.stdout, /reviewers: 2-3/);
  assert.match(r.stdout, /notes\/wip\.txt/);
  assert.match(r.stdout, /stash/);
  for (const p of ["아까 하던 거 이어서 해줘", "작업 재개해줘", "하던 거 계속해", "resume"]) assert.match(prompt(root, p).stdout, /pmaster resume:/, p);
  for (const p of ["continue", "계속 설명해 줘", "계속 에러 나는데 왜 그래?", "이 함수가 왜 이렇게 길게 되어 있는지 계속 설명해 줄 수 있어? 자세히"]) {
    assert.doesNotMatch(prompt(root, p).stdout, /pmaster resume:/, p);
  }
  const leader = hook(STAGE, root, { hook_event_name: "UserPromptSubmit", prompt: "이어서 해줘" }, { PMX_AUTO_RUN: "r1", PMX_AUTO_ROLE: "leader" });
  assert.doesNotMatch(leader.stdout, /pmaster resume:/, "an autonomous run's session has no person to show the list to");
  // The task's In Progress line committed on its branch, the person back on main (after a restart, say).
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "wip");
  git(root, "switch", "-q", "main");
  const onMain = prompt(root, "이어서 해줘").stdout;
  assert.match(onMain, /on main.*switch|switch.*main/i);
  assert.match(onMain, /T-001/);
  assert.match(onMain, /git switch feat\/T-001-cart/);
  assert.match(status(root), /T-001 장바구니\s+단계: 브랜치 옮기기/);
  const none = repo({ tasks: tasksMd({ planned: ["- [ ] T-009 나중 -> verify: x"] }), branch: "main" });
  assert.match(prompt(none, "이어서 해줘").stdout, /nothing to resume/);
  assert.doesNotMatch(prompt(none, "continue").stdout, /pmaster resume:/);
});

test("auto-run-line: a live autonomous run shows one line on top; a dead runner shows none", () => {
  const root = cart({ progress: APPROVED });
  const home = path.join(root, ".auto-home");
  const dir = path.join(home, repoKey(root));
  mkdirSync(dir, { recursive: true });
  const run = (pid) => writeFileSync(path.join(dir, "run.json"), JSON.stringify({ id: "r1", pid, status: "running",
    tasks: [{ id: "T-1", title: "첫 작업", status: "merged" }, { id: "T-2", title: "둘째 작업", status: "working", step: "구현" }] }));
  run(process.pid);
  const out = status(root);
  const first = out.trim().split("\n")[0];
  assert.match(first, /자율 작업/);
  assert.match(first, /1\/2/);
  assert.match(first, /둘째 작업/);
  assert.match(first, /구현/);
  const old = new Date(Date.now() - 2 * 24 * 3600 * 1000);
  utimesSync(path.join(dir, "run.json"), old, old);
  assert.doesNotMatch(status(root), /자율 작업/, "a run.json untouched for a day (a reused pid after a restart) is not a live run");
  run(spawnSync(process.execPath, ["-e", ""]).pid);
  assert.doesNotMatch(status(root), /자율 작업/);
});

test("landed-by-squash: a task branch whose task the base lists as completed is not waiting to land", () => {
  const root = repo({
    branch: "feat/T-002-cart",
    tasks: tasksMd({ done: ["- [x] T-002 장바구니 -> feature: cart -> verify: x"] }),
    features: { cart: { intent: INTENT_OK, acceptance: ITEMS, progress: APPROVED, commit: true } },
  });
  assert.match(status(root), /T-002 장바구니.*단계/);
  git(root, "switch", "-q", "main");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ done: ["- [x] T-002 장바구니 (#1) -> feature: cart -> verify: x"] }));
  git(root, "commit", "-q", "-am", "squash of T-002");
  git(root, "switch", "-q", "feat/T-002-cart");
  assert.doesNotMatch(status(root), /단계: /);
});

test("auto summary: a /pmx-status prompt does not use up the one-time summary of a finished run", () => {
  const root = repo({});
  const home = path.join(root, ".auto-home");
  const dir = path.join(home, repoKey(root));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "run.json"), JSON.stringify({ id: "r1", pid: spawnSync(process.execPath, ["-e", ""]).pid, status: "done", endedAt: "2026-12-16T00:00:00Z", tasks: [] }));
  const env = { CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
  const auto = (text) => hook(path.join(scripts, "lib", "auto", "hook.mjs"), root, { hook_event_name: "UserPromptSubmit", prompt: text }, env);
  assert.equal(auto("/pmx-status").stdout.trim(), "");
  assert.match(auto("hi").stdout, /자율 작업이 끝났습니다/);
});

test("own-records: a bug task on a landed feature is staged from its own records, not the finished task's", () => {
  const old = `${APPROVED}- 2026-12-10 13:00 stop-hook: allowed stop after 3 blocks, verdict NOT VERIFIED, cause: x (human intervention needed)\n- 2026-12-11 review: code 2 reviewers, 0 findings (0 fixed)\n- 2026-12-11 judge: VERIFIED (0123456789ab)\n`;
  const root = repo({ branch: "main", features: { cart: { intent: INTENT_OK, acceptance: ITEMS, progress: old, commit: true, runs: [{ verdict: "VERIFIED", acceptance: acceptanceRun(5) }] } } });
  git(root, "switch", "-q", "-c", "feat/T-003-cart-bug");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ progress: ["- [ ] T-003 장바구니 수량 버그 -> feature: cart -> verify: x"] }));
  const dir = path.join(root, "product", "features", "cart");
  writeFileSync(path.join(dir, "progress.md"), `${old}- 2026-12-14 approved: acceptance (bug, 1 items) by kim\n`);
  writeFileSync(path.join(dir, "acceptance.json"), JSON.stringify({ feature: "cart", kind: "bug", items: [...ITEMS, { id: "qty-bug", description: "x", steps: ["x"], verify: "false" }] }));
  assert.match(status(root), /단계: 테스트 먼저/, "the landed items and the old run do not count for the new bug item");
  mkdirSync(path.join(root, ".pmaster", "state"), { recursive: true });
  writeFileSync(path.join(root, ".pmaster", "state", "red.json"), JSON.stringify({ items: { "cart/qty-bug": { verify: "false", exitCode: 1, at: "2026-12-14T00:00:00Z", tests: {} } } }));
  const out = status(root);
  assert.match(out, /단계: 구현 \(통과 수 모름\)/, "no run on this branch yet; the old stop-hook, review and judge lines are the finished task's");
});

test("own-approvals: resume lists only this task's approvals; a task line marks where its records start", () => {
  const old = `- 2026-12-01 reviewers: 1-1 (by kim)\n- 2026-12-01 approved: intent and acceptance (5 items) by kim\n- 2026-12-02 review: code 1 reviewers, 0 findings (0 fixed)\n`;
  const root = repo({ branch: "main", features: { cart: { intent: INTENT_OK, acceptance: ITEMS, progress: old, commit: true } } });
  git(root, "switch", "-q", "-c", "feat/T-003-cart-bug");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ progress: ["- [ ] T-003 장바구니 수량 버그 -> feature: cart -> verify: x"] }));
  const dir = path.join(root, "product", "features", "cart");
  writeFileSync(path.join(dir, "acceptance.json"), JSON.stringify({ feature: "cart", kind: "bug", items: [...ITEMS, { id: "qty-bug", description: "x", steps: ["x"], verify: "false" }] }));
  let r = prompt(root, "이어서 해줘").stdout;
  assert.match(r, /stage 기획/);
  assert.match(r, /No approval is recorded yet/);
  assert.doesNotMatch(r, /reviewers: 1-1|approved: intent and acceptance/, "the finished task's approvals are not this task's");
  writeFileSync(path.join(dir, "progress.md"), `${old}- 2026-12-14 task: T-003\n- 2026-12-14 reviewers: 2-3 (by kim)\n- 2026-12-14 approved: acceptance (bug, 1 items) by kim\n`);
  r = prompt(root, "이어서 해줘").stdout;
  assert.match(r, /stage 테스트 먼저/);
  assert.match(r, /reviewers: 2-3/);
  assert.match(r, /approved: acceptance \(bug/);
  assert.doesNotMatch(r, /reviewers: 1-1|approved: intent and acceptance/);
});

test("judge-worktree: with nothing committed the judge line keys the working tree, and a later edit undoes it", () => {
  const progress = `${APPROVED}- 2026-12-11 review: code 2 reviewers, 0 findings (0 fixed)\n`;
  const root = repo({
    branch: "feat/T-004-cart",
    config: { design: "ai", docsLanguage: "ko", git: { autoCommit: false } },
    tasks: tasksMd({ done: ["- [x] T-004 장바구니 -> feature: cart -> verify: x"] }),
    features: { cart: { intent: INTENT_OK, acceptance: ITEMS, progress } },
  });
  writeFileSync(path.join(root, "app.js"), "v1");
  const file = path.join(root, "product", "features", "cart", "progress.md");
  assert.match(status(root), /단계: 검토·판정/);
  const key = status(root, ["judge-key", "cart"]).trim();
  assert.match(key, /^content:[0-9a-f]{12}$/);
  writeFileSync(file, `${progress}- 2026-12-12 judge: VERIFIED (${key})\n`);
  assert.equal(status(root, ["judge-key", "cart"]).trim(), key, "the judge line itself does not change the key");
  assert.match(status(root), /단계: 반영/);
  // The person runs the commit commands scripts/land prints: the same content, committed, is still judged.
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "feat: cart");
  assert.match(status(root), /단계: 반영/, "committing exactly the judged content keeps the verdict");
  writeFileSync(path.join(root, "app.js"), "v2");
  assert.match(status(root), /단계: 검토·판정/, "the working tree changed after the judge");
  writeFileSync(file, `${progress}- 2026-12-12 judge: VERIFIED (${git(root, "rev-parse", "HEAD").slice(0, 12)})\n`);
  assert.match(status(root), /단계: 검토·판정/, "a bare HEAD verdict does not cover uncommitted changes");
});

test("cli: --root without a folder prints the usage and exits 2", () => {
  const root = repo({});
  for (const args of [["--root"], ["all", "--root"], ["judge-key"], ["nope"]]) {
    const r = spawnSync("bash", [STATUS, ...args], { cwd: root, encoding: "utf8", env: baseEnv() });
    assert.equal(r.status, 2, args.join(" "));
    assert.match(r.stderr, /^usage: scripts\/pmx-status/);
  }
});

test("stale-branch: a leftover branch of a completed or abandoned task is not the task in progress", () => {
  const root = repo({ branch: "main" });
  // feat/T-001-old: T-001 In Progress there, but completed on main (landed by squash).
  git(root, "switch", "-q", "-c", "feat/T-001-old");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ progress: [cartTask()] }));
  git(root, "commit", "-q", "-am", "start T-001");
  // auto/r1/T-002: the autonomous runner's branch, its worktree holds it.
  git(root, "switch", "-q", "-c", "auto/r1/T-002", "main");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ progress: ["- [ ] T-002 둘째 -> verify: x"] }));
  git(root, "commit", "-q", "-am", "start T-002");
  git(root, "switch", "-q", "main");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ done: ["- [x] T-001 장바구니 (#1) -> feature: cart -> verify: x"] }));
  git(root, "commit", "-q", "-am", "squash of T-001");
  // feat/T-003-merged: In Progress on a branch whose commit is already in main.
  git(root, "switch", "-q", "-c", "feat/T-003-merged");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ progress: ["- [ ] T-003 셋째 -> verify: x"], done: ["- [x] T-001 장바구니 (#1) -> feature: cart -> verify: x"] }));
  git(root, "commit", "-q", "-am", "start T-003");
  git(root, "switch", "-q", "main");
  git(root, "merge", "-q", "--ff-only", "feat/T-003-merged");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ done: ["- [x] T-003 셋째 -> verify: x", "- [x] T-001 장바구니 (#1) -> feature: cart -> verify: x"] }));
  git(root, "commit", "-q", "-am", "T-003 done");
  const out = status(root);
  assert.match(out, /진행 중\s+없음/, out);
  assert.doesNotMatch(out, /단계: /);
  const home = { HOME: tempDir("resume-list-home-") };
  assert.equal(hook(SESSION, root, { hook_event_name: "SessionStart", source: "startup" }, home).stdout.trim(), "");
  assert.match(prompt(root, "이어서 해줘").stdout, /nothing to resume/);
  // An open task on its own branch is still found from main.
  git(root, "switch", "-q", "-c", "feat/T-004-open");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({ progress: ["- [ ] T-004 넷째 -> verify: x"] }));
  git(root, "commit", "-q", "-am", "start T-004");
  prompt(root, "다음"); // the prompt hook records the task and its branch (stage-records)
  git(root, "switch", "-q", "main");
  assert.match(status(root), /T-004 넷째\s+단계: 브랜치 옮기기/);
});

test("autonomous sessions: no session-start summary and no resume note", () => {
  const root = cart({ progress: APPROVED });
  const env = { HOME: tempDir("resume-list-home-"), PMX_AUTO_RUN: "r1", PMX_AUTO_ROLE: "leader" };
  assert.equal(hook(SESSION, root, { hook_event_name: "SessionStart", source: "startup" }, env).stdout.trim(), "");
  assert.doesNotMatch(hook(STAGE, root, { hook_event_name: "UserPromptSubmit", prompt: "이어서 해줘" }, env).stdout, /pmaster resume:/);
});

test("resume-cli: scripts/pmx-status resume prints the same note the hook adds", () => {
  const root = cart({ progress: APPROVED });
  const fromHook = prompt(root, "이어서 해줘").stdout.split("\n").slice(1).join("\n").trim();
  assert.match(fromHook, /^pmaster resume:/);
  assert.equal(status(root, ["resume"]).trim(), fromHook);
});

test("step-references: every pmx-run place the resume note points to exists in pmx-run", () => {
  const skill = readFileSync(path.join(scripts, "..", ".claude", "skills", "pmx-run", "SKILL.md"), "utf8");
  const src = readFileSync(path.join(scripts, "lib", "status.mjs"), "utf8");
  for (const h of ["## Resume", "## 2. Procedure by type", "**Feature**", "**Every type**", "## 3. Loop until VERIFIED", "## 4. Finish the change", "## 5. Independent verdict", "## 6. Self-correct", "## 7. Land"]) {
    assert.ok(skill.includes(h), `pmx-run lost "${h}"`);
  }
  for (const n of [1, 2, 3, 4]) assert.match(skill, new RegExp(`^## Resume[\\s\\S]*?^${n}\\. `, "m"), `Resume rule ${n}`);
  assert.match(skill, /\*\*Feature\*\*\n1\. [\s\S]*?\n2\. [\s\S]*?\n3\. [\s\S]*?\n4\. /, "Feature steps 1-4");
  for (const ref of src.matchAll(/pmx-run (?:section|sections) ([0-9])/g)) assert.match(skill, new RegExp(`^## ${ref[1]}\\. `, "m"), ref[0]);
  assert.match(skill, /scripts\/pmx-status judge-key/);
  assert.match(skill, /scripts\/pmx-status resume/);
});

test("stage-after-real-verify: the stage comes from what scripts/verify itself records, not hand-made result files", () => {
  const items = ["a", "b", "c"].map((id) => item(id, `test -f ${id}.txt`));
  const dir = tempProject({
    "workflow.config.json": JSON.stringify({ design: "none", docsLanguage: "ko" }),
    "TASKS.md": tasksMd({ progress: [cartTask()] }),
  });
  try {
    commit(dir, {
      "product/features/cart/intent.md": INTENT_OK,
      "product/features/cart/progress.md": APPROVED,
      "product/features/cart/acceptance.json": acceptanceJson("cart", items),
    }, "test: cart acceptance criteria");
    assert.doesNotMatch(status(dir), /수용 기준 3개 중/, "before verify runs there is no pass count");
    assert.notEqual(verify(dir).status, 0);
    assert.match(status(dir), /단계: 구현 \(수용 기준 3개 중 0개 통과\)/);
    commit(dir, { "a.txt": "a" });
    assert.notEqual(verify(dir).status, 0);
    assert.match(status(dir), /단계: 구현 \(수용 기준 3개 중 1개 통과\)/);
    commit(dir, { "b.txt": "b", "c.txt": "c" });
    const done = verify(dir);
    assert.equal(done.status, 0, done.stdout);
    const review = status(dir);
    assert.match(review, /단계: 검토·판정/);
    assert.match(review, /pmx-review/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
