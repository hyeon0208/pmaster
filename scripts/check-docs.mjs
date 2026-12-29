#!/usr/bin/env node
// Compares each translation <name>.<lang>.md with its English base <name>.md:
// same heading levels in the same order, the same number of code blocks, links and tables in each section, and an
// `<!-- updated: YYYY-MM-DD -->` date not older than the base.
// Also: every skill named in the SKILLS.md table has .claude/skills/<name>/SKILL.md, and every path on a
// `- Example:` (or `- 본보기:`) line of docs/reference-code/**/*.md exists (pmx-adopt: references point at existing code).
// docs/reference-code/ is read only by the AI, so it is English only (ai-docs-english): in pmaster any
// <name>.<lang>.md there fails. A connected project may still have those of an older release: there they are compared.
// docs-guard: docs/wiki, docs/topics and docs/adr front matter, docs/wiki/index.md up to date, and no CLAUDE.md importing doc bodies
// (scripts/lib/docs-index.mjs). A topic doc that is gone since the merge-base left its paths on a wiki page.
// docs/pmaster/documents.md (pmaster's guide, marked <!-- pmaster:documents -->) names every file under .pmaster/ that the
// scripts name literally (records-cleanup), in a connected project ("adopted") only pmaster's own scripts. A project's own
// file there without the mark is not checked.
// product/experts/*.md (fitted-guides): a known expert, short, in docsLanguage, sentences only.
// The design canvas, when the project has one (scripts/lib/design-canvas.mjs).
// Usage: node scripts/check-docs.mjs [root]
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { canvasProblems } from "./lib/design-canvas.mjs";
import * as docsIndex from "./lib/docs-index.mjs";
import { gitConfig } from "./lib/git-config.mjs";
import { PMASTER_SCRIPTS } from "./lib/protected-paths.mjs";
import { git, resolveBase } from "./lib/verify/git.mjs";

const { docErrors, docsLanguage } = docsIndex;

const root = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, ".."));
const BASES = ["README.md", ...["README", "how-it-works", "documents", "configuration"].map((f) => `docs/pmaster/${f}.md`)];
const LANG = /^[a-z]{2}(-[A-Z]{2})?$/;

function headings(text) {
  const out = [];
  let fenced = false;
  for (const line of text.split("\n")) {
    if (/^(```|~~~)/.test(line)) fenced = !fenced;
    const m = !fenced && /^(#{1,6})\s+(.*)$/.exec(line);
    if (m) out.push({ level: m[1].length, text: line.trim() });
  }
  return out;
}

// Per section (index 0 = before the first heading): fenced code blocks, links ([..](..) and ![..](..), not inside
// code) and tables (a run of lines starting with "|"). A translation keeps the base's numbers in each section.
function sections(text) {
  const out = [{ code: 0, link: 0, table: 0 }];
  let fenced = false, inTable = false;
  for (const line of text.split("\n")) {
    const cur = out.at(-1);
    if (/^(```|~~~)/.test(line)) {
      if (!fenced) cur.code++;
      fenced = !fenced;
      inTable = false;
      continue;
    }
    if (fenced) continue;
    if (/^#{1,6}\s+/.test(line)) {
      out.push({ code: 0, link: 0, table: 0 });
      inTable = false;
      continue;
    }
    const table = /^\s*\|/.test(line);
    if (table && !inTable) cur.table++;
    inTable = table;
    cur.link += (line.replace(/`[^`]*`/g, "").match(/!?\[[^\]]*\]\([^)]*\)/g) ?? []).length;
  }
  return out;
}

const KINDS = { code: ["code block", "code blocks"], link: ["link", "links"], table: ["table", "tables"] };
const many = (n, kind) => `${n} ${KINDS[kind][n === 1 ? 0 : 1]}`;

const updated = (text) => /<!--\s*updated:\s*(\d{4}-\d{2}-\d{2})\s*-->/.exec(text)?.[1];

const refRoot = path.join(root, "docs", "reference-code");
const mdFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? mdFiles(path.join(dir, e.name)) : e.name.endsWith(".md") ? [path.join(dir, e.name)] : []);
const refFiles = existsSync(refRoot) ? mdFiles(refRoot) : [];
const refBases = refFiles.map((f) => path.relative(root, f)).filter((f) => !/\.[^./]+\.md$/.test(f));

// pmaster itself: no project gets the installer.
const pmaster = existsSync(path.join(root, "scripts", "lib", "install", "install.mjs"));

// The topic docs at the commit verify compares with: { rel, text }. None outside a git repository.
function topicsBefore() {
  for (const k of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete process.env[k]; // set inside git hooks: root says which repository
  let config = {};
  try { config = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")); } catch {}
  const { mergeBase } = resolveBase(root, gitConfig(config).mergeInto);
  if (!mergeBase) return [];
  return git(root, ["ls-tree", "--name-only", "-z", mergeBase, "docs/topics/"]).out.split("\0").filter((f) => f.endsWith(".md") && !/README(\.[^.]+)?\.md$/.test(f))
    .map((rel) => ({ rel, text: git(root, ["show", `${mergeBase}:./${rel}`]).out + "\n" })); // git() trims the last newline
}

const errors = [];
if (pmaster) for (const f of refFiles.filter((f) => /\.[^./]+\.md$/.test(f)))
  errors.push(`${path.relative(root, f)}: only the AI reads docs/reference-code, so it is English only. Delete this translation and write the English file.`);
let stale = false;
for (const base of pmaster ? BASES : [...BASES, ...refBases]) {
  const basePath = path.join(root, base);
  if (!existsSync(basePath)) continue;
  const dir = path.dirname(basePath);
  const stem = path.basename(base, ".md");
  const baseText = readFileSync(basePath, "utf8");
  const baseHeads = headings(baseText);
  const baseSections = sections(baseText);
  const baseDate = updated(baseText);
  const fix = `Make its headings match ${base} (same levels, same order), then set its <!-- updated: YYYY-MM-DD --> line.`;

  const before = errors.length;
  for (const file of readdirSync(dir)) {
    const m = new RegExp(`^${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.([^.]+)\\.md$`).exec(file);
    if (!m || !LANG.test(m[1])) continue;
    const rel = path.relative(root, path.join(dir, file));
    const text = readFileSync(path.join(dir, file), "utf8");
    const heads = headings(text);
    const n = Math.max(heads.length, baseHeads.length);
    let sameHeadings = true;
    for (let i = 0; i < n; i++) {
      const a = baseHeads[i], b = heads[i];
      if (a?.level === b?.level) continue;
      const got = b ? `"${b.text}" (level ${b.level})` : "missing";
      const want = a ? `level ${a.level} like "${a.text}"` : "no heading";
      errors.push(`${rel}: heading ${i + 1} is ${got} but ${base} has ${want}. ${fix}`);
      sameHeadings = false;
      break;
    }
    // Section counts are compared only when the headings line up; otherwise the heading error says what to fix.
    if (sameHeadings) {
      const mine = sections(text);
      baseSections.forEach((want, i) => {
        const where = i === 0 ? "the part before the first heading" : `section "${heads[i - 1].text}"`;
        for (const kind of Object.keys(KINDS)) {
          if (mine[i][kind] === want[kind]) continue;
          errors.push(`${rel}: ${where} has ${many(mine[i][kind], kind)} but ${base} has ${want[kind]}. Translate the same ${KINDS[kind][1]} as ${base} in that section, then set its <!-- updated: YYYY-MM-DD --> line.`);
        }
      });
    }
    const date = updated(text);
    if (!date) errors.push(`${rel}: no <!-- updated: YYYY-MM-DD --> line. Add it under the title.`);
    else if (baseDate && date < baseDate)
      errors.push(`${rel}: updated ${date} is older than ${base} (${baseDate}). Bring the translation up to date, then set the date.`);
  }
  if (refBases.includes(base) && errors.length > before) stale = true;
}
if (stale) errors.push(`docs/reference-code: only the AI reads it, in English. Instead of updating the translations above you may delete them, with the "Languages:" line of their English files.`);

const skillsPath = path.join(root, "SKILLS.md");
if (existsSync(skillsPath)) {
  for (const line of readFileSync(skillsPath, "utf8").split("\n")) {
    const cells = line.split("|").slice(1, -1);
    if (cells.length < 2) continue;
    for (const m of cells.at(-1).matchAll(/`([a-z0-9-]+)`/g)) {
      if (!existsSync(path.join(root, ".claude", "skills", m[1], "SKILL.md")))
        errors.push(`SKILLS.md: skill ${m[1]} has no .claude/skills/${m[1]}/SKILL.md. Add the skill or remove its row.`);
    }
    // skill-chain: a row with a GitHub source is an imported skill. Its SKILL.md names the pinned source, the license
    // and that pmaster modified it, and THIRD_PARTY_NOTICES.md carries that repository's notice.
    const src = /https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\S*/.exec(cells.slice(0, -1).join("|"));
    const name = /`([a-z0-9-]+)`/.exec(cells.at(-1))?.[1];
    if (!src || !name) continue;
    const url = src[0];
    if (!/\/tree\/[0-9a-f]{40}\//.test(url)) errors.push(`SKILLS.md: skill ${name} source ${url} has no 40-character commit (…/tree/<sha>/…). Pin the commit the skill was taken from.`);
    const file = path.join(root, ".claude", "skills", name, "SKILL.md");
    if (existsSync(file)) {
      const text = readFileSync(file, "utf8");
      if (!text.includes(`Source: ${url}`)) errors.push(`.claude/skills/${name}/SKILL.md: no "Source: ${url}" line. Add the source line under the title.`);
      if (!/^Source: .*\bLicense: \S/m.test(text)) errors.push(`.claude/skills/${name}/SKILL.md: the source line has no "License: <name>". Add the license.`);
      if (!/^Source: .*\bModified for pmaster: \S/m.test(text)) errors.push(`.claude/skills/${name}/SKILL.md: the source line has no "Modified for pmaster: <summary>". Say what was changed.`);
    }
    const notices = path.join(root, "THIRD_PARTY_NOTICES.md");
    if (!existsSync(notices) || !readFileSync(notices, "utf8").includes(src[1]))
      errors.push(`THIRD_PARTY_NOTICES.md: no notice for ${src[1]} (skill ${name}). Add its copyright line and license text.`);
  }
}

{
  for (const file of refFiles) {
    const rel = path.relative(root, file);
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (!/^\s*- (Example|본보기):/.test(line)) continue;
      for (const m of line.matchAll(/`([^`]+)`/g)) {
        if (m[1].startsWith("/") || /(^|\/)\.\.(\/|$)/.test(m[1]))
          errors.push(`${rel}: example ${m[1]} must be a path inside the project, relative to its root.`);
        else if (!existsSync(path.join(root, m[1])))
          errors.push(`${rel}: example ${m[1]} does not exist. The code moved or was removed; Fix the reference to point at the current file.`);
      }
    }
  }
}

errors.push(...docErrors(root), ...(docsIndex.lostPaths?.(root, topicsBefore()) ?? [])); // a project may keep an older docs-index.mjs, which has no lostPaths
errors.push(...canvasProblems(root));

// product/experts/ (pmx-fit): one or two sentences per expert in docsLanguage, so a person can judge them and the model
// is not told how to work. README.md there records that there are none and why.
const fitDir = path.join(root, "product", "experts");
if (existsSync(fitDir) && !lstatSync(fitDir).isDirectory()) errors.push("product/experts: a link or a file, not a folder. Make it a plain folder in this project.");
else if (existsSync(fitDir)) {
  const MAX = 600;
  const guides = path.join(root, "docs", "experts");
  const experts = existsSync(guides) ? readdirSync(guides).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)) : [];
  const lang = docsLanguage(root);
  // Mostly in the language's own script: product names in another script pass, a sentence does not. For ko and zh a
  // Latin word counts as one letter, or a few technology names would outweigh the sentence around them.
  const count = (text, re) => (text.match(re) ?? []).length;
  const own = { ko: /\p{Script=Hangul}/gu, zh: /\p{Script=Han}/gu }[lang];
  const written = (text) => own
    ? count(text, own) >= 0.4 * count(text.replace(/\p{Script=Latin}+/gu, "a"), /\p{L}/gu)
    : count(text, /\p{Script=Latin}/gu) >= 0.7 * count(text, /\p{L}/gu);
  for (const file of readdirSync(fitDir)) {
    if (file === "README.md" || file.startsWith(".")) continue;
    const add = (why) => errors.push(`product/experts/${file}: ${why}`);
    if (!file.endsWith(".md") || !experts.includes(file.slice(0, -3))) { add(`no expert guide docs/experts/${file}, so nothing reads it. Name it after one of: ${experts.join(", ")}.`); continue; }
    if (!lstatSync(path.join(fitDir, file)).isFile()) { add("not a plain file (a link or a folder). Write the sentences here."); continue; }
    const text = readFileSync(path.join(fitDir, file), "utf8").trim();
    if (!text) { add("empty. Write one or two sentences or delete the file."); continue; }
    const n = [...text].length;
    if (n > MAX) add(`${n} characters, at most ${MAX}. Keep the one or two sentences that matter most.`);
    if (/<!--|[\p{Cf}\p{Co}\u{E0100}-\u{E01EF}]/u.test(text)) add("has text a person does not see (an HTML comment or invisible characters). Remove it.");
    if (!written(text)) add(`not written in the docsLanguage of workflow.config.json (${lang}). A person has to be able to judge it; rewrite it with pmx-fit.`);
    if (/^#{1,6}\s|^(={3,}|-{3,})\s*$/m.test(text)) add("has a heading. Sentences only.");
    if (/^[\s>]*\d{1,2}[.)]\s/m.test(text)) add("has numbered steps. Say the viewpoint, not how to work.");
    if (/^\s*\||^[\s:|-]*-\s*\|[\s:|-]*$/m.test(text)) add("has a table. Sentences only.");
  }
}

// The documents guide follows the scripts: a file under .pmaster/ that a script names as a literal path, or as
// path.join(…) parts, must appear in it by its whole path. Names built at run time are not seen.
const guide = path.join(root, "docs", "pmaster", "documents.md");
const scriptsDir = path.join(root, "scripts");
const guideText = existsSync(guide) ? readFileSync(guide, "utf8") : "";
if (guideText.includes("<!-- pmaster:documents -->") && existsSync(scriptsDir)) {
  const text = guideText;
  const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "test" || e.name === "node_modules" ? [] : files(p);
    return /\.(mjs|js|sh)$/.test(e.name) || !e.name.includes(".") ? [p] : [];
  });
  // A connected project's own scripts are not pmaster's, and neither are the files they keep.
  let adopted = false;
  try { adopted = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")).adopted === true; } catch {}
  const ours = (f) => !adopted || f.startsWith(path.join(scriptsDir, "lib") + path.sep) || PMASTER_SCRIPTS.includes(path.relative(scriptsDir, f));
  const missing = new Map();
  for (const f of files(scriptsDir).filter(ours)) {
    const src = readFileSync(f, "utf8");
    // Whole paths (".pmaster/state/red.json"), so a short name that appears elsewhere in the guide does not count.
    const names = [
      ...[...src.matchAll(/\.pmaster\/((?:[\w.-]+\/)*[\w.-]*[\w-])/g)].map((m) => `.pmaster/${m[1]}`),
      ...[...src.matchAll(/join\([^)]*?["']\.pmaster["']((?:\s*,\s*["'][\w.-]+["'])+)/g)].map((m) => `.pmaster/${[...m[1].matchAll(/["']([\w.-]+)["']/g)].map((x) => x[1]).join("/")}`),
    ];
    for (const n of names) if (!text.includes(n) && !missing.has(n)) missing.set(n, path.relative(root, f));
  }
  for (const [n, f] of missing) errors.push(`docs/pmaster/documents.md: ${f} names ${n}, but the guide does not list it. Add a row for it.`);
}

for (const e of errors) console.error(e);
process.exit(errors.length ? 1 : 0);
