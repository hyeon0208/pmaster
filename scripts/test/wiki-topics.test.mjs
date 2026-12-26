// wiki-topics (T-142): the last topic docs and pmaster's own feature list and experiments are in the service wiki, and
// nothing that is still read or still to do points at the old files. These run on this repository's own documents.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { collectDocs, INDEX, requiredDocs } from "../lib/docs-index.mjs";
import { adoptPlan, analyze } from "../lib/install/adopt.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles, PMASTER_ONLY } from "../lib/install/install.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (rel) => readFileSync(path.join(repo, rel), "utf8");
const filesIn = (dir) => readdirSync(path.join(repo, dir), { withFileTypes: true, recursive: true })
  .filter((e) => e.isFile()).map((e) => path.relative(repo, path.join(e.parentPath, e.name)));
const FEATURE = "product/features/wiki-topics";
const UPDATE = "docs/topics/pmx-update.md";
// The originals at 7a929c8: the first line after the front matter, the last line, and the code that asked for the doc.
const OLD = {
  [UPDATE]: { from: 11, to: 95, code: ["scripts/pmx-update", ...filesIn("scripts/lib/update"), "scripts/lib/install/update.mjs", "scripts/lib/install/install.mjs", "scripts/lib/install/adopt.mjs", "scripts/lib/guard.mjs"] },
  "docs/topics/protected-approval.md": { from: 7, to: 56, code: ["scripts/lib/protected-ask.mjs", "scripts/lib/protected-paths.mjs"] },
  "docs/topics/status-and-resume.md": { from: 14, to: 72, code: [...["status", "task-records", "active-record", "status-cli", "status-command", "stage-line", "skills-hook"].map((f) => `scripts/lib/${f}.mjs`), "scripts/pmx-status", ...filesIn(".claude/skills/pmx-status")] },
  "docs/project/features.md": { from: 1, to: 29, code: [] },
  "docs/project/experiments.md": { from: 1, to: 42, code: [] },
};

const wikiPages = () => collectDocs(repo).filter((d) => d.kind === "wiki");
// A page says at its end where it came from (원본:).
const cameFrom = (rel, old) => read(rel).split("\n").some((l) => l.startsWith("원본:") && l.includes(`\`${old}\``));
const pagesFor = (rel) => requiredDocs(repo, rel).map((d) => d.doc).filter((d) => d.startsWith("docs/wiki/"));

test("pages-in-wiki: every original has a page in the index, and the originals are gone", () => {
  const index = read(INDEX);
  for (const old of Object.keys(OLD)) {
    assert.ok(!existsSync(path.join(repo, old)), `${old} is still there`);
    const pages = wikiPages().filter((d) => cameFrom(d.rel, old));
    assert.ok(pages.length, `no page says it came from ${old}`);
    for (const d of pages) assert.ok(index.includes(`](${d.name})`), `${d.rel} is not in the index`);
  }
  assert.ok(!index.includes("](../topics/"), "the index still lists topic docs");
  // The pages are about pmaster itself: a new project and a connected one get only the wiki's rules and their own index.
  const dir = tempDir("wiki-topics-");
  const created = {
    new: planFiles(normalize(JSON.parse(read("scripts/test/fixtures/pmx-init/default.answers.json"))).answers),
    connected: adoptPlan(normalize({ ...analyze(dir).answers, githubOwner: "octo" }, { adopt: true }).answers, dir).create,
  };
  for (const [kind, files] of Object.entries(created))
    assert.deepEqual([...files.keys()].filter((f) => f.startsWith("docs/wiki/")).sort(), ["docs/wiki/README.md", INDEX], kind);
});

test("every-line-placed: every line of the originals has a page or a reason, and another reviewer compared them", () => {
  const placed = Object.fromEntries(Object.keys(OLD).map((old) => [old, new Set()]));
  for (const [row, old, from, to, where] of read(`${FEATURE}/moved.md`).matchAll(/^\| `([^`]+)` \| (\d+)(?:-(\d+))? \|.*\| ([^|]+) \|$/gm)) {
    assert.ok(placed[old], `not an original: ${row}`);
    const pages = [...where.matchAll(/`(docs\/wiki\/[a-z]+\/[a-z-]+\.md)`/g)].map((m) => m[1]);
    assert.ok(pages.length || /옮기지 않음: \S/.test(where), row);
    for (const p of pages) assert.ok(existsSync(path.join(repo, p)), `${p} is not there: ${row}`);
    for (let n = Number(from); n <= Number(to ?? from); n++) placed[old].add(n);
  }
  for (const [old, { from, to }] of Object.entries(OLD))
    assert.deepEqual(Array.from({ length: to - from + 1 }, (_, i) => i + from).filter((n) => !placed[old].has(n)), [], `${old}: lines with no place`);
  assert.match(read(`${FEATURE}/progress.md`), /^- \d{4}-\d{2}-\d{2} compare: 7a929c8 .*\bmissing 0\b/m);
});

test("read-before-change: the code asks for the page that took over its topic doc, and guard.mjs not for all of them", () => {
  for (const [old, { code }] of Object.entries(OLD))
    assert.deepEqual(code.filter((f) => !pagesFor(f).some((p) => cameFrom(p, old))), [], `${old}: no page to read first`);
  const update = (f) => pagesFor(f).filter((p) => cameFrom(p, UPDATE));
  assert.ok(update("scripts/lib/guard.mjs").some((p) => read(p).includes("-pmx-update-<버전>")), "guard.mjs: not the page on the staging worktree");
  assert.ok(update("scripts/lib/guard.mjs").length < update("scripts/lib/install/update.mjs").length, "guard.mjs asks for as much as install/update.mjs");
  for (const f of ["allowed_signers", "signature.mjs"])
    assert.ok(update(`scripts/lib/update/${f}`).some((p) => read(p).includes("ssh-keygen")), `${f}: not the page on the keys`);
});

test("links-follow: what is read now does not point at the old files, and links lead somewhere", () => {
  const root = readdirSync(repo).filter((f) => /^(README.*|CONTRIBUTING|AGENTS|SKILLS|PLAN)\.md$/.test(f));
  const live = [...filesIn("docs"), ...filesIn(".claude/skills"), ...root].filter((f) => f.endsWith(".md"));
  const code = filesIn("scripts").filter((f) => !f.startsWith("scripts/test/"));
  const names = (f) => read(f).split("\n").some((l) => Object.keys(OLD).some((old) => l.includes(old)) && !(f.startsWith("docs/wiki/") && l.startsWith("원본:")));
  assert.deepEqual([...live, ...code].filter(names), [], "these still name an old file");
  const open = [...read("TASKS.md").matchAll(/^- \[ \] (T-\d+) .*-> files: (.*?) ->/gm)];
  assert.deepEqual(open.filter(([, , files]) => files.split(/,\s*/).some((f) => f in OLD)).map(([, id]) => id), [], "these tasks still name an old file");
  const broken = live.filter((f) => /^(docs\/(wiki|project|adr)\/|README)/.test(f)).flatMap((f) => [...read(f).matchAll(/\]\((?![a-z]+:)([^)#\s]+)(?:#[^)]*)?\)/g)]
    .filter((m) => !existsSync(path.join(repo, path.dirname(f), m[1]))).map((m) => `${f}: ${m[1]}`));
  assert.deepEqual(broken, []);
  assert.deepEqual(PMASTER_ONLY.filter((re) => re.source.includes("topics")).map(String), []);
});
