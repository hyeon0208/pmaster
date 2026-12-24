#!/usr/bin/env node
// Project docs (docs-guard): topic docs (docs/topics/<name>.md, how it works now) and decision records
// (docs/adr/NNNN-<title>.md, why it was chosen). Each has front matter in one form only, read the same way by the
// hook (scripts/lib/docs-guard.mjs) and the check (scripts/check-docs.mjs):
//   ---
//   description: Read when <situation>.      (English)
//   paths:                                   (topics only: code that needs this doc read first)
//     - backend/src/**/order/**
//   ---
// This module builds docs/INDEX.md from titles and descriptions, finds the docs a file change needs, and lists
// what is wrong with the docs. Usage: node scripts/lib/docs-index.mjs [root]  (writes docs/INDEX.md)
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { activeState } from "./task-state.mjs";

const KINDS = [
  { kind: "topic", dir: "docs/topics", name: /^[a-z0-9]+(-[a-z0-9]+)*\.md$/, rule: "<english-name>.md" },
  { kind: "adr", dir: "docs/adr", name: /^\d{4}-[a-z0-9]+(-[a-z0-9]+)*\.md$/, rule: "NNNN-<english-title>.md" },
];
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

// { description, paths, title } or null when the file has no front matter.
export function frontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text.replace(/\r\n/g, "\n"));
  const title = /^#\s+(.+)$/m.exec(m ? text.slice(m[0].length) : text)?.[1].trim() ?? null;
  if (!m) return null;
  const out = { description: null, paths: null, title };
  let list = null;
  for (const line of m[1].split("\n")) {
    const item = /^\s+-\s+(.+?)\s*$/.exec(line);
    if (item && list) { out[list].push(item[1].replace(/^["']|["']$/g, "")); continue; }
    const kv = /^([a-z]+):\s*(.*?)\s*$/.exec(line);
    list = null;
    if (!kv) continue;
    if (kv[1] === "description") out.description = kv[2] || null;
    if (kv[1] === "paths" && kv[2] === "") { out.paths = []; list = "paths"; }
  }
  return out;
}

// Every topic and decision record: { rel, kind, name, title, description, paths, front }. READMEs are guides, not docs.
export function collectDocs(root) {
  const docs = [];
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
// single plans or screens: a line per feature would make every two feature branches conflict in docs/INDEX.md.
const PLACES = [
  { key: "policy", rel: "product/PRODUCT.md", file: /^product\/PRODUCT\.md$/ },
  { key: "terms", rel: "product/GLOSSARY.md", file: /^product\/GLOSSARY\.md$/ },
  { key: "screens", rel: "frontend/design/", file: /^frontend\/design\/.+\.(html|pen)$/ },
  { key: "plans", rel: "product/features/", file: /^product\/features\/[^/]+\/intent\.md$/ },
];
const PLACE_DIRS = ["product", "frontend/design"];
// The files the places are told from. Files git ignores do not count: a clone (CI) would not have them and find the index
// out of date. New files not added yet count, like a new topic. Outside a git repository: every file.
export function placeFiles(root) {
  const { GIT_DIR, GIT_WORK_TREE, GIT_INDEX_FILE, ...env } = process.env; // set inside git hooks
  const r = spawnSync("git", ["ls-files", "-z", "-co", "--exclude-standard", "--", ...PLACE_DIRS], { cwd: root, encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) return PLACE_DIRS.flatMap((dir) => projectFiles(root, dir));
  return r.stdout.split("\0").filter((f) => f && existsSync(path.join(root, f)));
}

const LABELS = {
  en: { title: "Docs index", intro: "Generated by `npm run docs:index` from each doc's title and description. Do not edit by hand.", places: "Policy, terms, screens and plans", where: "Where", policy: "Product policy", terms: "Glossary (terms and code names)", screens: "Screen designs (a folder per feature)", plans: "Feature plans (a folder per feature: what was planned and why; TASKS.md says whether it is done)", topics: "Topics (how it works now)", adr: "Decisions (why it was chosen)", doc: "Doc", when: "Read when", none: "None yet." },
  ko: { title: "문서 색인", intro: "`npm run docs:index`가 문서마다 제목과 description을 모아 만든다. 손으로 고치지 않는다.", places: "정책, 용어, 화면, 기획", where: "위치", policy: "제품 정책", terms: "용어집 (용어와 코드 이름)", screens: "화면 디자인 (기능마다 폴더 하나)", plans: "기능별 기획 (기능마다 폴더 하나. 무엇을 왜 만들기로 했나. 끝났는지는 TASKS.md에 있다)", topics: "주제 문서 (지금 어떻게 동작하나)", adr: "결정 기록 (왜 그렇게 골랐나)", doc: "문서", when: "언제 읽나", none: "아직 없음." },
  zh: { title: "文档索引", intro: "由 `npm run docs:index` 根据每篇文档的标题和 description 生成。不要手动修改。", places: "政策、术语、界面和规划", where: "位置", policy: "产品政策", terms: "术语表（术语和代码名称）", screens: "界面设计（每个功能一个文件夹）", plans: "功能规划（每个功能一个文件夹：计划做什么、为什么；是否完成见 TASKS.md）", topics: "主题文档（现在如何运作）", adr: "决策记录（为什么这样选择）", doc: "文档", when: "何时阅读", none: "暂无。" },
};

export function docsLanguage(root) {
  try { return JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")).docsLanguage ?? "en"; } catch { return "en"; }
}

const cell = (s) => String(s).replaceAll("|", "\\|");

// files: what the places are told from; an installer passes the files it is about to write.
export function indexText(root, lang = docsLanguage(root), docs = collectDocs(root), files = placeFiles(root)) {
  const L = LABELS[lang] ?? LABELS.en;
  const places = PLACES.map((p) => `| ${L[p.key]} | ${files.some((f) => p.file.test(f)) ? `[${p.rel}](../${p.rel})` : `${p.rel}: ${L.none}`} |`);
  const table = (kind) => {
    const rows = docs.filter((d) => d.kind === kind);
    if (!rows.length) return [L.none];
    return [`| ${L.doc} | ${L.when} |`, "|---|---|", ...rows.map((d) => `| [${cell(d.title)}](${d.rel.slice("docs/".length)}) | ${cell(d.description)} |`)];
  };
  return [`# ${L.title}`, "", INDEX_MARK, "", L.intro, "", `## ${L.places}`, "", `| ${L.doc} | ${L.where} |`, "|---|---|", ...places, "", `## ${L.topics}`, "", ...table("topic"), "", `## ${L.adr}`, "", ...table("adr"), ""].join("\n");
}

// Marks for the files pmaster writes. The guard and the check are on only when one of them is in a file with exactly
// that name (a case-insensitive disk also finds docs/index.md for docs/INDEX.md), so a connected project's own docs/
// is never checked, blocked or overwritten until it opts in with npm run docs:index.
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
export const docsOn = (root) => hasMark(root, "docs/INDEX.md", INDEX_MARK) || hasMark(root, "docs/topics/README.md", GUIDE_MARK);

// Why docs/INDEX.md cannot be written: a file of the project's own is there (any case of index.md without the mark).
export function indexBlocker(root) {
  let names = [];
  try { names = readdirSync(path.join(root, "docs")); } catch { return null; }
  const own = names.find((n) => n.toLowerCase() === "index.md" && !(n === "INDEX.md" && hasMark(root, "docs/INDEX.md", INDEX_MARK)));
  return own ? `docs/${own} is the project's own file` : null;
}

// Writes docs/INDEX.md unless the project has its own index file there. Returns null or the reason it was not written.
export function writeIndex(root) {
  const blocked = indexBlocker(root);
  if (blocked) return blocked;
  mkdirSync(path.join(root, "docs"), { recursive: true });
  writeFileSync(path.join(root, "docs", "INDEX.md"), indexText(root));
  return null;
}

// Files a person or agent changes without reading anything: docs themselves, planning and task records.
const FREE = [/^docs\//, /^TASKS\.md$/, /^\.pmaster\//, /^product\//];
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
    if (d.kind !== "topic") continue;
    const hit = d.paths.find((p) => matches(rel, p));
    if (hit) add(d.rel, `paths ${hit}`);
  }
  const state = activeState(root);
  if (state?.feature) for (const f of ["intent.md", "acceptance.json", "progress.md"]) add(`product/features/${state.feature.slug}/${f}`, `feature ${state.feature.slug} in progress`);
  if (PLAN_PATHS.some((p) => matches(rel, p))) add("PLAN.md", "technology choice");
  return out;
}

// What is wrong with the docs, as messages that say how to fix it. Nothing is checked until docsOn(root).
export function docErrors(root) {
  const errors = [];
  if (!docsOn(root)) return errors;
  const files = projectFiles(root);
  {
    for (const d of collectDocs(root)) {
      if (!d.nameOk) errors.push(`${d.rel}: file name must be ${d.rule} (English, lower case, words joined by -).`);
      if (!d.front) { errors.push(`${d.rel}: no front matter. Start it with ---, description: Read when …, ---.`); continue; }
      if (!/^Read when \S/.test(d.description)) errors.push(`${d.rel}: description must start with "Read when" (English, when to read this doc).`);
      if (d.kind !== "topic") continue;
      if (!d.paths.length) errors.push(`${d.rel}: no paths. List the code that needs this topic read first (paths: then "  - <glob>" lines).`);
      for (const p of d.paths) {
        if (!files.some((f) => matches(f, p))) errors.push(`${d.rel}: paths entry ${p} matches no file. Fix it to point at the current code.`);
      }
    }
    const indexFile = path.join(root, "docs", "INDEX.md");
    const want = indexText(root);
    const blocked = indexBlocker(root);
    const have = !blocked && exactExists(root, "docs/INDEX.md") ? readFileSync(indexFile, "utf8") : null;
    if (blocked) errors.push(`docs/INDEX.md cannot be generated: ${blocked}. Rename it, then run npm run docs:index.`);
    else if (have === null) errors.push("docs/INDEX.md is missing. Run npm run docs:index.");
    else if (have !== want) {
      const listed = [...have.matchAll(/\]\(((?:topics|adr)\/[^)]+)\)/g)].map((m) => `docs/${m[1]}`);
      const docs = collectDocs(root).map((d) => d.rel);
      const missing = docs.filter((d) => !listed.includes(d));
      const gone = listed.filter((d) => !docs.includes(d));
      const what = [missing.length && `missing ${missing.join(", ")}`, gone.length && `lists removed ${gone.join(", ")}`].filter(Boolean).join("; ");
      errors.push(`docs/INDEX.md is out of date${what ? ` (${what})` : " (a title or description changed, or the first or last policy, glossary, screen or plan came or went)"}. Run npm run docs:index.`);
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
  if (blocked) { console.error(`docs/INDEX.md not written: ${blocked}. Rename it to use pmaster's index.`); process.exitCode = 1; }
  else console.log("docs/INDEX.md written");
}
