#!/usr/bin/env node
// wiki-task-end: a feature or bug task that this change finishes says in its feature's progress.md which wiki pages the
// change updated, or why none (docs/wiki/architecture/task-end-record.md):
//   - <date> task: T-135 (feature)                 feature, bug, refactor or other; only the first two need a wiki line
//   - <date> wiki: docs/wiki/architecture/x.md     pages that exist and that this change changed, or
//   - <date> wiki: none, <why no page had to change>
// scripts/verify runs it on every change. Alone, before a pull request:
//   node scripts/lib/verify/wiki-record.mjs [--root <path>]   (0 nothing to fix, 1 something to fix, 2 could not compare)
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { collectDocs, docsOn, GUIDE_MARK, INDEX, INDEX_MARK, OLD_INDEX } from "../docs-index.mjs";
import { gitConfig } from "../git-config.mjs";
import { clip, isFinished, parseTaskLines, rec } from "../task-records.mjs";
import { changedFiles, git, resolveBase, showAt, whyNoBase } from "./git.mjs";
import { inProgress, readTasks } from "./tasks.mjs";

const NEEDS_RECORD = ["feature", "bug"];
const KINDS = [...NEEDS_RECORD, "refactor", "other"];
const KIND_WORDS = "feature, bug, refactor or other";
const PLACES = "docs/wiki/, docs/adr/, docs/topics/ (not an index or README), product/PRODUCT.md or product/GLOSSARY.md";
const SINGLE_PAGES = ["product/PRODUCT.md", "product/GLOSSARY.md"];
const TASK = rec(String.raw`task: (T-\d+)\b[ \t]*(?:\(([^)]*)\))?`, "");
const WIKI = rec(String.raw`wiki:(.*)$`, "");
const NONE = /^none(?![\w./-])[\s,:;.—–-]*(.*)$/i;

const linesOf = (text) => (text ?? "").split(/\r\n?|\n/);

// The project has pmaster's docs check on, now or on the base: a change cannot switch this check off for itself.
const MARKS = [[INDEX, INDEX_MARK], [OLD_INDEX, INDEX_MARK], ["docs/wiki/README.md", GUIDE_MARK], ["docs/topics/README.md", GUIDE_MARK]];
const heldToRecords = (root, onBase) => docsOn(root) || MARKS.some(([file, mark]) => onBase(file)?.includes(mark));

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

const kindOf = (mark) => KINDS.find((kind) => kind === mark.text.split(",")[0].trim().toLowerCase());

// A reason that says something: not only signs, characters nobody sees, or the <…> of the template.
const says = (reason) => /[\p{L}\p{N}]/u.test(reason.replace(/<[^>]*>/g, "").replace(/\p{Default_Ignorable_Code_Point}/gu, ""));

// What is wrong with the value of a wiki line, or null.
function wrongWith(wiki, { root, changed }) {
  const none = NONE.exec(wiki);
  if (none) return says(none[1]) ? null : `its wiki line gives no reason. Write "wiki: none, <why no page had to change>".`;
  const pages = wiki.split(",").map((page) => page.replaceAll("`", "").trim()).filter(Boolean);
  if (!pages.length) return `its wiki line is empty. Write the pages this change updated, or "wiki: none, <why no page had to change>".`;
  const there = new Set([...collectDocs(root).map((doc) => doc.rel), ...SINGLE_PAGES.filter((page) => existsSync(path.join(root, page)))]);
  const named = (list) => list.map((page) => `"${clip(page)}"`).join(", ");
  const missing = pages.filter((page) => !there.has(page));
  if (missing.length) return `its wiki line names ${named(missing)}, which is no page that exists. Name files in ${PLACES}, from the project's top folder, separated by commas.`;
  const same = pages.filter((page) => !changed.includes(page));
  if (same.length) return `its wiki line names ${named(same)}, which this change did not change. Update the page or take it off the line; when an earlier change updated it already, write "wiki: none, " with that page as the reason.`;
  return null;
}

// The tasks that this change finishes. problems fail, notes do not; each { id, reason }.
export function wikiRecords({ top, rootRel, root, mergeBase, changed }) {
  const onBase = (file) => showAt(top, mergeBase, rootRel ? `${rootRel}/${file}` : file);
  const out = { looked: [], inProgress: [], problems: [], notes: [] };
  const tasks = readTasks(root);
  if (!tasks || !heldToRecords(root, onBase)) return out;
  out.inProgress = inProgress(tasks).map((t) => t.id);
  const before = finishedIds(parseTaskLines(onBase("TASKS.md") ?? ""));
  out.looked = [...finishedIds(tasks)].filter((id) => !before.has(id));
  for (const id of out.looked) {
    const problem = (reason) => out.problems.push({ id, reason });
    const note = (reason) => out.notes.push({ id, reason });
    const feature = tasks.find((t) => t.id === id && t.feature)?.feature;
    if (!feature) {
      note(`its line in TASKS.md names no feature, so nobody can see which wiki pages it changed. For a feature or a bug add "-> feature: <slug>" and the records in product/features/<slug>/progress.md.`);
      continue;
    }
    const file = `product/features/${feature}/progress.md`;
    const { marks, wiki } = existsSync(path.join(root, file)) ? recordsOf(id, readFileSync(path.join(root, file), "utf8")) : { marks: [], wiki: null };
    if (!marks.length) {
      note(`${file} has no line for it. Add "- <date> task: ${id} (<kind>)", with ${KIND_WORDS} as the kind.`);
      continue;
    }
    const old = new Set(linesOf(onBase(file)));
    const added = marks.filter((mark) => !old.has(mark.line) && !kindOf(mark));
    const unknown = added.find((mark) => /^[a-z][\w-]*$/i.test(mark.text));
    if (unknown) problem(`"${clip(unknown.text)}" on its task line in ${file} is no kind. Write ${KIND_WORDS}.`);
    const kinds = marks.map(kindOf).filter(Boolean);
    if (kinds.some((kind) => NEEDS_RECORD.includes(kind))) {
      const wrong = wiki === null
        ? `${file} does not say which wiki pages it changed. Under its "task: ${id}" line add "- <date> wiki: docs/wiki/<kind>/<page>.md" with the pages this change updated (commas between them), or "- <date> wiki: none, <why no page had to change>".`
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
  const { base, mergeBase } = resolveBase(top, gitConfig(config).mergeInto);
  const noBase = base ? null : whyNoBase(top);
  if (noBase) {
    console.error(`wiki-record: ${noBase}`);
    return 2;
  }
  const rootRel = path.relative(realpathSync(top), realpathSync(root)).split(path.sep).join("/");
  const prefix = rootRel ? `${rootRel}/` : "";
  const changed = changedFiles(top, mergeBase).filter((f) => f.startsWith(prefix)).map((f) => f.slice(prefix.length));
  const found = wikiRecords({ top, rootRel, root, mergeBase, changed });
  for (const { id, reason } of found.problems) console.log(`fail: ${id}: ${reason}`);
  for (const { id, reason } of found.notes) console.log(`note: ${id}: ${reason}`);
  if (!found.looked.length) console.log("wiki-record: this change finishes no task that is looked at.");
  else if (!found.problems.length) console.log(`wiki-record: ${found.notes.length ? "no failure" : "nothing to fix"} (looked at ${found.looked.join(", ")}).`);
  if (found.inProgress.length) console.log(`${found.inProgress.join(", ")} still In Progress and not looked at: run this again after moving it to Completed in TASKS.md.`);
  return found.problems.length ? 1 : 0;
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) process.exitCode = main();
