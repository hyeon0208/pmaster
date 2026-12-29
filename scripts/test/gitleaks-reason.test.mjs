// gitleaks-error-reason (T-073): a gitleaks that is there but fails is not reported as missing.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { secretProblem } from "../lib/cross-review.mjs";
import { isToolError } from "../lib/verify/run.mjs";
import { tempDir } from "./temp-dir.mjs";
import { fakeBin, sh, tempProject, write } from "./verify-helpers.mjs";

test("gl-reason: a gitleaks that ends without reading its input is named with the real error, and nothing is posted", () => {
  const log = path.join(tempDir("pmx-gl-"), "calls");
  const dir = tempProject({
    "workflow.config.json": JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true } }),
    "TASKS.md": "# Tasks\n\n## Planned\n\n## In Progress\n\n## Completed\n",
    ".github/pull_request_template.md": "## What\n",
  });
  write(dir, ".pmaster/pr/T-1.md", "x ".repeat(200_000)); // more than a pipe holds, so the write always fails
  const r = sh(dir, "scripts/land --message 'feat: x' --body .pmaster/pr/T-1.md", { PATH: fakeBin({ gitleaks: "exit 0", gh: `echo "$1 $2" >> ${log}` }), CI: "" });
  assert.notEqual(r.status, 0);
  // Without the output in the message: verify reads those words as a missing tool, and the red check needs a plain failure.
  assert.ok(/gitleaks could not run \(exit 0, EPIPE\)/.test(r.stdout + r.stderr), "the real error is not named");
  assert.ok(!/not found/.test(r.stdout + r.stderr), "it is reported as missing");
  assert.equal(isToolError(1, r.stdout + r.stderr), true, "verify still reads it as a tool problem, not as a failing test");
  assert.equal(existsSync(log), false, "gh is not called");

  const before = process.env.PATH;
  process.env.PATH = path.dirname(log);
  try {
    assert.match(secretProblem("x", {}), /^gitleaks not found/);
  } finally {
    process.env.PATH = before;
  }
});
