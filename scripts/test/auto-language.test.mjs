// auto-language: what a person reads of /pmx-auto (start screen, hook answers, progress, report, runner texts) is in
// docsLanguage (en, ko, zh; missing or unknown is en). Korean wording is covered by the older tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { onAnswer, onPrompt, unseenSummary } from "../lib/auto/hook.mjs";
import * as runner from "../lib/auto/main.mjs";
import * as report from "../lib/auto/report.mjs";
import { rangeProblem } from "../lib/auto/review.mjs";
import { paths, readJson, stateDir, writeJson } from "../lib/auto/state.mjs";
import { configLang, TEXT, textOf } from "../lib/auto/text.mjs";
import { watch } from "../lib/auto/watch.mjs";
import { tempDir } from "./temp-dir.mjs";

const scripts = path.join(import.meta.dirname, "..");
const HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/;
const HAN = /[\u4e00-\u9fff]/;
const LANGS = ["en", "zh"];
const tmp = (p) => tempDir(p);
const T0 = "2026-12-14T00:10:00Z";
const T1 = "2026-12-14T06:30:00Z";

// Never the real run's state or login: an own state folder and a gh that fails unless a test replaces it.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];
process.env.PMX_AUTO_HOME = tmp("auto-lang-home-");
const ATTENDED = { PMX_AUTO_HOME: process.env.PMX_AUTO_HOME, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
const PATH = process.env.PATH;
function fakeBin(files) {
  const bin = tmp("auto-lang-bin-");
  for (const [name, body] of Object.entries(files)) {
    writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`);
    chmodSync(path.join(bin, name), 0o755);
  }
  process.env.PATH = `${bin}:${PATH}`;
}
fakeBin({ gh: "exit 1" });

const inLang = (text, lang, label = "") => {
  assert.doesNotMatch(text, HANGUL, `${lang} ${label}\n${text}`);
  if (lang === "zh") assert.match(text, HAN, `${label}\n${text}`);
  else assert.doesNotMatch(text, HAN, `${label}\n${text}`);
};

function repo(config) {
  const dir = tmp("auto-lang-");
  const g = (...a) => {
    const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  g("init", "-q", "-b", "main");
  g("config", "user.email", "t@example.com");
  g("config", "user.name", "t");
  g("config", "commit.gpgsign", "false");
  if (config !== undefined) writeFileSync(path.join(dir, "workflow.config.json"), typeof config === "string" ? config : JSON.stringify(config));
  g("add", "-A");
  g("commit", "-qm", "init", "--allow-empty");
  return { dir, g, p: paths(stateDir(dir)) };
}
const on = (lang) => ({ docsLanguage: lang, git: { autoMerge: true } });
const ask = (dir, prompt, env = ATTENDED) => onPrompt({ prompt, prompt_id: "p1", session_id: "s1" }, env, dir);
const answer = (dir, question, label) => onAnswer({ tool_name: "AskUserQuestion", prompt_id: "p1", session_id: "s1", tool_response: { answers: { [question]: label } } }, ATTENDED, dir);

function prepared(lang) {
  const r = repo(on(lang));
  assert.equal(ask(r.dir, "/pmx-auto all"), null);
  writeFileSync(path.join(r.dir, "TASKS.md"), "# Tasks\n\n## Planned\n\n## In Progress\n\n## Completed\n");
  const file = path.join(tmp("auto-lang-tasks-"), "tasks.json");
  writeFileSync(file, JSON.stringify({ tasks: [{ id: "T-1", title: "Login", why: "w" }, { id: "T-2", title: "Cart", why: "w", depends: ["T-1"], dependsWhy: "needs login" }], notes: ["a note"], reviewers: "1-2" }));
  const out = spawnSync(process.execPath, [path.join(scripts, "lib", "auto", "main.mjs"), "prepare", "--tasks", file, "--root", r.dir], { encoding: "utf8", env: process.env });
  assert.equal(out.status, 0, out.stderr);
  return { ...r, out: out.stdout };
}

test("start-question: prepare prints the start screen in the docs language and only that language's pair starts", () => {
  for (const lang of LANGS) {
    const { dir, p, out } = prepared(lang);
    const s = textOf(lang).start;
    inLang(out, lang, "prepare");
    for (const w of [s.question, s.start, s.change, s.cancel, "T-1 Login", "needs login", "a note"]) assert.ok(out.includes(w), `${w}\n${out}`);
    // Another language's question, or other words with a start answer: nothing starts, and the window is told.
    for (const [q, a] of [[TEXT.ko.start.question, TEXT.ko.start.start], [`${s.question.slice(0, -1)} now`, s.start]]) {
      inLang(answer(dir, q, a)?.context ?? "", lang, "mismatch");
      assert.equal(readJson(p.approval), null, q);
    }
    assert.equal(answer(dir, "Which color?", "Blue"), null, "another question is not about the start");
    inLang(answer(dir, `${s.question}\n\nx`, s.cancel).context, lang, "cancel");
    assert.equal(readJson(p.approval), null);
    inLang(answer(dir, out.slice(out.indexOf(`\n${s.question}\n`) + 1), s.start).context, lang, "started");
    const approval = readJson(p.approval);
    assert.equal(approval.by, "person");
    assert.equal(approval.lang, lang);
    assert.equal(approval.reviewers, "1-2");
  }
  assert.doesNotMatch(readFileSync(path.join(scripts, "..", ".claude", "skills", "pmx-auto", "SKILL.md"), "utf8"), HANGUL);
});

test("hook-answers: stop, status, report, resume and the refusals are in the docs language", () => {
  for (const lang of LANGS) {
    const { dir, p } = repo(on(lang));
    const block = (prompt, env) => ask(dir, prompt, env).block;
    for (const c of ["status", "report", "resume", "stop"]) inLang(block(`/pmx-auto ${c}`), lang, c);
    inLang(block("/pmx-auto x", { ...ATTENDED, CLAUDE_CODE_ENTRYPOINT: "sdk-cli" }), lang, "headless");
    const run = { id: "r1", lang, status: "running", pid: process.pid, startedAt: T0, issue: "https://example.com/4", tasks: [{ title: "a", status: "merged" }, { title: "b", status: "working", step: "leader" }] };
    writeJson(p.run, run);
    for (const c of ["status", "report", "resume", "more work"]) inLang(block(`/pmx-auto ${c}`), lang, `running ${c}`);
    // What is said about a run is in the run's language, also when the setting changed since.
    const other = lang === "en" ? "zh" : "en";
    writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify(on(other)));
    inLang(block("/pmx-auto status"), lang, "run language");
    writeJson(p.run, { ...run, status: "done", pid: null, endedAt: T1 });
    inLang(unseenSummary(stateDir(dir), ATTENDED, other), lang, "finished");
    const off = repo({ docsLanguage: lang });
    inLang(ask(off.dir, "/pmx-auto x").block, lang, "off");
  }
});

test("check-screen: the readiness check is in the docs language on every platform", () => {
  fakeBin({
    gh: `case "$*" in\n"auth status") exit 1;;\n"repo view"*) echo '{"nameWithOwner":"o/r","defaultBranchRef":{"name":"main"}}';;\n*rules*) echo '[{"type":"pull_request","parameters":{"required_approving_review_count":1}}]';;\n*protection*) echo '{}';;\n*) echo 1;;\nesac`,
    pmset: "echo InternalBattery",
  });
  try {
    for (const lang of LANGS) {
      const { dir } = repo({ docsLanguage: lang });
      for (const platform of ["darwin", "win32", "linux"]) {
        const items = runner.readiness(dir, { platform });
        assert.ok(items.length >= 12, `${platform}: ${items.length}`);
        for (const i of items) inLang(i.fix, lang === "zh" ? "zh" : "en", i.name);
        inLang(items.map((i) => i.name).join("\n"), lang, platform);
        inLang(runner.readinessText(items, lang), lang, platform);
      }
    }
  } finally {
    fakeBin({ gh: "exit 1" });
  }
});

const FAILED = { head: "abcdef1234567", verify: "INCONCLUSIVE", audit: "PASS", failed: [{ name: "check x", status: "flaky", tests: ["loses the race"], more: 2 }], more: 3, dir: "/tmp/checks/a" };
const fullRun = (lang) => ({
  id: "r1", lang, status: "done", startedAt: T0, endedAt: T1, startMain: "a1", issue: "https://example.com/4",
  tasks: [
    { id: "T-1", title: "Login", why: "w", status: "merged", pr: 31, mergeCommit: "m31", summary: "s", failedChecks: [FAILED], files: Array.from({ length: 41 }, (_, i) => ({ file: `f${i}`, added: 1, removed: 0, from: 1, to: 2 })), decisions: [{ what: "lock", why: "safe" }], findings: [{ severity: "minor", title: "long text" }, { severity: "major", title: "SECRET-MAJOR", perspective: "security" }, { severity: "critical", title: "fixed one", closed: true }], checks: { verify: "VERIFIED", audit: "PASS" }, ci: { state: "success" }, round: 1, reviewers: 3 },
    { id: "T-2", title: "Coupon", status: "held", pr: 34, heldReason: "over 4 hours of work", attempts: ["gate"], failedChecks: [FAILED], blocks: [{ tool: "Write", path: "x", reason: "guard" }], leaderBlocked: "no key", findings: [{ severity: "critical", title: "SECRET-CRITICAL", perspective: "security", closed: false }, { severity: "critical", title: "open one", file: "a.js", line: 3 }] },
    { id: "T-3", title: "Order", status: "merged", pr: 35, unverified: ["a fake payment"] },
    { id: "T-4", title: "Refund", status: "skipped" },
    { id: "T-5", title: "Later", status: "todo" },
    { id: "T-6", title: "Stock", status: "working", failedChecks: [{ ...FAILED, dir: null, passedLater: true }, FAILED] },
  ],
});

test("report-text: every part of the report and the short summary is in the run's language; security details stay private", () => {
  for (const lang of LANGS) {
    const t = textOf(lang).report;
    const final = { verify: "NOT VERIFIED", ci: "failure", reviewers: 3, criticals: 1, failed: textOf(lang).runner.securityLocal, secret: ["SECRET-FINAL"], failedCheck: FAILED };
    for (const f of [null, final, { ...final, verify: "VERIFIED", failed: null }]) {
      const pub = report.buildReport(fullRun(lang), { repo: "o/r", publicRepo: true, final: f });
      inLang(pub.title, lang, "title");
      inLang(pub.body, lang, "public");
      assert.doesNotMatch(pub.body, /SECRET-/);
      assert.ok(pub.body.indexOf(t.problems) > 0 && pub.body.indexOf(t.problems) < pub.body.indexOf(t.details), "problems first");
      inLang(report.buildReport(fullRun(lang), { repo: "o/r", final: f }).body, lang, "local");
    }
    for (const extra of [{ status: "running", endedAt: undefined }, { status: "stopped", stopReason: "x" }, { status: "failed", error: "x" }, { tasks: [] }]) {
      inLang(report.buildReport({ ...fullRun(lang), ...extra }, { repo: "o/r" }).body, lang, JSON.stringify(extra));
      inLang(report.summary({ ...fullRun(lang), issue: null, ...extra }), lang, "summary");
    }
    // The published text: cut when long, withheld when it holds a secret.
    const dir = tmp("auto-lang-pub-");
    const issue = (run) => {
      report.publish(dir, run, { repo: "o/r", publicRepo: true });
      return readFileSync(path.join(dir, ".pmaster", "auto", readdirSync(path.join(dir, ".pmaster", "auto"))[0], "issue-r1.md"), "utf8");
    };
    const long = issue({ ...fullRun(lang), tasks: [{ id: "T-1", title: "x", status: "held", heldReason: "y".repeat(70_000) }] });
    inLang(long.slice(-200).replace(/y+/, ""), lang, "cut");
    const secret = issue({ ...fullRun(lang), tasks: [{ id: "T-1", title: `ghp_${"a1B2".repeat(9)}`, status: "held", heldReason: "x" }] });
    assert.ok(secret.length < 1000, secret.slice(0, 300));
    inLang(secret.replace(/ghp_\w+/g, ""), lang, "secret");
  }
});

test("runner-text: what the runner writes follows the language of the approval", async () => {
  for (const lang of LANGS) {
    const { dir } = repo(on(lang === "en" ? "zh" : "en"));
    const run = runner.runFromApproval({ by: "person", lang, words: "w", reviewers: "1-2", tasks: [{ id: "T-1", title: "a" }, { id: "T-2", title: "b", depends: ["T-1"], dependsWhy: "y" }] });
    assert.equal(run.lang, lang);
    run.tasks[0].status = "held";
    run.mainCi = "success";
    const r = new runner.Runner(dir, "run");
    Object.assign(r, { run, runDir: r.p.runDir(run.id) });
    await r.pass();
    assert.equal(run.tasks[1].status, "skipped");
    inLang(run.tasks[1].heldReason, lang, "skipped");
    inLang(rangeProblem({ id: "r", lang }), lang, "range");
    inLang(textOf(lang).runner.gitConfigChanged, lang, "git config");
    inLang(runner.prBody(run, { title: "a", why: "b" }), lang, "pull request");
    const seats = [{}, {}];
    const answered = { ok: true, perspective: "together", findings: [{ severity: "critical", title: "broken", detail: "d" }, { severity: "critical", perspective: "security", title: "SECRET", detail: "key" }] };
    const few = runner.finalOutcome({ verify: "VERIFIED", results: [answered, { ok: false }], seats, lang });
    inLang(few.few, lang, "few reviewers");
    const bad = runner.finalOutcome({ verify: "NOT VERIFIED", results: [answered, { ok: true, findings: [] }], seats, lang });
    assert.equal(bad.few, null);
    assert.equal(bad.problems.length, 3);
    inLang(bad.problems.join("\n"), lang, "problems");
    inLang(`${bad.fix.title}\n${bad.fix.why}`, lang, "fix task");
    assert.doesNotMatch(`${bad.problems.join()}${bad.fix.title}${bad.fix.why}`, /SECRET/, "security findings stay out of public text");
    assert.match(bad.secret.join(), /SECRET/);
    assert.equal(runner.finalOutcome({ verify: "VERIFIED", results: [{ ok: true, findings: [] }, { ok: true }], seats, lang }).problems.length, 0);
  }
});

test("watch-lines: every progress line is in the run's language", async () => {
  const at = T0;
  const events = [
    { event: "start", tasks: 2 }, { event: "resume", tasks: 2 },
    ...["leader", "checks", "ci", "merge", "review round 2"].map((step) => ({ task: "T-1", event: "step", step })),
    { task: "T-1", event: "leader-tool", tool: "Bash", what: "x" }, { task: "T-1", event: "leader-tool", tool: "Edit", what: "x" },
    { task: "T-1", event: "checks", verify: "NOT VERIFIED", audit: "PASS" }, { task: "T-1", event: "ci", state: "failure" },
    { task: "T-1", event: "reviews", round: 1, answers: [{ ok: true, critical: 1, other: 2 }, { ok: false }] },
    { task: "T-1", event: "gate", reasons: [] }, { task: "T-1", event: "gate", reasons: ["x"] },
    { task: "T-1", event: "merged", pr: 4, head: "abcdef1" }, { task: "T-1", event: "merge-refused", err: "x" },
    { event: "main-ci", state: "success" }, { task: "T-1", event: "held", reason: "x" }, { event: "task-added", id: "ADD-1" },
    { task: "T-1", event: "limit-wait", until: at }, { event: "final-check", verify: "VERIFIED", reviewers: 3, criticals: 0 },
    { event: "stop", reason: "x" }, { event: "error", message: "x" },
  ];
  for (const lang of LANGS) {
    const dir = tmp("auto-lang-watch-");
    const none = [];
    await watch(dir, { write: (s) => none.push(s), lang });
    inLang(none.join("\n"), lang, "no run");
    mkdirSync(path.join(dir, "runs", "r1"), { recursive: true });
    writeFileSync(path.join(dir, "runs", "r1", "log.jsonl"), `${events.map((e) => JSON.stringify({ at, ...e })).join("\n")}\n`);
    writeJson(paths(dir).run, { id: "r1", lang, status: "done", pid: null, issue: "https://example.com/3", tasks: [{ id: "T-1", title: "Login" }] });
    const out = [];
    await watch(dir, { write: (s) => out.push(s), lang: "ko" });
    assert.equal(out.length, events.length + 1, out.join("\n"));
    for (const l of out) inLang(l, lang, l);
  }
});

test("not-checked-marker: the leader is told the marker of the language and the report reads all of them", () => {
  const task = { id: "T-1", title: "x" };
  assert.match(runner.leaderPrompt(task, { lang: "en", words: "w", reviewers: "1" }, "b"), /not checked: /);
  assert.match(runner.leaderPrompt(task, { lang: "zh", words: "w", reviewers: "1" }, "b"), /未确认：/);
  const { dir, g } = repo({});
  mkdirSync(path.join(dir, "product"));
  writeFileSync(path.join(dir, "product", "progress.md"), [
    "- 2026-12-19 not checked: real payment (by 자율 작업)", "- Not checked: no date", "- 2026-12-19 未确认：付款", "- 未确认: half width", "- 2026-12-19 확인 못 함: 결제",
    "- 2026-12-19 verify: NOT VERIFIED (2 failures)", "- 2026-12-19 judge: NOT VERIFIED (content:1)", "- 2026-12-19 the page was not checked: in prose",
    "- 2026-12-19 decision: keep it — small (by 자율 작업)", "",
  ].join("\n"));
  g("add", "-A");
  g("commit", "-qm", "work");
  const facts = runner.taskFacts(dir, g("rev-parse", "HEAD"));
  assert.equal(facts.unverified.length, 5, facts.unverified.join("\n"));
  assert.match(facts.unverified[0], /real payment$/);
  assert.deepEqual(facts.decisions, [{ what: "keep it", why: "small" }]);
});

test("no-stray-korean: person-visible words live in the table, complete in every language; the default is en", () => {
  const auto = path.join(scripts, "lib", "auto");
  const files = [...readdirSync(auto).filter((f) => f !== "text.mjs").map((f) => path.join(auto, f)), path.join(scripts, "lib", "pmx-config.mjs")];
  for (const f of files) {
    const code = readFileSync(f, "utf8").split("\n").map((l) => l.replace(/(^|\s)\/\/.*$/, "").replace(/확인 못 함/g, ""));
    assert.deepEqual(code.filter((l) => HANGUL.test(l)), [], f);
  }
  const keys = (o, at = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${at}${k}.`) : [`${at}${k}:${typeof v}`])).sort();
  for (const lang of LANGS) {
    assert.deepEqual(keys(TEXT[lang]), keys(TEXT.ko), lang);
    const source = (o) => Object.values(o).map((v) => (v && typeof v === "object" ? source(v) : String(v))).join("\n");
    assert.doesNotMatch(source(TEXT[lang]), HANGUL);
    inLang(TEXT[lang].config.intro.join("\n"), lang, "pmx-config auto");
  }
  // The patterns that read a person's sentence stay out of what a person reads.
  const shown = ({ said, ...rest }) => Object.values(rest).flatMap(function flat(v) { return v && typeof v === "object" ? Object.values(v).flatMap(flat) : [v]; });
  for (const lang of LANGS) assert.deepEqual(shown(TEXT[lang]).filter((v) => typeof v === "string" && /\(\?[:!=<]|\\[sbdS]/.test(v)), [], `${lang}: a pattern in a text`);
  for (const cfg of [{}, { docsLanguage: "fr" }, { docsLanguage: "toString" }, undefined, "{ not json"]) assert.equal(configLang(repo(cfg).dir), "en", JSON.stringify(cfg));
  assert.equal(configLang(repo({ docsLanguage: "zh" }).dir), "zh");
  assert.equal(textOf(undefined), TEXT.en);
  assert.ok(existsSync(path.join(auto, "text.mjs")));
});
