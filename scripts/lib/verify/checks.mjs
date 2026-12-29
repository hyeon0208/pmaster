// Base checks built by the checks feature. Locally only the changed folders run; --all (CI) runs everything.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { appProblems, appsOf, brokenApp, checkName, isListed, ownerOf, STACKS } from "../apps.mjs";
import { hasCommand, runWithRetry } from "./run.mjs";

const SCRIPTS_DIR = path.join(import.meta.dirname, "..", "..");
// Long enough for a check that is only slow: pmaster's own suite takes 23 minutes on a laptop. A hung one is cut sooner (IDLE_SEC).
const CHECK_LIMIT_SEC = 40 * 60;

function readPackage(dir) {
  try {
    return JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  } catch {
    return { __invalid: true };
  }
}
const rootScripts = (root) => readPackage(root).scripts ?? {};

// A package with dependencies but no node_modules cannot run its scripts yet.
function needsInstall(root, dir) {
  const pkg = readPackage(path.join(root, dir));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).length;
  return deps > 0 && !existsSync(path.join(root, installFolder(root, dir), "node_modules"));
}

// Where the packages of a folder are installed: in it, or for a package of an npm workspace in the folder above it that
// has the workspace.
function installFolder(root, dir) {
  const own = ["node_modules", "package-lock.json"].some((f) => existsSync(path.join(root, dir, f)));
  for (let at = dir; !own && at !== "."; ) {
    at = path.posix.dirname(at);
    if (readPackage(path.join(root, at)).workspaces) return at;
  }
  return dir;
}

function tfDirs(root) {
  const dirs = new Set();
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === ".terraform" || e.name === "node_modules" || e.name === ".git" || e.name === ".pmaster") continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".tf")) dirs.add(dir);
    }
  };
  walk(root);
  return [...dirs];
}

// Extra stack skeletons: templates/<area>/<stack>.
function templateDirs(root) {
  const base = path.join(root, "templates");
  if (!existsSync(base)) return [];
  const sub = (d) => readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  return sub(base).flatMap((area) => sub(path.join(base, area)).map((stack) => `templates/${area}/${stack}`));
}

// A configured check runs when a changed path is under one of its folders ("dir/", or "./" for the whole project) or
// equals one of its paths.
const matches = (c, changed) => changed.some((f) => c.paths.some((p) => p === "./" || (p.endsWith("/") ? f.startsWith(p) : f === p)));

const RUNS_API = /\bnpm run check:api(?![\w:-])/;

// The default check of each app that has a changed file. A server change can make the API types a screen app generated from
// it stale, so every screen app runs its check:api then, unless its own check runs and has it.
function appChecks({ root, apps, listed, changed, all }) {
  const touched = (app) => all || changed.some((f) => ownerOf(apps, f) === app);
  const inServer = (f) => ownerOf(apps, f)?.roles.includes("server") ?? (!listed && f.startsWith("backend/"));
  const serverChanged = all || changed.some(inServer);
  const row = (app, name, cmd) => ({ name, cwd: app.path, cmd, needs: app.check.needs, nodeModules: app.check.npm ? app.path : undefined });
  return apps.filter((app) => app.check).flatMap((app) => {
    const own = touched(app) ? [row(app, checkName(app), app.check.cmd)] : [];
    if (!serverChanged || !app.check.npm || !app.roles.includes("screen")) return own;
    const scripts = readPackage(path.join(root, app.path)).scripts ?? {};
    // A project without the list: as it always was, script or not, and never beside the app's own check.
    const wanted = listed ? scripts["check:api"] && !(own.length && RUNS_API.test(scripts.check)) : !own.length;
    return wanted ? [...own, row(app, checkName(app, "check-api"), "npm run check:api")] : own;
  });
}

// What verify says about the apps without failing: the ones nothing checks, and the ones whose folder is still there but
// which this change took off the list (before: workflow.config.json at the merge-base).
export function appNotes({ root, config = {}, before = {} }) {
  const apps = appsOf(root, config);
  const notes = [];
  const names = (list) => list.map((a) => a.path).join(", ");
  const covers = (app) => (p) => ownerOf(apps, p.endsWith("/") ? `${p}x` : p) === app || (p.endsWith("/") && `${app.path}/`.startsWith(p));
  const isChecked = (app) => (Array.isArray(config.checks) ? config.checks.some((c) => c?.paths?.some(covers(app))) : Boolean(app.check));
  const unchecked = isListed(config) ? apps.filter((a) => !isChecked(a)) : [];
  if (unchecked.length) notes.push(`no check for ${names(unchecked)} (apps in workflow.config.json): a change there runs nothing. Name its command in "checks", which then replaces every default check.`);
  const gone = appsOf(root, before).filter((b) => b.path !== null && existsSync(path.join(root, b.path)) && !apps.some((a) => a.path === b.path));
  if (gone.length) notes.push(`${names(gone)} still there, but no longer in the apps of workflow.config.json, so its default check does not run.`);
  return notes;
}

// changed: paths relative to the target root; config: workflow.config.json. Returns the checks to run.
export function selectChecks({ root, changed, all, mergeBase, head, config = {} }) {
  const has = (dir) => existsSync(path.join(root, dir));
  const listed = isListed(config);
  const apps = appsOf(root, config);
  // The root checks read the project's own docs, scripts and plans, also when an app lies there.
  const inApp = (f) => (/^(docs|scripts|product)\//.test(f) ? false : listed ? ![undefined, "."].includes(ownerOf(apps, f)?.path) : /^(backend|frontend)\//.test(f));
  const otherChanged = all || changed.some((f) => !inApp(f));
  const tfChanged = all || changed.some((f) => f.endsWith(".tf"));
  const checks = [];

  // A list that cannot be read, or an app of it that is not there, fails whatever changed.
  const wrong = appProblems(config).map((p) => `workflow.config.json ${p.path} ${p.message}`);
  if (wrong.length) checks.push({ name: "apps", problem: wrong.join("\n") });
  const broken = new Map(listed ? apps.map((a) => [a, brokenApp(root, a, { ownChecks: Array.isArray(config.checks) })]).filter(([, why]) => why) : []);
  for (const [app, problem] of broken) checks.push({ name: checkName(app, "place"), problem });

  if (Array.isArray(config?.checks)) {
    // pmx-adopt P5: an existing project names its own test and check commands.
    for (const c of config.checks) {
      if (!all && !matches(c, changed)) continue;
      const needs = c.needs ?? [];
      checks.push({ name: c.name, cwd: c.cwd, cmd: c.command, needs, nodeModules: needs.includes("npm") ? c.cwd : undefined });
    }
  } else {
    const run = appChecks({ root, apps, listed, changed, all });
    checks.push(...run.filter((c) => ![...broken.keys()].some((a) => a.path === c.cwd)));
  }
  if (otherChanged) {
    if (existsSync(path.join(root, "package.json")) && readPackage(root).__invalid) {
      // Unreadable scripts must not silently skip the root checks.
      checks.push({ name: "root-package-json", cwd: ".", cmd: "node -e \"JSON.parse(require('fs').readFileSync('package.json','utf8'))\"", needs: ["node"] });
    }
    const scripts = rootScripts(root);
    // adopt-root-package: in an adopted project the root package.json is the app's (the agent may edit it), so the config
    // and docs checks run pmaster's protected scripts directly and cannot be dropped or replaced there.
    const direct = config?.adopted === true ? { "check:config": "check-config.mjs", "check:docs": "check-docs.mjs" } : {};
    for (const s of ["test:scripts", "check:config", "check:docs"]) {
      const name = `root-${s.replace(":", "-")}`;
      if (direct[s]) checks.push({ name, cwd: ".", cmd: `node "${path.join(SCRIPTS_DIR, direct[s])}"${s === "check:config" ? " workflow.config.json" : " ."}`, needs: ["node"] });
      else if (scripts[s]) checks.push({ name, cwd: ".", cmd: `npm run ${s}`, needs: ["npm"], nodeModules: "." });
    }
  }
  // Reference baselines: build files and stack baseline lines are compared whenever either changes.
  const buildFiles = new Set(apps.filter((a) => a.path !== null).flatMap((a) => (STACKS[a.stack]?.build ?? []).map((b) => path.posix.join(a.path, b))));
  const versionFile = (f) => buildFiles.has(f) || f === "backend/build.gradle.kts" || f === "build.gradle.kts" || f === "frontend/package.json" || f === "workflow.config.json"
    || /^templates\/[^/]+\/[^/]+\/(package\.json|build\.gradle\.kts)$/.test(f)
    || /^docs\/reference-code\/[^/]+\/[^/]+\/\[CONTEXT\]_guidelines\.md$/.test(f);
  if (has("docs/reference-code") && (all || changed.some(versionFile))) {
    checks.push({ name: "reference-versions", cwd: ".", cmd: `node "${path.join(SCRIPTS_DIR, "check-versions.mjs")}" .`, needs: ["node"] });
  }
  for (const dir of templateDirs(root)) {
    if ((all || changed.some((f) => f.startsWith(`${dir}/`))) && has(`${dir}/package.json`)) {
      checks.push({ name: dir.replaceAll("/", "-").replace(/^templates/, "template") + "-check", cwd: dir, cmd: "npm run check", needs: ["npm"], nodeModules: dir });
    }
  }
  if (tfChanged) {
    for (const dir of tfDirs(root)) {
      const rel = path.relative(root, dir) || ".";
      checks.push({
        name: `terraform-${rel.replaceAll("/", "-")}`,
        cwd: rel,
        cmd: "terraform fmt -check && terraform init -backend=false -input=false && terraform validate",
        needs: ["terraform"],
      });
    }
  }
  if (mergeBase !== head) {
    checks.push({
      name: "secrets",
      cwd: ".",
      cmd: `"${path.join(SCRIPTS_DIR, "check-secrets")}" --root . range ${mergeBase}..HEAD`,
      needs: ["gitleaks"],
    });
  }
  return checks;
}

export async function runCheck(check, root, logPath, env = {}) {
  if (check.problem) return { name: check.name, command: "the apps of workflow.config.json", status: "fail", reason: check.problem };
  const missing = check.needs.filter((n) => !hasCommand(n));
  const base = { name: check.name, command: `cd ${check.cwd} && ${check.cmd}`, log: logPath };
  if (missing.length) {
    return { ...base, status: "inconclusive", reason: `missing ${missing.join(", ")}. Run scripts/doctor for install steps.` };
  }
  if (check.nodeModules && needsInstall(root, check.nodeModules)) {
    return { ...base, status: "inconclusive", reason: `no node_modules in ${installFolder(root, check.nodeModules)}. Run npm ci there.` };
  }
  return { ...base, ...(await runWithRetry(check.cmd, path.join(root, check.cwd), logPath, CHECK_LIMIT_SEC, env)) };
}
