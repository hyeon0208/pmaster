// pmx-init --adopt: connect pmaster's checks, verify, hooks, guard and workflow skills to an existing project.
// Nothing of the project is moved or rewritten: new files only, and AGENTS.md, CLAUDE.md, .gitignore and an existing
// THIRD_PARTY_NOTICES.md get lines appended. The default run only previews; --yes writes on a new branch and stages exactly the written files.
// Same target commit + same answers -> same files and the same preview (no clock, no absolute paths).
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { brokenApp, designFolder, listedApps } from "../apps.mjs";
import { INDEX, indexBlocker, indexText, ownWiki, placeFiles } from "../docs-index.mjs";
import { codeownersText, isProtectedRel } from "../guard.mjs";
import { excludeHint, untrackedPaths } from "../land.mjs";
import { backendGradleVersions } from "../gradle-versions.mjs";
import { appNotes } from "../verify/checks.mjs";
import { isTestFile } from "../verify/test-count.mjs";
import { RECORD } from "../update/notice.mjs";
import { normalize, savedAnswers } from "./answers.mjs";
import { findApps, nextApps, npmFolders, packageOf, proposeChecks } from "./find-apps.mjs";
import {
  CODEX_FILES, DOCS, IGNORE_MARKS, OWN_RAW_NOTE, PMASTER, PMASTER_ONLY, RAW_RULE, dropSections, expertsFor, gitModeText, fill, hasBackendPackage, json, ownRaw, ownTemplates, recordText, rootPackage, skillsFor, skillsTable, sourceInfo, stripCiMarkers,
  templateFiles, trackedFiles, under, USAGE_DIR, usageDoc, usageText, workflowConfig,
} from "./install.mjs";

export const BRANCH = "chore/pmx-adopt";
// Files a project may already have; then its own file is kept and listed as skipped (P6 ③).
const KEEP_EXISTING = [/^SKILLS\.md$/, /^PLAN\.md$/, /^product\//, /^\.nvmrc$/, /^\.github\/CODEOWNERS$/];
const APPEND = ["AGENTS.md", "CLAUDE.md", ".gitignore"];
const NOTICES = "THIRD_PARTY_NOTICES.md"; // created, or appended when the project has its own
const MD_BEGIN = "<!-- pmaster:begin -->", MD_END = "<!-- pmaster:end -->";
const [GI_BEGIN, GI_END] = IGNORE_MARKS;

const git = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf8" });
const sortStr = (xs) => [...xs].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
const read = (root, rel) => readFileSync(path.join(root, rel), "utf8");
const has = (root, rel) => existsSync(path.join(root, rel));
// A symlink (also a dangling one) at a path adopt writes, or at a folder on the way to it: writing would follow it.
export function linkOnPath(root, rel) {
  const parts = rel.split("/");
  for (let i = 1; i <= parts.length; i++) {
    const sub = parts.slice(0, i).join("/");
    try { if (lstatSync(path.join(root, sub)).isSymbolicLink()) return sub; } catch { return null; }
  }
  return null;
}
// A file where a folder on the way to a path would have to be: the folder cannot be made.
export function fileOnPath(root, rel) {
  const parts = rel.split("/");
  const folders = parts.slice(1).map((_, i) => parts.slice(0, i + 1).join("/"));
  return folders.find((d) => statSync(path.join(root, d), { throwIfNoEntry: false })?.isFile()) ?? null;
}
const tracked = (root) => git(root, ["ls-files", "-z"]).stdout.split("\0").filter(Boolean);

// Refusals that do not depend on the answers. Returns messages; nothing is written when there is one.
export function checkTarget(target, src = PMASTER) {
  if (!existsSync(target)) return [`${target} does not exist.`];
  const top = git(target, ["rev-parse", "--show-toplevel"]);
  if (top.status !== 0) return [`${target} is not a git repository. adopt does not run git init.`];
  const errors = [];
  const real = realpathSync(target);
  if (realpathSync(top.stdout.trim()) !== real) errors.push(`${target} is not the top of its git repository (${path.relative(real, top.stdout.trim()) || "."}). Pass the repository root.`);
  const root = realpathSync(src);
  if (real === root || real.startsWith(`${root}/`)) errors.push(`${target} is inside the pmaster clone.`);
  if (git(target, ["status", "--porcelain", "--untracked-files=no"]).stdout.trim()) errors.push("tracked files have uncommitted changes. Commit or stash them first, so the connection can be undone cleanly.");
  if (has(target, "workflow.config.json")) errors.push("workflow.config.json already exists: pmaster is already connected (re-syncing is pmx-update, not adopt).");
  if (git(target, ["rev-parse", "--verify", "--quiet", `refs/heads/${BRANCH}`]).status === 0) errors.push(`branch ${BRANCH} already exists. Delete it or finish it first.`);
  if (!git(target, ["rev-parse", "--verify", "--quiet", "HEAD"]).stdout.trim()) errors.push("the repository has no commit yet.");
  else if (!git(target, ["branch", "--show-current"]).stdout.trim()) errors.push("HEAD is detached. Switch to a branch first, so the connection can be undone by switching back.");
  return errors;
}

// P14: adopt normally starts from the default branch (origin/HEAD, else main). Returns a warning or null.
export function branchWarning(target) {
  const current = git(target, ["branch", "--show-current"]).stdout.trim();
  const def = git(target, ["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"]).stdout.trim().replace(/^origin\//, "") || "main";
  return current && current !== def ? `the current branch is ${current}, not the default branch ${def}; ${BRANCH} starts from ${current}.` : null;
}

const NAME = /^[a-z][a-z0-9-]{0,39}$/;
const toName = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^[^a-z]+/, "").slice(0, 40).replace(/-+$/, "");

// Answers draft from the build files, folders and git (P15). Returns { answers, notes }.
export function analyze(target) {
  const files = tracked(target);
  const notes = [];
  const a = { adopt: true };
  const settings = ["settings.gradle.kts", "settings.gradle"].find((f) => has(target, f));
  let pkgName;
  try { pkgName = JSON.parse(read(target, "package.json")).name; } catch {}
  const candidates = [settings && /rootProject\.name\s*=\s*["']([^"']+)["']/.exec(read(target, settings))?.[1], pkgName, path.basename(realpathSync(target))];
  a.name = candidates.map(toName).find((n) => NAME.test(n)) ?? "project";
  const readme = has(target, "README.md") ? read(target, "README.md") : "";
  a.docsLanguage = /[가-힣]/.test(readme) ? "ko" : /[一-鿿]/.test(readme) ? "zh" : "en";
  const branches = git(target, ["branch", "-a", "--format=%(refname:short)"]).stdout.split("\n");
  // git-modes: a dev branch means team (gitflow), otherwise fast (the default). The preview lets the person change it.
  a.gitMode = branches.some((b) => b === "dev" || /^[^/]+\/dev$/.test(b)) ? "team" : "fast";

  const { apps, notes: questions } = findApps(target, files);
  notes.push(...questions);
  a.design = files.some((f) => f.startsWith("design/") || f.startsWith("frontend/design/")) ? "ai" : "none";
  a.infra = files.some((f) => f.endsWith(".tf")) ? "terraform" : "none";
  a.autoApply = true;
  const origin = git(target, ["remote", "get-url", "origin"]).stdout.trim();
  const owner = /github\.com[:/]([A-Za-z0-9-]+)\//.exec(origin)?.[1];
  if (owner) a.githubOwner = owner;
  else notes.push("no GitHub origin: set githubOwner (the CODEOWNERS owner) in the answers.");

  a.apps = apps;
  const { checks, notes: unchecked } = proposeChecks(target, files, apps);
  notes.push(...unchecked);
  if (checks.length || apps.length) a.checks = checks;
  else if (!has(target, "package.json")) notes.push("no test command found: verify would run only the root checks. Add checks by hand."); // a root package gets its own note (adoptPlan)
  return { answers: a, notes };
}

function swapped(text, swaps, file) {
  for (const [from, to] of swaps) {
    if (!text.includes(from)) throw new Error(`pmaster ${file} no longer has "${from}"; update adopt.mjs`);
    text = text.replace(from, to);
  }
  return text;
}

// pmx-ask for a project that keeps its docs its own way (ownDocs): it looks in those and names no wiki that is not there.
const ASK = ".claude/skills/pmx-ask/SKILL.md";
const ASK_OWN_DOCS = [
  ["Read `docs/wiki/index.md` for a question about the service (what it does, how, why, what is planned) and pick the pages and docs that fit it. Without that file, look for the project's own docs (`docs/`, `README.md`).",
    "Look in the project's own docs (`docs/`, `README.md`) for a question about the service (what it does, how, why, what is planned) and pick the ones that fit it."],
  ["wiki pages, then topic docs (`docs/topics/`, not moved to the wiki yet), then `product/PRODUCT.md`", "the project's own docs, then `product/PRODUCT.md`"],
  ["when a wiki page and the approved policy differ", "when another doc and the approved policy differ"],
];

// pmaster AGENTS.md as a block inside the project's AGENTS.md (P7): no Project Initialization, one level down, and
// the existing code above the reference (Q5). adopt-followup: it names what the project has (pmaster.yml; node commands
// when the root package.json is the app's) and leaves out rows of checks that are off there.
function agentsBlock(src, a, { appPackage = false, ownDocs = false } = {}) {
  const drop = ["Project Initialization", ...(a.design === "none" ? ["Design Synchronization"] : [])];
  // "docs/documents.md" is the name in a release before docs/pmaster/, whose adopt wrote no such file.
  const off = ["CODEOWNERS matches the guard", "| `docs/documents.md` lists every", ...(ownDocs ? ["| Read a doc's whole file", "| `docs/wiki/index.md` matches", "`.claude/skills/pmx-wiki/SKILL.md`"] : [])];
  let t = dropSections(read(src, "AGENTS.md"), drop).split("\n").filter((l) => !off.some((o) => l.includes(o))).join("\n");
  if (!t.includes(".github/workflows/ci.yml")) throw new Error('pmaster AGENTS.md no longer names ".github/workflows/ci.yml"; update adopt.mjs agentsBlock');
  t = t.replaceAll(".github/workflows/ci.yml", ".github/workflows/pmaster.yml");
  if (appPackage) t = t.replaceAll("`npm run check:docs`", "`node scripts/check-docs.mjs`");
  const swaps = [
    ["the matching implementation reference, then the existing code", "the existing code, then the implementation reference that points at it"],
    // Its docs are where it keeps them: the block names no wiki that is not there.
    ...(ownDocs ? [[/The service wiki, `docs\/wiki\/`, .*?`docs\/wiki\/index\.md` lists them all\./.exec(t)?.[0] ?? "The service wiki, `docs/wiki/`, …", "How things work now and why is in the project's own docs (`docs/`)."],
      ["the service wiki, `docs/wiki/`, and what its index lists", "the project's own docs (`docs/`, `README.md`)"]] : []),
    ["The reference is the source of conventions and code style.", "This project's reference points at the existing code. When the reference and the existing code differ, the existing code is right; fix the reference."],
  ];
  t = swapped(t, swaps, "AGENTS.md").replace(/^# .*$/m, "## pmaster rules").replace(/^## (?!pmaster rules$)/gm, "### ").trim();
  return `${MD_BEGIN}\n${t}\n${MD_END}\n`;
}

function claudeBlock(src) {
  const lines = read(src, "CLAUDE.md").split("\n").filter((l) => l.startsWith("- "));
  return `${MD_BEGIN}\n## pmaster (Claude Code)\n\n${lines.join("\n")}\n${MD_END}\n`;
}

const gitignoreBlock = (skills, raw) =>
  `${GI_BEGIN}\n/node_modules/\n.pmaster/\n${raw ? `${RAW_RULE}\n` : ""}.claude/skills/*\n${skills.map((s) => `!.claude/skills/${s}/`).join("\n")}\n.claude/settings.local.json\n${GI_END}\n`;

// Existing text + block, with only lines added. A missing final newline is added first (reported as newlineFix).
function appended(old, block, prefix = "") {
  if (old === null) return { data: prefix + block, newlineFix: false, created: true };
  const newlineFix = old !== "" && !old.endsWith("\n");
  return { data: `${prefix}${old}${newlineFix ? "\n" : ""}${old === "" ? "" : "\n"}${block}`, newlineFix, created: false };
}

const L = (lang, ko, en) => (lang === "ko" ? ko : en);

// The folders of the Next.js apps below the root.
const nextFolders = (target) => sortStr(nextApps(target, tracked(target)).filter((x) => x.routes.length && x.dir !== ".").map((x) => x.dir));

// The folders pmaster.yml runs npm ci in after the one at the root. With a list of apps, theirs. Older answers have none:
// frontend/ when it is there; without it and without a root package.json of the app's own (appPackage), each Next.js app
// where it is. Every other case stays as it was, since an update plans this file again for projects connected before.
function installFolders(target, a, appPackage) {
  if (a.apps) return npmFolders(target, a);
  if (a.frontend === "none") return [];
  if (has(target, "frontend/package.json")) return ["frontend"];
  return a.frontend === "nextjs" && !appPackage ? nextFolders(target) : [];
}
const installLine = (dir) =>`(cd ${/^\w[\w./-]*$/.test(dir) ? dir : `'${dir.replaceAll("'", "'\\''")}'`} && npm ci)`;

// What is in docs/pmaster/ now, hidden files (.DS_Store) aside.
export function usageFolderFiles(root) {
  const dir = path.join(root, USAGE_DIR);
  if (!lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()) return [];
  return sortStr(readdirSync(dir).filter((f) => !f.startsWith("."))).map((f) => `${USAGE_DIR}/${f}`);
}

// Differences from the pmaster baseline that a script can find (P10). The skill adds reference differences later.
export function differences(target, a, src = PMASTER) {
  const files = tracked(target);
  const lang = a.docsLanguage;
  const out = [];
  const agents = has(target, "AGENTS.md") ? new Set(read(target, "AGENTS.md").split("\n").map((l) => l.trim()).filter((l) => l.length > 3)) : new Set();
  const dup = has(target, "CLAUDE.md") ? read(target, "CLAUDE.md").split("\n").filter((l) => l.trim().length > 3 && agents.has(l.trim())).length : 0;
  if (dup) out.push(L(lang, `\`CLAUDE.md\`의 ${dup}줄이 \`AGENTS.md\`와 같다(연결 뒤 \`@AGENTS.md\`로 두 번 읽힘).`, `${dup} lines of \`CLAUDE.md\` repeat \`AGENTS.md\` (read twice once \`@AGENTS.md\` is added).`));
  const uncounted = files.filter((f) => /\.(spec|test)\.[cm]?[jt]sx?$/.test(f) && !isTestFile(f));
  if (uncounted.length) out.push(L(lang, `테스트 수 비교에 들어가지 않는 테스트 파일 ${uncounted.length}개(예: \`${uncounted[0]}\`).`, `${uncounted.length} test files are outside the test-count comparison (e.g. \`${uncounted[0]}\`).`));
  const prot = files.filter((f) => isProtectedRel(f, { adopted: true }));
  if (prot.length) out.push(L(lang, `보호 경로가 되는 기존 파일 ${prot.length}개(agent가 고치지 못함): ${prot.map((f) => `\`${f}\``).join(", ")}.`, `${prot.length} existing files become protected paths (the agent cannot edit them): ${prot.map((f) => `\`${f}\``).join(", ")}.`));
  if (!has(target, ".editorconfig")) out.push(L(lang, "`.editorconfig`가 없다(pmaster에는 있음).", "No `.editorconfig` (pmaster has one)."));
  else if (read(target, ".editorconfig") !== read(src, ".editorconfig")) out.push(L(lang, "`.editorconfig`가 pmaster와 다르다.", "`.editorconfig` differs from pmaster's."));
  if (hasBackendPackage(a) && !files.some((f) => /(^|\/)src\/test\/kotlin\/(.+\/)?architecture\//.test(f))) out.push(L(lang, "아키텍처 테스트(`src/test/kotlin/**/architecture/`)가 없다.", "No architecture tests (`src/test/kotlin/**/architecture/`)."));
  if (a.frontend !== "none" && !files.some((f) => /(^|\/)eslint\.rules\.[cm]?[jt]s$/.test(f))) out.push(L(lang, "프론트 eslint 경계 규칙(`eslint.rules.*`)이 없다.", "No frontend eslint boundary rules (`eslint.rules.*`)."));
  if (hasBackendPackage(a)) {
    const screens = (a.apps?.filter((x) => x.roles.includes("screen")).map((x) => x.path) ?? ["frontend"]).filter((d) => has(target, path.posix.join(d, "package.json")));
    if (screens.some((d) => !packageOf(target, d).scripts["check:api"])) out.push(L(lang, "API 계약 검사(`check:api`, OpenAPI → 프론트 타입)가 없다.", "No API contract check (`check:api`, OpenAPI -> frontend types)."));
  }
  if (files.some((f) => /(^|\/)Dockerfile$/.test(f))) {
    const di = has(target, ".dockerignore") ? read(target, ".dockerignore").split("\n").map((l) => l.trim()) : [];
    const miss = ["node_modules", ".claude", ".pmaster"].filter((d) => !di.some((l) => l.replace(/^\/|\/$/g, "") === d || l === `**/${d}`));
    if (miss.length) out.push(L(lang, `루트 \`.dockerignore\`가 ${miss.map((d) => `\`${d}\``).join("·")}를 막지 않아, 루트를 build context로 쓰면 함께 보내진다.`, `The root \`.dockerignore\` does not exclude ${miss.map((d) => `\`${d}\``).join(", ")}; a build with the root as context sends them.`));
  }
  const hooksDir = path.join(target, ".git", "hooks");
  const hooks = existsSync(hooksDir) ? readdirSync(hooksDir).filter((f) => !f.endsWith(".sample")) : [];
  if (hooks.length) out.push(L(lang, `\`.git/hooks\`의 기존 hook(${sortStr(hooks).join(", ")})은 \`core.hooksPath\`를 켜면 돌지 않는다.`, `Existing hooks in \`.git/hooks\` (${sortStr(hooks).join(", ")}) stop running once \`core.hooksPath\` is set.`));
  if (!a.apps && a.frontend !== "none" && !has(target, "package.json") && !installFolders(target, a, false).length) out.push(L(lang, "`pmaster.yml`은 프론트가 `frontend/`에 있다고 본다. 위치가 다르면 고쳐야 한다.", "`pmaster.yml` assumes the frontend is in `frontend/`; adjust it."));
  out.push(L(lang, "기존 코드에서 만든 레퍼런스와 pmaster 레퍼런스의 차이: 레퍼런스를 쓸 때 더한다.", "Differences between the reference made from the existing code and pmaster's: added when the reference is written."));
  return out;
}

// The files adopt writes for these answers (a Map, path -> { data, mode }) and its notes. `docs: false` leaves out the
// project's own planning files (PLAN.md, TASKS.md, product/PRODUCT.md, product/GLOSSARY.md), which pmx-update never touches.
export function adoptFiles(a, target, src = PMASTER, { appPackage, ownDocs, docs = true }) {
  const skills = skillsFor(a);
  const notes = [];
  const files = new Map();
  const text = (s) => ({ data: Buffer.from(s), mode: 0o644 });
  const fixed = [".claude/agents/judge.md", ".claude/agents/pmx-ask.md", ".claude/settings.json", ...CODEX_FILES, "THIRD_PARTY_NOTICES.md", "package-lock.json", "workflow.schema.json", "docs/configuration.md", // the last one: a release before docs/pmaster/
    "product/AGENTS.md", "product/CLAUDE.md", "product/features/.gitkeep", ...expertsFor(a)];
  for (const [f, mode] of trackedFiles(src)) {
    if (PMASTER_ONLY.some((re) => re.test(f))) continue;
    const usage = usageDoc(f, a.docsLanguage);
    if (usage) files.set(usage, text(usageText(read(src, f))));
    if (!(fixed.includes(f) || skills.some((s) => under(f, `.claude/skills/${s}`)) || under(f, ".githooks") || under(f, "scripts"))) continue;
    if (f === NOTICES && has(target, f) && docs) continue;
    files.set(f, { data: readFileSync(path.join(src, f)), mode });
    if (f === ASK && ownDocs) files.set(f, text(swapped(read(src, f), ASK_OWN_DOCS, f)));
  }
  for (const [rel, f] of templateFiles(a, src)) files.set(rel, f);
  files.set("package.json", text(rootPackage(read(src, "package.json"))));
  // adopt-root-package: the app's own root package.json (and lock) stay as they are; pmaster's checks need no package.
  if (appPackage) {
    files.delete("package.json");
    files.delete("package-lock.json");
    if (!a.checks?.length && !a.apps?.length) notes.push("the root package.json is the app's: adopt does not read its test commands. Write them in checks of the answers (see --print-answers), or verify runs only pmaster's own checks.");
    if (!has(target, "package-lock.json")) notes.push("the root package.json has no package-lock.json: .github/workflows/pmaster.yml runs npm ci, which fails without it. Commit a package-lock.json or change that step.");
    notes.push("the root package.json is the app's, so it has no check:docs or docs:index script: run node scripts/check-docs.mjs and node scripts/lib/docs-index.mjs. Its scripts are not protected paths; a change to them is seen only in review.");
  }
  files.set("SKILLS.md", text(skillsTable(read(src, "SKILLS.md"), skills)));
  files.set("product/README.md", text(read(src, "product/README.md").split("\n").filter((l) => !l.includes("examples/")).join("\n")));
  files.set("workflow.config.json", text(workflowConfig(a)));
  files.set("pmx-init.answers.json", text(json(savedAnswers(a))));
  const isOwnFile = (f) => has(target, f) && realpathSync(path.join(target, f)) === path.join(realpathSync(target), f); // not a link
  const nvmrc = (a.apps?.map((x) => x.path) ?? ["frontend"]).map((d) => path.posix.join(d, ".nvmrc")).find(isOwnFile);
  files.set(".nvmrc", { data: readFileSync(nvmrc ? path.join(target, nvmrc) : path.join(src, ".nvmrc")), mode: 0o644 });
  // The lines of the lint rules and the architecture tests: with the list also by role, wherever the app is.
  const listed = a.apps ? { frontend: a.frontend !== "none", backend: hasBackendPackage(a) } : {};
  files.set(".github/CODEOWNERS", text(codeownersText(a.githubOwner, (area) => has(target, area) || listed[area] === true, { adopted: true })));

  // With the list, Java is for its Spring Boot apps and for the checks that need it, and npm ci for its npm apps.
  const javaFolders = a.apps ? [...a.apps.filter((x) => x.stack === "spring-boot").map((x) => x.path), ...(a.checks ?? []).filter((c) => c.needs?.includes("java")).map((c) => c.cwd)]
    : hasBackendPackage(a) ? ["backend"] : [];
  const folders = installFolders(target, a, appPackage);
  let java = "25";
  if (javaFolders.length) {
    const versions = javaFolders.map((d) => backendGradleVersions(target, d).values.Java).filter(Boolean);
    if (versions.length) java = String(Math.max(...versions));
    else notes.push("Java version not found in the Gradle build files: .github/workflows/pmaster.yml uses 25. Check it.");
  }
  let ci = stripCiMarkers(read(src, ".github/workflows/ci.yml"), a.apps ? { backend: javaFolders.length ? "spring-boot" : "none", frontend: folders.length ? "npm" : "none" } : a);
  for (const [from, to] of [[/^name: Verify Project$/m, "name: pmaster"], [/java-version: "25"/g, `java-version: "${java}"`]]) {
    if (from.source.startsWith("java") && !javaFolders.length) continue;
    if (ci.search(from) < 0) throw new Error(`pmaster ci.yml no longer matches ${from}; update adopt.mjs`);
    ci = ci.replace(from, to);
  }
  // The frontend/ line becomes one line per folder to install: none for an app at the top, which the root npm ci
  // installs. Without the list, a frontend that is in no folder known here keeps the line, and differences() says to adjust it.
  if (appPackage || folders.length) {
    ci = ci.split("\n").flatMap((l) => {
      const indent = /^(\s*)\(cd frontend && npm ci\)\s*$/.exec(l)?.[1];
      return indent === undefined ? [l] : folders.map((d) => indent + installLine(d));
    }).join("\n");
  }
  for (const d of a.apps ? folders : a.frontend === "nextjs" ? nextFolders(target) : []) {
    const installed = folders.includes(d), lock = has(target, `${d}/package-lock.json`);
    if (installed && !lock && d !== "frontend") notes.push(`${d} has no package-lock.json: .github/workflows/pmaster.yml runs npm ci there, which fails without it. Commit one or change that step.`);
    // Below the app's own root package.json, an app without a lock of its own is one of its workspaces.
    if (!installed && (lock || !appPackage)) notes.push(`.github/workflows/pmaster.yml does not install ${d}. If its checks should run, a person adds ${installLine(d)} after npm ci there; run it before scripts/verify too.`);
  }
  files.set(".github/workflows/pmaster.yml", text(ci));

  if (docs) {
    const stacks = (role) => a.apps?.filter((x) => x.roles.includes(role)).map((x) => `${x.stack} (\`${x.path}\`)`).join(", ");
    const vars = {
      name: a.name, backend: stacks("server") || a.backend, frontend: stacks("screen") || a.frontend, design: a.design, infra: a.infra, gitMode: gitModeText(a), docsLanguage: a.docsLanguage,
      checks: (a.checks ?? []).map((c) => `- \`${c.name}\`: \`cd ${c.cwd} && ${c.command}\` (${c.paths.map((p) => `\`${p}\``).join(", ")})`).join("\n")
        || (a.checks ? L(a.docsLanguage, "- 없음(앱을 보는 검사가 없음)", "- none (nothing checks the apps)") : L(a.docsLanguage, "- 없음(기본 검사)", "- none (default checks)")),
      localRun: ["docker-compose.yml", "docker-compose.yaml", "compose.yml", "compose.yaml"].some((f) => has(target, f))
        ? L(a.docsLanguage, "- `docker compose up -d --build` (확인 필요: README·CLAUDE.md의 실제 절차로 고친다)", "- `docker compose up -d --build` (to confirm: replace with the real steps from README or CLAUDE.md)")
        : L(a.docsLanguage, "- (확인 필요)", "- (to confirm)"),
      differences: differences(target, a, src).map((d) => `- ${d}`).join("\n"),
    };
    files.set("PLAN.md", text(fill(read(DOCS, path.join(a.docsLanguage, "adopt-PLAN.md")), vars, {})));
    files.set("TASKS.md", text(fill(read(DOCS, path.join(a.docsLanguage, "adopt-TASKS.md")), vars, { wiki: !ownDocs })));
    files.set("product/PRODUCT.md", text(fill(read(DOCS, path.join(a.docsLanguage, "PRODUCT.md")), vars, {})));
    files.set("product/GLOSSARY.md", text(fill(read(DOCS, path.join(a.docsLanguage, "GLOSSARY.md")), vars, {})));
    files.differences = vars.differences;
  }
  // docs-guard: the wiki, topic docs, decision records and their index, only when the project has none of its own. Its own docs
  // stay as they are and are not checked or guarded until it opts in (npm run docs:index writes the marked index).
  if (ownDocs) notes.push(`the project has its own docs/adr, docs/topics, docs/wiki or docs/index.md: docs-guard files were not added, and its docs are not checked. To opt in, rename an index of its own, give its wiki pages, topic docs and decision records pmaster's front matter (docs/wiki/README.md and docs/adr/README.md in pmaster) and run ${appPackage ? "node scripts/lib/docs-index.mjs" : "npm run docs:index"}.`);
  else {
    for (const f of ["docs/wiki/README.md", "docs/topics/README.md", "docs/adr/README.md"]) files.set(f, { data: readFileSync(path.join(src, f)), mode: 0o644 });
    const paths = [...placeFiles(target), ...files.keys()];
    if (docs) files.set(INDEX, text(indexText(null, a.docsLanguage, [], paths, designFolder(null, paths, Boolean(a.apps?.length)))));
  }
  return { files, notes };
}

// The pmaster blocks adopt puts in AGENTS.md, CLAUDE.md, .gitignore and THIRD_PARTY_NOTICES.md.
export const adoptBlocks = (src, a, flags) => ({ "AGENTS.md": agentsBlock(src, a, flags), "CLAUDE.md": claudeBlock(src), ".gitignore": gitignoreBlock(skillsFor(a), !flags.ownDocs && !flags.ownRaw), [NOTICES]: `${MD_BEGIN}\n${read(src, NOTICES).trim()}\n${MD_END}\n` });
export const BLOCK_MARKS = { "AGENTS.md": [MD_BEGIN, MD_END], "CLAUDE.md": [MD_BEGIN, MD_END], [NOTICES]: [MD_BEGIN, MD_END], ".gitignore": [GI_BEGIN, GI_END] };

// answers (normalized, adopt) -> { create, append, skip, refuse, notes, differences }. Pure apart from reading.
export function adoptPlan(a, target, src = PMASTER) {
  const skills = skillsFor(a);
  const appPackage = has(target, "package.json");
  const ownDocs = ["docs/topics", "docs/adr", "docs/INDEX.md"].some((d) => has(target, d)) || ownWiki(target) || Boolean(indexBlocker(target));
  const { files, notes } = adoptFiles(a, target, src, { appPackage, ownDocs });
  const vars = { differences: files.differences };
  const create = new Map(), skip = [], refuse = [];
  // P6 ②: hooks and the chosen skills are whole folders; anything already there would run or mix in.
  const taken = [".githooks", ...skills.map((s) => `.claude/skills/${s}`)].filter((d) => has(target, d));
  for (const d of taken) refuse.push(`${d}/ already exists; pmaster needs its own ${d}/. Move or rename it first.`);
  // scripts/verify would fail on such an app from its first run.
  refuse.push(...listedApps(a).map((app) => brokenApp(target, app, { ownChecks: Boolean(a.checks) })).filter(Boolean));
  const own = ownTemplates(target);
  for (const rel of own) { files.delete(rel); skip.push(rel); }
  for (const rel of sortStr(files.keys())) {
    const link = linkOnPath(target, rel);
    if (link) refuse.push(`${link} is a symlink; adopt does not write through links. Replace it with a file or folder first.`);
    else if (taken.some((d) => under(rel, d))) continue;
    else if (!has(target, rel)) create.set(rel, files.get(rel));
    else if (KEEP_EXISTING.some((re) => re.test(rel))) skip.push(rel);
    else refuse.push(`${rel} already exists; pmaster needs its own copy there. Move or rename the project's file first.`);
  }
  const blocked = new Set([...files.keys(), RECORD].map((rel) => fileOnPath(target, rel)).filter((f) => f && !taken.includes(f)));
  for (const f of blocked) refuse.push(`${f} is a file, not a folder, and pmaster puts files in ${f}/. Move or rename it first.`);
  // docs/pmaster/ is pmaster's whole folder: a file of the project's own under another name would mix in too.
  for (const rel of usageFolderFiles(target)) if (!files.has(rel)) refuse.push(`${rel} already exists; pmaster keeps its usage docs in ${USAGE_DIR}/. Move the project's file out of it first.`);
  // GitHub also reads CODEOWNERS at the root and in docs/.
  const otherOwners = ["CODEOWNERS", "docs/CODEOWNERS"].filter((f) => has(target, f));
  if (otherOwners.length && create.has(".github/CODEOWNERS")) { create.delete(".github/CODEOWNERS"); skip.push(".github/CODEOWNERS"); notes.push(`the project keeps its own ${otherOwners.join(", ")}; add the protected paths to it by hand.`); }

  // The AI reads the glossary in one place only: tell the person about one kept somewhere else.
  const glossaries = sortStr(git(target, ["ls-files", "-co", "--exclude-standard", "-z"]).stdout.split("\0").filter((f) => /(^|\/)(glossary|용어집|术语表)\.mdx?$/i.test(f.normalize("NFC"))));
  if (create.has("product/GLOSSARY.md") && glossaries.length) notes.push(`the project keeps its own ${glossaries.map((f) => JSON.stringify(f)).join(", ")}: it stays as it is, and the AI reads only product/GLOSSARY.md. Move its words there by hand.`);

  const append = new Map();
  const keepsRaw = ownRaw(target);
  if (keepsRaw && !ownDocs) notes.push(OWN_RAW_NOTE);
  const blocks = adoptBlocks(src, a, { appPackage, ownDocs, ownRaw: keepsRaw });
  for (const rel of [...APPEND, ...(has(target, NOTICES) ? [NOTICES] : [])]) {
    const link = linkOnPath(target, rel);
    if (link) { refuse.push(`${link} is a symlink; adopt does not write through links (for example CLAUDE.md -> AGENTS.md). Replace it with a file first.`); continue; }
    const old = has(target, rel) ? read(target, rel) : null;
    if (old !== null && (old.includes(MD_BEGIN) || old.includes(GI_BEGIN))) { refuse.push(`${rel} already has a pmaster block.`); continue; }
    const prefix = rel === "CLAUDE.md" && !(old ?? "").split("\n").some((l) => l.trim() === "@AGENTS.md") ? "@AGENTS.md\n\n" : "";
    const r = appended(old, blocks[rel], prefix);
    append.set(rel, { ...r, mode: r.created ? 0o644 : null, added: r.data.split("\n").length - (old === null ? 1 : old.split("\n").length) });
  }
  // pmx-update's record: the files and blocks written now (added with git add -f, since .pmaster/ is ignored).
  const install = { appPackage, ownDocs, skipped: sortStr(skip.filter((f) => !own.includes(f))) }; // own templates are looked up again at each update
  create.set(RECORD, { data: Buffer.from(recordText(sourceInfo(src), create, Object.fromEntries([...append.keys()].map((f) => [f, blocks[f].replace(/\n$/, "")])), install)), mode: 0o644 });
  // An ignore rule on a path adopt writes would leave it unstaged: refuse now instead of after writing (P14).
  const toWrite = [...create.keys(), ...append.keys()].filter((f) => f !== RECORD);
  if (toWrite.length) {
    const ign = spawnSync("git", ["check-ignore", "--no-index", "--stdin", "-z"], { cwd: target, input: toWrite.join("\0") + "\0", encoding: "utf8" });
    for (const f of ign.stdout.split("\0").filter(Boolean)) refuse.push(`${f} is ignored by the project's ignore rules (git check-ignore -v ${f}); it could not be committed. Change the rule first.`);
  }
  // fewer-interventions F6: scripts/land refuses untracked files, and the guard keeps the agent out of .git/info/.
  if (appPackage) skip.push(...["package.json", "package-lock.json"].filter((f) => has(target, f)));
  const untracked = untrackedPaths(target);
  return { create, append, skip: sortStr(skip), refuse: sortStr(refuse), notes, differences: vars.differences, untracked, target };
}

export function previewText(a, plan, notes) {
  const out = ["pmx-init --adopt: preview (nothing written)", "", "Answers:", json(savedAnswers(a)).trimEnd(), ""];
  out.push(`Create (${plan.create.size}):`, ...[...plan.create.keys()].map((f) => `  + ${f}`), "");
  out.push("Append (lines added only):", ...[...plan.append].map(([f, r]) => `  ~ ${f}${r.created ? " (new file)" : ` +${r.added} lines`}${r.newlineFix ? ", adds the missing final newline first" : ""}`), "");
  if (plan.skip.length) out.push("Skip (the project's own file is kept):", ...plan.skip.map((f) => `  = ${f}`), "");
  out.push("Differences from pmaster (written to PLAN.md):", plan.differences, "");
  if (plan.untracked?.length) out.push("Untracked (scripts/land refuses a working tree with these; the agent may not hide them):", ...plan.untracked.map((f) => `  ? ${f}`),
    "  If they are local-only and never committed, a person runs once after connecting:", ...excludeHint(plan.target, plan.untracked, { absolute: false }).slice(1), "");
  const all = [...notes, ...plan.notes];
  if (all.length) out.push("To check:", ...all.map((n) => `  ! ${n}`), "");
  if (plan.refuse.length) out.push("Refused (nothing will be written):", ...plan.refuse.map((r) => `  x ${r}`), "");
  return out.join("\n");
}

// --yes: new branch, write, stage exactly the written files. Returns { branch, written } or throws.
export function applyAdopt(target, plan) {
  const g = (...args) => execFileSync("git", args, { cwd: target, encoding: "utf8", stdio: "pipe", env: { ...process.env, GIT_LITERAL_PATHSPECS: "1" } });
  const branch = g("branch", "--show-current").trim();
  g("switch", "-q", "-c", BRANCH);
  const written = [];
  for (const [rel, { data, mode }] of [...plan.create, ...plan.append]) {
    const p = path.join(target, rel);
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, data);
    if (mode !== null) chmodSync(p, mode); // an existing file keeps its mode
    written.push(rel);
  }
  g("add", "--", ...written.filter((f) => f !== RECORD));
  if (written.includes(RECORD)) g("add", "-f", "--", RECORD);
  const staged = new Set(g("diff", "--cached", "--name-only", "-z").split("\0").filter(Boolean));
  const missing = written.filter((f) => !staged.has(f));
  const extra = [...staged].filter((f) => !written.includes(f));
  if (missing.length || extra.length) {
    throw new Error(`the staged files differ from the written ones (missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"}). An ignore rule may hide a file. Undo: ${undoText(branch)}`);
  }
  return { branch, written: sortStr(written) };
}

export const undoText = (branch) => `git reset --hard && git switch ${branch} && git branch -D ${BRANCH}` +
  " (then, if they were made, remove node_modules/ and .pmaster/ at the root yourself)";

// Call it before writing: pmaster's own root package.json would be taken for the app's.
export function nextText(target, a, branch) {
  return [
    `Written on branch ${BRANCH} and staged; nothing is committed.`,
    "Next:",
    "  1. Review: git diff --cached --stat, then commit after approval: git commit -m \"chore: pmx-adopt\"",
    "  2. A person turns on the hooks (the guard blocks the agent from it): ! git config core.hooksPath .githooks",
    `  3. ${["npm ci", ...installFolders(target, a, has(target, "package.json")).map(installLine), "scripts/verify --all"].join(" && ")}`,
    "  4. Branch protection is not changed by adopt. Once this is merged into main, a person sets it in a terminal (a rule of their own stays; a project that is not on GitHub is put there first): scripts/pmx-config github",
    `Undo: ${undoText(branch)}`,
  ].join("\n");
}

// To check in answers a person edited: the apps they leave out, what their list does not settle and the apps nothing
// checks. Older answers have no list.
function editedNotes(target, a) {
  if (!a.apps) return [];
  const { apps: found, notes: open } = findApps(target, tracked(target), a.apps);
  const left = found.filter((x) => !a.apps.some((y) => y.path === x.path)).map((x) => JSON.stringify(x.path));
  const notes = left.length ? [`${left.join(", ")}: found, but not in apps of the answers. No check, review or skill will know it; add it unless that is what you want.`] : [];
  return [...notes, ...open, ...appNotes({ root: target, config: JSON.parse(workflowConfig(a)) })];
}

// The --adopt command. Returns the exit code.
export function adoptMain({ adopt, answers: answersFile, yes, printAnswers }, log = console.log, err = console.error) {
  const target = path.resolve(adopt);
  const refused = checkTarget(target);
  if (refused.length) { err(`pmx-init --adopt: refused, nothing written:\n  ${refused.join("\n  ")}`); return 2; }
  const draft = analyze(target);
  if (printAnswers) {
    log(json(draft.answers).trimEnd());
    if (draft.notes.length) err(["To check:", ...draft.notes.map((n) => `  ! ${n}`)].join("\n")); // stdout stays the answers file
    return 0;
  }
  let raw = draft.answers;
  if (answersFile) {
    try { raw = JSON.parse(readFileSync(answersFile, "utf8")); } catch (e) { err(`pmx-init --adopt: ${answersFile}: ${e.message}`); return 2; }
  }
  const { answers, errors } = normalize(raw, { adopt: true });
  if (errors.length) { err(`pmx-init --adopt: answers are not valid:\n  ${errors.join("\n  ")}\n(see the draft with --print-answers)`); return 2; }
  const plan = adoptPlan(answers, target);
  const warn = branchWarning(target);
  log(previewText(answers, plan, [...(answersFile ? editedNotes(target, answers) : draft.notes), ...(warn ? [warn] : [])]));
  if (plan.refuse.length) return 2;
  if (!yes) { log("Nothing written. Check the lists above, then run again with --yes to write."); return 0; }
  const branch = git(target, ["branch", "--show-current"]).stdout.trim();
  const next = nextText(target, answers, branch);
  try {
    applyAdopt(target, plan);
  } catch (e) {
    err(`pmx-init --adopt: failed after starting to write: ${e.message.split("\n")[0]}\nUndo: ${undoText(branch)}`);
    return 1;
  }
  log(next);
  return 0;
}
