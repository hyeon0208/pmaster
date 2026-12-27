// app-folders-connect (T-208): connecting an existing project finds every app wherever it is, proposes its place, roles and
// check command, and writes the approved list as "apps". Projects connected before, and their answers, stay as they were.
// The sample projects are built in temp folders, never checked in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { adoptPlan, analyze } from "../lib/install/adopt.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { appNotes, selectChecks } from "../lib/verify/checks.mjs";
import { at, commitAll, digestOf, env, git, landAdopt, out, read, releasedThenHere, source, update, write, wtOf } from "./pmx-update-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const PAGE = "export default function Page() {\n  return null\n}\n";
const ROUTE = "export async function GET() {\n  return Response.json({ ok: true })\n}\n";
const pkg = (scripts, dependencies, more = {}) => JSON.stringify({ private: true, scripts, dependencies, ...more });
const REACT = { react: "19.3.0" };
const next = (scripts = {}) => ({ "package.json": pkg(scripts, { next: "16.4.5", ...REACT }), "package-lock.json": "{}", "app/page.tsx": PAGE });
const vite = (scripts = {}) => ({ "package.json": pkg(scripts, REACT, { devDependencies: { vite: "8.2.0" } }), "package-lock.json": "{}", "index.html": "<div id=root></div>\n", "src/main.tsx": PAGE });
const BOOT = 'plugins {\n    id("org.springframework.boot") version "4.1.3"\n}\nkotlin { jvmToolchain(21) }\n';
const MAIN = "@SpringBootApplication\nclass App\n";
const spring = { "build.gradle.kts": BOOT, "settings.gradle.kts": 'rootProject.name = "server"\n', gradlew: "#!/bin/sh\nexit 0\n", "src/main/kotlin/App.kt": MAIN };
const under = (dir, files) => Object.fromEntries(Object.entries(files).map(([f, text]) => [`${dir}/${f}`, text]));

function sample(files) {
  const dir = path.join(tempDir("app-connect-"), "shop");
  for (const [f, text] of Object.entries({ "README.md": "# shop\n", ...files })) write(dir, f, text);
  git(dir, "init", "-q", "-b", "main");
  git(dir, "remote", "add", "origin", "https://github.com/someone/shop.git");
  for (const f of Object.keys(files).filter((x) => path.basename(x) === "gradlew")) chmodSync(path.join(dir, f), 0o755);
  commitAll(dir, "base");
  return dir;
}
const draft = (files) => {
  const { answers, notes } = analyze(sample(files));
  assert.deepEqual(normalize(answers, { adopt: true }).errors, []);
  return { ...answers, notes };
};
const adopt = (dir, args = [], from = repo) => spawnSync(path.join(from, "scripts/pmx-init"), ["--adopt", dir, ...args], { encoding: "utf8", env });
const connect = (dir, ...args) => { const r = adopt(dir, ["--yes", ...args]); assert.equal(r.status, 0, r.stdout + r.stderr); return r; };
const configOf = (dir) => JSON.parse(read(dir, "workflow.config.json"));
const answersFile = (dir, answers) => { const f = path.join(path.dirname(dir), "answers.json"); writeFileSync(f, JSON.stringify(answers)); return f; };
const installs = (dir) => [...read(dir, ".github/workflows/pmaster.yml").matchAll(/^ *\(cd (.+) && npm ci\)$/gm)].map((m) => m[1]);
const noteOn = (notes, word) => notes.find((n) => n.includes(word)) ?? "";

const SCREEN = ["screen"], SERVER = ["server"], BOTH = ["screen", "server"];
const THREE = { ...under("apps/shop", { ...next({ check: "node -e 0" }), "app/api/orders/route.ts": ROUTE }), ...under("apps/admin", vite({ test: "node -e 0" })), ...under("server", spring) };
const THREE_APPS = [
  { path: "apps/admin", stack: "react-vite", roles: SCREEN },
  { path: "apps/shop", stack: "nextjs", roles: BOTH },
  { path: "server", stack: "spring-boot", roles: SERVER },
];

// ---------- app-find ----------

test("app-find: a Next.js, a React + Vite and a Spring Boot app are all proposed with their roles, wherever they are", () => {
  assert.deepEqual(draft(THREE).apps, THREE_APPS);
  assert.deepEqual(draft({ ...under("apps/a/web", next()), ...under("apps/b/web", next()) }).apps.map((a) => a.path), ["apps/a/web", "apps/b/web"], "no app is chosen over another");
  assert.deepEqual(draft({ ...under("frontend", vite()), ...under("backend", spring) }).apps.map((a) => a.path), ["backend", "frontend"]);
});

test("app-find: an app at the top of the repository has the path .", () => {
  assert.deepEqual(draft({ ...next(), "app/api/route.ts": ROUTE }).apps, [{ path: ".", stack: "nextjs", roles: BOTH }]);
  assert.deepEqual(draft(vite()).apps, [{ path: ".", stack: "react-vite", roles: SCREEN }]);
  assert.deepEqual(draft(spring).apps, [{ path: ".", stack: "spring-boot", roles: SERVER }]);
  assert.deepEqual(draft({ ...next(), ...under("apps/admin", vite()) }).apps.map((a) => a.path), [".", "apps/admin"]);
});

test("app-find: a Next.js app with server code is screen and server; without any the person is asked", () => {
  const { apps, notes } = draft({ ...under("apps/shop", { ...next(), "app/api/route.ts": ROUTE }), ...under("apps/blog", next()), ...under("server", spring) });
  assert.deepEqual(apps.map((a) => [a.path, a.roles]), [["apps/blog", SCREEN], ["apps/shop", BOTH], ["server", SERVER]]);
  const question = noteOn(notes, "database");
  assert.match(question, /apps\/blog/);
  assert.doesNotMatch(question, /apps\/shop/);
  assert.match(question, /"server"[^\n]*roles/, "and what to write");
});

test("app-find: of a Gradle or Maven build only the modules that start on their own are apps", () => {
  const build = under("server", {
    "settings.gradle.kts": 'include("api", "batch", "core")\n', "build.gradle.kts": 'plugins {\n    id("org.springframework.boot") version "4.1.3" apply false\n}\n', gradlew: "#!/bin/sh\n",
    "api/build.gradle.kts": 'plugins { id("org.springframework.boot") }\n', "api/src/main/kotlin/Api.kt": MAIN,
    "batch/build.gradle.kts": 'plugins { id("org.springframework.boot") }\n', "batch/src/main/java/Batch.java": MAIN,
    "core/build.gradle.kts": 'plugins { id("org.springframework.boot") }\n', "core/src/main/kotlin/Core.kt": "// not @SpringBootApplication here\nclass Core\n", "core/src/test/kotlin/TestApp.kt": MAIN,
  });
  const { apps, checks } = draft(build);
  assert.deepEqual(apps, [{ path: "server/api", stack: "spring-boot", roles: SERVER }, { path: "server/batch", stack: "spring-boot", roles: SERVER }]);
  assert.deepEqual(checks.map((c) => [c.name, c.cwd, c.paths]), [["server-test", "server", ["server/"]]], "one check for the build, which tests every module");
  assert.deepEqual(draft({ "settings.gradle.kts": "", "build.gradle.kts": 'plugins { id("org.springframework.boot") version "4.1.3" apply false }\n', ...under("server", spring) }).apps.map((a) => a.path), ["server"], "a build of its own inside another one");
  assert.deepEqual(draft(under("api", { "pom.xml": "<project><parent><artifactId>spring-boot-starter-parent</artifactId></parent></project>\n", "src/main/java/App.java": MAIN })).apps, [{ path: "api", stack: "spring-boot", roles: SERVER }]);
});

test("connect-found: a Spring Boot app is found when a version catalog or a plugin of the project's own brings Spring", () => {
  const catalog = { "gradle/libs.versions.toml": '[plugins]\nspring-boot = { id = "org.springframework.boot", version = "4.1.3" }\n', "settings.gradle.kts": 'include("server")\n', gradlew: "#!/bin/sh\n" };
  const byAlias = "plugins {\n    alias(libs.plugins.spring.boot)\n}\ndependencies { implementation(libs.spring.boot.starter.web) }\n";
  const server = [{ path: "server", stack: "spring-boot", roles: SERVER }];
  const found = draft({ ...catalog, "server/build.gradle.kts": byAlias, "server/src/main/kotlin/App.kt": MAIN });
  assert.deepEqual(found.apps, server);
  assert.deepEqual(found.checks.map((c) => c.name), ["gradle-test"]);
  assert.deepEqual(draft({ ...catalog, "server/build.gradle.kts": byAlias }).apps, server, "by the plugin alone");
  assert.deepEqual(draft({ ...catalog, "server/build.gradle.kts": 'plugins { id("my.spring") }\n', "server/src/main/kotlin/App.kt": MAIN }).apps, server, "by what starts");
  const library = draft({ ...catalog, "server/build.gradle.kts": "dependencies { implementation(libs.spring.boot.starter.web) }\n" });
  assert.deepEqual(library.apps, []);
  assert.match(noteOn(library.notes, "do not say what they are"), /: "server"\..*"path"/, "uses Spring Boot, but nothing says it is an app");
  const inBackend = draft({ "settings.gradle.kts": 'include("backend")\n', "backend/build.gradle.kts": 'dependencies { implementation("org.springframework.boot:spring-boot-starter-web") }\n' });
  assert.deepEqual(inBackend.apps, [], "the name of the folder does not make a library an app");
  assert.match(noteOn(inBackend.notes, "do not say what they are"), /: "backend"\./);
});

test("connect-asked: an Android app of its own is asked about, also right inside another app", () => {
  const android = { "android/app/build.gradle.kts": 'plugins { id("com.android.application") }\n' };
  for (const [what, files] of [["a Spring Boot server", { ...spring, "settings.gradle.kts": "" }], ["a Next.js app", next()]])
    assert.match(noteOn(draft({ ...files, ...android }).notes, "do not say what they are"), /"android\/app"/, `beside ${what}`);
  const native = draft({ "package.json": pkg({ start: "expo start" }, { ...REACT, "react-native": "0.90.0" }), ...android });
  assert.doesNotMatch(noteOn(native.notes, "do not say what they are"), /android/, "a part of the React Native app");
});

test("connect-asked: an app of another stack inside a found app or inside another unknown one is asked about too", () => {
  const { apps, notes } = draft({
    ...under("apps/shop", { ...next(), "app/api/route.ts": ROUTE }), ...under("apps/shop/mobile", { "pubspec.yaml": "name: shop\n", "android/app/build.gradle": 'plugins { id "com.android.application" }\n' }),
    ...under("tools", { "go.mod": "module tools\n" }), ...under("tools/panel", { "package.json": pkg({ dev: "astro dev" }, { astro: "6.0.0" }) }),
  });
  assert.deepEqual(apps.map((a) => a.path), ["apps/shop"]);
  const asked = noteOn(notes, "do not say what they are");
  for (const folder of ["apps/shop/mobile", "tools", "tools/panel"]) assert.ok(asked.includes(JSON.stringify(folder)), `${folder}\n${asked}`);
  assert.doesNotMatch(asked, /android/, "the Android part of a mobile app is not an app of its own");
});

test("app-find: an unknown stack is asked about and not listed; libraries and tools are not asked about", () => {
  const { apps, notes } = draft({
    "package.json": pkg({ dev: "turbo dev" }, {}, { workspaces: ["apps/*", "packages/*"] }), "package-lock.json": "{}",
    ...under("apps/shop", { ...next(), "app/api/route.ts": ROUTE }), ...under("apps/docs", { "package.json": pkg({ dev: "astro dev" }, { astro: "6.0.0" }) }),
    ...under("mobile", { "pubspec.yaml": "name: shop\n" }), ...under("backend", { "main.py": "print(1)\n" }),
    ...under("packages/ui", { "package.json": pkg({ build: "vite build" }, REACT, { devDependencies: { vite: "8.2.0" } }) }), ...under("tools/mail", { "package.json": "{}" }),
  });
  assert.deepEqual(apps.map((a) => a.path), ["apps/shop"]);
  for (const folder of ["apps/docs", "mobile", "backend", "packages/ui"]) assert.match(noteOn(notes, folder), /"path"[^\n]*"stack"[^\n]*"roles"/, `${folder}: how to write it\n${notes.join("\n")}`);
  assert.equal(noteOn(notes, "tools/mail"), "");
  assert.equal(notes.some((n) => /project root/.test(n)), false, "the top of a workspace is not an app");
});

test("app-find: an app in a folder whose name the list cannot take is asked about, and an empty list says no app was found", () => {
  const { apps, notes } = draft({ ...under("apps/my site", vite()), ...under("앱/shop", next()), ...under("apps/admin", vite({ test: "node -e 0" })) });
  assert.deepEqual(apps.map((a) => a.path), ["apps/admin"]);
  for (const folder of ["apps/my site", "앱/shop"]) assert.match(noteOn(notes, folder), /letters, digits[^\n]*rename/i, folder);
  const none = draft({ "lib/a.c": "int a;\n" });
  assert.deepEqual(none.apps, []);
  const dir = sample({ "lib/a.c": "int a;\n" });
  connect(dir);
  assert.equal("apps" in configOf(dir) || "stack" in configOf(dir), false, "an empty list would fail check:config");
});

test("app-find: what is asked reaches the person before anything is written", () => {
  const dir = sample({ ...THREE, ...under("mobile", { "pubspec.yaml": "name: shop\n" }) });
  const r = adopt(dir, ["--print-answers"]);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).apps, THREE_APPS);
  assert.match(r.stderr, /To check:[\s\S]*mobile/);
  assert.equal(out(dir, "status", "--porcelain"), "");
});

// ---------- app-propose ----------

test("app-propose: each app's own check or test command is proposed, and one without a command is named", () => {
  const { checks, notes } = draft({ ...THREE, ...under("apps/blog", next({ lint: "eslint" })), ...under("apps/UI_kit.v2", vite({ check: "x", test: "y" })) });
  assert.deepEqual(checks, [
    { name: "apps-ui-kit-v2-check", cwd: "apps/UI_kit.v2", command: "npm run check", paths: ["apps/UI_kit.v2/"], needs: ["npm"] },
    { name: "apps-admin-check", cwd: "apps/admin", command: "npm test", paths: ["apps/admin/"], needs: ["npm"] },
    { name: "apps-shop-check", cwd: "apps/shop", command: "npm run check", paths: ["apps/shop/"], needs: ["npm"] },
    { name: "server-test", cwd: "server", command: "./gradlew test --no-daemon", paths: ["server/"], needs: ["java"] },
  ]);
  const missing = noteOn(notes, "no check or test script");
  assert.match(missing, /apps\/blog/);
  assert.doesNotMatch(missing, /apps\/(shop|admin)/);
});

test("app-propose: connecting writes the list without stack, installs every app in CI and changes no file of the apps", () => {
  const dir = sample(THREE);
  const before = Object.fromEntries(Object.keys(THREE).map((f) => [f, readFileSync(path.join(dir, f))]));
  const r = connect(dir);
  const config = configOf(dir);
  assert.deepEqual(config.apps, THREE_APPS);
  assert.equal("stack" in config, false);
  assert.deepEqual(config.checks.map((c) => c.name), ["apps-admin-check", "apps-shop-check", "server-test"]);
  assert.deepEqual(installs(dir), ["apps/admin", "apps/shop", "apps/admin", "apps/shop"], "in both jobs");
  assert.match(r.stdout, /npm ci && \(cd apps\/admin && npm ci\) && \(cd apps\/shop && npm ci\) && scripts\/verify --all/);
  assert.match(read(dir, ".github/workflows/pmaster.yml"), /java-version: "21"/, "the Java of the server where it is");
  for (const [f, data] of Object.entries(before)) assert.ok(readFileSync(path.join(dir, f)).equals(data), `${f} changed`);
  for (const line of [/^eslint\.config\.\* @someone$/m, /^\*\*\/architecture\/ @someone$/m]) assert.match(read(dir, ".github/CODEOWNERS"), line);
  for (const a of THREE_APPS) assert.ok(read(dir, "PLAN.md").includes(`\`${a.path}\``), `PLAN.md names ${a.path}`);
  assert.deepEqual(Object.keys(JSON.parse(read(dir, "pmx-init.answers.json"))).filter((k) => ["apps", "frontend", "backend"].includes(k)), ["apps"], "one place says it");
  for (const s of ["fe-feat", "be-feat"]) assert.ok(read(dir, `.claude/skills/${s}/SKILL.md`), s);

  commitAll(dir, "connect");
  const run = (...args) => spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8", env });
  for (const check of ["scripts/check-config.mjs", "scripts/check-docs.mjs"]) { const c = run(check); assert.equal(c.status, 0, `${check}\n${c.stdout}${c.stderr}`); }
  assert.deepEqual(run("scripts/lib/apps.mjs").stdout.split("\n").filter((l) => l.startsWith("app: ")).map((l) => l.split(" ")[1]), ["apps/admin/", "apps/shop/", "server/"]);
});

const appRuns = (dir, changed) => selectChecks({ root: dir, changed, all: false, mergeBase: "x", head: "x", config: configOf(dir) }).filter((c) => !/^(root-|reference-|secrets)/.test(c.name));

test("app-propose: the written checks run for the app that changed, and an app at the top is checked for a new folder too", () => {
  const dir = sample(THREE);
  connect(dir);
  assert.deepEqual(appRuns(dir, ["apps/shop/app/page.tsx"]).map((c) => c.name), ["apps-shop-check"]);
  assert.deepEqual(appRuns(dir, ["server/src/main/kotlin/App.kt"]).map((c) => c.name), ["server-test"]);
  assert.deepEqual(appNotes({ root: dir, config: configOf(dir) }), []);

  const top = sample({ ...next({ test: "node --test" }), "app/api/route.ts": ROUTE });
  connect(top);
  assert.deepEqual(configOf(top).checks, [{ name: "app-check", cwd: ".", command: "npm test", paths: ["./"], needs: ["npm"] }]);
  assert.deepEqual(appRuns(top, ["made-later/a.ts"]).map((c) => c.name), ["app-check"]);
  assert.deepEqual(installs(top), [], "the npm ci at the top installs it");
  assert.deepEqual(appNotes({ root: top, config: configOf(top) }), []);
});

test("app-propose: a project whose apps have no command can be connected, fails nothing and is told about it each time", () => {
  const dir = sample({ ...under("apps/shop", next()), ...under("server", { "build.gradle.kts": BOOT, "src/main/kotlin/App.kt": MAIN }) });
  const r = connect(dir);
  assert.match(r.stdout, /To check:[\s\S]*no check or test script[^\n]*apps\/shop/);
  assert.match(r.stdout, /no gradlew[^\n]*"server"/);
  assert.deepEqual(appRuns(dir, ["apps/shop/app/page.tsx", "server/build.gradle.kts"]), []);
  assert.match(appNotes({ root: dir, config: configOf(dir) }).join("\n"), /no check for apps\/shop, server/);
  assert.doesNotMatch(read(dir, "PLAN.md"), /default checks/, "no default check runs either");
  const npmInit = draft(under("apps/shop", next({ test: 'echo "Error: no test specified" && exit 1' })));
  assert.deepEqual(npmInit.checks, [], "what npm init writes is not a test");
});

test("app-propose: the check of an app at the top does not hide that another app has none", () => {
  const dir = sample({ ...next({ test: "node --test" }), ...under("apps/admin", vite()) });
  connect(dir);
  assert.deepEqual(configOf(dir).checks.map((c) => c.name), ["app-check"]);
  assert.match(appNotes({ root: dir, config: configOf(dir) }).join("\n"), /no check for apps\/admin \(/);
});

test("app-propose: with an edited answers file the preview still names what it leaves out, and refuses an app that is not there", () => {
  const dir = sample(THREE);
  const { answers } = analyze(dir);
  const [admin, shop, server] = answers.apps;
  const less = adopt(dir, ["--answers", answersFile(dir, { ...answers, apps: [shop, server], checks: answers.checks.filter((c) => c.name !== "server-test") })]);
  assert.equal(less.status, 0, less.stdout + less.stderr);
  assert.match(less.stdout, /To check:[\s\S]*apps\/admin[^\n]*not in[^\n]*apps/);
  assert.match(less.stdout, /no check for server/);
  const wrong = adopt(dir, ["--yes", "--answers", answersFile(dir, { ...answers, apps: [admin, { ...shop, path: "apps/shpo" }, server] })]);
  assert.equal(wrong.status, 2, wrong.stdout);
  assert.match(wrong.stdout, /Refused[\s\S]*apps\/shpo/);
  assert.equal(out(dir, "status", "--porcelain"), "");
});

test("connect-asked: with an edited answers file, what its list does not settle is still asked", () => {
  const dir = sample({ ...under("apps/shop", next({ check: "x" })), ...under("apps/my site", vite()), ...under("mobile", { "pubspec.yaml": "name: shop\n" }), ...under("api", { "go.mod": "module api\n" }) });
  const { answers } = analyze(dir);
  const preview = (...apps) => { const r = adopt(dir, ["--answers", answersFile(dir, { ...answers, apps })]); assert.equal(r.status, 0, r.stdout + r.stderr); return r.stdout.slice(r.stdout.indexOf("To check:")); };
  const [shop] = answers.apps;
  const some = preview(shop, { path: "mobile", stack: "flutter", roles: SCREEN });
  assert.match(some, /do not say what they are: "api"\./, "mobile is settled, api is not");
  assert.match(some, /no server code found[^\n]*apps\/shop/);
  assert.match(some, /apps\/my site[^\n]*Rename/);
  const all = preview({ ...shop, roles: BOTH }, { path: "mobile", stack: "flutter", roles: SCREEN }, { path: "api", stack: "go", roles: SERVER });
  assert.doesNotMatch(all, /do not say what they are|no server code found/);

  const boot = sample({ "settings.gradle.kts": 'include("server")\n', gradlew: "#!/bin/sh\n", "server/build.gradle.kts": 'dependencies { implementation("org.springframework.boot:spring-boot-starter-web") }\n' });
  const settled = adopt(boot, ["--answers", answersFile(boot, { ...analyze(boot).answers, apps: [{ path: "server", stack: "spring-boot", roles: SERVER }] })]);
  assert.equal(settled.status, 0, settled.stdout + settled.stderr);
  assert.doesNotMatch(settled.stdout, /do not say what they are/, "the module is in the list now");
});

test("connect-install: a member of an npm workspace is told as npm tells it", () => {
  const folders = (workspaces) => {
    const dir = sample({ "package.json": pkg({}, {}, { workspaces }), "package-lock.json": "{}", "apps/shop/package.json": pkg({ check: "x" }, { next: "16.4.5" }), "apps/shop/app/page.tsx": PAGE });
    connect(dir);
    return installs(dir);
  };
  for (const globs of [["apps/{shop,admin}"], ["./apps/*/"], { packages: ["apps/**"] }]) assert.deepEqual(folders(globs), [], JSON.stringify(globs));
  for (const globs of [["packages/*"], ["apps/*", "!apps/shop"]]) assert.deepEqual(folders(globs), ["apps/shop", "apps/shop"], JSON.stringify(globs));
});

test("connect-install: CI installs exactly the npm apps, whatever their roles, and sets up Java when something needs it", () => {
  const nest = under("api", { "package.json": pkg({ start: "nest start", test: "x" }, { "@nestjs/core": "12.0.0" }), "package-lock.json": "{}" });
  const listed = (files, apps, more = []) => {
    const dir = sample(files);
    const { answers } = analyze(dir);
    connect(dir, "--answers", answersFile(dir, { ...answers, apps: [...apps, ...answers.apps], checks: [...(answers.checks ?? []), ...more] }));
    return [installs(dir), /java-version/.test(read(dir, ".github/workflows/pmaster.yml"))];
  };
  const API = { path: "api", stack: "nestjs", roles: SERVER }, API_CHECK = { name: "api-test", cwd: "api", command: "npm test", paths: ["api/"], needs: ["npm"] };
  assert.deepEqual(listed(nest, [API], [API_CHECK]), [["api", "api"], false], "only a server");
  assert.deepEqual(listed({ ...nest, ...under("server", spring) }, [API], [API_CHECK]), [["api", "api"], true], "beside a Spring Boot server");
  const flutter = { path: "mobile", stack: "flutter", roles: SCREEN };
  assert.deepEqual(listed({ ...under("mobile", { "pubspec.yaml": "name: shop\n" }), ...under("server", spring) }, [flutter]), [[], true], "no line for a frontend/ that is not there");
  const vue = under("frontend", { "package.json": pkg({ dev: "vite", test: "x" }, { vue: "4.0.0" }), "package-lock.json": "{}" });
  assert.deepEqual(listed(vue, []), [["frontend", "frontend"], false], "a check of a folder that is not in the list");
  assert.deepEqual(listed({ "settings.gradle.kts": "", "build.gradle.kts": "kotlin { jvmToolchain(21) }\n", gradlew: "#!/bin/sh\n" }, []), [[], true], "a Gradle check without an app");
});

test("app-propose: the skills and guides cover every app of the list, in whichever order they are written", () => {
  const dir = sample(THREE);
  const { answers } = analyze(dir);
  const planned = (apps) => { const r = normalize({ ...answers, apps }, { adopt: true }); assert.deepEqual(r.errors, []); return [...adoptPlan(r.answers, dir).create.keys()].filter((f) => /^(\.claude\/skills|docs\/experts)\//.test(f)).sort(); };
  const files = planned(THREE_APPS);
  for (const f of [".claude/skills/fe-feat/SKILL.md", ".claude/skills/be-feat/SKILL.md", "docs/experts/frontend.md", "docs/experts/backend.md"]) assert.ok(files.includes(f), f);
  assert.deepEqual(planned([...THREE_APPS].reverse()), files);
});

test("app-propose: two apps whose folders give one check name can be connected, since their own checks have two", () => {
  const dir = sample({ ...under("apps/shop", next({ check: "x" })), ...under("apps-shop", next({ check: "x" })) });
  connect(dir);
  assert.deepEqual(configOf(dir).checks.map((c) => c.name).sort(), ["apps-shop-check", "apps-shop-check-2"]);
  assert.equal(spawnSync(process.execPath, ["scripts/check-config.mjs"], { cwd: dir, env }).status, 0);
});

test("app-propose: the Node version of an app is taken only from a file of the project", () => {
  const dir = sample({ ...under("apps/shop", next()), "apps/shop/.nvmrc": "24\n" });
  connect(dir);
  assert.equal(read(dir, ".nvmrc"), "24\n");
  const linked = sample(under("apps/shop", next()));
  writeFileSync(path.join(path.dirname(linked), "elsewhere"), "not a version\n");
  symlinkSync("../../../elsewhere", path.join(linked, "apps/shop/.nvmrc"));
  commitAll(linked, "link");
  connect(linked);
  assert.equal(read(linked, ".nvmrc"), read(repo, ".nvmrc"));
});

test("app-propose: an app of an npm workspace is installed where the workspace is, and a missing lock is pointed out", () => {
  const { "package-lock.json": _, ...noLock } = next();
  const dir = sample({ "package.json": pkg({}, {}, { workspaces: ["apps/*"] }), "package-lock.json": "{}", ...under("apps/shop", noLock) });
  connect(dir);
  assert.deepEqual(installs(dir), []);
  const inner = sample({ ...under("web", { "package.json": pkg({}, {}, { workspaces: ["shop", "admin"] }), "package-lock.json": "{}" }), ...under("web/shop", noLock), ...under("web/admin", noLock) });
  connect(inner);
  assert.deepEqual(installs(inner), ["web", "web"], "once in each job");
  const outside = sample({ "package.json": pkg({}, {}, { workspaces: { packages: ["./packages/*"] } }), "package-lock.json": "{}", ...under("apps/shop", noLock), ...under("packages/web", noLock) });
  assert.match(connect(outside).stdout, /apps\/shop has no package-lock\.json/);
  assert.deepEqual(installs(outside), ["apps/shop", "apps/shop"], "the workspace does not name it");
  const alone = sample(under("apps/shop", noLock));
  assert.match(connect(alone).stdout, /apps\/shop has no package-lock\.json/);
  assert.deepEqual(installs(alone), ["apps/shop", "apps/shop"]);
});

test("app-propose: a wrong list in the answers is refused with the way to fix it", () => {
  const { notes, ...answers } = draft(THREE);
  const errors = (more) => normalize({ ...answers, ...more }, { adopt: true }).errors.join("\n");
  assert.match(errors({ apps: [{ path: "../web", stack: "nextjs", roles: SCREEN }] }), /apps\/0\/path/);
  assert.match(errors({ apps: [THREE_APPS[0], THREE_APPS[0]] }), /twice/);
  assert.match(errors({ apps: "web" }), /apps/);
  assert.match(errors({ checks: "x" }), /checks/);
  assert.match(normalize({ name: "shop", githubOwner: "me", apps: THREE_APPS }).errors.join("\n"), /apps: unknown key/, "a new project does not take it");
  assert.deepEqual(errors({ apps: [...THREE_APPS, { path: "mobile", stack: "flutter", roles: SCREEN }] }), "", "a stack pmaster does not know may be listed");
});

test("app-propose: a later update keeps the list, the checks, the installs and the owners", () => {
  const src = source();
  const dir = sample(THREE);
  const r = adopt(dir, ["--yes"], at(src, "v1.1.0"));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  landAdopt(dir);
  assert.deepEqual(configOf(dir).apps, THREE_APPS);
  const preview = update(dir, ["--source", src, "--to", "v1.2.0"]);
  assert.equal(preview.status, 0, preview.stdout + preview.stderr);
  assert.doesNotMatch(preview.stdout, /^ {2}(replace|add|delete|choose) \.github\//m, preview.stdout);
  assert.doesNotMatch(preview.stdout, /\+ (stack|apps|checks)\b/);
});

test("app-propose: the pmx-adopt skill shows the list for approval and does not ask to choose one app", () => {
  const skill = readFileSync(path.join(repo, ".claude/skills/pmx-adopt/SKILL.md"), "utf8");
  const step = skill.split(/^## /m).find((s) => s.startsWith("1. Answers"));
  assert.match(step, /show[^\n]*`apps`|`apps`[^\n]*show/i);
  assert.match(step, /`path`[^\n]*`stack`[^\n]*`roles`/);
  assert.match(step, /approv/i);
  assert.doesNotMatch(skill, /which one the skills should work on|For the chosen one/i);
});

// ---------- app-connected ----------

const OLD = { adopt: true, name: "shop", docsLanguage: "en", gitMode: "fast", design: "none", infra: "none", autoApply: true, githubOwner: "someone" };

test("app-connected: old answers with only frontend and backend write the same stack as before; the list and they do not mix", () => {
  const files = { ...under("frontend", vite({ check: "x" })), ...under("backend", spring) };
  const old = { ...OLD, backend: "spring-boot", frontend: "react-vite" };
  const dir = sample(files);
  connect(dir, "--answers", answersFile(dir, old));
  assert.deepEqual(configOf(dir).stack, { backend: "spring-boot", frontend: "react-vite" });
  assert.equal("apps" in configOf(dir), false);
  assert.deepEqual(installs(dir), ["frontend", "frontend"]);
  assert.deepEqual(appRuns(dir, ["frontend/a.ts", "backend/A.kt"]).map((c) => c.name).sort(), ["backend-test", "frontend-check"]);
  assert.deepEqual(Object.keys(JSON.parse(read(dir, "pmx-init.answers.json"))).filter((k) => ["apps", "frontend", "backend"].includes(k)), ["backend", "frontend"]);
  const both = normalize({ ...old, apps: THREE_APPS }, { adopt: true }).errors.join("\n");
  assert.match(both, /apps[^\n]*remove/i);
});

let released;
const v210 = () => (released ??= releasedThenHere("v2.1.0", "v2.2.0"));

test("app-connected: a project connected by v2.1.0 with Next.js at the top or in apps/web keeps its CI, settings and checks over an update", () => {
  const src = v210();
  const app = { ...next({ test: "node --test" }), "app/api/route.ts": ROUTE };
  const TOP_CHECK = { name: "app-test", cwd: ".", command: "npm test", paths: ["app/"], needs: ["npm"] };
  for (const [name, files, checks, changed] of [["at the top", app, [TOP_CHECK], "app/page.tsx"], ["in apps/web", under("apps/web", app), undefined, "apps/web/app/page.tsx"]]) {
    const dir = sample(files);
    const r = adopt(dir, ["--yes", "--answers", answersFile(dir, { ...OLD, backend: "nextjs", frontend: "nextjs", ...(checks ? { checks } : {}) })], at(src, "v2.1.0"));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    landAdopt(dir);
    const before = { installs: installs(dir), config: configOf(dir), runs: appRuns(dir, [changed]) };
    const args = ["--project", dir, "--source", src, "--to", "v2.2.0"], script = path.join(src, "scripts/pmx-update");
    const preview = update(dir, args, { script });
    assert.equal(preview.status, 0, preview.stdout + preview.stderr);
    const done = update(dir, [...args, "--yes", digestOf(preview), "--accept-weaker"], { script });
    assert.equal(done.status, 0, done.stdout + done.stderr);
    const wt = wtOf(dir, "v2.2.0");
    assert.deepEqual({ installs: installs(wt), config: configOf(wt), runs: appRuns(wt, [changed]) }, before, name);
    const listed = spawnSync(process.execPath, ["scripts/lib/apps.mjs"], { cwd: wt, encoding: "utf8", env });
    assert.equal(listed.status, 0, listed.stderr);
    assert.match(listed.stdout, /^app: \(place unknown[^\n]*stack: nextjs \| roles: screen, server/m, name);
    const docs = spawnSync(process.execPath, ["scripts/check-docs.mjs"], { cwd: wt, encoding: "utf8", env });
    assert.equal(docs.status, 0, docs.stdout + docs.stderr);
  }
});
