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
