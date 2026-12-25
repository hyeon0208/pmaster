import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, lstatSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { commit, sh, tempProject, write } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

const script = path.join(import.meta.dirname, "..", "worktree-deps");

test("a worktree with the same lockfile gets a real copy of the main checkout's node_modules", () => {
  const dir = tempProject();
  const wt = path.join(tempDir("pmx-wtdeps-"), "wt");
  try {
    commit(dir, { "frontend/package-lock.json": '{"lockfileVersion":3}\n', "frontend/package.json": "{}\n" });
    mkdirSync(path.join(dir, "frontend", "node_modules", "x"), { recursive: true });
    sh(dir, `git worktree add -q --detach ${wt}`);
    const r = sh(dir, `${script} ${wt}`);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /frontend copied from the main checkout/);
    assert.ok(!lstatSync(path.join(wt, "frontend", "node_modules")).isSymbolicLink(), "a symlink breaks Next.js turbopack");
    assert.ok(existsSync(path.join(wt, "frontend", "node_modules", "x")));
  } finally {
    sh(dir, `git worktree remove --force ${wt}`);
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a different lockfile is not linked", () => {
  const dir = tempProject();
  const wt = path.join(tempDir("pmx-wtdeps-"), "wt");
  try {
    commit(dir, { "frontend/package-lock.json": '{"lockfileVersion":3}\n', "frontend/package.json": '{"name":"x","version":"1.0.0"}\n' });
    mkdirSync(path.join(dir, "frontend", "node_modules"), { recursive: true });
    sh(dir, `git worktree add -q --detach ${wt}`);
    write(wt, "frontend/package-lock.json", '{"lockfileVersion":3,"name":"x","version":"1.0.0","packages":{"":{"name":"x","version":"1.0.0"}}}\n');
    const r = sh(dir, `${script} ${wt}`);
    assert.match(r.stdout, /frontend npm ci/);
    assert.ok(!existsSync(path.join(wt, "frontend", "node_modules")) || !lstatSync(path.join(wt, "frontend", "node_modules")).isSymbolicLink());
  } finally {
    sh(dir, `git worktree remove --force ${wt}`);
    rmSync(dir, { recursive: true, force: true });
  }
});

// T-085: prove-check compares these lines between its cases. The tool stands first on PATH and always fails.
for (const [what, tool, lock, line] of [
  ["a copy", ["cp", "exit 1"], '{"lockfileVersion":3}\n', "worktree-deps: frontend install failed, no node_modules"],
  ["npm ci, whose output ends in mid-line", ["npm", "mkdir node_modules; printf 'no newline'; exit 1"], '{"lockfileVersion":3,"name":"x"}\n', "worktree-deps: frontend install failed, node_modules left"],
]) {
  test(`deps-names-failed: ${what} that failed is named with what it left`, () => {
    const dir = tempProject();
    const wt = path.join(tempDir("pmx-wtdeps-"), "wt");
    const bin = tempDir("pmx-wtdeps-bin-");
    writeFileSync(path.join(bin, tool[0]), `#!/bin/sh\n${tool[1]}\n`);
    chmodSync(path.join(bin, tool[0]), 0o755);
    try {
      commit(dir, { "frontend/package-lock.json": '{"lockfileVersion":3}\n', "frontend/package.json": "{}\n" });
      mkdirSync(path.join(dir, "frontend", "node_modules", "x"), { recursive: true });
      sh(dir, `git worktree add -q --detach ${wt}`);
      write(wt, "frontend/package-lock.json", lock);
      const r = sh(dir, `${script} ${wt}`, { PATH: `${bin}:${process.env.PATH}` });
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.ok(r.stdout.split("\n").includes(line), r.stdout);
    } finally {
      sh(dir, `git worktree remove --force ${wt}`);
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

// T-098: a cp that made a part of node_modules and failed. The first `fails` calls do that, the later ones copy.
// locked: the part cannot be removed.
function halfCopy(fails, check, { locked = false } = {}) {
  const dir = tempProject();
  const wt = path.join(tempDir("pmx-wtdeps-"), "wt");
  const bin = tempDir("pmx-wtdeps-bin-");
  const calls = path.join(bin, "calls");
  const real = sh(dir, "command -v cp").stdout.trim();
  writeFileSync(path.join(bin, "cp"), `#!/bin/sh
echo x >> "${calls}"
[ "$(wc -l < "${calls}")" -gt ${fails} ] && exec "${real}" "$@"
for to; do :; done
mkdir -p "$to/half/way"
${locked ? 'chmod 555 "$to/half"' : ""}
exit 1
`);
  chmodSync(path.join(bin, "cp"), 0o755);
  const installed = path.join(wt, "frontend", "node_modules");
  try {
    commit(dir, { "frontend/package-lock.json": '{"lockfileVersion":3}\n', "frontend/package.json": "{}\n" });
    mkdirSync(path.join(dir, "frontend", "node_modules", "x"), { recursive: true });
    sh(dir, `git worktree add -q --detach ${wt}`);
    check({
      run: (PATH = `${bin}:${process.env.PATH}`) => sh(dir, `${script} ${wt}`, { PATH }),
      has: (p = "") => existsSync(path.join(installed, p)),
    });
  } finally {
    if (existsSync(path.join(installed, "half"))) chmodSync(path.join(installed, "half"), 0o755);
    sh(dir, `git worktree remove --force ${wt}`);
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const fails of [1, 2]) {
  test(`copy-starts-clean: after ${fails} half-done cp the next one does not copy into what is left`, () => {
    halfCopy(fails, ({ run, has }) => {
      const r = run();
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.match(r.stdout, /^worktree-deps: frontend copied from the main checkout$/m);
      assert.ok(has("x"), "the package is not where it belongs");
      assert.ok(!has("node_modules"), "copied into the half-done folder");
      assert.ok(!has("half"), "a part of the failed copy is left");
    });
  });
}

test("copy-starts-clean: nothing is copied into a part that cannot be removed", { skip: process.getuid?.() === 0 && "root can remove it" }, () => {
  halfCopy(1, ({ run, has }) => {
    const r = run();
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /^worktree-deps: frontend install failed, node_modules left$/m);
    assert.ok(!has("node_modules"), "copied into the half-done folder");
  }, { locked: true });
});

test("failed-copy-removed: the next run does not take a half-done copy for an installed one", () => {
  halfCopy(99, ({ run, has }) => {
    const r = run();
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /^worktree-deps: frontend install failed, no node_modules$/m);
    assert.ok(!has(), "the half-done node_modules is left");
    const again = run(process.env.PATH);
    assert.equal(again.status, 0, again.stdout + again.stderr);
    assert.match(again.stdout, /^worktree-deps: frontend copied from the main checkout$/m);
    assert.ok(has("x"));
  });
});
