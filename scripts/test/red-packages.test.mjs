// The red check at the commit that added a criterion: which node_modules it gets, and what a missing package means (T-153).
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, lstatSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checkRed, checkRedFromTests } from "../lib/verify/red.mjs";
import { acceptance, commit, item, sh, tempProject, write } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

const DEEP = "templates/frontend/app";
const FILE = "product/features/demo/acceptance.json";

// Commits one criterion per command and runs the red check on them; installed are files that git ignores.
async function red({ commands, installed = {}, prepare = () => {} }) {
  const dir = tempProject({ "frontend/package.json": "{}\n", [`${DEEP}/package.json`]: "{}\n" });
  for (const [f, text] of Object.entries(installed)) write(dir, f, text);
  prepare(dir);
  const items = Object.entries(commands).map(([id, command]) => item(id, command));
  commit(dir, { [FILE]: acceptance("demo", items) });
  const mergeBase = sh(dir, "git rev-parse main").stdout.trim();
  const results = await checkRed({ top: dir, rootRel: "", root: dir, mergeBase, items: items.map((i) => ({ feature: "demo", rel: FILE, item: i })) });
  return { dir, of: Object.fromEntries(results.map((r) => [r.id, r])) };
}

test("deep-packages: a criterion that passes with the installed package is not red in a deep folder", async () => {
  const { of } = await red({
    installed: { [`${DEEP}/node_modules/dep/index.js`]: "module.exports = 1;\n" },
    commands: {
      // Fails without the package, in words no tool uses.
      passes: `cd ${DEEP} && { test -f node_modules/dep/index.js || { echo "dep is not here"; exit 1; }; }`,
      fails: `cd ${DEEP} && node -e "require('dep'); require('./feature.js')"`,
    },
  });
  assert.equal(of.passes.status, "fail", of.passes.output);
  assert.match(of.passes.reason, /already passed/);
  assert.equal(of.fails.status, "pass", of.fails.output);
  assert.match(of.fails.output, /\.\/feature\.js/);
});

test("deep-packages: a deep folder that only the uncommitted tests bring gets them too", async () => {
  const dir = tempProject();
  const one = item("new", `cd ${DEEP} && node new.test.mjs`);
  write(dir, FILE, acceptance("demo", [one]));
  write(dir, `${DEEP}/new.test.mjs`, 'import { existsSync } from "node:fs";\nif (!existsSync("node_modules/dep")) { console.log("dep is not here"); process.exit(1); }\n');
  write(dir, `${DEEP}/node_modules/dep/index.js`, "module.exports = 1;\n");
  const [r] = await checkRedFromTests({ top: dir, rootRel: "", root: dir, items: [{ feature: "demo", rel: FILE, item: one }], changed: [FILE, `${DEEP}/new.test.mjs`] });
  assert.match(r.reason ?? "", /already passed/, r.output);
});

// Next.js refuses a node_modules that is linked from outside the project; `test ! -L` stands in for that.
for (const folder of ["frontend", DEEP]) {
  test(`next-copied: ${folder} with Next.js gets a real node_modules`, async () => {
    const mark = path.join(tempDir("pmx-red-seen-"), "seen");
    const { dir, of } = await red({
      installed: { [`${folder}/node_modules/next/index.js`]: "next\n" },
      commands: { build: `cd ${folder} && test ! -L node_modules && cp node_modules/next/index.js "${mark}" && echo changed > node_modules/next/index.js` },
    });
    assert.equal(of.build.status, "fail", of.build.output);
    assert.match(of.build.reason, /already passed/);
    assert.equal(readFileSync(mark, "utf8"), "next\n");
    const own = path.join(dir, folder, "node_modules");
    assert.equal(readFileSync(path.join(own, "next/index.js"), "utf8"), "next\n", "the installed one was changed");
    assert.ok(!lstatSync(own).isSymbolicLink());
  });
}

test("next-copied: a node_modules that is a link itself is copied from where it leads", async () => {
  const store = tempDir("pmx-red-store-");
  write(store, "next/index.js", "next\n");
  const { of } = await red({
    prepare: (dir) => {
      write(dir, ".git/info/exclude", "node_modules\n"); // .gitignore's "node_modules/" leaves out a link
      symlinkSync(store, path.join(dir, DEEP, "node_modules"), "dir");
    },
    commands: { build: `cd ${DEEP} && test ! -L node_modules && test -f node_modules/next/index.js` },
  });
  assert.match(of.build.reason ?? "", /already passed/, of.build.output);
});

test("next-copied: a node_modules that cannot be copied leaves the criterion undecided", async () => {
  const mark = path.join(tempDir("pmx-red-ran-"), "ran");
  const bin = tempDir("pmx-red-bin-");
  writeFileSync(path.join(bin, "cp"), "#!/bin/sh\nexit 1\n");
  chmodSync(path.join(bin, "cp"), 0o755);
  const PATH = process.env.PATH;
  let done;
  try {
    done = await red({
      installed: { [`${DEEP}/node_modules/next/index.js`]: "next\n" },
      prepare: () => (process.env.PATH = `${bin}:${PATH}`),
      commands: { build: `touch "${mark}"; exit 1` },
    });
  } finally {
    process.env.PATH = PATH;
  }
  assert.equal(done.of.build.status, "inconclusive", done.of.build.reason);
  assert.match(done.of.build.reason, /templates\/frontend\/app/);
  assert.ok(!existsSync(mark), "the criterion ran without its packages");
  assert.equal(sh(done.dir, "git worktree list").stdout.trim().split("\n").length, 1, "the worktree is left");
});

// What npx printed where the package was not installed (npm 11, 2026-12-26). Never print these texts from here: the red
// check of this criterion would take its own failure for a missing package.
for (const [what, text] of [
  ["npx", 'npm error npx canceled due to missing packages and no YES option: ["next@16.5.3"]'],
  ["the tsc of another package", "                This is not the tsc command you are looking for                "],
]) {
  test(`missing-package-unsure: ${what} that did not find the package is not a red result`, async () => {
    const says = path.join(tempDir("pmx-red-says-"), "says.txt");
    writeFileSync(says, `${text}\n`);
    const { of } = await red({ commands: { one: `cat "${says}"; exit 1` } });
    assert.equal(of.one.status, "inconclusive");
  });
}
