// The red check at the commit that added a criterion: which node_modules it gets, and what a missing package means (T-153).
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checkRed, checkRedFromTests } from "../lib/verify/red.mjs";
import { acceptance, commit, item, sh, tempProject, write } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

const DEEP = "templates/frontend/app";
const FILE = "product/features/demo/acceptance.json";

// Commits one criterion per command and runs the red check on them; installed are files that git ignores.
async function red({ commands, installed = {}, prepare = () => {}, onStart }) {
  const dir = tempProject({ "frontend/package.json": "{}\n", [`${DEEP}/package.json`]: "{}\n" });
  for (const [f, text] of Object.entries(installed)) write(dir, f, text);
  prepare(dir);
  const items = Object.entries(commands).map(([id, command]) => item(id, command));
  commit(dir, { [FILE]: acceptance("demo", items) });
  const mergeBase = sh(dir, "git rev-parse main").stdout.trim();
  const results = await checkRed({ onStart, top: dir, rootRel: "", root: dir, mergeBase, items: items.map((i) => ({ feature: "demo", rel: FILE, item: i })) });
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

test("deep-packages: without Next.js only a folder right under the project gets a link, and links that are in git are not followed", async () => {
  const { of } = await red({
    installed: { "frontend/node_modules/dep/index.js": "\n", [`${DEEP}/node_modules/dep/index.js`]: "\n" },
    prepare: (dir) => symlinkSync(".", path.join(dir, "loop")),
    commands: { one: `test -L loop && test -L frontend/node_modules && test ! -L ${DEEP}/node_modules` },
  });
  assert.match(of.one.reason ?? "", /already passed/, of.one.output);
});

// "with a package of the project" is an install that a copy does not hold whole: there a criterion runs a second time.
for (const [what, next, shared] of [["without Next.js", false, false], ["with Next.js", true, false], ["with a package of the project", false, true], ["with both", true, true]]) {
  test(`deep-packages: what a red criterion writes in a deep node_modules ${what} does not reach the installed one`, async () => {
    const own = `${DEEP}/node_modules`;
    const { dir, of } = await red({
      installed: { [`${own}/dep/index.js`]: "installed\n", ...(next && { [`${own}/next/index.js`]: "next\n" }), "shared/index.js": "\n" },
      prepare: (dir) => shared && symlinkSync("../../../../shared", path.join(dir, own, "shared")),
      commands: { red: `cd ${DEEP} && echo changed > node_modules/dep/index.js; rm -r node_modules; exit 1` },
    });
    assert.equal(of.red.status, "pass", of.red.reason);
    assert.equal(readFileSync(path.join(dir, own, "dep/index.js"), "utf8"), "installed\n");
  });
}

test("deep-packages: a package of the project in a deep folder is the installed one", async () => {
  const { of } = await red({
    installed: { [`${DEEP}/node_modules/dep/index.js`]: "\n", "shared/package.json": '{"main":"dist/index.js"}\n', "shared/dist/index.js": "\n" },
    prepare: (dir) => (write(dir, ".git/info/exclude", "dist/\n"), symlinkSync("../../../../shared", path.join(dir, DEEP, "node_modules/shared"))),
    commands: { one: `cd ${DEEP} && node -e "require('shared')"` },
  });
  assert.match(of.one.reason ?? "", /already passed/, of.one.output);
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
    commands: { one: 'test "$(readlink apps/a/node_modules)" = ../b/node_modules' },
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

// A link to a package of the project: the copy is not the whole install.
const withShared = (dir) => symlinkSync("../../shared", path.join(dir, "frontend/node_modules/shared"));

test("next-copied: what fails with a copy that is not the whole install is judged by a run with links, in a checkout of its own", async () => {
  const runs = path.join(tempDir("pmx-red-runs-"), "runs");
  const { of } = await red({
    installed: { "frontend/node_modules/next/index.js": "next\n" },
    prepare: withShared,
    commands: {
      red: `echo red >> "${runs}"; test -L frontend/node_modules && echo "seen with links" || echo "seen with the copy"; exit 1`,
      passes: `echo passes >> "${runs}"; test ! -L frontend/node_modules`,
      leaves: "test -e left && exit 0; touch left; exit 1",
      "tool-in-copy": "test -L frontend/node_modules || exit 127; exit 1",
      "tool-in-links": "test -L frontend/node_modules && exit 127; exit 1",
    },
  });
  assert.deepEqual(Object.fromEntries(Object.entries(of).map(([id, r]) => [id, r.status])), { red: "pass", passes: "fail", leaves: "pass", "tool-in-copy": "pass", "tool-in-links": "inconclusive" });
  assert.deepEqual(readFileSync(runs, "utf8").trim().split("\n"), ["red", "passes", "red"]);
  assert.match(of.red.output, /with a copy of node_modules\nseen with the copy\n[^]*with node_modules linked \(the verdict\)\nseen with links/);
});

test("next-copied: a run with links that passes because Next.js did not start is not the verdict", async () => {
  const says = path.join(tempDir("pmx-red-says-"), "says.txt");
  writeFileSync(says, "Error: Could not find the Next.js package (next/package.json)\n");
  const { of } = await red({
    installed: { "frontend/node_modules/next/index.js": "next\n" },
    prepare: withShared,
    commands: { gone: `if test -L frontend/node_modules; then cat "${says}"; else echo "built /old-page"; exit 1; fi` },
  });
  assert.equal(of.gone.status, "pass", of.gone.reason);
  assert.match(of.gone.output, /with a copy of node_modules \(the verdict\)\nbuilt \/old-page/);
});

test("next-copied: a criterion runs once when the copy is the whole install", async () => {
  const runs = path.join(tempDir("pmx-red-runs-"), "runs");
  const { of } = await red({
    installed: { "node_modules/tool/index.js": "\n", "frontend/node_modules/next/index.js": "next\n", [`${DEEP}/node_modules/dep/index.js`]: "\n" },
    prepare: (dir) => (symlinkSync("next", path.join(dir, "frontend/node_modules/alias")), symlinkSync("../../node_modules/tool", path.join(dir, "frontend/node_modules/tool"))),
    commands: { red: `echo red >> "${runs}"; exit 1`, copies: `test ! -L node_modules && test ! -L frontend/node_modules && test ! -L ${DEEP}/node_modules` },
  });
  assert.equal(of.red.status, "pass");
  assert.match(of.copies.reason ?? "", /already passed/, "a link beside the copies");
  assert.equal(readFileSync(runs, "utf8"), "red\n");
});

test("next-copied: a criterion that was cut does not run again", async () => {
  const runs = path.join(tempDir("pmx-red-runs-"), "runs");
  const { of } = await redWith({ env: { PMX_VERIFY_LIMIT_SEC: "2" }, installed: { "frontend/node_modules/next/index.js": "next\n" }, prepare: withShared, commands: { hangs: `echo hangs >> "${runs}"; sleep 30` } });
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
test("next-copied: the packages of the project still work, and their folders stay as the commit has them", async () => {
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
      folders: "for p in shared scoped stored tool; do test -f $p/package.json && test ! -e $p/dist && test ! -e $p/env || exit 1; done",
      unwritten: `cd frontend && node -e "require('shared'); require('./feature.js')"`,
      own: `cd shared && node -e "require('./dist/index.js')"`,
    },
  });
  for (const id of ["plain", "scoped", "stored", "command", "inside", "folders"]) assert.match(of[id].reason ?? "", /already passed/, `${id}: ${of[id].output}`);
  for (const id of ["unwritten", "own"]) assert.equal(of[id].status, "pass", `${id}: ${of[id].output}`);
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
