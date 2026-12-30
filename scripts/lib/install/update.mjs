#!/usr/bin/env node
// pmx-update engine (T-018). It runs from the pmaster release being installed (scripts/pmx-update clones it into a temp
// folder), so this release's file layout and setting renames are the ones applied to the project.
// Default: preview only. `--yes <digest>`: the digest the preview printed, so what is written is what the person saw;
// then a new branch, the files, the merged workflow.config.json, the record, staging and the project's scripts/verify.
// Files the project changed are kept unless the person chooses otherwise; nothing outside pmaster's files and blocks
// is touched. Changes that weaken a safety check need --accept-weaker as well. Why and how: docs/wiki/architecture/pmx-update.md.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { collectDocs, docsOn, GUIDE_MARK, hasOldIndex, INDEX, indexBlocker, indexText, OLD_INDEX, ownWiki } from "../docs-index.mjs";
import { fromOldKeys, gitConfig, isAgentSession, oldKeysIn, withMode } from "../git-config.mjs";
import { protectedRow } from "../protected-paths.mjs";
import { OFFICIAL_SOURCE, RECORD, compareVersions, recordedSource, newer, parseVersion, readRecord, releases } from "../update/notice.mjs";
import { BLOCK_MARKS, adoptBlocks, adoptFiles, fileOnPath, linkOnPath, usageFolderFiles } from "./adopt.mjs";
import { normalize } from "./answers.mjs";
import { ciChanges } from "./ci-changes.mjs";
import { CODEX_HOOKS, PMASTER, between, foldersOf, initIgnoreBlock, json, OLD_USAGE, owned, OWN_RAW_NOTE, ownRaw, ownTemplates, planFiles, recordText, sha256, skillsFor, trackedFiles, under, USAGE_DIR, withIgnoreBlock, workflowConfig } from "./install.mjs";
import { dumpText, ownPlan } from "./old-plan.mjs";

const CHOICES = ["keep", "new", "merge"];
// The guides that turn the docs check on. Only projects from before the service wiki have the one of the topic docs.
const WIKI_GUIDE = "docs/wiki/README.md", TOPICS_GUIDE = "docs/topics/README.md";
const inGit = (dir, rel) => spawnSync("git", ["ls-files", "--error-unmatch", "--", rel], { cwd: dir }).status === 0;
const branchFor = (to) => `chore/pmx-update-${to}`;
const hashOf = (buf) => (buf === null || buf === undefined ? null : sha256(buf));
const readOr = (p) => { try { return readFileSync(p); } catch { return null; } };
class Refusal extends Error {}
const refuse = (msg, written = false) => { throw Object.assign(new Refusal(msg), { written }); };

// The pmaster files and blocks this release puts in the project. Adopted projects: the files adopt writes and the blocks
// it appends (only where the project's file still has one). Others: the pmx-init files pmaster owns (install.mjs OWNED)
// and the block of .gitignore. A project that still has the guide of the topic docs keeps getting it.
export function managed(a, project, src, record) {
  const own = ownTemplates(project, record?.files); // the project's own pull request, issue and release templates stay
  const isOurs = (guide) => readOr(path.join(project, guide))?.includes(GUIDE_MARK) ?? false;
  const topicsGuide = readOr(path.join(src, TOPICS_GUIDE));
  const keepsTopics = existsSync(path.join(project, TOPICS_GUIDE)) && (record?.files?.[TOPICS_GUIDE] || isOurs(TOPICS_GUIDE));
  const topics = topicsGuide && keepsTopics ? [[TOPICS_GUIDE, { data: topicsGuide, mode: 0o644 }]] : [];
  if (!a.adopt) return { files: new Map([...planFiles(a, src, foldersOf(a, project, record)), ...topics].filter(([rel]) => owned(rel) && !own.includes(rel))), blocks: { ".gitignore": initIgnoreBlock(skillsFor(a), { raw: !ownRaw(project) }) } };
  const rec = record?.files;
  const has = (rel) => existsSync(path.join(project, rel));
  let pkgName;
  try { pkgName = JSON.parse(readFileSync(path.join(project, "package.json"), "utf8")).name; } catch {}
  // What adopt decided, from the record when it kept it (adopt since T-018 does), else read off the project.
  const was = record?.install;
  const appPackage = typeof was?.appPackage === "boolean" ? was.appPackage : has("package.json") && (rec ? !rec["package.json"] : pkgName !== "pmaster-scripts");
  const ownDocs = typeof was?.ownDocs === "boolean" ? was.ownDocs : ![WIKI_GUIDE, TOPICS_GUIDE].some((guide) => (rec ? rec[guide] : isOurs(guide)));
  const skipped = new Set(Array.isArray(was?.skipped) ? was.skipped : []);
  // GitHub reads the first CODEOWNERS of .github/, the root and docs/: adopt leaves .github/CODEOWNERS out when the
  // project has its own elsewhere, and so does the update (adding it would silently replace the project's owners).
  if (!has(".github/CODEOWNERS") && (has("CODEOWNERS") || has("docs/CODEOWNERS"))) skipped.add(".github/CODEOWNERS");
  const install = { appPackage, ownDocs, skipped: [...skipped].sort() };
  const { files } = adoptFiles(a, project, src, { appPackage, ownDocs, docs: false });
  if (!ownDocs) for (const [rel, file] of topics) files.set(rel, file);
  for (const rel of [...skipped, ...own]) files.delete(rel);
  const all = adoptBlocks(src, a, { appPackage, ownDocs, ownRaw: ownRaw(project) });
  const blocks = {};
  for (const [f, text] of Object.entries(all)) {
    if (blockIn(readOr(path.join(project, f))?.toString("utf8") ?? "", f) !== null || record?.blocks?.[f]) {
      blocks[f] = text.replace(/\n$/, "");
      files.delete(f);
    }
  }
  return { files: new Map([...files].filter(([rel]) => owned(rel))), blocks, install };
}

// The pmaster block of a file (begin marker to the end of the end marker), or null.
export const blockIn = (text, file) => between(text, BLOCK_MARKS[file]);

// What happens to each pmaster file. base(rel): the hash the file had when pmaster last wrote it (undefined: not
// pmaster's then). Kinds: same, replace, add, delete, choose (changed | own | gone | removed).
export function fileActions(project, files, baseHashes) {
  const paths = [...new Set([...files.keys(), ...Object.keys(baseHashes)])].filter(owned).sort();
  const out = [];
  for (const rel of paths) {
    const n = files.get(rel);
    const c = readOr(path.join(project, rel));
    const b = baseHashes[rel];
    const nh = hashOf(n?.data), ch = hashOf(c);
    const act = (kind, extra = {}) => out.push({ rel, kind, newData: n?.data ?? null, mode: n?.mode, newHash: nh, curHash: ch, baseHash: b, ...extra });
    if (n) {
      if (c === null) {
        if (b === undefined) act("add");
        else if (b !== nh) act("choose", { why: "gone" });
      } else if (ch === nh) act("same");
      else if (b !== undefined && ch === b) act("replace");
      else act("choose", { why: b === undefined ? "own" : "changed" });
    } else if (c !== null) {
      if (ch === b) act("delete");
      else act("choose", { why: "removed" });
    }
  }
  return out;
}

const WHY = {
  changed: "changed here and in pmaster",
  own: "the project has its own file where pmaster adds one",
  gone: "deleted here, changed in pmaster",
  removed: "changed here, removed from pmaster",
  block: "the project changed the pmaster block",
  blockbase: "the pmaster block as it was written is not known; compare with --diff",
  norule: "the project took out the .claude/skills/* rule; new adds the pmaster block at the end",
};

// skills: the pmaster skills whose .gitignore lines a pmx-init project may still have outside a block (made before
// T-035); null for an adopted project, where a missing block is the project's choice.
export function blockActions(project, blocks, baseHashes, skills = null) {
  const out = [];
  for (const [file, text] of Object.entries(blocks).sort()) {
    const cur = readOr(path.join(project, file))?.toString("utf8") ?? "";
    const block = blockIn(cur, file);
    if (block === null) {
      const x = { rel: file, block: true, cur, curBlock: null, newBlock: text, newHash: sha256(text) };
      const wrapped = skills && withIgnoreBlock(cur, text, skills);
      if (wrapped) out.push({ ...x, kind: "replace", newText: wrapped });
      else if (skills && cur && !BLOCK_MARKS[file].some((m) => cur.includes(m))) out.push({ ...x, kind: "choose", why: "norule", newText: `${cur}${cur.endsWith("\n") ? "" : "\n"}\n${text}\n` });
      else out.push({ rel: file, kind: "missing", block: true });
      continue;
    }
    const b = baseHashes[file];
    const kind = block === text ? "same" : b !== undefined && sha256(block) === b ? "replace" : "choose";
    out.push({ rel: file, kind, block: true, why: b === undefined ? "blockbase" : "block", cur, curBlock: block, newBlock: text, newHash: sha256(text) });
  }
  return out;
}

// workflow.config.json: values kept, missing keys (and missing keys of a block) added with this release's defaults,
// the old git keys moved to the git block that behaves the same. Returns { text, notes } (text null: no change).
export function mergeConfig(curText, fresh) {
  const cur = JSON.parse(curText);
  const notes = [];
  let out = cur;
  if (oldKeysIn(cur).length && !cur.git) {
    out = withMode(cur, fromOldKeys(cur).mode);
    notes.push(`${oldKeysIn(cur).join(", ")} -> git block ${JSON.stringify(out.git)}`);
  }
  out = { ...out };
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  for (const [k, v] of Object.entries(fresh)) {
    if (k === "apps") continue; // the project's own: an older one stays without the list
    if (k === "stack" && "apps" in out) continue; // "apps" says it, and check:config refuses both
    if (!(k in out)) { out[k] = v; notes.push(`+ ${k}`); continue; }
    if (isObj(v) && isObj(out[k])) {
      for (const [sk, sv] of Object.entries(v)) if (!(sk in out[k])) { out[k] = { ...out[k], [sk]: sv }; notes.push(`+ ${k}.${sk}`); }
    }
  }
  const text = json(out);
  return { text: notes.length ? text : null, notes };
}

// Each hook as event, matcher and command: a narrowed matcher or a command moved to another event is a lost hook too.
const hookCommands = (buf) => {
  try {
    const s = JSON.parse(buf.toString("utf8"));
    return new Map(Object.entries(s.hooks ?? {}).flatMap(([event, ms]) => (Array.isArray(ms) ? ms : []).flatMap((m) =>
      (m.hooks ?? []).filter((h) => h.command).map((h) => [`${event} ${m.matcher ?? "*"}: ${h.command}`, { on: `${event} ${m.matcher ?? "*"}`, command: h.command }]))));
  } catch { return new Map(); }
};
// { from, to } when two hook commands differ only in the folder of the project script they run, else null.
function movedScript(a, b) {
  const x = a.split(/\s+/), y = b.split(/\s+/);
  const at = x.flatMap((w, i) => (w === y[i] ? [] : [i]));
  if (x.length !== y.length || at.length !== 1) return null;
  const [from, to] = [x[at[0]], y[at[0]]].map((w) => /^(["']?)\$\{?CLAUDE_PROJECT_DIR\}?\/([^"']+)\1$/.exec(w)?.[2]);
  return from && to && path.posix.normalize(to) === to && path.posix.basename(from) === path.posix.basename(to) ? { from, to } : null;
}
const lines = (buf) => new Set(buf.toString("utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")));

const LISTS = { ".github/CODEOWNERS": ["drops"], "scripts/lib/update/allowed_signers": ["drops", "adds"] }; // who reviews, who signs

// Changes that weaken a safety check (need --accept-weaker), and what is only shown: the checker files (⚠) that change,
// hooks whose script moved, steps added to CI.
export function safety(actions, cfg) {
  const weaker = [], checkers = [], moved = [], notes = [];
  // A hook's script may move to another ⚠ place this release itself fills: the same risk as new content in the old place.
  // Not when the project changed the old script itself: its change would stop running.
  const untouched = (rel) => !actions.some((x) => x.rel === rel && !x.block && x.kind === "choose");
  const supplied = (rel) => actions.some((x) => x.rel === rel && !x.block && x.newData && (["same", "replace", "add"].includes(x.kind) || x.choice === "new")) && Boolean(protectedRow(rel, cfg)?.core);
  const settings = actions.find((x) => x.rel === ".claude/settings.json" && !x.block);
  if (settings && finalData(settings) && settings.curHash !== null) {
    const before = hookCommands(readFileSync(settings.abs)), after = hookCommands(finalData(settings));
    const fresh = [...after].filter(([k]) => !before.has(k));
    for (const [k, h] of before) {
      if (after.has(k)) continue;
      const i = fresh.findIndex(([, n]) => { const m = n.on === h.on && movedScript(h.command, n.command); return m && untouched(m.from) && supplied(m.to); });
      if (i < 0) weaker.push(`.claude/settings.json drops the hook ${k}`);
      else moved.push({ on: h.on, ...movedScript(h.command, fresh.splice(i, 1)[0][1].command) });
    }
  }
  for (const x of actions) {
    if (x.block) continue;
    const final = finalData(x);
    const changes = final !== undefined;
    const row = protectedRow(x.rel, cfg);
    if (changes && row?.core) checkers.push(x.rel);
    if (final === null && x.curHash !== null && row && !moved.some((m) => m.from === x.rel)) weaker.push(`deletes the protected file ${x.rel}`);
    if (x.kind === "choose" && x.choice === "new" && row?.core && x.why !== "own") weaker.push(`replaces the project's own change to the checker file ${x.rel}`);
    if (x.rel === ".github/CODEOWNERS" && final && x.curHash === null) {
      const root = x.abs.slice(0, -x.rel.length);
      const own = ["CODEOWNERS", "docs/CODEOWNERS"].filter((f) => existsSync(path.join(root, f)));
      if (own.length) weaker.push(`adds .github/CODEOWNERS, which GitHub reads before the project's own ${own.join(", ")}`);
    }
    if (!changes || final === null) continue;
    const cur = x.curHash === null ? Buffer.from("") : readFileSync(x.abs);
    const before = lines(cur), after = lines(final);
    if (LISTS[x.rel]) for (const l of before) if (!after.has(l)) weaker.push(`${x.rel} drops: ${l}`);
    if (LISTS[x.rel]?.includes("adds")) for (const l of after) if (!before.has(l)) weaker.push(`${x.rel} adds: ${l}`);
    if (/^\.github\/workflows\//.test(x.rel) && x.curHash !== null) {
      const ci = ciChanges(cur.toString("utf8"), final.toString("utf8"));
      weaker.push(...ci.weaker.map((w) => `${x.rel} ${w}`));
      notes.push(...ci.notes.map((n) => `${x.rel}: ${n}`));
    }
  }
  return { weaker, checkers, moved, notes };
}

// The bytes a file action leaves: Buffer, null (deleted) or undefined (left as it is).
function finalData(x) {
  if (x.kind === "replace" || x.kind === "add") return x.newData;
  if (x.kind === "delete") return null;
  if (x.kind !== "choose" || x.choice === "keep") return undefined;
  if (x.choice === "merge") return x.merged ?? undefined;
  return x.newData; // new: the release's file, or null when pmaster removed it
}

// Three-way merge with git merge-file. Returns { data } or { conflicts }.
function merge3(cur, base, next) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-update-merge-"));
  try {
    const f = (n, d) => { const p = path.join(dir, n); writeFileSync(p, d); return p; };
    const r = spawnSync("git", ["merge-file", "-p", f("cur", cur), f("base", base), f("new", next)], { encoding: "buffer" });
    return r.status === 0 ? { data: r.stdout } : { conflicts: r.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The nearest release for a project without a record: for each release up to `to`, how many of the project's tracked
// files under scripts/, .githooks/ and .claude/skills/ are byte for byte that release's. Below half: unknown.
export function nearest(src, project, to) {
  const index = new Map(spawnSync("git", ["ls-files", "-s"], { cwd: project, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).stdout.split("\n").filter(Boolean)
    .map((l) => { const [meta, f] = l.split("\t"); return [f, meta.split(" ")[1]]; }).filter(([f]) => /^(scripts|\.githooks|\.claude\/skills)\//.test(f)));
  const tags = releases(spawnSync("git", ["tag", "-l", "v*"], { cwd: src, encoding: "utf8" }).stdout.split("\n").filter(Boolean)).filter((t) => compareVersions(t, to) <= 0);
  let best = null;
  for (const tag of tags) {
    const blobs = new Map(spawnSync("git", ["ls-tree", "-r", tag], { cwd: src, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).stdout.split("\n").filter(Boolean)
      .map((l) => { const [meta, f] = l.split("\t"); return [f, meta.split(" ")[2]]; }));
    let equal = 0, compared = 0;
    for (const [f, blob] of index) if (blobs.has(f)) { compared++; if (blobs.get(f) === blob) equal++; }
    if (!best || equal >= best.equal) best = { tag, equal, compared };
  }
  if (!best || !best.compared) return null;
  return { ...best, sure: best.equal * 2 >= best.compared };
}

// pmaster's files and blocks as some earlier release wrote them (a worktree of the clone at that commit), and how they
// were planned. null when the commit is not in the clone or the old tree cannot be planned.
// The release's own planner runs only when the commit is a release tag before the target: the record is a committed file
// anyone can change, and a commit of another branch was never released (nor vouched for by the target's signature).
function plannedAt(src, rev, a, project, record, to) {
  const g = (...args) => spawnSync("git", args, { cwd: src, encoding: "utf8" });
  const commit = g("rev-parse", "--verify", "--quiet", `${rev}^{commit}`).stdout.trim();
  if (!commit) return null;
  const tag = releases(g("tag", "--points-at", commit).stdout.split("\n").filter(Boolean)).at(-1);
  const released = tag && g("merge-base", "--is-ancestor", commit, "HEAD").status === 0;
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-update-base-"));
  const wt = path.join(dir, "pmaster");
  try {
    if (spawnSync("git", ["worktree", "add", "--quiet", "--detach", wt, commit], { cwd: src, encoding: "utf8" }).status !== 0) return null;
    const own = released && ownPlan(wt, project);
    if (own) return { files: new Map([...own.files].filter(([rel]) => owned(rel))), blocks: own.blocks, how: `planned by ${tag} itself` };
    try { return { ...managed(a, project, wt, record), how: `planned by ${to}, this release's code` }; } catch {}
    // This release's code cannot plan that old tree (an older AGENTS.md or ci.yml): its files byte for byte, no
    // blocks. Files and blocks pmaster transformed then show up as ones to choose.
    try {
      const files = new Map([...trackedFiles(wt)].filter(([rel]) => owned(rel)).map(([rel, mode]) => [rel, { data: readFileSync(path.join(wt, rel)), mode }]));
      return { files, blocks: {}, raw: true, how: `${tag ?? commit.slice(0, 7)}'s files byte for byte` };
    } catch { return null; }
  } finally {
    spawnSync("git", ["worktree", "remove", "--force", wt], { cwd: src });
    rmSync(dir, { recursive: true, force: true });
  }
}

// The CHANGELOG lines of the releases after `from` up to `to`, each with its section (a version, or "Unreleased": a
// release whose heading was not renamed).
function changelogLines(src, from, to) {
  const text = readOr(path.join(src, "CHANGELOG.md"))?.toString("utf8") ?? "";
  const out = [];
  let at = null;
  for (const l of text.split("\n")) {
    if (!l.startsWith("## ")) { if (at) out.push({ at, l }); continue; }
    const v = /^## \[?(v\d+\.\d+\.\d+)\b/.exec(l)?.[1];
    if (v) at = parseVersion(v) && compareVersions(v, to) <= 0 && (!parseVersion(from) || compareVersions(v, from) > 0) ? v : null;
    else at = /^## \[?unreleased\b/i.test(l) ? "Unreleased" : null;
    if (at) out.push({ at, l: "" });
  }
  return out;
}

const changelog = (src, from, to) => changelogLines(src, from, to).filter(({ at, l }) => at !== "Unreleased" && /^- /.test(l))
  .map(({ l }) => (l.length > 160 ? `${l.slice(0, 157)}...` : l)).slice(0, 15);

// T-035: what the releases say they weaken (`- WEAKER: <what>` in the CHANGELOG, wrapped lines joined), whole. It only adds to
// what safety() finds. silent: the target has no section, so it says nothing either way.
export function declaredWeaker(src, from, to) {
  const all = changelogLines(src, from, to);
  const weaker = [];
  let open = false;
  for (const { at, l } of all) {
    const m = /^\s*[-*]\s+\**WEAKER\b[:*\s]*(.*)$/.exec(l);
    if (m) weaker.push(`${at} says: ${m[1]}`);
    else if (open && /^\s+\S/.test(l) && !/^\s*[-*]\s/.test(l)) weaker[weaker.length - 1] += ` ${l.trim()}`;
    open = Boolean(m) || (open && /^\s+\S/.test(l) && !/^\s*[-*]\s/.test(l));
  }
  return { weaker, silent: !all.some(({ at }) => at === to) };
}

function parse(argv) {
  const o = { choose: {} };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => { if (argv[i + 1] === undefined) refuse(`${k} needs a value`); return argv[++i]; };
    if (k === "--accept-weaker") o.acceptWeaker = true;
    else if (k === "--choose") {
      const m = /^(.+)=(keep|new|merge)$/.exec(v());
      if (!m) refuse(`--choose takes <path>=${CHOICES.join("|")}`);
      o.choose[m[1]] = m[2];
    } else if (["--project", "--src", "--source", "--to", "--base", "--yes", "--diff", "--again", "--dump-plan"].includes(k)) o[k.slice(2)] = v();
    else refuse(`unknown option ${k}`);
  }
  return o;
}

// Answers written by an older pmx-init (branchStrategy, mainAutoCommit, autoPush before the git modes) read as this
// release's gitMode: from the project's git block when it has one, else the same behavior as the old keys. The file
// itself is the project's and stays as it is.
export function currentAnswers(raw, cfg) {
  const OLD = ["branchStrategy", "mainAutoCommit", "mainLanding"];
  if (raw.gitMode || !(OLD.some((k) => k in raw) || "autoPush" in raw)) return raw;
  const out = Object.fromEntries(Object.entries(raw).filter(([k]) => ![...OLD, "autoPush"].includes(k)));
  const g = cfg?.git ? { ...gitConfig(cfg), mode: cfg.git.mode ?? "custom" } : fromOldKeys(raw);
  out.gitMode = g.mode;
  if (g.mode === "custom") Object.assign(out, { mergeInto: g.mergeInto, needPR: g.needPR, autoCommit: g.autoCommit, autoPush: g.autoPush });
  return out;
}

function readAnswers(project) {
  let raw;
  try { raw = JSON.parse(readFileSync(path.join(project, "pmx-init.answers.json"), "utf8")); } catch { refuse(`${project} has no readable pmx-init.answers.json`); }
  let cfg0 = {};
  try { cfg0 = JSON.parse(readFileSync(path.join(project, "workflow.config.json"), "utf8")); } catch {}
  const { answers: a, errors } = normalize(currentAnswers(raw, cfg0), { adopt: Boolean(raw.adopt) });
  if (errors.length) refuse(`pmx-init.answers.json is not valid for this release:\n  ${errors.join("\n  ")}`);
  return { a, cfg0 };
}

// The whole plan: actions with the chosen outcome, the config merge, the new record, safety, and the digest.
export function plan(o) {
  const project = path.resolve(o.project);
  const src = path.resolve(o.src ?? PMASTER);
  const { a, cfg0 } = readAnswers(project);
  const record = readRecord(project);
  const to = o.to;
  const toCommit = spawnSync("git", ["rev-parse", "HEAD"], { cwd: src, encoding: "utf8" }).stdout.trim();
  const from = record?.version ?? null;
  if (record && (record.commit === toCommit || (parseVersion(from) && !newer(to, from)))) return { upToDate: true, from, to };
  // The update branch starts from the merge target, so it carries no other work and its merge is the update alone.
  const target = cfg0.git || !oldKeysIn(cfg0).length ? gitConfig(cfg0).mergeInto : fromOldKeys(cfg0).mergeInto;
  const current = spawnSync("git", ["branch", "--show-current"], { cwd: project, encoding: "utf8" }).stdout.trim();
  if (current !== target) refuse(`the update starts from ${target} (git.mergeInto), but this checkout is on ${current || "a detached HEAD"}; switch to ${target} first, so the update branch carries no other work`);

  const next = managed(a, project, src, record);
  // Writing through a link would change files outside the update's branch.
  const usageFiles = [...next.files.keys()].filter((rel) => under(rel, USAGE_DIR));
  const usageLink = usageFiles.map((rel) => linkOnPath(project, rel)).find(Boolean);
  const notFolder = usageFiles.map((rel) => fileOnPath(project, rel)).find(Boolean);
  if (usageLink || notFolder) refuse(`${usageLink ?? notFolder} is ${usageLink ? "a link" : "a file, not a folder"}, and this release puts pmaster's usage docs in ${USAGE_DIR}/. Rename it, commit, then run the update again`);
  const nextFiles = next.files;
  let base = null, baseHashes, blockBase, basePlan = null, guess = null;
  if (record) {
    baseHashes = record.files ?? {};
    blockBase = record.blocks ?? {};
  } else {
    guess = nearest(src, project, to);
    const tag = o.base ?? guess?.tag;
    if (!tag) refuse("no release matches this project's pmaster files; pass --base <tag> with the release it was connected from");
    if (!releases([tag]).length || spawnSync("git", ["rev-parse", "--verify", "--quiet", `${tag}^{commit}`], { cwd: src }).status !== 0) refuse(`--base ${tag} is not a release of the source`);
    base = tag;
    basePlan = plannedAt(src, `refs/tags/${tag}`, a, project, null, to);
    if (!basePlan) refuse(`could not plan pmaster's files at ${tag}; pass another --base`);
    // Without a record a missing file was never there as far as anyone knows: it is added, not counted as deleted here.
    // A raw old tree (not plannable) holds every pmaster file; only the ones this release manages here count.
    // The usage docs of that release are not among them (they moved): one that is byte for byte pmaster's was put there by it.
    const usage = (rel) => OLD_USAGE.test(rel) && basePlan.files.get(rel).data.equals(readFileSync(path.join(project, rel)));
    const counts = (rel) => existsSync(path.join(project, rel)) && (!basePlan.raw || nextFiles.has(rel) || usage(rel));
    baseHashes = Object.fromEntries([...basePlan.files].filter(([rel]) => counts(rel)).map(([rel, { data }]) => [rel, sha256(data)]));
    blockBase = Object.fromEntries(Object.entries(basePlan.blocks).map(([f, t]) => [f, sha256(t)]));
  }
  const oldSkills = Object.keys(baseHashes).map((rel) => /^\.claude\/skills\/([^/]+)\//.exec(rel)?.[1]).filter(Boolean);
  const actions = [...fileActions(project, next.files, baseHashes), ...blockActions(project, next.blocks, blockBase, a.adopt ? null : [...skillsFor(a), ...oldSkills])];
  // The docs guard of this release needs its index, docs/wiki/index.md. It is the project's generated file, built from the
  // project's own docs: added when missing, and written again when this release words it differently (the docs check
  // compares the whole text); the one an earlier release left at docs/INDEX.md goes. An index without pmaster's mark is
  // the project's own and stays. Not where adopt left the project's own docs unchecked (ownDocs): adding the index would
  // opt it in unasked.
  const wiki = docsOn(project) || (next.files.has(WIKI_GUIDE) && !next.install?.ownDocs);
  if (wiki) {
    if (ownWiki(project)) refuse("docs/wiki/ is the project's own folder, and this release keeps the service wiki there: its files would be checked by pmaster's rules. Rename it (for example git mv docs/wiki docs/our-wiki), commit, then run the update again. Delete it when it is empty");
    const cur = readOr(path.join(project, INDEX));
    if (!indexBlocker(project)) {
      const fresh = Buffer.from(cur ? indexText(project) : indexText(project, a.docsLanguage));
      if (!cur) actions.push({ rel: INDEX, kind: "add", newData: fresh, mode: 0o644, newHash: null, curHash: null });
      else if (!cur.equals(fresh)) actions.push({ rel: INDEX, kind: "replace", newData: fresh, newHash: sha256(fresh), curHash: sha256(cur) });
      // One that git does not know is not in the update's branch: a note tells of it below.
      if (hasOldIndex(project) && inGit(project, OLD_INDEX)) actions.push({ rel: OLD_INDEX, kind: "delete", newData: null, newHash: null, curHash: sha256(readOr(path.join(project, OLD_INDEX))) });
    }
  }
  for (const x of actions) x.abs = path.join(project, x.rel);

  // Choices: only for files that need one; keep is the default.
  const choosing = new Map(actions.filter((x) => x.kind === "choose").map((x) => [x.rel, x]));
  for (const [rel, c] of Object.entries(o.choose)) {
    const x = choosing.get(rel);
    if (!x) refuse(`--choose ${rel}: not one of the files to choose (${[...choosing.keys()].join(", ") || "none"})`);
    if (c === "merge" && (x.block || x.why !== "changed")) refuse(`--choose ${rel}=merge: only a file changed on both sides can be merged`);
    x.choice = c;
  }
  for (const x of choosing.values()) x.choice ??= "keep";
  const merging = [...choosing.values()].filter((x) => x.choice === "merge");
  if (merging.length) {
    basePlan ??= record?.commit ? plannedAt(src, record.commit, a, project, record, to) : null;
    for (const x of merging) {
      const b = basePlan?.files.get(x.rel)?.data;
      if (!b || sha256(b) !== x.baseHash) refuse(`--choose ${x.rel}=merge: the file as pmaster last wrote it is not known; choose keep or new`);
      const m = merge3(readFileSync(x.abs), b, x.newData);
      if (m.data) x.merged = m.data;
      else { x.conflicts = m.conflicts; x.choice = "keep"; }
    }
  }
  // The lock follows package.json: a kept package.json keeps its lock too (a lock that does not match breaks npm ci).
  const pkg = actions.find((x) => x.rel === "package.json" && !x.block);
  const lock = actions.find((x) => x.rel === "package-lock.json" && !x.block);
  if (pkg?.kind === "choose" && pkg.choice === "keep" && lock && finalData(lock) !== undefined) { lock.kind = "held"; }

  let cfg = {};
  let config = { text: null, notes: [] };
  const cfgText = readOr(path.join(project, "workflow.config.json"))?.toString("utf8");
  if (cfgText) {
    try { cfg = JSON.parse(cfgText); } catch { refuse("workflow.config.json is not valid JSON"); }
    config = mergeConfig(cfgText, JSON.parse(workflowConfig(a, { stackOnly: true })));
  }
  const { weaker, checkers, moved, notes } = safety(actions, cfg);
  if (ownRaw(project) && !next.install?.ownDocs) notes.push(OWN_RAW_NOTE);
  if (choosing.has(CODEX_HOOKS)) notes.push(`${CODEX_HOOKS} is this project's own or was changed here: while you keep it, pmaster's checks do not run in Codex and scripts/verify refuses there. Add the hooks of the new file to it (--diff ${CODEX_HOOKS})`);
  // A kept docs-index.mjs of an earlier release keeps its index at the old place (see apply). README.md and PLAN.md are the
  // project's own files, but pmx-init wrote the link in them.
  const moves = hasOldIndex(project) && actions.some((x) => x.rel === INDEX) && choosing.get("scripts/lib/docs-index.mjs")?.choice !== "keep";
  if (moves && !inGit(project, OLD_INDEX)) notes.push(`${OLD_INDEX} is not in git, so the update leaves it in your folder. After the merge, npm run docs:index takes it away`);
  const linking = moves ? ["README.md", "PLAN.md"].filter((f) => readOr(path.join(project, f))?.includes(OLD_INDEX)) : [];
  if (linking.length) notes.push(`${linking.join(", ")} still name ${OLD_INDEX}, which moves to ${INDEX}: change the link yourself, the update leaves these files as they are`);
  // The usage docs moved to a folder of their own (docs/adr/0061).
  const old = actions.filter((x) => !x.block && OLD_USAGE.test(x.rel));
  for (const x of old.filter((x) => x.kind === "choose")) notes.push(`${x.rel} was changed here, and pmaster's text is now ${x.rel.replace(OLD_USAGE, `${USAGE_DIR}/$1.md`)}. keep leaves your file where it is; new deletes it, so move what you wrote to a doc of your own first`);
  const others = usageFolderFiles(project).filter((rel) => !usageFiles.includes(rel) && !(rel in baseHashes));
  if (others.length) notes.push(`${others.join(", ")}: not pmaster's, in the folder where pmaster keeps its usage docs. The update leaves it; move it to a doc folder of your own`);
  const gone = old.filter((x) => finalData(x) === null).map((x) => x.rel);
  for (const f of ["README.md", "PLAN.md"]) {
    const named = gone.filter((rel) => readOr(path.join(project, f))?.includes(rel));
    if (named.length) notes.push(`${f} still names ${named.join(", ")}, which moves to ${USAGE_DIR}/: change it yourself, the update leaves this file as it is`);
  }
  if (wiki && !collectDocs(project).some((d) => d.kind === "wiki")) notes.push("docs/wiki/ has no page yet: after the merge, /pmx-wiki start lists the pages the code and docs of this service could fill, and writes the ones you pick");
  const declared = declaredWeaker(src, from ?? base, to);
  weaker.unshift(...declared.weaker);
  if (declared.silent) notes.unshift(`CHANGELOG has no section for ${to}: the release does not say whether it weakens a check`);

  // The record after the update: pmaster's hash for every file of this release (also a kept one, so it still counts as
  // the project's change next time) and for every block.
  const recFiles = new Map([...next.files]);
  const recBlocks = Object.fromEntries(Object.entries(next.blocks).filter(([f]) => {
    const x = actions.find((y) => y.block && y.rel === f);
    return x?.kind !== "missing" && !(x?.curBlock === null && x.choice === "keep"); // no block there, none recorded
  }));
  // Only an https source goes in the committed record (a local path is personal); otherwise the earlier one stays.
  const info = { version: to, commit: toCommit, source: recordedSource(o.source) ?? recordedSource(record?.source) ?? OFFICIAL_SOURCE };
  const recordData = Buffer.from(recordText(info, recFiles, recBlocks, next.install));

  const digest = sha256(JSON.stringify({
    to: toCommit, base, files: actions.filter((x) => x.kind !== "same").map((x) => [x.rel, x.kind, x.choice ?? null, x.newText ? hashOf(x.newText) : x.newHash, hashOf(x.merged)]),
    config: config.text, weaker,
  })).slice(0, 12);
  return { project, src, a, record, from, to, toCommit, base, how: basePlan?.how, guess, actions, config, weaker, checkers, moved, notes, recordData, digest, cfg };
}

export function previewText(p, o) {
  const out = [`pmx-update: ${p.from ?? "no record"}${p.record?.commit ? ` (${p.record.commit.slice(0, 7)})` : ""} -> ${p.to} (${p.toCommit.slice(0, 7)})`];
  if (!p.record) {
    out.push(p.guess
      ? `No record (.pmaster/installed.json). Nearest release: ${p.guess.tag} (${p.guess.equal}/${p.guess.compared} pmaster files equal)${p.guess.sure ? "" : " — under half, so unknown"}.`
      : "No record (.pmaster/installed.json) and no release matches.");
    out.push(`Base used: ${p.base}${o.base ? " (--base)" : " (a guess: confirm it with --base)"}`);
  }
  if (p.how) out.push(`Base files: ${p.how}`);
  if (p.weaker.length) {
    out.push("", "WEAKER: this update weakens safety checks. Applying it also needs --accept-weaker:", ...p.weaker.map((w) => `  ! ${w}`));
  }
  if (p.checkers.length) out.push("", `Checker files (⚠) that change: ${p.checkers.length} (${p.checkers.slice(0, 8).join(", ")}${p.checkers.length > 8 ? ", …" : ""})`);
  if (p.moved.length) out.push("", "Moved hooks (same event, matcher and script name; the new place is a checker file of this release):", ...p.moved.map((m) => `  ${m.on}: ${m.from} -> ${m.to}`));
  if (p.notes.length) out.push("", "Notes:", ...p.notes.map((n) => `  ${n}`));
  const notes = changelog(p.src, p.from ?? p.base, p.to);
  if (notes.length) out.push("", "Changes (CHANGELOG):", ...notes.map((l) => `  ${l}`));
  const count = (k) => p.actions.filter((x) => x.kind === k).length;
  out.push("", `Files: ${count("replace")} replace, ${count("add")} add, ${count("delete")} delete, ${count("choose")} to choose`);
  for (const x of p.actions) {
    if (x.kind === "same") continue;
    if (x.kind === "missing") { out.push(`  skip ${x.rel} (no pmaster block in it)`); continue; }
    if (x.kind === "held") { out.push(`  keep ${x.rel} (package.json is kept, so its lock is too)`); continue; }
    if (x.kind !== "choose") { out.push(`  ${x.kind} ${x.rel}${x.block ? " (pmaster block)" : ""}${x.newText ? ": pmaster's skill lines go into a block, every other line stays" : ""}`); continue; }
    const options = x.block || x.why !== "changed" ? "keep|new" : "keep|new|merge";
    out.push(`  choose ${x.rel} (${WHY[x.why]}): ${x.choice}${x.conflicts ? " (merge had conflicts, so keep)" : ""} [${options}]`);
  }
  if (p.config.text) out.push(`  merge workflow.config.json: ${p.config.notes.join("; ")}`);
  const again = (() => { try { return JSON.parse(o.again); } catch { return ["scripts/pmx-update"]; } })();
  // Words quoted for the shell, so a path with spaces runs as printed.
  const sh = (words) => words.map((w) => (/^[\w@%+=:,./-]+$/.test(w) ? w : `'${w.replaceAll("'", "'\\''")}'`)).join(" ");
  const common = [...again, "--to", p.to, ...(p.record ? [] : ["--base", p.base])];
  const args = [...common, ...Object.entries(o.choose).flatMap(([r, c]) => ["--choose", `${r}=${c}`]), "--yes", p.digest, ...(p.weaker.length ? ["--accept-weaker"] : [])];
  if (p.actions.some((x) => x.kind === "choose") && !o.diff) out.push("", `To see a file's two sides: ${sh(common)} --diff <path>`);
  out.push("", `Apply (a person runs it in their own terminal, outside Claude Code and Codex): ${sh(args)}`, `Writes on a new branch ${branchFor(p.to)}, then runs scripts/verify. Nothing is written by this preview.`);
  return out.join("\n");
}

const gitIn = (cwd) => (...args) => spawnSync("git", args, { cwd, encoding: "utf8" });

// The update is built in a worktree of its own, on a new branch cut from the merge target: the person's checkout (and
// the Claude Code session running in it, with its hooks and guard) stays on the old, trusted release until a person
// merges the branch, and no unrelated work on another branch rides along with it.
export const worktreeFor = (project, to) => `${project}-pmx-update-${to}`;

export function apply(p, o) {
  if (o.yes !== p.digest) refuse(`--yes ${o.yes}: the digest does not match this plan (${p.digest}); something changed since the preview. Run the preview again.`);
  if (!p.record && !o.base) refuse(`no record: confirm the release this project was connected from with --base <tag> (nearest: ${p.guess?.tag ?? "unknown"})`);
  if (p.weaker.length && !o.acceptWeaker) refuse("this update weakens safety checks (see WEAKER in the preview); a person confirms it with --accept-weaker as well");
  const g = gitIn(p.project);
  if (g("status", "--porcelain", "--untracked-files=no").stdout.trim()) refuse("tracked files have uncommitted changes; commit or stash them first, so the plan matches the branch the update starts from");
  const branch = branchFor(p.to);
  if (g("rev-parse", "--verify", "--quiet", `refs/heads/${branch}`).status === 0) refuse(`branch ${branch} already exists; delete it or finish it first`);
  const wt = worktreeFor(p.project, p.to);
  if (existsSync(wt)) refuse(`${wt} already exists; remove it first (git worktree remove ${wt})`);
  const add0 = g("worktree", "add", "-q", "-b", branch, wt, "HEAD");
  if (add0.status !== 0) refuse(`could not make the worktree ${wt}: ${add0.stderr.trim()}`);
  const undo = `git worktree remove --force ${wt} && git branch -D ${branch}`;

  let touched = [];
  const at = (rel) => path.join(wt, rel);
  for (const x of p.actions) {
    if (x.block) {
      if (x.kind === "replace" || (x.kind === "choose" && x.choice === "new")) {
        writeFileSync(at(x.rel), x.newText ?? x.cur.replace(x.curBlock, () => x.newBlock)); // a function: `$&` in the block stays as it is
        touched.push(x.rel);
      }
      continue;
    }
    const data = finalData(x);
    if (data === undefined) continue;
    if (data === null) {
      // Not in the branch: the checkout the plan read has a file git does not know. It stays there, and `git add` of it fails.
      if (!existsSync(at(x.rel))) continue;
      rmSync(at(x.rel));
    } else {
      mkdirSync(path.dirname(at(x.rel)), { recursive: true });
      writeFileSync(at(x.rel), data);
      chmodSync(at(x.rel), x.mode ?? (existsSync(x.abs) ? statSync(x.abs).mode & 0o777 : 0o644));
    }
    touched.push(x.rel);
  }
  if (p.config.text) { writeFileSync(at("workflow.config.json"), p.config.text); touched.push("workflow.config.json"); }
  // The index is made again here, by the docs-index.mjs the update leaves and from the files of this branch: the checkout
  // the plan read may hold files that are not committed, and a kept docs-index.mjs or merged settings word it otherwise.
  if (existsSync(at(INDEX)) && !indexBlocker(wt) && existsSync(at("scripts/lib/docs-index.mjs"))) {
    const r = spawnSync(process.execPath, [at("scripts/lib/docs-index.mjs"), wt], { cwd: wt, encoding: "utf8" });
    if (r.status !== 0) console.log(`note: ${INDEX} was not made again: ${r.stderr.trim()}`);
    // A kept docs-index.mjs of an earlier release writes and checks the old place: one index, where that one looks.
    if (hasOldIndex(wt)) { rmSync(at(INDEX)); touched = [...touched.filter((f) => f !== INDEX), OLD_INDEX]; } else touched.push(INDEX);
  }
  mkdirSync(at(".pmaster"), { recursive: true });
  writeFileSync(at(RECORD), p.recordData);
  // -f: pmaster's own files are meant to be tracked even where an older ignore rule (a new skill folder) would hide them.
  const add = gitIn(wt)("add", "-A", "-f", "--", ...touched, RECORD);
  if (add.status !== 0) refuse(`git add failed after writing in ${wt}: ${add.stderr.trim()}. Undo: ${undo}`, true);
  return { branch, wt, undo, touched };
}

function verifyAndFinish(p, { branch, wt, undo }) {
  const g = gitIn(wt);
  console.log(`Written in ${wt} (branch ${branch}) and staged; your checkout is unchanged. Running scripts/verify there …`);
  // The checks of a fresh worktree need node_modules: the release's worktree-deps copies them from this checkout.
  const deps = path.join(wt, "scripts", "worktree-deps");
  if (existsSync(deps)) {
    const r = spawnSync(deps, [wt], { cwd: wt, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) console.log(`note: scripts/worktree-deps failed; scripts/verify runs without what is missing:\n${r.stdout}${r.stderr}`);
  }
  const v = spawnSync(path.join(wt, "scripts", "verify"), [], { cwd: wt, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const text = `${v.stdout ?? ""}${v.stderr ?? ""}`.trimEnd().split("\n");
  console.log(text.slice(-40).join("\n"));
  if (v.status === 2) {
    console.log(`\nINCONCLUSIVE: scripts/verify could not decide (a tool is missing or broken; scripts/doctor says which). Do not merge until it says VERIFIED.\nThe update stays staged in ${wt}, not committed. Undo: ${undo}`);
    return 1;
  }
  if (v.status !== 0) {
    console.log(`\nNOT VERIFIED: do not merge this update. The reason is in scripts/verify's output above.\nThe update stays staged in ${wt}, not committed. Fix it there, or undo: ${undo}`);
    return 1;
  }
  const gc = gitConfig(p.config.text ? JSON.parse(p.config.text) : p.cfg); // the settings as the update leaves them
  const msg = `chore: pmx-update ${p.from ?? p.base} -> ${p.to}`;
  const out = ["", `VERIFIED: the update to ${p.to} passed scripts/verify in ${wt} (branch ${branch}).`];
  if (gc.autoCommit) {
    const c = g("commit", "-q", "-m", msg);
    if (c.status !== 0) { console.log(`${out.join("\n")}\ngit commit failed: ${c.stderr.trim()}\nCommit it yourself in ${wt}: git commit -m "${msg}"`); return 1; }
    out.push(`Committed: ${msg}`);
  } else out.push(`A person commits it: cd ${wt} && git commit -m "${msg}"`);
  if (gc.needPR) out.push(`Then: git push -u origin ${branch} && gh pr create --base ${gc.mergeInto} --head ${branch} --fill`);
  else out.push(`Then a person merges it in this checkout: git merge --ff-only ${branch}`);
  out.push(`Your session keeps the old hooks until the merge. Undo: ${undo}`);
  console.log(out.join("\n"));
  return 0;
}

// The two sides of a file to choose: the project's now (a) and the release's (b), as a unified diff.
function showDiff(p, rel) {
  const x = p.actions.find((y) => y.rel === rel && y.kind === "choose");
  if (!x) refuse(`--diff ${rel}: not one of the files to choose`);
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-update-diff-"));
  try {
    const side = (name, data) => { const f = path.join(dir, name, rel); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, data ?? ""); return path.join(name, rel); };
    const cur = x.block ? x.curBlock ?? x.cur : readOr(x.abs);
    const next = x.block ? x.newText ?? x.newBlock : x.newData;
    const d = spawnSync("git", ["diff", "--no-index", "--no-color", "--", side("project", cur), side("pmaster", next)], { cwd: dir, encoding: "utf8" });
    console.log(`\n--diff ${rel}: - the project's file now, + pmaster ${p.to}${x.block && x.curBlock !== null ? " (the pmaster block only)" : ""}${next === null ? " (removed from pmaster)" : ""}`);
    console.log(d.stdout.trimEnd() || "(no difference)");
    return 0;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// --dump-plan <file> --project <path>: what this release itself puts in the project, as JSON (old-plan.mjs), for a later
// release that needs it as the base. Writes only that file. Its shape is a contract with every later release: change it
// only with a new PLAN_VERSION.
function dumpPlan(o) {
  if (!o.project) refuse("--dump-plan needs --project");
  const project = path.resolve(o.project);
  writeFileSync(o["dump-plan"], dumpText(managed(readAnswers(project).a, project, PMASTER, readRecord(project))));
  return 0;
}

export function main(argv = process.argv.slice(2)) {
  try {
    const o = parse(argv);
    // T-018: the release's engine run directly refuses --yes inside Claude Code and Codex the same way (scripts/lib/update/run.mjs).
    if (o.yes && isAgentSession()) refuse("applying (--yes) is refused inside Claude Code and Codex (CLAUDECODE or CODEX_THREAD_ID is set): a person runs this command in their own terminal, outside of them");
    if (o["dump-plan"]) return dumpPlan(o);
    if (!o.project || !o.to) refuse("run it through scripts/pmx-update (it passes --project, --src and --to)");
    if (process.env.PMX_AUTO_RUN) refuse("refused in an autonomous session: a person runs pmx-update");
    const p = plan(o);
    if (p.upToDate) { console.log(`pmx-update: up to date (${p.from ?? p.to}); nothing to do.`); return 0; }
    console.log(previewText(p, o));
    if (o.diff) return showDiff(p, o.diff);
    if (!o.yes) return 0;
    const done = apply(p, o);
    return verifyAndFinish(p, done);
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    console.error(`pmx-update: refused${e.written ? "" : ", nothing written"}: ${e.message}`);
    return 2;
  }
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(import.meta.filename); } catch { return false; } })();
if (isMain) process.exit(main());
