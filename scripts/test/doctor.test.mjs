import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const doctor = new URL("../doctor", import.meta.url).pathname;

function gitStub(hooksPath) {
  const answer = hooksPath ? `echo '${hooksPath}'` : "exit 1";
  return `case "$*" in *"config core.hooksPath"*) ${answer} ;; *) echo 'git version 2.40.0' ;; esac`;
}

// Fake tools that print a version, so the result does not depend on this machine.
const FAKES = {
  // Answers `git -C <root> config core.hooksPath` too; the real repo config is never read.
  git: gitStub(".githooks"),
  claude: "echo '2.1.0 (Claude Code)'",
  // `node -e` asks for the Playwright browser path; any executable file counts as installed.
  node: `case "$1" in -e) printf /bin/sh ;; *) echo 'v99.0.0' ;; esac`,
  java: "echo 'openjdk version \"99.0.1\"' >&2",
  docker: "echo 'Docker version 29.0.0'",
  gh: "echo 'gh version 2.80.0'",
  gitleaks: "echo '8.20.0'",
  npx: "echo '1.50.0'",
};

function run(overrides = {}) {
  const bin = mkdtempSync(join(tmpdir(), "pmx-doctor-"));
  for (const [name, body] of Object.entries({ ...FAKES, ...overrides })) {
    if (body === null) continue;
    const file = join(bin, name);
    writeFileSync(file, `#!/bin/sh\n${body}\n`);
    chmodSync(file, 0o755);
  }
  const r = spawnSync("/bin/bash", [doctor], {
    encoding: "utf8",
    env: { PATH: `${bin}:/usr/bin:/bin` },
  });
  rmSync(bin, { recursive: true });
  return r;
}

test("all tools present passes", () => {
  const r = run();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /missing|old/);
});

test("missing gitleaks fails with install hint", () => {
  const r = run({ gitleaks: null });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /missing gitleaks \(required\): .*brew install gitleaks/);
});

test("old node fails", () => {
  const r = run({ node: "echo 'v1.0.0'" });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /old node 1\.0\.0 < \d+/);
});

test("missing optional playwright does not fail", () => {
  const r = run({ npx: null });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /missing playwright \(optional\)/);
});

test("missing Playwright browser is optional and shows the install command", () => {
  const r = run({ node: `case "$1" in -e) printf /nonexistent ;; *) echo 'v99.0.0' ;; esac` });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /missing playwright chromium \(optional\): cd frontend && npx playwright install chromium/);
});

test("git hooks off fails with the command to turn them on", () => {
  const r = run({ git: gitStub(null) });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /git config core\.hooksPath \.githooks/);
});
