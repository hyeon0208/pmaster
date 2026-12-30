// app-folders-new (T-207): a new project has web/, backend/ and design/, the setup screen shows those folders before anything
// is made, and a project made with the old folders (frontend/, frontend/design/) keeps them over an update.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { normalize, QUESTIONS } from "../lib/install/answers.mjs";
import { planFiles, writeFiles } from "../lib/install/install.mjs";
import { mergeConfig } from "../lib/install/update.mjs";
import { TEXT } from "../lib/install/screen/text.mjs";
import { runWizard } from "../lib/install/wizard.mjs";
import { at, commitAll, digestOf, env, git, initProject, read, releasedThenHere, source, update, write, wtOf } from "./pmx-update-helpers.mjs";
import { terminal, widthOf } from "./terminal-screen.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const BASE = { name: "my-shop", githubOwner: "octo", docsLanguage: "en" };
const answersOf = (raw) => { const r = normalize({ ...BASE, ...raw }); assert.deepEqual(r.errors, []); return r.answers; };
const SPLIT = { backend: "spring-boot", frontend: "react-vite", design: "ai" };
const NEXT = { ...SPLIT, frontend: "nextjs" };
const SCREENS = { backend: "none", frontend: "react-vite", design: "ai" };
const SERVER = { backend: "spring-boot", frontend: "none", design: "none" };
const text = (files, f) => files.get(f)?.data.toString("utf8") ?? "";
const topFolders = (files) => new Set([...files.keys()].filter((f) => f.includes("/")).map((f) => f.split("/")[0]));
const LANGS = ["ko", "en", "zh"];

// ---------- app-new ----------

test("app-new: screens go in web/ and design rules in design/, for both screen stacks", () => {
  for (const [raw, own] of [[SPLIT, "web/vite.config.ts"], [NEXT, "web/next.config.ts"]]) {
    const files = planFiles(answersOf(raw));
    for (const f of [own, "web/package.json", "web/AGENTS.md", "backend/build.gradle.kts", "design/AGENTS.md", "design/CLAUDE.md"]) assert.ok(files.has(f), `${raw.frontend}: ${f}`);
    assert.deepEqual([...files.keys()].filter((f) => /^(frontend|web\/design)\//.test(f)), [], raw.frontend);
    assert.equal(files.has("design/app.pen"), false);
  }
  // An answers file may ask for the design step without screens, or leave "design" out (it means ai).
  for (const design of [SERVER.design, "ai", undefined]) {
    const server = topFolders(planFiles(answersOf({ ...SERVER, design })));
    assert.deepEqual(["web", "backend", "design", "frontend"].filter((d) => server.has(d)), ["backend"], `server only, design ${design}`);
  }
  const screens = topFolders(planFiles(answersOf(SCREENS)));
  assert.deepEqual(["web", "backend", "design", "frontend"].filter((d) => screens.has(d)), ["web", "design"]);
});

test("app-new: the settings list the apps the project has, and no stack", () => {
  const web = (stack) => ({ path: "web", stack, roles: ["screen"] });
  const server = { path: "backend", stack: "spring-boot", roles: ["server"], structure: "feature-layered" };
  for (const [raw, apps] of [[SPLIT, [web("react-vite"), server]], [NEXT, [web("nextjs"), server]], [SCREENS, [web("react-vite")]], [SERVER, [server]]]) {
    const config = JSON.parse(text(planFiles(answersOf(raw)), "workflow.config.json"));
    assert.deepEqual(config.apps, apps);
    assert.equal("stack" in config, false);
  }
  const none = JSON.parse(text(planFiles(answersOf({ backend: "none", frontend: "none", design: "none" })), "workflow.config.json"));
  assert.equal("apps" in none, false, "an empty list would fail check:config");
});

test("app-new: compose, CI, .gitignore, CODEOWNERS, package.json, PLAN.md and README.md name web/", () => {
  for (const raw of [SPLIT, NEXT]) for (const docsLanguage of LANGS) {
    const files = planFiles(answersOf({ ...raw, docsLanguage }));
    const has = (f, re) => assert.match(text(files, f), re, `${raw.frontend} ${docsLanguage} ${f}`);
    has("compose.yaml", /^ {2}web:\n {4}build: \.\/web$/m);
    has("compose.override.yaml", /^ {2}web:\n[\s\S]*- \.\/web:\/app$/m);
    assert.equal(text(files, ".github/workflows/ci.yml").match(/^ {10}\(cd web && npm ci\)$/gm)?.length, 2, "both jobs install the app");
    has(".gitignore", /^web\/\.env\.local$/m);
    has(".github/CODEOWNERS", /^eslint\.config\.\* @octo$/m);
    has(".github/CODEOWNERS", /^\*\*\/architecture\/ @octo$/m);
    assert.equal(JSON.parse(text(files, "web/package.json")).name, "my-shop-web");
    assert.equal(JSON.parse(text(files, "web/package-lock.json")).name, "my-shop-web");
    has("PLAN.md", /\(`web\/`\)/);
    has("PLAN.md", /`design\/index\.html`/);
    has("README.md", /^\(cd web && npm ci\)$/m);
    has("web/AGENTS.md", /`\.\.\/design\/index\.html`.*`\.\.\/design\/<feature>\/`/);
    has("design/AGENTS.md", /`\.\.\/product\/PRODUCT\.md`/);
    for (const place of [/`design\/\.claude\/skills\/`/, /`web\/\.claude\/skills\/`/, /top `\.claude\/skills\/`/]) has("design/AGENTS.md", place);
  }
  assert.doesNotMatch(text(planFiles(answersOf(SERVER)), ".github/CODEOWNERS"), /eslint/);
  assert.doesNotMatch(text(planFiles(answersOf(SCREENS)), ".github/CODEOWNERS"), /architecture/);
});

// Names of a field, not of a folder: the reference folders and the expert guides keep "frontend".
const NAMES = /docs\/reference-code\/frontend\/|experts\/frontend\.md|`frontend\/(react-vite|nextjs)`|backend-for-frontend/g;
const OLD_PLACE = /frontend\/|\.\/frontend\b|cd frontend|\bin frontend\b|^ *frontend:|-frontend\b|frontend-check/;

test("app-new: no text of a made project names frontend/ as the place of an app", () => {
  for (const raw of [SPLIT, NEXT, SCREENS, SERVER]) for (const docsLanguage of LANGS) {
    for (const [f, { data }] of planFiles(answersOf({ ...raw, docsLanguage }))) {
      if (f.startsWith("scripts/") || data.includes(0)) continue; // the scripts also serve projects with the old folders
      const old = data.toString("utf8").split("\n").filter((l) => OLD_PLACE.test(l.replace(NAMES, "")));
      assert.deepEqual(old.map((l) => l.trim().slice(0, 160)), [], `${raw.frontend} ${docsLanguage} ${f}`);
    }
  }
});

test("app-new: the made project passes its own config and docs checks, finds its apps, and keeps web/.env.local out of git", () => {
  for (const [raw, apps] of [[SPLIT, ["web/", "backend/"]], [NEXT, ["web/", "backend/"]], [SCREENS, ["web/"]], [{ ...SCREENS, design: "none" }, ["web/"]], [SERVER, ["backend/"]]]) {
    const dir = path.join(tempDir("app-new-"), "project");
    writeFiles(dir, planFiles(answersOf(raw)));
    git(dir, "init", "-q", "-b", "main");
    commitAll(dir, "made");
    const label = JSON.stringify(raw);
    const run = (...args) => spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8", env });
    for (const check of ["scripts/check-config.mjs", "scripts/check-docs.mjs"]) { const r = run(check); assert.equal(r.status, 0, `${label} ${check}\n${r.stdout}${r.stderr}`); }
    const listed = run("scripts/lib/apps.mjs").stdout.trim().split("\n");
    assert.deepEqual(listed.filter((l) => l.startsWith("app: ")).map((l) => l.split(" ")[1]), apps, label);
    assert.equal(listed.at(-1), "design: design/", label);
    if (!apps.includes("web/")) continue;
    for (const f of ["web/.env.local", "web/node_modules/a.js"]) assert.equal(git(dir, "check-ignore", "-q", f).status, 0, `${label} ${f}`);
  }
});

// ---------- app-screen ----------

// The setup screen in a pretend terminal. goTo answers with the default until the question named `until` or the last screen.
async function open(lang, size = { columns: 80, rows: 24 }) {
  const t = terminal(size);
  const done = runWizard({ input: t.input, output: t.output, githubLogin: "octo", env: { HOME: tempDir("app-screen-"), LANG: lang } });
  done.catch(() => {});
  await t.press();
  const now = () => Object.entries(TEXT[lang].q).find(([, q]) => t.text().includes(q.ask))?.[0] ?? (t.text().includes(TEXT[lang].ui.confirm) ? "confirm" : null);
  const goTo = async (until) => {
    const asked = [];
    for (let key; (key = now()) !== until && key !== "confirm"; asked.push(key)) {
      assert.ok(key && asked.length < 40, `a known question is shown:\n${t.text()}`);
      await t.press(...(key === "name" ? ["shop"] : []), "enter");
    }
    return asked;
  };
  return { ...t, done, goTo };
}
const SETUPS = { split: SPLIT, backend: SERVER, frontend: SCREENS };

test("app-screen: each setup shows the folders it makes, in three languages, uncut in 80x24", async () => {
  for (const lang of LANGS) {
    const t = await open(lang);
    await t.goTo("shape");
    for (const [setup, raw] of Object.entries(SETUPS)) {
      const option = TEXT[lang].q.shape.options[setup];
      const seen = t.text();
      assert.ok(seen.includes("● " + option.label), `${lang} ${setup}\n${seen}`);
      assert.ok(option.tree?.length, `${lang} ${setup} has folders to show`);
      for (const line of option.tree) assert.ok(seen.includes(line.trimEnd()), `${lang} ${setup}: ${line}\n${seen}`);
      assert.doesNotMatch(seen, /│ … +│/, `${lang} ${setup} is cut\n${seen}`);
      assert.equal(t.scrolled(), 0, `${lang} ${setup} scrolls`);
      assert.ok(seen.split("\n").every((r) => widthOf(r) <= 80), `${lang} ${setup}`);
      const shown = option.tree.map((l) => /^([a-z]+)\/ +\S/.exec(l)?.[1]);
      const made = topFolders(planFiles(answersOf(raw)));
      assert.deepEqual([...shown].sort(), ["backend", "design", "web"].filter((d) => made.has(d)), `${lang} ${setup}: the folders shown are the folders made`);
      await t.press("down");
    }
    await t.press("esc");
  }
});

test("app-screen: the project made from the answers of the screen has the folders it showed", async () => {
  for (const [i, setup] of Object.keys(SETUPS).entries()) {
    const t = await open("en", { columns: 100, rows: 50 });
    await t.goTo("shape");
    await t.press(...Array(i).fill("down"), "enter");
    await t.goTo("confirm");
    await t.press("enter");
    const made = topFolders(planFiles(normalize((await t.done).answers).answers));
    const { tree } = TEXT.en.q.shape.options[setup];
    assert.ok(tree?.length, setup);
    for (const line of tree) assert.ok(made.has(line.split("/")[0]), `${setup}: ${line}`);
  }
});

test("app-screen: neither the setup screen nor /pmx-start asks where the apps go", async () => {
  const t = await open("en", { columns: 100, rows: 50 });
  assert.deepEqual(await t.goTo("confirm"), ["docsLanguage", "name", "size", "shape", "backend", "frontend", "structure", "kotlinPackage", "infra", "aiLevel", "autoApply", "githubOwner", "projectsDir", "out"]);
  await t.press("esc");
  assert.deepEqual(QUESTIONS.map((q) => q.key).filter((k) => /folder|path|apps/i.test(k)), []);
  const skill = readFileSync(path.join(repo, ".claude/skills/pmx-start/SKILL.md"), "utf8");
  for (const d of ["`web/`", "`backend/`", "`design/`"]) assert.ok(skill.includes(d), d);
  assert.match(skill, /show the folders[^\n]*do not ask/i);
  assert.doesNotMatch(skill, /cd frontend|<name>-frontend|frontend\//);
});

// ---------- app-update ----------

// A project made by the pmx-init of a release in src.
function madeAt(src, tag, raw) {
  const dir = tempDir("app-update-");
  const file = path.join(dir, "answers.json");
  writeFileSync(file, JSON.stringify({ ...BASE, name: "shop", infra: "none", ...raw }));
  const proj = path.join(dir, "shop");
  const r = spawnSync(path.join(at(src, tag), "scripts/pmx-init"), ["--answers", file, "--out", proj], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  git(proj, "config", "--unset", "core.hooksPath");
  return proj;
}
// Between v2.1.0 and here: CODEOWNERS got the lines for Codex's files (codex-basic-flow), and the design rules new wording.
const OWNERS = { kind: "replace", file: ".github/CODEOWNERS" };
// The files a preview says it writes, deletes or asks about.
const planned = (stdout) => stdout.split("\n").map((l) => /^ {2}(replace|add|delete|choose) (\S+)/.exec(l)).filter(Boolean).map(([, kind, file]) => ({ kind, file }));
const inFolders = (files) => files.filter(({ file }) => /^(web|frontend|design|\.github\/workflows)\//.test(file) || file === ".github/CODEOWNERS");
const INSTALL = /^ *\(cd (\S+) && npm ci\)$/gm;
let released;
const v210 = () => (released ??= releasedThenHere("v2.1.0", "v2.2.0"));

test("app-update: a React + Vite and a Next.js project of v2.1.0 keep their folders, checks and CI", () => {
  const src = v210();
  const script = path.join(src, "scripts/pmx-update");
  for (const frontend of ["react-vite", "nextjs"]) {
    const proj = madeAt(src, "v2.1.0", { ...SPLIT, frontend });
    const args = ["--project", proj, "--source", src, "--to", "v2.2.0"];
    const preview = update(proj, args, { script });
    assert.equal(preview.status, 0, preview.stdout + preview.stderr);
    const files = planned(preview.stdout);
    assert.ok(files.length, preview.stdout);
    assert.deepEqual(inFolders(files), [OWNERS, { kind: "replace", file: "frontend/design/AGENTS.md" }], "of the folders only the design rules get their new wording, where they are");

    const done = update(proj, [...args, "--yes", digestOf(preview), "--accept-weaker"], { script });
    assert.equal(done.status, 0, done.stdout + done.stderr);
    const wt = wtOf(proj, "v2.2.0");
    assert.deepEqual([...read(wt, ".github/workflows/ci.yml").matchAll(INSTALL)].map((m) => m[1]), ["frontend", "frontend"], frontend);
    const config = JSON.parse(read(wt, "workflow.config.json"));
    assert.equal("apps" in config, false);
    assert.deepEqual(config.stack, { backend: "spring-boot", frontend });
    const rules = read(wt, "frontend/design/AGENTS.md");
    assert.match(rules, /`frontend\/design\/\.claude\/skills\/`/);
    assert.match(rules, /`frontend\/\.claude\/skills\/`/);
    assert.match(rules, /`\.\.\/\.\.\/product\/PRODUCT\.md`/);
    assert.equal(existsSync(path.join(wt, "web")) || existsSync(path.join(wt, "design")), false, frontend);
    const listed = spawnSync(process.execPath, ["scripts/lib/apps.mjs"], { cwd: wt, encoding: "utf8", env }).stdout;
    for (const line of [/^app: backend\/ \|/m, /^app: frontend\/ \|/m, /^design: frontend\/design\/$/m]) assert.match(listed, line, frontend);
    const docs = spawnSync(process.execPath, ["scripts/check-docs.mjs"], { cwd: wt, encoding: "utf8", env });
    assert.equal(docs.status, 0, docs.stdout + docs.stderr);
  }
});

test("app-update: an older project keeps its places when a person lists its apps, moves them or deletes the design rules", () => {
  const src = v210();
  const proj = madeAt(src, "v2.1.0", SPLIT);
  const { stack, ...config } = JSON.parse(read(proj, "workflow.config.json"));
  const list = (screen) => JSON.stringify({ ...config, apps: [{ path: screen, stack: stack.frontend, roles: ["screen"] }, { path: "backend", stack: stack.backend, roles: ["server"] }] });
  const preview = () => {
    commitAll(proj);
    const r = update(proj, ["--project", proj, "--source", src, "--to", "v2.2.0"], { script: path.join(src, "scripts/pmx-update") });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /\+ (apps|stack)\b/);
    return inFolders(planned(r.stdout));
  };
  const rules = { kind: "replace", file: "frontend/design/AGENTS.md" };
  write(proj, "workflow.config.json", list("frontend"));
  assert.deepEqual(preview(), [OWNERS, rules], "listed where they are");
  git(proj, "rm", "-q", "frontend/design/AGENTS.md", "frontend/design/CLAUDE.md");
  assert.deepEqual(preview().filter(({ kind, file }) => kind !== "choose" || !file.startsWith("frontend/design/")), [OWNERS], "deleted rules do not come back in design/");
  git(proj, "mv", "frontend", "apps-shop");
  write(proj, "workflow.config.json", list("apps-shop"));
  write(proj, ".github/workflows/ci.yml", read(proj, ".github/workflows/ci.yml").replaceAll("cd frontend", "cd apps-shop"));
  assert.deepEqual(preview().filter(({ file }) => !file.startsWith("frontend/design/")), [OWNERS], "CI keeps installing the app where it is");
});

test("app-update: a project made with web/ gets later updates in web/ and design/, also with one more app or without its list", () => {
  const proj = initProject({ answers: SPLIT });
  const preview = () => { const r = update(proj, ["--source", source(), "--to", "v1.2.0"]); assert.equal(r.status, 0, r.stdout + r.stderr); return inFolders(planned(r.stdout)); };
  assert.deepEqual(preview(), []);
  const { apps, ...rest } = JSON.parse(read(proj, "workflow.config.json"));
  for (const next of [{ ...rest, apps: [{ path: "apps/admin", stack: "nextjs", roles: ["screen"] }, ...apps] }, rest]) {
    write(proj, "workflow.config.json", JSON.stringify(next));
    commitAll(proj);
    assert.deepEqual(preview(), [], JSON.stringify(next.apps));
  }
});

test("app-update: one more screen app in the list does not take the place of the app the project was made with", () => {
  for (const design of ["ai", "none"]) {
    const proj = initProject({ answers: { ...SPLIT, design } });
    const preview = () => { commitAll(proj); const r = update(proj, ["--source", source(), "--to", "v1.2.0"]); assert.equal(r.status, 0, r.stdout + r.stderr); return inFolders(planned(r.stdout)); };
    const { apps, ...rest } = JSON.parse(read(proj, "workflow.config.json"));
    const list = (...screens) => write(proj, "workflow.config.json", JSON.stringify({ ...rest, apps: [...screens.map((p) => ({ path: p, stack: "react-vite", roles: ["screen"] })), ...apps.filter((app) => app.path === "backend")] }));
    list("frontend", "web");
    assert.deepEqual(preview(), [], `design ${design}: a second app in frontend/`);
    git(proj, "mv", "web", "apps-shop");
    write(proj, ".github/workflows/ci.yml", read(proj, ".github/workflows/ci.yml").replaceAll("cd web", "cd apps-shop"));
    list("admin", "web", "apps-shop");
    assert.deepEqual(preview().filter(({ file }) => file !== "design/AGENTS.md"), [], `design ${design}: moved, and CI installs it there`);
  }
});

test("app-update: a server-only project gets no design folder, and an older one keeps its rules", () => {
  const proj = initProject({ answers: { ...SERVER, design: "ai" } });
  const later = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  assert.equal(later.status, 0, later.stdout + later.stderr);
  assert.deepEqual(inFolders(planned(later.stdout)), []);
  const src = v210();
  const older = madeAt(src, "v2.1.0", { ...SERVER, design: "ai" });
  const r = update(older, ["--project", older, "--source", src, "--to", "v2.2.0"], { script: path.join(src, "scripts/pmx-update") });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(inFolders(planned(r.stdout)), [OWNERS, { kind: "replace", file: "frontend/design/AGENTS.md" }]);
});

test("app-update: the settings of a project without the list do not get one", () => {
  const fresh = JSON.parse(text(planFiles(answersOf(SPLIT)), "workflow.config.json"));
  assert.ok(fresh.apps, "a new project has the list");
  const cur = { stack: { backend: "spring-boot", frontend: "react-vite" } };
  const merged = JSON.parse(mergeConfig(JSON.stringify(cur), fresh).text);
  assert.equal("apps" in merged, false);
  assert.deepEqual(merged.stack, cur.stack);
});
