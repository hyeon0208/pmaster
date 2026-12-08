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

// oss-docs O2: per section, a translation keeps the base's code blocks, links and tables.
const body = (a, b) => `# T\n<!-- updated: 2026-12-01 -->\n\n## A\n${a}\n## B\n${b}`;
const BLOCK = "\n```sh\nnpm ci\n```\n";
const TABLE = "\n| x | y |\n|---|---|\n| 1 | 2 |\n";

test("same code blocks, links and tables per section pass", () => {
  const en = body(`See [docs](docs/a.md).${BLOCK}`, TABLE);
  const ko = body(`[문서](docs/a.md)를 본다.${BLOCK}`, TABLE.replace("x", "가"));
  const r = run({ "README.md": en, "README.ko.md": ko });
  assert.equal(r.status, 0, r.stderr);
});

test("a code block missing in a translation section fails with where and how to fix", () => {
  const r = run({ "README.md": body(BLOCK, ""), "README.ko.md": body("", BLOCK) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /README\.ko\.md: section "## A" has 0 code blocks but README\.md has 1\..*Translate/);
});

test("a different number of links in a section fails", () => {
  const r = run({ "README.md": body("[a](a.md) and [b](b.md)", ""), "README.ko.md": body("[a](a.md)", "") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /section "## A" has 1 link but README\.md has 2/);
});

test("a different number of tables in a section fails", () => {
  const r = run({ "docs/how-it-works.md": body("", TABLE), "docs/how-it-works.zh.md": body("", "only text") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /docs\/how-it-works\.zh\.md: section "## B" has 0 tables but docs\/how-it-works\.md has 1/);
});

test("links and pipes inside code are not counted", () => {
  const r = run({ "README.md": body("```\nplain\n```\n", ""), "README.ko.md": body("```\n[c](d)\n| e | f |\n```\n", "") });
  assert.equal(r.status, 0, r.stderr);
  const r2 = run({ "README.md": body("plain", ""), "README.ko.md": body("`[a](b)` and `x | y`", "") });
  assert.equal(r2.status, 0, r2.stderr);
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

// pmx-adopt P12: a reference that points at existing code fails when a pointed file is gone.
const ref = (line) => `# Backend\n\n- 패키지는 기능별로 나눈다.\n${line}\n`;
const G = "docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.md";
function runRef(files) {
  const dir = mkdtempSync(path.join(tmpdir(), "check-docs-"));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), text);
  }
  return spawnSync(process.execPath, [script, dir], { encoding: "utf8" });
}

test("reference example paths that exist pass", () => {
  const r = runRef({ [G]: ref("- 본보기: `backend/src/A.kt`, `backend/src/B.kt`"), "backend/src/A.kt": "", "backend/src/B.kt": "" });
  assert.equal(r.status, 0, r.stderr);
});

test("a reference example path that is gone fails with how to fix it", () => {
  const r = runRef({ [G]: ref("- 본보기: `backend/src/A.kt`, `backend/src/Gone.kt`"), "backend/src/A.kt": "" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /backend\/src\/Gone\.kt.*does not exist.*Fix the reference/);
});

test("other backticked paths in a reference and deprecated lists are not checked", () => {
  const r = runRef({ [G]: "# B\n\n`../../missing.kt` 예시\n", "docs/reference-code/backend/spring-boot/[IGNORE]_deprecated.md": "- 따르지 않음: `backend/src/Old.kt`\n" });
  assert.equal(r.status, 0, r.stderr);
});

test("an English Example line is checked like the Korean one", () => {
  const r = runRef({ [G]: ref("- Example: `backend/src/Gone.kt`") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /backend\/src\/Gone\.kt.*does not exist/);
});

test("a reference translation (.ko.md) is compared with its English base", () => {
  const ko = G.replace(/\.md$/, ".ko.md");
  const en = "# B\n<!-- updated: 2026-12-08 -->\n\nText.\n";
  assert.equal(runRef({ [G]: en, [ko]: "# B\n<!-- updated: 2026-12-08 -->\n\n본문.\n" }).status, 0);
  const r = runRef({ [G]: en, [ko]: "# B\n<!-- updated: 2026-12-08 -->\n\n본문.\n\n## 추가\n" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\[CONTEXT\]_guidelines\.ko\.md: heading 2/);
});

test("a reference example path outside the project fails", () => {
  for (const bad of ["../outside.kt", "/etc/hosts"]) {
    const r = runRef({ [G]: ref(`- 본보기: \`${bad}\``) });
    assert.equal(r.status, 1, bad);
    assert.match(r.stderr, /must be a path inside the project/);
  }
});
