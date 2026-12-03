import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const script = path.join(import.meta.dirname, "..", "check-docs.mjs");
const doc = (date, extra = "") => `# T\n<!-- updated: ${date} -->\n\n## A\n\n## B\n${extra}`;

function run(files) {
  const dir = mkdtempSync(path.join(tmpdir(), "check-docs-"));
  mkdirSync(path.join(dir, "docs"));
  for (const [name, text] of Object.entries(files)) writeFileSync(path.join(dir, name), text);
  return spawnSync(process.execPath, [script, dir], { encoding: "utf8" });
}

test("same structure passes", () => {
  const r = run({ "README.md": doc("2026-12-01"), "README.ko.md": doc("2026-12-01"), "docs/how-it-works.md": doc("2026-12-01"), "docs/how-it-works.zh.md": doc("2026-12-02") });
  assert.equal(r.status, 0, r.stderr);
});

test("section added only in a translation fails with how to fix", () => {
  const r = run({ "README.md": doc("2026-12-01"), "README.ko.md": doc("2026-12-01", "\n## 추가\n") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /README\.ko\.md: heading 4 is "## 추가".*Make its headings match README\.md/);
});

test("translation older than the base fails", () => {
  const r = run({ "README.md": doc("2026-12-02"), "README.ko.md": doc("2026-12-01") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /older than README\.md/);
});

test("English only passes", () => {
  const r = run({ "README.md": doc("2026-12-01") });
  assert.equal(r.status, 0, r.stderr);
});

test("SKILLS.md: every skill in the table needs .claude/skills/<name>/SKILL.md", () => {
  const table = "# Skills\n\n| Owner | When | Skill |\n|---|---|---|\n| all | x | `pmx-run` |\n| `backend/` | y | `be-feat` |\n";
  const dir = mkdtempSync(path.join(tmpdir(), "check-docs-"));
  writeFileSync(path.join(dir, "SKILLS.md"), table);
  mkdirSync(path.join(dir, ".claude/skills/pmx-run"), { recursive: true });
  writeFileSync(path.join(dir, ".claude/skills/pmx-run/SKILL.md"), "x");
  let r = spawnSync(process.execPath, [script, dir], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /skill be-feat has no \.claude\/skills\/be-feat\/SKILL\.md/);
  assert.doesNotMatch(r.stderr, /pmx-run|backend/);
  mkdirSync(path.join(dir, ".claude/skills/be-feat"), { recursive: true });
  writeFileSync(path.join(dir, ".claude/skills/be-feat/SKILL.md"), "x");
  r = spawnSync(process.execPath, [script, dir], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});
