// stack-neutral-guidance (T-064): Spring rules live in the Spring reference, stage skills read tools from the stack's
// guide, and the skills no longer contradict each other.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { selectChecks } from "../lib/verify/checks.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (f) => readFileSync(path.join(repo, f), "utf8");
const G = "[CONTEXT]_guidelines.md";
const SPRING = "docs/reference-code/backend/spring-boot/";
const skill = (name, file = "SKILL.md") => read(`.claude/skills/${name}/${file}`);
// Text of a "## <title>" section, up to the next heading of the same level.
const section = (text, title) => text.split(/^## /m).find((s) => s.startsWith(`${title}\n`)) ?? "";
const flat = (s) => s.replace(/\s+/g, " ");

const OLD_SECTIONS = ["(머리말)", "Scope", "Required Reading", "Architecture", "Enforced Rules", "Operations", "Configuration",
  "Service-specific Extensions", "Data and Tests", "Verification"];
const SPRING_WORDS = /\b(Kotlin|Spring|JPA|Flyway|Kotest|MockK|Konsist|gradlew?|Hibernate|BehaviorSpec|JVM|XxxApi|XxxReadService|XxxWriteService|application\.yml)\b|@(Transactional|RestControllerAdvice)/i;

test("sng-moved: every rule of the old backend/AGENTS.md is where the map says, and only stack-neutral rules stay", () => {
  const rows = read("product/features/stack-neutral-guidance/rule-map.md").split("\n")
    .filter((l) => l.startsWith("| ") && !l.startsWith("| 옛 ")).map((l) => l.slice(2, -2).split(" | "));
  assert.ok(rows.length >= 60, `${rows.length} rows`);
  for (const r of rows) {
    const [, rule, where, words, when] = r;
    assert.equal(r.length, 5, rule);
    const file = where.slice(1, -1);
    const target = /^(backend|docs)\//.test(file) ? file : SPRING + file;
    assert.ok(flat(read(target)).includes(words.trim()), `${rule}: "${words}" is not in ${target}`);
    assert.equal(when, file === "backend/AGENTS.md" ? "늘" : /\/frontend\//.test(file) ? "화면 작업" : "백엔드 작업", rule);
  }
  const from = [...new Set(rows.map((r) => r[0]))];
  assert.deepEqual(from.filter((f) => !/^(be|fe)-feat /.test(f)), OLD_SECTIONS);
  assert.deepEqual(from.filter((f) => /^(be|fe)-feat /.test(f)), ["be-feat 3단계", "be-feat 4단계", "be-feat 5단계", "fe-feat 3단계", "fe-feat 4단계", "fe-feat 5단계"]);

  const agents = read("backend/AGENTS.md");
  assert.doesNotMatch(agents.replace(/`[^`]*spring-boot[^`]*`/g, ""), SPRING_WORDS);
  assert.ok(Buffer.byteLength(agents) <= 3072, `${Buffer.byteLength(agents)} bytes`);
  assert.match(agents, /docs\/reference-code\/backend\/<stack>\/\*\*\/\[CONTEXT\]_guidelines\.md/);

  const files = planFiles(normalize({ name: "shop", githubOwner: "me" }).answers);
  assert.equal(files.get("backend/AGENTS.md").data.toString(), agents);
  for (const f of new Set(rows.map((r) => r[2].slice(1, -1)).filter((f) => !f.includes("/nextjs/")))) assert.ok(files.has(/^(backend|docs)\//.test(f) ? f : SPRING + f), f);
});

const STACKS = [
  { guide: SPRING + G, dir: "backend", check: "backend-test" },
  { guide: `docs/reference-code/frontend/react-vite/${G}`, dir: "frontend", check: "frontend-check", pkg: "frontend/package.json" },
  { guide: `docs/reference-code/frontend/nextjs/${G}`, dir: "frontend", check: "frontend-check", pkg: "templates/frontend/nextjs/package.json" },
];

test("sng-commands: each stack's first guide names commands that exist, with the one scripts/verify runs", () => {
  const checks = selectChecks({ root: repo, changed: [], all: true });
  for (const { guide, check, pkg } of STACKS) {
    const commands = section(read(guide), "Commands");
    assert.ok(commands, `${guide}: no Commands section`);
    assert.ok(commands.includes(`\`${checks.find((c) => c.name === check).cmd}\``), `${guide}: ${check}`);
    if (!pkg) continue;
    const scripts = JSON.parse(read(pkg)).scripts;
    const named = [...commands.matchAll(/npm run ([a-z:]+)/g)].map((m) => m[1]);
    assert.ok(named.includes("api:types"), guide);
    // One test: the package's test runner, already installed.
    assert.match(commands, /`npm run test -- <path>` or `npx --no-install vitest run <path>`/, guide);
    assert.match(scripts.test, /^vitest run/, guide);
    for (const n of named) assert.ok(scripts[n], `${guide}: npm run ${n} is not in ${pkg}`);
    // A project without a backend gets a package.json without these two (install.mjs).
    assert.match(commands, /`api:types` and `check:api` exist only in a project with a backend/, guide);
  }
  const spring = section(read(SPRING + G), "Commands");
  assert.match(spring, /`\.\/gradlew test -PupdateOpenApi --no-daemon`/);
  assert.match(read("backend/build.gradle.kts"), /hasProperty\("updateOpenApi"\)/);
  assert.match(spring, /--tests <fully qualified class name>/);
});

const TOOL_WORDS = /gradlew?|Kotest|BehaviorSpec|Kotlin|Spring|vitest|npm (run|test)|npx|eslint|OpenAPI contract test|updateOpenApi/i;

test("sng-skills: be-feat and fe-feat keep only the order and find commands in the config, the stack's guide, then ask", () => {
  for (const [name, area] of [["be-feat", "backend"], ["fe-feat", "frontend"]]) {
    const text = skill(name);
    assert.doesNotMatch(text.replace(/\(default `[a-z-]+`\)/g, ""), TOOL_WORDS, name);
    const order = [/`checks`/, /`Commands` section/, new RegExp("`" + area + "/AGENTS\\.md` names"), /ask the person/];
    const step = text.split("\n").find((l) => /\*\*Check:\*\*/.test(l)) ?? "";
    const at = order.map((re) => step.search(re));
    assert.ok(at.every((i, k) => i >= 0 && (k === 0 || i > at[k - 1])), `${name}: ${at}`);
    assert.match(step, /do not guess[^\n]*give them the `checks` entry/i, name);
  }
});

test("sng-conflicts: refactoring, test removal and commits follow the rule above them in every skill", () => {
  const run = skill("pmx-run");
  assert.doesNotMatch(run, /red-green-refactor/);
  assert.match(run, /`pmx-tdd` red-green steps[^\n]*[Rr]efactoring waits for the review/);
  assert.match(skill("pmx-tdd"), /Refactoring is not part of the loop; it comes after the checks pass, in the review step/);
  const deep = skill("pmx-architecture", "DEEPENING.md");
  assert.doesNotMatch(deep, /delete them\./);
  assert.match(deep, /propose removing them[^\n]*person approves/);
  assert.doesNotMatch(deep, /unchanged copy/);
  assert.match(skill("pmx-adopt"), /Add a `Commands` section/, "a connected project's reference gets the section the skills read");
  const be = skill("be-feat");
  assert.doesNotMatch(be, /and commit `/);
  assert.match(be, /`git\.autoCommit`/);
  assert.ok(existsSync(path.join(repo, "backend/openapi.json")));
});
