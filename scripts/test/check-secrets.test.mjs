import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

const repoRoot = path.join(import.meta.dirname, "..", "..");
const hasGitleaks = spawnSync("sh", ["-c", "command -v gitleaks"]).status === 0;
// Locally the scan tests are skipped without gitleaks; in CI they must run, so they fail instead.
const skip = !hasGitleaks && !process.env.CI ? "gitleaks not installed (run scripts/doctor)" : false;

// Built at run time so no real-looking key is ever committed to this repository.
const fakeKey = () => "ghp" + "_" + "x7Kq9Lm2Np4Rs6Tv" + "8Wy0Zb1Cd3Ef5Gh7Jk9M";

function sh(cwd, cmd, env = process.env) {
  return spawnSync("bash", ["-c", cmd], { cwd, encoding: "utf8", env });
}

function tempRepo() {
  const dir = tempDir("check-secrets-");
  cpSync(path.join(repoRoot, "scripts"), path.join(dir, "scripts"), { recursive: true });
  cpSync(path.join(repoRoot, ".githooks"), path.join(dir, ".githooks"), { recursive: true });
  sh(dir, "git init -q && git config user.email t@t && git config user.name t && git config core.hooksPath .githooks && git add . && git commit -qm init --no-verify");
  return dir;
}

test("pre-commit hook blocks a staged fake key", { skip }, () => {
  const dir = tempRepo();
  writeFileSync(path.join(dir, "config.txt"), `GITHUB_TOKEN=${fakeKey()}\n`);
  const r = sh(dir, "git add config.txt && git commit -qm leak");
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Secret found.*\n.*\.gitleaksignore/);
});

test("a commit made with --no-verify is caught by the range scan CI runs", { skip }, () => {
  const dir = tempRepo();
  writeFileSync(path.join(dir, "config.txt"), `GITHUB_TOKEN=${fakeKey()}\n`);
  sh(dir, "git add config.txt && git commit -qm leak --no-verify");
  const r = sh(dir, "scripts/check-secrets range HEAD~1..HEAD");
  assert.equal(r.status, 1);
});

test("a gitleaks:allow comment counts for a person's scan, and not where the scanned change may not excuse itself", { skip }, () => {
  const dir = tempRepo();
  writeFileSync(path.join(dir, "config.txt"), `GITHUB_TOKEN=${fakeKey()} # gitleaks:allow\n`);
  assert.equal(sh(dir, "git add config.txt && git commit -qm allowed").status, 0);
  assert.equal(sh(dir, "scripts/check-secrets range HEAD~1..HEAD").status, 0);
  const strict = sh(dir, "scripts/check-secrets --ignore-allow-comments range HEAD~1..HEAD");
  assert.equal(strict.status, 1);
  assert.match(strict.stderr, /Secret found/);
});

// git shows no patch of a merge commit unless it is asked to.
for (const [what, solve] of [
  ["in a file that git merged on its own", { "news.txt": (key) => `${key}\n` }],
  ["while solving a conflict", { "shared.txt": (key) => `a\n${key}\nc\n` }],
  ["in a file that one side had deleted", { "gone.txt": (key) => `${key}\n` }],
  ["in a new file", { "added.txt": (key) => `${key}\n` }],
]) {
  test(`merge-commit: the range scan finds a secret that only a merge commit brought in, ${what}`, { skip }, () => {
    const dir = tempRepo();
    const git = (cmd) => assert.equal(sh(dir, cmd).status, 0, cmd);
    const put = (files) => Object.entries(files).forEach(([f, text]) => writeFileSync(path.join(dir, f), text));
    const commit = (files, message) => (put(files), git(`git add -A && git commit -qm ${message} --no-verify`));
    commit({ "shared.txt": "a\nb\nc\n", "gone.txt": "one\n" }, "base");
    git("git branch -M main && git checkout -qb work");
    commit({ "shared.txt": "a\nmine\nc\n" }, "mine");
    git("git rm -q gone.txt && git commit -qm gone --no-verify && git checkout -q main");
    commit({ "shared.txt": "a\ntheirs\nc\n", "gone.txt": "two\n", "news.txt": "news\n" }, "theirs");
    git("git checkout -q work");
    sh(dir, "git merge -q --no-commit main");
    const clean = { "shared.txt": "a\nboth\nc\n", "gone.txt": "two\n" };
    commit({ ...clean, ...Object.fromEntries(Object.entries(solve).map(([f, text]) => [f, text(`GITHUB_TOKEN=${fakeKey()}`)])) }, "merge");
    commit({ ...clean, "news.txt": "news\n", "added.txt": "\n" }, "clean");
    const r = sh(dir, "scripts/check-secrets range main..work");
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /Secret found/);
    assert.equal(sh(dir, "scripts/check-secrets range work~1..work").status, 0, "control: the commit after it is clean");
  });
}

test("a clean commit passes the hook", { skip }, () => {
  const dir = tempRepo();
  writeFileSync(path.join(dir, "ok.txt"), "hello\n");
  assert.equal(sh(dir, "git add ok.txt && git commit -qm ok").status, 0);
});

test("without gitleaks the script points to scripts/doctor", () => {
  const dir = tempRepo();
  const r = sh(dir, "scripts/check-secrets staged", { ...process.env, PATH: "/usr/bin:/bin" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Run scripts\/doctor/);
});

// adopt-followup: a .env file the project commits on purpose (committedEnvFiles) passes for a person, never for the agent.
test("committed-env-files: listed .env files pass pre-commit for a person and every gitleaks mode; the agent and other files are still stopped", { skip }, () => {
  const person = { ...process.env };
  delete person.CLAUDECODE;
  const agent = { ...process.env, CLAUDECODE: "1" };
  const house = "HOUSE-" + "40961234";
  const dir = tempRepo();
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ committedEnvFiles: [".env.prod"] }));
  writeFileSync(path.join(dir, ".gitleaks.toml"), "[extend]\nuseDefault = true\n\n[[rules]]\nid = \"house-token\"\nregex = '''HOUSE-[0-9]{8}'''\n");
  assert.equal(sh(dir, "git add -A && git commit -qm cfg --no-verify").status, 0);

  writeFileSync(path.join(dir, ".env.prod"), `GITHUB_TOKEN=${fakeKey()}\nHOUSE=${house}\n`);
  const byAgent = sh(dir, "git add -A && git commit -qm env", agent);
  assert.notEqual(byAgent.status, 0, "the agent's commit of .env.prod is refused");
  assert.match(byAgent.stderr, /\.env\.prod/);
  const byPerson = sh(dir, "git add -A && git commit -qm env", person);
  assert.equal(byPerson.status, 0, byPerson.stderr);
  assert.equal(sh(dir, "scripts/check-secrets range HEAD~1..HEAD", person).status, 0);
  assert.equal(sh(dir, "scripts/check-secrets history", person).status, 0);

  mkdirSync(path.join(dir, "sub"));
  writeFileSync(path.join(dir, "sub", ".env.prod"), `GITHUB_TOKEN=${fakeKey()}\n`);
  writeFileSync(path.join(dir, "leak.txt"), `GITHUB_TOKEN=${fakeKey()}\n`);
  writeFileSync(path.join(dir, "house.txt"), `HOUSE=${house}\n`);
  for (const f of ["sub/.env.prod", "leak.txt", "house.txt"]) {
    assert.equal(sh(dir, `git add -f ${f} && scripts/check-secrets staged; s=$?; git reset -q; exit $s`, person).status, 1, `staged ${f}`);
    assert.equal(sh(dir, `git add -f ${f} && git commit -qm ${f} --no-verify && scripts/check-secrets range HEAD~1..HEAD`, person).status, 1, `range ${f}`);
  }
  assert.equal(sh(dir, "scripts/check-secrets history", person).status, 1);

  // A project config that itself extends another file keeps the default rules for every other file.
  const chain = tempRepo();
  writeFileSync(path.join(chain, "base.toml"), "[extend]\nuseDefault = true\n");
  writeFileSync(path.join(chain, ".gitleaks.toml"), `[extend]\npath = ${JSON.stringify(path.join(chain, "base.toml"))}\n`);
  writeFileSync(path.join(chain, "workflow.config.json"), JSON.stringify({ committedEnvFiles: [".env.prod"] }));
  writeFileSync(path.join(chain, "other.txt"), `GITHUB_TOKEN=${fakeKey()}\n`);
  assert.equal(sh(chain, "git add -A && scripts/check-secrets staged", person).status, 1, "default rules still apply through the project's extend");

  // The same with a relative extend path, as projects usually write it: it resolves from the project, not the temp file.
  const rel = tempRepo();
  writeFileSync(path.join(rel, "base.toml"), "[extend]\nuseDefault = true\n");
  writeFileSync(path.join(rel, ".gitleaks.toml"), "[extend]\npath = \"base.toml\"\n");
  writeFileSync(path.join(rel, "workflow.config.json"), JSON.stringify({ committedEnvFiles: [".env.prod"] }));
  writeFileSync(path.join(rel, ".env.prod"), `GITHUB_TOKEN=${fakeKey()}\n`);
  writeFileSync(path.join(rel, "other.txt"), `GITHUB_TOKEN=${fakeKey()}\n`);
  assert.equal(sh(rel, "git add -f .env.prod && scripts/check-secrets staged", person).status, 0, "relative extend: the listed file passes");
  assert.equal(sh(rel, "git add other.txt && scripts/check-secrets staged", person).status, 1, "relative extend: other files are still scanned");
  const fromScripts = (cmd) => sh(path.join(rel, "scripts"), `git reset -q && ${cmd} && ./check-secrets staged`, person);
  const listed = fromScripts("git add -f ../.env.prod");
  assert.equal(listed.status, 0, `relative extend from another folder: the listed file passes\n${listed.stderr}`);
  const other = fromScripts("git add ../other.txt");
  assert.equal(other.status, 1, "relative extend from another folder: other files are scanned");
  assert.match(other.stderr, /Secret found/, "a finding, not a gitleaks error");

  const plain = tempRepo();
  writeFileSync(path.join(plain, ".env.prod"), "A=1\n");
  const r = sh(plain, "git add -f .env.prod && git commit -qm env", person);
  assert.notEqual(r.status, 0, "without committedEnvFiles .env.prod is refused as before");
  assert.match(r.stderr, /\.env files are staged/);

  const check = (v) => spawnSync(process.execPath, [path.join(repoRoot, "scripts/check-config.mjs"), (writeFileSync(path.join(plain, "c.json"), JSON.stringify({ committedEnvFiles: v })), path.join(plain, "c.json"))], { encoding: "utf8" });
  assert.equal(check([".env.prod", "infra/.env.prod"]).status, 0, check([".env.prod"]).stderr);
  for (const bad of [["src/app.ts"], ["../.env.prod"], [".env.example"], [""]]) assert.equal(check(bad).status, 1, JSON.stringify(bad));
});

// adopt-followup (PR #40 review): a project config in the old [allowlist] form, and list entries that are not plain paths.
test("gitleaks-config-compat: an old [allowlist] project config works with committedEnvFiles; ./ or . segments are refused", { skip }, () => {
  const person = { ...process.env };
  delete person.CLAUDECODE;
  const dir = tempRepo();
  const q = "'''";
  writeFileSync(path.join(dir, ".gitleaks.toml"), `[extend]\nuseDefault = true\n\n[allowlist] # project fixtures\ndescription = "fixtures"\npaths = [${q}^fixtures/${q}]\n`);
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ committedEnvFiles: [".env.prod"] }));
  mkdirSync(path.join(dir, "fixtures"));
  for (const f of [".env.prod", "fixtures/key.txt", "other.txt"]) writeFileSync(path.join(dir, f), `GITHUB_TOKEN=${fakeKey()}\n`);
  for (const f of [".env.prod", "fixtures/key.txt"]) {
    const r = sh(dir, `git reset -q && git add -f ${f} && scripts/check-secrets staged`, person);
    assert.equal(r.status, 0, `${f} passes\n${r.stderr}`);
  }
  const r = sh(dir, "git reset -q && git add other.txt && scripts/check-secrets staged", person);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Secret found/, "a finding, not a config error");

  const check = (v) => spawnSync(process.execPath, [path.join(repoRoot, "scripts/check-config.mjs"), (writeFileSync(path.join(dir, "c.json"), JSON.stringify({ committedEnvFiles: v })), path.join(dir, "c.json"))], { encoding: "utf8" });
  for (const bad of [["./.env.prod"], ["infra/./.env.prod"], ["infra//.env.prod"], ["/.env.prod"]]) assert.equal(check(bad).status, 1, JSON.stringify(bad));
  assert.equal(check(["infra/.env.prod"]).status, 0);
});
