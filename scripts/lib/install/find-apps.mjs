// The apps of a project that is being connected (app-folders-connect): where each one is, what it is and which command
// checks it, read from the files git tracks. What the files do not settle is asked (notes) and never guessed.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { checkName, isAppPath } from "../apps.mjs";

const inside = (f, dir) => dir === "." || f.startsWith(`${dir}/`);
const has = (target, ...rel) => existsSync(path.join(target, ...rel));
const read = (target, rel) => { try { return readFileSync(path.join(target, rel), "utf8"); } catch { return ""; } }; // a dangling link, or left out by a sparse checkout
const names = (dirs) => dirs.map((dir) => (dir === "." ? "the project root" : JSON.stringify(dir))).join(", ");
const sorted = (xs) => [...new Set(xs)].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
const foldersWith = (tree, re) => sorted(tree.filter((f) => re.test(path.posix.basename(f)) && !/(^|\/)node_modules\//.test(f)).map((f) => path.posix.dirname(f)));
// dir and the folders above it, the deepest first.
const upwards = (dir) => (dir === "." ? ["."] : [dir, ...upwards(path.posix.dirname(dir))]);

export function packageOf(target, dir) {
  try {
    const p = JSON.parse(read(target, path.posix.join(dir, "package.json")));
    return { scripts: p.scripts ?? {}, deps: { ...p.dependencies, ...p.devDependencies }, workspaces: p.workspaces };
  } catch {
    return { scripts: {}, deps: {} };
  }
}

// ---------- Next.js ----------

// What Next.js itself runs only on the server (nextjs-adopt). A folder name such as server/ or db/ proves nothing.
const SERVER_FILE = /^(?:app\/(?:.+\/)?route|proxy|middleware)\.[^./]+$|^pages\/api\//;
const SERVER_DIRECTIVE = /(?:^|[{;])\s*(['"])use (?:server|cache(?:: [\w-]+)?)\1/m;
const SERVER_IMPORT = /^(?!\s*(?:\/\/|\/?\*)).*\b(?:from|import|require)\s*\(?\s*(['"])(?:server-only|next\/headers)\1/m;
const SERVER_PROPS = /^\s*export\s+(?:(?:async\s+)?function|const|let|var)\s+get(?:ServerSide|Static)Props\b|^\s*export\s*\{[^}]*\bget(?:ServerSide|Static)Props\b/m;

// The tracked packages that depend on next -> [{ dir, base, routes, ignored, files }]. `routes` are the folders Next.js
// reads its pages from (none: not an app), `base` the folder they are in. With one beside package.json, Next.js takes no
// routes from those in src/ (`ignored`).
export function nextApps(target, tree) {
  const packages = foldersWith(tree, /^package\.json$/);
  return packages.filter((dir) => packageOf(target, dir).deps.next).map((dir) => {
    const nested = packages.filter((p) => p !== dir && inside(p, dir));
    const files = tree.filter((f) => inside(f, dir) && !nested.some((p) => inside(f, p)));
    const routesIn = (base) => ["app", "pages"].map((d) => path.posix.join(base, d)).filter((d) => files.some((f) => inside(f, d)));
    const src = path.posix.join(dir, "src");
    const top = routesIn(dir), inSrc = routesIn(src);
    return top.length ? { dir, base: dir, routes: top, ignored: inSrc, files } : { dir, base: src, routes: inSrc, ignored: [], files };
  });
}

// Reads the app's sources. The ones in an ignored src/app or src/pages count too: the app still runs what it imports.
function hasServerCode(target, app) {
  return app.files.some((f) => {
    if (!/\.[cm]?[jt]sx?$/.test(f)) return false;
    const rel = path.posix.relative(app.base, f);
    if (SERVER_FILE.test(rel)) return true;
    const text = read(target, f);
    return SERVER_DIRECTIVE.test(text) || SERVER_IMPORT.test(text) || (rel.startsWith("pages/") && SERVER_PROPS.test(text));
  });
}

// ---------- Spring Boot ----------

const JVM_BUILDS = ["build.gradle.kts", "build.gradle", "pom.xml"];
const NAMES_BOOT = /org\.springframework\.boot|spring[-.]?boot/i; // also as a version catalog names it: libs.spring.boot
const APPLIES_BOOT = /\bid\s*\(?\s*["']org\.springframework\.boot["']|\bplugin\s*[:=]\s*["']org\.springframework\.boot["']|\balias\s*\(?\s*libs\.plugins\.[\w.]*spring[\w.]*boot|spring-boot-maven-plugin/i;
const STARTS = /^\s*@(?:[\w.]+\.)?SpringBootApplication\b/m;
const jvmFolders = (tree) => foldersWith(tree, /^(build\.gradle(\.kts)?|pom\.xml)$/);
const buildText = (target, dir) => JVM_BUILDS.map((f) => read(target, path.posix.join(dir, f))).join("\n");
// Without the plugins a build file only names for its modules (`apply false`).
const appliedText = (target, dir) => buildText(target, dir).split("\n").filter((l) => !/\bapply\s*\(?\s*false\b/.test(l)).join("\n");
const isBuildTop = (target, dir) => has(target, dir, "settings.gradle.kts") || has(target, dir, "settings.gradle") || /<modules>/.test(read(target, path.posix.join(dir, "pom.xml")));

// The modules of each Gradle or Maven build: Map(top folder -> module folders).
function jvmBuilds(target, tree) {
  const builds = new Map();
  for (const dir of jvmFolders(tree)) {
    const top = upwards(dir).find((d) => isBuildTop(target, d)) ?? dir;
    builds.set(top, [...(builds.get(top) ?? []), dir]);
  }
  return builds;
}

// A build may have libraries beside its apps. An app is a module that starts on its own; when none says so, one that
// applies the plugin, else backend/. unclear: builds that name Spring Boot and have none of these.
function springApps(target, tree) {
  const apps = [], unclear = [], folders = jvmFolders(tree);
  const moduleOf = (f) => upwards(path.posix.dirname(f)).find((d) => folders.includes(d));
  for (const [top, modules] of jvmBuilds(target, tree)) {
    const isStart = (f) => inside(f, top) && /(^|\/)src\/main\/.+\.(kt|java|groovy)$/.test(f) && STARTS.test(read(target, f));
    const starting = sorted(tree.filter(isStart).map(moduleOf).filter((d) => modules.includes(d)));
    const applying = modules.filter((dir) => APPLIES_BOOT.test(appliedText(target, dir)));
    const using = modules.filter((dir) => NAMES_BOOT.test(appliedText(target, dir)));
    const isNamed = modules.some((dir) => NAMES_BOOT.test(buildText(target, dir)));
    const isPlugged = modules.some((dir) => APPLIES_BOOT.test(buildText(target, dir))); // also "apply false" for the modules
    const found = [starting, applying, isPlugged ? modules.filter((dir) => dir === "backend") : []].find((xs) => xs.length);
    if (found) apps.push(...found);
    else if (isNamed) unclear.push(...(using.length ? using : [top]));
  }
  return { apps, unclear };
}

// ---------- the list ----------

const OTHER_BUILD = /^(pubspec\.yaml|go\.mod|Cargo\.toml|pyproject\.toml|requirements\.txt|manage\.py|Gemfile|composer\.json|mix\.exs|.+\.csproj)$/;
const OTHER_JVM_APP = /["'](application|io\.ktor\.plugin|io\.quarkus|io\.micronaut\.application|com\.android\.application)["']|^\s*application\s*$|(quarkus|micronaut)-maven-plugin/m;

// Mobile tools that keep the Android part of their app in its android/ folder.
const MOBILE = /^(react-native|expo|@capacitor\/(core|android)|cordova-android)$/;

// Folders that look like an app of a stack pmaster cannot tell: a package that is started, another language's build file,
// or a frontend/ or backend/ with neither. Also inside another app: only the person can tell an app there from a library.
// Not the top of a workspace, whose commands only start its members, and not the Android part of a mobile app.
function unknownFolders(target, tree, taken) {
  const isStarted = (dir) => {
    const { scripts, deps, workspaces } = packageOf(target, dir);
    if (deps.next) return false; // one without pages has its own question
    if (workspaces || has(target, dir, "pnpm-workspace.yaml")) return false;
    return dir === "frontend" || Boolean(scripts.start || scripts.dev || (deps.react && deps.vite));
  };
  const looks = [...foldersWith(tree, /^package\.json$/).filter(isStarted), ...foldersWith(tree, OTHER_BUILD)];
  const isMobile = (dir) => has(target, dir, "pubspec.yaml") || Object.keys(packageOf(target, dir).deps).some((d) => MOBILE.test(d));
  const isAndroidPart = (dir) => upwards(dir).some((d) => path.posix.basename(d) === "android" && isMobile(path.posix.dirname(d)));
  looks.push(...jvmFolders(tree).filter((dir) => OTHER_JVM_APP.test(appliedText(target, dir)) && !isAndroidPart(dir)));
  const inBackend = (dir) => inside(`${dir}/`, "backend");
  if (tree.some(inBackend) && ![...taken, ...looks].some(inBackend)) looks.push("backend");
  return looks.filter((dir) => !taken.includes(dir));
}

const ENTRY = '{ "path": "<folder>", "stack": "<name>", "roles": ["screen"] } (roles: "screen", "server" or both)';

// -> { apps, notes }: the list for the answers, sorted by path, and what only the person can say. listed: the apps of
// answers a person edited; what that list settles is not asked again.
export function findApps(target, tree, listed) {
  const next = nextApps(target, tree);
  const pages = next.filter((x) => x.routes.length);
  const serving = pages.filter((x) => hasServerCode(target, x)).map((x) => x.dir);
  // index.html is where a Vite app starts; a library built with Vite has none.
  const isVite = (dir) => { const { deps } = packageOf(target, dir); return !deps.next && deps.react && deps.vite && (dir === "frontend" || tree.includes(path.posix.join(dir, "index.html"))); };
  const spring = springApps(target, tree);
  const found = [
    ...pages.map(({ dir }) => ({ path: dir, stack: "nextjs", roles: serving.includes(dir) ? ["screen", "server"] : ["screen"] })),
    ...foldersWith(tree, /^package\.json$/).filter(isVite).map((dir) => ({ path: dir, stack: "react-vite", roles: ["screen"] })),
    ...spring.apps.map((dir) => ({ path: dir, stack: "spring-boot", roles: ["server"] })),
  ];
  const paths = sorted(found.map((a) => a.path));
  const apps = paths.filter(isAppPath).map((p) => found.find((a) => a.path === p));

  const notes = [];
  const isSettled = (dir) => Boolean(listed?.some((a) => a.path === dir));
  const isScreenOnly = (dir) => !listed || listed.some((a) => a.path === dir && !a.roles.includes("server"));
  const ask = (dirs, text) => { if (dirs.length) notes.push(text(names(dirs))); };
  ask(paths.filter((p) => found.filter((a) => a.path === p).length > 1), (d) => `two apps are in the same folder, ${d}, and the list takes one per folder: the answers have the one with screens. Its roles and checks should cover both; ask which stack the skills should go by.`);
  ask(paths.filter((p) => !isAppPath(p)), (d) => `${d}: an app, but the list takes only folders of letters, digits, . _ @ - and /. Rename the folder and add the app, or leave it out: then no check, review or skill knows it.`);
  ask(apps.filter((a) => a.stack === "nextjs" && !serving.includes(a.path) && isScreenOnly(a.path)).map((a) => a.path), (d) => `no server code found in the Next.js app in ${d}. Does a page read a database or a secret directly? If so, add "server" to its roles in apps of the answers.`);
  ask(next.filter((x) => !x.routes.length && !paths.includes(x.dir) && !isSettled(x.dir)).map((x) => x.dir), (d) => `next is a dependency in ${d}, but there is no app/, pages/, src/app/ or src/pages/ folder there, so it was not taken for a Next.js app. If it is one, add it to apps of the answers with the stack "nextjs": ${ENTRY}.`);
  for (const x of pages.filter((p) => p.ignored.length)) notes.push(`${x.routes.join(", ")} and ${x.ignored.join(", ")} are both there: Next.js ignores the routes in src/, so only the first was taken for the app's.`);
  ask(sorted([...unknownFolders(target, tree, paths), ...spring.unclear]).filter((dir) => !isSettled(dir)), (d) => `not in the list, because the files do not say what they are: ${d}. Which of them are apps, deployed on their own? Add each to apps of the answers: ${ENTRY}. Libraries and tools stay out.`);
  return { apps, notes };
}

// ---------- their checks ----------

const NO_TEST = /no test specified/; // what npm init writes
const nameFor = (dir, suffix) => checkName({ path: dir }, suffix).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-/, "");
const pathsOf = (dir) => [dir === "." ? "./" : `${dir}/`];
const npmCheck = (dir, command) => ({ name: nameFor(dir, "check"), cwd: dir, command, paths: pathsOf(dir), needs: ["npm"] });

function gradleIncludes(target, settings) {
  const out = [];
  for (const m of read(target, settings).matchAll(/include\s*\(?([^)\n]*)\)?/g)) {
    for (const q of m[1].matchAll(/["']:?([^"']+)["']/g)) out.push(q[1].replaceAll(":", "/"));
  }
  return out;
}

// The paths of a Gradle build at the project root: its modules, not the other apps beside them.
function rootBuildPaths(target, tree) {
  const settings = ["settings.gradle.kts", "settings.gradle"].filter((f) => has(target, f));
  const modules = [...settings.flatMap((f) => gradleIncludes(target, f)), ...(jvmBuilds(target, tree).get(".") ?? [])].filter((d) => d !== ".");
  const files = ["gradle/", "build.gradle.kts", "build.gradle", ...settings, "gradlew", "gradlew.bat"];
  return [...new Set([...modules.map((d) => `${d}/`), ...files])].filter((p) => has(target, p));
}

// One check for a Gradle build: its test task runs those of every module, libraries too.
function gradleCheck(target, tree, top, apps) {
  const docker = tree.some((f) => inside(f, top) && /(^|\/)build\.gradle(\.kts)?$/.test(f) && /testcontainers/i.test(read(target, f)));
  const isApp = apps.some((a) => a.path === top && a.stack === "spring-boot");
  return {
    name: top === "." ? "gradle-test" : nameFor(top, "test"), cwd: top, command: "./gradlew test --no-daemon",
    paths: top === "." && !isApp ? rootBuildPaths(target, tree) : pathsOf(top), needs: docker ? ["java", "docker"] : ["java"],
  };
}

// Two folders may give one name (apps/shop, apps-shop); the names of checks must differ.
function withOwnNames(checks) {
  return checks.map((c, i) => {
    const same = checks.slice(0, i).filter((o) => o.name === c.name).length;
    return same ? { ...c, name: `${c.name}-${same + 1}` } : c;
  });
}

// -> { checks, notes }: the project's own command for each app, sorted by folder, and the apps that have none.
export function proposeChecks(target, tree, apps) {
  const isSpring = (a) => a.stack === "spring-boot";
  const wrapperOf = (dir) => upwards(dir).find((d) => has(target, d, "gradlew"));
  // A Gradle build at the root or in backend/ is tested also when it is no Spring Boot app.
  const others = [has(target, "gradlew") && isBuildTop(target, ".") ? "." : "backend"].filter((d) => has(target, d, "gradlew"));
  const gradle = sorted([...others, ...apps.filter(isSpring).map((a) => wrapperOf(a.path)).filter(Boolean)]);
  const npm = sorted([...apps.filter((a) => !isSpring(a)).map((a) => a.path), ...(has(target, "frontend/package.json") ? ["frontend"] : [])]);
  const commandOf = (dir) => {
    const { scripts } = packageOf(target, dir);
    if (scripts.check) return "npm run check";
    return scripts.test && !NO_TEST.test(scripts.test) ? "npm test" : null;
  };
  const checks = [...gradle.map((top) => gradleCheck(target, tree, top, apps)), ...npm.filter(commandOf).map((dir) => npmCheck(dir, commandOf(dir)))];
  const notes = [];
  const noScript = npm.filter((dir) => !commandOf(dir));
  if (noScript.length) notes.push(`no check or test script in the package.json of ${names(noScript)}: scripts/verify runs nothing there and says so each time. Once there is one, add it to checks: ${JSON.stringify(npmCheck(noScript[0], "npm test"))}.`);
  const noWrapper = apps.filter((a) => isSpring(a) && !wrapperOf(a.path)).map((a) => a.path);
  if (noWrapper.length) notes.push(`no gradlew for the Spring Boot app in ${names(noWrapper)}: scripts/verify runs nothing there and says so each time. Write its test command in checks of the answers.`);
  return { checks: withOwnNames(checks.sort((x, y) => (x.cwd < y.cwd ? -1 : x.cwd > y.cwd ? 1 : 0))), notes };
}

// ---------- installing ----------

// The folders CI runs npm ci in besides the project root: each app with a package.json, and each folder an npm check runs
// in. A member of an npm workspace without a lock of its own is installed where the workspace is.
export function npmFolders(target, a) {
  const checked = (a.checks ?? []).filter((c) => c.needs?.includes("npm")).map((c) => path.posix.join(c.cwd, "."));
  const isMember = (dir, top) => {
    const { workspaces } = packageOf(target, top);
    const globs = [workspaces?.packages ?? workspaces ?? []].flat().map(String);
    if (!path.posix.matchesGlob) return globs.length > 0; // Node before 20.17: every app below a workspace counts as a member
    const isIn = (glob) => path.posix.matchesGlob(path.posix.relative(top, dir), glob.replace(/^\.\//, "").replace(/\/$/, ""));
    return globs.some((g) => !g.startsWith("!") && isIn(g)) && !globs.some((g) => g.startsWith("!") && isIn(g.slice(1)));
  };
  const installedIn = (dir) => (has(target, dir, "package-lock.json") ? dir : upwards(dir).slice(1).find((d) => isMember(dir, d)) ?? dir);
  const packages = [...a.apps.map((x) => x.path), ...checked].filter((dir) => has(target, dir, "package.json"));
  return sorted(packages.map(installedIn)).filter((dir) => dir !== ".");
}
