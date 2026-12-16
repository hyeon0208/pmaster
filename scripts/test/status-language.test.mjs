// status-language: /pmx-status, the session-start summary and the resume note pick their person-visible words by
// docsLanguage of workflow.config.json (en, ko, zh; missing or unknown is en). Model-facing sentences stay English.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { repoKey } from "../lib/auto/state.mjs";

const scripts = path.join(import.meta.dirname, "..");
const STATUS = path.join(scripts, "pmx-status");
const STAGE = path.join(scripts, "lib", "stage-line.mjs");
const SESSION = path.join(scripts, "lib", "skills-hook.mjs");
const HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/;

const INTENT_OK = "# cart\n\n<!-- pmx:ai-assumptions -->\n- none\n\n<!-- pmx:hard-decisions -->\n- none\n";
const APPROVED = "- 2026-12-10 approved: intent and acceptance (5 items) by kim\n";
const ITEMS = ["a", "b", "c", "d", "e"].map((id) => ({ id, description: id, steps: [id], verify: "false" }));

const baseEnv = () => {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("PMX_AUTO_") || k === "CLAUDE_PROJECT_DIR") delete env[k];
  return env;
};
const git = (root, ...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const tasksMd = ({ planned = [], progress = [], done = [] }) =>
  `# Tasks\n\n## Planned\n\n${planned.join("\n")}\n\n## In Progress\n\n${progress.join("\n")}\n\n## Completed\n\n${done.join("\n")}\n`;
const runName = (d) => `${d.toISOString().replace(/[-:]/g, "").replace("T", "-").replace(".", "-").slice(0, 19)}-abcd`;

// A task branch with T-001 (feature cart) in the build stage (red recorded, 3 of 5 criteria pass), a planned task
// waiting for another, a completed one, and an uncommitted file. All titles are English.
function repo(config) {
  const root = mkdtempSync(path.join(tmpdir(), "status-lang-"));
  git(root, "init", "-q", "-b", "main");
  git(root, "config", "user.email", "t@example.com");
  git(root, "config", "user.name", "t");
  if (config !== undefined) writeFileSync(path.join(root, "workflow.config.json"), typeof config === "string" ? config : JSON.stringify(config));
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({}));
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "init");
  git(root, "switch", "-q", "-c", "feat/T-001-cart");
  writeFileSync(path.join(root, "TASKS.md"), tasksMd({
    planned: ["- [ ] T-003 [scripts] Third task -> depends: T-004 -> verify: x", "- [ ] T-004 Fourth task -> verify: x"],
    progress: ["- [ ] T-001 [scripts] Cart: add and remove -> feature: cart -> verify: `scripts/verify` -> commit: feat: cart"],
    done: ["- [x] T-002 Done task -> feature: old -> verify: x"],
  }));
  const dir = path.join(root, "product", "features", "cart");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "intent.md"), INTENT_OK);
  writeFileSync(path.join(dir, "progress.md"), APPROVED);
  writeFileSync(path.join(dir, "acceptance.json"), JSON.stringify({ feature: "cart", items: ITEMS }));
  mkdirSync(path.join(root, "product", "features", "old"), { recursive: true });
  writeFileSync(path.join(root, "product", "features", "old", "progress.md"), "- 2026-12-09 approved: intent and acceptance (3 items) by kim\n");
  mkdirSync(path.join(root, ".pmaster", "state"), { recursive: true });
  writeFileSync(path.join(root, ".pmaster", "state", "red.json"), JSON.stringify({ items: { "cart/a": { verify: "false", exitCode: 1, at: "2026-12-10T00:00:00Z", tests: {} } } }));
  const at = new Date(Date.now() - 120_000);
  const run = path.join(root, ".pmaster", "evidence", "cart", runName(at));
  mkdirSync(run, { recursive: true });
  writeFileSync(path.join(run, "result.json"), JSON.stringify({ branch: "feat/T-001-cart", mergeBase: "x", startedAt: at.toISOString(), signatures: [], verdict: "NOT VERIFIED",
    acceptance: ITEMS.map((it, i) => ({ feature: "cart", id: it.id, status: i < 3 ? "pass" : "fail" })) }));
  writeFileSync(path.join(root, ".gitignore"), ".pmaster/\n.auto-home/\n");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "work");
  writeFileSync(path.join(root, "wip.txt"), "half done");
  return root;
}

const status = (root, args = []) => {
  const r = spawnSync("bash", [STATUS, ...args], { cwd: root, encoding: "utf8", env: { ...baseEnv(), PMX_AUTO_HOME: path.join(root, ".auto-home") } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const hook = (script, root, input, env = {}) =>
  spawnSync(process.execPath, [script], { input: JSON.stringify({ cwd: root, ...input }), encoding: "utf8", env: { ...baseEnv(), CLAUDE_PROJECT_DIR: root, PMX_AUTO_HOME: path.join(root, ".auto-home"), ...env } });
const prompt = (root, text) => hook(STAGE, root, { hook_event_name: "UserPromptSubmit", prompt: text }).stdout;
const summary = (root) => {
  const home = { HOME: mkdtempSync(path.join(tmpdir(), "status-lang-home-")) };
  const r = hook(SESSION, root, { hook_event_name: "SessionStart", source: "startup" }, home);
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim()).systemMessage;
};

test("status-en: docsLanguage en lists the tasks, stage, next step and uncommitted files in English", () => {
  const out = status(repo({ docsLanguage: "en" }));
  assert.doesNotMatch(out, HANGUL, out);
  const at = (s) => out.indexOf(s);
  assert.ok(at("In progress") === 0 && at("In progress") < at("Next") && at("Next") < at("Done"), out);
  assert.match(out, /T-001 Cart\s+Stage: Build \(3 of 5 acceptance criteria pass\)/);
  assert.match(out, /Next: /);
  assert.match(out, /T-003 Third task\s+\(after T-004\)/);
  assert.match(out, /Uncommitted files \(1\): wip\.txt/);
  assert.match(out, /To resume, say "resume"/);
});

test("status-zh: docsLanguage zh lists the tasks and stage in Chinese", () => {
  const out = status(repo({ docsLanguage: "zh" }));
  assert.doesNotMatch(out, HANGUL, out);
  for (const w of ["进行中", "阶段", "下一步", "已完成"]) assert.ok(out.includes(w), `${w}\n${out}`);
  assert.match(out, /T-003 Third task.*T-004/);
});

test("default-en: a missing or unknown docsLanguage gives English", () => {
  for (const cfg of [{}, { docsLanguage: "fr" }, undefined, "{ not json"]) {
    const out = status(repo(cfg));
    assert.doesNotMatch(out, HANGUL, `${JSON.stringify(cfg)}\n${out}`);
    assert.match(out, /^In progress/, out);
  }
});

test("session-summary-lang: the session summary is in the docs language and the resume words it shows are recognized", () => {
  for (const lang of ["en", "zh", "ko"]) {
    const root = repo({ docsLanguage: lang });
    const text = summary(root);
    assert.match(text, /T-001/);
    if (lang !== "ko") assert.doesNotMatch(text, HANGUL, `${lang}\n${text}`);
    else assert.match(text, /이어서 해줘/);
    const words = text.trim().split("\n").at(-1).match(/["“]([^"”]+)["”]/)?.[1];
    assert.ok(words, `${lang}: no quoted resume words in ${text}`);
    assert.match(prompt(root, words), /pmaster resume:/, `${lang}: "${words}" is not recognized`);
  }
});

test("zh-resume-phrases: whole Chinese resume requests resume; continue-the-answer words do not", () => {
  const root = repo({ docsLanguage: "zh" });
  for (const p of ["接着做", "接着干", "继续之前的工作", "继续刚才的工作", "恢复工作", "接着做。", "请接着做吧"]) assert.match(prompt(root, p), /pmaster resume:/, p);
  for (const p of ["继续", "继续说", "继续解释", "接着做这个功能吗", "continue"]) assert.doesNotMatch(prompt(root, p), /pmaster resume:/, p);
});

test("resume-note-lang: the resume note stays English and quotes the stage name in the docs language", () => {
  const out = status(repo({ docsLanguage: "en" }), ["resume"]);
  assert.match(out, /^pmaster resume: T-001 /);
  assert.match(out, /stage Build \(build\)/);
  assert.doesNotMatch(out, HANGUL, out);
});

test("auto-line-lang: a live autonomous run's line on top is in the docs language", () => {
  const root = repo({ docsLanguage: "en" });
  const dir = path.join(root, ".auto-home", repoKey(root));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "run.json"), JSON.stringify({ id: "r1", pid: process.pid, status: "running",
    tasks: [{ id: "T-1", title: "First", status: "merged" }, { id: "T-2", title: "Second", status: "working", step: "build" }] }));
  const first = status(root).trim().split("\n")[0];
  assert.match(first, /Autonomous run/);
  assert.match(first, /merged 1\/2/);
  assert.match(first, /Second/);
  assert.doesNotMatch(first, HANGUL, first);
});
