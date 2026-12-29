#!/usr/bin/env node
// wiki-task-end: a feature or bug task that this change finishes says in its feature's progress.md which wiki pages the
// change updated, or why none (docs/wiki/architecture/task-end-record.md):
//   - <date> task: T-135 (feature)                 feature, bug, refactor or other; only the first two need a wiki line
//   - <date> wiki: docs/wiki/architecture/x.md     pages that exist and that this change changed, or
//   - <date> wiki: none, <why no page had to change>
// scripts/verify runs it on every change. Alone, before a pull request:
//   node scripts/lib/verify/wiki-record.mjs [--root <path>]   (0 nothing to fix, 1 something to fix, 2 could not compare)
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gitConfig } from "../git-config.mjs";
import { clip, isFinished, parseTaskLines, rec } from "../task-records.mjs";
import { changedFiles, git, resolveBase, showAt, whyNoBase } from "./git.mjs";
import { inProgress, readTasks } from "./tasks.mjs";

const NEEDS_RECORD = ["feature", "bug"];
const KINDS = [...NEEDS_RECORD, "refactor", "other"];
const KIND_WORDS = "feature, bug, refactor or other";
const PLACES = "docs/wiki/, docs/adr/, docs/topics/ (not an index or README), product/PRODUCT.md or product/GLOSSARY.md";
const PAGE = /^(docs\/(wiki\/([^/]+\/)*|adr\/|topics\/)(?!index\.md$|readme(\.[^./]+)?\.md$)[^/]+\.md|product\/(PRODUCT|GLOSSARY)\.md)$/i;
const TASK = rec(String.raw`task: (T-\d+)\b[ \t]*(?:\(([^)]*)\))?`, "");
const WIKI = rec(String.raw`wiki:(.*)$`, "");
const ONE_WORD = /^\p{L}[\p{L}\p{M}\p{N}_-]*$/u; // in any language: "(기능)" is meant as a kind, "(이어서, 사람 세션)" is not
const NONE = /^none(?![\w./-])[\s,:;.—–-]*(.*)$/i;

const linesOf = (text) => (text ?? "").split(/\r\n?|\n/);

const textAt = (root, file) => { try { return readFileSync(path.join(root, file), "utf8"); } catch { return null; } };

// The project has pmaster's docs check on, now or on the base: a change cannot switch this check off for itself. The
// same places and marks as docsOn in docs-index.mjs, but nothing comes from there: a project may keep an older one that
// does not export it, and then scripts/verify would not start at all.
const MARKS = [
  ...["docs/wiki/index.md", "docs/INDEX.md"].map((file) => [file, "<!-- pmaster:docs-index -->"]),
  ...["docs/wiki/README.md", "docs/topics/README.md"].map((file) => [file, "<!-- pmaster:docs-guard -->"]),
];
const heldToRecords = (root, onBase) => MARKS.some(([file, mark]) => textAt(root, file)?.includes(mark) || onBase(file)?.includes(mark));

const finishedIds = (lines) => {
  const open = new Set(inProgress(lines).map((t) => t.id));
  return new Set(lines.map((t) => t.id).filter((id) => id && !open.has(id) && isFinished(lines, id)));
};

// The records of one task: its "task:" lines, and the last wiki line under one of them. A line under another task's
// "task:" line is that task's.
function recordsOf(id, progress) {
  const marks = [];
  let owner = null, wiki = null;
  for (const line of linesOf(progress)) {
    const task = TASK.exec(line);
    if (task) owner = task[1];
    if (owner !== id) continue;
    if (task) marks.push({ line, text: (task[2] ?? "").trim() });
    wiki = WIKI.exec(line)?.[1].trim() ?? wiki;
  }
  return { marks, wiki };
}

const featureOf = (lines, id) => lines.find((t) => t.id === id && t.feature)?.feature;
const progressOf = (feature) => `product/features/${feature}/progress.md`;
const kindOf = (mark) => KINDS.find((kind) => kind === mark.text.split(",")[0].trim().toLowerCase());
const needsRecord = (kind) => NEEDS_RECORD.includes(kind);

// A reason that says something: not only signs, characters nobody sees, or the <…> of the template.
const says = (reason) => /[\p{L}\p{N}]/u.test(reason.replace(/<[^>]*>/g, "").replace(/\p{Default_Ignorable_Code_Point}/gu, ""));

// What is wrong with the value of a wiki line, or null.
function wrongWith(wiki, { root, changed }) {
  const none = NONE.exec(wiki);
  if (none) return says(none[1]) ? null : `its wiki line gives no reason. Write "wiki: none, <why no page had to change>".`;
  const pages = wiki.split(",").map((page) => page.replaceAll("`", "").trim()).filter(Boolean);
  if (!pages.length) return `its wiki line is empty. Write the pages this change updated, or "wiki: none, <why no page had to change>".`;
  const there = (page) => PAGE.test(page) && path.posix.normalize(page) === page && Boolean(statSync(path.join(root, page), { throwIfNoEntry: false })?.isFile());
  const named = (list) => list.map((page) => `"${clip(page)}"`).join(", ");
  const missing = pages.filter((page) => !there(page));
  if (missing.length) return `its wiki line names ${named(missing)}, which is no page that exists. Name files in ${PLACES}, from the project's top folder, separated by commas.`;
  const same = pages.filter((page) => !changed.includes(page));
  if (same.length) return `its wiki line names ${named(same)}, which this change did not change. Update the page or take it off the line; when an earlier change updated it already, write "wiki: none, " with that page as the reason.`;
  return null;
}

// The tasks that this change finishes. problems fail, notes do not; each { id, reason }.
export function wikiRecords({ top, rootRel, root, mergeBase, changed, mergeInto }) {
  const at = (commit) => (file) => showAt(top, commit, rootRel ? `${rootRel}/${file}` : file);
  const onBase = at(mergeBase);
  const out = { looked: [], inProgress: [], problems: [], notes: [] };
  const tasks = readTasks(root);
  if (!tasks || !heldToRecords(root, onBase)) return out;
  out.inProgress = inProgress(tasks).map((t) => t.id);
  const tasksBefore = parseTaskLines(onBase("TASKS.md") ?? "");
  // With git.mergeInto dev a release to main is compared with main, but its tasks were looked at when they came to dev:
  // since then a later task may have moved the page that one of them names.
  const onDev = mergeInto === "dev" ? parseTaskLines(at("refs/remotes/origin/dev")("TASKS.md") ?? "") : [];
  const before = new Set([...finishedIds(tasksBefore), ...finishedIds(onDev)]);
  out.looked = [...finishedIds(tasks)].filter((id) => !before.has(id));
  for (const id of out.looked) {
    const problem = (reason) => out.problems.push({ id, reason });
    const note = (reason) => out.notes.push({ id, reason });
    // What the base says of the task counts too: a change cannot take its feature or its kind away.
    const featureBefore = featureOf(tasksBefore, id);
    const feature = featureOf(tasks, id) ?? featureBefore;
    if (!feature) {
      note(`its line in TASKS.md names no feature, so nobody can see which wiki pages it changed. For a feature or a bug add "-> feature: <slug>" and the records in product/features/<slug>/progress.md.`);
      continue;
    }
    const file = progressOf(feature);
    const { marks, wiki } = recordsOf(id, textAt(root, file));
    const kindBefore = recordsOf(id, onBase(progressOf(featureBefore ?? feature))).marks.map(kindOf).find(needsRecord);
    if (!marks.length && !kindBefore) {
      note(`${file} has no line for it. Add "- <date> task: ${id} (<kind>)", with ${KIND_WORDS} as the kind.`);
      continue;
    }
    const old = new Set(linesOf(onBase(file)));
    const added = marks.filter((mark) => !old.has(mark.line) && !kindOf(mark));
    const unknown = added.find((mark) => ONE_WORD.test(mark.text));
    if (unknown) problem(`"${clip(unknown.text)}" on its task line in ${file} is no kind. Write ${KIND_WORDS}.`);
    const kinds = marks.map(kindOf).filter(Boolean);
    if (kindBefore || kinds.some(needsRecord)) {
      const under = marks.length ? `Under its "task: ${id}" line add` : `Put its line "- <date> task: ${id} (${kindBefore})" back, and under it add`;
      const was = kindBefore && !kinds.some(needsRecord) ? ` (the base branch has it as "${kindBefore}")` : "";
      const wrong = wiki === null
        ? `${file} does not say which wiki pages it changed${was}. ${under} "- <date> wiki: docs/wiki/<kind>/<page>.md" with the pages this change updated (commas between them), or "- <date> wiki: none, <why no page had to change>".`
        : wrongWith(wiki, { root, changed });
      if (wrong) problem(wiki === null ? wrong : `in ${file} ${wrong}`);
      continue;
    }
    if (!kinds.length && added.length && !unknown) note(`its task line in ${file} names no kind, so its wiki record was not checked. Write "task: ${id} (<kind>)", with ${KIND_WORDS} as the kind.`);
  }
  return out;
}

function main() {
  let args;
  try {
    ({ values: args } = parseArgs({ options: { root: { type: "string" } } }));
  } catch (e) {
    console.error(`wiki-record: ${e.message}\nusage: node scripts/lib/verify/wiki-record.mjs [--root <path>]`);
    return 2;
  }
  const root = path.resolve(args.root ?? path.join(import.meta.dirname, "..", "..", ".."));
  const { ok, out: top } = existsSync(root) ? git(root, ["rev-parse", "--show-toplevel"]) : { ok: false };
  if (!ok) {
    console.error(`wiki-record: ${root} is not inside a git repository.`);
    return 2;
  }
  let config = {};
  try { config = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")); } catch {} // check:config reports it
  const { mergeInto } = gitConfig(config);
  const { base, mergeBase } = resolveBase(top, mergeInto);
  const noBase = base ? null : whyNoBase(top);
  if (noBase) {
    console.error(`wiki-record: ${noBase}`);
    return 2;
  }
  const rootRel = path.relative(realpathSync(top), realpathSync(root)).split(path.sep).join("/");
  const prefix = rootRel ? `${rootRel}/` : "";
  const changed = changedFiles(top, mergeBase).filter((f) => f.startsWith(prefix)).map((f) => f.slice(prefix.length));
  const found = wikiRecords({ top, rootRel, root, mergeBase, changed, mergeInto });
  for (const { id, reason } of found.problems) console.log(`fail: ${id}: ${reason}`);
  for (const { id, reason } of found.notes) console.log(`note: ${id}: ${reason}`);
  if (!found.looked.length) console.log("wiki-record: this change finishes no task that is looked at.");
  else if (!found.problems.length) console.log(`wiki-record: ${found.notes.length ? "no failure" : "nothing to fix"} (looked at ${found.looked.join(", ")}).`);
  if (found.inProgress.length) console.log(`${found.inProgress.join(", ")} still In Progress and not looked at: run this again after moving it to Completed in TASKS.md.`);
  return found.problems.length ? 1 : 0;
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) process.exitCode = main();
