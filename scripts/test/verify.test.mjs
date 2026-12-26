import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { commit, fakeBin, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

test("all base checks pass: VERIFIED, exit 0, result.json and last-verified written", () => {
  const dir = tempProject();
  commit(dir, { "docs/a.md": "a\n" });
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /verify: VERIFIED/);
  const res = lastResult(dir);
  assert.equal(res.verdict, "VERIFIED");
  assert.deepEqual(res.checks.map((c) => c.name), ["root-test-scripts", "root-check-config", "root-check-docs", "secrets"]);
  assert.ok(existsSync(path.join(dir, ".pmaster/state/last-verified.json")));
});

test("a failing check: NOT VERIFIED, exit 1, log tail in the output", () => {
  const dir = tempProject();
  commit(dir, { "package.json": JSON.stringify({ scripts: { "check:docs": "echo 'heading 3 is wrong' && exit 1" } }) });
  const r = verify(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /fail\s+check root-check-docs/);
  assert.match(r.stdout, /\| heading 3 is wrong/);
});

test("fails once then passes on rerun: INCONCLUSIVE (flaky), exit 2", () => {
  const dir = tempProject();
  const flaky = `node -e "const f='.flaky';const fs=require('fs');if(fs.existsSync(f))process.exit(0);fs.writeFileSync(f,'');process.exit(1)"`;
  commit(dir, { "package.json": JSON.stringify({ scripts: { "test:scripts": flaky } }) });
  const r = verify(dir);
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stdout, /flaky\s+check root-test-scripts/);
  assert.equal(lastResult(dir).checks[0].attempts, 2);
});

test("terraform file changed without terraform installed: INCONCLUSIVE with doctor hint", () => {
  const dir = tempProject();
  commit(dir, { "infra/main.tf": 'terraform {}\n' });
  const r = verify(dir);
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stdout, /inconclusive\s+check terraform-infra: missing terraform\. Run scripts\/doctor/);
});

test("backend-only change runs the backend test and the frontend API type check, not the full frontend check", () => {
  const dir = tempProject({
    "backend/gradlew": "#!/bin/sh\nexit 0\n",
    "frontend/package.json": JSON.stringify({ scripts: { check: "exit 1", "check:api": "exit 0" } }),
  });
  chmodSync(path.join(dir, "backend/gradlew"), 0o755);
  commit(dir, { "backend/src/main/A.kt": "class A\n" });
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  assert.deepEqual(lastResult(dir).checks.map((c) => c.name), ["backend-test", "frontend-check-api", "secrets"]);
});

test("--all runs every check even without changes", () => {
  const dir = tempProject({ "frontend/package.json": JSON.stringify({ scripts: { check: "exit 0" } }) });
  const r = verify(dir, "--all");
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /merge-base is HEAD/);
  assert.deepEqual(lastResult(dir).checks.map((c) => c.name), ["frontend-check", "root-test-scripts", "root-check-config", "root-check-docs"]);
});

test("a package with dependencies but no node_modules is INCONCLUSIVE, not a failure", () => {
  const dir = tempProject();
  commit(dir, { "package.json": JSON.stringify({ scripts: { "check:docs": "exit 0" }, devDependencies: { ajv: "8.20.0" } }) });
  const r = verify(dir);
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stdout, /no node_modules in \.\. Run npm ci there/);
});

test("CI summary lists the verdict and acceptance.json changes", () => {
  const dir = tempProject();
  commit(dir, { "docs/a.md": "a\n" });
  const summary = path.join(tempDir("pmx-sum-"), "summary.md");
  const r = verify(dir, "", { GITHUB_STEP_SUMMARY: summary });
  assert.equal(r.status, 0, r.stdout);
  const md = readFileSync(summary, "utf8");
  assert.match(md, /## verify \(\.\): VERIFIED/);
  assert.match(md, /### acceptance.json changes\n\nnone/);
});

const taskList = (planned, completed = "") => `# Tasks\n\n\`\`\`md\n- [ ] T-001 example -> verify: x\n\`\`\`\n\n## Planned\n\n${planned}\n\n## Completed\n\n${completed}\n`;
const line = (id, title, done = false) => `- [${done ? "x" : " "}] ${id} ${title} -> verify: npm test`;

test("twice-new-fails: a task number this change gives to a second task fails; a free number and a code block's example do not", () => {
  const dir = tempProject({ "TASKS.md": taskList(line("T-001", "first"), line("T-002", "old cart", true)) });
  commit(dir, { "TASKS.md": taskList(`${line("T-001", "first")}\n${line("T-002", "new search")}`, line("T-002", "old cart", true)) });
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+tasks TASKS\.md: T-002 .*Planned "new search".*Completed "old cart".*new number/);
  assert.doesNotMatch(r.stdout, /T-001/);
  assert.deepEqual(lastResult(dir).tasks.twice.map((t) => t.id), ["T-002"]);
  commit(dir, { "TASKS.md": taskList(`${line("T-001", "first")}\n${line("T-003", "new search")}`, line("T-002", "old cart", true)) });
  const free = verify(dir);
  assert.equal(free.status, 0, free.stdout);

  const fresh = tempProject();
  commit(fresh, { "TASKS.md": taskList(`${line("T-005", "a")}\n${line("T-005", "b")}`) });
  const f = verify(fresh);
  assert.equal(f.status, 1, f.stdout);
  assert.match(f.stdout, /T-005/);
});

test("twice-old-noted: a number already used twice on the base is a note; using it once more, or another one twice, fails", () => {
  const cart = line("T-002", "cart"), search = line("T-002", "search"), pay = line("T-003", "pay");
  const dir = tempProject({ "TASKS.md": taskList(`${cart}\n${search}\n${pay}`) });
  commit(dir, { "docs/a.md": "a\n" });
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /note: .*T-002 .*"cart".*"search"/);
  commit(dir, { "TASKS.md": taskList(`${cart}\n${search}\n${pay}\n${line("T-002", "third")}`) });
  const more = verify(dir);
  assert.equal(more.status, 1, more.stdout);
  assert.match(more.stdout, /fail\s+tasks TASKS\.md: T-002 /);
  commit(dir, { "TASKS.md": taskList(`${cart}\n${pay}\n${line("T-003", "search")}`) });
  const other = verify(dir);
  assert.equal(other.status, 1, other.stdout);
  assert.match(other.stdout, /fail\s+tasks TASKS\.md: T-003 /);
  assert.doesNotMatch(other.stdout, /T-002/);
});

test("TASKS.md task without a verify field fails", () => {
  const dir = tempProject();
  commit(dir, { "TASKS.md": "# Tasks\n\n## Planned\n\n- [ ] T-001 do it -> verify: npm test\n- [ ] T-002 no check here\n" });
  const r = verify(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /T-002 in TASKS.md has no verify field/);
});

test("--root checks a project in a subfolder and keeps evidence there", () => {
  const dir = tempProject();
  commit(dir, { "examples/demo/package.json": JSON.stringify({ scripts: { "check:docs": "exit 1" } }) });
  write(dir, "unrelated.txt", "x");
  const r = verify(dir, "--root examples/demo", { PATH: fakeBin() });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /root examples\/demo/);
  assert.equal(lastResult(dir, "examples/demo").verdict, "NOT VERIFIED");
});

test("an unreadable root package.json fails instead of silently skipping the root checks", () => {
  const dir = tempProject();
  commit(dir, { "package.json": '{"scripts": {"check:docs": "exit 0",}}' });
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+check root-package-json/);
});

test("an unknown option prints usage and exits 2, not NOT VERIFIED", () => {
  const dir = tempProject();
  const r = verify(dir, "--bogus");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage: scripts\/verify/);
});

test("--base compares with the named branch; an unknown base exits 2", () => {
  const dir = tempProject();
  try {
    commit(dir, { "a.txt": "a\n" });
    sh(dir, "git branch mid");
    commit(dir, { "b.txt": "b\n" });
    const mid = sh(dir, "git rev-parse --short=7 mid").stdout.trim();
    let r = verify(dir, "--base mid");
    assert.match(r.stdout, new RegExp(`base mid, merge-base ${mid}`), r.stdout + r.stderr);
    r = verify(dir, "--base nope");
    assert.equal(r.status, 2);
    assert.match(r.stderr, /cannot find the base nope/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const SPRING_GUIDE = "# S\n\n- 기준 버전: Spring Boot 4.1, Kotlin 2.3, Java 25 (확인 2026-12-01, 출처 https://spring.io)\n";
const springGradle = (boot) => `plugins {\n    kotlin("jvm") version "2.3.21"\n    id("org.springframework.boot") version "${boot}"\n}\nval jvmVersion = 25\njava { toolchain { languageVersion.set(JavaLanguageVersion.of(jvmVersion)) } }\n`;

test("a build file version that differs from the reference baseline: NOT VERIFIED via reference-versions", () => {
  const dir = tempProject({
    "backend/build.gradle.kts": springGradle("4.1.0"),
    "docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.md": SPRING_GUIDE,
  });
  commit(dir, { "backend/build.gradle.kts": springGradle("4.0.0") });
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /fail\s+check reference-versions/);
  assert.match(r.stdout, /declares Spring Boot 4\.0 but docs\/reference-code\/backend\/spring-boot says Spring Boot 4\.1/);
});

test("a root without docs/reference-code skips the version check even with --all", () => {
  const dir = tempProject({ "backend/build.gradle.kts": springGradle("4.0.0") });
  const r = verify(dir, "--all");
  assert.equal(r.status, 0, r.stdout);
  assert.ok(!lastResult(dir).checks.some((c) => c.name === "reference-versions"));
});

test("a change under templates/<area>/<stack> runs that folder's npm run check", () => {
  const dir = tempProject({ "templates/frontend/nextjs/package.json": JSON.stringify({ scripts: { check: "exit 0" } }) });
  commit(dir, { "templates/frontend/nextjs/src/a.ts": "export const a = 1\n" });
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  const check = lastResult(dir).checks.find((c) => c.name === "template-frontend-nextjs-check");
  assert.equal(check?.command, "cd templates/frontend/nextjs && npm run check");
});

test("CI summary lists reference-code changes and baseline line edits", () => {
  const dir = tempProject({ "docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.md": SPRING_GUIDE });
  commit(dir, { "docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.md": SPRING_GUIDE.replace("4.1", "4.2") });
  const summary = path.join(tempDir("pmx-sum-"), "summary.md");
  verify(dir, "", { GITHUB_STEP_SUMMARY: summary });
  const md = readFileSync(summary, "utf8");
  assert.match(md, /### reference-code changes\n\n```\n.*spring-boot/);
  assert.match(md, /\+- 기준 버전: Spring Boot 4\.2/);
});

test("a change to workflow.config.json alone selects the reference-versions check", async () => {
  const { selectChecks } = await import("../lib/verify/checks.mjs");
  const dir = tempProject({ "docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.md": "x" });
  try {
    const names = selectChecks({ root: dir, changed: ["workflow.config.json"], all: false, mergeBase: "x", head: "x" }).map((c) => c.name);
    assert.ok(names.includes("reference-versions"), names.join(","));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("same-failure counter: STOP after maxSameFailure identical failures, cleared by VERIFIED", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 3 }), "product/features/demo/progress.md": "# p\n" });
  try {
    commit(dir, { "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "echo 'boom 1' && exit 1", "check:config": "true", "check:docs": "true" } }) });
    assert.doesNotMatch(verify(dir, "--feature demo").stdout, /STOP/);
    assert.doesNotMatch(verify(dir, "--feature demo").stdout, /STOP/);
    const third = verify(dir, "--feature demo");
    assert.equal(third.status, 1, "the verdict does not change");
    assert.match(third.stdout, /STOP same-failure limit: "check root-test-scripts: boom N" failed 3 times/);
    assert.match(readFileSync(path.join(dir, "product/features/demo/progress.md"), "utf8"), /same-failure: check root-test-scripts: boom N ×3 \(limit 3\)/);
    commit(dir, { "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "true", "check:config": "true", "check:docs": "true" } }) });
    assert.equal(verify(dir, "--feature demo").status, 0);
    // The count is read back from the evidence (records-cleanup): no attempts.json, and VERIFIED ends the run of failures.
    assert.ok(!existsSync(path.join(dir, ".pmaster/state/attempts.json")));
    commit(dir, { "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "echo 'boom 1' && exit 1", "check:config": "true", "check:docs": "true" } }) });
    assert.doesNotMatch(verify(dir, "--feature demo").stdout, /STOP/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("different failures do not add up to the same-failure limit", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ maxSameFailure: 2 }) });
  try {
    commit(dir, { "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "echo 'error: first' && exit 1", "check:config": "true", "check:docs": "true" } }) });
    verify(dir);
    commit(dir, { "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": "echo 'error: second' && exit 1", "check:config": "true", "check:docs": "true" } }) });
    assert.doesNotMatch(verify(dir).stdout, /STOP/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("checks in workflow.config.json replace the default backend and frontend checks (pmx-adopt P5)", async () => {
  const { selectChecks } = await import("../lib/verify/checks.mjs");
  const dir = tempProject({ "backend/gradlew": "", "frontend/package.json": "{}", "gradlew": "" });
  const config = { checks: [
    { name: "gradle-test", cwd: ".", command: "./gradlew test", paths: ["backend/", "payment-mock/", "build.gradle.kts"], needs: ["java", "docker"] },
    { name: "frontend-check", cwd: "frontend", command: "npm run check", paths: ["frontend/"], needs: ["npm"] },
  ] };
  // Root checks (check:config and the like) still follow their own rule; only the project checks are compared here.
  const project = new Set(["gradle-test", "frontend-check", "backend-test", "frontend-check-api"]);
  const names = (changed, all = false) => selectChecks({ root: dir, changed, all, mergeBase: "x", head: "x", config }).map((c) => c.name).filter((n) => project.has(n));
  try {
    assert.deepEqual(names(["payment-mock/src/A.kt"]), ["gradle-test"]);
    assert.deepEqual(names(["build.gradle.kts"]), ["gradle-test"], "an exact path matches");
    assert.deepEqual(names(["build.gradle.kts.bak"]), [], "an exact path is not a prefix");
    assert.deepEqual(names(["backend/A.kt"]), ["gradle-test"], "no frontend-check-api with checks");
    assert.deepEqual(names(["frontend/src/a.ts"]), ["frontend-check"]);
    assert.deepEqual(names([], true), ["gradle-test", "frontend-check"]);
    const [g, f] = selectChecks({ root: dir, changed: [], all: true, mergeBase: "x", head: "x", config });
    assert.deepEqual({ cwd: g.cwd, cmd: g.cmd, needs: g.needs, nodeModules: g.nodeModules }, { cwd: ".", cmd: "./gradlew test", needs: ["java", "docker"], nodeModules: undefined });
    assert.equal(f.nodeModules, "frontend", "an npm check needs node_modules in its folder");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("without checks in the config the selected checks are unchanged (pmx-adopt P5)", async () => {
  const { selectChecks } = await import("../lib/verify/checks.mjs");
  const dir = tempProject({ "backend/gradlew": "", "frontend/package.json": "{}" });
  try {
    const sel = (changed, config) => selectChecks({ root: dir, changed, all: false, mergeBase: "x", head: "x", config }).map((c) => c.name);
    assert.deepEqual(sel(["backend/A.kt"], {}), ["backend-test", "frontend-check-api"]);
    assert.deepEqual(sel(["backend/A.kt"], undefined), ["backend-test", "frontend-check-api"]);
    assert.deepEqual(sel(["frontend/a.ts"], {}), ["frontend-check"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("verify runs the configured checks end to end (pmx-adopt P5)", () => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ checks: [{ name: "root-build", cwd: ".", command: "echo built-by-config", paths: ["src/"] }] }) });
  try {
    commit(dir, { "src/a.txt": "a" });
    const r = verify(dir, "--all");
    const checks = lastResult(dir).checks;
    assert.ok(checks.some((c) => c.name === "root-build" && c.status === "pass"), r.stdout + r.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a change to the root build.gradle.kts selects the reference-versions check (pmx-adopt P11)", async () => {
  const { selectChecks } = await import("../lib/verify/checks.mjs");
  const dir = tempProject({ "docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.md": "x" });
  try {
    const names = selectChecks({ root: dir, changed: ["build.gradle.kts"], all: false, mergeBase: "x", head: "x" }).map((c) => c.name);
    assert.ok(names.includes("reference-versions"), names.join(","));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("verify-root-checks-direct: in an adopted project config and docs checks run the protected scripts whatever the root package.json says", async () => {
  const { selectChecks } = await import("../lib/verify/checks.mjs");
  for (const scripts of [{ "check:docs": "true", "check:config": "true" }, undefined]) {
    const dir = tempDir("pmx-direct-");
    try {
      write(dir, "package.json", JSON.stringify({ name: "app", ...(scripts ? { scripts } : {}) }));
      const checks = selectChecks({ root: dir, changed: ["docs/a.md"], all: false, mergeBase: "x", head: "x", config: { adopted: true } });
      const by = Object.fromEntries(checks.map((c) => [c.name, c.cmd]));
      assert.match(by["root-check-config"] ?? "", /^node .*scripts\/check-config\.mjs/, JSON.stringify(scripts));
      assert.match(by["root-check-docs"] ?? "", /^node .*scripts\/check-docs\.mjs/, JSON.stringify(scripts));
      write(dir, "workflow.config.json", JSON.stringify({ adopted: true, bogusKey: 1 }));
      const run = spawnSync("sh", ["-c", by["root-check-config"]], { cwd: dir, encoding: "utf8" });
      assert.equal(run.status, 1, "the selected command really checks the project's config");
      assert.match(run.stderr, /bogusKey/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});
