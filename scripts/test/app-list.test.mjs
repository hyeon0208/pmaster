// app-folders-list (T-188): workflow.config.json lists the apps (path, stack, roles), and the checks, the review and the
// skills look there for an app instead of guessing frontend/ and backend/. A project without the list stays as it was.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { INDEX_MARK, indexText, writeIndex } from "../lib/docs-index.mjs";
import { postToolUse } from "../lib/docs-guard.mjs";
import { mergeConfig } from "../lib/install/update.mjs";
import { touchesScreen } from "../lib/review/lineup.mjs";
import { taskStage } from "../lib/status.mjs";
import { featureState } from "../lib/task-state.mjs";
import { runCheck, selectChecks } from "../lib/verify/checks.mjs";
import { tempDir } from "./temp-dir.mjs";
import { commit, fakeBin, lastResult, sh, tempProject, verify, write } from "./verify-helpers.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (f) => readFileSync(path.join(repo, f), "utf8");
const WEB = { path: "web", stack: "react-vite", roles: ["screen"] };
const SERVER = { path: "backend", stack: "spring-boot", roles: ["server"] };
const config = (apps, more = {}) => JSON.stringify({ apps, ...more });
const pkg = (scripts = { check: 'node -e "process.exit(0)"' }, more = {}) => JSON.stringify({ private: true, scripts, ...more });
const GRADLE = { "backend/gradlew": "#!/bin/sh\nexit 0\n", "backend/build.gradle.kts": "" };

// ---------- app-config ----------

function checkConfig(value) {
  const file = path.join(tempDir("app-config-"), "workflow.config.json");
  writeFileSync(file, JSON.stringify(value));
  const r = spawnSync(process.execPath, [path.join(repo, "scripts/check-config.mjs"), file], { encoding: "utf8" });
  return { status: r.status, text: r.stdout + r.stderr };
}

test("app-config: a list with path, stack and roles passes, also for an app at the project root", () => {
  for (const apps of [
    [WEB, SERVER],
    [{ path: ".", stack: "nextjs", roles: ["screen", "server"] }],
    [{ path: "apps/shop", stack: "nextjs", roles: ["screen"] }, { path: "apps/@acme/admin_1.2", stack: "vue", roles: ["screen"] }],
  ]) assert.deepEqual(checkConfig({ apps }).status, 0, checkConfig({ apps }).text);
});

test("app-config: a wrong list fails and says what to fix", () => {
  const wrong = (label, apps, says) => {
    const r = checkConfig({ apps });
    assert.equal(r.status, 1, `${label}: ${r.text}`);
    assert.match(r.text, says, label);
  };
  wrong("empty", [], /apps.*(at least one|fewer than 1)/);
  wrong("same path twice", [WEB, { ...WEB, stack: "nextjs" }], /apps\/1.*"web".*twice/);
  wrong("same check name", [{ ...WEB, path: "apps/shop" }, { ...WEB, path: "apps-shop" }], /apps-shop-check.*(rename|Rename)/);
  wrong("same check name as the root app", [{ ...WEB, path: "." }, { ...WEB, path: "app" }], /app-check/);
  for (const p of ["../web", "web/../..", "/web", "-web", "my web", "web;ls", "$(ls)", "web\nls", "web\n", "web/", "./web", "web//a", "..", "", "`ls`", "웹"]) {
    wrong(JSON.stringify(p), [{ ...WEB, path: p }], /apps\/0\/path.*folder/);
  }
  wrong("unknown role", [{ ...WEB, roles: ["mobile"] }], /apps\/0\/roles.*"screen".*"server"/);
  wrong("no role", [{ ...WEB, roles: [] }], /apps\/0\/roles.*"screen".*"server"/);
  wrong("no stack", [{ path: "web", roles: ["screen"] }], /apps\/0\/stack/);
  wrong("not an app", ["web"], /apps\/0/);
});

test("app-config: apps and stack together fail, and the message says to remove stack", () => {
  const r = checkConfig({ apps: [WEB], stack: { frontend: "react-vite" } });
  assert.equal(r.status, 1);
  assert.match(r.text, /[Rr]emove "?stack"?/);
  assert.equal(checkConfig({ stack: { frontend: "react-vite" } }).status, 0, "an older project's stack alone stays right");
});

test("app-config: an update does not put stack back beside apps", () => {
  const fresh = { design: "ai", stack: { frontend: "react-vite" } };
  assert.deepEqual(Object.keys(JSON.parse(mergeConfig(config([WEB]), fresh).text)).sort(), ["apps", "design"]);
  assert.ok("stack" in JSON.parse(mergeConfig("{}", fresh).text), "without apps it is added as before");
});

test("app-config: docs/pmaster/configuration.md explains apps", () => {
  const row = read("docs/pmaster/configuration.md").split("\n").find((l) => l.startsWith("| `apps`")) ?? "";
  for (const w of ["`path`", "`stack`", "`roles`", "`screen`", "`server`", '`"."`']) assert.ok(row.includes(w), w);
});

// ---------- app-checks ----------

function project(files) {
  const dir = tempDir("app-list-");
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  return dir;
}
const OTHERS = /^(root-|reference-versions|secrets|terraform-)/;
const picked = (dir, cfg, changed, all = false) => selectChecks({ root: dir, changed, all, mergeBase: "x", head: "x", config: cfg }).filter((c) => !OTHERS.test(c.name));
const names = (...a) => picked(...a).map((c) => c.name);

test("app-checks: only the changed app's check runs, named after its folder", () => {
  const dir = project({ "web/package.json": pkg(), ...GRADLE });
  const cfg = { apps: [WEB, SERVER] };
  assert.deepEqual(names(dir, cfg, ["web/src/a.ts"]), ["web-check"]);
  assert.deepEqual(names(dir, cfg, ["backend/src/A.kt"]), ["backend-test"]);
  assert.deepEqual(names(dir, cfg, ["docs/a.md", "design/cart/index.html"]), []);
  assert.deepEqual(names(dir, cfg, [], true).sort(), ["backend-test", "web-check"]);
  const [web, server] = picked(dir, cfg, [], true).sort((a, b) => b.name.localeCompare(a.name));
  assert.deepEqual([web.cwd, web.cmd, web.nodeModules], ["web", "npm run check", "web"]);
  assert.deepEqual([server.cwd, server.cmd], ["backend", "./gradlew test --no-daemon"]);
});

test("app-checks: a server change runs check:api of every screen app that has it", () => {
  const api = { check: "x", "check:api": "y" };
  const dir = project({ "web/package.json": pkg(api), "admin/package.json": pkg(api), "shop/package.json": pkg(), ...GRADLE });
  const admin = { ...WEB, path: "admin" }, shop = { ...WEB, path: "shop" };
  assert.deepEqual(names(dir, { apps: [WEB, admin, shop, SERVER] }, ["backend/A.kt"]).sort(), ["admin-check-api", "backend-test", "web-check-api"]);
  assert.deepEqual(names(dir, { apps: [WEB, admin, SERVER] }, ["backend/A.kt", "web/a.ts"]).sort(), ["admin-check-api", "backend-test", "web-check", "web-check-api"], "web's own check does not say it runs it");
  const both = project({ "web/package.json": pkg({ check: "npm run check:api && npm run lint", "check:api": "y" }), ...GRADLE });
  assert.deepEqual(names(both, { apps: [WEB, SERVER] }, ["backend/A.kt", "web/a.ts"]).sort(), ["backend-test", "web-check"], "web's own check runs it");
  assert.deepEqual(names(both, { apps: [WEB, SERVER] }, ["backend/A.kt"]).sort(), ["backend-test", "web-check-api"]);
  assert.deepEqual(names(dir, { apps: [SERVER] }, ["backend/A.kt"]), ["backend-test"]);
  const run = picked(dir, { apps: [WEB, SERVER] }, ["backend/A.kt"]).find((c) => c.name === "web-check-api");
  assert.deepEqual([run.cwd, run.cmd], ["web", "npm run check:api"]);
});

test("app-checks: stale API types fail when the server and the screen app change together, though the app's own check passes", () => {
  const fail = 'node -e "process.exit(1)"';
  const dir = tempProject({ "web/package.json": pkg({ check: 'node -e "process.exit(0)"', "check:api": fail }), ...GRADLE, "workflow.config.json": config([WEB, SERVER]) });
  commit(dir, { "web/a.ts": "export const a = 1;\n", "backend/A.kt": "class A\n" });
  const r = verify(dir);
  assert.equal(r.status, 1, r.stdout);
  const status = Object.fromEntries(lastResult(dir).checks.map((c) => [c.name, c.status]));
  assert.equal(status["web-check"], "pass");
  assert.equal(status["web-check-api"], "fail");
});

test("app-checks: an app of an npm workspace is checked with the packages installed at the top", async () => {
  const shop = { "apps/shop/package.json": pkg({ check: 'node -e "process.exit(0)"' }, { dependencies: { x: "1.0.0" } }) };
  const run = async (dir) => {
    const check = picked(dir, { apps: [{ ...WEB, path: "apps/shop" }] }, ["apps/shop/a.ts"])[0];
    return runCheck(check, dir, path.join(dir, "check.log"));
  };
  const top = JSON.stringify({ private: true, workspaces: ["apps/*"] });
  assert.equal((await run(project({ ...shop, "package.json": top, "node_modules/x/index.js": "" }))).status, "pass");
  const bare = await run(project({ ...shop, "package.json": top }));
  assert.equal(bare.status, "inconclusive");
  assert.match(bare.reason, /no node_modules in \.\. /, "where to install");
  const own = await run(project({ ...shop, "package.json": pkg(), "node_modules/x/index.js": "" }));
  assert.match(own.reason, /no node_modules in apps\/shop/, "not a workspace: the app installs its own");
});

test("app-checks: the root checks still run for the project's docs and scripts when an app lies there", () => {
  const dir = project({ "package.json": pkg({ "check:docs": "x" }), "docs/package.json": pkg(), "scripts/package.json": pkg(), "web/package.json": pkg() });
  const all = (at, file) => selectChecks({ root: dir, changed: [file], all: false, mergeBase: "x", head: "x", config: { apps: [{ ...WEB, path: at }] } }).map((c) => c.name);
  assert.deepEqual(all("docs", "docs/wiki/index.md"), ["docs-check", "root-check-docs"]);
  assert.deepEqual(all("scripts", "scripts/a.mjs"), ["scripts-check", "root-check-docs"]);
  assert.deepEqual(all("web", "web/a.ts"), ["web-check"]);
});

test("app-checks: only the pages of the design folder are left out of an app at the root, not code beside them", () => {
  const dir = project({ "package.json": pkg() });
  const root = { apps: [{ path: ".", stack: "nextjs", roles: ["screen"] }] };
  for (const f of ["design/tokens.ts", "design/ui/Button.tsx"]) assert.deepEqual(names(dir, root, [f]), ["app-check"], f);
  for (const f of ["design/cart/index.html", "frontend/design/cart/index.html", "design/AGENTS.md"]) assert.deepEqual(names(dir, root, [f]), [], f);
});

test("app-checks: a path that is not the folder's own name fails, since no changed file would be in it", () => {
  const files = { "apps/web/package.json": pkg({ check: 'node -e "process.exit(1)"' }) };
  const linked = tempProject({ ...files, "workflow.config.json": config([WEB]) });
  symlinkSync("apps/web", path.join(linked, "web"));
  commit(linked, { "apps/web/a.ts": "" });
  const r = verify(linked);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /apps "web".*apps\/web/);
  // Where the disk does not tell upper from lower case, Web/ is found too; elsewhere there is no such folder.
  const spelled = tempProject({ "web/package.json": pkg({ check: 'node -e "process.exit(1)"' }), "workflow.config.json": config([{ ...WEB, path: "Web" }]) });
  commit(spelled, { "web/a.ts": "" });
  const s = verify(spelled);
  assert.equal(s.status, 1, s.stdout);
  assert.match(s.stdout, /apps "Web"/);
});

test("app-checks: a file belongs to the deepest app folder that holds it", () => {
  const dir = project({ "package.json": pkg(), "apps/shop/package.json": pkg(), "apps/shop2/a.ts": "" });
  const cfg = { apps: [{ path: ".", stack: "nextjs", roles: ["screen"] }, { path: "apps/shop", stack: "nextjs", roles: ["screen"] }] };
  assert.deepEqual(names(dir, cfg, ["apps/shop/a.ts"]), ["apps-shop-check"]);
  assert.deepEqual(names(dir, cfg, ["apps/shop2/a.ts"]), ["app-check"]);
  assert.deepEqual(names(dir, { apps: [cfg.apps[1]] }, ["apps/shop2/a.ts"]), []);
  const root = selectChecks({ root: project({ "package.json": pkg({ check: "x", "check:config": "y" }) }), changed: ["workflow.config.json"], all: false, mergeBase: "x", head: "x", config: { apps: [cfg.apps[0]] } });
  assert.ok(root.some((c) => c.name === "root-check-config"), "an app at the root does not take the root checks away");
});

test("app-checks: a listed app without its folder or build file, or behind a link out of the project, fails by name", () => {
  const away = project({ "package.json": pkg() });
  const cases = {
    "no folder": [{}, /apps "web".*no folder/],
    "no build file": [{ "web/a.ts": "" }, /apps "web".*package\.json/],
    "a link out": [{}, /apps "web".*outside/, (dir) => symlinkSync(away, path.join(dir, "web"))],
  };
  for (const [label, [files, says, more]] of Object.entries(cases)) {
    for (const checks of [undefined, [{ name: "own", cwd: ".", command: "true", paths: ["web/"] }]]) {
      const dir = tempProject({ ...files, "workflow.config.json": config([WEB], checks ? { checks } : {}) });
      more?.(dir);
      const r = verify(dir);
      assert.equal(r.status, 1, `${label}: ${r.stdout}`);
      assert.match(r.stdout, says, label);
    }
  }
  const noWrapper = tempProject({ "backend/build.gradle.kts": "", "workflow.config.json": config([SERVER]) });
  assert.match(verify(noWrapper).stdout, /apps "backend".*gradlew/, "its default check could not run");
  const old = tempProject({ "workflow.config.json": JSON.stringify({ stack: { frontend: "nextjs", backend: "nextjs" } }) });
  assert.equal(verify(old).status, 0, "an older project's app of unknown place does not fail");
});

test("app-checks: checks replace the default ones, and an app that nothing checks is named every time", () => {
  const files = { "web/package.json": pkg(), "tools/run.py": "", ...GRADLE };
  const own = { checks: [{ name: "web-own", cwd: "web", command: "true", paths: ["web/src/"] }] };
  const dir = tempProject({ ...files, "workflow.config.json": config([WEB, SERVER], own) });
  assert.deepEqual(names(dir, { apps: [WEB, SERVER], ...own }, ["web/src/a.ts", "backend/A.kt"]), ["web-own"]);
  const note = /note: no check for (.*) \(/;
  assert.match(verify(dir).stdout.match(note)?.[1] ?? "", /^backend$/, "web/src/ is in web");
  assert.equal(verify(dir).status, 0, "it is told, not failed");
  const tools = { path: "tools", stack: "fastapi", roles: ["server"] };
  const other = tempProject({ ...files, "workflow.config.json": config([WEB, tools]) });
  assert.equal(verify(other).stdout.match(note)?.[1], "tools", "a stack that is not registered has no default check");
  const all = tempProject({ ...files, "workflow.config.json": config([WEB, SERVER]) });
  assert.doesNotMatch(verify(all).stdout, note);
});

test("app-checks: an app taken off the list while its folder stays is named", () => {
  const dir = tempProject({ "web/package.json": pkg(), ...GRADLE, "workflow.config.json": config([WEB, SERVER]) });
  commit(dir, { "workflow.config.json": config([WEB]) });
  assert.match(verify(dir).stdout, /note: backend .*no longer.*apps/);
  sh(dir, "git rm -rq backend && git commit -qm gone");
  assert.doesNotMatch(verify(dir).stdout, /no longer/);
  const old = tempProject({ "frontend/package.json": pkg(), ...GRADLE, "workflow.config.json": JSON.stringify({ stack: { frontend: "react-vite" } }) });
  commit(old, { "workflow.config.json": config([{ ...WEB, path: "frontend" }]) });
  assert.match(verify(old).stdout, /note: backend .*no longer/, "also when the list takes the place of stack");
});

test("app-checks: without apps, frontend/ and backend/ get the same checks as before", () => {
  const dir = project({ "frontend/package.json": "{}", ...GRADLE });
  for (const cfg of [{}, { stack: { backend: "spring-boot", frontend: "nextjs" } }]) {
    assert.deepEqual(picked(dir, cfg, [], true).map((c) => [c.name, c.cwd, c.cmd]), [
      ["backend-test", "backend", "./gradlew test --no-daemon"],
      ["frontend-check", "frontend", "npm run check"],
    ]);
    assert.deepEqual(names(dir, cfg, ["backend/A.kt"]), ["backend-test", "frontend-check-api"]);
    assert.deepEqual(names(dir, cfg, ["frontend/a.ts"]), ["frontend-check"]);
    assert.deepEqual(names(dir, cfg, ["frontend/design/a/index.html"]), []);
  }
});

// ---------- app-readers ----------

const script = (dir, name, args = "", env = {}) => sh(dir, `scripts/${name} ${args}`, { PATH: fakeBin(), ...env });

test("app-readers: audit-run sees an assertion removed from a screen test in any folder, listed or not", () => {
  const body = (n) => `test("a", () => {\n${Array.from({ length: n }, (_, i) => `  expect(f(${i})).toBe(${i + 1});`).join("\n")}\n});\n`;
  const shop = { path: "apps/shop", stack: "nextjs", roles: ["screen"] };
  for (const file of ["web/src/a.test.tsx", "web/e2e/a.spec.ts", "apps/shop/a.test.ts", "apps/shop/e2e/a.spec.ts"]) {
    for (const apps of [[WEB, shop], [file.startsWith("web") ? shop : WEB]]) {
      const dir = tempProject({ [file]: body(3), "workflow.config.json": config([WEB, shop]) });
      commit(dir, { [file]: body(2), "workflow.config.json": config(apps) });
      const r = script(dir, "audit-run", ".");
      assert.equal(r.status, 1, `${file}: ${r.stdout}${r.stderr}`);
      assert.ok(r.stdout.includes(`removed-assertions  ${file}`), r.stdout);
    }
  }
});

test("app-readers: the versions of web/package.json are compared with the reference", () => {
  const guide = "- Baseline: React 19.2, Vite 8.2 (checked 2026-12-01, source https://react.dev)\n";
  const versions = (react, apps = [WEB]) => {
    const dir = project({
      "web/package.json": pkg({}, { dependencies: { react }, devDependencies: { vite: "^8.2.0" } }),
      "docs/reference-code/frontend/react-vite/[CONTEXT]_guidelines.md": guide, "workflow.config.json": config(apps),
    });
    assert.ok(selectChecks({ root: dir, changed: ["web/package.json"], all: false, mergeBase: "x", head: "x", config: { apps } }).some((c) => c.name === "reference-versions"));
    return spawnSync(process.execPath, [path.join(repo, "scripts/check-versions.mjs"), dir], { encoding: "utf8" });
  };
  assert.equal(versions("^19.2.0").status, 0, versions("^19.2.0").stderr);
  assert.equal(versions("^18.3.0").status, 1);
  assert.match(versions("^18.3.0").stderr, /web\/package\.json declares React 18\.3/);
  assert.match(versions("^19.2.0", [{ ...WEB, stack: "nextjs" }]).stderr, /apps "web".*"nextjs".*react-vite/, "the listed stack must be the app's");
});

test("app-readers: doctor looks for Playwright in web/", () => {
  const dir = tempProject({ "web/package.json": pkg(), "web/.nvmrc": "1\n", "workflow.config.json": config([WEB]) });
  write(dir, "web/node_modules/@playwright/test/index.js", 'exports.chromium = { executablePath: () => "/bin/sh" };');
  const tool = 'case "$PWD" in */web) echo 1.50.0;; *) exit 1;; esac';
  const run = () => sh(dir, "scripts/doctor", { PATH: fakeBin({ npx: tool }) }).stdout;
  assert.match(run(), /^ok playwright 1\.50\.0$/m);
  assert.match(run(), /^ok playwright chromium$/m);
  write(dir, "web/node_modules/@playwright/test/index.js", 'exports.chromium = { executablePath: () => "/nonexistent" };');
  assert.match(run(), /missing playwright chromium \(optional\): cd web && npx playwright install chromium/);
});

test("app-readers: worktree-deps installs what web/ needs, and never in a folder behind a link out of the project", () => {
  const lock = '{"lockfileVersion":3}\n';
  const dir = tempProject({ "web/package.json": "{}", "web/package-lock.json": lock, "workflow.config.json": config([WEB, { ...WEB, path: "out" }]) });
  mkdirSync(path.join(dir, "web/node_modules/x"), { recursive: true });
  const wt = path.join(tempDir("app-deps-"), "wt");
  sh(dir, `git worktree add -q --detach ${wt}`);
  const away = project({ "package-lock.json": lock, "package.json": "{}" });
  symlinkSync(away, path.join(wt, "out"));
  const r = script(dir, "worktree-deps", wt);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^worktree-deps: web copied from the main checkout$/m);
  assert.doesNotMatch(r.stdout, /worktree-deps: out/);
});

test("app-readers: dev-up checks the port of the web service", async () => {
  const servers = await Promise.all([0, 1, 2, 3].map(() => new Promise((ok) => { const s = net.createServer().listen(0, "127.0.0.1", () => ok(s)); })));
  const [web, ...rest] = servers;
  const [webPort, pg, app, debug] = servers.map((s) => s.address().port);
  await Promise.all(rest.map((s) => new Promise((ok) => s.close(ok)))); // free again; only web's port is taken
  try {
    const dir = tempProject({ "web/package.json": pkg(), "workflow.config.json": config([WEB]), "compose.yaml": "# scripts/compose-deploy\nservices:\n  db:\n    image: x\n  web:\n    image: y\n" });
    const r = sh(dir, "scripts/dev-up", { PATH: fakeBin({ docker: "exit 0" }), PMX_NAME_SUFFIX: "", PGPORT: `${pg}`, APP_PORT: `${app}`, DEBUG_PORT: `${debug}`, WEB_PORT: `${webPort}` });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, new RegExp(`port ${webPort} is in use`));
  } finally {
    web.close();
  }
});

test("app-readers: the review sees a screen or a server by the app a file is in", () => {
  const files = { "web/package.json": pkg(), "api/build.gradle.kts": "", "product/features/demo/progress.md": "# demo\n", "product/features/demo/intent.md": "# demo\n", "product/features/demo/acceptance.json": '{"items":[]}\n' };
  const review = (changes) => {
    const dir = tempProject({ ...files, "workflow.config.json": config([WEB, { ...SERVER, path: "api" }]) });
    commit(dir, changes);
    const env = Object.fromEntries(Object.keys(process.env).filter((k) => k.startsWith("PMX_AUTO_")).map((k) => [k, ""]));
    const r = script(dir, "review", "code demo", { ...env, XDG_CONFIG_HOME: tempDir("no-answer-") });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  const lineup = (text) => text.split("\n").filter((l) => /^\| \w+-\d+ \|/.test(l)).join("\n");
  const client = { "web/src/api/client.ts": "export const a = 1;\n" };
  assert.match(lineup(review(client)), /screen/);
  const server = { "api/src/main/App.kt": "class App\n" };
  assert.doesNotMatch(lineup(review(server)), /screen/);
  assert.match(review({ ...client, ...server }), /^Reviewers: \d \(size large/m, "a screen app and a server app together");
  const apps = [{ path: ".", stack: "nextjs", roles: ["screen"] }, { ...SERVER, path: "api" }];
  for (const f of ["compose.yaml", "workflow.config.json", "infra/main.tf", "scripts/verify", ".github/workflows/ci.yml", "docs/a.png", "README.md"]) assert.equal(touchesScreen([f], apps), false, `${f} is not the root app's code`);
  for (const f of ["src/client.ts", "middleware.ts", "next.config.mjs", "public/logo.png"]) assert.equal(touchesScreen([f], apps), true, f);
});

test("app-readers: a design page waits for its approval in the project's one design folder, which the wiki index names", () => {
  const PROGRESS = "- 2026-12-01 task: T-1\n- 2026-12-01 approved: intent and acceptance (3 items) by me\n";
  for (const design of ["design", "frontend/design"]) {
    const dir = tempProject({
      [`${design}/AGENTS.md`]: "# rules\n", [`${design}/demo/index.html`]: "<p>x</p>", "workflow.config.json": config([WEB]),
      "docs/wiki/README.md": "<!-- pmaster:docs-guard -->\n", "product/features/demo/acceptance.json": '{"items":[]}',
      "product/features/demo/intent.md": "<!-- pmx:ai-assumptions -->\n<!-- pmx:hard-decisions -->\n", "product/features/demo/progress.md": PROGRESS,
    });
    const task = { id: "T-1", feature: "demo", tags: [], areas: [] };
    assert.equal(featureState(dir, "demo").waiting, true, design);
    assert.equal(taskStage(dir, task).key, "design", design);
    assert.ok(indexText(dir).includes(`[${design}/](../../${design}/)`), design);
    write(dir, "docs/wiki/index.md", `${INDEX_MARK}\nold\n`);
    postToolUse({ tool_name: "Write", tool_input: { file_path: path.join(dir, design, "demo/index.html") }, cwd: dir }, dir);
    assert.equal(readFileSync(path.join(dir, "docs/wiki/index.md"), "utf8"), indexText(dir), `${design}: a new page brings the index up to date`);
    write(dir, "product/features/demo/progress.md", `${PROGRESS}- 2026-12-02 approval: design demo\n`);
    assert.equal(featureState(dir, "demo").waiting, false, design);
    assert.notEqual(taskStage(dir, task).key, "design", design);
  }
  const both = tempProject({ "frontend/design/AGENTS.md": "# rules\n", "design/demo/index.html": "x" });
  assert.equal(writeIndex(both), null);
  assert.ok(indexText(both).includes("frontend/design/"), "an older project keeps its folder");
});

test("app-readers: the handoff to another session says where the app is and which reference it has", () => {
  const TASKS = "# Tasks\n\n## Planned\n\n- [ ] T-010 [frontend] Cart -> files: web/src/ -> verify: x\n- [ ] T-011 [scripts] Tidy -> files: web/ -> verify: x\n";
  const reference = "docs/reference-code/frontend/react-vite/";
  const dir = tempProject({
    "TASKS.md": TASKS, "AGENTS.md": "# rules\n", "web/package.json": pkg(), "web/AGENTS.md": "# web\n", "backend/build.gradle.kts": "", "backend/AGENTS.md": "# server\n",
    [`${reference}guide.md`]: "# guide\n", "docs/reference-code/backend/spring-boot/guide.md": "# guide\n", "workflow.config.json": config([WEB, SERVER], { sessions: { newTerminal: false } }),
  });
  sh(dir, "git checkout -q main && git branch -qD feat"); // the new branch is feat/T-010
  const r = script(dir, "pmx-session", "open T-010");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const handoff = readFileSync(path.join(`${dir}-T-010`, ".pmaster/handoff.md"), "utf8");
  assert.match(handoff, /^- Apps?: web\/ .*react-vite.*screen/m);
  const first = /^- Read first: (.*)$/m.exec(handoff)[1].split(", ");
  for (const f of ["web/AGENTS.md", reference]) assert.ok(first.includes(f), `${f}: ${first}`);
  assert.ok(!first.some((f) => f.includes("backend")), "not the app this task leaves alone");
  assert.equal(script(dir, "pmx-session", "open T-011").status, 0);
  assert.match(readFileSync(path.join(`${dir}-T-011`, ".pmaster/handoff.md"), "utf8"), /^- Apps: web\/ /m, "told by the files alone");
});

// ---------- app-skills ----------

const list = (dir) => {
  const r = spawnSync(process.execPath, [path.join(repo, "scripts/lib/apps.mjs"), dir], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim().split("\n");
};

test("app-skills: apps.mjs shows each app's place, stack, roles and reference, and the one design folder", () => {
  const dir = project({ "web/package.json": pkg(), ...GRADLE, "workflow.config.json": config([WEB, SERVER, { path: "tools", stack: "fastapi", roles: ["server"] }]) });
  assert.deepEqual(list(dir), [
    "app: web/ | stack: react-vite | roles: screen | reference: docs/reference-code/frontend/react-vite/",
    "app: backend/ | stack: spring-boot | roles: server | reference: docs/reference-code/backend/spring-boot/",
    "app: tools/ | stack: fastapi | roles: server | reference: docs/reference-code/backend/fastapi/",
    "design: design/",
  ]);
  const root = project({ "workflow.config.json": config([{ path: ".", stack: "nextjs", roles: ["screen", "server"] }]) });
  assert.equal(list(root)[0], "app: ./ | stack: nextjs | roles: screen, server | reference: docs/reference-code/frontend/nextjs/");
});

test("app-skills: a project without apps gets the same list from stack, frontend/ and backend/", () => {
  const files = { "frontend/package.json": pkg({}, { dependencies: { next: "16.4.0" } }), "frontend/design/AGENTS.md": "x", ...GRADLE };
  const want = [
    "app: backend/ | stack: spring-boot | roles: server | reference: docs/reference-code/backend/spring-boot/",
    "app: frontend/ | stack: nextjs | roles: screen | reference: docs/reference-code/frontend/nextjs/",
    "design: frontend/design/",
  ];
  assert.deepEqual(list(project(files)), want, "from the folders");
  assert.deepEqual(list(project({ ...files, "workflow.config.json": JSON.stringify({ stack: { backend: "spring-boot", frontend: "nextjs" } }) })), want, "and from stack");
  const elsewhere = project({ "package.json": pkg({}, { dependencies: { next: "16.4.0" } }), "frontend/design/AGENTS.md": "x", "workflow.config.json": JSON.stringify({ stack: { backend: "nextjs", frontend: "nextjs" } }) });
  const [app, design] = list(elsewhere);
  assert.match(app, /^app: \(place unknown[^)]*PLAN\.md[^)]*\) \| stack: nextjs \| roles: screen, server \| reference: docs\/reference-code\/frontend\/nextjs\/$/);
  assert.equal(design, "design: frontend/design/");
});

test("app-skills: the skills and AGENTS.md send the reader to the list and nail no app to frontend/ or backend/", () => {
  // The names of an area (reference code, expert guides) are not the place of an app.
  const places = (text) => text.replace(/docs\/(reference-code|experts)\/(frontend|backend)|product\/experts\/(frontend|backend)/g, "").match(/(?<![\w/<-])(frontend|backend)\/[^\s`]*/g) ?? [];
  for (const f of ["fe-feat", "be-feat", "design-sync", "verify"].map((s) => `.claude/skills/${s}/SKILL.md`).concat("AGENTS.md")) {
    const text = read(f);
    assert.ok(text.includes("`node scripts/lib/apps.mjs`"), f);
    const said = places(text).filter((p) => !/^(backend\/spring-boot|frontend\/react-vite)$/.test(p)); // AGENTS.md: names of stacks
    assert.deepEqual(said, [], f);
  }
});

test("app-skills: every script a shell script asks for the list finds it", () => {
  const dir = tempProject({ "web/package.json": pkg(), ...GRADLE, "workflow.config.json": config([WEB, SERVER, { ...WEB, path: "gone" }]) });
  chmodSync(path.join(dir, "backend/gradlew"), 0o755);
  const paths = (role) => spawnSync(process.execPath, [path.join(dir, "scripts/lib/apps.mjs"), dir, "--paths", role], { encoding: "utf8" }).stdout;
  assert.equal(paths("screen"), "web\n");
  assert.equal(paths("server"), "backend\n");
  const r = verify(dir);
  assert.match(r.stdout, /apps "gone"/);
  assert.equal(lastResult(dir).verdict, "NOT VERIFIED");
});
