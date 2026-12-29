import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { QUESTIONS, normalize, visible } from "../lib/install/answers.mjs";
import { planFiles, stripCiMarkers } from "../lib/install/install.mjs";
import { REQUIRED_CHECKS, githubPlan, printable } from "../lib/install/github.mjs";
import { choicesOf, defaultFolder, defaultIndex, projectsDir, saveProjectsDir, userConfigFile } from "../lib/install/wizard.mjs";
import { tempDir } from "./temp-dir.mjs";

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
  const dir = tempDir("pmx-init-");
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
  assert.deepEqual(a, { name: "shop", docsLanguage: "en", gitMode: "fast",
    backend: "spring-boot", kotlinPackage: "com.example.shop", structure: "feature-layered", frontend: "react-vite", design: "ai", infra: "terraform", autoApply: true, githubOwner: "me" });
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
  assert.match(normalize({ ...base, gitMode: "team", autoPush: true }).errors.join(), /autoPush: does not apply/);
  assert.match(normalize({ ...base, branchStrategy: "main" }).errors.join(), /branchStrategy: unknown key/);
  assert.match(normalize({ ...base, gitMode: "custom", mergeInto: "trunk" }).errors.join(), /mergeInto: must be one of main, dev/);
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
    // It can be looked at, but Enter on it stays on the question (setup-wizard.test.mjs, shape-before-stack).
    assert.notEqual(defaultIndex({ ...q(k), fallback: () => v }, {}), i, "never the default");
  }
  const pick = (k, a = {}) => choicesOf(q(k))[defaultIndex(q(k), a)].value;
  assert.equal(pick("design"), "ai");
  assert.equal(pick("gitMode"), "fast");
  assert.deepEqual(choicesOf(q("gitMode")).map((o) => o.value), ["fast", "team", "custom"], "custom is last");
  assert.ok(choicesOf(q("gitMode")).every((o) => o.label.length > 30), "each mode says what it sets");
  assert.equal(pick("autoCommit", { gitMode: "custom" }), false);
  assert.equal(pick("autoPush", { gitMode: "custom" }), false);
  assert.equal(pick("autoApply"), true);
  assert.equal(pick("backend"), "spring-boot");
  assert.ok(!visible(q("kotlinPackage"), { backend: "none" }));
  for (const k of ["mergeInto", "needPR", "autoCommit", "autoPush"]) {
    assert.ok(!visible(q(k), { gitMode: "fast" }) && !visible(q(k), { gitMode: "team" }) && visible(q(k), { gitMode: "custom" }), k);
  }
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
    assert.ok(files.has("scripts/pmx-init") && files.has("scripts/lib/git-config.mjs"), "projects get pmx-init for --mode (git-modes D3)");
    for (const gone of ["scripts/check-private.mjs", "design/app.pen", "frontend/design/app.pen", "LICENSE", "README.ko.md", "README.zh.md", ".claude/skills/pmx-start/SKILL.md"]) {
      assert.ok(!files.has(gone), gone);
    }
    for (const [p, { data }] of files) {
      if (data.includes(0)) continue;
      assert.doesNotMatch(data.toString("utf8"), /com\.example\.app|com\/example\/app|@hyeon0208|app-backend|app-frontend|\.\.\/\.\.\/\.\.\/backend/, p);
      assert.ok(!p.includes("com/example/app"), p);
    }
    const config = JSON.parse(text(files, "workflow.config.json"));
    assert.equal(config.git.mode, a.gitMode);
    assert.equal(config.$schema, "./workflow.schema.json", "editors show the descriptions");
    assert.equal(config.design, a.design);
    assert.equal(config.docsLanguage, a.docsLanguage);
    assert.equal(config.selfCorrect.autoApply, a.autoApply);
    assert.deepEqual(JSON.parse(text(files, "pmx-init.answers.json")), a);
  }
  const d = planFiles(DEFAULT);
  assert.ok(d.has("backend/src/main/kotlin/com/example/myshop/AppApplication.kt"));
  assert.ok(d.has("docs/reference-code/backend/spring-boot/[CONTEXT]_guidelines.md") || [...d.keys()].some((p) => p.startsWith("docs/reference-code/backend/spring-boot/")));
  assert.ok(![...d.keys()].some((p) => p.startsWith("docs/reference-code/frontend/nextjs/")));
  assert.ok(![...d.keys()].some((p) => /^docs\/reference-code\/.*\.[a-z]{2}\.md$/.test(p)), "the reference is English only");
  assert.match(text(d, "backend/settings.gradle.kts"), /my-shop-backend/);
  assert.match(text(d, ".env.example"), /localhost:5432\/my_shop/);
  assert.deepEqual(JSON.parse(text(d, "workflow.config.json")).apps.map((x) => [x.path, x.stack]), [["web", "react-vite"], ["backend", "spring-boot"]]);
  for (const s of ["pmx-run", "verify", "pmx-correct", "design-sync", "be-feat", "fe-feat", "infra-check"]) assert.ok(d.has(`.claude/skills/${s}/SKILL.md`), s);
  assert.ok(d.has(".github/workflows/backend-terraform-deploy.yml.template"));

  const v = planFiles(VARIANT);
  const vp = [...v.keys()];
  assert.ok(!vp.some((p) => p.startsWith("backend/") || p.startsWith("infra/") || p.startsWith("design/") || p.startsWith("frontend/design/")));
  assert.ok(!vp.some((p) => /\.claude\/skills\/(be-feat|design-sync|infra-check)\//.test(p)));
  assert.ok(v.has("web/next.config.ts") && v.has("docs/pmaster/how-it-works.md") && !v.has("docs/pmaster/how-it-works.ko.md") && !v.has("docs/pmaster/how-it-works.zh.md"));
  const vpkg = JSON.parse(text(v, "web/package.json"));
  assert.equal(vpkg.name, "my-board-web");
  assert.ok(!vpkg.scripts["check:api"] && !vpkg.scripts["api:types"] && !vpkg.scripts.check.includes("check:api"));
  assert.deepEqual(JSON.parse(text(v, "workflow.config.json")).apps.map((x) => [x.path, x.stack]), [["web", "nextjs"]]);
  assert.deepEqual(JSON.parse(text(v, "workflow.config.json")).git, { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false });
  assert.doesNotMatch(text(v, "AGENTS.md"), /## Design Synchronization|## Project Initialization/);
  // oss-docs: rule files ship in English whatever docsLanguage is (configuration.md), and the pmaster-only row is gone.
  for (const f of ["AGENTS.md", "backend/AGENTS.md", "web/AGENTS.md"]) assert.doesNotMatch(text(d, f), /[\uac00-\ud7a3]/, f);
  assert.doesNotMatch(text(v, "web/AGENTS.md"), /[\uac00-\ud7a3]/);
  assert.doesNotMatch(text(d, "AGENTS.md"), /CODEOWNERS matches the guard/);
  assert.doesNotMatch(text(v, "SKILLS.md"), /be-feat|design-sync|infra-check/);
  assert.doesNotMatch(text(v, ".gitignore"), /examples\/|skills\/be-feat/);
  assert.doesNotMatch(text(v, ".github/CODEOWNERS"), /architecture/);
  assert.match(text(v, ".github/CODEOWNERS"), /^\/scripts\/ @octo-owner$/m);
  assert.match(text(planFiles(NEXT_WITH_BACKEND), "web/package.json"), /openapi-typescript \.\.\/backend\/openapi\.json/);
  assert.ok(!JSON.parse(text(d, "package.json")).scripts["test:scripts"]);
});

test("binary files are copied byte for byte and executables stay executable", () => {
  const d = planFiles(DEFAULT), n = planFiles(VARIANT);
  assert.ok(d.get("backend/gradle/wrapper/gradle-wrapper.jar").data.equals(readFileSync(path.join(repo, "backend/gradle/wrapper/gradle-wrapper.jar"))));
  assert.ok(n.get("web/src/app/favicon.ico").data.equals(readFileSync(path.join(repo, "templates/frontend/nextjs/src/app/favicon.ico"))));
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

// git-modes success criterion 4: the mode can be switched with scripts/pmx-init --mode, in pmaster and in a project.
test("--mode in a project: rewrites only the git block, keeps the other keys, removes old keys; other options need pmaster", () => {
  const dir = tempDir("pmx-mode-");
  try {
    for (const [f, { data }] of planFiles(DEFAULT)) if (f === "scripts/pmx-init" || f.startsWith("scripts/lib/")) {
      mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      writeFileSync(path.join(dir, f), data, { mode: f === "scripts/pmx-init" ? 0o755 : 0o644 });
    }
    const cfg = { $schema: "./workflow.schema.json", maxIterations: 5, maxSameFailure: 3, branchStrategy: "main", mainAutoCommit: true, autoPush: false, design: "ai" };
    writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify(cfg));
    const mode = (m) => spawnSync(path.join(dir, "scripts/pmx-init"), ["--mode", m], { cwd: dir, encoding: "utf8" });
    const read = () => JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8"));
    let r = mode("custom");
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /removed the old keys: branchStrategy, mainAutoCommit, autoPush/);
    assert.deepEqual(Object.keys(read()), ["$schema", "maxIterations", "maxSameFailure", "git", "design"], "the block takes the old keys' place");
    assert.deepEqual(read().git, { mode: "custom", mergeInto: "main", needPR: false, autoCommit: true, autoPush: false }, "custom keeps the old behavior");
    r = mode("team");
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(read().git, { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false });
    assert.equal(read().maxIterations, 5);
    r = mode("custom");
    assert.deepEqual(read().git, { mode: "custom", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false }, "custom keeps the current values");
    assert.equal(mode("trunk").status, 2);
    const other = spawnSync(path.join(dir, "scripts/pmx-init"), ["--answers", "a.json"], { cwd: dir, encoding: "utf8" });
    assert.equal(other.status, 2);
    assert.match(other.stderr, /only --mode works in a project/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("--mode in the pmaster clone takes --root", () => {
  const dir = tempDir("pmx-mode-root-");
  try {
    writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ maxIterations: 3 }));
    const r = spawnSync(path.join(import.meta.dirname, "..", "pmx-init"), ["--mode", "fast", "--root", dir], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8")).git, { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("default folder for new projects: home until set once, then kept per person outside the clone", () => {
  const home = tempDir("pmx-home-");
  try {
    const env = { HOME: home };
    assert.equal(userConfigFile(env), path.join(home, ".config", "pmaster", "config.json"));
    assert.equal(userConfigFile({ ...env, XDG_CONFIG_HOME: "/x" }), path.join("/x", "pmaster", "config.json"));
    assert.equal(projectsDir(env), null);
    assert.equal(defaultFolder("shop", env), path.join(home, "shop"), "not set: the home folder");
    saveProjectsDir(path.join(home, "work"), env);
    assert.equal(defaultFolder("shop", env), path.join(home, "work", "shop"));
    writeFileSync(userConfigFile(env), JSON.stringify({ other: 1, projectsDir: path.join(home, "work") }));
    saveProjectsDir(path.join(home, "dev"), env);
    assert.deepEqual(JSON.parse(readFileSync(userConfigFile(env), "utf8")), { other: 1, projectsDir: path.join(home, "dev") }, "other keys stay");
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("the commands to paste: a pull request is required where needPR says so; force pushes and deletes are blocked everywhere", () => {
  const withPr = githubPlan("o/r", { ...DEFAULT, gitMode: "custom", mergeInto: "main", needPR: true, autoCommit: false, autoPush: false });
  const put = withPr.steps.filter((s) => s.args[0] === "gh");
  assert.equal(put.length, 1);
  const body = JSON.parse(put[0].input);
  assert.deepEqual(body.required_status_checks.contexts, REQUIRED_CHECKS);
  assert.equal(body.required_pull_request_reviews.required_approving_review_count, 0);
  assert.equal(body.enforce_admins, true);
  assert.equal(body.allow_force_pushes, false);
  const g = githubPlan("o/r", VARIANT);
  assert.deepEqual(g.steps.filter((s) => s.args[0] === "gh").map((s) => s.args[4]), ["repos/o/r/branches/main/protection", "repos/o/r/branches/dev/protection"]);
  assert.ok(g.steps.filter((s) => s.args[0] === "gh").every((s) => JSON.parse(s.input).required_pull_request_reviews), "team: main and dev need pull requests");
  const fast = githubPlan("o/r", DEFAULT);
  const fastBody = JSON.parse(fast.steps.at(-1).input);
  assert.equal(fastBody.required_pull_request_reviews, null, "fast: a person pushes main after merging");
  assert.equal(fastBody.allow_force_pushes, false);
  assert.equal(fastBody.allow_deletions, false);
  assert.match(fast.warnings.join(), /needPR is false: main only blocks force pushes and deletes/);
  // The commands a person pastes, in this order: the address, each branch, then its rule. The hooks are on by then, so the first push skips them.
  const shown = printable(g).split("\n").filter((line) => /^(git|gh) /.test(line));
  assert.equal(shown.length, g.steps.length);
  assert.equal(shown[0], "git remote add origin https://github.com/o/r.git");
  assert.deepEqual(shown.slice(1, 3), ["git push --no-verify -u origin main", "git push --no-verify -u origin dev"]);
  assert.ok(shown.slice(3).every((line) => line.startsWith("gh api -X PUT repos/o/r/branches/")), shown.join("\n"));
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
  assert.match(r.stdout, /"allow_force_pushes":false/, "fast still blocks force pushes on main");
  assert.match(r.stdout, /git push --no-verify -u origin main/);
  // real-use K2: the agent's guard blocks --no-verify, so the commands say a person runs them, in a terminal.
  assert.match(r.stdout, /a person runs these in a terminal/i);
  assert.ok(statSync(path.join(out, "scripts/verify")).mode & 0o100);
  const v = make(fixture("variant"));
  assert.equal(v.r.status, 0, v.r.stderr);
  assert.equal(git(v.out, "branch", "--show-current"), "dev");
  assert.match(v.r.stdout, /branches\/dev\/protection/);
  assert.match(v.r.stdout, /Verify \(scripts\/verify\)/, "team requires the checks on its pull requests");
});

test("refuses a folder that is not empty, inside pmaster, or a git user that is not set", () => {
  const dir = tempDir("pmx-init-");
  const file = path.join(dir, "a.json");
  writeFileSync(file, JSON.stringify(fixture("default")));
  writeFileSync(path.join(dir, "keep.txt"), "x");
  let r = spawnSync(cli, ["--answers", file, "--out", dir], { encoding: "utf8", env });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /not empty/);
  r = spawnSync(cli, ["--answers", file, "--out", path.join(repo, "tmp-pmx-init-out")], { encoding: "utf8", env });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /inside the pmaster clone/);
  const home = tempDir("pmx-home-");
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

test("own-repo-only: a git user set only in the repository the command runs in does not count", () => {
  const dir = tempDir("pmx-init-");
  const file = path.join(dir, "a.json");
  writeFileSync(file, JSON.stringify(fixture("default")));
  const clone = path.join(dir, "clone");
  const home = path.join(dir, "home");
  for (const d of [clone, home]) mkdirSync(d);
  git(clone, "init", "-q");
  git(clone, "config", "user.name", "here");
  git(clone, "config", "user.email", "here@example.com");
  const out = path.join(dir, "new");
  const run = () => spawnSync(cli, ["--answers", file, "--out", out], { cwd: clone, encoding: "utf8", env: { PATH: process.env.PATH, HOME: home, GIT_CONFIG_NOSYSTEM: "1" } });
  let r = run();
  assert.equal(r.status, 2, "the new project is another repository");
  assert.match(r.stderr, /git has no user name or email/);
  assert.throws(() => readdirSync(out));
  writeFileSync(path.join(home, ".gitconfig"), "[user]\n\tname = everywhere\n\temail = everywhere@example.com\n");
  r = run();
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(out, "log", "-1", "--format=%an <%ae> %cn <%ce>"), "everywhere <everywhere@example.com> everywhere <everywhere@example.com>");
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
    for (const p of ["product/README.md", "docs/reference-code/frontend/nextjs/[CONTEXT]_guidelines.md"]) {
      if (files.has(p)) assert.doesNotMatch(files.get(p).data.toString("utf8"), /examples\/example-domain|templates\/frontend/, p);
    }
  }
});
