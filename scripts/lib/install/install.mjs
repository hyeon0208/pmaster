// pmx-init installer: answers -> the files of a new project (pure), then writing them and the first commit.
// Kept apart from the wizard so pmx-adopt can reuse planFiles. Sources are the pmaster files git tracks, read from the
// working tree; modes come from the git index so the result does not depend on the local file system.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { appsOf, designFolder, isListed, readConfig } from "../apps.mjs";
import { prTemplate } from "../pr-body.mjs";
import { INDEX, indexText } from "../docs-index.mjs";
import { requirePerson, withLevel } from "../git-config.mjs";
import { codeownersText } from "../guard.mjs";
import { HASH_PREFIX, OFFICIAL_SOURCE, RECORD, recordedSource, releases } from "../update/notice.mjs";
import { dbName, defaultPackage, gitBlock } from "./answers.mjs";
import { placeIn, SERVER_SOURCES, wordedFor } from "./structure.mjs";

export const PMASTER = path.resolve(import.meta.dirname, "..", "..", "..");
export const DOCS = path.join(import.meta.dirname, "docs");

const REQUIRED_SKILLS = ["pmx-run", "verify", "pmx-correct", "pmx-plan", "pmx-interview", "pmx-grill", "pmx-restate", "pmx-fit", "pmx-tdd", "pmx-review", "pmx-architecture", "pmx-auto", "pmx-status", "pmx-ask", "pmx-wiki", "pmx-update"];
// pmaster-only parts: they need the whole pmaster clone (templates/, every stack), so a new project never gets them.
export const PMASTER_ONLY = [/^docs\/adr\/\d{4}-/, /^scripts\/test\//, /^scripts\/lib\/install\//, /^scripts\/check-private\.mjs$/, /^scripts\/eval-skills$/];

// Where the usage docs were until they got a folder of their own (docs/adr/0061): an update takes them away there.
export const OLD_USAGE = /^docs\/(configuration|how-it-works|documents)(\.[a-z]+)?\.md$/;

// What Codex reads in a project (docs/adr/0067).
export const CODEX_HOOKS = ".codex/hooks.json";
export const CODEX_FILES = [CODEX_HOOKS, ".codex/agents/judge.toml", ".agents/skills/pmx-run/SKILL.md"];

// pmx-update (T-018): the files pmaster owns in a project, recorded with their hash and replaced on update when the
// project has not changed them. The rest is the project's: product/, PLAN.md, TASKS.md, README, docs/wiki/index.md, its
// own wiki pages, topics and decisions, reference code (never overwritten in an existing project), app code, the answers,
// workflow.config.json (merged, not replaced), .gitignore outside its pmaster block (a whole-file swap could drop a
// project's .env rule) and .nvmrc.
export const OWNED = [/^scripts\//, /^\.githooks\//, /^\.claude\/(skills|agents)\//, /^\.claude\/settings\.json$/, /^\.codex\/(hooks\.json|agents\/judge\.toml)$/, /^\.agents\/skills\/pmx-run\//, /^workflow\.schema\.json$/, /^SKILLS\.md$/,
  /^\.github\/workflows\/(ci|pmaster)\.yml$/, /^\.github\/CODEOWNERS$/, /^docs\/pmaster\/[^/]+\.md$/, OLD_USAGE,
  /^docs\/(wiki|topics|adr)\/README\.md$/, /^docs\/experts\//, /^product\/(README|AGENTS|CLAUDE)\.md$/, /^(frontend\/)?design\/(AGENTS|CLAUDE)\.md$/, /^\.editorconfig$/,
  /^THIRD_PARTY_NOTICES\.md$/, /^\.github\/(pull_request_template|release_template|ISSUE_TEMPLATE\/(bug|feature))\.md$/, /^package(-lock)?\.json$/, /^(AGENTS|CLAUDE)\.md$/];
export const owned = (rel) => OWNED.some((re) => re.test(rel));
export const sha256 = (data) => createHash("sha256").update(data).digest("hex");

// The release a pmaster checkout is at: the newest release tag at or before HEAD (null in a clone without tags), the
// commit, and where it came from (an https origin without credentials, else the official repository). No clock, no
// local paths, no secrets: the record is committed.
export function sourceInfo(src = PMASTER) {
  const g = (...args) => spawnSync("git", args, { cwd: src, encoding: "utf8" }).stdout.trim();
  const origin = g("remote", "get-url", "origin");
  return {
    version: releases(g("tag", "--merged", "HEAD", "-l", "v*").split("\n").filter(Boolean)).at(-1) ?? null,
    commit: g("rev-parse", "HEAD") || null,
    source: recordedSource(origin) ?? OFFICIAL_SOURCE, // never a token from the origin
  };
}

// .pmaster/installed.json: the release and the hash of each pmaster file (and pmaster block, from its begin marker to
// the end of its end marker) as written.
// `install`: what adopt decided for this project (appPackage, ownDocs, and `skipped`: pmaster paths it left to the
// project's own files), so pmx-update plans the same set instead of guessing.
export function recordText(info, files, blocks = {}, install = undefined) {
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)));
  const hash = (data) => `${HASH_PREFIX}${sha256(data)}`;
  const fileHashes = {};
  for (const [rel, { data }] of files) if (owned(rel)) fileHashes[rel] = hash(data);
  const blockHashes = Object.fromEntries(Object.entries(blocks).map(([f, b]) => [f, hash(b)]));
  return json({ version: info.version, commit: info.commit, source: info.source, files: sorted(fileHashes), blocks: sorted(blockHashes), ...(install ? { install } : {}) });
}

export function skillsFor(a) {
  const s = [...REQUIRED_SKILLS];
  if (a.design === "ai") s.push("design-sync");
  if (a.backend !== "none") s.push("be-feat");
  if (a.frontend !== "none") s.push("fe-feat");
  if (a.infra !== "none") s.push("infra-check");
  return s;
}

// A backend in a package of its own. With backend "nextjs" the server code is inside the Next.js app, so the project
// needs no Java in CI, no Kotlin architecture tests and no API contract between two packages.
export const hasBackendPackage = (a) => a.backend !== "none" && a.backend !== "nextjs";

// The expert guides a project gets: its areas', and those every project needs (docs/experts/).
export function expertsFor(a) {
  const e = ["planner", "qa", "security"];
  if (a.design === "ai") e.push("designer");
  for (const area of ["backend", "frontend", "infra"]) if (a[area] !== "none") e.push(area);
  return e.map((n) => `docs/experts/${n}.md`);
}

// writing-templates: the pull request, issue and release templates in the project's docs language (.github/).
export const TEMPLATES = { pr: [".github/pull_request_template.md"], issue: [".github/ISSUE_TEMPLATE/bug.md", ".github/ISSUE_TEMPLATE/feature.md"], release: [".github/release_template.md"] };
// None for a release from before there were templates: an update plans that old tree with this code.
export function templateFiles(a, src) {
  const dir = path.join(src, "scripts/lib/install/github", a.docsLanguage);
  return existsSync(dir) ? Object.values(TEMPLATES).flat().map((rel) => [rel, { data: readFileSync(path.join(dir, rel.slice(".github/".length))), mode: 0o644 }]) : [];
}

// The template paths to leave out because the project has its own of that kind: where GitHub looks for one, in any case.
// A kind pmaster installed before (in recorded) is pmaster's and stays managed.
export function ownTemplates(project, recorded = {}) {
  const inDir = (dir, re) => { try { return readdirSync(path.join(project, dir)).some((n) => re.test(n)); } catch { return false; } };
  const own = {
    pr: prTemplate(project) !== null,
    issue: [".", "docs", ".github"].some((d) => inDir(d, /^issue_template(\.md)?$/i)),
    release: inDir(".github", /^release_template\.md$/i),
  };
  return Object.entries(TEMPLATES).filter(([kind, files]) => own[kind] && !files.some((f) => recorded[f])).flatMap(([, files]) => files);
}

// The part of a text from its begin marker to the end of its end marker, or null.
export function between(text, [begin, end]) {
  const i = text.indexOf(begin), j = text.indexOf(end, i);
  return i < 0 || j < 0 ? null : text.slice(i, j + end.length);
}

// The pmaster block of a pmx-init project's .gitignore (T-035): only the skill rules, the local settings and
// the wiki's originals, so a new skill's line comes with an update and no other rule of the file moves. Adopted projects' block is in adopt.mjs.
export const IGNORE_MARKS = ["# pmaster:begin", "# pmaster:end"];
const SKILLS_RULE = ".claude/skills/*";
const LOCAL_SETTINGS = ".claude/settings.local.json";
// The originals of documents filed into the wiki (pmx-wiki) stay out of git.
export const RAW_RULE = "/docs/raw/";
const RAW_NOTE = "# Documents people gave to file in the wiki (pmx-wiki): the originals stay out of git.";
export const initIgnoreBlock = (skills, { raw = true } = {}) => [IGNORE_MARKS[0], ...(raw ? [RAW_RULE] : []), SKILLS_RULE, ...skills.map((s) => `!.claude/skills/${s}/`), LOCAL_SETTINGS, IGNORE_MARKS[1]].join("\n");

// The project keeps files of its own in git in docs/raw/: with the rule, new ones there would drop out of commits without
// a word, so it gets none. One that has the rule keeps it: an original committed by force must not uncover the others.
export function ownRaw(project) {
  const rules = existsSync(path.join(project, ".gitignore")) ? readFileSync(path.join(project, ".gitignore"), "utf8").split(/\r?\n/) : [];
  return !rules.includes(RAW_RULE) && spawnSync("git", ["ls-files", "--", "docs/raw"], { cwd: project, encoding: "utf8" }).stdout.trim() !== "";
}
export const OWN_RAW_NOTE = "docs/raw/ has files of the project in git, so pmaster does not ignore it. pmx-wiki keeps no copy of a document there; to have it do so, move those files, commit, and add /docs/raw/ to .gitignore.";

// The text with the block where its skills rule was and without the lines the block now holds (exact lines only; every
// other line stays in its order). null when there is no skills rule to put it at, or a marker is already there.
export function withIgnoreBlock(text, block, skills) {
  const ours = new Set([RAW_RULE, RAW_NOTE, SKILLS_RULE, LOCAL_SETTINGS, "# Claude Code: only the required skills are shared; skills added locally stay out of git.", ...skills.map((s) => `!.claude/skills/${s}/`)]);
  const lines = text.split("\n");
  const at = lines.indexOf(SKILLS_RULE);
  if (at < 0 || IGNORE_MARKS.some((m) => text.includes(m))) return null;
  const rest = (part) => part.filter((l) => !ours.has(l));
  return [...rest(lines.slice(0, at)), block, ...rest(lines.slice(at + 1))].join("\n");
}

export function trackedFiles(src) {
  const out = execFileSync("git", ["ls-files", "-s", "-z"], { cwd: src, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const files = new Map();
  for (const entry of out.split("\0").filter(Boolean)) {
    const [meta, file] = entry.split("\t");
    files.set(file, meta.startsWith("100755") ? 0o755 : 0o644);
  }
  return files;
}

export const under = (f, dir) => f === dir || f.startsWith(`${dir}/`);

// Where a project has its screens and its design pages (docs/adr/0045, 0049); design is null without screens.
// pmaster's own sources lie in the old places.
const NEW_FOLDERS = { web: "web", design: "design" };
const OLD_FOLDERS = { web: "frontend", design: "frontend/design" };
const newFolders = (a) => ({ ...NEW_FOLDERS, design: a.frontend === "none" ? null : NEW_FOLDERS.design });

// The same for a project that is there: an update plans its files for the places it has. The screens are those of the app
// the project was made with: other apps in its list may have any name, so the folder its CI installs says where that app is.
export function foldersOf(a, project, record) {
  const has = (f) => existsSync(path.join(project, f));
  const isOld = !isListed(readConfig(project)) && (has("frontend") || !has("web"));
  const placed = [OLD_FOLDERS.design, NEW_FOLDERS.design].find((f) => record?.files?.[`${f}/AGENTS.md`]);
  const madeWith = placed === OLD_FOLDERS.design || (!placed && isOld) ? OLD_FOLDERS : NEW_FOLDERS;
  const ci = path.join(project, ".github/workflows/ci.yml");
  const installed = has(".github/workflows/ci.yml") ? [...readFileSync(ci, "utf8").matchAll(/\(cd ([\w@.\/-]+) && npm ci\)/g)].map((m) => m[1]) : [];
  const listed = appsOf(project).filter((app) => app.path && app.roles.includes("screen")).map((app) => app.path);
  const from = installed.length ? installed : listed;
  const web = from.includes(madeWith.web) ? madeWith.web : from[0] ?? madeWith.web;
  if (has(OLD_FOLDERS.design)) return { web, design: OLD_FOLDERS.design };
  return { web, design: placed ?? (a.frontend === "none" ? null : madeWith.design) };
}

// pmaster's usage docs (docs/adr/0061): a project gets them in its docsLanguage only, under names without a language, so
// scripts and skills name one path everywhere. The project path of a source file, or null when it is not for this project.
export const USAGE_DIR = "docs/pmaster";
export function usageDoc(f, lang) {
  const [, name, of = "en"] = /^docs\/pmaster\/([\w-]+)(?:\.([a-z]{2}))?\.md$/.exec(f) ?? [];
  return name && of === lang ? `${USAGE_DIR}/${name}.md` : null;
}
// Its text there: no line that leads to the other languages, and links to the names without a language.
export const usageText = (text) => text.replace(/^(Languages|언어|语言)[:：].*\n\n/m, "")
  .replace(/\[([^\]]*)\]\(([\w-]+)\.[a-z]{2}\.md\)/g, (_, label, name) => `[${label.replace(/\.[a-z]{2}\.md$/, ".md")}](${name}.md)`);

// Source path -> project path, or null when the file is not copied.
function mapPath(f, a, folders) {
  if (PMASTER_ONLY.some((re) => re.test(f))) return null;
  const skills = skillsFor(a);
  const fixed = [".claude/agents/judge.md", ".claude/agents/pmx-ask.md", ".claude/settings.json", ...CODEX_FILES, ".editorconfig", ".env.example", ".gitignore", ".nvmrc",
    "AGENTS.md", "CLAUDE.md", "SKILLS.md", "THIRD_PARTY_NOTICES.md", "package.json", "package-lock.json", "workflow.schema.json",
    "docs/configuration.md", "docs/how-it-works.md", "docs/documents.md", /* a release before docs/pmaster/ */ "docs/wiki/README.md", "product/README.md", "product/AGENTS.md", "product/CLAUDE.md", "product/features/.gitkeep"];
  if (fixed.includes(f) || expertsFor(a).includes(f)) return f;
  if (under(f, "frontend/design")) return a.design === "ai" && folders.design && /\/(AGENTS|CLAUDE)\.md$/.test(f) ? `${folders.design}${f.slice("frontend/design".length)}` : null;
  if (under(f, USAGE_DIR)) return usageDoc(f, a.docsLanguage);
  if (a.docsLanguage !== "en" && (f === `docs/how-it-works.${a.docsLanguage}.md` || f === `docs/documents.${a.docsLanguage}.md`)) return f;
  if (skills.some((s) => under(f, `.claude/skills/${s}`))) return f;
  // Of docs/wiki/ only the rules (fixed): the pages are about pmaster itself.
  if (under(f, ".githooks") || under(f, "scripts") || under(f, "docs/adr") || under(f, "docs/topics")) return f;
  if (a.backend === "spring-boot" && SERVER_SOURCES.some((dir) => f.startsWith(dir))) return placeIn(a.structure, f);
  if (a.frontend === "react-vite") {
    if (under(f, "frontend")) return `${folders.web}${f.slice("frontend".length)}`;
    if (under(f, "docs/reference-code/frontend/react-vite")) return f;
  }
  if (a.frontend === "nextjs") {
    if (under(f, "templates/frontend/nextjs")) return `${folders.web}${f.slice("templates/frontend/nextjs".length)}`;
    if (under(f, "docs/reference-code/frontend/nextjs")) return f;
  }
  if (a.backend !== "none" && (f === "compose.yaml" || f === "compose.override.yaml")) return f;
  if (a.infra === "terraform" && under(f, "infra")) return f;
  if (a.infra === "terraform" && a.backend !== "none" && f === ".github/workflows/backend-terraform-deploy.yml.template") return f;
  return null;
}

// Drops markdown sections by their "## " heading, up to the next "## ".
export function dropSections(text, headings) {
  const out = [];
  let skip = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("## ")) skip = headings.includes(line.slice(3).trim());
    if (!skip) out.push(line);
  }
  return out.join("\n");
}

// ci.yml markers (`# pmx-init: pmaster-only|backend|frontend`): on a "- name:" line the whole step, on a key with nothing
// after it (a job, env:) all that is under it, else that line. `# pmx-init: elsewhere <value>`: the key's value in a project.
export function stripCiMarkers(text, a) {
  const keep = (tag) => tag === "backend" ? hasBackendPackage(a) : tag === "frontend" ? a.frontend !== "none" : false;
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const elsewhere = /^(\s*[\w-]+:) .*# pmx-init: elsewhere (.*)$/.exec(lines[i]);
    if (elsewhere) { out.push(`${elsewhere[1]} ${elsewhere[2]}`); continue; }
    const m = /^(.*?)\s*# pmx-init: (pmaster-only|backend|frontend)\s*$/.exec(lines[i]);
    if (!m) { out.push(lines[i]); continue; }
    const block = /^(\s*)(- name:|[\w-]+:$)/.exec(m[1]);
    if (keep(m[2])) { out.push(m[1]); continue; }
    if (!block) continue;
    const indent = block[1].length;
    while (i + 1 < lines.length) {
      const next = lines[i + 1];
      const ind = next.length - next.trimStart().length;
      if (next.trim() && (ind < indent || (ind === indent && (block[2] !== "- name:" || next.trimStart().startsWith("- "))))) break;
      i++;
    }
    // Keep the blank line that separated this block from the next one only once.
    while (out.length && out.at(-1).trim() === "" && i + 1 < lines.length && lines[i + 1].trim() === "") out.pop();
  }
  return out.join("\n");
}

// compose files: a service key line marked `# pmx-init: frontend` keeps its block only when there is a frontend.
export function stripComposeMarkers(text, a) {
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\s*)(\S.*?)\s*# pmx-init: frontend\s*$/.exec(lines[i]);
    if (!m) { out.push(lines[i]); continue; }
    if (a.frontend !== "none") { out.push(`${m[1]}${m[2]}`); continue; }
    while (i + 1 < lines.length && (!lines[i + 1].trim() || lines[i + 1].length - lines[i + 1].trimStart().length > m[1].length)) i++;
    while (out.length && !out.at(-1).trim()) out.pop();
    if (i + 1 < lines.length) out.push("");
  }
  return out.join("\n").replace(/\n*$/, "\n");
}

// Template lines may end with `<!-- if:<cond> -->`; kept only when the condition holds, marker removed.
export function fill(text, vars, conds) {
  return text.split("\n").flatMap((line) => {
    const m = /^(.*?)\s*<!-- if:(!?)([a-z-]+) -->\s*$/.exec(line);
    if (m && Boolean(conds[m[3]]) === (m[2] === "!")) return [];
    return [(m ? m[1] : line).replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "")];
  }).join("\n");
}

export const json = (v) => `${JSON.stringify(v, null, 2)}\n`;

// One line for PLAN.md: the mode and what it sets.
export function gitModeText(a) {
  const g = gitBlock(a);
  return `${g.mode} (mergeInto ${g.mergeInto}, needPR ${g.needPR}, autoCommit ${g.autoCommit}, autoPush ${g.autoPush})`;
}

// The apps of a new project (docs/adr/0048).
const newApps = (a) => [
  ...(a.frontend !== "none" ? [{ path: NEW_FOLDERS.web, stack: a.frontend, roles: ["screen"] }] : []),
  ...(a.backend !== "none" ? [{ path: "backend", stack: a.backend, roles: ["server"], ...(a.structure ? { structure: a.structure } : {}) }] : []),
];

// A project made before there was "apps", or connected with answers that have none, says its stacks in "stack".
export function workflowConfig(a, { stackOnly = Boolean(a.adopt) } = {}) {
  const c = { $schema: "./workflow.schema.json", maxIterations: 3, maxSameFailure: 3, git: gitBlock(a) };
  c.design = a.design;
  c.docsLanguage = a.docsLanguage;
  c.selfCorrect = { threshold: 2, userThreshold: 1, autoApply: a.autoApply };
  c.crossReview = { enabled: false, reviewers: [] }; // cross-review: off until a person runs scripts/pmx-config cross-review
  if (a.adopt) c.adopted = true; // pmx-init --adopt only (adopt-root-package)
  if (a.checks) c.checks = a.checks; // pmx-init --adopt only
  const apps = a.apps ?? (stackOnly ? undefined : newApps(a));
  if (apps) {
    if (apps.length) c.apps = apps;
    return json(c);
  }
  const stack = {};
  if (a.backend !== "none") stack.backend = a.backend;
  if (a.frontend !== "none") stack.frontend = a.frontend;
  if (Object.keys(stack).length) c.stack = stack;
  return json(c);
}

// SKILLS.md keeps only the rows of the skills the project gets.
export function skillsTable(text, skills) {
  return text.split("\n").filter((l) => {
    const m = /\|\s*`([a-z0-9-]+)`\s*\|\s*$/.exec(l);
    return !m || skills.includes(m[1]);
  }).join("\n");
}

// The root package.json without the pmaster-only script tests.
export function rootPackage(text) {
  const p = JSON.parse(text);
  delete p.scripts["test:scripts"];
  return json(p);
}

function rename(text, a, folders) {
  let t = text.replaceAll("app-backend", `${a.name}-backend`).replaceAll("app-frontend", `${a.name}-${path.posix.basename(folders.web)}`);
  // Without a backend, docs still show package examples: use the default package for the name.
  t = t.replaceAll("com.example.app", a.kotlinPackage ?? defaultPackage(a.name));
  const db = dbName(a.name);
  return t.replaceAll("localhost:5432/app", `localhost:5432/${db}`).replaceAll("db:5432/app", `db:5432/${db}`).replace(/^(\s*POSTGRES_DB: )app$/m, `$1${db}`).replaceAll("jdbc:h2:mem:app;", `jdbc:h2:mem:${db};`);
}

// pmaster's own files name the old places of the screens and the design pages. Only the files that mean this project's
// folders are changed: "frontend" is also the name of an area (docs/reference-code/frontend/, docs/experts/frontend.md).
function inFolders(to, text, { web, design }) {
  if (to === "compose.yaml" || to === "compose.override.yaml") return text.replace(/^( {2})frontend:/m, `$1${web}:`).replaceAll("./frontend", `./${web}`);
  if (to === ".gitignore") return text.replace(/^frontend\//gm, `${web}/`);
  if (/^docs\/reference-code\/frontend\//.test(to)) return text.replaceAll("`frontend/", `\`${web}/`).replaceAll("`cd frontend ", `\`cd ${web} `);
  if (to === `${web}/AGENTS.md`) return text.replaceAll("`./design/", `\`${path.posix.relative(web, design)}/`);
  if (to === `${design}/AGENTS.md`) return text.replaceAll("`frontend/design/", `\`${design}/`).replaceAll("`frontend/.claude/", `\`${web}/.claude/`).replaceAll("`../../product/", `\`${path.posix.relative(design, "product")}/`);
  if (to.endsWith("/OpenApiContractTest.kt")) return text.replace("in frontend and", `in ${web} and`);
  return text;
}

function transform(to, text, a, skills, folders) {
  if (to === "AGENTS.md") {
    const drop = ["Project Initialization"];
    if (a.design === "none") drop.push("Design Synchronization");
    text = dropSections(text, drop).split("\n").filter((l) => !l.includes("CODEOWNERS matches the guard")).join("\n");
  }
  if (to === "SKILLS.md") text = skillsTable(text, skills);
  if (to === ".gitignore") {
    const lines = text.split("\n").filter((l) => !l.includes("examples/"));
    const listed = lines.map((l) => /^!\.claude\/skills\/([a-z0-9-]+)\/$/.exec(l)?.[1]).filter(Boolean);
    text = withIgnoreBlock(lines.join("\n"), initIgnoreBlock(skills), listed);
    if (text === null) throw new Error(`pmaster's .gitignore has no ${SKILLS_RULE} line; update install.mjs`);
  }
  if (under(to, USAGE_DIR)) text = usageText(text);
  if (to === "product/README.md") text = text.split("\n").filter((l) => !l.includes("examples/")).join("\n");
  if (/^docs\/reference-code\/frontend\/nextjs\/\[CONTEXT\]_guidelines\.md$/.test(to)) text = text.replaceAll("`templates/frontend/nextjs/`", "`frontend/`");
  if (to === "compose.yaml" || to === "compose.override.yaml") text = stripComposeMarkers(text, a);
  if (to === "package.json") text = rootPackage(text);
  if (to === `${folders.web}/package.json`) {
    const p = JSON.parse(text);
    if (a.backend === "none") {
      delete p.scripts["check:api"];
      delete p.scripts["api:types"];
      p.scripts.check = p.scripts.check.replace("npm run check:api && ", "");
    } else {
      for (const k of ["check:api", "api:types"]) p.scripts[k] = p.scripts[k].replaceAll("../../../backend/openapi.json", "../backend/openapi.json");
    }
    text = json(p);
  }
  return rename(inFolders(to, text, folders), a, folders);
}

const labels = {
  frontend: { "react-vite": "React + Vite", nextjs: "Next.js (experimental)" },
  design: { ai: "AI design canvas (`design/index.html`, `design-sync`)", none: "none" },
};

// answers (normalized) -> Map(project path -> { data: Buffer, mode }), sorted by path.
export function planFiles(a, src = PMASTER, folders = newFolders(a)) {
  const skills = skillsFor(a);
  const files = new Map();
  for (const [f, mode] of trackedFiles(src)) {
    const place = mapPath(f, a, folders);
    if (!place) continue;
    let to = place;
    if (a.kotlinPackage) to = to.replace(/^backend\/src\/(main|test)\/kotlin\/com\/example\/app\//, `backend/src/$1/kotlin/${a.kotlinPackage.replaceAll(".", "/")}/`);
    let data = readFileSync(path.join(src, f));
    if (!data.includes(0)) data = Buffer.from(transform(to, wordedFor(a.structure, place, data.toString("utf8")), a, skills, folders));
    if (files.has(to)) throw new Error(`two files of pmaster would become ${to}`);
    files.set(to, { data, mode });
  }
  const text = (s) => ({ data: Buffer.from(s), mode: 0o644 });
  const ci = readFileSync(path.join(src, ".github/workflows/ci.yml"), "utf8");
  files.set(".github/workflows/ci.yml", text(stripCiMarkers(ci, a).replaceAll("(cd frontend && npm ci)", `(cd ${folders.web} && npm ci)`)));
  for (const [rel, f] of templateFiles(a, src)) files.set(rel, f);
  const has = (dir) => [...files.keys()].some((p) => under(p, dir));
  files.set(".github/CODEOWNERS", text(codeownersText(a.githubOwner, (area) => has(area === "frontend" ? folders.web : area))));
  files.set("workflow.config.json", text(workflowConfig(a)));
  files.set("pmx-init.answers.json", text(json(a)));
  const vars = {
    name: a.name, kotlinPackage: a.kotlinPackage ?? "", db: dbName(a.name), gitMode: gitModeText(a), docsLanguage: a.docsLanguage,
    frontendLabel: labels.frontend[a.frontend] ?? "", designLabel: labels.design[a.design],
  };
  const conds = { backend: a.backend !== "none", frontend: a.frontend !== "none", infra: a.infra !== "none",
    "frontend-only": a.frontend !== "none" && a.backend === "none" };
  for (const [doc, to] of [["README.md", "README.md"], ["PLAN.md", "PLAN.md"], ["TASKS.md", "TASKS.md"], ["PRODUCT.md", "product/PRODUCT.md"], ["GLOSSARY.md", "product/GLOSSARY.md"]]) {
    files.set(to, text(fill(readFileSync(path.join(DOCS, a.docsLanguage, doc), "utf8"), vars, conds)));
  }
  const paths = [...files.keys()];
  files.set(INDEX, text(indexText(null, a.docsLanguage, [], paths, designFolder(null, paths, newApps(a).length > 0)))); // docs-guard: no pages or decisions yet
  return new Map([...files].sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)));
}

// The planned files plus pmx-update's record of them (.pmaster/installed.json), as pmx-init writes them.
export const withRecord = (files, src = PMASTER) => {
  const blocks = { ".gitignore": between(files.get(".gitignore").data.toString("utf8"), IGNORE_MARKS) };
  return new Map([...files, [RECORD, { data: Buffer.from(recordText(sourceInfo(src), files, blocks)), mode: 0o644 }]]);
};

// What pmx-init writes for a new project. autoMerge: the person picked overnight merging in the wizard (ai-level).
export function projectFiles(answers, { autoMerge = false, env = process.env } = {}) {
  if (autoMerge) requirePerson(env);
  const files = planFiles(answers);
  if (autoMerge) {
    const config = files.get("workflow.config.json");
    config.data = Buffer.from(json(withLevel(JSON.parse(config.data), "auto")));
  }
  return withRecord(files);
}

// Refuses an output that is not empty or that sits inside the pmaster clone. Returns an error message or null.
export function checkOut(out, src = PMASTER) {
  if (existsSync(out) && readdirSync(out).length) return `${out} is not empty. Pick a new or empty folder.`;
  let parent = path.resolve(out);
  while (!existsSync(parent)) parent = path.dirname(parent);
  const real = path.join(realpathSync(parent), path.relative(parent, path.resolve(out)));
  const root = realpathSync(src);
  if (real === root || real.startsWith(`${root}/`)) return `${out} is inside the pmaster clone. Make the project in another folder.`;
  return null;
}

// Git author for the first commit: never a name git makes up. Returns an error message or null.
// What only the repository of the current folder sets does not count: the new project is another repository.
export function checkIdentity(env = process.env) {
  const get = (k) => spawnSync("git", ["config", "--show-scope", "--get-all", k], { encoding: "utf8", env }).stdout
    .split("\n").filter((l) => l && !/^(local|worktree)\t/.test(l)).at(-1)?.replace(/^\w+\t/, "").trim();
  const name = get("user.name"), email = get("user.email");
  const author = (env.GIT_AUTHOR_NAME || name) && (env.GIT_AUTHOR_EMAIL || email);
  const committer = (env.GIT_COMMITTER_NAME || name) && (env.GIT_COMMITTER_EMAIL || email);
  if (author && committer) return null;
  return 'git has no user name or email. Run: git config --global user.name "<name>" && git config --global user.email "<email>"';
}

export function writeFiles(out, files) {
  for (const [rel, { data, mode }] of files) {
    const p = path.join(out, rel);
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, data);
    chmodSync(p, mode);
  }
}

// git init, first commit, and dev when work merges into dev. hooksPath is turned on separately, after any first push (P13).
export function firstCommit(out, a, env = process.env) {
  const g = (...args) => execFileSync("git", args, { cwd: out, env, stdio: "pipe" });
  g("init", "-q", "-b", "main");
  g("add", "-A");
  g("add", "-f", "--", RECORD); // .pmaster/ is ignored; the pmx-update record is committed all the same
  g("commit", "-q", "-m", "chore: pmx-init");
  if (gitBlock(a).mergeInto === "dev") g("switch", "-q", "-c", "dev");
}

export function enableHooks(out, env = process.env) {
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { cwd: out, env, stdio: "pipe" });
}

export function dirtyWarning(src = PMASTER) {
  const s = spawnSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: src, encoding: "utf8" }).stdout.trim();
  return s ? "warning: the pmaster clone has uncommitted changes; they go into the new project." : null;
}
