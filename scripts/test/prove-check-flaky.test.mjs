// prove-check-flaky (T-021): the prove-check test must count only its own temp worktrees, not those of another
// prove-check run going at the same time. The preload below plays that other run: each time a command runs
// scripts/prove-check, a pmx-prove-* folder appears in the temp folder of the test process (temp-dir.mjs sets TMPDIR).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

const repoRoot = path.join(import.meta.dirname, "..", "..");

test("leftovers-own-tmp: a concurrent prove-check's temp folder does not fail the merge-base test", () => {
  const dir = tempDir("pmx-flaky-");
  const preload = path.join(dir, "other-run.mjs");
  writeFileSync(preload, `import cp from "node:child_process";
import { mkdtempSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import path from "node:path";
const orig = cp.spawnSync;
cp.spawnSync = (cmd, args, opts) => {
  if (Array.isArray(args) && args.some((a) => String(a).includes("scripts/prove-check --check"))) mkdtempSync(path.join(process.env.TMPDIR, "pmx-prove-other-"));
  return orig(cmd, args, opts);
};
syncBuiltinESMExports();
`);
  const r = spawnSync(process.execPath, ["--import", preload, "--test", "--test-name-pattern", "merge-base by default", path.join(repoRoot, "scripts/test/prove-check.test.mjs")], { cwd: repoRoot, encoding: "utf8", timeout: 120000, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "NODE_TEST_CONTEXT")) });
  rmSync(dir, { recursive: true, force: true });
  assert.match(r.stdout, /# pass 1|ℹ pass 1/, "the merge-base test ran");
  assert.equal(r.status, 0, r.stdout.slice(-1500));
});
