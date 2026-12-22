#!/usr/bin/env node
// Duplicate skills (skill-chain): skills that do the same job confuse the model and fill its context.
// Range: every .claude/skills/*/SKILL.md in the project (sub-folders too), ~/.claude/skills, and the skills of the
// plugins turned on in ~/.claude/settings.json. Two skills are duplicates when they share a name, or when their
// descriptions share enough words (Jaccard over content words >= THRESHOLD). Pairs inside one plugin or inside
// pmaster's built-in set are skipped (they are designed together). For each pair one skill is recommended to keep:
// built-in > project folder > user > plugin; on a tie, the longer (more specific) description. Nothing is merged.
// Usage: node scripts/check-skills.mjs [root]   exit 0 none, 1 duplicates. Not part of verify or CI: the result
// depends on the person's own skills and plugins.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const THRESHOLD = 0.3;
export const BUILTIN = new Set(["pmx-run", "pmx-start", "pmx-adopt", "pmx-plan", "pmx-interview", "pmx-grill", "pmx-restate", "pmx-fit", "pmx-tdd",
  "pmx-review", "pmx-architecture", "pmx-correct", "verify", "design-sync", "be-feat", "fe-feat", "infra-check"]);
// The job of each built-in skill, as words a skill doing the same job uses in its name or description. Word overlap
// alone misses them (the originals of the imported skills score 0.10-0.18), so a project, user or plugin skill that
// names one of these jobs is reported against the built-in skill.
export const JOBS = {
  "pmx-tdd": /\btdd\b|test[- ]driven|red[- ]green/i,
  "pmx-grill": /\bgrill/i,
  "pmx-interview": /\binterview[- ]me\b|interview (the )?user|one[- ]question[- ]at[- ]a[- ]time/i,
  "pmx-review": /\bcode[- ]review/i,
  "pmx-architecture": /deep modules?|codebase[- ]design|\bseams?\b/i,
  "pmx-restate": /in[- ]your[- ]own[- ]words|restate/i,
  "verify": /verification (before|loop)|collect evidence/i,
  "pmx-plan": /acceptance criteria|\bwrite (a )?spec\b|spec[- ]driven/i,
};
const RANK = { builtin: 0, project: 1, user: 2, plugin: 3 };
const STOP = new Set(("the and for with when use used uses using this that from into your you are any its not but can each one all " +
  "skill skills claude user users asked ask asks about how what which them they their also only like such then than read run runs " +
  "make makes work task tasks file files code project").split(" "));

function frontmatter(file) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(readFileSync(file, "utf8").replace(/\r\n/g, "\n"))?.[1] ?? "";
  const field = (k) => {
    const m = new RegExp(`^${k}:[ \\t]*(.*)$((?:\\n[ \\t]+.*)*)`, "m").exec(fm);
    if (!m) return "";
    // A YAML block (`>` or `|`) or a plain value continued on indented lines.
    const head = /^[>|][+-]?$/.test(m[1].trim()) ? "" : m[1];
    return `${head} ${m[2]}`.replace(/\s+/g, " ").trim().replace(/^["']|["']$/g, "");
  };
  return { name: field("name") || path.basename(path.dirname(file)), description: field("description") };
}

function skillDirs(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(path.join(dir, d.name, "SKILL.md")))
    .map((d) => path.join(dir, d.name, "SKILL.md"));
}

// Every .claude/skills folder under root, skipping node_modules, .git and build output.
function projectSkillFiles(root) {
  const out = [];
  const walk = (dir, depth) => {
    if (depth > 6) return;
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (!e.isDirectory() || ["node_modules", ".git", "build", "dist", ".gradle", ".pmaster"].includes(e.name)) continue;
      const p = path.join(dir, e.name);
      if (e.name === ".claude") out.push(...skillDirs(path.join(p, "skills")));
      else walk(p, depth + 1);
    }
  };
  walk(root, 0);
  return out;
}

function readJson(f) { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } }

export function collect(root, home = os.homedir()) {
  const skills = [];
  for (const file of projectSkillFiles(root)) {
    const s = frontmatter(file);
    const top = /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(path.relative(root, file).split(path.sep).join("/"));
    skills.push({ ...s, file, layer: top && BUILTIN.has(s.name) ? "builtin" : "project", group: top && BUILTIN.has(s.name) ? "pmaster" : file });
  }
  for (const file of skillDirs(path.join(home, ".claude", "skills"))) skills.push({ ...frontmatter(file), file, layer: "user", group: file });
  const enabled = readJson(path.join(home, ".claude", "settings.json"))?.enabledPlugins ?? {};
  const installed = readJson(path.join(home, ".claude", "plugins", "installed_plugins.json"))?.plugins ?? {};
  for (const [id, entries] of Object.entries(installed)) {
    if (enabled[id] !== true) continue;
    const e = Array.isArray(entries) ? entries[0] : entries;
    if (!e?.installPath) continue;
    for (const file of skillDirs(path.join(e.installPath, "skills"))) skills.push({ ...frontmatter(file), file, layer: "plugin", group: id, plugin: id });
  }
  return skills;
}

const words = (t) => new Set(t.toLowerCase().split(/[^a-z0-9가-힣]+/).map((w) => w.replace(/(ing|es|s)$/, "")).filter((w) => w.length >= 3 && !STOP.has(w)));
export function similarity(a, b) {
  const x = words(a), y = words(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / (x.size + y.size - both);
}

const label = (s) => `${s.name} (${s.layer}${s.plugin ? ` ${s.plugin}` : ""})`;
function keep(a, b) {
  if (RANK[a.layer] !== RANK[b.layer]) return RANK[a.layer] < RANK[b.layer] ? a : b;
  return a.description.length >= b.description.length ? a : b;
}

export function duplicates(skills, threshold = THRESHOLD) {
  const out = [];
  for (let i = 0; i < skills.length; i++) {
    for (let j = i + 1; j < skills.length; j++) {
      const a = skills[i], b = skills[j];
      if (a.group === b.group) continue;
      const same = a.name === b.name;
      const score = similarity(a.description, b.description);
      const job = [[a, b], [b, a]].find(([x, y]) => x.layer === "builtin" && y.layer !== "builtin" && JOBS[x.name]?.test(`${y.name} ${y.description}`));
      if (same || job || score >= threshold) out.push({ a, b, score, same, job: Boolean(job), keep: keep(a, b) });
    }
  }
  return out;
}

export function report(dups) {
  return dups.map((d) => `- ${label(d.a)} and ${label(d.b)}: ${d.same ? "same name" : d.job ? "same job as a built-in skill" : `similar descriptions (${d.score.toFixed(2)})`}; keep ${d.keep.name}, remove or rename the other (${(d.keep === d.a ? d.b : d.a).file})`).join("\n");
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  const root = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, ".."));
  const skills = collect(root);
  const dups = duplicates(skills);
  if (!dups.length) {
    console.log(`check-skills: ${skills.length} skills, no duplicates`);
    process.exit(0);
  }
  console.log(`check-skills: ${dups.length} duplicate pair(s) among ${skills.length} skills\n${report(dups)}`);
  process.exit(1);
}
