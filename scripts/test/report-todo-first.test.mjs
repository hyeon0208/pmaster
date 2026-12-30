// report-todo-first (T-254): the report of autonomous work starts with what the person has to do, then what the AI decided and
// the final check, so a long issue that is cut keeps them. Small findings and what was not checked are counted and folded.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { leaderPrompt } from "../lib/auto/prompts.mjs";
import { buildReport, publish } from "../lib/auto/report.mjs";
import { tempDir } from "./temp-dir.mjs";

// No issue is made: this gh refuses everything.
const bin = tempDir("rtf-bin-");
writeFileSync(path.join(bin, "gh"), "#!/bin/sh\nexit 1\n");
chmodSync(path.join(bin, "gh"), 0o755);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const PASSED = { verify: "VERIFIED", ci: "success", reviewers: 3, criticals: 0, failed: null };
const HEADS = {
  ko: ["## 하실 일", "## AI가 정한 것", "## 최종 점검", "## 문제"],
  en: ["## For you to do", "## What the AI decided", "## Final check", "## Problems"],
  zh: ["## 需要你做的事", "## AI 决定的事项", "## 最终检查", "## 问题"],
};
const NONE = { ko: "없음", en: "Nothing", zh: "无" };
const runOf = (tasks, more = {}) => ({ id: "r1", lang: "ko", status: "done", startedAt: "2026-12-30T16:00:00Z", endedAt: "2026-12-30T22:00:00Z", startMain: "a1", tasks, ...more });
const merged = (n, more = {}) => ({ id: `T-${n}`, title: `작업 ${n}`, status: "merged", pr: n, decisions: [{ what: `정한 것 ${n}`, why: "까닭" }], ...more });
const held = (n, more = {}) => ({ id: `T-${n}`, title: `작업 ${n}`, status: "held", heldReason: `이유 ${n}`, ...more });
const bodyOf = (run, opts = {}) => buildReport(run, { repo: "o/r", publicRepo: true, final: PASSED, ...opts }).body;
const sectionOf = (body, head) => body.split(`\n${head}\n`)[1]?.split(/\n## /)[0] ?? assert.fail(`no ${head} in:\n${body}`);
const todosOf = (body, lang = "ko") => sectionOf(body, HEADS[lang][0]).split("\n").filter((l) => l.trim());
const foldsOf = (body) => [...body.matchAll(/<details><summary>(.*?)<\/summary>([\s\S]*?)<\/details>/g)].map(([, head, inside]) => ({ head, inside }));

// The hold of a real run (2026-12-28): doing the task again could never pass.
const BLOCKED = "이 작업의 완료 기준이 #212와 함께 main에 먼저 들어가 어떤 커밋으로도 통과할 수 없음. 사람이 브랜치를 보통의 PR로 내야 함";
const blockedTask = (more = {}) => held(9, { heldReason: "리더 AI가 막혔다고 하고 멈춤", leaderBlocked: BLOCKED, noRetry: true, ...more });

test("todo-first: it is the first section, then the decisions and the final check, in each language", () => {
  for (const lang of ["ko", "en", "zh"]) {
    const body = bodyOf(runOf([merged(1), held(2)], { lang }));
    const heads = body.split("\n").filter((l) => l.startsWith("## "));
    assert.deepEqual(heads.slice(0, 3), HEADS[lang].slice(0, 3), lang);
    assert.ok(heads.indexOf(HEADS[lang][3]) > 2, lang);
    assert.equal(todosOf(body, lang).length, 1, lang);
    assert.deepEqual(todosOf(bodyOf(runOf([merged(1)], { lang })), lang), [NONE[lang]], "nothing is left to do");
  }
});

test("todo-first: a failed final check, a stopped run and a held task have a line each, the final check first", () => {
  const failed = { ...PASSED, verify: "NOT VERIFIED", failed: "verify NOT VERIFIED" };
  const todos = todosOf(bodyOf(runOf([merged(1), held(2), { id: "T-3", title: "작업 3", status: "todo" }], { status: "stopped", stopReason: "정지" }), { final: failed }));
  assert.equal(todos.length, 3, todos.join("\n"));
  assert.match(todos[0], /최종 점검.*scripts\/verify --all/);
  assert.match(todos[1], /\/pmx-auto resume/);
  assert.match(todos[2], /T-2 작업 2.*이유 2.*\/pmx-auto T-2 다시/);
});

test("todo-first: at most five lines, and the fifth counts the rest", () => {
  const five = todosOf(bodyOf(runOf([1, 2, 3, 4, 5].map((n) => held(n)))));
  assert.equal(five.length, 5);
  assert.match(five[4], /T-5/);
  const eight = todosOf(bodyOf(runOf([1, 2, 3, 4, 5, 6, 7, 8].map((n) => held(n)))));
  assert.equal(eight.length, 5, eight.join("\n"));
  assert.match(eight[3], /T-4/);
  assert.match(eight[4], /4개.*문제/);
});

test("todo-first: what the person may have done is one last line", () => {
  const todos = todosOf(bodyOf(runOf([merged(1), held(2)], { others: [{ sha: "abcdef0123", title: "x" }], gitOutside: ["user.name"] })));
  assert.equal(todos.length, 2, todos.join("\n"));
  assert.match(todos[1], /병합하지 않은 커밋.*git 설정/);
});

test("todo-first: while the run goes on, a task that the runner does again is not told", () => {
  const running = (t) => todosOf(bodyOf(runOf([merged(1), t], { status: "running", endedAt: null }), { final: null })).join("\n");
  assert.doesNotMatch(running(held(2)), /T-2/);
  assert.match(running(held(2, { retried: true })), /T-2/);
  assert.match(running(blockedTask()), /T-9/);
});

test("kept-when-cut: a long issue that is cut keeps the to-dos, the decisions, the final check and how to undo", () => {
  const dir = tempDir("rtf-issue-");
  const findings = Array.from({ length: 12 }, (_, i) => ({ severity: "minor", title: `작은 지적 ${i} ${"길다 ".repeat(30)}`, file: "a.js" }));
  const files = Array.from({ length: 40 }, (_, i) => ({ file: `${"deep/".repeat(20)}${i}.js`, added: 1, removed: 0, from: 1, to: 2 }));
  const tasks = Array.from({ length: 12 }, (_, i) => merged(i + 1, { findings, files, mergeCommit: "abc", unverified: [`확인 ${i} ${"길다 ".repeat(40)}`, `또 확인 ${i}`] }));
  const run = runOf([...tasks, blockedTask({ unverified: ["마지막"] })]);
  publish(dir, run, { repo: "o/r", publicRepo: false, final: PASSED });
  const file = readdirSync(dir, { recursive: true }).map((f) => path.join(dir, f)).find((f) => /issue-[^/]*\.md$/.test(f));
  const issue = readFileSync(file, "utf8");
  assert.match(issue, /길어서 잘랐습니다/, "control: it is too long");
  assert.ok(todosOf(issue).join("\n").includes(BLOCKED), issue.slice(0, 2000));
  for (const t of tasks) assert.ok(sectionOf(issue, "## AI가 정한 것").includes(`정한 것 ${t.id.slice(2)} `), t.id);
  assert.match(sectionOf(issue, "## 최종 점검"), /✓ 전체 검사 \(VERIFIED\)/);
  assert.match(issue, /## 되돌리기/);
});

test("small-things-folded: both are counted at the top and folded, with all of them inside", () => {
  const findings = [{ severity: "minor", title: "문구가 길다", file: "a.js" }, { severity: "major", title: "이름이 헷갈림" }, { severity: "critical", title: "고친 것", closed: true }];
  const body = bodyOf(runOf([merged(1, { findings, unverified: ["실제 결제", "실제 메일"] }), merged(2, { unverified: ["휴대폰"] })]));
  assert.match(body.split("\n## ")[0], /확인 못 함 3 · 작은 지적 2/);
  const folds = foldsOf(body);
  const [unverified, ...more] = folds.filter((f) => f.head.includes("확인 못 함"));
  assert.equal(more.length, 0);
  assert.match(unverified.head, /3개/);
  for (const line of ["- T-1: 실제 결제", "- T-1: 실제 메일", "- T-2: 휴대폰"]) assert.ok(unverified.inside.includes(line), unverified.inside);
  const small = folds.find((f) => f.head.includes("작은 지적"));
  assert.match(small.head, /2개/);
  for (const line of ["- T-1: 문구가 길다 (a.js)", "- T-1: 이름이 헷갈림"]) assert.ok(small.inside.includes(line), small.inside);
  const open = folds.reduce((text, f) => text.replace(f.inside, ""), body);
  assert.doesNotMatch(open, /실제 결제|휴대폰|문구가 길다/, "only inside the folds");
});

test("small-things-folded: a run with only unchecked things does not say that there is no problem", () => {
  assert.match(bodyOf(runOf([merged(1)])), /문제 없음/, "control");
  const body = bodyOf(runOf([merged(1, { unverified: ["실제 결제"] })]));
  assert.doesNotMatch(body, /문제 없음/);
  assert.match(sectionOf(body, "## 문제"), /확인 못 함 1개/);
});

test("blocked-told: the leader's reason is the to-do, and doing it again alone is not", () => {
  const body = bodyOf(runOf([blockedTask()]));
  const [todo] = todosOf(body);
  assert.ok(todo.includes("T-9 작업 9") && todo.includes(BLOCKED), todo);
  const next = sectionOf(body, "## 문제").split("\n").find((l) => l.includes("다음 할 일"));
  assert.match(next, /먼저.*그대로 다시 맡기면 똑같이 막/);
  assert.match(todosOf(bodyOf(runOf([blockedTask({ leaderBlocked: "" })])))[0], /까닭을 적지 않/);
});

test("blocked-told: a reason that has no room among the to-dos stands with its problem, and each only once", () => {
  const body = bodyOf(runOf([1, 2, 3, 4, 5, 6].map((n) => held(n, { leaderBlocked: `막힌 까닭 ${n}.`, noRetry: true }))));
  for (const n of [1, 2, 3, 4, 5, 6]) assert.equal(body.split(`막힌 까닭 ${n}.`).length - 1, 1, body);
  assert.match(sectionOf(body, "## 문제"), /리더 설명 +막힌 까닭 5\.[\s\S]*리더 설명 +막힌 까닭 6\./);
});

test("blocked-told: a task held for another reason shows it with how to do it again", () => {
  const body = bodyOf(runOf([held(2, { noRetry: true, heldReason: "over 4 hours of work" })]));
  assert.match(todosOf(body)[0], /T-2 작업 2.*over 4 hours of work.*\/pmx-auto T-2 다시/);
  assert.doesNotMatch(body, /똑같이 막/);
});

test("blocked-told: the leader is asked to write what the person has to do", () => {
  const last = leaderPrompt({ id: "T-1", title: "t" }, { words: "w", reviewers: "1", lang: "ko" }, "b").split("\n").at(-1);
  assert.match(last, /BLOCKED: <[^>]*what the person has to do[^>]*>/);
});

test("todo-public: what a task with security details says stays on this computer", () => {
  const run = runOf([blockedTask({ toldSecurity: true, unverified: ["비밀 확인"] }), merged(1)]);
  const [open, local] = [bodyOf(run), bodyOf(run, { publicRepo: false })];
  assert.match(todosOf(open)[0], /T-9.*내 컴퓨터 보고서에/);
  for (const text of [BLOCKED, "비밀 확인"]) {
    assert.ok(!open.includes(text), open);
    assert.ok(local.includes(text), local);
  }
  assert.ok(todosOf(local)[0].includes(BLOCKED));
  assert.match(foldsOf(open).find((f) => f.head.includes("확인 못 함")).inside, /- T-9: .*내 컴퓨터 보고서에/);
});
