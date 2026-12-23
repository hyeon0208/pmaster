import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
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

// T-085: an install that fails in some cases only makes the cases differ by more than the check and the repro.
// The fake npm fails in the cases named by bad.root (the root folder) and bad.other (examples/x/frontend), leaves
// node_modules behind in the cases of bad.left, and ends its output in mid-line, about 100 lines after the cause as npm does. The case is told by the patches: the
// check adds check.cjs (1), the repro src/c.txt (2), both 3. noGit: the install ends before it looks at any folder.
const OTHER = "examples/x/frontend";
const FAKE_NPM = `#!/bin/sh
top=$(git rev-parse --show-toplevel)
n=0
if [ -f "$top/check.cjs" ]; then n=1; fi
if [ -f "$top/src/c.txt" ]; then n=$((n + 2)); fi
if [ -z "$(git rev-parse --show-prefix)" ]; then bad="$BAD_ROOT"; else bad="$BAD_OTHER"; fi
echo "npm in case $n"
seq 100
printf 'no newline'
case "$bad" in
  *$n*) case "$BAD_LEFT" in *$n*) mkdir -p node_modules;; esac; exit 1;;
esac
mkdir -p node_modules
`;
const CATCHES = checkJs("forbidden");
function proveInstall({ root = "", other = "", left = "", noGit = false, check = "process.exit(0)", run }) {
  const lock = '{"lockfileVersion":3}\n';
  const dir = tempProject({ "src/a.txt": "ok\n", "package-lock.json": lock, ...(other ? { [`${OTHER}/package-lock.json`]: lock } : {}) });
  sh(dir, "git switch -q main");
  const patches = { check: patch(dir, "check.patch", { "check.cjs": check }), repro: patch(dir, "repro.patch", { "src/c.txt": "forbidden\n" }) };
  const bin = tempDir("pmx-npm-");
  const realGit = sh(dir, "command -v git").stdout.trim();
  const tools = { npm: FAKE_NPM, ...(noGit ? { git: `#!/bin/sh\ncase "$*" in *--git-common-dir*) exit 128;; esac\nexec "${realGit}" "$@"\n` } : {}) };
  for (const [name, text] of Object.entries(tools)) {
    writeFileSync(path.join(bin, name), text);
    chmodSync(path.join(bin, name), 0o755);
  }
  // ran gets a line for each run that started, so it shows which cases ran the command.
  const ran = path.join(bin, "ran");
  const r = sh(dir, `scripts/prove-check --check "${patches.check}" --repro "${patches.repro}" --run 'echo x >> "${ran}"; ${run}' --base main`, { PATH: `${bin}:${process.env.PATH}`, BAD_ROOT: root, BAD_OTHER: other, BAD_LEFT: left });
  const out = path.dirname(patches.check);
  return { ...r, runs: existsSync(ran) ? readFileSync(ran, "utf8").trim().split("\n").length : 0, proof: JSON.parse(readFileSync(path.join(out, "proof.json"), "utf8")), md: readFileSync(path.join(out, "proof.md"), "utf8"), trees: sh(dir, "git worktree list").stdout.trim().split("\n").length };
}
function assertInstallReason(r, folder = ". (") {
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(r.proof.proven, false);
  assert.match(r.proof.reason, /^the dependency install /);
  assert.ok(r.proof.reason.includes(folder), r.proof.reason);
  assert.ok(r.stdout.includes(`NOT PROVEN (${r.proof.reason})`), r.stdout);
  assert.equal(r.trees, 1, "a worktree is left");
}

test("prove-install-last: an install that fails only in the last case is not 'the check caught it'", () => {
  const r = proveInstall({ root: "3", run: "test -d node_modules" });
  assertInstallReason(r);
  assert.equal(r.runs, 2, "the last case ran the command");
  assert.deepEqual(r.proof.cases.map((c) => [c.ok, c.installFailed]), [[true, []], [true, []], [false, [". (no node_modules)"]]]);
  assert.match(r.proof.cases[2].installOutput, /npm in case 3/);
  assert.match(r.md, /npm in case 3/);
});

// Each run passes in cases 1 and 2 and fails in case 3 although the check catches nothing there.
for (const [root, run, what] of [
  ["1", "test ! -d node_modules || test ! -f check.cjs", "the check already fails on the base"],
  ["2", "test ! -d node_modules || test ! -f src/c.txt", "the repro breaks the run by itself"],
  ["13", "test ! -f src/c.txt || test -d node_modules", "the repro needs the missing tool"],
  ["23", "test ! -f check.cjs || test -d node_modules", "the check needs the missing tool"],
]) {
  test(`prove-install-some: the install fails in case ${[...root].join(" and ")} (${what})`, () => {
    const r = proveInstall({ root, run });
    assertInstallReason(r);
    assert.equal(r.proof.cases[2].notRun, true, "the outcome was known before case 3");
  });
}

test("prove-install-some: a base case that failed for its install does not say 'propose only'", () => {
  const r = proveInstall({ root: "1", run: "test -d node_modules" });
  assertInstallReason(r);
  assert.doesNotMatch(r.stdout, /propose only/);
  assert.match(r.proof.cases[0].installOutput, /npm in case 1/);
});

test("prove-install-folders: an unrelated folder that always fails does not hide one that fails only in the last case", () => {
  const r = proveInstall({ root: "3", other: "123", run: "test -d node_modules" });
  assertInstallReason(r);
  assert.ok(!r.proof.reason.includes(OTHER), r.proof.reason);
});

test("prove-install-folders: the same folder that leaves no node_modules only in the last case is another failure", () => {
  const r = proveInstall({ root: "123", left: "12", run: "test -d node_modules" });
  assertInstallReason(r, ". (no node_modules)");
});

test("prove-install-unknown: an install that failed without naming a folder proves nothing, also when every case is the same", () => {
  const r = proveInstall({ noGit: true, check: CATCHES, run: RUN });
  assertInstallReason(r, "named no folder");
  assert.equal(r.runs, 0, "a case ran the command");
  assert.deepEqual(r.proof.cases.map((c) => Boolean(c.notRun)), [false, true, true]);
});

test("prove-install-always: a folder whose install fails in every case does not block the proof and is named in it", () => {
  const r = proveInstall({ other: "123", check: CATCHES, run: RUN });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.proof.proven, true);
  const name = `${OTHER} (no node_modules)`;
  assert.deepEqual(r.proof.cases.map((c) => c.installFailed), [[name], [name], [name]]);
  assert.equal(r.stdout.split("\n").filter((l) => /^ {2}ok /.test(l) && l.includes(name)).length, 3, r.stdout);
  assert.equal(r.md.split(name).length - 1, 3, r.md);
});
