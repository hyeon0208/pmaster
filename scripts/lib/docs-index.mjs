#!/usr/bin/env node
// Project docs (docs-guard, wiki-frame): the service wiki (docs/wiki/<kind>/<name>.md, one page per subject), topic docs not
// moved there yet (docs/topics/<name>.md, how it works now) and decision records (docs/adr/NNNN-<title>.md, why it was
// chosen). Each has front matter in one form only, read the same way by the hook (scripts/lib/docs-guard.mjs) and the
// check (scripts/check-docs.mjs):
//   ---
//   description: <one line>                  (wiki pages: in docsLanguage; topics and records: English, "Read when …")
//   paths:                                   (code that needs this doc read first; topics always, wiki pages when there is some)
//     - backend/src/**/order/**
//   ---
// This module builds docs/wiki/index.md from titles and descriptions, finds the docs a file change needs, and lists
// what is wrong with the docs. Usage: node scripts/lib/docs-index.mjs [root]  (writes docs/wiki/index.md)
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { designFolder } from "./apps.mjs";
import { clip } from "./task-records.mjs";
import { activeState } from "./task-state.mjs";

const KINDS = [
  { kind: "topic", dir: "docs/topics", name: /^[a-z0-9]+(-[a-z0-9]+)*\.md$/, rule: "<english-name>.md" },
  { kind: "adr", dir: "docs/adr", name: /^\d{4}-[a-z0-9]+(-[a-z0-9]+)*\.md$/, rule: "NNNN-<english-title>.md" },
];
// The kinds of wiki page, one folder each. overview.md, the service at a glance, is in none of them.
const WIKI = "docs/wiki";
export const WIKI_KINDS = ["policy", "features", "screens", "architecture", "operations", "decisions", "lessons"];
const WIKI_PLACE = new RegExp(`^(overview|(${WIKI_KINDS.join("|")})/[^/]+)\\.md$`);
const WIKI_RULE = `${WIKI}/overview.md or ${WIKI}/<kind>/<english-name>.md, with <kind> one of ${WIKI_KINDS.join(", ")}`;
const MAX_LINE = 150; // a wiki page's description: the ones with paths are in every session
const SKIP = /^README(\.[^.]+)?\.md$/;

// Glob to RegExp for paths entries: ** any folders, * and ? within one name. Own code, not fs.globSync or
// path.matchesGlob, so a project on an older Node (adopt keeps its .nvmrc) checks the same way.
export function globRe(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      i++;
      if (glob[i + 1] === "/") { i++; re += "(?:.*/)?"; } else re += ".*";
    } else if (c === "*") re += "[^/]*";
    else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}
export const matches = (rel, glob) => globRe(glob).test(rel);

const SKIP_DIRS = new Set(["node_modules", ".git", "build", "dist", ".gradle", ".terraform", ".pmaster", ".next"]);
// Every file under root, project-relative with /, skipping dependency, build and state folders.
export function projectFiles(root, dir = "") {
  let entries = [];
  try { entries = readdirSync(path.join(root, dir), { withFileTypes: true }); } catch { return []; }
  return entries.flatMap((e) => {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? [] : projectFiles(root, rel);
    return e.isFile() ? [rel] : [];
  });
}

// { description, paths, title, other } or null when the file has no front matter. paths: null when it is not there, empty
// when nothing in it can be read; other: lines that are neither description nor paths.
export function frontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text.replace(/\r\n/g, "\n"));
  const title = /^#\s+(.+)$/m.exec(m ? text.slice(m[0].length) : text)?.[1].trim() ?? null;
  if (!m) return null;
  const out = { description: null, paths: null, title, other: [] };
  let list = null;
  for (const line of m[1].split("\n")) {
    const item = /^\s+-\s+(.+?)\s*$/.exec(line);
    if (item && list) { out[list].push(item[1].replace(/^["']|["']$/g, "")); continue; }
    const kv = /^([a-z]+):\s*(.*?)\s*$/.exec(line);
    list = null;
    if (kv?.[1] === "description") out.description = kv[2] || null;
    else if (kv?.[1] === "paths") { out.paths = []; if (kv[2] === "") list = "paths"; }
    else if (line.trim()) out.other.push(line.trim());
  }
  return out;
}

// Every file under docs/wiki/, whatever its folder is called: a page in build/ is in the wrong place, not left out.
function wikiFiles(root, dir = WIKI) {
  let entries = [];
  try { entries = readdirSync(path.join(root, dir), { withFileTypes: true }); } catch { return []; }
  return entries.flatMap((e) => (e.isDirectory() ? wikiFiles(root, `${dir}/${e.name}`) : e.isFile() ? [`${dir}/${e.name}`] : []));
}

// Every wiki page, topic and decision record: { rel, kind, name, title, description, paths, front }, a wiki page also with
// its folder (section). READMEs are guides, not docs; so is the index.
export function collectDocs(root) {
  const docs = [];
  for (const rel of wikiFiles(root).sort()) {
    const name = rel.slice(WIKI.length + 1);
    if (!name.endsWith(".md") || SKIP.test(name) || name.toLowerCase() === "index.md") continue;
    const front = frontMatter(readFileSync(path.join(root, rel), "utf8"));
    docs.push({ rel, kind: "wiki", section: name.includes("/") ? name.split("/")[0] : "overview", name, nameOk: /^[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(path.basename(name)), front,
      title: front?.title ?? name, description: front?.description ?? "", paths: front?.paths ?? [] });
  }
  for (const k of KINDS) {
    const dir = path.join(root, k.dir);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).sort()) {
      if (!name.endsWith(".md") || SKIP.test(name)) continue;
      const rel = `${k.dir}/${name}`;
      const front = frontMatter(readFileSync(path.join(root, rel), "utf8"));
      docs.push({ rel, kind: k.kind, name, nameOk: k.name.test(name), rule: k.rule, front,
        title: front?.title ?? name, description: front?.description ?? "", paths: front?.paths ?? [] });
    }
  }
  return docs;
}

// The other places to look things up. The index names each one once, with a link when something is there, and never the
// single plans or screens: a line per feature would make every two feature branches conflict in the index.
const places = (design) => [
  { key: "policy", rel: "product/PRODUCT.md", file: /^product\/PRODUCT\.md$/ },
  { key: "terms", rel: "product/GLOSSARY.md", file: /^product\/GLOSSARY\.md$/ },
  { key: "screens", rel: `${design}/`, file: new RegExp(`^${design}/.+\\.(html|pen)$`) },
  { key: "plans", rel: "product/features/", file: /^product\/features\/[^/]+\/intent\.md$/ },
];
const PLACE_DIRS = ["product", "frontend/design", "design"];
// The files the places are told from. Files git ignores do not count: a clone (CI) would not have them and find the index
// out of date. New files not added yet count, like a new topic. Outside a git repository: every file.
export function placeFiles(root) {
  return notIgnored(root, PLACE_DIRS) ?? PLACE_DIRS.flatMap((dir) => projectFiles(root, dir));
}
function notIgnored(root, dirs = []) {
  const { GIT_DIR, GIT_WORK_TREE, GIT_INDEX_FILE, ...env } = process.env; // set inside git hooks
  const r = spawnSync("git", ["ls-files", "-z", "-co", "--exclude-standard", "--", ...dirs], { cwd: root, encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout.split("\0").filter((f) => f && existsSync(path.join(root, f))) : null;
}

const LABELS = {
  en: { title: "Service wiki", intro: "Generated by `npm run docs:index` from each doc's title and description. Do not edit by hand.", places: "Where policy, terms, screens and plans are", where: "Where", policy: "Product policy", terms: "Glossary (terms and code names)", screens: "Screen designs (one canvas, index.html; older designs: a folder per feature)", plans: "Feature plans (a folder per feature: what was planned and why; TASKS.md says whether it is done)", topics: "Topics not moved to the wiki yet (how it works now)", adr: "Decision records (why it was chosen)", doc: "Doc", when: "Read when", none: "None yet.",
    wiki: { overview: "The service at a glance", policy: "Policy", features: "Features", screens: "Screens", architecture: "Architecture", operations: "Operations", decisions: "Decisions at a glance", lessons: "Lessons" } },
  ko: { title: "서비스 위키", intro: "`npm run docs:index`가 문서마다 제목과 description을 모아 만든다. 손으로 고치지 않는다.", places: "정책, 용어, 화면, 기획이 있는 곳", where: "위치", policy: "제품 정책", terms: "용어집 (용어와 코드 이름)", screens: "화면 디자인 (캔버스 index.html 하나. 그 전의 디자인은 기능마다 폴더 하나)", plans: "기능별 기획 (기능마다 폴더 하나. 무엇을 왜 만들기로 했나. 끝났는지는 TASKS.md에 있다)", topics: "아직 위키로 옮기지 않은 주제 문서 (지금 어떻게 동작하나)", adr: "결정 기록 (왜 그렇게 골랐나)", doc: "문서", when: "언제 읽나", none: "아직 없음.",
    wiki: { overview: "서비스 한눈에 보기", policy: "정책", features: "기능", screens: "화면", architecture: "구조", operations: "운영", decisions: "결정 요약", lessons: "배운 점" } },
  zh: { title: "服务 Wiki", intro: "由 `npm run docs:index` 根据每篇文档的标题和 description 生成。不要手动修改。", places: "政策、术语、界面和规划的位置", where: "位置", policy: "产品政策", terms: "术语表（术语和代码名称）", screens: "界面设计（一张画布 index.html；更早的设计每个功能一个文件夹）", plans: "功能规划（每个功能一个文件夹：计划做什么、为什么；是否完成见 TASKS.md）", topics: "尚未移入 Wiki 的主题文档（现在如何运作）", adr: "决策记录（为什么这样选择）", doc: "文档", when: "何时阅读", none: "暂无。",
    wiki: { overview: "服务一览", policy: "政策", features: "功能", screens: "界面", architecture: "架构", operations: "运维", decisions: "决定摘要", lessons: "经验教训" } },
};

export function docsLanguage(root) {
  try { return JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")).docsLanguage ?? "en"; } catch { return "en"; }
}

const cell = (s) => String(s).replaceAll("|", "\\|");

// files: what the places are told from; an installer passes the files it is about to write.
export function indexText(root, lang = docsLanguage(root), docs = collectDocs(root), files = placeFiles(root), design = designFolder(root, files)) {
  const L = LABELS[lang] ?? LABELS.en;
  const placeRows = places(design).map((p) => `| ${L[p.key]} | ${files.some((f) => p.file.test(f)) ? `[${p.rel}](../../${p.rel})` : `${p.rel}: ${L.none}`} |`);
  const table = (kind) => {
    const rows = docs.filter((d) => d.kind === kind);
    if (!rows.length) return [L.none];
    return [`| ${L.doc} | ${L.when} |`, "|---|---|", ...rows.map((d) => `| [${cell(d.title)}](../${d.rel.slice("docs/".length)}) | ${cell(d.description)} |`)];
  };
  // One heading per kind, also without a page: what is missing shows. Topics only while some are left.
  const wiki = ["overview", ...WIKI_KINDS].flatMap((s) => {
    const pages = docs.filter((d) => d.kind === "wiki" && d.section === s);
    return [`## ${L.wiki[s]} (${s === "overview" ? "overview.md" : `${s}/`})`, "", ...(pages.length ? pages.map((d) => `- [${d.title}](${d.name}): ${d.description}`) : [L.none]), ""];
  });
  const topics = docs.some((d) => d.kind === "topic") ? [`## ${L.topics}`, "", ...table("topic"), ""] : [];
  return [`# ${L.title}`, "", INDEX_MARK, "", L.intro, "", ...wiki, ...topics, `## ${L.adr}`, "", ...table("adr"), "", `## ${L.places}`, "", `| ${L.doc} | ${L.where} |`, "|---|---|", ...placeRows, ""].join("\n");
}

// Marks for the files pmaster writes. The guard and the check are on only when one of them is in a file with exactly
// that name (a case-insensitive disk also finds docs/index.md for docs/INDEX.md), so a connected project's own docs/
// is never checked, blocked or overwritten until it opts in with npm run docs:index.
// OLD_INDEX is where releases up to v2.0.0 put the index.
export const INDEX = `${WIKI}/index.md`;
export const OLD_INDEX = "docs/INDEX.md";
export const INDEX_MARK = "<!-- pmaster:docs-index -->";
export const GUIDE_MARK = "<!-- pmaster:docs-guard -->";

// True when every part of rel exists with exactly that name (not another case of it).
export function exactExists(root, rel) {
  let dir = root;
  for (const part of rel.split("/")) {
    try { if (!readdirSync(dir).includes(part)) return false; } catch { return false; }
    dir = path.join(dir, part);
  }
  return true;
}
const hasMark = (root, rel, mark) => exactExists(root, rel) && readFileSync(path.join(root, rel), "utf8").includes(mark);
const WIKI_GUIDE = `${WIKI}/README.md`;
export const docsOn = (root) => [INDEX, OLD_INDEX].some((f) => hasMark(root, f, INDEX_MARK)) || [WIKI_GUIDE, "docs/topics/README.md"].some((f) => hasMark(root, f, GUIDE_MARK));
export const hasOldIndex = (root) => hasMark(root, OLD_INDEX, INDEX_MARK);

const names = (root, dir) => { try { return readdirSync(path.join(root, dir)); } catch { return []; } };

// docs/wiki/ (any case) is there without one of pmaster's marks: the project's own, not the service wiki. Only a real
// folder of exactly that name with nothing but folders and hidden files (.DS_Store) in it is nobody's; a file, a link or a
// submodule that is not checked out looks empty too, and pmaster cannot write in it.
export function ownWiki(root) {
  const dir = names(root, "docs").find((n) => n.toLowerCase() === "wiki");
  return dir !== undefined && !(hasMark(root, INDEX, INDEX_MARK) || hasMark(root, WIKI_GUIDE, GUIDE_MARK)) && !(dir === "wiki" && emptyFolder(path.join(root, WIKI)) && !isSubmodule(root, WIKI));
}
function emptyFolder(dir) {
  if (!lstatSync(dir).isDirectory()) return false;
  return readdirSync(dir, { withFileTypes: true }).every((e) => (e.isDirectory() ? emptyFolder(path.join(dir, e.name)) : e.isFile() && e.name.startsWith(".")));
}
const isSubmodule = (root, rel) => (spawnSync("git", ["ls-files", "-s", "--", rel], { cwd: root, encoding: "utf8" }).stdout ?? "").startsWith("160000");

// Why the index cannot be written: a file of the project's own is there (any case of docs/wiki/index.md without the mark),
// or the project has an index of its own at docs/index.md, and two would leave it open which one to read.
export function indexBlocker(root) {
  for (const [dir, ours] of [["docs", OLD_INDEX], [WIKI, INDEX]]) {
    const own = names(root, dir).find((n) => n.toLowerCase() === "index.md" && !(`${dir}/${n}` === ours && hasMark(root, ours, INDEX_MARK)));
    if (own) return `${dir}/${own} is the project's own file`;
  }
  return null;
}

// Writes the index unless the project has one of its own, and takes away the one pmaster left at the old place. Returns
// null or the reason it was not written.
export function writeIndex(root) {
  const blocked = indexBlocker(root);
  if (blocked) return blocked;
  mkdirSync(path.join(root, WIKI), { recursive: true });
  writeFileSync(path.join(root, INDEX), indexText(root));
  if (hasOldIndex(root)) rmSync(path.join(root, OLD_INDEX));
  return null;
}

// Files a person or agent changes without reading anything: docs themselves, planning and task records. Not the expert
// guides: they tell the AI how to work, so they count like code (wiki-plans-guides).
const FREE = [/^docs\/(?!experts\/)/, /^TASKS\.md$/, /^\.pmaster\//, /^product\//];
const PLAN_PATHS = ["infra/**", "compose*.yaml", "**/package.json", "package.json", "**/build.gradle.kts", "build.gradle.kts", "**/settings.gradle.kts", "settings.gradle.kts"];

// Docs that must be read before `rel` (project-relative, /-separated) changes: [{ doc, why }]. Nothing until the
// project is on (docsOn, the same switch as the check), so a connected project that keeps its own docs is never blocked.
export function requiredDocs(root, rel) {
  const out = [];
  if (!docsOn(root)) return out;
  const add = (doc, why) => { if (existsSync(path.join(root, doc)) && !out.some((o) => o.doc === doc)) out.push({ doc, why }); };
  if (/^product\/features\/[^/]+\/intent\.md$/.test(rel)) add("product/PRODUCT.md", "policy for planning");
  if (FREE.some((re) => re.test(rel))) return out;
  for (const d of collectDocs(root)) {
    if (d.kind === "adr") continue;
    const hit = d.paths.find((p) => matches(rel, p));
    if (hit) add(d.rel, `paths ${hit}`);
  }
  const state = activeState(root);
  if (state?.feature) for (const f of ["intent.md", "acceptance.json", "progress.md"]) add(`product/features/${state.feature.slug}/${f}`, `feature ${state.feature.slug} in progress`);
  if (PLAN_PATHS.some((p) => matches(rel, p))) add("PLAN.md", "technology choice");
  return out;
}

// What is wrong with a wiki page's place and front matter. Its language is told by its letters: one of the language's own
// script is enough, so a line of product names passes and a line in another language does not.
const SCRIPT = { ko: /\p{Script=Hangul}/u, zh: /\p{Script=Han}/u, en: /\p{Script=Latin}/u };
function wikiErrors(d, lang) {
  if (!WIKI_PLACE.test(d.name)) return [`${d.rel}: not a place for a page. Put it at ${WIKI_RULE}.`];
  const errors = [];
  if (!d.nameOk) errors.push(`${d.rel}: file name must be English, lower case, words joined by -.`);
  if (!d.front) return [...errors, `${d.rel}: no front matter. Start it with ---, description: <one line in ${lang}>, ---.`];
  if (!SCRIPT[lang].test(d.description) || d.description.length > MAX_LINE) errors.push(`${d.rel}: description must be one line in ${lang} (docsLanguage), at most ${MAX_LINE} characters, that says what the page answers.`);
  if (d.front.other.length) errors.push(`${d.rel}: front matter has only description and paths, not "${d.front.other[0]}".`);
  if (d.front.paths && !d.paths.length) errors.push(`${d.rel}: paths is there but no path can be read from it. Write one "  - <glob>" line per path under paths:, or leave paths out.`);
  return errors;
}

// The same for a topic or a decision record.
function recordErrors(d) {
  const errors = d.nameOk ? [] : [`${d.rel}: file name must be ${d.rule} (English, lower case, words joined by -).`];
  if (!d.front) return [...errors, `${d.rel}: no front matter. Start it with ---, description: Read when …, ---.`];
  if (!/^Read when \S/.test(d.description)) errors.push(`${d.rel}: description must start with "Read when" (English, when to read this doc).`);
  if (d.kind === "topic" && !d.paths.length) errors.push(`${d.rel}: no paths. List the code that needs this topic read first (paths: then "  - <glob>" lines).`);
  return errors;
}

// The lines of a page without its code blocks, fenced or by indentation. Four more spaces than the text around them make a
// code block only after a blank line, a heading or another block; in a list the text begins behind the item's sign.
function withoutBlocks(text) {
  const prose = [];
  const items = []; // where the text of each list item around this line begins
  let fence = null, fresh = true, code = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^[ \t]+/, (space) => space.replace(/\t/g, "    "));
    const mark = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)*(`{3,}(?=[^`]*$)|~{3,})\s*(.*)$/.exec(line);
    if (fence) {
      if (mark?.[1].startsWith(fence) && !mark[2]) { fence = null; fresh = true; }
      continue;
    }
    if (!line.trim()) { prose.push(""); fresh = true; continue; }
    const indent = line.search(/\S/);
    const item = /^ *(?:[-*+]|\d+[.)]) +(?=\S)/.exec(line);
    const heading = /^ {0,3}#{1,6}\s/.test(line);
    if (fresh || item || heading) while (items.length && items.at(-1) > indent) items.pop();
    code = (fresh || code) && indent >= (items.at(-1) ?? 0) + 4;
    if (code) { fresh = false; continue; }
    if (mark) { fence = mark[1]; continue; }
    if (item) items.push(item[0].length);
    prose.push(line);
    fresh = heading;
  }
  return prose.join("\n");
}

// What the links and pictures of a page point to, as written: [..](x) and "[name]: x", not those in code or comments, and
// not where a \ takes a bracket its meaning. HTML tags are not read.
export function linksOf(text) {
  const bare = withoutBlocks(text)
    .replace(/(?<![\\`])(`+)(?!`)(?:(?!\n\s*\n)[\s\S])*?(?<!`)\1(?!`)/g, "").replace(/<!--[\s\S]*?-->|<pre\b[\s\S]*?<\/pre>/gi, "");
  const links = [];
  const token = /\\[\s\S]|\n\s*\n|\[|\](?:\(\s*(?:<([^<>\n]*)>|((?:\\.|[^\s()<>\\]|\((?:\\.|[^\s()\\])*\))+))(?=\s*\)|\s+["'(]))?/g;
  let open = 0; // brackets that wait for their other half: a link's words may hold a picture
  for (const m of bare.matchAll(token)) {
    if (m[0] === "[") open++;
    else if (m[0].startsWith("\n")) open = 0;
    else if (m[0].startsWith("]") && open > 0) {
      open--;
      links.push(m[1] ?? m[2]);
    }
  }
  const reference = /^ {0,3}\[(?!\^)[^\]\n]+\]:[ \t]*(?:<([^<>\n]*)>|(\S+))[ \t]*(?:"[^"\n]*"|'[^'\n]*'|\([^()\n]*\))?[ \t]*$/gm;
  return [...links, ...[...bare.matchAll(reference)].map((m) => m[1] ?? m[2])].filter(Boolean);
}

// The file or folder of the project that a link on a page points to, or null: a web address, a heading of the page itself,
// a path from the top of the site, a place outside the project.
export function linkTarget(page, link) {
  if (/^([a-z][a-z0-9+.-]*:|[#?/]|$)/i.test(link)) return null;
  let file = link.replace(/\\([!-/:-@[-`{-~])/g, "$1").replaceAll("&amp;", "&").replace(/[?#].*$/, "");
  try { file = decodeURIComponent(file); } catch {} // a % that is no code stands for itself
  const rel = path.posix.join(path.posix.dirname(page), file).replace(/\/$/, "");
  return rel === "." || rel === ".." || rel.startsWith("../") ? null : rel;
}

// The links of wiki pages to files that a clone would not have: { page, link }. Told by the names git has and does not
// ignore, not by the disk: a link to docs/raw/ or with another case works on one computer and not on the next. A submodule
// or a linked folder is one name for git, which says nothing of what is below it, so any link into it is right.
export function brokenLinks(root) {
  const links = collectDocs(root).filter((d) => d.kind === "wiki").flatMap((d) =>
    linksOf(readFileSync(path.join(root, d.rel), "utf8")).map((link) => ({ page: d.rel, link, target: linkTarget(d.rel, link) })).filter((l) => l.target));
  if (!links.length) return [];
  const names = notIgnored(root)?.map((f) => f.replace(/\/$/, "").normalize());
  const files = new Set(names), folders = new Set(names?.flatMap(parents));
  const there = names ? (rel) => files.has(rel) || folders.has(rel) || parents(rel).some((dir) => files.has(dir) && statSync(path.join(root, dir), { throwIfNoEntry: false })?.isDirectory()) : (rel) => exactExists(root, rel);
  return links.filter((l) => !there(l.target.normalize())).map(({ page, link }) => ({ page, link }));
}
const parents = (rel) => rel.split("/").slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join("/"));

// Topics that are gone since `before` ([{ rel, text }], the topics at the commit to compare with) without all their paths:
// each file an entry named must be named by a wiki page, or by a path that a topic got since. A path a topic had all along
// does not count: that code asked for one doc more. Told by files, not by the words of the entry, so a topic can be split
// over pages. An entry whose code is gone needs nothing.
export function lostPaths(root, before) {
  if (!docsOn(root)) return [];
  const docs = collectDocs(root).filter((d) => d.kind !== "adr");
  const gone = before.filter((b) => !docs.some((d) => d.rel === b.rel));
  if (!gone.length) return [];
  const files = projectFiles(root);
  const had = new Map(before.map((b) => [b.rel, frontMatter(b.text)?.paths ?? []]));
  const now = docs.flatMap((d) => d.paths.filter((p) => !had.get(d.rel)?.includes(p)));
  return gone.flatMap(({ rel, text }) => (frontMatter(text)?.paths ?? []).flatMap((p) => {
    const left = files.find((f) => matches(f, p) && !now.some((n) => matches(f, n)));
    return left ? [`${rel} is gone, but no page took over its path ${p} (for example ${left}): that code can now change without reading what the topic said. Put it under paths: of the wiki page that has it now.`] : [];
  }));
}

// What is wrong with the docs, as messages that say how to fix it. Nothing is checked until docsOn(root).
export function docErrors(root) {
  const errors = [];
  if (!docsOn(root)) return errors;
  const files = projectFiles(root);
  {
    const lang = docsLanguage(root) in SCRIPT ? docsLanguage(root) : "en";
    for (const d of collectDocs(root)) {
      errors.push(...(d.kind === "wiki" ? wikiErrors(d, lang) : recordErrors(d)));
      if (d.kind === "adr") continue;
      for (const p of d.paths) {
        if (!files.some((f) => matches(f, p))) errors.push(`${d.rel}: paths entry ${p} matches no file. Fix it to point at the current code.`);
      }
    }
    for (const { page, link } of brokenLinks(root)) errors.push(`${page}: link ${clip(link)} leads to no file that is in git, or to one with other upper and lower case. Point it at the file as it is named now, or take the link out.`);
    const want = indexText(root);
    const blocked = indexBlocker(root);
    const have = !blocked && exactExists(root, INDEX) ? readFileSync(path.join(root, INDEX), "utf8") : null;
    if (blocked) errors.push(`${INDEX} cannot be generated: ${blocked}. Rename it, then run npm run docs:index.`);
    else if (hasOldIndex(root)) errors.push(`${OLD_INDEX} is the index of an earlier release; it moved to ${INDEX}. Run npm run docs:index, which moves it.`);
    else if (have === null) errors.push(`${INDEX} is missing. Run npm run docs:index.`);
    else if (have !== want) {
      const listed = [...have.matchAll(/\]\(([^)]+\.md)\)/g)].map((m) => path.posix.join(WIKI, m[1])).filter((f) => f.startsWith("docs/"));
      const docs = collectDocs(root).map((d) => d.rel);
      const missing = docs.filter((d) => !listed.includes(d));
      const gone = listed.filter((d) => !docs.includes(d));
      const what = [missing.length && `missing ${missing.join(", ")}`, gone.length && `lists removed ${gone.join(", ")}`].filter(Boolean).join("; ");
      errors.push(`${INDEX} is out of date${what ? ` (${what})` : " (a title or description changed, or the first or last policy, glossary, screen or plan came or went)"}. Run npm run docs:index.`);
    }
  }
    // Project doc bodies stay out of every session: no CLAUDE.md imports docs/, PLAN.md or product/ (AGENTS.md is fine).
    for (const file of files.filter((f) => path.basename(f) === "CLAUDE.md").sort()) {
      let fenced = false;
      for (const line of readFileSync(path.join(root, file), "utf8").split("\n")) {
        if (/^(```|~~~)/.test(line)) fenced = !fenced;
        if (fenced) continue;
        for (const m of line.replace(/`[^`]*`/g, "").matchAll(/(?:^|\s)@(\S+)/g)) {
          if (m[1].startsWith("~") || path.isAbsolute(m[1]) || path.basename(m[1]) === "AGENTS.md") continue;
          const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1]));
          if (!/^(docs\/|product\/|PLAN\.md$)/.test(target)) continue;
          errors.push(`${file}: @${m[1]} puts a doc body into every session. Keep only @AGENTS.md; docs are listed at session start and read when needed.`);
        }
      }
    }
  return errors;
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  const root = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, "..", ".."));
  const blocked = writeIndex(root);
  if (blocked) { console.error(`${INDEX} not written: ${blocked}. Rename it to use pmaster's index.`); process.exitCode = 1; }
  else console.log(`${INDEX} written`);
}
