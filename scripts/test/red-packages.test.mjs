// The red check at the commit that added a criterion: which node_modules it gets, and what a missing package means (T-153).
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { checkRed, checkRedFromTests } from "../lib/verify/red.mjs";
import { acceptance, commit, fakeBin, item, sh, tempProject, verify, write } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

const DEEP = "templates/frontend/app";
const FILE = "product/features/demo/acceptance.json";

// Everything in a folder: what a file holds, where a link leads. Links are not followed.
const contentOf = (dir) => Object.fromEntries(readdirSync(dir, { withFileTypes: true }).filter((e) => e.name !== ".git").flatMap((e) => {
  const file = path.join(dir, e.name);
  const text = () => lstatSync(file).mode & 0o400 ? readFileSync(file, "utf8") : "cannot be read";
  return e.isDirectory() ? [[file, "folder"], ...Object.entries(contentOf(file))] : [[file, e.isSymbolicLink() ? `-> ${readlinkSync(file)}` : text()]];
}));

// Commits one criterion per command, then runs code (the implementation) and the red check. installed are files that are
// there before. Whatever a test is about, the check may change nothing in the project.
async function red({ commands, installed = {}, prepare = () => {}, code = () => {}, onStart }) {
  const dir = tempProject({ "frontend/package.json": "{}\n", [`${DEEP}/package.json`]: "{}\n" });
  for (const [f, text] of Object.entries(installed)) write(dir, f, text);
  prepare(dir);
  const items = Object.entries(commands).map(([id, command]) => item(id, command));
  commit(dir, { [FILE]: acceptance("demo", items) });
  code(dir);
  const mergeBase = sh(dir, "git rev-parse main").stdout.trim();
  const project = () => [contentOf(dir), sh(dir, "git status --porcelain").stdout];
  const before = project();
  const results = await checkRed({ onStart, top: dir, rootRel: "", root: dir, mergeBase, items: items.map((i) => ({ feature: "demo", rel: FILE, item: i })) });
  assert.deepEqual(project(), before, "the red check changed the project");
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

test("deep-packages: without Next.js and without packages in deep folders, the others get links", async () => {
  const { of } = await red({ installed: { "node_modules/dep/index.js": "\n", "frontend/node_modules/dep/index.js": "\n" }, commands: { one: "test -L node_modules && test -L frontend/node_modules" } });
  assert.match(of.one.reason ?? "", /already passed/, of.one.output);
});

test("deep-packages: with packages in a deep folder every folder gets a copy, and links that are in git are not followed", async () => {
  const { of } = await red({
    installed: { "frontend/node_modules/dep/index.js": "\n", [`${DEEP}/node_modules/dep/index.js`]: "\n" },
    prepare: (dir) => symlinkSync(".", path.join(dir, "loop")),
    commands: { one: `test -L loop && test ! -L frontend/node_modules && test -f frontend/node_modules/dep/index.js && test ! -L ${DEEP}/node_modules` },
  });
  assert.match(of.one.reason ?? "", /already passed/, of.one.output);
});

for (const [what, installed, to] of [
  ["without Next.js", { [`${DEEP}/node_modules/dep/index.js`]: "installed\n" }],
  ["with Next.js", { [`${DEEP}/node_modules/dep/index.js`]: "installed\n", [`${DEEP}/node_modules/next/index.js`]: "next\n" }],
  // As pnpm does it: the packages lie in the store of the project, and each folder links there.
  ["that links to a store", { [`${DEEP}/node_modules/own/index.js`]: "\n", "node_modules/.pnpm/dep/index.js": "installed\n" }, "../../../../node_modules/.pnpm/dep"],
]) {
  test(`deep-packages: what a red criterion writes in a deep node_modules ${what} does not reach the installed one`, async () => {
    const { of } = await red({
      installed,
      prepare: (dir) => to && symlinkSync(to, path.join(dir, DEEP, "node_modules/dep")),
      commands: { red: `cd ${DEEP} && grep -q installed node_modules/dep/index.js && echo changed > node_modules/dep/index.js && rm -r node_modules && echo done; exit 1` },
    });
    assert.equal(of.red.status, "pass", of.red.reason);
    assert.equal(of.red.output.trim(), "done");
  });
}

// The packages of a workspace, two levels deep, linked as npm and pnpm do it. git does not have dist/, env/ and out/.
const linkTo = (dir, from, name, to) => {
  const modules = path.join(dir, from, "node_modules");
  mkdirSync(modules, { recursive: true });
  symlinkSync(path.relative(modules, path.join(dir, to)), path.join(modules, name));
};
const pkg = (name, main) => ({ [`packages/${name}/package.json`]: `{"name":"${name}","main":"${main}"}\n` });
const ignoreOutput = (dir) => write(dir, ".git/info/exclude", "dist/\nenv/\nout/\n");
const WEB = { "apps/web/package.json": "{}\n" };

for (const next of [false, true]) {
  test(`deep-packages: a criterion does not see code that a package of the project got after it, ${next ? "with" : "without"} Next.js`, async () => {
    const { of } = await red({
      installed: {
        ...WEB, ...(next && { "apps/web/node_modules/next/index.js": "\n" }), "node_modules/one/index.js": "module.exports = {};\n",
        ...pkg("pricing", "index.js"), "packages/pricing/index.js": "exports.price = 1;\n",
        ...pkg("ui", "dist/index.js"), "packages/ui/dist/index.js": "module.exports = require('one');\n",
        ...pkg("built", "dist/index.js"), "packages/built/src.js": "1\n", "packages/built/dist/index.js": "exports.old = 1;\n",
        ...pkg("kit", "dist/index.js"), "packages/kit/dist/index.js": "exports.old = 1;\n",
        ...pkg("fresh", "dist/index.js"), "packages/fresh/dist/index.js": "exports.old = 1;\n",
      },
      prepare: (dir) => {
        ignoreOutput(dir);
        for (const name of ["pricing", "ui", "built", "kit", "fresh", "tax"]) linkTo(dir, "apps/web", name, `packages/${name}`);
        linkTo(dir, "packages/kit", "pricing", "packages/pricing");
      },
      commands: {
        discount: `cd apps/web && node -e "if (!require('pricing').discount) { console.log('discount is not a function'); process.exit(1); }"`,
        ui: `cd apps/web && node -e "if (require('ui') !== require('one')) { console.log('two copies'); process.exit(1); }"`,
        "in-its-package": "cd packages/built && grep -q discount dist/index.js",
        "through-another": "cd apps/web && grep -q discount node_modules/kit/dist/index.js",
        uncommitted: "cd apps/web && grep -q discount node_modules/fresh/dist/index.js",
        "new-package": "cd apps/web && test -f node_modules/tax/index.js",
      },
      code: (dir) => {
        commit(dir, { "packages/pricing/index.js": "exports.price = 1; exports.discount = 1;\n", "packages/built/src.js": "2\n", ...pkg("tax", "index.js"), "packages/tax/index.js": "\n" });
        for (const name of ["built", "kit", "fresh"]) write(dir, `packages/${name}/dist/index.js`, "exports.discount = 1;\n");
        write(dir, "packages/fresh/discount.js", "not in git yet\n");
      },
    });
    assert.match(of.ui.reason ?? "", /already passed/, of.ui.output);
    for (const id of ["discount", "in-its-package", "through-another", "uncommitted", "new-package"]) assert.equal(of[id].status, "pass", `${id}: ${of[id].reason}`);
  });
}

test("deep-packages: build output is not brought when the tsconfig.json of the project changed", async () => {
  const { of } = await red({
    installed: { ...WEB, "tsconfig.base.json": "{}\n", ...pkg("ui", "dist/index.js"), "packages/ui/dist/index.js": "\n" },
    prepare: (dir) => (ignoreOutput(dir), linkTo(dir, "apps/web", "ui", "packages/ui")),
    commands: { types: "test -f packages/ui/dist/index.d.ts" },
    code: (dir) => (commit(dir, { "tsconfig.base.json": '{"compilerOptions":{"declaration":true}}\n' }), write(dir, "packages/ui/dist/index.d.ts", "\n")),
  });
  assert.equal(of.types.status, "pass", of.types.reason);
});

test("deep-packages: secrets of a package stay out of the checkout, and only this user can look into it", async () => {
  const mark = path.join(tempDir("pmx-red-seen-"), "seen");
  await red({
    installed: { ...WEB, ...pkg("ui", "dist/index.js"), "packages/ui/dist/index.js": "\n", "packages/ui/dist/.env.local": "KEY=1\n", "packages/ui/env/server.pem": "KEY\n" },
    prepare: (dir) => (ignoreOutput(dir), linkTo(dir, "apps/web", "ui", "packages/ui")),
    // Written down: a run with links has no build output here, and then the criterion is red.
    commands: { one: `test -f packages/ui/dist/index.js && test ! -e packages/ui/dist/.env.local && test ! -e packages/ui/env && node -e "process.exit(require('node:fs').statSync('..').mode & 0o77)" && echo kept out >> "${mark}"` },
  });
  assert.equal(readFileSync(mark, "utf8"), "kept out\n");
});

// The package db of the project, linked from the project's own node_modules as npm does it, reads a file that git does not
// have and that does not come into the checkout. Beside the copies the criterion fails only for that.
const dbReads = (file) => ({ ...WEB, "apps/web/node_modules/.vite/x": "\n", ...pkg("db", "index.js"), "packages/db/index.js": `require("node:fs").readFileSync(require("node:path").join(__dirname, "${file}"));\n` });
const nested = (dir, folder) => sh(dir, `cd "${folder}" && git init -q && git config user.email t@t && git config user.name t && git add -A && git commit -qm init`);
for (const [what, file, prepare] of [
  ["a .env file of its own", ".env"],
  [".env of the project", "../../.env"],
  ["build output in a folder called coverage", "dist/coverage/index.js"],
  ["what a tool wrote for it elsewhere in the project", "../../generated/client.js"],
  ["a file that cannot be read by verify", "dist/data.bin", (dir) => (write(dir, "packages/db/index.js", "require('node:fs').statSync(require('node:path').join(__dirname, 'dist/data.bin'));\n"), chmodSync(path.join(dir, "packages/db/dist/data.bin"), 0))],
  ["a repository inside it", "dist/vendor/x.js", (dir) => nested(dir, "packages/db/dist/vendor")],
  ["a submodule", "index.js", (dir) => nested(dir, "packages/db")],
  ["packages of its own, and git ignores it", "node_modules/dep/index.js", (dir) => (write(dir, ".git/info/exclude", "packages/db/\n"), write(dir, "packages/other/index.js", "\n"))],
]) {
  test(`deep-packages: a criterion that passes is not red because a package of the project needs what stayed behind (${what})`, async () => {
    const { of } = await red({
      installed: { ...(file !== "index.js" && { [`packages/db/${file}`]: "\n" }), ...dbReads(file) },
      prepare: (dir) => (write(dir, ".git/info/exclude", "dist/\n.env\ngenerated/\n"), prepare?.(dir), linkTo(dir, ".", "db", "packages/db")),
      commands: { passes: `cd apps/web && node -e "require('db')" 2> /dev/null || { echo no; exit 1; }`, red: "echo not yet; exit 1" },
    });
    assert.match(of.passes.reason ?? "", /already passed/, of.passes.output);
    assert.equal(of.red.status, "pass", of.red.reason);
  });
}

test("deep-packages: packages inside the build output of a package come along, and a folder in it has its own", async () => {
  const { of } = await red({
    installed: { ...WEB, ...pkg("ui", "dist/index.js"), "packages/ui/dist/index.js": "require('one');\n", "packages/ui/dist/node_modules/one/index.js": "\n", "packages/ui/example/package.json": "{}\n", "packages/ui/example/node_modules/two/index.js": "\n" },
    prepare: (dir) => (ignoreOutput(dir), linkTo(dir, "apps/web", "ui", "packages/ui")),
    commands: { one: "cd apps/web && node -e \"require('ui')\" && test -f ../../packages/ui/example/node_modules/two/index.js" },
  });
  assert.match(of.one.reason ?? "", /already passed/, of.one.output);
});

test("deep-packages: a criterion is red when it passes only through build output that holds the new code", async () => {
  const says = path.join(tempDir("pmx-red-says-"), "says.txt");
  writeFileSync(says, ["Failed to resolve import \"~/cancel.js\"", "Could not resolve \"#gen/cancel.js\"", "Can't resolve '@gen/cancel'", "Can't resolve 'src/cancel'"].join("\n"));
  const { of } = await red({
    installed: {
      ...WEB, "apps/web/node_modules/.vite/x": "\n", "schemas/order.json": "{}\n", ...pkg("pricing", "index.js"), "packages/pricing/index.js": "exports.price = 1;\n",
      ...pkg("kit", "dist/index.js"), "packages/kit/dist/index.js": "exports.price = 1;\n", // a bundle with pricing in it
      ...pkg("types", "dist/order.js"), "packages/types/dist/order.js": "\n",
      ...pkg("words", "dist/index.js"), "packages/words/dist/index.js": "\n",
      // As tsc says it: by its name, which alone would mean that a package is not installed.
      "packages/types/words.js": "try { require('words'); } catch { console.log(\"Cannot find module 'words'\"); process.exit(1); }\n",
      "packages/types/generate.js": "const fs = require('node:fs'); fs.mkdirSync(__dirname + '/dist', { recursive: true }); for (const f of fs.readdirSync(__dirname + '/../../schemas')) fs.writeFileSync(__dirname + '/dist/' + f.replace('json', 'js'), '');\n",
    },
    prepare: (dir) => {
      ignoreOutput(dir);
      for (const name of ["pricing", "kit", "types", "words"]) linkTo(dir, ".", name, `packages/${name}`);
    },
    commands: {
      bundled: "grep -q discount packages/kit/dist/index.js",
      generated: "node packages/types/generate.js && test -f packages/types/dist/cancel.js",
      "needs-another": "node packages/types/words.js && node packages/types/generate.js && test -f packages/types/dist/cancel.js",
      // Bundlers say the same about a name that stands for a folder of the project: that code is not written yet.
      alias: `node packages/types/generate.js && { test -f packages/types/dist/cancel.js || { cat "${says}"; exit 1; }; }`,
      "passes-anyway": "test -f packages/pricing/index.js && echo ran",
    },
    code: (dir) => {
      commit(dir, { "packages/pricing/index.js": "exports.price = 1; exports.discount = 1;\n", "schemas/cancel.json": "{}\n" });
      write(dir, "packages/kit/dist/index.js", "exports.price = 1; exports.discount = 1;\n");
      write(dir, "packages/types/dist/cancel.js", "\n");
    },
  });
  for (const id of ["bundled", "generated", "needs-another", "alias"]) assert.equal(of[id].status, "pass", `${id}: ${of[id].reason}`);
  assert.match(of.bundled.output, /with node_modules linked \(the verdict\)/);
  assert.match(of["passes-anyway"].reason ?? "", /already passed/);
  assert.match(of["passes-anyway"].output, /with a copy of node_modules \(the verdict\)\nran\n[^]*without build output\nran\n/);
});

// With links a deep folder has no packages: a failure there says nothing about a criterion that does not need build output.
test("deep-packages: a criterion that passes with its packages stays passed beside build output", async () => {
  const { of } = await red({
    installed: { ...WEB, "apps/web/node_modules/dep/index.js": "\n", "apps/web/node_modules/@acme/dep/index.js": "\n", ...pkg("ui", "dist/index.js"), "packages/ui/dist/index.js": "\n" },
    prepare: (dir) => (ignoreOutput(dir), linkTo(dir, "apps/web", "ui", "packages/ui")),
    commands: {
      one: 'cd apps/web && { test -f node_modules/dep/index.js || { echo "dep is not here"; exit 1; }; }',
      // It needs the build output as well: then only the words tell that the package is missing.
      vite: `cd apps/web && { test -f node_modules/ui/dist/index.js || { echo 'Error: Failed to resolve import "ui" from "app.test.js". Does the file exist?'; exit 1; }; }`,
      esbuild: `cd apps/web && { test -f node_modules/ui/dist/index.js || { echo 'X [ERROR] Could not resolve "@acme/dep/part"'; exit 1; }; }`,
    },
  });
  for (const id of ["one", "vite", "esbuild"]) assert.match(of[id].reason ?? "", /already passed/, `${id}: ${of[id].status}`);
});

// What a linked package holds is no part of the copy: links in it lead on into the project.
test("deep-packages: links inside a linked package are left alone", async () => {
  const { of } = await red({
    installed: { ...WEB, ...pkg("ui", "index.js"), "packages/ui/index.js": "\n", "packages/ui/old/a.txt": "\n", "design/tokens/index.js": "\n", "README.md": "hello\n" },
    prepare: (dir) => {
      linkTo(dir, "apps/web", "ui", "packages/ui");
      linkTo(dir, "packages/ui", "tokens", "design/tokens");
      symlinkSync("../../README.md", path.join(dir, "packages/ui/README.md"));
      symlinkSync("old", path.join(dir, "packages/ui/now"));
    },
    code: (dir) => sh(dir, "git rm -rq packages/ui/old && git commit -qm removed"),
    commands: { backend: "echo not yet; exit 1", ui: `cd apps/web && node -e "require('ui')" && test -f ../../packages/ui/README.md` },
  });
  assert.equal(of.backend.status, "pass", of.backend.reason);
  assert.match(of.ui.reason ?? "", /already passed/, of.ui.output);
});

test("deep-packages: a package that holds the folders that link to it does not make the check go round", async () => {
  const { of } = await red({
    installed: { "index.js": "\n", "examples/a/package.json": "{}\n", "examples/b/package.json": "{}\n", "data/dist/big.txt": "\n" },
    prepare: (dir) => (ignoreOutput(dir), linkTo(dir, "examples/a", "mylib", "."), linkTo(dir, "examples/b", "mylib", ".")),
    commands: { red: "echo not yet; exit 1", passes: "test -f examples/b/node_modules/mylib/index.js && test ! -e data" },
  });
  assert.equal(of.red.status, "pass", of.red.reason);
  assert.match(of.passes.reason ?? "", /already passed/, of.passes.output);
});

test("deep-packages: packages that npm put above the project are found", async () => {
  const dir = tempProject({ "shop/package.json": "{}\n" });
  write(dir, "node_modules/react/index.js", "\n");
  write(dir, "shop/node_modules/next/index.js", "require('react');\n");
  const items = [item("passes", `node -e "require('next')" 2> /dev/null || { echo no; exit 1; }`), item("red", `node -e "require('next'); console.log('not yet'); process.exit(1)"`)];
  commit(dir, { [`shop/${FILE}`]: acceptance("demo", items) });
  const mergeBase = sh(dir, "git rev-parse main").stdout.trim();
  const [passes, notYet] = await checkRed({ top: dir, rootRel: "shop", root: path.join(dir, "shop"), mergeBase, items: items.map((i) => ({ feature: "demo", rel: FILE, item: i })) });
  assert.match(passes.reason ?? "", /already passed/, passes.output);
  assert.equal(notYet.status, "pass", notYet.reason);
});

for (const next of [false, true]) {
  test(`deep-packages: a deep folder that shares the packages of the project does not load them twice ${next ? "with" : "without"} Next.js`, async () => {
    const { of } = await red({
      installed: { "node_modules/one/index.js": "module.exports = {};\n", "node_modules/lib/index.js": "module.exports = require('one');\n", ...(next && { "node_modules/next/index.js": "\n" }) },
      prepare: (dir) => {
        write(dir, ".git/info/exclude", "node_modules\n");
        symlinkSync("../../../node_modules", path.join(dir, DEEP, "node_modules"));
      },
      commands: { one: `node -e "const at = (d) => require('node:module').createRequire(process.cwd() + d); if (at('/${DEEP}/x.js')('one') !== at('/x.js')('lib')) { console.log('two copies'); process.exit(1); }"` },
    });
    assert.match(of.one.reason ?? "", /already passed/, of.one.output);
  });
}

test("deep-packages: a node_modules link in git that leads nowhere in the checkout stays as it is", async () => {
  const { of } = await red({
    installed: { "apps/b/package.json": "{}\n", "apps/b/node_modules/dep/index.js": "\n", "apps/a/package.json": "{}\n" },
    prepare: (dir) => symlinkSync("../b/node_modules", path.join(dir, "apps/a/node_modules")),
    commands: { one: 'test -d apps/b/node_modules && test "$(readlink apps/a/node_modules)" = ../b/node_modules' },
  });
  assert.match(of.one.reason ?? "", /already passed/, of.one.output);
});

test("deep-packages: with a project in a folder of the repository, only that project gets its packages", async () => {
  const dir = tempProject({ "sub/app/package.json": "{}\n", "other/package.json": "{}\n" });
  write(dir, "sub/app/node_modules/dep/index.js", "\n");
  write(dir, "other/node_modules/dep/index.js", "\n");
  const one = item("one", "test -f app/node_modules/dep/index.js && test ! -e ../other/node_modules");
  commit(dir, { [`sub/${FILE}`]: acceptance("demo", [one]) });
  const mergeBase = sh(dir, "git rev-parse main").stdout.trim();
  const [r] = await checkRed({ top: dir, rootRel: "sub", root: path.join(dir, "sub"), mergeBase, items: [{ feature: "demo", rel: FILE, item: one }] });
  assert.match(r.reason ?? "", /already passed/, r.output);
});

// Next.js refuses a node_modules that is linked from outside the project; `test ! -L` stands in for that.
for (const folder of ["frontend", DEEP]) {
  test(`next-copied: ${folder} with Next.js gets a real node_modules`, async () => {
    const mark = path.join(tempDir("pmx-red-seen-"), "seen");
    const { dir, of } = await red({
      installed: { [`${folder}/node_modules/next/index.js`]: "next\n" },
      commands: { build: `cd ${folder} && test ! -L node_modules && cp node_modules/next/index.js "${mark}" && echo changed > node_modules/next/index.js`, red: `cd ${folder} && echo changed > node_modules/next/index.js; exit 1` },
    });
    assert.equal(of.red.status, "pass", of.red.output);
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

// Runs the check with these variables set, and with this shell script as cp when it is given.
async function redWith({ cp, env = {}, ...options }) {
  const vars = { ...env };
  if (cp) {
    const bin = tempDir("pmx-red-bin-");
    writeFileSync(path.join(bin, "cp"), `#!/bin/sh\n${cp}\n`);
    chmodSync(path.join(bin, "cp"), 0o755);
    vars.PATH = `${bin}:${process.env.PATH}`;
  }
  const before = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  try {
    return await red({ ...options, prepare: (dir) => (options.prepare?.(dir), Object.assign(process.env, vars)) });
  } finally {
    for (const [k, v] of Object.entries(before)) v === undefined ? delete process.env[k] : (process.env[k] = v);
  }
}
const NEXT = { [`${DEEP}/node_modules/next/index.js`]: "next\n" };

for (const [what, cp, env, reason] of [
  ["says why", 'echo "cp: secret.js: Permission denied" >&2; exit 1', {}, /templates\/frontend\/app.*Permission denied/],
  ["says that it was cut", "sleep 30", { PMX_VERIFY_LIMIT_SEC: "1" }, /templates\/frontend\/app.*timed out after 1s/],
]) {
  test(`next-copied: a node_modules that cannot be copied leaves the criterion undecided and ${what}`, async () => {
    const mark = path.join(tempDir("pmx-red-ran-"), "ran");
    const started = [];
    const { dir, of } = await redWith({ cp, env, installed: NEXT, commands: { build: `touch "${mark}"; exit 1` }, onStart: (name) => started.push(name) });
    assert.equal(of.build.status, "inconclusive", of.build.reason);
    assert.match(of.build.reason, reason);
    assert.equal(Boolean(of.build.timedOut), "PMX_VERIFY_LIMIT_SEC" in env);
    assert.deepEqual(started, ["red-copy-node_modules"], "a verify that is killed now does not say where it was");
    assert.ok(!existsSync(mark), "the criterion ran without its packages");
    assert.equal(sh(dir, "git worktree list").stdout.trim().split("\n").length, 1, "the worktree is left");
  });
}

test("next-copied: the next way of copying starts without what the failed one left", async () => {
  const calls = path.join(tempDir("pmx-red-calls-"), "calls");
  const real = sh(".", "command -v cp").stdout.trim();
  const { of } = await redWith({
    cp: `[ -e "${calls}" ] && exec "${real}" "$@"\ntouch "${calls}"\nmkdir -p "$DST/half"\nexit 1`,
    installed: NEXT,
    commands: { build: `cd ${DEEP} && test ! -L node_modules && test -f node_modules/next/index.js && test ! -e node_modules/half` },
  });
  assert.match(of.build.reason ?? "", /already passed/, of.build.output);
});

test("next-copied: a copy with a read-only folder does not stay in the temp folder", async () => {
  const TMPDIR = tempDir("pmx-red-tmp-");
  let own;
  try {
    await redWith({
      env: { TMPDIR },
      installed: NEXT,
      prepare: (dir) => {
        own = path.join(dir, DEEP, "node_modules/next");
        symlinkSync("../../../../../shared", path.join(own, "shared"));
        chmodSync(own, 0o555);
      },
      commands: { build: "exit 1" },
    });
    assert.deepEqual(readdirSync(TMPDIR).filter((f) => f.startsWith("pmx-red-")), []);
  } finally {
    chmodSync(own, 0o755);
  }
});

// A copy beside what stays linked loads a shared library twice: hooks of React break then. one stands in for React.
test("next-copied: a criterion that passes only when all packages are linked is not red", async () => {
  const { of } = await red({
    installed: { "node_modules/next/index.js": "next\n", "node_modules/one/index.js": "module.exports = {};\n", "shared/index.js": "module.exports = require('one');\n", "frontend/node_modules/lib/index.js": "module.exports = require('one');\n" },
    prepare: (dir) => symlinkSync("../shared", path.join(dir, "node_modules/shared")),
    commands: {
      workspace: `node -e "if (require('shared') !== require('one')) { console.log('two copies'); process.exit(1); }"`,
      nested: `cd frontend && node -e "if (require('lib') !== require('one')) { console.log('two copies'); process.exit(1); }"`,
    },
  });
  for (const id of ["workspace", "nested"]) assert.match(of[id].reason ?? "", /already passed/, `${id}: ${of[id].output}`);
});

// A package from elsewhere on the disk: beside the copies something may be missing.
const withOther = (dir) => symlinkSync(tempDir("pmx-red-other-"), path.join(dir, "frontend/node_modules/other"));

test("next-copied: what fails beside something that may be missing runs with links too, in a checkout of its own", async () => {
  const runs = path.join(tempDir("pmx-red-runs-"), "runs");
  const { of } = await red({
    installed: { "frontend/node_modules/next/index.js": "next\n" },
    prepare: withOther,
    commands: {
      red: `echo red >> "${runs}"; test -L frontend/node_modules && echo "seen with links" || echo "seen with the copy"; exit 1`,
      "passes-in-copy": `echo passes >> "${runs}"; test ! -L frontend/node_modules`,
      "passes-in-links": "test -L frontend/node_modules",
      leaves: "test -e left && exit 0; touch left; exit 1",
      "tool-in-copy": "test -L frontend/node_modules || exit 127; exit 1",
      "tool-in-links": "test -L frontend/node_modules && exit 127; exit 1",
      "tool-in-both": "exit 127",
    },
  });
  assert.deepEqual(Object.fromEntries(Object.entries(of).map(([id, r]) => [id, r.status])), { red: "pass", "passes-in-copy": "fail", "passes-in-links": "fail", leaves: "pass", "tool-in-copy": "pass", "tool-in-links": "pass", "tool-in-both": "inconclusive" });
  assert.deepEqual(readFileSync(runs, "utf8").trim().split("\n"), ["red", "passes", "red"]);
  assert.match(of.red.output, /with a copy of node_modules \(the verdict\)\nseen with the copy\n[^]*with node_modules linked\nseen with links/);
});

for (const text of ["Error: Could not find the Next.js package (next/package.json)", "Symlink [project]/node_modules is invalid, it points out of the filesystem root"]) {
  test(`next-copied: a run with links that passes because Next.js did not start is not the verdict (${text.slice(0, 45)})`, async () => {
    const says = path.join(tempDir("pmx-red-says-"), "says.txt");
    writeFileSync(says, `${text}\n`);
    const { of } = await red({
      installed: { "frontend/node_modules/next/index.js": "next\n" },
      prepare: withOther,
      commands: { gone: `if test -L frontend/node_modules; then cat "${says}"; else echo "built /old-page"; exit 1; fi` },
    });
    assert.equal(of.gone.status, "pass", of.gone.reason);
    assert.match(of.gone.output, /with a copy of node_modules \(the verdict\)\nbuilt \/old-page/);
  });
}

test("next-copied: when Next.js refuses the links, a build that passes is red only when it lacks the new code without build output", async () => {
  const says = path.join(tempDir("pmx-red-says-"), "says.txt");
  writeFileSync(says, "Error: Could not find the Next.js package (next/package.json)\n");
  const refused = `if test -L frontend/node_modules; then cat "${says}"; exit 1; fi`;
  const { of } = await red({
    installed: { "frontend/node_modules/next/index.js": "next\n", ...pkg("ui", "dist/index.js"), "packages/ui/dist/index.js": "\n" },
    prepare: (dir) => (ignoreOutput(dir), linkTo(dir, "frontend", "ui", "packages/ui")),
    commands: {
      build: `${refused}; test -f frontend/node_modules/ui/dist/index.js || { echo "Module not found: Can't resolve 'ui'"; exit 1; }`,
      reads: `${refused}; node -e "require('node:fs').readdirSync('packages/ui/dist')"`,
      page: `${refused}; test -f packages/ui/dist/cancel.js || { echo "no page /cancel"; exit 1; }`,
    },
    code: (dir) => write(dir, "packages/ui/dist/cancel.js", "\n"),
  });
  for (const id of ["build", "reads"]) assert.match(of[id].reason ?? "", /already passed/, `${id}: ${of[id].status}`);
  assert.equal(of.page.status, "pass", of.page.reason);
  assert.match(of.page.output, /without build output \(the verdict\)\nno page \/cancel/);
});

test("next-copied: a criterion runs once when the copy is the whole install", async () => {
  const runs = path.join(tempDir("pmx-red-runs-"), "runs");
  const { of } = await red({
    installed: { "node_modules/tool/index.js": "\n", "frontend/node_modules/next/index.js": "next\n", [`${DEEP}/node_modules/dep/index.js`]: "\n" },
    prepare: (dir) => (symlinkSync("next", path.join(dir, "frontend/node_modules/alias")), symlinkSync("../../node_modules/tool", path.join(dir, "frontend/node_modules/tool"))),
    code: (dir) => commit(dir, { "tsconfig.json": "{}\n" }), // says nothing about packages that lie in a node_modules
    commands: { red: `echo red >> "${runs}"; exit 1`, copies: `test ! -L node_modules && test ! -L frontend/node_modules && test ! -L ${DEEP}/node_modules` },
  });
  assert.equal(of.red.status, "pass");
  assert.match(of.copies.reason ?? "", /already passed/, "a link beside the copies");
  assert.equal(readFileSync(runs, "utf8"), "red\n");
});

test("next-copied: a criterion that was cut does not run again", async () => {
  const runs = path.join(tempDir("pmx-red-runs-"), "runs");
  const { of } = await redWith({ env: { PMX_VERIFY_LIMIT_SEC: "2" }, installed: { "frontend/node_modules/next/index.js": "next\n" }, prepare: withOther, commands: { hangs: `echo hangs >> "${runs}"; sleep 30` } });
  assert.equal(of.hangs.status, "inconclusive");
  assert.ok(of.hangs.timedOut);
  assert.equal(readFileSync(runs, "utf8"), "hangs\n");
});

test("deep-packages: without Next.js a criterion runs once", async () => {
  const runs = path.join(tempDir("pmx-red-runs-"), "runs");
  const { of } = await red({ installed: { [`${DEEP}/node_modules/dep/index.js`]: "\n" }, commands: { red: `echo red >> "${runs}"; exit 1` } });
  assert.equal(of.red.status, "pass");
  assert.equal(readFileSync(runs, "utf8"), "red\n");
});

// npm links the packages of a workspace and file: dependencies with relative links: node_modules/shared -> ../../shared.
// Each kind of link here leads to a package of its own, whose build output git ignores.
test("next-copied: the packages of the project still work", async () => {
  const lib = (name) => ({ [`${name}/package.json`]: `{"name":"${name}","main":"dist/index.js"}\n`, [`${name}/dist/index.js`]: "module.exports = 1;\n", [`${name}/env/.env`]: "KEY=1\n" });
  const { of } = await red({
    installed: { "frontend/node_modules/next/index.js": "next\n", ...lib("shared"), ...lib("scoped"), ...lib("stored"), "tool/package.json": '{"name":"tool","bin":"bin/tool.js"}\n', "tool/bin/tool.js": "#!/usr/bin/env node\nrequire('../dist/cli.js');\n", "tool/dist/cli.js": "\n" },
    prepare: (dir) => {
      write(dir, ".git/info/exclude", "dist/\nenv/\n");
      chmodSync(path.join(dir, "tool/bin/tool.js"), 0o755);
      const link = (to, name) => {
        mkdirSync(path.dirname(path.join(dir, "frontend/node_modules", name)), { recursive: true });
        symlinkSync(to, path.join(dir, "frontend/node_modules", name));
      };
      link("../../shared", "shared");
      link("../../../scoped", "@acme/scoped");
      link("../../../../stored", ".pnpm/node_modules/stored");
      link("../../tool", "tool");
      link("../tool/bin/tool.js", ".bin/tool");
      link("next", "alias");
    },
    commands: {
      plain: `cd frontend && node -e "require('shared')"`,
      scoped: `cd frontend && node -e "require('@acme/scoped')"`,
      stored: `cd frontend/node_modules/.pnpm && node -e "require('stored')"`,
      command: "cd frontend && npx --no-install tool",
      inside: 'test "$(readlink frontend/node_modules/alias)" = next && test "$(readlink frontend/node_modules/.bin/tool)" = ../tool/bin/tool.js',
      unwritten: `cd frontend && node -e "require('shared'); require('./feature.js')"`,
    },
  });
  for (const id of ["plain", "scoped", "stored", "command", "inside"]) assert.match(of[id].reason ?? "", /already passed/, `${id}: ${of[id].output}`);
  assert.equal(of.unwritten.status, "pass", of.unwritten.output);
});

test("next-copied: a package that changed since, whose build output git does not have, is looked at with links", async () => {
  const { of } = await red({
    installed: { "frontend/node_modules/next/index.js": "next\n", "shared/package.json": '{"main":"dist/index.js"}\n', "shared/dist/index.js": "\n" },
    prepare: (dir) => (write(dir, ".git/info/exclude", "dist/\n"), symlinkSync("../../shared", path.join(dir, "frontend/node_modules/shared"))),
    commands: { passes: `cd frontend && node -e "require('shared')" 2> /dev/null || { echo no; exit 1; }` },
    code: (dir) => commit(dir, { "shared/other.js": "\n" }),
  });
  assert.match(of.passes.reason ?? "", /already passed/, of.passes.output);
});

test("next-copied: a linked package outside the repository is the installed one", async () => {
  const outside = tempDir("pmx-red-outside-");
  write(outside, "index.js", "module.exports = 1;\n");
  const TMPDIR = path.join(tempDir("pmx-red-tmp-"), "deeper"); // so that the relative link does not fit there by chance
  mkdirSync(TMPDIR);
  const { of } = await redWith({
    env: { TMPDIR },
    installed: { "frontend/node_modules/next/index.js": "next\n" },
    prepare: (dir) => symlinkSync(path.relative(realpathSync(path.join(dir, "frontend/node_modules")), realpathSync(outside)), path.join(dir, "frontend/node_modules/outside")),
    commands: { one: `cd frontend && node -e "require('outside')"` },
  });
  assert.match(of.one.reason ?? "", /already passed/, of.one.output);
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

test("missing-package-unsure: Vite that does not find a package's entry is undecided only when its build output stayed behind", async () => {
  const says = path.join(tempDir("pmx-red-says-"), "says.txt");
  writeFileSync(says, 'Error: Failed to resolve entry for package "ui". The package may have incorrect main/module/exports specified in its package.json.\n');
  const vite = `cd apps/web && node -e "require.resolve('ui/package.json')" && cat "${says}"; exit 1`;
  const layout = { installed: { ...WEB, ...pkg("ui", "dist/index.js") }, commands: { vite } };
  const prepare = (dir) => (ignoreOutput(dir), linkTo(dir, "apps/web", "ui", "packages/ui"));
  const notWritten = await red({ ...layout, prepare: (dir) => (prepare(dir), write(dir, "out/report.js", "\n")) }); // not of the package
  assert.equal(notWritten.of.vite.status, "pass", notWritten.of.vite.reason);
  const behind = await red({ ...layout, prepare, code: (dir) => (commit(dir, { "packages/ui/src.js": "\n" }), write(dir, "packages/ui/dist/index.js", "\n")) });
  assert.equal(behind.of.vite.status, "inconclusive");
});

// npm links every folder of a workspace into the project's node_modules, so another app is a package too (T-186).
const SHOP = {
  tracked: ["package.json", "src/a.ts", "prisma/schema.prisma", "config/.env.example", "generated/.gitignore", "lib/.gitkeep"],
  output: ["dist/index.js", "dist/data.json", "dist/user.db.js", "dist/credentials/index.js", "dist/credentials/index.d.ts", "dist/credentials/package.json", "dist/node_modules/@acme/credential-provider/package.json", "dist/node_modules/@acme/credential-provider/data/regions.json", "generated/client.js", "lib/index.js", "src/a.js", "src/a.js.map", "src/a.d.ts"],
  own: [
    ".npmrc", "service-account.json", "local.txt", "dev.db", "prisma/dev.db", "src/other.js", "config/prod.json", "secrets/prod.json", // beside files of git, or in a folder with such a name
    "dist/.npmrc", "dist/server.P12", "dist/app.sqlite", "dist/app.sqlite-wal", "dist/id_rsa", "dist/google-credentials.json", "dist/serviceAccountKey.json", "dist/secrets/prod.json",
    ...[".yarnrc.yml", ".netrc", ".pgpass", ".pypirc", ".git-credentials", ".htpasswd", ".ssh/config", ".aws/config", "id_dsa", "id_ecdsa", "id_ed25519", "a.pfx", "a.p8", "a.ppk", "a.jks", "a.keystore", "a.kdbx", "a.tfvars", "a.tfstate", "a.tfstate.backup", "a.db", "a.db-shm", "a.db3", "a.sqlite3", "a.sqlite3-journal", "certs/a.txt", ".docker/config.json", ".kube/config", ".gnupg/a.txt", ".vercel/auth.json", ".firebase/token.json", ".azure/a.json", "node_modules/@acme/shop/credentials.json", "x-adminsdk-1.json"].map((f) => `dist/${f}`),
  ],
};

test("secrets-stay: of what git does not have only the build output of a package comes into the checkout", async () => {
  const seen = path.join(tempDir("pmx-red-seen-"), "seen");
  const outside = path.join(tempDir("pmx-red-outside-"), "key.txt");
  writeFileSync(outside, "KEY\n");
  await red({
    installed: { ...WEB, "apps/web/node_modules/.vite/x": "\n", ...Object.fromEntries(Object.values(SHOP).flat().map((f) => [`apps/shop/${f}`, "{}\n"])) },
    prepare: (dir) => {
      write(dir, ".git/info/exclude", [...SHOP.output, ...SHOP.own, "dist/link.js"].map((f) => `/apps/shop/${f}\n`).join(""));
      symlinkSync(outside, path.join(dir, "apps/shop/dist/link.js"));
      linkTo(dir, ".", "shop", "apps/shop");
    },
    commands: { one: `cd apps/shop && { find . -type f; find . -type l | sed 's/^/link /'; echo end; } >> "${seen}"; exit 1` },
  });
  const [first] = readFileSync(seen, "utf8").split("end\n"); // the run with the copies; one with links comes after it
  assert.deepEqual(first.trim().split("\n").sort(), [...SHOP.tracked, ...SHOP.output].map((f) => `./${f}`).concat("link ./dist/link.js").sort());
});

test("secrets-stay: a criterion that passes is not red because it needs a file that stayed behind", async () => {
  const { of } = await red({
    installed: { "packages/db/dev.db": "\n", ...dbReads("dev.db") },
    prepare: (dir) => (write(dir, ".git/info/exclude", "*.db\n"), linkTo(dir, ".", "db", "packages/db")),
    commands: { passes: `cd apps/web && node -e "require('db')" 2> /dev/null || { echo no; exit 1; }`, red: "echo not yet; exit 1" },
  });
  assert.match(of.passes.reason ?? "", /already passed/, of.passes.output);
  assert.match(of.passes.output, /with node_modules linked \(the verdict\)/);
  assert.equal(of.red.status, "pass", of.red.reason);
  assert.deepEqual([of.passes.kept, of.red.kept], [undefined, ["packages/db"]]);
});

for (const [what, folder, name] of [
  ["packages that a bundler put into the build output", "node_modules/@acme/credential-provider", "@acme/credential-provider"],
  ["a folder of the build output", "credentials", "./credentials"],
]) {
  test(`secrets-stay: a name like credentials does not take the package.json from ${what}`, async () => {
    const { of } = await red({
      installed: { ...WEB, ...pkg("api", "dist/index.js"), "packages/api/dist/index.js": `require("${name}");\n`, [`packages/api/dist/${folder}/package.json`]: '{"main":"main.js"}\n', [`packages/api/dist/${folder}/main.js`]: "\n" },
      prepare: (dir) => (ignoreOutput(dir), linkTo(dir, "apps/web", "api", "packages/api")),
      commands: { passes: `cd apps/web && node -e "require('api')"`, red: `cd apps/web && node -e "require('api'); console.log('not yet'); process.exit(1)"` },
    });
    assert.match(of.passes.reason ?? "", /already passed/, of.passes.output);
    assert.equal(of.red.status, "pass", of.red.reason);
    assert.match(of.red.output, /^not yet$/m);
  });
}

test("copy-cut: a package inside another one is copied once, with the links in its build output", async () => {
  const links = Array.from({ length: 2 }, (_, i) => `packages/ui/icons/dist/link-${i}`);
  const { of } = await red({
    installed: { ...WEB, ...pkg("ui", "index.js"), "packages/ui/index.js": "\n", ...pkg("ui/icons", "dist/index.js"), "packages/ui/icons/dist/index.js": "\n" },
    prepare: (dir) => {
      write(dir, ".git/info/exclude", "dist/\n");
      for (const link of links) symlinkSync("index.js", path.join(dir, link));
      linkTo(dir, "apps/web", "ui", "packages/ui");
      linkTo(dir, "apps/web", "icons", "packages/ui/icons");
    },
    commands: { red: `test -L ${links.at(-1)} && echo not yet; exit 1` },
  });
  assert.equal(of.red.status, "pass", of.red.reason);
  assert.match(of.red.output, /not yet/);
});

// For every node that starts with it: copying stuck.js takes 15 s, and who copies it writes down its process.
const STUCK_MS = 15_000;
const stuckCopy = () => {
  const dir = tempDir("pmx-red-stuck-");
  const pid = path.join(dir, "pid");
  writeFileSync(path.join(dir, "stuck.mjs"), `import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const { copyFileSync, promises } = fs;
const { copyFile } = promises;
const isStuck = (file) => String(file).endsWith("stuck.js") && (fs.writeFileSync(${JSON.stringify(pid)}, String(process.pid)), true);
fs.copyFileSync = (from, ...rest) => (isStuck(from) ? Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ${STUCK_MS}) : copyFileSync(from, ...rest));
promises.copyFile = (from, ...rest) => (isStuck(from) ? new Promise((done) => setTimeout(done, ${STUCK_MS})) : copyFile(from, ...rest));
syncBuiltinESMExports();
`);
  return { pid, env: { NODE_OPTIONS: `--import=${pathToFileURL(path.join(dir, "stuck.mjs"))}` } };
};
const STUCK = {
  installed: { ...WEB, "apps/web/node_modules/.vite/x": "\n", ...pkg("ui", "dist/index.js"), "packages/ui/dist/index.js": "\n", "packages/ui/dist/stuck.js": "\n" },
  prepare: (dir) => (ignoreOutput(dir), linkTo(dir, "apps/web", "ui", "packages/ui")),
};
const worktrees = (dir) => sh(dir, "git worktree list").stdout.trim().split("\n").length;

test("copy-cut: copying build output is cut at its limit, and the criterion is undecided", async () => {
  const mark = path.join(tempDir("pmx-red-ran-"), "ran");
  const { env } = stuckCopy();
  const { dir, of } = await redWith({ ...STUCK, env: { ...env, PMX_VERIFY_LIMIT_SEC: "2" }, commands: { build: `touch "${mark}"; exit 1` } });
  assert.equal(of.build.status, "inconclusive", of.build.output);
  assert.match(of.build.reason, /build output of packages\/ui .*timed out after 2s/);
  assert.equal(of.build.timedOut?.afterSec, 2);
  assert.ok(!existsSync(mark), "the criterion ran without the build output");
  assert.equal(worktrees(dir), 1, "the worktree is left");
});

test("copy-cut: build output that cannot be copied leaves the criterion undecided and says why", async () => {
  const shim = path.join(tempDir("pmx-red-broken-"), "broken.mjs");
  writeFileSync(shim, `import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
fs.promises.copyFile = async () => { throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" }); };
syncBuiltinESMExports();
`);
  const { of } = await redWith({ ...STUCK, env: { NODE_OPTIONS: `--import=${pathToFileURL(shim)}` }, commands: { build: "echo not yet; exit 1" } });
  assert.equal(of.build.status, "inconclusive", of.build.output);
  assert.match(of.build.reason, /build output of packages\/ui .*no space left/);
});

test("copy-stopped: SIGTERM while build output is copied stops verify at once and leaves nothing", async () => {
  const dir = tempProject();
  for (const [f, text] of Object.entries(STUCK.installed)) write(dir, f, text);
  STUCK.prepare(dir);
  commit(dir, { [FILE]: acceptance("demo", ["one", "two", "three"].map((id) => item(id, "true"))) });
  const { pid, env } = stuckCopy();
  const TMPDIR = tempDir("pmx-red-stopped-");
  const child = spawn("scripts/verify", [], { cwd: dir, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...env, TMPDIR, PATH: fakeBin(), CI: "", GITHUB_ACTIONS: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" } });
  let out = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (d) => (out += d));
  const closed = new Promise((done) => child.on("close", done));
  for (const end = Date.now() + 30_000; !existsSync(pid) && Date.now() < end; ) await sleep(50);
  assert.ok(existsSync(pid), `never got to the copy: ${out}`);
  const start = Date.now();
  child.kill("SIGTERM");
  const code = await closed;
  assert.ok(Date.now() - start < 7000, `took ${Date.now() - start} ms`);
  assert.equal(code, 143, out);
  assert.match(out, /stopped by SIGTERM while running red-copy-build-output/);
  assert.equal(sh(dir, `ps -o stat= -p ${readFileSync(pid, "utf8")} | grep -v Z`).stdout, "", "the copy is still running");
  assert.equal(worktrees(dir), 1, "the worktree is left");
  assert.deepEqual(readdirSync(TMPDIR), []);
});

test("kept-told: verify says that a red result may come from a file of a package that stayed behind", () => {
  const dir = tempProject({ ...WEB, ...pkg("db", "index.js"), "packages/db/index.js": "\n", ...pkg("ui", "index.js"), "packages/ui/index.js": "\n" });
  write(dir, "apps/web/node_modules/.vite/x", "\n");
  write(dir, ".git/info/exclude", "*.db\n");
  for (const name of ["db", "ui"]) linkTo(dir, "apps/web", name, `packages/${name}`);
  commit(dir, { [FILE]: acceptance("demo", ["one", "two", "three"].map((id) => item(id, `test -f done-${id} || { echo not yet; exit 1; }`))) });
  commit(dir, { "done-one": "\n", "done-two": "\n", "done-three": "\n" });
  const notes = () => verify(dir).stdout.split("\n").filter((line) => line.includes("stayed out"));
  assert.deepEqual(notes(), []);
  write(dir, "packages/db/customers.db", "\n");
  const told = notes();
  assert.equal(told.length, 1, told.join("\n"));
  assert.match(told[0], /note: .*demo\/one, demo\/two, demo\/three.*packages\/db/);
  assert.doesNotMatch(told[0], /customers|packages\/ui/);
});

test("kept-told: nothing is said where the run with links had the packages and the file", async () => {
  const { of } = await red({
    installed: { "frontend/node_modules/next/index.js": "\n", ...pkg("db", "index.js"), "packages/db/index.js": "\n", "packages/db/dev.db": "\n" },
    prepare: (dir) => (write(dir, ".git/info/exclude", "*.db\n"), linkTo(dir, "frontend", "db", "packages/db")),
    commands: { red: "echo not yet; exit 1" },
  });
  assert.equal(of.red.status, "pass", of.red.reason);
  assert.match(of.red.output, /with node_modules linked/);
  assert.equal(of.red.kept, undefined);
});

test("kept-told: a file that verify may not read is named with its package", async () => {
  const { of } = await red({
    installed: { ...WEB, ...pkg("shop", "dist/index.js"), "packages/shop/dist/index.js": "\n", "packages/shop/dist/a.txt": "\n", ...pkg("ui", "dist/index.js"), "packages/ui/dist/index.js": "\n" },
    prepare: (dir) => {
      ignoreOutput(dir);
      for (const name of ["shop", "ui"]) linkTo(dir, "apps/web", name, `packages/${name}`);
      chmodSync(path.join(dir, "packages/shop/dist/a.txt"), 0);
    },
    commands: { red: "echo not yet; exit 1" },
  });
  assert.equal(of.red.status, "pass", of.red.reason);
  assert.deepEqual(of.red.kept, ["packages/shop"]);
});
