// pmx-init --adopt (pmx-adopt): a small existing project is built in a temp folder by each test, never checked in,
// so pmaster's own verify and test count do not see it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { normalize } from "../lib/install/answers.mjs";
import { analyze } from "../lib/install/adopt.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const cli = path.join(repo, "scripts", "pmx-init");
const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
delete env.GITHUB_ACTIONS;
const git = (cwd, ...a) => spawnSync("git", a, { cwd, encoding: "utf8", env });
const out = (cwd, ...a) => git(cwd, ...a).stdout.trim();

const CLAUDE = "- 같은 줄은 AGENTS에도 있다.\n- Claude만 읽는 줄"; // no final newline on purpose
const FILES = {
  "gradlew": "#!/bin/sh\necho gradle\n",
  "settings.gradle.kts": 'rootProject.name = "shop-practice"\n\ninclude("backend", "payment-mock")\n',
  "build.gradle.kts": 'plugins {\n    kotlin("jvm") version "2.3.21" apply false\n    id("org.springframework.boot") version "4.1.3" apply false\n}\n',
  "backend/build.gradle.kts": 'plugins { kotlin("jvm") }\nval jvmVersion = 21\nkotlin { jvmToolchain(jvmVersion) }\ndependencies { testImplementation("org.testcontainers:junit-jupiter") }\n',
  "backend/src/test/kotlin/ShopTest.kt": "class ShopTest { @Test fun a() { assertEquals(1, 1) } }\n",
  "payment-mock/build.gradle.kts": 'plugins { kotlin("jvm") }\n',
  "frontend/package.json": JSON.stringify({ name: "shop-frontend", scripts: { check: "vitest run" }, dependencies: { react: "^19.2.0" }, devDependencies: { vite: "^8.2.0" } }, null, 2),
  "frontend/.nvmrc": "22\n",
  "frontend/e2e/buy.spec.ts": "test('buy', () => {})\n",
  "scripts/check-compose.sh": "#!/bin/sh\necho ok\n",
  "AGENTS.md": "- 같은 줄은 AGENTS에도 있다.\n- 좌석은 조건부 UPDATE로만 바꾼다.\n",
  "CLAUDE.md": CLAUDE,
  ".gitignore": "build/\nfrontend/node_modules/\n",
  ".github/workflows/ci.yml": "name: CI\non: [push]\njobs: {}\n",
  ".editorconfig": "root = true\n",
  "README.md": "# 연습 프로젝트\n",
  "docker-compose.yml": "services: {}\n",
};
const KEPT = Object.keys(FILES).filter((f) => !["AGENTS.md", "CLAUDE.md", ".gitignore"].includes(f));

function project(extra = {}, { commit = true } = {}) {
  const dir = path.join(tempDir("pmx-adopt-"), "shop");
  for (const [f, t] of Object.entries({ ...FILES, ...extra })) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), t);
  }
  chmodSync(path.join(dir, "gradlew"), 0o755);
  git(dir, "init", "-q", "-b", "main");
  git(dir, "remote", "add", "origin", "https://github.com/someone/shop.git");
  git(dir, "add", "-A");
  if (commit) git(dir, "commit", "-q", "-m", "base");
  mkdirSync(path.join(dir, "graphify-out"));
  writeFileSync(path.join(dir, "graphify-out", "graph.json"), "{}"); // untracked, not ignored
  return dir;
}
const adopt = (dir, ...args) => spawnSync(cli, ["--adopt", dir, ...args], { encoding: "utf8", env });
const state = (dir) => ({ status: out(dir, "status", "--porcelain"), branches: out(dir, "branch", "--format=%(refname:short)"), head: out(dir, "rev-parse", "HEAD") });
const clean = (dir) => rmSync(path.dirname(dir), { recursive: true, force: true });

test("answers (adopt): no kotlinPackage, free stack names, checks validated, adopt first", () => {
  const base = { name: "shop", githubOwner: "me", backend: "ktor", frontend: "none", design: "none", infra: "none" };
  const ok = normalize({ ...base, checks: [{ name: "t", cwd: ".", command: "make test", paths: ["src/"] }] }, { adopt: true });
  assert.deepEqual(ok.errors, []);
  assert.equal(Object.keys(ok.answers)[0], "adopt");
  assert.equal(ok.answers.backend, "ktor");
  assert.equal(Object.keys(ok.answers).at(-1), "checks");
  assert.match(normalize({ ...base, kotlinPackage: "a.b" }, { adopt: true }).errors.join(), /kotlinPackage: unknown key/);
  for (const checks of [[], [{ name: "T", cwd: ".", command: "x", paths: ["a/"] }], [{ name: "t", cwd: "../x", command: "x", paths: ["a/"] }],
    [{ name: "t", cwd: ".", command: "x", paths: ["/abs"] }], [{ name: "t", cwd: ".", command: "x", paths: ["a/"], other: 1 }]]) {
    assert.notDeepEqual(normalize({ ...base, checks }, { adopt: true }).errors, [], JSON.stringify(checks));
  }
  assert.match(normalize({ ...base, checks: [] }).errors.join(), /checks: unknown key/, "pmx-init answers do not take checks");
});

test("analyze: draft answers from the build files, folders and git", () => {
  const dir = project();
  try {
    const { answers, notes } = analyze(dir);
    assert.deepEqual(notes, []);
    assert.deepEqual(answers, {
      adopt: true, name: "shop-practice", docsLanguage: "ko", gitMode: "fast",
      design: "none", infra: "none", autoApply: true, githubOwner: "someone",
      apps: [{ path: "backend", stack: "spring-boot", roles: ["server"] }, { path: "frontend", stack: "react-vite", roles: ["screen"] }],
      checks: [
        { name: "gradle-test", cwd: ".", command: "./gradlew test --no-daemon", paths: ["backend/", "payment-mock/", "build.gradle.kts", "settings.gradle.kts", "gradlew"], needs: ["java", "docker"] },
        { name: "frontend-check", cwd: "frontend", command: "npm run check", paths: ["frontend/"], needs: ["npm"] },
      ],
    });
    assert.deepEqual(normalize(answers, { adopt: true }).errors, []);
    git(dir, "branch", "dev");
    assert.equal(analyze(dir).answers.gitMode, "team");
  } finally {
    clean(dir);
  }
});

test("the default run only previews: nothing written, no branch", () => {
  const dir = project();
  try {
    const before = state(dir);
    const r = adopt(dir);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /preview \(nothing written\)/);
    assert.match(r.stdout, /\+ \.claude\/settings\.json/);
    assert.match(r.stdout, /~ CLAUDE\.md \+\d+ lines, adds the missing final newline first/);
    assert.match(r.stdout, /Nothing written/);
    assert.deepEqual(state(dir), before);
    assert.ok(!existsSync(path.join(dir, "workflow.config.json")));
  } finally {
    clean(dir);
  }
});

test("--yes: only AGENTS.md, CLAUDE.md and .gitignore change, by added lines; the rest is new and staged exactly", () => {
  const dir = project();
  try {
    const original = Object.fromEntries(KEPT.map((f) => [f, readFileSync(path.join(dir, f))]));
    const r = adopt(dir, "--yes");
    assert.equal(r.status, 0, r.stderr);
    assert.equal(out(dir, "branch", "--show-current"), "chore/pmx-adopt");
    assert.equal(out(dir, "rev-parse", "HEAD"), out(dir, "rev-parse", "main"), "nothing is committed");
    assert.deepEqual(out(dir, "diff", "--cached", "--name-only", "--diff-filter=M").split("\n"), [".gitignore", "AGENTS.md", "CLAUDE.md"]);
    assert.equal(out(dir, "diff", "--cached", "--name-only", "--diff-filter=DR"), "");
    for (const line of out(dir, "diff", "--cached", "--numstat", "--diff-filter=M").split("\n")) {
      const [, del, f] = line.split("\t");
      // CLAUDE.md had no final newline: git shows its last line as changed once, nothing else is removed.
      assert.equal(Number(del), f === "CLAUDE.md" ? 1 : 0, line);
    }
    const claude = readFileSync(path.join(dir, "CLAUDE.md"), "utf8");
    assert.ok(claude.startsWith(`@AGENTS.md\n\n${CLAUDE}\n`), "the old text is kept as it was, after @AGENTS.md");
    for (const [f, data] of Object.entries(original)) assert.ok(readFileSync(path.join(dir, f)).equals(data), f);
    assert.equal(out(dir, "status", "--porcelain", "--untracked-files=all", "graphify-out"), "?? graphify-out/graph.json", "untracked folders are not staged");
    assert.equal(out(dir, "status", "--porcelain").split("\n").filter((l) => !/^(A|M) /.test(l) && !l.startsWith("?? graphify-out")).length, 0);
    // The machinery is pmaster's own bytes.
    for (const f of ["scripts/verify", "scripts/lib/verify/checks.mjs", ".githooks/pre-commit", ".claude/settings.json", ".claude/skills/pmx-run/SKILL.md", "workflow.schema.json"]) {
      assert.ok(readFileSync(path.join(dir, f)).equals(readFileSync(path.join(repo, f))), f);
    }
    assert.equal(out(dir, "ls-files", "-s", "scripts/verify").slice(0, 6), "100755");
    assert.ok(existsSync(path.join(dir, "scripts/pmx-init")), "pmx-init comes along for --mode (git-modes D3)");
    for (const f of ["scripts/lib/install/adopt.mjs", "scripts/test", ".claude/skills/pmx-start", ".claude/skills/pmx-adopt", ".env.example", "backend/src/main"]) {
      assert.ok(!existsSync(path.join(dir, f)), f);
    }
    const config = path.join(dir, "workflow.config.json");
    const cc = spawnSync(process.execPath, [path.join(repo, "scripts", "check-config.mjs"), config], { encoding: "utf8" });
    assert.equal(cc.status, 0, cc.stderr);
    assert.equal(JSON.parse(readFileSync(config, "utf8")).checks[0].name, "gradle-test");
    const ci = readFileSync(path.join(dir, ".github/workflows/pmaster.yml"), "utf8");
    assert.match(ci, /^name: pmaster$/m);
    assert.match(ci, /java-version: "21"/);
    assert.doesNotMatch(ci, /java-version: "25"/, "every job uses the project's Java");
    assert.match(ci, /name: Verify \(base checks\)/);
    assert.match(ci, /name: Verify \(scripts\/verify\)/);
    assert.doesNotMatch(ci, /examples|templates|pmx-init/);
    assert.equal(readFileSync(path.join(dir, ".nvmrc"), "utf8"), "22\n");
    const plan = readFileSync(path.join(dir, "PLAN.md"), "utf8");
    assert.match(plan, /## Local run\n[\s\S]*docker compose up -d --build/);
    assert.doesNotMatch(plan, /`scripts\/check-compose\.sh`/, "an app script in scripts/ does not become protected (adopt-root-package)");
    assert.match(plan, /`frontend\/e2e\/buy\.spec\.ts`/);
    assert.ok(!existsSync(path.join(dir, "TASKS.md")), "the task list is in the records folder on this computer (local-tasks)");
    const agents = readFileSync(path.join(dir, "AGENTS.md"), "utf8");
    assert.match(agents, /the existing code is right; fix the reference/);
    assert.match(agents, /^## pmaster rules$/m);
    assert.doesNotMatch(agents.slice(agents.indexOf("## pmaster rules")), /[\uac00-\ud7a3]/, "the pmaster block is English");
    assert.match(r.stdout, /core\.hooksPath \.githooks/);
    assert.equal(out(dir, "config", "--get", "core.hooksPath"), "", "adopt does not turn the hooks on");
  } finally {
    clean(dir);
  }
});

test("same target and answers twice -> same files, same staging, same preview", () => {
  const a = project();
  const b = path.join(tempDir("pmx-adopt-"), "shop");
  cpSync(a, b, { recursive: true });
  try {
    const pa = adopt(a).stdout, pb = adopt(b).stdout;
    assert.equal(pa, pb);
    assert.equal(adopt(a, "--yes").status, 0);
    assert.equal(adopt(b, "--yes").status, 0);
    assert.equal(out(a, "ls-files", "-s"), out(b, "ls-files", "-s"));
  } finally {
    clean(a);
    clean(b);
  }
});

test("refused, nothing written: already connected, dirty tree, branch exists, a machinery path taken, a pmaster block", () => {
  const cases = [
    ["already connected", (d) => { writeFileSync(path.join(d, "workflow.config.json"), "{}"); git(d, "add", "-A"); git(d, "commit", "-qm", "x"); }, /already connected/],
    ["dirty tree", (d) => writeFileSync(path.join(d, "README.md"), "changed\n"), /uncommitted changes/],
    ["branch exists", (d) => git(d, "branch", "chore/pmx-adopt"), /already exists/],
    ["machinery path", (d) => { mkdirSync(path.join(d, ".githooks")); writeFileSync(path.join(d, ".githooks/pre-commit"), "x"); git(d, "add", "-A"); git(d, "commit", "-qm", "x"); }, /\.githooks\/ already exists/],
    ["pmaster block", (d) => { writeFileSync(path.join(d, ".gitignore"), "# pmaster:begin\n"); git(d, "commit", "-qam", "x"); }, /already has a pmaster block/],
  ];
  for (const [name, setup, why] of cases) {
    const dir = project();
    try {
      setup(dir);
      const before = state(dir);
      const r = adopt(dir, "--yes");
      assert.equal(r.status, 2, name);
      assert.match(r.stdout + r.stderr, why, name);
      assert.deepEqual(state(dir), before, name);
    } finally {
      clean(dir);
    }
  }
  const empty = project({}, { commit: false });
  try {
    assert.equal(adopt(empty).status, 2);
  } finally {
    clean(empty);
  }
  assert.equal(spawnSync(cli, ["--adopt", ".", "--out", "x"], { encoding: "utf8", env }).status, 2);
});

test("an existing THIRD_PARTY_NOTICES.md gets pmaster's notices appended", () => {
  const dir = project({ "THIRD_PARTY_NOTICES.md": "# Own notices\n" });
  try {
    const r = adopt(dir, "--yes");
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const t = readFileSync(path.join(dir, "THIRD_PARTY_NOTICES.md"), "utf8");
    assert.ok(t.startsWith("# Own notices\n"));
    assert.match(t, /github\.com\/mattpocock\/skills/);
  } finally {
    clean(dir);
  }
});

test("files a project already has are kept and listed as skipped", () => {
  const dir = project({ "PLAN.md": "# own plan\n", ".github/CODEOWNERS": "* @someone\n" });
  try {
    const r = adopt(dir, "--yes");
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /= PLAN\.md/);
    assert.match(r.stdout, /= \.github\/CODEOWNERS/);
    assert.equal(readFileSync(path.join(dir, "PLAN.md"), "utf8"), "# own plan\n");
  } finally {
    clean(dir);
  }
});

test("the printed undo returns the repository to where it was", () => {
  const dir = project();
  try {
    const before = state(dir);
    const r = adopt(dir, "--yes");
    const undo = /^Undo: (.*?) \(then/m.exec(r.stdout)[1];
    assert.equal(spawnSync("sh", ["-c", undo], { cwd: dir, encoding: "utf8", env }).status, 0);
    assert.deepEqual(state(dir), before);
  } finally {
    clean(dir);
  }
});

// Independent review (2026-12-04): links, ignore rules, branches, modes, folders, more refusals.
test("refused at preview, nothing written: a symlinked append file, an ignored pmaster path, a detached HEAD, an existing hook or skill folder", () => {
  const cases = [
    ["CLAUDE.md -> AGENTS.md", (d) => { rmSync(path.join(d, "CLAUDE.md")); symlinkSync("AGENTS.md", path.join(d, "CLAUDE.md")); git(d, "add", "-A"); git(d, "commit", "-qm", "x"); }, /CLAUDE\.md is a symlink/],
    ["dangling link on a create path", (d) => { symlinkSync("../outside", path.join(d, "product")); git(d, "add", "-A"); git(d, "commit", "-qm", "x"); }, /product is a symlink/],
    ["ignored .claude/", (d) => { writeFileSync(path.join(d, ".gitignore"), "build/\n.claude/\n"); git(d, "commit", "-qam", "x"); }, /\.claude\/settings\.json is ignored/],
    ["detached HEAD", (d) => git(d, "switch", "-q", "--detach"), /HEAD is detached/],
    ["existing hook", (d) => { mkdirSync(path.join(d, ".githooks")); writeFileSync(path.join(d, ".githooks/post-merge"), "x"); git(d, "add", "-A"); git(d, "commit", "-qm", "x"); }, /\.githooks\/ already exists/],
    ["untracked skill folder", (d) => { mkdirSync(path.join(d, ".claude/skills/verify"), { recursive: true }); writeFileSync(path.join(d, ".claude/skills/verify/SKILL.md"), "mine"); }, /\.claude\/skills\/verify\/ already exists/],
    ["pmaster block in AGENTS.md", (d) => { writeFileSync(path.join(d, "AGENTS.md"), "<!-- pmaster:begin -->\n"); git(d, "commit", "-qam", "x"); }, /AGENTS\.md already has a pmaster block/],
  ];
  for (const [name, setup, why] of cases) {
    const dir = project();
    try {
      setup(dir);
      const before = state(dir);
      const r = adopt(dir, "--yes");
      assert.equal(r.status, 2, `${name}: ${r.stdout}${r.stderr}`);
      assert.match(r.stdout + r.stderr, why, name);
      assert.deepEqual(state(dir), before, name);
      assert.doesNotMatch(r.stderr, /at .*\.mjs:\d+/, `${name}: no stack trace`);
    } finally {
      clean(dir);
    }
  }
});

test("an existing file keeps its mode; only lines are added", () => {
  const dir = project();
  try {
    chmodSync(path.join(dir, "AGENTS.md"), 0o755);
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "exec");
    assert.equal(adopt(dir, "--yes").status, 0);
    assert.equal(statSync(path.join(dir, "AGENTS.md")).mode & 0o777, 0o755);
    assert.doesNotMatch(out(dir, "diff", "--cached", "--summary"), /mode change/);
  } finally {
    clean(dir);
  }
});

test("a branch other than the default is warned about and is where undo returns", () => {
  const dir = project();
  try {
    git(dir, "switch", "-q", "-c", "work");
    const before = state(dir);
    const r = adopt(dir, "--yes");
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /current branch is work, not the default branch main/);
    const undo = /^Undo: (.*?) \(then/m.exec(r.stdout)[1];
    assert.match(undo, /git switch work/);
    assert.equal(spawnSync("sh", ["-c", undo], { cwd: dir, encoding: "utf8", env }).status, 0);
    assert.deepEqual(state(dir), before);
  } finally {
    clean(dir);
  }
});

test("without rootProject.name the folder name is the project name", () => {
  const dir = project({ "settings.gradle.kts": 'include("backend", "payment-mock")\n' });
  try {
    assert.equal(analyze(dir).answers.name, "shop");
  } finally {
    clean(dir);
  }
});

// git-modes D7: the draft is fast whatever the remote (a dev branch makes it team); the person can change it.
test("analyze: a GitHub origin or another origin drafts fast; custom answers are accepted", () => {
  const dir = project();
  try {
    assert.equal(analyze(dir).answers.gitMode, "fast");
    git(dir, "remote", "set-url", "origin", "https://git.example.com/someone/shop.git");
    assert.equal(analyze(dir).answers.gitMode, "fast");
    const custom = { ...analyze(dir).answers, githubOwner: "someone", gitMode: "custom", mergeInto: "main", needPR: true, autoCommit: false, autoPush: false };
    assert.deepEqual(normalize(custom, { adopt: true }).errors, []);
  } finally {
    clean(dir);
  }
});

// fewer-interventions F6: land refuses untracked files and the guard keeps the agent out of .git/info/, so the preview
// names the project's untracked paths and the one command a person runs once to hide local-only ones.
test("the preview lists untracked paths and the one-time exclude command", () => {
  const dir = project();
  try {
    const r = adopt(dir);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Untracked[^\n]*\n\s+\? graphify-out\//);
    assert.ok(r.stdout.includes("! printf '%s\\n' '/graphify-out/' >> '.git/info/exclude'"), r.stdout);
  } finally {
    clean(dir);
  }
});

// adopt-root-package: an app with its own root package.json (Next.js at the top, app scripts in scripts/).
const ROOT_APP = {
  "package.json": `${JSON.stringify({ name: "root-app", type: "module", scripts: { dev: "next dev", test: "node --test" }, dependencies: { next: "16.0.0" } }, null, 4)}\n`,
  "package-lock.json": `${JSON.stringify({ name: "root-app", lockfileVersion: 3, requires: true, packages: { "": { name: "root-app" } } }, null, 2)}\n`,
  "app/page.tsx": "export default function Page() { return null }\n",
  "scripts/schema.sql": "create table t (id int);\n",
  "scripts/foo-real.ts": "console.log('real')\n",
  ".gitignore": "node_modules/\n",
  "README.md": "# 루트 앱\n",
};
function rootApp() {
  const dir = path.join(tempDir("pmx-adopt-root-"), "root-app");
  for (const [f, t] of Object.entries(ROOT_APP)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), t);
  }
  git(dir, "init", "-q", "-b", "main");
  git(dir, "remote", "add", "origin", "https://github.com/someone/root-app.git");
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  return dir;
}
function answersFile(dir, extra) {
  const f = path.join(path.dirname(dir), "answers.json");
  writeFileSync(f, JSON.stringify({ ...analyze(dir).answers, ...extra }));
  return f;
}
// Answers from before there was a list of apps (app-folders-connect).
const oldAnswersFile = (dir, extra) => answersFile(dir, { apps: undefined, checks: undefined, backend: "none", ...extra });
const APP_CHECK = { name: "app-test", cwd: ".", command: "npm test", paths: ["app/", "lib/"], needs: ["npm"] };

test("adopt-keeps-root-package: the app's package.json and lock stay byte for byte and are listed as skipped", () => {
  const dir = rootApp();
  try {
    const before = Object.fromEntries(["package.json", "package-lock.json"].map((f) => [f, readFileSync(path.join(dir, f))]));
    const pre = adopt(dir);
    assert.equal(pre.status, 0, pre.stdout + pre.stderr);
    assert.doesNotMatch(pre.stdout, /Refused/);
    assert.match(pre.stdout, /= package\.json/);
    assert.match(pre.stdout, /= package-lock\.json/);
    const r = adopt(dir, "--yes");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    for (const [f, data] of Object.entries(before)) assert.ok(readFileSync(path.join(dir, f)).equals(data), f);
    const staged = out(dir, "diff", "--cached", "--name-only").split("\n");
    assert.ok(!staged.includes("package.json") && !staged.includes("package-lock.json"));
  } finally {
    clean(dir);
  }
  const shop = project();
  try {
    assert.equal(adopt(shop, "--yes").status, 0);
    assert.equal(JSON.parse(readFileSync(path.join(shop, "package.json"), "utf8")).name, "pmaster-scripts", "without a root package.json pmaster's own is still made");
  } finally {
    clean(shop);
  }
});

test("adopted-codeowners: adopted mark in the config, CODEOWNERS per pmaster script, app scripts not counted as protected", async () => {
  const dir = rootApp();
  try {
    const r = adopt(dir, "--yes", "--answers", answersFile(dir, { checks: [APP_CHECK] }));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const cfg = JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8"));
    assert.equal(cfg.adopted, true);
    const cc = spawnSync(process.execPath, [path.join(repo, "scripts/check-config.mjs"), path.join(dir, "workflow.config.json")], { encoding: "utf8" });
    assert.equal(cc.status, 0, cc.stderr);
    const owners = readFileSync(path.join(dir, ".github/CODEOWNERS"), "utf8").split("\n");
    assert.ok(!owners.some((l) => l.startsWith("/scripts/ ")), "no whole-folder line");
    assert.ok(owners.some((l) => l.startsWith("/scripts/lib/ ")));
    assert.ok(owners.some((l) => l.startsWith("/scripts/verify ")));
    assert.ok(!owners.some((l) => l.includes("foo-real") || l.includes("schema.sql")));
    assert.doesNotMatch(readFileSync(path.join(dir, "PLAN.md"), "utf8"), /scripts\/foo-real\.ts|scripts\/schema\.sql/);
    const { PMASTER_SCRIPTS } = await import("../lib/guard.mjs");
    const written = out(dir, "diff", "--cached", "--name-only").split("\n").filter((f) => /^scripts\/[^/]+$/.test(f)).map((f) => f.slice(8));
    assert.ok(written.length > 0);
    for (const s of written) assert.ok(PMASTER_SCRIPTS.includes(s), `adopt writes scripts/${s}, which the guard does not protect in an adopted project`);
  } finally {
    clean(dir);
  }
});

test("root-app-ci: a Next.js app at the top gets no cd frontend in pmaster.yml or the next steps; no checks is pointed out", () => {
  const dir = rootApp();
  try {
    const pre = adopt(dir, "--answers", oldAnswersFile(dir, { frontend: "nextjs" }));
    assert.equal(pre.status, 0, pre.stdout + pre.stderr);
    assert.match(pre.stdout, /! .*root package\.json.*checks/);
    const r = adopt(dir, "--yes", "--answers", oldAnswersFile(dir, { frontend: "nextjs", checks: [APP_CHECK] }));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const ci = readFileSync(path.join(dir, ".github/workflows/pmaster.yml"), "utf8");
    assert.doesNotMatch(ci, /cd frontend/);
    assert.match(ci, /^\s*npm ci\s*$/m);
    assert.doesNotMatch(r.stdout, /cd frontend/);
  } finally {
    clean(dir);
  }
});

test("a root app: install scripts cannot change the checks in CI, a missing lock and the npm script names are pointed out once", () => {
  const dir = rootApp();
  try {
    git(dir, "rm", "-q", "package-lock.json");
    git(dir, "commit", "-q", "-m", "no lock");
    const pre = adopt(dir);
    assert.equal(pre.status, 0, pre.stdout + pre.stderr);
    assert.match(pre.stdout, /no package-lock\.json/);
    assert.match(pre.stdout, /node scripts\/check-docs\.mjs/);
    assert.doesNotMatch(pre.stdout, /no test command found/, "the root app gets one note about checks, not two");
    const r = adopt(dir, "--yes", "--answers", answersFile(dir, { checks: [APP_CHECK] }));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(readFileSync(path.join(dir, ".github/workflows/pmaster.yml"), "utf8"), /git diff --exit-code -- scripts \.githooks \.github \.claude/);
  } finally {
    clean(dir);
  }
});

test("a frontend outside frontend/ without a root package.json keeps its CI install line and the note", () => {
  const dir = project();
  try {
    git(dir, "mv", "frontend", "web");
    git(dir, "commit", "-q", "-m", "move");
    const r = adopt(dir, "--yes", "--answers", oldAnswersFile(dir, { backend: "spring-boot", frontend: "react-vite" }));
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(readFileSync(path.join(dir, ".github/workflows/pmaster.yml"), "utf8"), /cd frontend && npm ci/);
    assert.match(readFileSync(path.join(dir, "PLAN.md"), "utf8"), /`pmaster\.yml` assumes the frontend is in `frontend\/`|`pmaster\.yml`은 프론트가/);
  } finally {
    clean(dir);
  }
});

// adopt-followup: the AGENTS.md block names only what the project has.
test("adopt-agents-paths: the AGENTS.md block and notes name pmaster.yml, and node commands when the root package.json is the app's", () => {
  const dir = rootApp();
  try {
    const pre = adopt(dir);
    assert.equal(pre.status, 0, pre.stdout + pre.stderr);
    const r = adopt(dir, "--yes");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const agents = readFileSync(path.join(dir, "AGENTS.md"), "utf8");
    assert.ok(existsSync(path.join(dir, ".github/workflows/pmaster.yml")));
    assert.doesNotMatch(agents, /workflows\/ci\.yml/);
    assert.match(agents, /\.github\/workflows\/pmaster\.yml/);
    for (const t of [agents, pre.stdout, r.stdout]) assert.doesNotMatch(t, /npm run (check:docs|docs:index)/);
    assert.match(agents, /node scripts\/check-docs\.mjs/);
  } finally {
    clean(dir);
  }
  const shop = project();
  try {
    assert.equal(adopt(shop, "--yes").status, 0);
    const agents = readFileSync(path.join(shop, "AGENTS.md"), "utf8");
    assert.doesNotMatch(agents, /workflows\/ci\.yml/, "the project's own ci.yml is not pmaster's");
    assert.match(agents, /npm run check:docs/, "pmaster's package.json has check:docs");
  } finally {
    clean(shop);
  }
});

test("adopt-agents-own-docs: with the project's own docs the block drops the docs guard and docs/wiki/index.md rows; docs/documents.md never shows", () => {
  const dir = rootApp();
  try {
    mkdirSync(path.join(dir, "docs/adr"), { recursive: true });
    writeFileSync(path.join(dir, "docs/adr/0001-own.md"), "# 0001 own decision\n");
    git(dir, "add", "-A");
    git(dir, "commit", "-q", "-m", "own docs");
    const pre = adopt(dir);
    assert.equal(pre.status, 0, pre.stdout + pre.stderr);
    assert.doesNotMatch(pre.stdout, /npm run docs:index/);
    assert.equal(adopt(dir, "--yes").status, 0);
    const agents = readFileSync(path.join(dir, "AGENTS.md"), "utf8");
    assert.doesNotMatch(agents, /Read a doc's whole file/);
    assert.doesNotMatch(agents, /`docs\/wiki\/index\.md` matches/);
    assert.doesNotMatch(agents, /`docs\/documents\.md` lists/);
  } finally {
    clean(dir);
  }
  const shop = project();
  try {
    assert.equal(adopt(shop, "--yes").status, 0);
    const agents = readFileSync(path.join(shop, "AGENTS.md"), "utf8");
    assert.match(agents, /Read a doc's whole file/);
    assert.match(agents, /`docs\/wiki\/index\.md` matches/);
    assert.doesNotMatch(agents, /`docs\/documents\.md` lists/, "adopt does not write docs/documents.md");
  } finally {
    clean(shop);
  }
});
