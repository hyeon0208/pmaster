import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..", "..");
const zero = "0".repeat(40);

// A throwaway repo with the guard module and its own config. CLAUDE_PROJECT_DIR points elsewhere on purpose:
// the hook must read the config of the repository being pushed, not of the session.
function repo(cfg) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-hooks-"));
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t"], { cwd: dir });
  cpSync(path.join(repoRoot, "scripts", "lib"), path.join(dir, "scripts", "lib"), { recursive: true });
  if (cfg) writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify(cfg));
  return dir;
}
const env = { ...process.env, CLAUDE_PROJECT_DIR: repoRoot };

function prePush(line, cfg = { branchStrategy: "gitflow" }) {
  const dir = repo(cfg);
  try {
    return spawnSync("bash", [path.join(repoRoot, ".githooks", "pre-push")], { cwd: dir, input: line, encoding: "utf8", env });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("pushing to main with gitflow is refused", () => {
  const r = prePush("refs/heads/feat/x abc refs/heads/main def\n");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /push to main is blocked/);
});

test("pushing to dev is refused", () => {
  const r = prePush(`refs/heads/feat/x abc refs/heads/dev ${zero}\n`);
  assert.equal(r.status, 1);
});

test("deleting main or dev is refused, even when main pushes are allowed", () => {
  assert.equal(prePush(`(delete) ${zero} refs/heads/dev abc\n`).status, 1);
  assert.equal(prePush(`(delete) ${zero} refs/heads/main abc\n`, { branchStrategy: "main", autoPush: true }).status, 1);
});

test("main is allowed only with main strategy and autoPush, read from the pushed repo", () => {
  assert.equal(prePush("refs/heads/main abc refs/heads/main def\n", { branchStrategy: "main", autoPush: false }).status, 1);
  const allowed = prePush("refs/heads/main abc refs/heads/main def\n", { branchStrategy: "main", autoPush: true });
  assert.doesNotMatch(allowed.stderr, /blocked/);
});

test("a feature branch is not refused by the branch check", () => {
  assert.doesNotMatch(prePush("refs/heads/feat/x abc refs/heads/feat/x def\n").stderr, /blocked/);
});

test("pre-commit refuses a staged .env file but not .env.example", () => {
  const dir = repo();
  try {
    writeFileSync(path.join(dir, ".env"), "TOKEN=x\n");
    writeFileSync(path.join(dir, ".env.example"), "TOKEN=\n");
    spawnSync("git", ["add", ".env", ".env.example"], { cwd: dir });
    const r = spawnSync("bash", [path.join(repoRoot, ".githooks", "pre-commit")], { cwd: dir, encoding: "utf8", env });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /\.env files are staged/);
    assert.doesNotMatch(r.stderr, /\.env\.example/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
