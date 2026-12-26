// stack-neutral-guidance (T-064): Spring rules live in the Spring reference, stage skills read tools from the stack's
// guide, and the skills no longer contradict each other.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { selectChecks } from "../lib/verify/checks.mjs";
import "./temp-dir.mjs";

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
const SPRING_WORDS = /\b(Kotlin|Spring|Swagger|PostgreSQL|JPA|Flyway|Kotest|MockK|Konsist|gradlew?|Hibernate|BehaviorSpec|JVM|XxxApi|XxxReadService|XxxWriteService|application\.yml)\b|@(Transactional|RestControllerAdvice)/i;

// One row per rule. Change the number only together with the rule map (a rule that goes needs a person's approval).
const MAPPED_RULES = 80;

test("sng-moved: every rule of the old backend/AGENTS.md is where the map says, and only stack-neutral rules stay", () => {
  const rows = read("product/features/stack-neutral-guidance/rule-map.md").split("\n")
    .filter((l) => l.startsWith("| ") && !l.startsWith("| 옛 ")).map((l) => l.slice(2, -2).split(" | "));
  assert.equal(rows.length, MAPPED_RULES);
  assert.equal(new Set(rows.map((r) => r[0] + r[1])).size, rows.length, "two rows for one rule");
  const target = (r) => { const f = r[2].slice(1, -1); return /^(backend|docs)\//.test(f) ? f : SPRING + f; };
  for (const r of rows) {
    const [, rule, , words, when] = r;
    const file = target(r);
    assert.equal(r.length, 5, rule);
    const at = flat(read(file)).split(words);
    assert.ok(at.length > 1, `${rule}: "${words}" is not in ${file}`);
    // A part of a sentence would let the rest of the rule go unseen.
    assert.ok(/^[A-Z`]/.test(words) && (words.endsWith(".") || /^ [|(]/.test(at[1])), `${rule}: a whole sentence, table cell or command`);
    assert.equal(when, file === "backend/AGENTS.md" ? "늘" : /\/frontend\//.test(file) ? "화면 작업" : "백엔드 작업", rule);
  }
  const from = [...new Set(rows.map((r) => r[0]))];
  assert.deepEqual(from.filter((f) => !/^(be|fe)-feat /.test(f)), OLD_SECTIONS);
  assert.deepEqual(from.filter((f) => /^(be|fe)-feat /.test(f)), ["be-feat 3단계", "be-feat 4단계", "be-feat 5단계", "fe-feat 3단계", "fe-feat 4단계", "fe-feat 5단계"]);

  const agents = read("backend/AGENTS.md");
  assert.doesNotMatch(agents.replace(/`[^`]*spring-boot[^`]*`/g, ""), SPRING_WORDS);
  assert.ok(Buffer.byteLength(agents) <= 3072, `${Buffer.byteLength(agents)} bytes`);
  assert.match(agents, /docs\/reference-code\/backend\/<stack>\/\*\*\/\[CONTEXT\]_guidelines\.md`\. The rules of that reference hold as if they were written here\./);

  const { answers } = normalize({ name: "shop", githubOwner: "me", kotlinPackage: "com.example.shop" });
  const files = planFiles(answers);
  for (const f of new Set(rows.map(target).filter((f) => !f.includes("/frontend/")))) {
    assert.equal(files.get(f)?.data.toString(), read(f).replaceAll("com.example.app", "com.example.shop"), f);
  }
});

const FRONT = "docs/reference-code/frontend/";
const STACKS = [
  { guide: SPRING + G, dir: "backend", check: "backend-test", one: "./gradlew test --tests <fully qualified class name>", contract: "./gradlew test -PupdateOpenApi --no-daemon" },
  { guide: `${FRONT}react-vite/${G}`, dir: "frontend", check: "frontend-check", one: "npm run test -- <path>` or `npx --no-install vitest run <path>", contract: "npm run api:types" },
  { guide: `${FRONT}nextjs/${G}`, dir: "templates/frontend/nextjs", check: "template-frontend-nextjs-check", one: "npm run test -- <path>` or `npx --no-install vitest run <path>", contract: "npm run api:types" },
];

test("sng-commands: each stack's first guide names commands that exist, with the one scripts/verify runs", () => {
  const checks = selectChecks({ root: repo, changed: [], all: true });
  for (const { guide, dir, check, one, contract } of STACKS) {
    const commands = section(read(guide), "Commands");
    assert.ok(commands, `${guide}: no Commands section`);
    const row = (need) => commands.split("\n").find((l) => l.startsWith("| ") && need.test(l.split(" | ")[0])) ?? "";
    const full = checks.find((c) => c.name === check);
    assert.equal(full.cwd, dir, guide);
    assert.ok(commands.includes(`Run them in \`${dir}/\``), `${guide}: the folder`);
    assert.match(commands, /An acceptance `verify` command starts in the project root: put `cd [^`]+ && ` before the command there\./, guide);
    assert.ok(row(/what `scripts\/verify` runs/).includes(`\`${full.cmd}\``), `${guide}: the full check`);
    assert.ok(row(/^\| One /).includes(`\`${one}\``), `${guide}: one test`);
    assert.ok(row(/again after/).includes(`\`${contract}\``), `${guide}: the contract`);
    if (dir === "backend") continue;
    const { scripts } = JSON.parse(read(`${dir}/package.json`));
    assert.match(scripts.test, /^vitest run/, guide);
    for (const [, n] of commands.matchAll(/npm run ([a-z:]+)/g)) assert.ok(scripts[n], `${guide}: npm run ${n} is not in ${dir}/package.json`);
    // A project without a backend gets a package.json without these two (install.mjs).
    assert.match(commands, /`api:types` and `check:api` exist only in a project with a backend/, guide);
  }
  assert.match(read("backend/build.gradle.kts"), /hasProperty\("updateOpenApi"\)/);
  const next = planFiles(normalize({ name: "shop", githubOwner: "me", frontend: "nextjs" }).answers).get(`${FRONT}nextjs/${G}`).data.toString();
  assert.match(next, /Run them in `frontend\/`/, "a new project has the app in frontend/");
});

const TOOL_WORDS = /gradlew?|Kotest|BehaviorSpec|Kotlin|Spring|JUnit|Maven|pytest|vitest|jest|playwright|\b(npm|npx|pnpm|yarn|bun)\b|eslint|api:types|OpenAPI contract test|updateOpenApi/i;

test("sng-skills: be-feat and fe-feat keep only the order and find commands in the config, the stack's guide, then ask", () => {
  for (const [name, area] of [["be-feat", "backend"], ["fe-feat", "frontend"]]) {
    const text = skill(name);
    assert.doesNotMatch(text.replace(/\(default `[a-z-]+`\)/g, ""), TOOL_WORDS, name);
    assert.match(text, /Test tools,?( naming)? and commands come from there, not from this file/, name);
    const order = [/`checks`/, /`Commands` section/, new RegExp("`" + area + "/AGENTS\\.md` names"), /ask the person/];
    const step = text.split("\n").find((l) => /\*\*Check:\*\*/.test(l)) ?? "";
    const at = order.map((re) => step.search(re));
    assert.ok(at.every((i, k) => i >= 0 && (k === 0 || i > at[k - 1])), `${name}: ${at}`);
    assert.match(step, /do not guess: ask the person, and give them the `checks` entry to add/, name);
    assert.match(step, /Give them that entry too when `scripts\/verify` does not name your check among those it ran/, name);
    assert.match(step, /`checks` replaces every default check, so it must list the other folder's too/, name);
    assert.match(step, /say in the report that the folder was not checked/, name);
  }
  const be = skill("be-feat"), fe = skill("fe-feat");
  assert.match(be, /Acceptance `verify` commands run only this feature's tests, with the guide's command for one test\./);
  assert.match(be, /write it again with the stack's command for it \(without one, the message of the failing contract test names it\)/);
  assert.match(be, /the `Commands` section of `docs\/reference-code\/frontend\/<stack>\/\[CONTEXT\]_guidelines\.md`/);
  assert.match(be, /architecture rules when the project has them \(protected: do not edit them to pass\)/);
  assert.match(fe, /write them again with the stack's command for it \(without one, the message of the failing check names it/);
  assert.match(fe, /with a tool the project already has installed: they never download one\./);
  assert.match(skill("pmx-adopt"), /Add a `Commands` section \(the full check, one test, generated files, and the folder they run in\), which `be-feat` and `fe-feat` read\./);
});

test("sng-conflicts: refactoring, test removal and commits follow the rule above them in every skill", () => {
  const run = skill("pmx-run"), tdd = skill("pmx-tdd"), review = skill("pmx-review");
  for (const s of [run, tdd]) assert.doesNotMatch(s, /red-green-refactor|refactor(ing)? after each/i);
  assert.match(run, /`pmx-tdd` red-green steps\.[^\n]*Refactoring waits for the review below, when the checks pass\./);
  assert.match(tdd, /Refactoring is not part of the loop; it comes after the checks pass, in the review step \(`pmx-review`\)\./);
  assert.match(review, /Code stage: do the refactoring that `pmx-tdd` left for this step/);
  assert.match(review, /the leader does not run the code stage, so it refactors when its checks pass/);

  const deep = skill("pmx-architecture", "DEEPENING.md");
  assert.doesNotMatch(deep, /delete them|remove them right away|unchanged copy/i);
  assert.match(deep, /propose removing them, naming the new test that covers each\. A person approves before they go \(`pmx-run` section 0\); until then they stay and pass\./);

  const be = skill("be-feat");
  assert.match(be, /Both files are part of this change; who commits it follows `git\.autoCommit`\./);
  assert.equal(be.match(/commit/gi).length, 2, "be-feat says nothing else about committing");
});
