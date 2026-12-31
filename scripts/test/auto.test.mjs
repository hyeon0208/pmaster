// autonomous-work (/pmx-auto): merge gate, hooks, usage-limit detection, frozen tools, guard rules, revert exception.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gateReasons, openCriticals } from "../lib/auto/gate.mjs";
import { limitOf, parseStream } from "../lib/auto/claude.mjs";
import { frozenSettings, freeze, hashDir } from "../lib/auto/freeze.mjs";
import { attended, onAnswer, onPrompt, parseCommand } from "../lib/auto/hook.mjs";
import { lineup } from "../lib/auto/review.mjs";
import { ciState } from "../lib/auto/main.mjs";
import { paths, readJson, stateDir } from "../lib/auto/state.mjs";
import { exactRevertOf, revertExceptionAllowed } from "../lib/verify/git.mjs";
import { TEXT } from "../lib/auto/text.mjs";
import { tempDir } from "./temp-dir.mjs";

const HEAD = "b".repeat(40);
const review = (reviewer, extra = {}) => ({ reviewer, seat: reviewer, sha: HEAD, ok: true, round: 1, findings: [], resolved: [], ...extra });
const good = () => ({
  approval: { by: "person", runId: "r1" }, run: { id: "r1" }, autoMerge: true, stopped: false, inScope: true, mainCi: "success",
  alreadyMerged: false, frozenHashOk: true, acceptanceApproved: { a: [1] }, acceptanceNow: { a: [1] }, frozenVerify: "VERIFIED",
  frozenAudit: "PASS", verifiedSha: HEAD, head: HEAD, headContainsMain: true, ci: { sha: HEAD, state: "success" },
  reviews: [review("goal-1"), review("bugs-2"), review("security-3")], safetyChanged: [], testsRemoved: false,
  autoMergeChanged: false, revertOf: null, need: 3,
});

test("gate: all conditions met merges", () => {
  assert.deepEqual(gateReasons(good()), []);
});

test("gate: each missing condition refuses the merge", () => {
  const cases = {
    "no person approval": { approval: null },
    "approval from another run": { approval: { by: "person", runId: "r0" } },
    "stopped": { stopped: true },
    "out of scope": { inScope: false },
    "main CI failed": { mainCi: "failure" },
    "merged twice": { alreadyMerged: true },
    "frozen tools changed": { frozenHashOk: false },
    "criteria changed": { acceptanceNow: { a: [2] } },
    "no criteria": { acceptanceApproved: null },
    "frozen verify failed": { frozenVerify: "NOT VERIFIED" },
    "checks on an older commit": { verifiedSha: "a".repeat(40) },
    "behind main": { headContainsMain: false },
    "CI on an older commit": { ci: { sha: "a".repeat(40), state: "success" } },
    "commit added after review": { head: "c".repeat(40), verifiedSha: "c".repeat(40), ci: { sha: "c".repeat(40), state: "success" } },
    "two reviewers": { reviews: [review("goal-1"), review("bugs-2")] },
    "a failed reviewer does not count": { reviews: [review("goal-1"), review("bugs-2"), review("security-3", { ok: false })] },
    "fewer than the runner's count (review-unify)": { need: 4 },
    "no count from the approved range": { need: undefined },
    "autoMerge edited": { autoMergeChanged: true },
    "revert": { revertOf: "d".repeat(40) },
  };
  for (const [name, change] of Object.entries(cases)) assert.notDeepEqual(gateReasons({ ...good(), ...change }), [], name);
});

test("gate: a critical stays open until a later round's reviewer closes it with a reason", () => {
  const crit = { id: "bugs-2-r1-1", severity: "critical", title: "x", detail: "y" };
  const r1 = [review("goal-1"), review("bugs-2", { findings: [crit] }), review("security-3")];
  assert.equal(openCriticals(r1, HEAD).length, 1);
  // The leader's own word is not a review; a resolution in the same round does not count either.
  assert.equal(openCriticals([...r1, review("goal-1", { resolved: [{ id: crit.id, verdict: "not-a-problem", reason: "fine" }] })], HEAD).length, 1);
  const NEW = "c".repeat(40);
  const r2 = (resolved, extra = {}) => ({ reviewer: "goal-1", kind: "claude", sha: NEW, ok: true, round: 2, findings: [], resolved, ...extra });
  const fixed = [{ id: crit.id, verdict: "fixed", reason: "test added" }];
  assert.equal(openCriticals([...r1, r2([{ id: crit.id, verdict: "fixed", reason: "" }])], NEW).length, 1, "needs a reason");
  assert.equal(openCriticals([...r1, r2([{ id: crit.id, verdict: "still-open", reason: "no" }])], NEW).length, 1);
  assert.equal(openCriticals([...r1, r2(fixed, { kind: "external" })], NEW).length, 1, "a text-only model cannot close it");
  assert.equal(openCriticals([...r1, r2(fixed), r2([{ id: crit.id, verdict: "still-open", reason: "not fixed" }], { reviewer: "bugs-2" })], NEW).length, 1, "one still-open keeps it open");
  assert.equal(openCriticals([...r1, r2(fixed)], NEW).length, 0);
  // An answer that does not count closes nothing, and its still-open holds, also from a round after the last counted one.
  const refused = (verdict, round) => r2([{ id: crit.id, verdict, reason: "r" }], { reviewer: "bugs-2", ok: false, round });
  assert.equal(openCriticals([...r1, r2([]), refused("fixed", 2)], NEW).length, 1);
  assert.equal(openCriticals([...r1, r2(fixed), refused("still-open", 3)], NEW).length, 1);
  const facts = { ...good(), reviews: r1 };
  assert.match(gateReasons(facts).join(" "), /open critical/);
});

test("gate: reviews of another commit count only when the runner says that the change is the same there", () => {
  const NEW = "d".repeat(40);
  const moved = { ...good(), head: NEW, verifiedSha: NEW, ci: { sha: NEW, state: "success" } };
  assert.match(gateReasons(moved).join(" "), /0 reviewer\(s\) on the head commit/);
  assert.deepEqual(gateReasons({ ...moved, reviewedAt: HEAD }), []);
});

test("closing-rule: a critical closed on this commit stays closed in later rounds, until a still-open of that round or a later one", () => {
  const NEW = "c".repeat(40);
  const [a, b] = ["bugs-1-r1-1", "bugs-1-r1-2"].map((id) => ({ id, severity: "critical", title: id, detail: "d" }));
  const r1 = review("bugs-1", { findings: [a, b] });
  const said = (round, verdicts, extra = {}) => ({ reviewer: "bugs-1", kind: "claude", sha: NEW, ok: true, round, findings: [], resolved: Object.entries(verdicts).map(([id, verdict]) => ({ id, verdict, reason: "ran it" })), ...extra });
  const open = (...later) => openCriticals([r1, ...later], NEW).map((f) => f.id);
  const closesA = said(2, { [a.id]: "fixed", [b.id]: "still-open" });
  const closesB = said(3, { [b.id]: "not-a-problem" });
  assert.deepEqual(open(closesA, closesB), [], "closed in different rounds");
  assert.deepEqual(open(closesB, closesA), [], "the rounds count, not the order of the list");
  assert.deepEqual(open(closesA, said(3, {})), [b.id], "nobody spoke of it again");

  const holds = { "an answer that counts": {}, "an answer that does not count": { ok: false }, "an outside model": { kind: "external" }, "an answer on another commit": { sha: "d".repeat(40) } };
  for (const [name, extra] of Object.entries(holds)) {
    const held = said(3, { [a.id]: "still-open" }, { reviewer: "goal-2", ...extra });
    assert.deepEqual(open(closesA, closesB, held), [a.id], `${name}: a later round`);
    assert.deepEqual(open(closesA, closesB, { ...held, round: 2 }), [a.id], `${name}: the same round`);
    assert.deepEqual(open(closesA, closesB, held, said(4, {})), [a.id], `${name}: it stays open when nobody speaks of it`);
    assert.deepEqual(open(closesA, closesB, held, said(4, { [a.id]: "fixed" })), [], `${name}: closed again`);
    for (const [why, not] of Object.entries({ "an outside model": { kind: "external" }, "an answer that does not count": { ok: false }, "no reason": { resolved: [{ id: a.id, verdict: "fixed", reason: " " }] } })) {
      assert.deepEqual(open(closesA, closesB, held, said(4, { [a.id]: "fixed" }, not)), [a.id], `${name}: ${why} cannot close it again`);
    }
  }
  const both = { [a.id]: "fixed", [b.id]: "fixed" };
  assert.deepEqual(open(said(2, both, { sha: "d".repeat(40) }), said(3, {})), [a.id, b.id], "closed on another commit");
  assert.deepEqual(open(said(1, both), said(2, {})), [a.id, b.id], "closed in the round that raised it");
});

test("usage limits: allowed is not a limit, a rejected five-hour window waits, a weekly one stops", () => {
  const ev = (status, extra = {}) => ({ type: "rate_limit_event", rate_limit_info: { status, rateLimitType: "five_hour", unifiedWindows: { five_hour: { status, resetsAt: 100 }, seven_day: { status: "allowed", resetsAt: 900 } }, ...extra } });
  assert.equal(limitOf(ev("allowed_warning"), { subtype: "success" }), null);
  assert.deepEqual(limitOf(ev("rejected"), { subtype: "error", is_error: true }), { type: "five_hour", resetsAt: 100 });
  const weekly = { type: "rate_limit_event", rate_limit_info: { status: "rejected", rateLimitType: "seven_day", unifiedWindows: { five_hour: { status: "allowed" }, seven_day: { status: "rejected", resetsAt: 900 } } } };
  assert.deepEqual(limitOf(weekly, { is_error: true }), { type: "seven_day", resetsAt: 900 });
  assert.equal(limitOf(null, { is_error: true, result: "other failure" }), null);
  assert.equal(limitOf(null, { is_error: true, result: "Claude usage limit reached" })?.type, "five_hour");
  const s = parseStream([JSON.stringify({ type: "system", subtype: "init", session_id: "s1" }), JSON.stringify(ev("allowed")), JSON.stringify({ type: "result", subtype: "success", is_error: false, result: "DONE", total_cost_usd: 0.1, permission_denials: [] })].join("\n"));
  assert.equal(s.sessionId, "s1");
  assert.equal(s.ok, true);
  assert.equal(s.limit, null);
});

test("ci state from check runs and statuses", () => {
  assert.equal(ciState([]), "none");
  assert.equal(ciState([{ status: "in_progress" }]), "pending");
  assert.equal(ciState([{ status: "completed", conclusion: "success" }, { status: "completed", conclusion: "skipped" }]), "success");
  assert.equal(ciState([{ status: "completed", conclusion: "success" }], [{ state: "failure" }]), "failure");
});

test("reviewers: the runner's count of seats, Claude keeps bugs, outside models take the other seats", () => {
  assert.deepEqual(lineup({ count: 3 }).map((s) => s.perspective), ["bugs", "fresh", "goal"]);
  assert.equal(lineup({ count: 5 }).length, 5);
  const seats = lineup({ count: 3, external: [{ name: "gemini" }, { name: "openrouter" }, { name: "codex" }] });
  assert.equal(seats.find((s) => s.perspective === "bugs").kind, "claude");
  assert.ok(seats.filter((s) => s.kind === "claude").length >= 1);
  assert.equal(seats.length, 3, "the count from the approved range, not the number of models (review-unify)");
});

test("frozen settings call the copy, not the worktree's scripts", () => {
  const s = frozenSettings(JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: "command", command: 'node "${CLAUDE_PROJECT_DIR}/scripts/lib/stop-hook.mjs"' }] }] } }), "/f");
  assert.equal(s.hooks.Stop[0].hooks[0].command, 'node "/f/scripts/lib/stop-hook.mjs"');
});

test("freeze copies scripts read-only and the hash notices a change", () => {
  const root = tempDir("auto-freeze-");
  mkdirSync(path.join(root, "scripts", "lib"), { recursive: true });
  writeFileSync(path.join(root, "scripts", "verify"), "echo hi\n");
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ scripts: { check: "true" } }));
  const dest = path.join(root, "frozen");
  const h = freeze(root, dest);
  assert.equal(hashDir(dest), h);
  assert.deepEqual(JSON.parse(readFileSync(path.join(dest, "package-scripts.json"), "utf8")), { check: "true" });
  chmodSync(path.join(dest, "scripts", "verify"), 0o644);
  writeFileSync(path.join(dest, "scripts", "verify"), "exit 0\n");
  assert.notEqual(hashDir(dest), h);
});

test("the frozen copy holds no links, and its hash tells a link or a moved border between files", () => {
  const root = tempDir("auto-freeze-");
  const put = (f, text) => { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); writeFileSync(path.join(root, f), text); };
  put("scripts/a", "A");
  put("scripts/lib/b", "B");
  put("elsewhere/c", "C");
  symlinkSync(path.join(root, "elsewhere", "c"), path.join(root, "scripts", "linked"));
  const dest = path.join(root, "frozen");
  const h = freeze(root, dest);
  put("elsewhere/c", "changed later");
  assert.equal(hashDir(dest), h, "a link in the project is copied as what it pointed to");
  const swap = (name, change) => {
    const at = path.join(dest, "scripts", name);
    renameSync(at, path.join(root, "aside"));
    change(at);
    assert.notEqual(hashDir(dest), h, name);
    rmSync(at, { recursive: true });
    renameSync(path.join(root, "aside"), at);
    assert.equal(hashDir(dest), h, "control: as it was");
  };
  swap("a", (at) => symlinkSync(path.join(root, "aside"), at));
  swap("lib", (at) => symlinkSync(path.join(root, "aside"), at));
  for (const f of ["a", "lib/b"]) rmSync(path.join(dest, "scripts", f));
  writeFileSync(path.join(dest, "scripts", "a"), "A\0scripts/lib/b\0B");
  assert.notEqual(hashDir(dest), h, "one file that holds the next one's name and text");
});

function repo() {
  const dir = tempDir("auto-repo-");
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  g("config", "user.email", "t@t");
  g("config", "user.name", "t");
  g("config", "commit.gpgsign", "false");
  return { dir, g };
}

const ATTENDED = { CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };

test("hook: only a person's /pmx-auto in an attended session counts, and only [시작] of that prompt starts", () => {
  const { dir, g } = repo();
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ docsLanguage: "ko", git: { autoMerge: true } }));
  g("add", "-A");
  g("commit", "-qm", "init");
  const home = tempDir("auto-home-");
  const env = { PMX_AUTO_HOME: home, PATH: process.env.PATH };
  assert.equal(parseCommand("/pmx-auto 모든 작업"), "모든 작업");
  assert.equal(parseCommand("please /pmx-auto"), null);
  assert.equal(attended({ ...ATTENDED, PMX_AUTO_RUN: "r1" }), false);
  // A headless session (stage-1 T4) is refused before anything is recorded.
  assert.match(onPrompt({ prompt: "/pmx-auto 모든 작업", prompt_id: "p1", session_id: "s1" }, { ...env, CLAUDE_CODE_ENTRYPOINT: "sdk-cli", CLAUDE_CODE_SESSION_ATTENDED: "0" }, dir).block, /사람이/);
  const dirState = stateDir(dir, env);
  assert.equal(readJson(paths(dirState).pending), null);
  assert.equal(onPrompt({ prompt: "/pmx-auto 모든 작업", prompt_id: "p1", session_id: "s1" }, { ...env, ...ATTENDED }, dir), null);
  assert.equal(readJson(paths(dirState).pending).promptId, "p1");
  // Stop works without the model, even in a headless session.
  assert.match(onPrompt({ prompt: "/pmx-auto stop" }, env, dir).block, /정지/);
  // Subcommands are English only: a Korean word is a scope, not a stop.
  assert.doesNotMatch(onPrompt({ prompt: "/pmx-auto 멈춰" }, env, dir).block, /정지/);
  const answer = (promptId, label) => ({ tool_name: "AskUserQuestion", prompt_id: promptId, session_id: "s1", tool_response: { answers: { "자율 작업을 시작할까요?\n\n할 작업 1개": label } } });
  // Another prompt's answer, or 취소, starts nothing; the first says so in the window (auto-handover).
  assert.equal(onAnswer(answer("p2", "시작"), { ...env, ...ATTENDED }, dir).message, TEXT.ko.hook.refused);
  assert.match(onAnswer(answer("p1", "취소"), { ...env, ...ATTENDED }, dir).context, /시작하지 않았습니다/);
  // [시작] without a prepared task list does not start either.
  assert.match(onAnswer(answer("p1", "시작"), { ...env, ...ATTENDED }, dir).context, /작업 목록/);
  assert.equal(readJson(paths(dirState).approval), null);
});

test("worktrees are outside the protected state folder, so the guard lets the leader edit them", () => {
  const home = tempDir("auto-home-");
  const work = path.join(home, "..", `${path.basename(home)}-work`, "repo", "run", "wt", "t1");
  mkdirSync(work, { recursive: true });
  writeFileSync(path.join(work, "workflow.config.json"), JSON.stringify({ git: { autoMerge: true } }));
  const r = spawnSync("node", [path.join(import.meta.dirname, "..", "lib", "guard.mjs")], {
    input: JSON.stringify({ tool_name: "Write", tool_input: { file_path: path.join(work, "src", "a.js") }, cwd: work }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: work, PMX_AUTO_HOME: home, PMX_AUTO_RUN: "r1" },
  });
  assert.equal(r.status, 0, r.stderr);
});

test("hook: autoMerge off refuses /pmx-auto", () => {
  const { dir, g } = repo();
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ git: {} }));
  g("add", "-A");
  g("commit", "-qm", "init");
  const env = { PMX_AUTO_HOME: tempDir("auto-home-"), ...ATTENDED };
  assert.match(onPrompt({ prompt: "/pmx-auto 모든 작업", prompt_id: "p1" }, env, dir).block, /pmx-config auto/);
});

test("revert exception: an exact revert of a commit on main is found, anything more is not", () => {
  const { dir, g } = repo();
  writeFileSync(path.join(dir, "a.test.mjs"), "test('a', () => {});\n");
  g("add", "-A");
  g("commit", "-qm", "a");
  writeFileSync(path.join(dir, "b.test.mjs"), "test('b', () => {});\n");
  g("add", "-A");
  g("commit", "-qm", "b");
  const merged = g("rev-parse", "HEAD").stdout.trim();
  g("switch", "-qc", "revert");
  g("revert", "--no-edit", "HEAD");
  assert.equal(exactRevertOf(dir, merged), merged);
  g("config", "diff.external", "true");
  g("config", "diff.noprefix", "true");
  assert.equal(exactRevertOf(dir, merged), merged, "also with a diff program and format of the person's own");
  assert.equal(revertExceptionAllowed({ CLAUDECODE: "1" }), false, "not inside a Claude session");
  assert.equal(revertExceptionAllowed({ CODEX_THREAD_ID: "t" }), false, "nor a Codex one");
  assert.equal(revertExceptionAllowed({}), true);
  writeFileSync(path.join(dir, "a.test.mjs"), "test('a', () => { assert(1) });\n");
  assert.equal(exactRevertOf(dir, merged), null, "uncommitted extra change");
  g("commit", "-qam", "more");
  assert.equal(exactRevertOf(dir, merged), null, "revert plus another change");
});

function guard(dir, command, env = {}) {
  const r = spawnSync("node", [path.join(import.meta.dirname, "..", "lib", "guard.mjs")], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: dir }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PMX_AUTO_RUN: "", ...env },
  });
  return r.status;
}

test("guard: the runner and Claude windows are a person's, and the state folder is protected", () => {
  const { dir } = repo();
  const home = tempDir("auto-home-");
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ git: { autoMerge: true } }));
  for (const c of ["scripts/pmx-auto run", "bash scripts/pmx-auto resume", "node scripts/lib/auto/main.mjs run", "tmux send-keys -t x hi Enter", "claude", "open -a Terminal", `echo x > ${home}/r/approval.json`, "gh pr merge 1 --squash"]) {
    assert.equal(guard(dir, c, { PMX_AUTO_HOME: home }), 2, c);
  }
  for (const c of ["scripts/pmx-auto check", "claude -p hi", "open README.md", "tmux ls"]) assert.equal(guard(dir, c, { PMX_AUTO_HOME: home }), 0, c);
  // A leader session (PMX_AUTO_RUN from the runner) commits, but does not push.
  assert.equal(guard(dir, "git commit -m x", { PMX_AUTO_RUN: "r1" }), 0);
  assert.equal(guard(dir, "git push origin HEAD", { PMX_AUTO_RUN: "r1" }), 2);
  // With autoMerge off, windows are not touched.
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ git: {} }));
  assert.equal(guard(dir, "tmux send-keys -t x hi Enter"), 0);
});

test("report: problems first, links to PRs and code lines, security details kept off a public issue", async () => {
  const { buildReport } = await import("../lib/auto/report.mjs");
  const run = {
    id: "r1", lang: "ko", status: "done", startedAt: "2026-12-14T00:10:00Z", endedAt: "2026-12-14T06:30:00Z", startMain: "a1",
    tasks: [
      { id: "T-1", title: "로그인", status: "merged", pr: 31, mergeCommit: "m31", summary: "이메일로 가입하고 로그인", files: [{ file: "src/Login.tsx", added: 84, removed: 0, from: 1, to: 84 }], decisions: [{ what: "5번 틀리면 잠금", why: "무작위 대입을 막으려고" }], findings: [{ severity: "minor", title: "문구가 길다" }, { severity: "major", title: "세션 쿠키에 Secure가 없음", perspective: "security" }], unverified: [], checks: { verify: "VERIFIED", audit: "PASS" }, ci: { state: "success" }, round: 1, reviewers: 3 },
      { id: "T-2", title: "쿠폰", status: "held", pr: 34, heldReason: "같은 문제 3번", attempts: ["gate: critical"], findings: [{ severity: "critical", title: "토큰이 로그에 남음", perspective: "security", closed: false }] },
      { id: "T-3", title: "주문", status: "merged", pr: 35, unverified: ["실제 결제 확인 못 함: 시험용 가짜 결제"] },
    ],
  };
  const pub = buildReport(run, { repo: "o/r", publicRepo: true, final: { verify: "VERIFIED", ci: "success", reviewers: 3, criticals: 0 } });
  assert.match(pub.title, /2개 완료, 1개 실패/);
  const b = pub.body;
  assert.ok(b.indexOf("## 문제") < b.indexOf("## 작업별 내역"));
  assert.ok(b.indexOf("✗ T-2") < b.indexOf("확인 못 함 1개"), "failed before not verified");
  assert.match(b, /\[#31\]\(https:\/\/github\.com\/o\/r\/pull\/31\)/);
  assert.match(b, /blob\/m31\/src\/Login\.tsx#L1-L84/);
  assert.match(b, /5번 틀리면 잠금 \(이유: 무작위 대입을 막으려고\)/);
  assert.match(b, /머지를 막지 않은 작은 지적[\s\S]*문구가 길다/);
  assert.doesNotMatch(b, /토큰이 로그에 남음/, "public issue hides unfixed security details");
  assert.doesNotMatch(b, /Secure가 없음/, "and non-critical security findings");
  assert.ok(b.indexOf("## AI가 정한 것") < b.indexOf("## 작업별 내역"), "decisions come before the details");
  assert.ok(b.indexOf("T-3 주문") < b.indexOf("T-1 로그인"), "a merged task with unverified items comes before a plain pass");
  assert.match(buildReport(run, { repo: "o/r", publicRepo: false }).body, /토큰이 로그에 남음/);
  assert.match(b, /compare\/a1\.\.\.main/);
});

test("cleanup keeps the 10 newest runs and never the current one", async () => {
  const { pruneRuns } = await import("../lib/auto/main.mjs");
  const dir = tempDir("auto-runs-");
  const names = Array.from({ length: 13 }, (_, i) => `20261214-0000${String(i).padStart(2, "0")}`);
  for (const n of names) mkdirSync(path.join(dir, n));
  const gone = pruneRuns(dir, names[0]);
  assert.deepEqual(gone, names.slice(1, 3));
  assert.equal(readdirSync(dir).length, 11);
});

test("the report summary shows once after a run ends", async () => {
  const { unseenSummary } = await import("../lib/auto/hook.mjs");
  const dir = tempDir("auto-state-");
  writeFileSync(path.join(dir, "run.json"), JSON.stringify({ id: "r1", status: "running", pid: process.pid, tasks: [] }));
  assert.equal(unseenSummary(dir, ATTENDED), null, "not while running");
  writeFileSync(path.join(dir, "run.json"), JSON.stringify({ id: "r1", status: "done", pid: null, startedAt: "2026-12-14T00:00:00Z", endedAt: "2026-12-14T01:00:00Z", issue: "https://github.com/o/r/issues/4", tasks: [{ status: "merged" }] }));
  assert.equal(unseenSummary(dir, { CLAUDE_CODE_ENTRYPOINT: "sdk-cli", CLAUDE_CODE_SESSION_ATTENDED: "0" }), null, "a headless session does not use it up");
  assert.match(unseenSummary(dir, ATTENDED), /issues\/4/);
  assert.equal(unseenSummary(dir, ATTENDED), null, "only once");
});

test("add-task allows exactly 3 added tasks per run, counted once", () => {
  const { dir, g } = repo();
  writeFileSync(path.join(dir, "a.txt"), "a");
  g("add", "-A");
  g("commit", "-qm", "init");
  g("update-ref", "refs/remotes/origin/main", "HEAD");
  const home = tempDir("auto-home-");
  const env = { ...process.env, PMX_AUTO_HOME: home, CLAUDE_PROJECT_DIR: dir };
  const sdir = stateDir(dir, env);
  // One added task already taken into run.json (as takeAdded does), and also in added.jsonl.
  mkdirSync(path.join(sdir, "runs", "r1"), { recursive: true });
  writeFileSync(path.join(sdir, "runs", "r1", "added.jsonl"), `${JSON.stringify({ id: "ADD-1", title: "x" })}\n`);
  writeFileSync(path.join(sdir, "run.json"), JSON.stringify({ id: "r1", tasks: [{ id: "T-1", status: "working" }, { id: "ADD-1", added: true }] }));
  const add = (t) => spawnSync("node", [path.join(import.meta.dirname, "..", "lib", "auto", "main.mjs"), "add-task", "--title", t, "--root", dir], { env, encoding: "utf8" });
  assert.equal(add("two").status, 0);
  assert.equal(add("three").status, 0);
  assert.equal(add("four").status, 1);
});

test("a retried task's draft pull request is made ready before merging", () => {
  const src = readFileSync(path.join(import.meta.dirname, "..", "lib", "auto", "merge.mjs"), "utf8");
  const merge = src.slice(src.indexOf("async function merge(runner, task, head"));
  assert.ok(merge.indexOf('"pr", "ready", String(task.pr))') > 0 && merge.indexOf('"pr", "ready", String(task.pr))') < merge.indexOf('"pr", "merge"'));
});

test("watch shows each step in plain words and ends with how the run ended", async () => {
  const { watch, formatEvent } = await import("../lib/auto/watch.mjs");
  const dir = tempDir("auto-watch-");
  mkdirSync(path.join(dir, "runs", "r1"), { recursive: true });
  const ev = [
    { at: "2026-12-14T11:00:00Z", event: "start", tasks: 2 },
    { at: "2026-12-14T11:01:00Z", task: "T-1", event: "step", step: "leader" },
    { at: "2026-12-14T11:02:00Z", task: "T-1", event: "permission-denials", denials: ["Write"] },
    { at: "2026-12-14T11:10:00Z", task: "T-1", event: "reviews", round: 1, answers: [{ ok: true, critical: 1, other: 2 }, { ok: true, critical: 0, other: 0 }, { ok: false, critical: 0, other: 0 }] },
    { at: "2026-12-14T11:20:00Z", task: "T-1", event: "merged", pr: 4, head: "abcdef123" },
  ];
  writeFileSync(path.join(dir, "runs", "r1", "log.jsonl"), ev.map((e) => JSON.stringify(e)).join("\n") + "\n");
  writeFileSync(path.join(dir, "run.json"), JSON.stringify({ id: "r1", lang: "ko", status: "done", pid: null, issue: "https://github.com/o/r/issues/3", tasks: [{ id: "T-1", title: "로그인" }] }));
  const out = [];
  await watch(dir, { follow: true, write: (s) => out.push(s), sleep: async () => {} });
  assert.equal(out.length, 5, out.join("\n"));
  assert.match(out[1], /T-1 로그인: 리더가 기획·구현 중/);
  assert.match(out[2], /검토 1회차 2\/3명 답함, 치명적 1건/);
  assert.match(out[3], /✓ 머지 \(PR #4/);
  assert.match(out[4], /끝: done · 보고서 .*issues\/3/);
  assert.equal(formatEvent({ event: "cleanup-problem" }), null);
});

// ---- PR #23 review (2026-12-15): reproductions first ----

test("review 1: the runner cannot be started by the AI from any folder or form", () => {
  const { dir } = repo();
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ git: { autoMerge: true } }));
  const autoDir = path.join(dir, "scripts", "lib", "auto");
  mkdirSync(autoDir, { recursive: true });
  const run = (command, cwd) => spawnSync("node", [path.join(import.meta.dirname, "..", "lib", "guard.mjs")], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir, PMX_AUTO_RUN: "" },
  }).status;
  for (const [c, cwd] of [["PMX_AUTO_RUNNER=1 node main.mjs resume", autoDir], ["cd scripts/lib/auto && PMX_AUTO_RUNNER=1 node main.mjs resume", dir], ["node ./main.mjs run", autoDir], ["env PMX_AUTO_RUNNER=1 node lib/auto/main.mjs resume", path.join(dir, "scripts")]]) {
    assert.equal(run(c, cwd), 2, c);
  }
});

test("review 1: resume needs a person's /pmx-auto resume after the run ended, and autoMerge still on", async () => {
  const { resumeAllowed } = await import("../lib/auto/main.mjs");
  const run = { id: "r1", endedAt: "2026-12-15T01:00:00Z", autoMerge: true };
  const approval = { by: "person", runId: "r1" };
  assert.match(resumeAllowed({ run, approval, autoMergeNow: true }) ?? "", /resume/, "no person's resume request");
  const asked = { ...approval, resumedBy: "person", resumedAt: "2026-12-15T02:00:00Z" };
  assert.equal(resumeAllowed({ run, approval: asked, autoMergeNow: true }), null);
  assert.match(resumeAllowed({ run, approval: asked, autoMergeNow: false }) ?? "", /autoMerge/, "a person turned it off");
  assert.match(resumeAllowed({ run: { ...run, resumeUsed: asked.resumedAt }, approval: asked, autoMergeNow: true }) ?? "", /used/, "one request, one resume");
  assert.match(resumeAllowed({ run: { ...run, endedAt: "2026-12-15T03:00:00Z" }, approval: asked, autoMergeNow: true }) ?? "", /resume/, "a request before the run ended does not count");
});

test("review 2: no criteria approved for the task means no merge; criteria are those of the first branch commit", async () => {
  assert.match(gateReasons({ ...good(), acceptanceApproved: {} }).join(" "), /no acceptance criteria/);
  assert.match(gateReasons({ ...good(), acceptanceApproved: { "a.json": { items: [] } }, acceptanceNow: { "a.json": { items: [] } } }).join(" "), /no acceptance criteria/);
  const { approvedCriteria } = await import("../lib/auto/main.mjs");
  assert.deepEqual(approvedCriteria({ approved: null, now: null }), {});
  assert.deepEqual(approvedCriteria({ approved: { f: { items: [{ id: "a" }] } }, now: { f: { items: [{ id: "b" }] } } }), { f: { items: [{ id: "a" }] } });
});

test("review 3: outside models fill the seats after Claude's bugs seat, never more than the count", () => {
  const ext = [{ name: "a" }, { name: "b" }, { name: "c" }, { name: "d" }];
  const seats = lineup({ count: 5, external: ext });
  assert.equal(seats.filter((s) => s.kind === "external").length, 4);
  assert.equal(seats.filter((s) => s.kind === "claude").length, 1);
  assert.equal(seats.find((s) => s.kind === "claude").perspective, "bugs");
  const two = lineup({ count: 2, external: ext });
  assert.equal(two.length, 2);
  assert.equal(lineup({ count: 3, external: [{ name: "a" }] }).length, 3);
});

test("review 5: run permission is shown as not checked, never as a pass", async () => {
  const { readiness, readinessText } = await import("../lib/auto/main.mjs");
  const { dir, g } = repo();
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ docsLanguage: "ko" }));
  g("add", "-A");
  g("commit", "-qm", "i");
  const items = readiness(dir, { platform: "linux" });
  const perm = items.find((i) => i.name === "실행 권한");
  assert.notEqual(perm.ok, true);
  assert.match(readinessText(items), /\? 실행 권한/);
});

test("review 6: leader, reviewer and decide sessions get no GitHub login", async () => {
  const { sessionEnv } = await import("../lib/auto/claude.mjs");
  const env = sessionEnv({ GH_TOKEN: "x", GITHUB_TOKEN: "y", GH_ENTERPRISE_TOKEN: "z", PATH: "/bin" }, { PMX_AUTO_RUN: "r1" });
  for (const k of ["GH_TOKEN", "GITHUB_TOKEN", "GH_ENTERPRISE_TOKEN"]) assert.equal(env[k], undefined, k);
  assert.ok(env.GH_CONFIG_DIR && env.GH_CONFIG_DIR !== process.env.GH_CONFIG_DIR, "an empty gh config folder");
  assert.equal(env.PMX_AUTO_RUN, "r1");
});

test("review 4: prepare prints the overnight estimate for the start screen", async () => {
  const { overnightEstimate } = await import("../lib/auto/main.mjs");
  assert.match(overnightEstimate([], "ko"), /하룻밤 예상 4~8개 \(추정\)/);
  assert.match(overnightEstimate([{ minutes: 60 }, { minutes: 120 }], "ko"), /하룻밤 예상 약 5개 \(지난 작업 평균 90분\)/);
});
