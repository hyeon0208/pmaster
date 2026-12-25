// wiki-update-checks (T-156): the gaps the review of the wiki frame (T-139) found in the update and the docs check.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { docErrors, INDEX_MARK, requiredDocs } from "../lib/docs-index.mjs";
import { commitAll, digestOf, env, git, initProject, read, repo, source, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const INDEX = "docs/wiki/index.md";
const OLD = "docs/INDEX.md";
const OLD_INDEX = `# Docs index\n\n${INDEX_MARK}\n\n## Topics (how it works now)\n\nNone yet.\n`;
const ARGS = ["--source", source(), "--to", "v1.2.0"];
const doc = (description, paths, title) => `---\ndescription: ${description}\n${paths.length ? `paths:\n${paths.map((p) => `  - ${p}\n`).join("")}` : ""}---\n# ${title}\n`;
const topic = (paths) => doc("Read when changing the app.", paths, "Our app");
const page = (paths, title = "App") => doc(`What ${title} does`, paths, title);
const preview = (proj) => { const p = update(proj, ARGS); assert.equal(p.status, 0, p.stdout + p.stderr); return p; };
function updated(proj) {
  const r = update(proj, [...ARGS, "--yes", digestOf(preview(proj))]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return wtOf(proj);
}
// A project as an earlier release left it: no docs/wiki/.
function earlier() {
  const proj = initProject();
  rmSync(path.join(proj, "docs/wiki"), { recursive: true, force: true });
  commitAll(proj);
  return proj;
}
const check = (root) => { const r = spawnSync(process.execPath, [path.join(repo, "scripts/check-docs.mjs"), root], { encoding: "utf8", env }); return { status: r.status, text: r.stdout + r.stderr }; };
const makeIndex = (root) => assert.equal(spawnSync(process.execPath, [path.join(repo, "scripts/lib/docs-index.mjs"), root], { env }).status, 0);
// A small project with pmaster's docs check on.
function project(files) {
  const root = tmp();
  const base = { "workflow.config.json": JSON.stringify({ docsLanguage: "en" }), "TASKS.md": "# Tasks\n\n## In Progress\n\n## Completed\n", "docs/wiki/README.md": "# Wiki\n\n<!-- pmaster:docs-guard -->\n", "src/a.js": "export {};\n", "lib/b.js": "export {};\n" };
  for (const [f, t] of Object.entries({ ...base, ...files })) write(root, f, t);
  makeIndex(root);
  return root;
}

test("untracked-index: an old index that git does not have does not stop the update", () => {
  const proj = earlier();
  write(proj, OLD, OLD_INDEX);
  assert.match(git(proj, "status", "--porcelain").stdout, /\?\? docs\/INDEX\.md/);
  assert.match(preview(proj).stdout, /docs\/INDEX\.md is not in git/);
  assert.doesNotMatch(preview(proj).stdout, /delete docs\/INDEX\.md/);
  const wt = updated(proj);
  assert.ok(existsSync(path.join(wt, INDEX)));
  assert.equal(git(wt, "ls-files", "--", OLD).stdout, "");
  assert.equal(read(proj, OLD), OLD_INDEX, "the person's own copy stays");
});

test("empty-wiki: an empty docs/wiki/ is not the project's own wiki, one with files is", () => {
  for (const hidden of [null, "docs/wiki/.DS_Store"]) {
    const proj = earlier();
    mkdirSync(path.join(proj, "docs/wiki/notes"), { recursive: true });
    if (hidden) write(proj, hidden, "x");
    assert.ok(existsSync(path.join(updated(proj), INDEX)));
  }
  const own = earlier();
  write(own, "docs/wiki/notes/home.md", "# our wiki\n");
  const p = update(own, ARGS);
  assert.notEqual(p.status, 0);
  assert.match(p.stdout + p.stderr, /docs\/wiki\/ is the project's own folder/);
  assert.ok(!existsSync(wtOf(own)));

  // What only looks empty: nothing can be written there, so the preview refuses and no work folder is left.
  const file = earlier();
  write(file, "docs/wiki", "a file\n");
  const link = earlier();
  mkdirSync(path.join(link, "docs/notes"), { recursive: true });
  symlinkSync("notes", path.join(link, "docs/wiki"));
  const submodule = earlier();
  mkdirSync(path.join(submodule, "docs/wiki"), { recursive: true });
  git(submodule, "update-index", "--add", "--cacheinfo", `160000,${git(submodule, "rev-parse", "HEAD").stdout.trim()},docs/wiki`);
  for (const dir of [file, link, submodule]) {
    const r = update(dir, ARGS);
    assert.match(r.stdout + r.stderr, /refused, nothing written: docs\/wiki\/ is the project's own folder/);
    assert.notEqual(r.status, 0);
  }
});

test("every-folder: a page in build/ or dist/ is checked and guards its code like any other", () => {
  const pages = ["docs/wiki/build/x.md", "docs/wiki/architecture/dist/y.md"];
  const root = project(Object.fromEntries(pages.map((f) => [f, page(["src/**"])])));
  const errors = docErrors(root);
  for (const f of pages) assert.ok(errors.some((e) => e.startsWith(`${f}: not a place for a page`)), `${f}\n${errors.join("\n")}`);
  assert.deepEqual(requiredDocs(root, "src/a.js").map((d) => d.doc).sort(), [...pages].sort());
});

test("paths-moved: a topic that leaves without its paths fails the docs check", () => {
  const TOPIC = "docs/topics/app.md";
  const start = () => {
    const root = project({ [TOPIC]: topic(["src/**", "lib/**", "gone/**"]), "gone/c.js": "export {};\n" });
    git(root, "init", "-q", "-b", "main");
    commitAll(root);
    git(root, "switch", "-q", "-c", "work");
    rmSync(path.join(root, "gone"), { recursive: true });
    rmSync(path.join(root, TOPIC));
    return root;
  };
  const root = start();
  write(root, "docs/wiki/features/app.md", page(["src/**"]));
  makeIndex(root);
  commitAll(root);
  const r = check(root);
  assert.equal(r.status, 1, r.text);
  assert.match(r.text, /docs\/topics\/app\.md.*lib\/\*\*.*paths/);
  const hooked = spawnSync(process.execPath, [path.join(repo, "scripts/check-docs.mjs"), root], { encoding: "utf8", env: { ...env, GIT_DIR: path.join(tmp(), "other.git") } });
  assert.equal(hooked.status, 1, "GIT_DIR of a git hook does not point it elsewhere");
  assert.doesNotMatch(r.text, /src\/\*\*|gone\/\*\*/);

  // Split over two pages, in other words: every file is still named.
  write(root, "docs/wiki/architecture/lib.md", page(["lib/*.js"], "Lib"));
  makeIndex(root);
  const ok = check(root);
  assert.equal(ok.status, 0, ok.text);

  // Folded into a topic that stays: a path it got since counts, one it had all along does not.
  const fold = start();
  const OTHER = "docs/topics/other.md";
  git(fold, "checkout", "-q", "--", ".");
  git(fold, "switch", "-q", "main");
  write(fold, OTHER, topic(["src/**"]));
  makeIndex(fold);
  commitAll(fold);
  git(fold, "switch", "-q", "-C", "work");
  write(fold, OTHER, topic(["src/**", "lib/**"]));
  rmSync(path.join(fold, TOPIC));
  makeIndex(fold);
  const folded = check(fold);
  assert.match(folded.text, /no page took over its path src\/\*\*/);
  assert.doesNotMatch(folded.text, /its path lib/);

  const plain = check(project({ [TOPIC]: topic(["src/**"]) }));
  assert.equal(plain.status, 0, `not a git repository: ${plain.text}`);
});

test("old-link-note: the preview names the project's files that still link to the old index", () => {
  const proj = earlier();
  write(proj, OLD, OLD_INDEX);
  const before = {};
  for (const f of ["README.md", "PLAN.md"]) { before[f] = "# Shop\n\nSee [docs](docs/INDEX.md).\n"; write(proj, f, before[f]); }
  commitAll(proj);
  const note = /README\.md, PLAN\.md.*docs\/INDEX\.md.*docs\/wiki\/index\.md/;
  assert.match(preview(proj).stdout, note);
  const wt = updated(proj);
  for (const f of ["README.md", "PLAN.md"]) assert.equal(read(wt, f), before[f]);

  for (const f of ["README.md", "PLAN.md"]) write(proj, f, "# Shop\n");
  git(proj, "worktree", "remove", "--force", wt);
  git(proj, "branch", "-D", "chore/pmx-update-v1.2.0");
  commitAll(proj);
  assert.doesNotMatch(preview(proj).stdout, /still (link|name).*docs\/INDEX\.md/);
});
