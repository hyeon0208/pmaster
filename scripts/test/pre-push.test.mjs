import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, cpSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..", "..");
const zero = "0".repeat(40);

// Run the real hook inside a throwaway copy of the guard and config files.
function hook(line, cfg = { branchStrategy: "gitflow" }) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-prepush-"));
  try {
    spawnSync("git", ["init", "-q", dir]);
    cpSync(path.join(repoRoot, "scripts", "lib"), path.join(dir, "scripts", "lib"), { recursive: true });
    writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify(cfg));
    return spawnSync("bash", [path.join(repoRoot, ".githooks", "pre-push")], {
      cwd: dir, input: line, encoding: "utf8", env: { ...process.env, PATH: process.env.PATH },
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("pushing to main with gitflow is refused", () => {
  const r = hook(`refs/heads/feat/x abc refs/heads/main def\n`);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /direct push to main is blocked/);
});

test("pushing to dev is refused", () => {
  const r = hook(`refs/heads/feat/x abc refs/heads/dev ${zero}\n`);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /direct push to dev is blocked/);
});

test("pushing main is allowed only with main strategy and autoPush", () => {
  const blocked = hook(`refs/heads/main abc refs/heads/main def\n`, { branchStrategy: "main", autoPush: false });
  assert.equal(blocked.status, 1);
  const allowed = hook(`refs/heads/main abc refs/heads/main def\n`, { branchStrategy: "main", autoPush: true });
  assert.doesNotMatch(allowed.stderr, /blocked/);
});

test("a feature branch is not refused by the branch check", () => {
  const r = hook(`refs/heads/feat/x abc refs/heads/feat/x def\n`);
  assert.doesNotMatch(r.stderr, /blocked/);
});
