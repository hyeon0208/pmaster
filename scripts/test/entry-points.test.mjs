// A script that works out by itself whether it was called as a command (it does nothing when imported) must see the call
// whatever path it was called by (T-056). Node resolves links in import.meta.url but not in process.argv[1], so comparing
// the two as they are made such a script print nothing and end with 0, which reads as a pass.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { tempDir } from "./temp-dir.mjs";
import { sh, tempProject, write } from "./verify-helpers.mjs";

const SCRIPTS = path.join(import.meta.dirname, "..");
const SILENT_BEFORE = ["lib/auto/main.mjs", "lib/cross-review.mjs", "lib/mistakes.mjs", "lib/pmx-config.mjs", "lib/prove-check.mjs", "lib/review/main.mjs"];
const inTests = (rel) => rel.split(path.sep)[0] === "test";

// Every script with such a check, found by its text, so a new one is covered without a change here. Not scripts/test/:
// some tests only hold the text in a string.
const ENTRIES = readdirSync(SCRIPTS, { recursive: true })
  .filter((rel) => rel.endsWith(".mjs") && !inTests(rel) && /process\.argv\[1\]|import\.meta\.main\b/.test(readFileSync(path.join(SCRIPTS, rel), "utf8")))
  .sort();

// Hooks that say nothing to an empty input: one that makes them answer.
const INPUTS = {
  "lib/auto/hook.mjs": { hook_event_name: "UserPromptSubmit", prompt: "/pmx-auto status" },
  "lib/docs-guard.mjs": { hook_event_name: "SessionStart" },
  "lib/plan-gate.mjs": { tool_name: "Write", tool_input: { file_path: "src/a.ts", content: "x" } },
};

// A project with a copy of scripts/ and a feature in progress whose plan is not approved (docs-guard and plan-gate tell).
function copyIn(project) {
  cpSync(SCRIPTS, path.join(project, "scripts"), { recursive: true, filter: (p) => !inTests(path.relative(SCRIPTS, p)) });
  mkdirSync(path.join(project, "product", "features", "cart"), { recursive: true });
  write(project, "TASKS.md", "# Tasks\n\n## In Progress\n\n- [ ] T-001 cart -> verify: `true` -> feature: cart\n");
  return project;
}

// Calls the entry by the path `by` with an option it does not know, away from the real repository: the hooks read
// CLAUDE_PROJECT_DIR first, and docs-index makes a folder named like the option where it runs.
function call(entry, by, project) {
  const home = tempDir("pmx-entry-home-");
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("PMX_"))), HOME: home, PMX_AUTO_HOME: home, CLAUDE_PROJECT_DIR: project };
  const input = INPUTS[entry] ? JSON.stringify({ cwd: project, ...INPUTS[entry] }) : "";
  const r = spawnSync(process.execPath, [path.join(by, "scripts", entry), "--no-such-option"], { cwd: home, input, env, encoding: "utf8", timeout: 60_000 });
  const spellings = [by, project].flatMap((p) => [pathToFileURL(p).href, p]);
  return { status: r.status, text: spellings.reduce((text, p) => text.replaceAll(p, "<project>"), r.stdout + r.stderr) };
}

function assertSame(entry, plain, other) {
  assert.notEqual(plain.text, "", `${entry} says nothing when called by its plain path, so nothing is compared: give it an input in INPUTS`);
  assert.deepEqual(other, plain, entry);
}

// A patch made on the base commit: write files, diff, reset (as in prove-check.test.mjs).
function patch(dir, name, files) {
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  const file = path.join(dir, ".pmaster", "corrections", "m-1", name);
  sh(dir, `mkdir -p .pmaster/corrections/m-1 && git add -A && git diff --cached > "${file}" && git reset -q --hard`);
  return file;
}

test("entry-link-proof: prove-check called through a link proves for real", () => {
  const dir = tempProject({ "src/a.txt": "ok\n" });
  sh(dir, "git switch -q main");
  const check = patch(dir, "check.patch", { "check.sh": "! grep -r forbidden src\n" });
  const missed = patch(dir, "missed.patch", { "src/c.txt": "something else\n" });
  const caught = patch(dir, "caught.patch", { "src/c.txt": "forbidden\n" });
  sh(dir, "git switch -q feat");
  const link = path.join(tempDir("pmx-entry-link-"), "link");
  symlinkSync(dir, link);
  const proofFile = path.join(path.dirname(check), "proof.json");
  const prove = (repro) => spawnSync(path.join(link, "scripts", "prove-check"), ["--check", check, "--repro", repro, "--run", "test ! -f check.sh || bash check.sh", "--base", "main"], { cwd: dir, encoding: "utf8" });

  const no = prove(missed);
  assert.equal(no.status, 1, `exit ${no.status}: ${no.stdout}${no.stderr}`);
  assert.match(no.stdout, /NOT PROVEN \(.*does not catch the repro/);
  assert.ok(existsSync(proofFile), "a proof is written");
  assert.equal(JSON.parse(readFileSync(proofFile, "utf8")).proven, false);

  const yes = prove(caught);
  assert.equal(yes.status, 0, `exit ${yes.status}: ${yes.stdout}${yes.stderr}`);
  assert.match(yes.stdout, /prove-check: PROVEN/);
  assert.equal(JSON.parse(readFileSync(proofFile, "utf8")).proven, true);
});

test("entry-link-same: every entry point answers through a link as it does by its real path", async (t) => {
  assert.deepEqual(SILENT_BEFORE.filter((f) => !ENTRIES.includes(f)), [], "the search does not find these entry points any more");
  const project = copyIn(tempDir("pmx-entry-"));
  const link = path.join(tempDir("pmx-entry-link-"), "link");
  symlinkSync(project, link);
  for (const entry of ENTRIES) await t.test(entry, () => assertSame(entry, call(entry, project, project), call(entry, link, project)));
});

test("entry-odd-folder: every entry point answers in a folder with a space and Korean letters as in a plain one", async (t) => {
  assert.ok(ENTRIES.includes("lib/auto/main.mjs"), "the search does not find lib/auto/main.mjs any more");
  const plain = copyIn(tempDir("pmx-entry-"));
  const odd = path.join(tempDir("pmx-entry-"), "한글 폴더");
  copyIn(odd);
  for (const entry of ENTRIES) await t.test(entry, () => assertSame(entry, call(entry, plain, plain), call(entry, odd, odd)));
});
