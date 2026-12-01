import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { commit, sh, tempProject, write } from "./verify-helpers.mjs";

const script = path.join(import.meta.dirname, "..", "worktree-deps");

test("a worktree with the same lockfile gets a real copy of the main checkout's node_modules", () => {
  const dir = tempProject();
  const wt = path.join(mkdtempSync(path.join(tmpdir(), "pmx-wtdeps-")), "wt");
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
  const wt = path.join(mkdtempSync(path.join(tmpdir(), "pmx-wtdeps-")), "wt");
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
