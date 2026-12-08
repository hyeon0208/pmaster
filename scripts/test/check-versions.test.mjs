import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { write } from "./verify-helpers.mjs";

const script = path.join(import.meta.dirname, "..", "check-versions.mjs");
const run = (dir) => spawnSync(process.execPath, [script, dir], { encoding: "utf8" });

const gradle = ({ boot = "4.1.0", bom = boot, kotlin = "2.3.21", jvm = "val jvmVersion = 25" } = {}) => `plugins {
    kotlin("jvm") version "${kotlin}"
    id("org.springframework.boot") version "${boot}"
}
${jvm}
java { toolchain { languageVersion.set(JavaLanguageVersion.of(jvmVersion)) } }
dependencies { implementation(platform("org.springframework.boot:spring-boot-dependencies:${bom}")) }
`;
const guide = (line) => `# Stack\n\n${line}\n\nbody\n`;
const SPRING = "- 기준 버전: Spring Boot 4.1, Kotlin 2.3, Java 25 (확인 2026-12-01, 출처 https://spring.io)";
const VITE = "- 기준 버전: React 19.2, Vite 8.2 (확인 2026-12-01, 출처 https://react.dev)";
const NEXT = "- 기준 버전: Next.js 16.4, React 19.3 (확인 2026-12-01, 출처 https://nextjs.org)";
const G = "[CONTEXT]_guidelines.md";

function project(files) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-versions-"));
  const base = {
    "backend/build.gradle.kts": gradle(),
    "frontend/package.json": JSON.stringify({ dependencies: { react: "^19.2.8" }, devDependencies: { vite: "^8.2.0" } }),
    [`docs/reference-code/backend/spring-boot/${G}`]: guide(SPRING),
    [`docs/reference-code/frontend/react-vite/${G}`]: guide(VITE),
    [`docs/reference-code/frontend/nextjs/${G}`]: guide(NEXT),
  };
  for (const [f, t] of Object.entries({ ...base, ...files })) if (t !== null) write(dir, f, t);
  return dir;
}

function check(files) {
  const dir = project(files);
  try {
    return run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("matching versions pass", () => {
  const r = check({});
  assert.equal(r.status, 0, r.stderr);
});

test("the English baseline line is read like the Korean one", () => {
  const r = check({ [`docs/reference-code/frontend/react-vite/${G}`]: guide("- Baseline: React 19.1, Vite 8.2 (checked 2026-12-08, source https://react.dev)") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /declares React 19\.2 but docs\/reference-code\/frontend\/react-vite says React 19\.1/);
});

test("a newer React minor than the baseline fails with how to fix it", () => {
  const r = check({ "frontend/package.json": JSON.stringify({ dependencies: { react: "^19.3.1" }, devDependencies: { vite: "^8.2.0" } }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /frontend\/package\.json declares React 19\.3 but docs\/reference-code\/frontend\/react-vite says React 19\.2/);
  assert.match(r.stderr, /Fix the build file to the baseline version/);
  assert.match(r.stderr, /get human approval first/);
});

test("a patch-only difference passes", () => {
  const r = check({ "backend/build.gradle.kts": gradle({ boot: "4.1.9" }) });
  assert.equal(r.status, 0, r.stderr);
});

test("Spring Boot 4.0 in the build file fails", () => {
  const r = check({ "backend/build.gradle.kts": gradle({ boot: "4.0.0" }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /declares Spring Boot 4\.0 but .* says Spring Boot 4\.1/);
});

test("Spring Boot plugin and BOM disagreeing fails", () => {
  const r = check({ "backend/build.gradle.kts": gradle({ bom: "4.0.0" }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Spring Boot 4\.1\.0 in plugins and 4\.0\.0 in the BOM/);
});

test("Java toolchain resolves a val name and compares the major", () => {
  const r = check({ "backend/build.gradle.kts": gradle({ jvm: "val jvmVersion = 21" }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /declares Java 21 but .* says Java 25/);
});

test("a missing baseline line fails instead of skipping", () => {
  const r = check({ [`docs/reference-code/backend/spring-boot/${G}`]: guide("no line here") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /has no readable baseline line/);
});

test("a baseline line without a required item fails", () => {
  const r = check({ [`docs/reference-code/frontend/react-vite/${G}`]: guide("- 기준 버전: React 19.2 (확인 2026-12-01, 출처 https://react.dev)") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /has no readable baseline line.*Vite/);
});

test("a package.json with next pairs with the nextjs reference", () => {
  const r = check({ "frontend/package.json": JSON.stringify({ dependencies: { next: "16.4.6", react: "19.3.1" } }) });
  assert.equal(r.status, 0, r.stderr);
});

test("a stack with no reference folder fails", () => {
  const r = check({ [`docs/reference-code/frontend/nextjs/${G}`]: null, "frontend/package.json": JSON.stringify({ dependencies: { next: "16.4.6", react: "19.3.1" } }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no reference for frontend\/nextjs/);
});

test("templates/<area>/<stack> pairs with its reference, so a broken nextjs baseline is caught", () => {
  const tpl = { "templates/frontend/nextjs/package.json": JSON.stringify({ dependencies: { next: "16.4.6", react: "19.3.1" } }) };
  assert.equal(check(tpl).status, 0);
  const r = check({ ...tpl, [`docs/reference-code/frontend/nextjs/${G}`]: guide("gone") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /nextjs.*has no readable baseline line/);
});

test("a non-numeric declared version fails", () => {
  const r = check({ "frontend/package.json": JSON.stringify({ dependencies: { react: "latest" }, devDependencies: { vite: "^8.2.0" } }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /React version "latest"/);
});

test("no docs/reference-code: nothing to check, exit 0", () => {
  const r = check({ [`docs/reference-code/backend/spring-boot/${G}`]: null, [`docs/reference-code/frontend/react-vite/${G}`]: null, [`docs/reference-code/frontend/nextjs/${G}`]: null });
  assert.equal(r.status, 0, r.stderr);
});

test("a version that cannot be found fails instead of being skipped", () => {
  const r = check({ "frontend/package.json": JSON.stringify({ devDependencies: { vite: "^8.2.0" } }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /cannot find React in frontend\/package\.json/);
  const g = check({ "backend/build.gradle.kts": 'plugins {\n    alias(libs.plugins.spring.boot)\n}\n' });
  assert.equal(g.status, 1);
  assert.match(g.stderr, /cannot find Spring Boot in backend\/build\.gradle\.kts/);
});

test("Java from jvmToolchain and a typed val is read", () => {
  const text = gradle({ jvm: "val jvmVersion: Int = 21" }).replace(/java \{.*\n/, "kotlin { jvmToolchain(jvmVersion) }\n");
  const r = check({ "backend/build.gradle.kts": text });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /declares Java 21 but/);
});

test("a Java expression that is not a number or name fails with a message, not a crash", () => {
  const text = gradle().replace("JavaLanguageVersion.of(jvmVersion)", "JavaLanguageVersion.of(libs.versions.java.get().toInt())");
  const r = check({ "backend/build.gradle.kts": text });
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.stderr, /SyntaxError/);
  assert.match(r.stderr, /cannot find Java/);
});

test("range forms that cannot be reduced to one major.minor fail with a message", () => {
  for (const react of ["^18.3.0 || ^19.2.0", "19.x", "19"]) {
    const r = check({ "frontend/package.json": JSON.stringify({ dependencies: { react }, devDependencies: { vite: "^8.2.0" } }) });
    assert.equal(r.status, 1, react);
    assert.match(r.stderr, /is not a single major\.minor/, react);
  }
});

test("workflow.config.json stack that differs from the build file fails", () => {
  const r = check({ "workflow.config.json": JSON.stringify({ stack: { frontend: "nextjs" } }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /workflow\.config\.json says stack\.frontend "nextjs" but frontend\/package\.json is frontend\/react-vite/);
});

test("workflow.config.json stack that matches passes", () => {
  const r = check({ "workflow.config.json": JSON.stringify({ stack: { backend: "spring-boot", frontend: "react-vite" } }) });
  assert.equal(r.status, 0, r.stderr);
});

test("templates are not compared with the project's configured stack", () => {
  const nextPkg = JSON.stringify({ dependencies: { next: "16.4.6", react: "19.3.1" } });
  const r = check({ "templates/frontend/nextjs/package.json": nextPkg, "workflow.config.json": JSON.stringify({ stack: { backend: "spring-boot", frontend: "react-vite" } }) });
  assert.equal(r.status, 0, r.stderr);
});

test("an unreadable workflow.config.json is reported, not a crash", () => {
  const r = check({ "workflow.config.json": "{ nope" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /workflow\.config\.json is not valid JSON/);
});

// pmx-adopt P11: a multi-project build declares plugin versions in the root build file and the toolchain in backend/.
const ROOT_PLUGINS = `plugins {\n    kotlin("jvm") version "2.3.21" apply false\n    id("org.springframework.boot") version "4.1.3" apply false\n}\n`;
const BACKEND_JVM = `plugins {\n    kotlin("jvm")\n    id("org.springframework.boot")\n}\nval jvmVersion = 25\nkotlin { jvmToolchain(jvmVersion) }\n`;

test("versions split between the root and backend build files are read item by item", () => {
  const r = check({ "build.gradle.kts": ROOT_PLUGINS, "backend/build.gradle.kts": BACKEND_JVM });
  assert.equal(r.status, 0, r.stderr);
});

test("a root build file version that differs from the baseline fails naming the root file", () => {
  const r = check({ "build.gradle.kts": ROOT_PLUGINS.replace("4.1.3", "4.0.2"), "backend/build.gradle.kts": BACKEND_JVM });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^build\.gradle\.kts declares Spring Boot 4\.0/m);
});

test("backend/build.gradle.kts wins over the root file for an item it declares", () => {
  const r = check({ "build.gradle.kts": ROOT_PLUGINS.replace("4.1.3", "4.0.2") });
  assert.equal(r.status, 0, r.stderr);
});

test("a missing item names both files it looked in", () => {
  const r = check({ "build.gradle.kts": ROOT_PLUGINS, "backend/build.gradle.kts": BACKEND_JVM.replace("val jvmVersion = 25\nkotlin { jvmToolchain(jvmVersion) }\n", "") });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /cannot find Java in backend\/build\.gradle\.kts or build\.gradle\.kts/);
});
