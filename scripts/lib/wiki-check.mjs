#!/usr/bin/env node
// wiki-lint: what a command can count in the service wiki, for the check of /pmx-wiki (.claude/skills/pmx-wiki/SKILL.md):
// broken links, pages whose code changed after them, finished features that no page names and kinds without a page. It only
// tells: what is really wrong is seen by reading. Rules and limits: docs/wiki/architecture/wiki-check.md.
//   node scripts/lib/wiki-check.mjs [--root <path>] [--all]   (0 looked at everything, 2 could not look at something)
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { brokenLinks, collectDocs, docsLanguage, docsOn, globRe, linksOf, linkTarget, WIKI_KINDS } from "./docs-index.mjs";
import { gitConfig } from "./git-config.mjs";
import { clip, isOpen, readTaskLines, rec } from "./task-records.mjs";
import { git, resolveBase } from "./verify/git.mjs";

const SHORT = 10; // names in a list without --all
const SOME_FILES = 3;
// The last line of a page that was read against its code and is still right: the day and the commit it was compared with.
const LABELS = { en: "Compared with the code", ko: "코드와 견줌", zh: "已与代码核对" };
const COMPARED = new RegExp(`^(?:${Object.values(LABELS).join("|")}): \\d{4}-\\d{2}-\\d{2} \\(([0-9a-f]{7,40})\\)\\s*$`, "gm");
const comparedWith = (text) => [...text.matchAll(COMPARED)].at(-1)?.[1] ?? null;
const WIKI_RECORD = rec("wiki:", "m");

const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const some = (names, most) => (names.length > most ? `${names.slice(0, most).join(", ")} and ${names.length - most} more` : names.join(", "));

// { stale, unknown }, or { why } when the pages cannot be compared with the history of their code.
function compared(root, pages) {
  if (!git(root, ["rev-parse", "--verify", "-q", "HEAD"]).ok) return { why: "this is no git repository with a commit." };
  if (git(root, ["rev-parse", "--is-shallow-repository"]).out === "true") return { why: "the history of this clone is cut. Run git fetch --unshallow." };
  try { return stalePages(root, pages); } catch (e) { return { why: e.message }; }
}

const SHORT_COMMIT = 12;
const paths = (out) => out.split("\0").filter(Boolean);
function read(root, args) {
  const run = git(root, args);
  if (!run.ok) throw new Error(`git ${args[0]} failed: ${clip(run.err)}`);
  return run.out;
}

// The commits after `from` as { id, files }, in the order the branch got them: a merged branch is one commit, compared with
// the branch it came to, whatever the person's settings show for merges. Read once per commit and compared here, so nothing
// that a page says is ever given to git.
function historyOf(root) {
  const known = new Map();
  return (from) => {
    if (!known.has(from)) {
      const commits = [];
      const log = read(root, ["log", "--first-parent", "--diff-merges=first-parent", "--no-renames", "--name-only", "--relative", "-z", "--format=commit:%H", `${from}..HEAD`]);
      for (const part of paths(log).map((text) => text.replace(/^\n/, ""))) {
        const id = /^commit:([0-9a-f]{40,64})$/.exec(part)?.[1];
        if (id) commits.push({ id, files: [] });
        else if (part) commits.at(-1).files.push(part);
      }
      known.set(from, commits);
    }
    return known.get(from);
  };
}

// The code a page is about: what its paths match, and the files it names in `code` or links to.
function codeOf(page, text) {
  const globs = page.paths.map(globRe);
  const inCode = [...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1].replace(/:\d+(-\d+)?$/, ""));
  const linked = linksOf(text).map((link) => linkTarget(page.rel, link));
  const named = new Set([...inCode, ...linked].filter((file) => file && !/^(docs|product)\/|^[^/]+\.md$/.test(file)));
  const byPaths = (file) => globs.some((re) => re.test(file));
  return { byPaths, about: (file) => byPaths(file) || named.has(file) };
}

// The commit a page's code is compared from: its last one. When that one brought the "compared" line (own), the commit
// named there, so code that was merged in between is not missed.
function comparedFrom(root, page, text) {
  const last = read(root, ["--literal-pathspecs", "log", "--first-parent", "-1", "--format=%H", "--", page.rel]);
  const named = comparedWith(text);
  if (!named) return { from: last };
  if (!git(root, ["merge-base", "--is-ancestor", named, "HEAD"]).ok) return { from: last, unknown: named };
  const before = git(root, ["show", `${last}^:./${page.rel}`]);
  return before.ok && comparedWith(before.out) === named ? { from: last } : { from: named, own: last };
}

// The commits after that which changed the page's code, each as the files. After a "compared" line two things are no change:
// code that is now as it was at that commit (a branch that merged its base has it in the merge commit), and what the page's
// own commit changed, since the page was written with it.
function changesOf(root, history, { from, own }, about) {
  const commits = history(from).filter((c) => c.id !== own).map((c) => c.files.filter(about)).filter((files) => files.length);
  if (!own || !commits.length) return commits;
  const differ = new Set(paths(read(root, ["diff", "--name-only", "--no-renames", "--relative", "-z", from, "HEAD"])));
  return commits.map((files) => files.filter((file) => differ.has(file))).filter((files) => files.length);
}

// { stale: [{ page, commits, from, files, byPaths }], unknown: [{ page, commit }] }, pages that code needs read first at the top.
function stalePages(root, pages) {
  const edited = new Set([["diff", "--name-only", "--relative", "-z", "HEAD"], ["ls-files", "--others", "-z"]]
    .flatMap((args) => paths(read(root, [...args, "--", "docs/wiki"]))));
  const history = historyOf(root);
  const stale = [], unknown = [];
  for (const page of pages.filter((p) => !edited.has(p.rel))) {
    const text = readFileSync(path.join(root, page.rel), "utf8");
    const start = comparedFrom(root, page, text);
    if (start.unknown) unknown.push({ page: page.rel, commit: start.unknown });
    const { byPaths, about } = codeOf(page, text);
    const commits = changesOf(root, history, start, about);
    if (!commits.length) continue;
    const times = new Map();
    for (const file of commits.flat()) times.set(file, (times.get(file) ?? 0) + 1);
    const files = [...times.keys()].sort((a, b) => times.get(b) - times.get(a));
    stale.push({ page: page.rel, commits: commits.length, from: start.from, files, byPaths: files.some(byPaths) });
  }
  return { stale: stale.sort((a, b) => b.byPaths - a.byPaths || b.commits - a.commits), unknown };
}

// Finished features that have a plan, whose name no page has and whose progress.md does not say which pages it changed.
function unnamedFeatures(root, pages) {
  const lines = existsSync(path.join(root, "TASKS.md")) ? readTaskLines(root).filter((t) => t.feature) : [];
  const open = new Set(lines.filter(isOpen).map((t) => t.feature));
  const text = pages.map((p) => readFileSync(path.join(root, p.rel), "utf8")).join("\n");
  const recorded = (dir) => existsSync(path.join(dir, "progress.md")) && WIKI_RECORD.test(readFileSync(path.join(dir, "progress.md"), "utf8"));
  return [...new Set(lines.map((t) => t.feature))].filter((slug) => {
    const dir = path.join(root, "product", "features", slug);
    return !open.has(slug) && existsSync(path.join(dir, "intent.md")) && !new RegExp(`(?<![a-z0-9-])${slug}(?![a-z0-9-])`).test(text) && !recorded(dir);
  });
}

function main() {
  let args;
  try {
    ({ values: args } = parseArgs({ options: { root: { type: "string" }, all: { type: "boolean" } } }));
  } catch (e) {
    console.error(`wiki-check: ${e.message}\nusage: node scripts/lib/wiki-check.mjs [--root <path>] [--all]`);
    return 2;
  }
  const root = path.resolve(args.root ?? path.join(import.meta.dirname, "..", ".."));
  if (!docsOn(root) || !existsSync(path.join(root, "docs/wiki/README.md"))) {
    console.log("wiki-check: this project has no service wiki (docs/wiki/README.md with pmaster's mark).");
    return 2;
  }
  const say = (head, lines = []) => console.log([head, ...lines.map((line) => `- ${line}`)].join("\n"));
  const pages = collectDocs(root).filter((d) => d.kind === "wiki");

  const broken = brokenLinks(root);
  say(`Broken links: ${broken.length || "none"}`, broken.map(({ page, link }) => `${page}: ${clip(link)}`));

  const { why, stale, unknown } = compared(root, pages);
  if (why) say(`Pages that may be stale: not compared, ${why}`);
  else {
    say(`Pages that may be stale (their code changed after them): ${stale.length || "none"}`, stale.map((s) =>
      `${s.page}: ${count(s.commits, "commit")} since ${s.from.slice(0, SHORT_COMMIT)} (${s.byPaths ? "code under its paths" : "code it names"}): ${clip(some(s.files, args.all ? Infinity : SOME_FILES), args.all ? Infinity : 300)}`));
    if (unknown.length) say("Compared with a commit that is not in this history, so counted from the page's last commit:", unknown.map((u) => `${u.page}: ${u.commit}`));
    if (stale.length) {
      let config = {};
      try { config = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")); } catch {} // check:config reports it
      const { mergeBase } = resolveBase(root, gitConfig(config).mergeInto);
      const day = new Date().toLocaleDateString("sv"); // YYYY-MM-DD here
      say(`The last line for a page whose code was read and that is still right:\n${LABELS[docsLanguage(root)] ?? LABELS.en}: ${day} (${mergeBase.slice(0, SHORT_COMMIT)})`);
    }
  }

  const unnamed = unnamedFeatures(root, pages);
  say(`Names not found: ${unnamed.length ? `${count(unnamed.length, "finished feature")} that no page names: ${some(unnamed, args.all ? Infinity : SHORT)}${!args.all && unnamed.length > SHORT ? " (--all shows them)" : ""}` : "none"}`);
  const empty = WIKI_KINDS.filter((kind) => !pages.some((p) => p.section === kind));
  if (empty.length) say(`Folders of docs/wiki/ without a page: ${empty.map((kind) => `${kind}/`).join(", ")}`);
  return why ? 2 : 0;
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) process.exitCode = main();
