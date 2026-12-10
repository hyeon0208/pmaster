import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { sh } from "./verify-helpers.mjs";
import { resolveBase } from "../lib/verify/git.mjs";

// A repo with main and dev, and a feature branch cut from dev.
function repo() {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-base-"));
  sh(dir, "git init -q -b main && git config user.email t@t && git config user.name t && echo a > a && git add a && git commit -qm main");
  sh(dir, "git branch dev && git checkout -q dev && echo b > b && git add b && git commit -qm dev && git checkout -q -b feat/x && echo c > c && git add c && git commit -qm feat");
  return dir;
}

test("mergeInto dev compares with dev when dev exists", () => {
  const dir = repo();
  try {
    const r = resolveBase(dir, "dev");
    assert.equal(r.base, "dev");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("mergeInto main keeps comparing with main", () => {
  const dir = repo();
  try {
    const r = resolveBase(dir, "main");
    assert.equal(r.base, "main");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("mergeInto dev without a dev branch falls back to the default branch", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-base-"));
  try {
    sh(dir, "git init -q -b main && git config user.email t@t && git config user.name t && echo a > a && git add a && git commit -qm main && git checkout -q -b feat/y && echo c > c && git add c && git commit -qm feat");
    assert.equal(resolveBase(dir, "dev").base, "main");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
