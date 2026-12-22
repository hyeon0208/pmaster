// auto-author-marker (T-038): autonomous work signs its records in the docs language (ko, en, zh); the report reads all three.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { leaderPrompt, taskFacts } from "../lib/auto/main.mjs";
import { buildReport } from "../lib/auto/report.mjs";
import { APPROVED } from "../lib/task-records.mjs";

const NAMES = { ko: "자율 작업", en: "autonomous work", zh: "自主工作" };
const HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/;
const PROGRESS = "product/features/demo/progress.md";

// A repository with one commit that adds the lines to progress.md.
function committed(lines) {
  const dir = mkdtempSync(path.join(tmpdir(), "auto-author-"));
  const g = (...a) => {
    const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  g("init", "-q", "-b", "main");
  mkdirSync(path.join(dir, path.dirname(PROGRESS)), { recursive: true });
  writeFileSync(path.join(dir, "product/features/demo/intent.md"), "# demo\n");
  writeFileSync(path.join(dir, "product/features/demo/acceptance.json"), '{"items":[]}\n');
  g("add", "-A");
  g("commit", "-qm", "init");
  writeFileSync(path.join(dir, PROGRESS), `${lines.join("\n")}\n`);
  g("add", "-A");
  g("commit", "-qm", "work");
  return { dir, facts: taskFacts(dir, g("rev-parse", "HEAD")) };
}

// scripts/review's answer for the progress.md of the folder, outside any autonomous run and with no outside model.
function reviewRange(dir) {
  const env = { ...process.env, GEMINI_API_KEY: "", OPENROUTER_API_KEY: "", GROQ_API_KEY: "" };
  for (const k of Object.keys(env)) if (k.startsWith("PMX_AUTO_")) delete env[k];
  const r = spawnSync("bash", [path.join(import.meta.dirname, "..", "review"), "plan", "demo", "--size", "tiny", "--root", dir], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.match(/^Reviewers: .*$/m)?.[0];
}

test("prompt-author: the leader signs its records in the run's language, and every reader takes the lines it is told to write", () => {
  const prompt = (lang) => leaderPrompt({ id: "T-1", title: "x", why: "y" }, { lang, words: "w", reviewers: "2-3" }, "b");
  for (const [lang, name] of [...Object.entries(NAMES), [undefined, NAMES.en], ["fr", NAMES.en]]) {
    const text = prompt(lang);
    assert.ok(text.includes(`— <why> (by ${name})\``), `${lang} decision`);
    assert.ok(text.includes(`approved: intent and acceptance (<n> items) by ${name}\``), `${lang} approval`);
    assert.ok(text.includes(`\`Status: accepted by ${name} (not reviewed by a person)\``), `${lang} decision record`);
    assert.ok(text.includes(`reviewers: 2-3 (by ${name}, `), `${lang} reviewers`);
    for (const other of Object.values(NAMES).filter((n) => n !== name)) assert.ok(!text.includes(`by ${other}`), `${lang} has ${other}`);
    if (lang !== "ko") assert.doesNotMatch(text, HANGUL, `${lang}`);

    const lines = [...text.matchAll(/`(- <date> (?:decision|approved|reviewers): [^`]*)`/g)]
      .map((m) => m[1].replace("<date>", "2026-12-22").replace("<what was decided>", "keep it").replace("<why>", "small").replace("<n>", "3"));
    assert.equal(lines.length, 3, lines.join("\n"));
    const { dir, facts } = committed(lines);
    assert.deepEqual(facts.decisions, [{ what: "keep it", why: "small" }], `${lang}`);
    assert.match(lines.find((l) => l.includes("approved:")), APPROVED);
    assert.match(reviewRange(dir), /range 2-3 from progress\.md/);
  }
});

test("decisions-read: the report gets the decisions signed in any of the three languages and no person's", () => {
  const { facts } = committed([
    "- 2026-12-22 decision: a — one (by 자율 작업)",
    "- 2026-12-22 decision: b — two (by autonomous work)",
    "- 2026-12-22 decision: c — three (by 自主工作)",
    "- 2026-12-22 decision: d (by Autonomous Work). ",
    "- 2026-12-22 decision：用甲——因为乙（by 自主工作）。",
    "- decision: f — with (parens) — and a dash (by autonomous work)",
    "- 2026-12-22 decision: no name",
    "- 2026-12-22 decision: a person's — why (by kim)",
    "- 2026-12-22 decision: write `(by autonomous work)` in records — clear (by kim)",
    "- 2026-12-22 decision: write `(by 자율 작업)` in records",
    "- 2026-12-22 note: the last decision: x (by autonomous work)",
  ]);
  assert.deepEqual(facts.decisions, [
    { what: "a", why: "one" }, { what: "b", why: "two" }, { what: "c", why: "three" }, { what: "d", why: "" },
    { what: "用甲", why: "因为乙" }, { what: "f", why: "with (parens) — and a dash" },
  ]);
});

test("not-checked-stripped: the name is left out of what was not checked, in every language, and a person's stays", () => {
  const { facts } = committed([
    "- 2026-12-22 확인 못 함: 결제 (by 자율 작업)",
    "- 2026-12-22 not checked: real payment (by autonomous work)",
    "- 2026-12-22 not checked: login (by Autonomous work)",
    "- 2026-12-22 未确认：付款 (by 自主工作)",
    "- 2026-12-22 未确认：登录（by 自主工作）",
    "- 2026-12-22 not checked: the printer (by kim)",
  ]);
  assert.deepEqual(facts.unverified, [
    "2026-12-22 확인 못 함: 결제", "2026-12-22 not checked: real payment", "2026-12-22 not checked: login",
    "2026-12-22 未确认：付款", "2026-12-22 未确认：登录", "2026-12-22 not checked: the printer (by kim)",
  ]);
  const { body } = buildReport({ id: "r1", lang: "en", status: "done", startedAt: "2026-12-22T00:00:00Z", endedAt: "2026-12-22T01:00:00Z", tasks: [{ id: "T-1", title: "x", status: "merged", ...facts }] }, { repo: "o/r" });
  for (const said of ["결제", "real payment", "login", "付款", "登录", "the printer (by kim)"]) assert.ok(body.includes(said), said);
  for (const name of Object.values(NAMES)) assert.ok(!body.toLowerCase().includes(`by ${name}`), name);
});
