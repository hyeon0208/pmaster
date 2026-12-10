// skill-chain criterion 1: in a user project the model sees one pmaster skill description, pmx-run.
// Every other built-in skill is off (disable-model-invocation: true) and the chain reads it by path.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { normalize } from "../lib/install/answers.mjs";
import { adoptPlan, analyze } from "../lib/install/adopt.mjs";
import { planFiles } from "../lib/install/install.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const fixture = JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures", "pmx-init", "default.answers.json"), "utf8"));
const answersOf = (raw, o) => { const r = normalize(raw, o); assert.deepEqual(r.errors, []); return r.answers; };

const frontmatter = (text) => /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "";
const isOn = (text) => !/^disable-model-invocation:\s*true\s*$/m.test(frontmatter(text));
const nameOf = (text) => /^name:\s*(\S+)/m.exec(frontmatter(text))?.[1];
// Skill files anywhere in the plan (nested folders too), with the names the model would see.
const visibleSkills = (files) => [...files.entries()]
  .filter(([p]) => /(^|\/)\.claude\/skills\/[^/]+\/SKILL\.md$/.test(p))
  .map(([, f]) => f.data.toString("utf8")).filter(isOn).map(nameOf).sort();

const VARIANTS = {
  default: fixture,
  nextjs: { ...fixture, frontend: "nextjs" },
  "design none": { ...fixture, design: "none" },
  "frontend none": { ...fixture, frontend: "none" },
};

for (const [label, raw] of Object.entries(VARIANTS)) {
  test(`criterion 1 (${label}): the only skill the model can see is pmx-run`, () => {
    assert.deepEqual(visibleSkills(planFiles(answersOf(raw))), ["pmx-run"]);
  });
}

test("criterion 1 (adopt): the only skill the model can see is pmx-run", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "skill-chain-adopt-"));
  const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
  spawnSync("git", ["init", "-q", "-b", "main"], { cwd: dir, env });
  writeFileSync(path.join(dir, "README.md"), "# shop\n");
  spawnSync("git", ["add", "."], { cwd: dir, env });
  spawnSync("git", ["commit", "-qm", "init"], { cwd: dir, env });
  const a = answersOf({ ...analyze(dir).answers, githubOwner: "me", backend: "spring-boot", frontend: "react-vite", design: "ai", infra: "terraform" }, { adopt: true });
  const plan = adoptPlan(a, dir);
  assert.deepEqual(visibleSkills(plan.create), ["pmx-run"]);
});

test("pmaster itself: only the entry skills pmx-run, pmx-start and pmx-adopt are on", () => {
  const tracked = spawnSync("git", ["ls-files", "-z", "--", ".claude/skills"], { cwd: repo, encoding: "utf8" }).stdout.split("\0").filter((f) => f.endsWith("/SKILL.md"));
  const on = tracked.map((f) => readFileSync(path.join(repo, f), "utf8")).filter(isOn).map(nameOf).sort();
  assert.deepEqual(on, ["pmx-adopt", "pmx-run", "pmx-start"]);
});

test("no built-in skill tells the model to run another skill through the Skill tool", () => {
  const files = spawnSync("git", ["ls-files", "-z", "--", ".claude", "AGENTS.md", "*/AGENTS.md"], { cwd: repo, encoding: "utf8" }).stdout.split("\0").filter(Boolean);
  const hits = files.flatMap((f) => readFileSync(path.join(repo, f), "utf8").split("\n")
    .filter((l) => /\b(run|use|invoke)( the)? `[a-z0-9-]+` skill\b/i.test(l)).map((l) => `${f}: ${l.trim().slice(0, 80)}`));
  assert.deepEqual(hits, []);
});

// skill-chain: the design pages live in frontend/design/ (readme intent, folders). A user may add design skills in
// frontend/design/.claude/skills/; they load when a session starts there.
test("design folder: frontend/design/ with design ai, for every frontend choice; nothing with design none", () => {
  const designFiles = (raw) => [...planFiles(answersOf(raw)).keys()].filter((p) => p.startsWith("frontend/design/") || p.startsWith("design/")).sort();
  for (const raw of [VARIANTS.default, VARIANTS.nextjs, VARIANTS["frontend none"]]) {
    assert.deepEqual(designFiles(raw), ["frontend/design/AGENTS.md", "frontend/design/CLAUDE.md"], raw.frontend);
  }
  assert.deepEqual(designFiles(VARIANTS["design none"]), []);
  assert.match(planFiles(answersOf(fixture)).get("frontend/design/AGENTS.md").data.toString("utf8"), /\.\.\/\.\.\/product\/PRODUCT\.md/);
});

test("design folder: adopt finds design pages in frontend/design/", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "skill-chain-adopt-"));
  const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
  spawnSync("git", ["init", "-q", "-b", "main"], { cwd: dir, env });
  mkdirSync(path.join(dir, "frontend/design/cart"), { recursive: true });
  writeFileSync(path.join(dir, "frontend/design/cart/index.html"), "<p>cart</p>\n");
  spawnSync("git", ["add", "."], { cwd: dir, env });
  spawnSync("git", ["commit", "-qm", "init"], { cwd: dir, env });
  assert.equal(analyze(dir).answers.design, "ai");
});

test("design folder: a change only in frontend/design/ does not run the frontend check", async () => {
  const { selectChecks } = await import("../lib/verify/checks.mjs");
  const dir = mkdtempSync(path.join(tmpdir(), "skill-chain-checks-"));
  mkdirSync(path.join(dir, "frontend"), { recursive: true });
  writeFileSync(path.join(dir, "frontend/package.json"), "{}");
  const names = (changed) => selectChecks({ root: dir, changed, all: false, mergeBase: "x", head: "x" }).map((c) => c.name);
  assert.ok(!names(["frontend/design/cart/index.html"]).includes("frontend-check"));
  assert.ok(names(["frontend/src/App.tsx"]).includes("frontend-check"));
});
