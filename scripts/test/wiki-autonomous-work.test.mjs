// wiki-autonomous-work (T-137): the topic doc on autonomous work is in the service wiki, one page per subject, and nothing
// that is still read or still to do points at the old file. These run on this repository's own documents.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { collectDocs, INDEX, requiredDocs } from "../lib/docs-index.mjs";
import { adoptPlan, analyze } from "../lib/install/adopt.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (rel) => readFileSync(path.join(repo, rel), "utf8");
const OLD = "docs/topics/autonomous-work.md";
const SAMPLE = "product/features/service-wiki/sample";
const FEATURE = "product/features/wiki-autonomous-work";
const filesIn = (dir) => readdirSync(path.join(repo, dir), { withFileTypes: true, recursive: true })
  .filter((e) => e.isFile()).map((e) => path.relative(repo, path.join(e.parentPath, e.name)));
const wikiPages = () => collectDocs(repo).filter((d) => d.kind === "wiki");
const pagesFor = (rel) => requiredDocs(repo, rel).map((d) => d.doc).filter((d) => d.startsWith("docs/wiki/"));

test("pages-by-kind: the wiki has autonomous work by kind of page, and the old doc and the sample are gone", () => {
  const about = wikiPages().filter((d) => read(d.rel).includes("/pmx-auto"));
  for (const kind of ["policy", "features", "architecture", "decisions", "lessons"]) assert.ok(about.some((d) => d.section === kind), `no page in ${kind}/`);
  for (const gone of [OLD, SAMPLE]) assert.ok(!existsSync(path.join(repo, gone)), `${gone} is still there`);
  const index = read(INDEX);
  for (const d of about) assert.ok(index.includes(`](${d.name})`), `${d.rel} is not in the index`);
  assert.ok(!index.includes("topics/autonomous-work.md"));
  // The pages are about pmaster itself: a new project and a connected one get only the wiki's rules and their own index.
  const dir = tempDir("wiki-autonomous-work-");
  const created = {
    new: planFiles(normalize(JSON.parse(read("scripts/test/fixtures/pmx-init/default.answers.json"))).answers),
    connected: adoptPlan(normalize({ ...analyze(dir).answers, githubOwner: "octo" }, { adopt: true }).answers, dir).create,
  };
  for (const [kind, files] of Object.entries(created))
    assert.deepEqual([...files.keys()].filter((f) => f.startsWith("docs/wiki/")).sort(), ["docs/wiki/README.md", INDEX], kind);
});

test("every-section-placed: every line of the original has a page or a reason, and another reviewer compared them", () => {
  const LAST = 304; // docs/topics/autonomous-work.md at 13624f5; lines 1-8 are its front matter
  const placed = new Set();
  for (const [row, from, to, where] of read(`${FEATURE}/moved.md`).matchAll(/^\| (\d+)(?:-(\d+))? \|.*\| ([^|]+) \|$/gm)) {
    assert.match(where, /`docs\/wiki\/[a-z]+\/[a-z-]+\.md`|옮기지 않음: \S/, row);
    for (let n = Number(from); n <= Number(to ?? from); n++) placed.add(n);
  }
  assert.deepEqual(Array.from({ length: LAST - 8 }, (_, i) => i + 9).filter((n) => !placed.has(n)), [], "lines with no place");
  assert.match(read(`${FEATURE}/progress.md`), /^- \d{4}-\d{2}-\d{2} compare: 13624f5 .*\bmissing 0\b/m);
});

test("read-before-change: the code of autonomous work asks for its wiki pages first", () => {
  const code = [...filesIn("scripts/lib/auto"), ...filesIn("scripts/lib/review"), ...filesIn(".claude/skills/pmx-auto"), "scripts/pmx-auto"];
  assert.deepEqual(code.filter((f) => !pagesFor(f).length), [], "no page to read first");
  // A file with one job also asks for the page on that job, which names it.
  const everyFile = pagesFor("scripts/lib/auto/not-there.mjs");
  for (const f of ["auto/gate.mjs", "auto/record.mjs", "auto/shared-git.mjs", "auto/hook.mjs", "review/lineup.mjs"])
    assert.ok(pagesFor(`scripts/lib/${f}`).some((p) => !everyFile.includes(p) && read(p).includes(path.basename(f))), `${f}: no page of its own part`);
  assert.ok(pagesFor("scripts/lib/auto/notify.mjs").length < pagesFor("scripts/lib/auto/main.mjs").length, "notify.mjs asks for as much as main.mjs");
});

test("open-tasks-follow: open tasks name the new pages, not the file that is gone", () => {
  // The open tasks that named the old file when it was moved.
  const NAMED = ["079", "080", "084", "088", "093", "095", "099", "110", "111", "116", "117", "119", "120", "124", "125", "126", "127", "130", "131", "132", "154", "160"];
  const open = [...read("TASKS.md").matchAll(/^- \[ \] T-(\d+) .*-> files: (.*?) ->/gm)].map(([, id, files]) => ({ id, files: files.split(/,\s*/) }));
  assert.deepEqual(open.filter((t) => t.files.some((f) => f === OLD || f.startsWith(SAMPLE))).map((t) => t.id), [], "these tasks still name the old file");
  const page = (f) => /^docs\/wiki\/.+\.md$/.test(f) && existsSync(path.join(repo, f));
  assert.deepEqual(open.filter((t) => NAMED.includes(t.id) && !t.files.some(page)).map((t) => t.id), [], "these tasks name no wiki page");
});

test("links-follow: what is read now does not point at the old file, and links in the wiki lead somewhere", () => {
  const live = [...filesIn("docs"), ...filesIn(".claude/skills"), ...readdirSync(repo).filter((f) => /^(README.*|AGENTS|SKILLS|PLAN)\.md$/.test(f))].filter((f) => f.endsWith(".md"));
  // A page says at its end where it came from (원본:).
  const names = (f) => read(f).split("\n").some((l) => l.includes(OLD) && !(f.startsWith("docs/wiki/") && l.startsWith("원본:")));
  assert.deepEqual(live.filter(names), [], "these still name the old file");
  const broken = wikiPages().flatMap((d) => [...read(d.rel).matchAll(/\]\((?![a-z]+:)([^)#]+)(?:#[^)]*)?\)/g)]
    .filter((m) => !existsSync(path.join(repo, path.dirname(d.rel), m[1]))).map((m) => `${d.rel}: ${m[1]}`));
  assert.deepEqual(broken, []);
});
