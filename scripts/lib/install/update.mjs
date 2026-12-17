#!/usr/bin/env node
// pmx-update engine (T-018). It runs from the pmaster release being installed (scripts/pmx-update clones it into a temp
// folder), so this release's file layout and setting renames are the ones applied to the project.
// Default: preview only. `--yes <digest>`: the digest the preview printed, so what is written is what the person saw;
// then a new branch, the files, the merged workflow.config.json, the record, staging and the project's scripts/verify.
// Files the project changed are kept unless the person chooses otherwise; nothing outside pmaster's files and blocks
// is touched. Changes that weaken a safety check need --accept-weaker as well. Why and how: docs/topics/pmx-update.md.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fromOldKeys, gitConfig, oldKeysIn, withMode } from "../git-config.mjs";
import { protectedRow } from "../protected-paths.mjs";
import { RECORD, compareVersions, newer, parseVersion, readRecord, releases } from "../update/notice.mjs";
import { BLOCK_MARKS, adoptBlocks, adoptFiles } from "./adopt.mjs";
import { normalize } from "./answers.mjs";
import { PMASTER, json, owned, planFiles, recordText, sha256, workflowConfig } from "./install.mjs";

const CHOICES = ["keep", "new", "merge"];
const branchFor = (to) => `chore/pmx-update-${to}`;
const hashOf = (buf) => (buf === null || buf === undefined ? null : sha256(buf));
const readOr = (p) => { try { return readFileSync(p); } catch { return null; } };
class Refusal extends Error {}
const refuse = (msg, written = false) => { throw Object.assign(new Refusal(msg), { written }); };

// The pmaster files and blocks this release puts in the project. Adopted projects: the files adopt writes and the blocks
// it appends (only where the project's file still has one). Others: the pmx-init files pmaster owns (install.mjs OWNED).
export function managed(a, project, src, record) {
  if (!a.adopt) return { files: new Map([...planFiles(a, src)].filter(([rel]) => owned(rel))), blocks: {} };
  const rec = record?.files;
  const has = (rel) => existsSync(path.join(project, rel));
  let pkgName;
  try { pkgName = JSON.parse(readFileSync(path.join(project, "package.json"), "utf8")).name; } catch {}
  const appPackage = has("package.json") && (rec ? !rec["package.json"] : pkgName !== "pmaster-scripts");
  const ownDocs = rec ? !rec["docs/topics/README.md"] : !has("docs/topics/README.md");
  const { files } = adoptFiles(a, project, src, { appPackage, ownDocs, docs: false });
  const all = adoptBlocks(src, a, { appPackage, ownDocs });
  const blocks = {};
  for (const [f, text] of Object.entries(all)) {
    if (blockIn(readOr(path.join(project, f))?.toString("utf8") ?? "", f) !== null || record?.blocks?.[f]) {
      blocks[f] = text.replace(/\n$/, "");
      files.delete(f);
    }
  }
  return { files: new Map([...files].filter(([rel]) => owned(rel))), blocks };
}

// The pmaster block of a file (begin marker to the end of the end marker), or null.
export function blockIn(text, file) {
  const [b, e] = BLOCK_MARKS[file];
  const i = text.indexOf(b), j = text.indexOf(e, i);
  return i < 0 || j < 0 ? null : text.slice(i, j + e.length);
}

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
};

export function blockActions(project, blocks, baseHashes) {
  const out = [];
  for (const [file, text] of Object.entries(blocks).sort()) {
    const cur = readOr(path.join(project, file))?.toString("utf8") ?? "";
    const block = blockIn(cur, file);
    if (block === null) { out.push({ rel: file, kind: "missing", block: true }); continue; }
    const b = baseHashes[file];
    const kind = block === text ? "same" : b !== undefined && sha256(block) === b ? "replace" : "choose";
    out.push({ rel: file, kind, block: true, why: "block", cur, curBlock: block, newBlock: text, newHash: sha256(text) });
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
    if (!(k in out)) { out[k] = v; notes.push(`+ ${k}`); continue; }
    if (isObj(v) && isObj(out[k])) {
      for (const [sk, sv] of Object.entries(v)) if (!(sk in out[k])) { out[k] = { ...out[k], [sk]: sv }; notes.push(`+ ${k}.${sk}`); }
    }
  }
  const text = json(out);
  return { text: notes.length ? text : null, notes };
}

const hookCommands = (buf) => {
  try {
    const s = JSON.parse(buf.toString("utf8"));
    return new Set(Object.values(s.hooks ?? {}).flat().flatMap((m) => (m.hooks ?? []).map((h) => h.command)).filter(Boolean));
  } catch { return new Set(); }
};
const lines = (buf) => new Set(buf.toString("utf8").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")));

// Changes that weaken a safety check (need --accept-weaker), and the checker files (⚠) that change (shown only).
export function safety(actions, cfg) {
  const weaker = [], checkers = [];
  for (const x of actions) {
    if (x.block) continue;
    const final = finalData(x);
    const changes = final !== undefined;
    const row = protectedRow(x.rel, cfg);
    if (changes && row?.core) checkers.push(x.rel);
    if (final === null && x.curHash !== null && row) weaker.push(`deletes the protected file ${x.rel}`);
    if (x.kind === "choose" && x.choice === "new" && row?.core && x.why !== "own") weaker.push(`replaces the project's own change to the checker file ${x.rel}`);
    if (changes && final !== null && x.curHash !== null) {
      const cur = readFileSync(x.abs);
      if (x.rel === ".claude/settings.json") {
        const after = hookCommands(final);
        for (const c of hookCommands(cur)) if (!after.has(c)) weaker.push(`.claude/settings.json drops the hook command: ${c}`);
      }
      if (x.rel === ".github/CODEOWNERS") {
        const after = lines(final);
        for (const l of lines(cur)) if (!after.has(l)) weaker.push(`.github/CODEOWNERS drops: ${l}`);
      }
    }
  }
  return { weaker, checkers };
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

// pmaster's files and blocks as some earlier release wrote them, planned by this release's code (a worktree of the
// clone at that commit). null when the commit is not in the clone or the old tree cannot be planned.
function plannedAt(src, commit, a, project, record) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-update-base-"));
  const wt = path.join(dir, "pmaster");
  try {
    if (spawnSync("git", ["worktree", "add", "--quiet", "--detach", wt, commit], { cwd: src, encoding: "utf8" }).status !== 0) return null;
    try { return managed(a, project, wt, record); } catch { return null; }
  } finally {
    spawnSync("git", ["worktree", "remove", "--force", wt], { cwd: src });
    rmSync(dir, { recursive: true, force: true });
  }
}

// CHANGELOG bullets of the releases after `from` up to `to`.
function changelog(src, from, to) {
  const text = readOr(path.join(src, "CHANGELOG.md"))?.toString("utf8") ?? "";
  const out = [];
  let take = false;
  for (const l of text.split("\n")) {
    const h = /^## (v\d+\.\d+\.\d+)\s*$/.exec(l);
    if (h) { take = parseVersion(h[1]) && compareVersions(h[1], to) <= 0 && (!parseVersion(from) || compareVersions(h[1], from) > 0); continue; }
    if (l.startsWith("## ")) { take = false; continue; }
    if (take && /^- /.test(l)) out.push(l.length > 160 ? `${l.slice(0, 157)}...` : l);
  }
  return out.slice(0, 15);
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
    } else if (["--project", "--src", "--source", "--to", "--base", "--yes"].includes(k)) o[k.slice(2)] = v();
    else refuse(`unknown option ${k}`);
  }
  return o;
}

// The whole plan: actions with the chosen outcome, the config merge, the new record, safety, and the digest.
export function plan(o) {
  const project = path.resolve(o.project);
  const src = path.resolve(o.src ?? PMASTER);
  let raw;
  try { raw = JSON.parse(readFileSync(path.join(project, "pmx-init.answers.json"), "utf8")); } catch { refuse(`${project} has no readable pmx-init.answers.json`); }
  const { answers: a, errors } = normalize(raw, { adopt: Boolean(raw.adopt) });
  if (errors.length) refuse(`pmx-init.answers.json is not valid for this release:\n  ${errors.join("\n  ")}`);
  const record = readRecord(project);
  const to = o.to;
  const toCommit = spawnSync("git", ["rev-parse", "HEAD"], { cwd: src, encoding: "utf8" }).stdout.trim();
  const from = record?.version ?? null;
  if (record && (record.commit === toCommit || (parseVersion(from) && !newer(to, from)))) return { upToDate: true, from, to };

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
    basePlan = plannedAt(src, tag, a, project, null);
    if (!basePlan) refuse(`could not plan pmaster's files at ${tag}; pass another --base`);
    // Without a record a missing file was never there as far as anyone knows: it is added, not counted as deleted here.
    baseHashes = Object.fromEntries([...basePlan.files].filter(([rel]) => existsSync(path.join(project, rel))).map(([rel, { data }]) => [rel, sha256(data)]));
    blockBase = Object.fromEntries(Object.entries(basePlan.blocks).map(([f, t]) => [f, sha256(t)]));
  }
  const next = managed(a, project, src, record);
  const actions = [...fileActions(project, next.files, baseHashes), ...blockActions(project, next.blocks, blockBase)];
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
    basePlan ??= record?.commit ? plannedAt(src, record.commit, a, project, record) : null;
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
    config = mergeConfig(cfgText, JSON.parse(workflowConfig(a)));
  }
  const { weaker, checkers } = safety(actions, cfg);

  // The record after the update: pmaster's hash for every file of this release (also a kept one, so it still counts as
  // the project's change next time) and for every block.
  const recFiles = new Map([...next.files]);
  const recBlocks = Object.fromEntries(Object.entries(next.blocks).filter(([f]) => actions.find((x) => x.block && x.rel === f)?.kind !== "missing"));
  const info = { version: to, commit: toCommit, source: o.source ?? record?.source };
  const recordData = Buffer.from(recordText(info, recFiles, recBlocks));

  const digest = sha256(JSON.stringify({
    to: toCommit, base, files: actions.filter((x) => x.kind !== "same").map((x) => [x.rel, x.kind, x.choice ?? null, x.block ? x.newHash : x.newHash, hashOf(x.merged)]),
    config: config.text, weaker,
  })).slice(0, 12);
  return { project, src, a, record, from, to, toCommit, base, guess, actions, config, weaker, checkers, recordData, digest, cfg };
}

export function previewText(p, o) {
  const out = [`pmx-update: ${p.from ?? "no record"}${p.record?.commit ? ` (${p.record.commit.slice(0, 7)})` : ""} -> ${p.to} (${p.toCommit.slice(0, 7)})`];
  if (!p.record) {
    out.push(p.guess
      ? `No record (.pmaster/installed.json). Nearest release: ${p.guess.tag} (${p.guess.equal}/${p.guess.compared} pmaster files equal)${p.guess.sure ? "" : " — under half, so unknown"}.`
      : "No record (.pmaster/installed.json) and no release matches.");
    out.push(`Base used: ${p.base}${o.base ? " (--base)" : " (a guess: confirm it with --base)"}`);
  }
  if (p.weaker.length) {
    out.push("", "WEAKER: this update weakens safety checks. Applying it also needs --accept-weaker:", ...p.weaker.map((w) => `  ! ${w}`));
  }
  if (p.checkers.length) out.push("", `Checker files (⚠) that change: ${p.checkers.length} (${p.checkers.slice(0, 8).join(", ")}${p.checkers.length > 8 ? ", …" : ""})`);
  const notes = changelog(p.src, p.from ?? p.base, p.to);
  if (notes.length) out.push("", "Changes (CHANGELOG):", ...notes.map((l) => `  ${l}`));
  const count = (k) => p.actions.filter((x) => x.kind === k).length;
  out.push("", `Files: ${count("replace")} replace, ${count("add")} add, ${count("delete")} delete, ${count("choose")} to choose`);
  for (const x of p.actions) {
    if (x.kind === "same") continue;
    if (x.kind === "missing") { out.push(`  skip ${x.rel} (no pmaster block in it)`); continue; }
    if (x.kind === "held") { out.push(`  keep ${x.rel} (package.json is kept, so its lock is too)`); continue; }
    if (x.kind !== "choose") { out.push(`  ${x.kind} ${x.rel}${x.block ? " (pmaster block)" : ""}`); continue; }
    const options = x.block || x.why !== "changed" ? "keep|new" : "keep|new|merge";
    out.push(`  choose ${x.rel} (${WHY[x.why]}): ${x.choice}${x.conflicts ? " (merge had conflicts, so keep)" : ""} [${options}]`);
  }
  if (p.config.text) out.push(`  merge workflow.config.json: ${p.config.notes.join("; ")}`);
  const args = [`--to ${p.to}`, ...(p.record ? [] : [`--base ${p.base}`]), ...Object.entries(o.choose).map(([r, c]) => `--choose ${r}=${c}`), `--yes ${p.digest}`, ...(p.weaker.length ? ["--accept-weaker"] : [])];
  out.push("", `Apply (a person approves): scripts/pmx-update ${args.join(" ")}`, `Writes on a new branch ${branchFor(p.to)}, then runs scripts/verify. Nothing is written by this preview.`);
  return out.join("\n");
}

const gitIn = (cwd) => (...args) => spawnSync("git", args, { cwd, encoding: "utf8" });

export function apply(p, o) {
  if (o.yes !== p.digest) refuse(`--yes ${o.yes}: the digest does not match this plan (${p.digest}); something changed since the preview. Run the preview again.`);
  if (!p.record && !o.base) refuse(`no record: confirm the release this project was connected from with --base <tag> (nearest: ${p.guess?.tag ?? "unknown"})`);
  if (p.weaker.length && !o.acceptWeaker) refuse("this update weakens safety checks (see WEAKER in the preview); a person confirms it with --accept-weaker as well");
  const g = gitIn(p.project);
  if (g("status", "--porcelain", "--untracked-files=no").stdout.trim()) refuse("tracked files have uncommitted changes; commit or stash them first, so the update can be undone by deleting its branch");
  const prev = g("branch", "--show-current").stdout.trim();
  if (!prev) refuse("HEAD is detached; switch to a branch first");
  const branch = branchFor(p.to);
  if (g("rev-parse", "--verify", "--quiet", `refs/heads/${branch}`).status === 0) refuse(`branch ${branch} already exists; delete it or finish it first`);
  if (g("switch", "-q", "-c", branch).status !== 0) refuse(`could not create branch ${branch}`);

  const touched = [];
  for (const x of p.actions) {
    if (x.block) {
      if (x.kind === "replace" || (x.kind === "choose" && x.choice === "new")) {
        writeFileSync(x.abs, x.cur.replace(x.curBlock, x.newBlock));
        touched.push(x.rel);
      }
      continue;
    }
    const data = finalData(x);
    if (data === undefined) continue;
    if (data === null) rmSync(x.abs, { force: true });
    else {
      mkdirSync(path.dirname(x.abs), { recursive: true });
      writeFileSync(x.abs, data);
      chmodSync(x.abs, x.mode ?? (existsSync(x.abs) ? statSync(x.abs).mode & 0o777 : 0o644));
    }
    touched.push(x.rel);
  }
  if (p.config.text) { writeFileSync(path.join(p.project, "workflow.config.json"), p.config.text); touched.push("workflow.config.json"); }
  mkdirSync(path.join(p.project, ".pmaster"), { recursive: true });
  writeFileSync(path.join(p.project, RECORD), p.recordData);
  // -f: pmaster's own files are meant to be tracked even where an older ignore rule (a new skill folder) would hide them.
  const add = g("add", "-A", "-f", "--", ...touched, RECORD);
  if (add.status !== 0) refuse(`git add failed after writing on ${branch}: ${add.stderr.trim()}. Undo: git reset --hard && git switch ${prev} && git branch -D ${branch}`, true);
  return { branch, prev, touched };
}

function verifyAndFinish(p, { branch, prev }) {
  const g = gitIn(p.project);
  const undo = `git reset --hard && git switch ${prev} && git branch -D ${branch}`;
  console.log(`Written on ${branch} and staged. Running scripts/verify …`);
  const v = spawnSync(path.join(p.project, "scripts", "verify"), [], { cwd: p.project, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const text = `${v.stdout ?? ""}${v.stderr ?? ""}`.trimEnd().split("\n");
  console.log(text.slice(-40).join("\n"));
  if (v.status !== 0) {
    console.log(`\nNOT VERIFIED: do not merge this update. The reason is in scripts/verify's output above.\nThe update stays staged on ${branch}, not committed. Fix it there, or undo: ${undo}`);
    return 1;
  }
  const gc = gitConfig(p.cfg);
  const msg = `chore: pmx-update ${p.from ?? p.base} -> ${p.to}`;
  const out = ["", `VERIFIED: the update to ${p.to} passed scripts/verify on ${branch}.`];
  if (gc.autoCommit) {
    const c = g("commit", "-q", "-m", msg);
    if (c.status !== 0) { console.log(`${out.join("\n")}\ngit commit failed: ${c.stderr.trim()}\nCommit it yourself: git commit -m "${msg}"`); return 1; }
    out.push(`Committed: ${msg}`);
  } else out.push(`A person commits it: git commit -m "${msg}"`);
  if (gc.needPR) out.push(`Then: git push -u origin ${branch} && gh pr create --base ${gc.mergeInto} --fill`);
  else out.push(`Then a person merges it: git switch ${gc.mergeInto} && git merge --ff-only ${branch}`);
  out.push(`Undo: ${undo}`);
  console.log(out.join("\n"));
  return 0;
}

export function main(argv = process.argv.slice(2)) {
  try {
    const o = parse(argv);
    if (!o.project || !o.to) refuse("run it through scripts/pmx-update (it passes --project, --src and --to)");
    if (process.env.PMX_AUTO_RUN) refuse("refused in an autonomous session: a person runs pmx-update");
    const p = plan(o);
    if (p.upToDate) { console.log(`pmx-update: up to date (${p.from ?? p.to}); nothing to do.`); return 0; }
    console.log(previewText(p, o));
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
