import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { commit, sh, tempProject, write } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

// The check: check.mjs fails when any file under src/ contains its banned word. The run is the whole check command.
const checkJs = (word) => `const fs=require("fs");for(const f of fs.readdirSync("src"))if(fs.readFileSync("src/"+f,"utf8").includes("${word}")){console.log("banned in "+f);process.exit(1)}`;
const RUN = 'test ! -f check.cjs || node check.cjs';

// A patch made on the base commit: write files, diff, reset.
function patch(dir, name, files) {
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  const file = path.join(dir, ".pmaster", "corrections", "m-1", name);
  sh(dir, `mkdir -p .pmaster/corrections/m-1 && git add -A && git diff --cached > "${file}" && git reset -q --hard`);
  return file;
}

function project(src = "ok\n") {
  const dir = tempProject({ "src/a.txt": src });
  commit(dir, { "src/b.txt": "work in progress, its own run fails on purpose: BROKEN\n" }, "red commit on the feature branch");
  return dir;
}

const prove = (dir, check, repro, extra = "") => sh(dir, `scripts/prove-check --check "${check}" --repro "${repro}" --run '${RUN}' --base main ${extra}`);
// Counted in a temp folder of the test's own: another prove-check run at the same time uses the shared one (T-021).
const leftovers = (dir = tmpdir()) => readdirSync(dir).filter((f) => f.startsWith("pmx-prove-"));

test("proven: base + check passes, repro alone passes, check + repro fails; proof files are written", () => {
  const dir = project();
  sh(dir, "git switch -q main");
  const check = patch(dir, "check.patch", { "check.cjs": checkJs("forbidden") });
  const repro = patch(dir, "repro.patch", { "src/c.txt": "forbidden\n" });
  sh(dir, "git switch -q feat");
  const r = prove(dir, check, repro);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /prove-check: PROVEN/);
  const proof = JSON.parse(readFileSync(path.join(path.dirname(check), "proof.json"), "utf8"));
  assert.equal(proof.proven, true);
  assert.deepEqual(proof.cases.map((c) => c.exit === 0), [true, true, false]);
  assert.match(proof.cases[2].output, /banned in c\.txt/);
  assert.match(readFileSync(path.join(path.dirname(check), "proof.md"), "utf8"), /# proof: PROVEN/);
  assert.equal(sh(dir, "git worktree list | wc -l").stdout.trim(), "1", "no worktree left");
});

test("the base already fails with the check: propose only", () => {
  const dir = project("forbidden\n");
  sh(dir, "git switch -q main");
  const check = patch(dir, "check.patch", { "check.cjs": checkJs("forbidden") });
  const repro = patch(dir, "repro.patch", { "src/c.txt": "forbidden\n" });
  const r = prove(dir, check, repro);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /propose only/);
  assert.equal(JSON.parse(readFileSync(path.join(path.dirname(check), "proof.json"), "utf8")).proven, false);
});

test("the repro breaks the run without the check: not proven", () => {
  const dir = project();
  sh(dir, "git switch -q main");
  const check = patch(dir, "check.patch", { "check.cjs": checkJs("forbidden") });
  const repro = patch(dir, "repro.patch", { "check.cjs": "process.exit(3)" });
  const r = prove(dir, check, repro);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /rewrite the repro|does not apply/);
});

test("the check does not catch the repro: not proven", () => {
  const dir = project();
  sh(dir, "git switch -q main");
  const check = patch(dir, "check.patch", { "check.cjs": checkJs("forbidden") });
  const repro = patch(dir, "repro.patch", { "src/c.txt": "something else\n" });
  const r = prove(dir, check, repro);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /does not catch the repro/);
});

test("the base is the merge-base by default, not the failing HEAD; no temp worktree is left", () => {
  const ownTmp = tempDir("pmx-provetest-");
  const dir = project();
  sh(dir, "git switch -q main");
  const check = patch(dir, "check.patch", { "check.cjs": checkJs("BROKEN") });
  const repro = patch(dir, "repro.patch", { "src/c.txt": "BROKEN\n" });
  sh(dir, "git switch -q feat");
  const r = sh(dir, `scripts/prove-check --check "${check}" --repro "${repro}" --run '${RUN}'`, { TMPDIR: ownTmp });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(leftovers(ownTmp).length, 0);
  assert.ok(!existsSync(path.join(dir, "wt")));
  assert.equal(sh(dir, "scripts/prove-check --check x").status, 2);
});

test("proof.md names the failing lines even when the tail is only noise", () => {
  const dir = project();
  sh(dir, "git switch -q main");
  const noisy = 'const fs=require("fs");if(fs.readdirSync("src").some(f=>fs.readFileSync("src/"+f,"utf8").includes("forbidden"))){console.log("BannedWordTest > c.txt FAILED");for(let i=0;i<40;i++)console.log("noise "+i);process.exit(1)}';
  const check = patch(dir, "check.patch", { "check.cjs": noisy });
  const repro = patch(dir, "repro.patch", { "src/c.txt": "forbidden\n" });
  sh(dir, "git switch -q feat");
  assert.equal(prove(dir, check, repro).status, 0);
  const md = readFileSync(path.join(path.dirname(check), "proof.md"), "utf8");
  assert.match(md, /failing lines:\n\n```\nBannedWordTest > c\.txt FAILED\n```/);
});

test("a run killed by a signal proves nothing", () => {
  const dir = project();
  sh(dir, "git switch -q main");
  const killer = 'const fs=require("fs");if(fs.readdirSync("src").some(f=>fs.readFileSync("src/"+f,"utf8").includes("forbidden")))process.kill(process.pid,"SIGKILL")';
  const check = patch(dir, "check.patch", { "check.cjs": killer });
  const repro = patch(dir, "repro.patch", { "src/c.txt": "forbidden\n" });
  sh(dir, "git switch -q feat");
  const r = sh(dir, `scripts/prove-check --check "${check}" --repro "${repro}" --run 'test ! -f check.cjs || exec node check.cjs' --base main`);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /did not finish \(signal SIGKILL\)/);
});

test("git.mergeInto dev: the default base is the merge-base with dev", () => {
  const dir = tempProject({ "src/a.txt": "ok\n", "workflow.config.json": JSON.stringify({ git: { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false } }) });
  sh(dir, "git switch -q main && git branch -D feat -q && git switch -qc dev");
  commit(dir, { "src/d.txt": "dev only\n" }, "dev work");
  const devHead = sh(dir, "git rev-parse HEAD").stdout.trim();
  const check = patch(dir, "check.patch", { "check.cjs": checkJs("forbidden") });
  const repro = patch(dir, "repro.patch", { "src/c.txt": "forbidden\n" });
  sh(dir, "git switch -qc feat/1-x");
  commit(dir, { "src/e.txt": "feature\n" }, "feature");
  const r = sh(dir, `scripts/prove-check --check "${check}" --repro "${repro}" --run '${RUN}'`);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(JSON.parse(readFileSync(path.join(path.dirname(check), "proof.json"), "utf8")).base, devHead);
});

// real-use K3: --help printed a Node stack trace (unknown option) instead of the usage.
test("--help and -h print the usage and exit 0; an unknown option prints the usage and exits 2", async () => {
  const { proveCheck } = await import("../lib/prove-check.mjs");
  for (const a of ["--help", "-h"]) {
    const r = await proveCheck([a]);
    assert.equal(r.code, 0);
    assert.match(r.out, /^usage: scripts\/prove-check/);
  }
  const bad = await proveCheck(["--nope"]);
  assert.equal(bad.code, 2);
  assert.match(bad.out, /usage: scripts\/prove-check/);
});
