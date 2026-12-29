#!/usr/bin/env node
// Where this project's apps are (app-folders, docs/adr/0045): the one place that knows it. An app is one thing that is
// deployed on its own: { path, stack, roles }. They come from "apps" in workflow.config.json. A project without that list
// (made or connected before it) gets the same shape from its old "stack" and its frontend/ and backend/ folders.
// Checks, review and skills ask here and guess no folder name.
// Usage: node scripts/lib/apps.mjs [root]                          one line per app, and the design folder
//        node scripts/lib/apps.mjs <root> --paths [screen|server]  folders of the apps (with that role), for shell scripts
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const NPM_CHECK = { suffix: "check", cmd: "npm run check", needs: ["npm"], npm: true };
const GRADLE_TEST = { suffix: "test", cmd: "./gradlew test --no-daemon", needs: ["java"], file: "gradlew" };

// The stacks pmaster knows; a new one is added here only. area: its folder under docs/reference-code/. build: the build
// files, one of which its app has. versions: what check-versions compares. check: what scripts/verify runs when the
// project has no "checks"; file: what that command needs in the app's folder. canServe: one app can be screen and server.
// structures: the folder structures a new project can pick for it ("structure" of the app says which one it was made with).
export const STACKS = {
  "react-vite": { area: "frontend", build: ["package.json"], versions: ["React", "Vite"], check: NPM_CHECK },
  nextjs: { area: "frontend", build: ["package.json"], versions: ["Next.js", "React"], check: NPM_CHECK, canServe: true },
  "spring-boot": { area: "backend", build: ["build.gradle.kts", "build.gradle", "pom.xml"], versions: ["Spring Boot", "Kotlin", "Java"], check: GRADLE_TEST, structures: ["feature-layered", "hexagonal", "layered"] },
};

const ROLES = ["screen", "server"];
// A path goes into commands: no space or shell character, no "-" first, nothing that leaves the project.
const APP_PATH = /^(\.|(?!-)(?!(.*\/)?\.{1,2}(\/|$))[A-Za-z0-9._@-]+(\/[A-Za-z0-9._@-]+)*)$/;
export const isAppPath = (p) => APP_PATH.test(p);

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const usable = (a) => isObject(a) && typeof a.path === "string" && APP_PATH.test(a.path) && typeof a.stack === "string" && Array.isArray(a.roles);
// The folder structure the app was made with, or undefined: not said, or not one its stack has.
const structureOf = (a) => STACKS[a.stack]?.structures?.find((s) => s === a.structure);
const folderName = (app) => (app.path === "." ? "app" : app.path.replaceAll("/", "-"));
export const checkName = (app, suffix = app.check?.suffix) => `${folderName(app)}-${suffix}`;

export function readConfig(root) {
  try {
    const config = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
    return isObject(config) ? config : {};
  } catch {
    return {}; // check:config reports it
  }
}

// What is wrong with the list, each with the way to fix it: [{ path, message }], paths as json-schema.mjs writes them.
export function appProblems(config) {
  if (config?.apps === undefined) return [];
  const problems = [];
  const say = (at, message) => problems.push({ path: at, message });
  if (config.stack !== undefined) say("stack", 'is the old way to say what "apps" says now, and the two could differ. Remove "stack" and keep "apps".');
  if (!Array.isArray(config.apps) || !config.apps.length) {
    say("apps", "must be a list with at least one app: { \"path\": \"web\", \"stack\": \"react-vite\", \"roles\": [\"screen\"] }.");
    return problems;
  }
  const paths = new Set(), checks = new Map();
  config.apps.forEach((app, i) => {
    if (!isObject(app)) return say(`apps/${i}`, "must be an app: { path, stack, roles }.");
    if (typeof app.path !== "string" || !APP_PATH.test(app.path))
      say(`apps/${i}/path`, `is ${JSON.stringify(app.path)}. Write the app's folder from the project root, such as "web" or "apps/shop" (letters, digits, . _ @ - and / only, no - first, no .. and no / at either end), or "." for the root.`);
    if (!Array.isArray(app.roles) || !app.roles.length || app.roles.some((r) => !ROLES.includes(r)))
      say(`apps/${i}/roles`, 'must have "screen", "server" or both, and nothing else.');
    if (typeof app.stack !== "string" || !/^[a-z0-9-]+$/.test(app.stack))
      say(`apps/${i}/stack`, `must be the stack's name in lower case, such as "${Object.keys(STACKS).join('", "')}".`);
    if (app.structure !== undefined && !structureOf(app))
      say(`apps/${i}/structure`, STACKS[app.stack]?.structures ? `is ${JSON.stringify(app.structure)}. Write ${STACKS[app.stack].structures.map((s) => `"${s}"`).join(" or ")}, or leave it out.` : 'is only for a "spring-boot" app. Remove it.');
    if (!usable(app)) return;
    if (paths.has(app.path)) return say(`apps/${i}`, `has the path "${app.path}" twice in the list. Keep one app per folder.`);
    paths.add(app.path);
    const check = STACKS[app.stack]?.check;
    if (!check || Array.isArray(config.checks)) return; // the project's own checks have names of their own
    // Lower case: the logs of the checks are files with these names.
    const name = checkName(app, check.suffix);
    const other = checks.get(name.toLowerCase());
    if (other) say(`apps/${i}`, `"${app.path}" and "${other}" would both have the check name ${name}. Rename one of the folders.`);
    else checks.set(name.toLowerCase(), app.path);
  });
  return problems;
}

const refOf = (stack, roles) => `docs/reference-code/${STACKS[stack]?.area ?? (roles.includes("screen") ? "frontend" : "backend")}/${stack}/`;
// old: made from the old settings, not from the list.
const app = ({ path: at, stack, roles, structure, check, old = false }) => ({ path: at, stack, roles, ...(structure ? { structure } : {}), reference: refOf(stack, roles), check, old });

function usesNext(file) {
  try {
    const pkg = JSON.parse(readFileSync(file, "utf8"));
    return Boolean({ ...pkg.dependencies, ...pkg.devDependencies }.next);
  } catch {
    return false;
  }
}

// The apps of a project without the list. path: null when the old settings name an app that is in neither folder.
// The checks go by the files that are there, whatever the stack is called.
function oldApps(root, stack = {}) {
  const has = (f) => existsSync(path.join(root, f));
  const gradle = ["gradlew", ...STACKS["spring-boot"].build].some((f) => has(`backend/${f}`));
  const pkg = has("frontend/package.json");
  const front = stack?.frontend ?? (pkg ? (usesNext(path.join(root, "frontend/package.json")) ? "nextjs" : "react-vite") : undefined);
  const back = gradle && STACKS[stack?.backend]?.canServe ? "spring-boot" : stack?.backend ?? (gradle ? "spring-boot" : undefined);
  const oneApp = back !== undefined && back === front && STACKS[back]?.canServe === true;
  const apps = [];
  if (back !== undefined && !oneApp) {
    apps.push(app({ path: gradle || (!STACKS[back]?.canServe && has("backend")) ? "backend" : null, stack: back, roles: ["server"], check: has("backend/gradlew") ? GRADLE_TEST : undefined, old: true }));
  }
  if (front !== undefined) apps.push(app({ path: pkg ? "frontend" : null, stack: front, roles: oneApp ? ["screen", "server"] : ["screen"], check: pkg ? NPM_CHECK : undefined, old: true }));
  return apps;
}

export const isListed = (config) => config?.apps !== undefined;
// The apps of the list that can be used; appProblems says what is wrong with the others.
export const listedApps = (config) => (Array.isArray(config?.apps) ? config.apps : []).filter(usable).map((a) => app({ ...a, structure: structureOf(a), check: STACKS[a.stack]?.check }));
export const appsOf = (root, config = readConfig(root)) => (isListed(config) ? listedApps(config) : oldApps(root, config?.stack));

// The app a file is in: the deepest folder. Design pages are not code of the app they may lie in, but code beside them is;
// a project without the list leaves the whole of frontend/design/ out, as it always did.
const DESIGN_PAGE = /^(frontend\/)?design\/.+\.(html|pen|md)$/;
export function ownerOf(apps, file) {
  const inside = apps.filter((a) => a.path === "." || (a.path !== null && file.startsWith(`${a.path}/`)));
  const owner = inside.sort((a, b) => depth(b) - depth(a))[0];
  if (owner && [".", "frontend"].includes(owner.path) && (owner.old ? /^frontend\/design\// : DESIGN_PAGE).test(file)) return undefined;
  return owner;
}
const depth = (a) => (a.path === "." ? 0 : a.path.split("/").length);

// What a file is part of: the roles of its app, or null outside every app. An app at the project root also holds what belongs
// to the whole project (documents, scripts, settings, the dotfiles and build files at the top): that says nothing.
const WHOLE_PROJECT = /^(docs|scripts|product|infra|\.[^/]+)\/|^\.[^/]+$|^(Dockerfile|Makefile)(\.[^/]+)?$|^[^/]+\.(json|ya?ml|toml)$|\.md$/;
export function rolesOf(apps, file) {
  const owner = ownerOf(apps, file);
  if (!owner) return null;
  return owner.path === "." && WHOLE_PROJECT.test(file) ? [] : owner.roles;
}

// The project's one folder of design pages. files: the project's files when they are known (the wiki index goes by what git
// has); root is null while a project is being made. Neither folder is there: the old place, unless the project has the list.
export function designFolder(root, files, listed = root !== null && isListed(readConfig(root))) {
  const has = (dir) => (files ? files.some((f) => f.startsWith(`${dir}/`)) : existsSync(path.join(root, dir)));
  if (has("frontend/design")) return "frontend/design";
  return has("design") || listed ? "design" : "frontend/design";
}

// Whether a file belongs to an app with screens. The design folder does not, wherever it lies and whatever is in it.
export function isScreenCode(root, file) {
  if (file.startsWith(`${designFolder(root)}/`)) return false;
  return rolesOf(appsOf(root), file)?.includes("screen") ?? false;
}

const real = (p) => { try { return realpathSync.native(p); } catch { return null; } }; // native: the spelling on the disk
function isInside(root, file) {
  const rel = path.relative(real(root) ?? root, real(file) ?? file);
  return rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

// Why the folder of an app cannot be used, or null. Changed files come from git under the folder's own name, so a link inside
// the project or another spelling (Web for web, where the disk takes both) would find the folder but none of its changes.
function folderProblem(root, { path: at }) {
  const dir = path.join(root, at);
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return `there is no folder ${at}/`;
  if (!isInside(root, dir)) return `${at}/ is a link to a place outside the project`;
  const own = path.relative(real(root) ?? root, real(dir) ?? dir).split(path.sep).join("/") || ".";
  return own === at ? null : `the folder's own name is ${own}/, so write "path": "${own}"`;
}

// Why an app of the list cannot be checked, or null: a slip in the list must fail, not take the check away.
// ownChecks: the project's "checks" take the place of the default one, so what that one needs may be missing.
export function brokenApp(root, a, { ownChecks = false } = {}) {
  const say = (why) => `workflow.config.json apps "${a.path}": ${why}. Correct the list or the folder.`;
  const folder = folderProblem(root, a);
  if (folder) return say(folder);
  const build = STACKS[a.stack]?.build ?? [];
  const found = build.find((f) => existsSync(path.join(root, a.path, f)));
  if (build.length && !found) return say(`there is no ${build.join(" or ")} in ${a.path}/, which a ${a.stack} app has`);
  if (!ownChecks && a.check?.file && !existsSync(path.join(root, a.path, a.check.file)))
    return say(`there is no ${a.check.file} in ${a.path}/, so "${a.check.cmd}" cannot run. Add it, or name the project's own commands in "checks"`);
  const away = [found, ownChecks ? undefined : a.check?.file].find((f) => f && !isInside(root, path.join(root, a.path, f)));
  return away ? say(`${path.posix.join(a.path, away)} is a link to a place outside the project`) : null;
}

export const place = (a) => (a.path === null ? "(place unknown: see PLAN.md and the reference)" : `${a.path}/`);
const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  const [dir, option, role] = process.argv.slice(2);
  const root = path.resolve(dir ?? path.join(import.meta.dirname, "..", ".."));
  const config = readConfig(root);
  const apps = appsOf(root, config);
  if (option === "--paths") {
    for (const a of apps) if (a.path !== null && (!role || a.roles.includes(role)) && !folderProblem(root, a)) console.log(a.path);
  } else {
    for (const a of apps) console.log(`app: ${place(a)} | stack: ${a.stack} | roles: ${a.roles.join(", ")} | reference: ${a.reference}${a.structure ? ` | structure: ${a.structure}` : ""}`);
    console.log(`design: ${designFolder(root)}/`);
    const problems = appProblems(config);
    for (const p of problems) console.error(`workflow.config.json: ${p.path} ${p.message}`);
    process.exitCode = problems.length ? 1 : 0;
  }
}
