// skill-chain criterion 5: a skill that does the same job as another is reported at session start and by
// `npm run check:skills`, with one recommended to keep. Uses a fake HOME so the result does not depend on this machine.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const scripts = path.join(import.meta.dirname, "..");
const CHECK = path.join(scripts, "check-skills.mjs");
const HOOK = path.join(scripts, "lib", "skills-hook.mjs");

const TDD = "Test step for pmx-run. The approved acceptance items are the outer loop; this is the inner red-green loop that turns each item into tests worth keeping.";
const skill = (name, description) => `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n`;
const put = (file, text) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text); };

function setup({ user = {}, plugin = {}, folder = {} } = {}) {
  const base = mkdtempSync(path.join(tmpdir(), "check-skills-"));
  const root = path.join(base, "project");
  const home = path.join(base, "home");
  put(path.join(root, ".claude/skills/pmx-tdd/SKILL.md"), skill("pmx-tdd", TDD));
  put(path.join(root, ".claude/skills/pmx-run/SKILL.md"), skill("pmx-run", "The entry point for any change to this project: features, planning only, bugs and refactors."));
  for (const [n, d] of Object.entries(folder)) put(path.join(root, `frontend/design/.claude/skills/${n}/SKILL.md`), skill(n, d));
  for (const [n, d] of Object.entries(user)) put(path.join(home, `.claude/skills/${n}/SKILL.md`), skill(n, d));
  const install = path.join(home, ".claude/plugins/cache/acme/kit/1.0.0");
  for (const [n, d] of Object.entries(plugin)) put(path.join(install, `skills/${n}/SKILL.md`), skill(n, d));
  put(path.join(home, ".claude/plugins/installed_plugins.json"), JSON.stringify({ version: 2, plugins: { "kit@acme": [{ installPath: install }], "off@acme": [{ installPath: path.join(home, "off") }] } }));
  put(path.join(home, ".claude/settings.json"), JSON.stringify({ enabledPlugins: { "kit@acme": true, "off@acme": false } }));
  put(path.join(home, "off/skills/tdd-off/SKILL.md"), skill("tdd-off", TDD));
  return { root, home };
}
const env = (home) => ({ ...process.env, HOME: home });
const check = ({ root, home }) => spawnSync(process.execPath, [CHECK, root], { encoding: "utf8", env: env(home) });
const hook = ({ root, home }) => spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ cwd: root, hook_event_name: "SessionStart" }), encoding: "utf8", env: { ...env(home), CLAUDE_PROJECT_DIR: root } });

const SAME_JOB = "Test-driven development: the inner red-green loop that turns each acceptance item into tests worth keeping, test first.";

test("check:skills: no duplicates exits 0", () => {
  const r = check(setup({ user: { "deploy-notes": "Write release notes for a deploy from the merged pull requests." } }));
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("check:skills: a user skill with the same job as a built-in one exits 1 and recommends one to keep", () => {
  const r = check(setup({ user: { "my-tdd": SAME_JOB } }));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /pmx-tdd/);
  assert.match(r.stdout, /my-tdd/);
  assert.match(r.stdout, /keep pmx-tdd/);
});

test("check:skills: enabled plugins and folder skills are in range, disabled plugins are not", () => {
  const p = check(setup({ plugin: { "kit-tdd": SAME_JOB } }));
  assert.equal(p.status, 1);
  assert.match(p.stdout, /kit-tdd/);
  const f = check(setup({ folder: { "design-tdd": SAME_JOB } }));
  assert.equal(f.status, 1);
  assert.match(f.stdout, /design-tdd/);
  assert.doesNotMatch(check(setup()).stdout, /tdd-off/);
});

test("check:skills: pmaster's own built-in skills are not reported against each other", () => {
  const s = setup();
  put(path.join(s.root, ".claude/skills/pmx-review/SKILL.md"), skill("pmx-review", TDD));
  assert.equal(check(s).status, 0);
});

test("check:skills: the same name in two places is a duplicate", () => {
  const r = check(setup({ user: { "pmx-run": "Something else entirely about photos and colors." } }));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /pmx-run/);
});

test("session start: warns once when the skill set changed, never blocks", () => {
  const s = setup({ user: { "my-tdd": SAME_JOB } });
  const first = hook(s);
  assert.equal(first.status, 0);
  const out = JSON.parse(first.stdout);
  assert.match(out.systemMessage, /my-tdd/);
  assert.match(out.hookSpecificOutput.additionalContext, /my-tdd/);
  assert.ok(existsSync(path.join(s.root, ".pmaster/state/skills-hash")));
  const again = hook(s);
  assert.equal(again.status, 0);
  assert.equal(again.stdout.trim(), "", "same skill set: no second check");
});

test("session start: an error still exits 0", () => {
  const r = spawnSync(process.execPath, [HOOK], { input: "not json", encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: "/nonexistent/x" } });
  assert.equal(r.status, 0);
});

test("check:skills: the original of an imported skill is caught by its job, though its words differ", () => {
  // mattpocock/skills tdd description (MIT), the skill pmx-tdd was made from: word overlap with pmx-tdd is only 0.10.
  const r = check(setup({ user: { tdd: 'Test-driven development. Use when the user wants to build features or fix bugs test-first, mentions "red-green-refactor", or wants integration tests.' } }));
  assert.equal(r.status, 1);
  assert.match(r.stdout, /tdd \(user\).*same job as a built-in skill; keep pmx-tdd|pmx-tdd \(builtin\) and tdd \(user\): same job/);
});

test("check:skills: folded or literal descriptions and CRLF files are read", () => {
  const s = setup();
  put(path.join(s.home, ".claude/skills/folded-x/SKILL.md"), "---\r\nname: folded-x\r\ndescription: >\r\n  Test-driven development with\r\n  red-green-refactor.\r\n---\r\n");
  const r = check(s);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /folded-x/);
});
