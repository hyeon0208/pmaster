import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { QUESTIONS, normalize, visible } from "../lib/install/answers.mjs";
import { planFiles, stripCiMarkers } from "../lib/install/install.mjs";
import { REQUIRED_CHECKS, githubPlan, printable, runPlan } from "../lib/install/github.mjs";
import { choicesOf, defaultIndex, moveIndex } from "../lib/install/wizard.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const cli = path.join(repo, "scripts", "pmx-init");
const fixture = (n) => JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures", "pmx-init", `${n}.answers.json`), "utf8"));
const answersOf = (raw) => { const r = normalize(raw); assert.deepEqual(r.errors, []); return r.answers; };
const DEFAULT = answersOf(fixture("default"));
const VARIANT = answersOf(fixture("variant"));
const NEXT_WITH_BACKEND = answersOf({ ...fixture("default"), frontend: "nextjs" });
const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
delete env.GITHUB_ACTIONS;

function make(answers, extra = [], e = env) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-init-"));
  const file = path.join(dir, "answers.json");
  writeFileSync(file, JSON.stringify(answers));
  const out = path.join(dir, "project");
  const r = spawnSync(cli, ["--answers", file, "--out", out, ...extra], { encoding: "utf8", env: e });
  return { out, r, dir };
}
const git = (cwd, ...a) => spawnSync("git", a, { cwd, encoding: "utf8", env }).stdout.trim();
const text = (files, p) => files.get(p)?.data.toString("utf8");

test("answers: defaults are the bold values of the intent table", () => {
  const a = answersOf({ name: "shop", githubOwner: "me" });
  assert.deepEqual(a, { name: "shop", docsLanguage: "en", branchStrategy: "main", mainAutoCommit: false, autoPush: false,
    backend: "spring-boot", kotlinPackage: "com.example.shop", frontend: "react-vite", design: "ai", infra: "terraform", autoApply: true, githubOwner: "me" });
  assert.equal(answersOf({ name: "my-shop", githubOwner: "me" }).kotlinPackage, "com.example.myshop");
});

test("answers: not-yet-available choices, bad names and keys that do not apply are refused", () => {
  const base = { name: "shop", githubOwner: "me" };
  assert.match(normalize({ ...base, backend: "nestjs" }).errors.join(), /backend: nestjs is not available yet/);
  assert.match(normalize({ ...base, design: "pen" }).errors.join(), /design: pen is not available yet/);
  assert.match(normalize({ ...base, frontend: "nextjs-fullstack" }).errors.join(), /frontend: nextjs-fullstack is not available yet/);
  assert.match(normalize({ ...base, name: "My Shop" }).errors.join(), /name/);
  assert.match(normalize({ ...base, name: "shop-" }).errors.join(), /name/);
  assert.match(normalize({ ...base, kotlinPackage: "Com.Shop" }).errors.join(), /kotlinPackage/);
  assert.match(normalize({ ...base, branchStrategy: "gitflow", autoPush: true }).errors.join(), /autoPush: does not apply/);
  assert.match(normalize({ ...base, backend: "none", kotlinPackage: "com.a.b" }).errors.join(), /kotlinPackage: does not apply/);
  assert.match(normalize({ ...base, extra: 1 }).errors.join(), /extra: unknown key/);
  assert.match(normalize({ name: "shop" }).errors.join(), /githubOwner: required/);
});

test("wizard model: NestJS and Pen cannot be picked, defaults, hidden questions", () => {
  const q = (k) => QUESTIONS.find((x) => x.key === k);
  for (const [k, v] of [["backend", "nestjs"], ["design", "pen"], ["frontend", "nextjs-fullstack"]]) {
    const opts = choicesOf(q(k));
    const i = opts.findIndex((o) => o.value === v);
    assert.ok(opts[i].disabled);
    for (let s = 0; s < opts.length; s++) assert.notEqual(moveIndex(opts, s, 1), i);
  }
  const pick = (k, a = {}) => choicesOf(q(k))[defaultIndex(q(k), a)].value;
  assert.equal(pick("design"), "ai");
  assert.equal(pick("branchStrategy"), "main");
  assert.equal(pick("mainAutoCommit"), false);
  assert.equal(pick("autoPush"), false);
  assert.equal(pick("autoApply"), true);
  assert.equal(pick("backend"), "spring-boot");
  assert.ok(!visible(q("kotlinPackage"), { backend: "none" }));
  assert.ok(!visible(q("autoPush"), { branchStrategy: "gitflow" }));
  assert.match(choicesOf(q("frontend")).find((o) => o.value === "nextjs").warn, /experimental/);
  const keys = QUESTIONS.map((x) => x.key);
  assert.ok(keys.indexOf("kotlinPackage") > keys.indexOf("backend"), "the package question comes after the backend choice");
});

test("criterion 2: the same answers give the same files", () => {
  for (const a of [DEFAULT, VARIANT]) {
    const x = planFiles(a), y = planFiles(a);
    assert.deepEqual([...x.keys()], [...y.keys()]);
    for (const [p, v] of x) assert.ok(v.data.equals(y.get(p).data) && v.mode === y.get(p).mode, p);
  }
});

test("criterion 3: only the chosen stack, nothing pmaster-only, no template names", () => {
  for (const a of [DEFAULT, VARIANT, NEXT_WITH_BACKEND]) {
    const files = planFiles(a);
    const paths = [...files.keys()];
    for (const gone of ["docs/project/", "examples/", "templates/", "intent/", "scripts/test/", "scripts/lib/install/", ".pmaster/"]) {
      assert.ok(!paths.some((p) => p.startsWith(gone)), `${gone} in ${a.name}`);
    }
    for (const gone of ["scripts/pmx-init", "scripts/check-private.mjs", "design/app.pen", "frontend/design/app.pen", "LICENSE", "README.ko.md", "README.zh.md", ".claude/skills/pmx-start/SKILL.md"]) {
      assert.ok(!files.has(gone), gone);
    }
    for (const [p, { data }] of files) {
      if (data.includes(0)) continue;
      assert.doesNotMatch(data.toString("utf8"), /com\.example\.app|com\/example\/app|@hyeon0208|app-backend|app-frontend|\.\.\/\.\.\/\.\.\/backend/, p);
      assert.ok(!p.includes("com/example/app"), p);
    }
    const config = JSON.parse(text(files, "workflow.config.json"));
    assert.equal(config.branchStrategy, a.branchStrategy);
    assert.equal(config.design, a.design);
    assert.equal(config.docsLanguage, a.docsLanguage);
    assert.equal(config.selfCorrect.autoApply, a.autoApply);
    assert.deepEqual(JSON.parse(text(files, "pmx-init.answers.json")), a);
  }
  const d = planFiles(DEFAULT);
  assert.ok(d.has("backend/src/main/kotlin/com/example/myshop/AppApplication.kt"));
  assert.ok(d.has("docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.md") || [...d.keys()].some((p) => p.startsWith("docs/reference-code/backend/spring-boot/")));
  assert.ok(![...d.keys()].some((p) => p.startsWith("docs/reference-code/frontend/nextjs/")));
  assert.ok(d.has("docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.ko.md"), "the Korean reference comes with the English one");
  assert.match(text(d, "backend/settings.gradle.kts"), /my-shop-backend/);
  assert.match(text(d, ".env.example"), /localhost:5432\/my_shop/);
  assert.deepEqual(JSON.parse(text(d, "workflow.config.json")).stack, { backend: "spring-boot", frontend: "react-vite" });
  for (const s of ["pmx-run", "verify", "pmx-correct", "design-sync", "be-feat", "fe-feat", "infra-check"]) assert.ok(d.has(`.claude/skills/${s}/SKILL.md`), s);
  assert.ok(d.has(".github/workflows/backend-terraform-deploy.yml.template"));

  const v = planFiles(VARIANT);
  const vp = [...v.keys()];
  assert.ok(!vp.some((p) => p.startsWith("backend/") || p.startsWith("infra/") || p.startsWith("design/") || p.startsWith("frontend/design/")));
  assert.ok(!vp.some((p) => /\.claude\/skills\/(be-feat|design-sync|infra-check)\//.test(p)));
  assert.ok(v.has("frontend/next.config.ts") && v.has("docs/how-it-works.ko.md") && !v.has("docs/how-it-works.zh.md"));
  const vpkg = JSON.parse(text(v, "frontend/package.json"));
  assert.equal(vpkg.name, "my-board-frontend");
  assert.ok(!vpkg.scripts["check:api"] && !vpkg.scripts["api:types"] && !vpkg.scripts.check.includes("check:api"));
  assert.deepEqual(JSON.parse(text(v, "workflow.config.json")).stack, { frontend: "nextjs" });
  assert.ok(!("mainAutoCommit" in JSON.parse(text(v, "workflow.config.json"))));
  assert.doesNotMatch(text(v, "AGENTS.md"), /## Design Synchronization|## Project Initialization/);
  // oss-docs: rule files ship in English whatever docsLanguage is (configuration.md), and the pmaster-only row is gone.
  for (const f of ["AGENTS.md", "backend/AGENTS.md", "frontend/AGENTS.md"]) assert.doesNotMatch(text(d, f), /[\uac00-\ud7a3]/, f);
  assert.doesNotMatch(text(v, "frontend/AGENTS.md"), /[\uac00-\ud7a3]/);
  assert.doesNotMatch(text(d, "AGENTS.md"), /CODEOWNERS matches the guard/);
  assert.doesNotMatch(text(v, "SKILLS.md"), /be-feat|design-sync|infra-check/);
  assert.doesNotMatch(text(v, ".gitignore"), /examples\/|skills\/be-feat/);
  assert.doesNotMatch(text(v, ".github/CODEOWNERS"), /architecture/);
  assert.match(text(v, ".github/CODEOWNERS"), /^\/scripts\/ @octo-owner$/m);
  assert.match(text(planFiles(NEXT_WITH_BACKEND), "frontend/package.json"), /openapi-typescript \.\.\/backend\/openapi\.json/);
  assert.ok(!JSON.parse(text(d, "package.json")).scripts["test:scripts"]);
});

test("binary files are copied byte for byte and executables stay executable", () => {
  const d = planFiles(DEFAULT), n = planFiles(VARIANT);
  assert.ok(d.get("backend/gradle/wrapper/gradle-wrapper.jar").data.equals(readFileSync(path.join(repo, "backend/gradle/wrapper/gradle-wrapper.jar"))));
  assert.ok(n.get("frontend/src/app/favicon.ico").data.equals(readFileSync(path.join(repo, "templates/frontend/nextjs/src/app/favicon.ico"))));
  for (const p of ["backend/gradlew", "scripts/verify", "scripts/land", ".githooks/pre-push"]) assert.equal(d.get(p).mode, 0o755, p);
});

test("start TASKS: In Progress empty, English headings, every task has verify", () => {
  for (const a of [DEFAULT, VARIANT]) {
    const t = text(planFiles(a), "TASKS.md");
    assert.match(t, /^## Planned$/m);
    assert.match(t, /## In Progress\n\n## Completed/);
    const tasks = t.split("```")[2].split("\n").filter((l) => /^- \[ \] T-/.test(l));
    assert.ok(tasks.length >= 2);
    for (const l of tasks) assert.match(l, /-> verify: \S/);
    assert.doesNotMatch(t, /Pencil|Pen |JVM/);
    assert.equal(/T-003/.test(t), a.infra !== "none");
    assert.doesNotMatch(t, /<!--|\{\{/);
  }
});

test("ci.yml: markers decide steps and lines; job names are the required checks", () => {
  const src = readFileSync(path.join(repo, ".github/workflows/ci.yml"), "utf8");
  const v = stripCiMarkers(src, VARIANT), d = stripCiMarkers(src, DEFAULT);
  for (const y of [v, d]) {
    assert.doesNotMatch(y, /examples\/|templates\/|pmx-init:/);
    for (const c of REQUIRED_CHECKS) assert.match(y, new RegExp(`name: ${c.replace(/[()]/g, "\\$&")}$`, "m"));
    assert.match(y, /- name: Verify project\n/);
  }
  assert.doesNotMatch(v, /setup-java/);
  assert.match(v, /\(cd frontend && npm ci\)\n/);
  assert.doesNotMatch(stripCiMarkers(src, { ...DEFAULT, frontend: "none" }), /cd frontend && npm ci/);
  assert.match(d, /setup-java/);
  assert.match(d, /\(cd frontend && npm ci\)\n/);
});

test("--github plan mirrors pmaster's protection; autoPush keeps main open to the agent", () => {
  const p = githubPlan("o/r", DEFAULT);
  const put = p.steps.filter((s) => s.args[0] === "gh");
  assert.equal(put.length, 1);
  const body = JSON.parse(put[0].input);
  assert.deepEqual(body.required_status_checks.contexts, REQUIRED_CHECKS);
  assert.equal(body.required_pull_request_reviews.required_approving_review_count, 0);
  assert.equal(body.enforce_admins, true);
  assert.equal(body.allow_force_pushes, false);
  const g = githubPlan("o/r", VARIANT);
  assert.deepEqual(g.steps.filter((s) => s.args[0] === "gh").map((s) => s.args[4]), ["repos/o/r/branches/main/protection", "repos/o/r/branches/dev/protection"]);
  const pushOnly = githubPlan("o/r", { ...DEFAULT, autoPush: true });
  assert.equal(JSON.parse(pushOnly.steps.at(-1).input).required_pull_request_reviews.required_approving_review_count, 0, "land pushes main only with mainAutoCommit");
  const auto = githubPlan("o/r", { ...DEFAULT, mainAutoCommit: true, autoPush: true });
  assert.equal(JSON.parse(auto.steps.at(-1).input).required_pull_request_reviews, null);
  assert.match(auto.warnings.join(), /autoPush/);
  const calls = [];
  const ok = runPlan(g, "/x", (cmd, args) => { calls.push([cmd, ...args].join(" ")); return { status: 0 }; });
  assert.equal(ok, null);
  assert.equal(calls.length, g.steps.length);
  assert.equal(runPlan(g, "/x", () => ({ status: 1 })), 0);
  let n = 0;
  assert.equal(runPlan(g, "/x", () => ({ status: n++ === 2 ? 1 : 0 })), 2);
});

test("criteria 5 and 7: a real install commits, turns hooks on, keeps local skills out of git, prints gh commands", () => {
  const { out, r } = make(fixture("default"));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(out, "log", "--format=%s"), "chore: pmx-init");
  assert.equal(git(out, "config", "core.hooksPath"), ".githooks");
  assert.equal(git(out, "branch", "--show-current"), "main");
  assert.equal(git(out, "status", "--porcelain"), "");
  mkdirSync(path.join(out, ".claude/skills/local-tool"), { recursive: true });
  writeFileSync(path.join(out, ".claude/skills/local-tool/SKILL.md"), "x");
  writeFileSync(path.join(out, ".claude/settings.local.json"), "{}");
  assert.equal(git(out, "status", "--porcelain"), "");
  assert.match(git(out, "ls-files", ".claude/skills"), /pmx-run\/SKILL\.md/);
  assert.match(r.stdout, /gh api -X PUT 'repos\/<owner>\/<repo>\/branches\/main\/protection' --input -/);
  assert.match(r.stdout, /Verify \(scripts\/verify\)/);
  assert.match(r.stdout, /git push --no-verify -u origin main/);
  assert.ok(statSync(path.join(out, "scripts/verify")).mode & 0o100);
  const v = make(fixture("variant"));
  assert.equal(v.r.status, 0, v.r.stderr);
  assert.equal(git(v.out, "branch", "--show-current"), "dev");
  assert.match(v.r.stdout, /branches\/dev\/protection/);
});

test("refuses a folder that is not empty, inside pmaster, or a git user that is not set", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-init-"));
  const file = path.join(dir, "a.json");
  writeFileSync(file, JSON.stringify(fixture("default")));
  writeFileSync(path.join(dir, "keep.txt"), "x");
  let r = spawnSync(cli, ["--answers", file, "--out", dir], { encoding: "utf8", env });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /not empty/);
  r = spawnSync(cli, ["--answers", file, "--out", path.join(repo, "tmp-pmx-init-out")], { encoding: "utf8", env });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /inside the pmaster clone/);
  const home = mkdtempSync(path.join(tmpdir(), "pmx-home-"));
  const bare = { PATH: process.env.PATH, HOME: home, GIT_CONFIG_NOSYSTEM: "1" };
  const out = path.join(dir, "new");
  r = spawnSync(cli, ["--answers", file, "--out", out], { encoding: "utf8", env: bare });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /git has no user name or email/);
  assert.throws(() => readdirSync(out));
  r = spawnSync(cli, ["--answers", file, "--out", out], { encoding: "utf8", env: { ...bare, GIT_AUTHOR_NAME: "a", GIT_AUTHOR_EMAIL: "a@a" } });
  assert.equal(r.status, 2, "a committer is needed too");
  r = spawnSync(cli, [], { encoding: "utf8", env, input: "" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /run it in a terminal/);
  r = spawnSync(cli, ["--answers", file, "--out", path.join(dir, "x"), "--github", "nope"], { encoding: "utf8", env });
  assert.equal(r.status, 2);
});

test("every .nvmrc has the same Node version as the root one CI uses", () => {
  const root = readFileSync(path.join(repo, ".nvmrc"), "utf8").trim();
  for (const f of spawnSync("git", ["ls-files", "**/.nvmrc"], { cwd: repo, encoding: "utf8" }).stdout.split("\n").filter(Boolean)) {
    assert.equal(readFileSync(path.join(repo, f), "utf8").trim(), root, f);
  }
});

test("copied docs do not point at pmaster-only folders", () => {
  for (const a of [DEFAULT, NEXT_WITH_BACKEND]) {
    const files = planFiles(a);
    for (const p of ["product/README.md", "docs/reference-code/frontend/nextjs/[CONTEXT]_guidelines.md", "docs/reference-code/frontend/nextjs/[CONTEXT]_guidelines.ko.md"]) {
      if (files.has(p)) assert.doesNotMatch(files.get(p).data.toString("utf8"), /examples\/example-domain|templates\/frontend/, p);
    }
  }
});
