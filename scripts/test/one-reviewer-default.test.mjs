// one-reviewer-default (T-114): without a number from a person one reviewer reads a change, and two (three when it is
// large) read risky work: code that decides or blocks a merge, login, permissions, payment, secret values, the database.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { gateReasons } from "../lib/auto/gate.mjs";
import { approvalOf } from "../lib/auto/hook.mjs";
import { leaderPrompt, rangeProblem, runFromApproval } from "../lib/auto/main.mjs";
import * as auto from "../lib/auto/review.mjs";
import { paths, readJson, stateDir, writeJson } from "../lib/auto/state.mjs";
import { protectedRow } from "../lib/protected-paths.mjs";
import * as lineup from "../lib/review/lineup.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (f) => readFileSync(path.join(repo, f), "utf8");
const tasks = (files = "") => `# Tasks\n\n## In Progress\n\n- [ ] T-001 note${files && ` -> files: ${files}`} -> feature: demo -> verify: \`x\`\n\n## Completed\n`;
const PROGRESS = "product/features/demo/progress.md";

// The same in CI and inside an autonomous session: no inherited PMX_AUTO_*, no outside keys, no saved Codex answer.
function env(extra = {}) {
  const e = { ...process.env, GEMINI_API_KEY: "", OPENROUTER_API_KEY: "", GROQ_API_KEY: "" };
  for (const k of Object.keys(e)) if (k.startsWith("PMX_AUTO_")) delete e[k];
  return { ...e, XDG_CONFIG_HOME: tempDir("no-answer-"), ...extra };
}

const put = (dir, files) => {
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), text);
  }
};

// A repository whose main (and origin/main) holds the files, on a feature branch.
function project(files = {}, config = {}) {
  const dir = tempDir("one-reviewer-");
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  const commit = () => {
    g("add", "-A");
    g("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "x");
    return g("rev-parse", "HEAD").stdout.trim();
  };
  g("init", "-q", "-b", "main");
  put(dir, {
    "workflow.config.json": JSON.stringify(config),
    "TASKS.md": tasks(),
    "product/features/demo/intent.md": "# demo\n",
    "product/features/demo/acceptance.json": '{"items":[]}\n',
    [PROGRESS]: "# demo\n",
    "src/app.js": "export const a = 1;\n",
    ...files,
  });
  const start = commit();
  g("update-ref", "refs/remotes/origin/main", "HEAD");
  g("switch", "-q", "-c", "feat/demo");
  return { dir, commit, start };
}

const lines = (n) => Array.from({ length: n }, (_, i) => `export const v${i} = ${i};`).join("\n") + "\n";
const review = (dir, args, e = env()) => spawnSync(path.join(repo, "scripts", "review"), args, { cwd: dir, encoding: "utf8", env: e });
function count(dir, args, e) {
  const r = review(dir, args, e);
  assert.equal(r.status, 0, r.stderr);
  return Number(r.stdout.match(/^Reviewers: (\d+) \(/m)?.[1]);
}
const planned = (dir, head, reviewers = "default", task = {}, more = {}) => auto.roundPlan({ wt: dir, head, run: { reviewers }, task, ...more });

test("default-one: without a number one reviewer reads ordinary work of any size, plan and code", () => {
  const { dir } = project();
  put(dir, Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`src/m${i}.js`, lines(60)])));
  let r = review(dir, ["code", "demo"]);
  assert.match(r.stdout, /^Reviewers: 1 \(size normal, range default\)$/m, r.stderr);
  assert.match(r.stdout, /^\| bugs-1 \|[^|]*security[^|]*\|/m, "the one reviewer takes every perspective");
  put(dir, { "src/big.js": lines(900), "frontend/src/App.tsx": lines(5) });
  r = review(dir, ["code", "demo"]);
  assert.match(r.stdout, /^Reviewers: 1 \(size large, range default\)$/m, r.stderr);
  assert.match(readFileSync(path.join(dir, "product/features/demo/cross-review.md"), "utf8"), /^Reviewers: 1 \(size large, range default\)$/m);
  for (const size of ["tiny", "small", "normal", "large"]) assert.equal(count(dir, ["plan", "demo", "--size", size]), 1, size);
});

const RISKY = [
  // decides or blocks a merge
  "scripts/pmx-auto", "scripts/lib/auto/gate.mjs", "scripts/lib/auto/main.mjs", "scripts/verify", "scripts/lib/verify/red.mjs", "scripts/audit-run", "scripts/lib/audit/audit.mjs",
  "scripts/land", "scripts/lib/land.mjs", "scripts/lib/status.mjs", "scripts/lib/guard.mjs", "scripts/lib/protected-paths.mjs", "scripts/lib/protected-ask.mjs", "scripts/lib/stop-hook.mjs", "scripts/lib/git-config.mjs",
  "scripts/lib/review/lineup.mjs", "scripts/lib/review/change.mjs", "scripts/lib/review/patch.mjs", "scripts/lib/transcript-lines.mjs", ".githooks/pre-push", ".claude/settings.json", ".claude/agents/judge.md", ".codex/hooks.json", "scripts/lib/codex/hook.mjs",
  ".github/workflows/ci.yml", ".github/actions/setup/action.yml", ".github/CODEOWNERS", "workflow.config.json", "package.json",
  // secret values
  "scripts/check-secrets", ".gitleaks.toml", ".gitleaksignore", "scripts/lib/env-files.mjs", "scripts/lib/cross-review.mjs", "src/config/secrets.ts", "backend/src/main/kotlin/app/CredentialStore.kt",
  // login and permissions
  "backend/src/main/kotlin/app/user/UserLoginService.kt", "frontend/src/pages/LoginPage.tsx", "src/auth/index.ts", "src/OAuth2Config.java", "src/sign-in.ts", "src/signUp.ts", "app/JWTFilter.kt", "app/JwtFilter.kt", "app/session_store.py",
  "app/SecurityConfig.kt", "app/RolePolicy.kt", "app/permissions.rb", "app/AuthorizationFilter.kt", "app/authorize.ts", "app/PasswordEncoder.kt", "app/accessToken.ts",
  // payment
  "backend/src/main/kotlin/app/PaymentController.kt", "src/pay/index.ts", "src/billing.ts", "src/RefundJob.kt",
  // database
  "backend/src/main/resources/db/migration/V2__add.sql", "db/migrate/2026_add_users.rb", "server/migrations/0001.py", "prisma/schema.prisma", "docs/schema.sql",
];
const ORDINARY = [
  "src/app.js", ".claude/skills/pmx-run/SKILL.md", "AGENTS.md", "scripts/doctor", "scripts/pmx-session", "scripts/lib/session.mjs", "scripts/lib/pmx-config.mjs", ".github/pull_request_template.md",
  "scripts/test/guard.test.mjs", "backend/src/test/kotlin/app/LoginServiceTest.kt", "src/login.spec.ts", "docs/topics/login.md", "frontend/design/login/index.html", "frontend/src/tokens.css",
  "src/AuthorPage.tsx", "src/payload.ts", "src/scrolling.ts", "src/tokenizer.ts", "frontend/package.json",
];
// The checks (⚠ in the protected table) that decide no merge by themselves, or that the person did not name: one
// reviewer. A new file of the checks fails the test until it is put here or in the rule.
const ORDINARY_CHECKS = [
  "scripts/check-config.mjs", "scripts/check-docs.mjs", "scripts/check-private.mjs", "scripts/check-skills.mjs", "scripts/check-versions.mjs", "scripts/cross-review", "scripts/dev-up", "scripts/doctor", "scripts/mistakes", "scripts/pmx-init", "scripts/pmx-update",
  "scripts/prove-check", "scripts/worktree-deps", "scripts/lib/active-record.mjs", "scripts/lib/design-canvas.mjs", "scripts/lib/docs-guard.mjs", "scripts/lib/docs-index.mjs", "scripts/lib/gradle-versions.mjs", "scripts/lib/json-schema.mjs", "scripts/lib/mistakes.mjs",
  "scripts/lib/plan-gate.mjs", "scripts/lib/pr-body.mjs", "scripts/lib/prove-check.mjs", "scripts/lib/review/subscription.mjs", "scripts/lib/review/claude-reviewer.mjs", "scripts/lib/skills-hook.mjs", "scripts/lib/stage-line.mjs", "scripts/lib/state-file.mjs",
  "scripts/lib/status-command.mjs", "scripts/lib/task-records.mjs", "scripts/lib/task-state.mjs",
];

test("risky-paths: code that decides a merge, login, permissions, payment, secrets and the database get two, a large change three", () => {
  assert.deepEqual(RISKY.filter((f) => !lineup.riskyPath(f)), [], "these are risky");
  assert.deepEqual(ORDINARY.filter((f) => lineup.riskyPath(f)), [], "these are not");
  const checks = spawnSync("git", ["ls-files", "-z", "scripts"], { cwd: repo, encoding: "utf8" }).stdout.split("\0").filter((f) => f && protectedRow(f)?.core && !/^scripts\/lib\/(install|update)\//.test(f));
  assert.ok(checks.length > ORDINARY_CHECKS.length);
  assert.deepEqual(checks.filter((f) => !lineup.riskyPath(f)).sort(), [...ORDINARY_CHECKS].sort(), "every file of the checks is risky or listed here");

  const { dir } = project({ "scripts/land": "echo land\n" });
  put(dir, { "scripts/land": "echo changed\n" });
  assert.match(review(dir, ["code", "demo"]).stdout, /^Reviewers: 2 \(size tiny, range default, risky: scripts\/land\)$/m);
  put(dir, { "src/a.js": lines(300) });
  assert.equal(count(dir, ["code", "demo"]), 2, "normal");
  put(dir, { "src/a.js": lines(900) });
  assert.equal(count(dir, ["code", "demo"]), 3, "large: the whole change decides the size");
  // A database change is large whatever its lines, in every tool's folder.
  for (const f of ["db/migration/V2__a.sql", "db/migrate/1_a.rb", "prisma/schema.prisma"]) {
    const p = project();
    put(p.dir, { [f]: "one line\n" });
    assert.equal(count(p.dir, ["code", "demo"]), 3, f);
  }
  // git writes a name outside ASCII in quotes unless asked not to.
  const korean = project();
  put(korean.dir, { "scripts/lib/auto/실행기.mjs": "export const a = 1;\n" });
  assert.equal(count(korean.dir, ["code", "demo"]), 2, "a new file");
  assert.equal(planned(korean.dir, korean.commit()).need, 2, "a committed one");
  // git cannot say what changed: the careful side.
  assert.equal(planned(korean.dir, "0".repeat(40)).need, 2);
});

test("risky-mark: a risky line this change adds to progress.md counts in both flows, an old or empty one does not", () => {
  const change = { "src/UserService.js": lines(30) };
  const both = (p) => [count(p.dir, ["code", "demo"]), planned(p.dir, p.commit()).need];
  const marked = project();
  put(marked.dir, { ...change, [PROGRESS]: "# demo\n- 2026-12-23 risky: who may see a memo is checked here\n" });
  assert.match(review(marked.dir, ["code", "demo"]).stdout, /^Reviewers: 2 \(size small, range default, risky: who may see a memo is checked here\)$/m);
  assert.deepEqual(both(marked), [2, 2]);

  const old = project({ [PROGRESS]: "# demo\n- 2026-12-01 risky: an earlier task\n" });
  put(old.dir, { ...change, [PROGRESS]: "# demo\n- 2026-12-01 risky: an earlier task\n- 2026-12-23 note: x\n" });
  assert.deepEqual(both(old), [1, 1], "a line that main already had");
  const empty = project();
  put(empty.dir, { ...change, [PROGRESS]: "# demo\n- 2026-12-23 risky:\n- 2026-12-23 decision: no `- 2026-12-23 risky: x` line is needed\n" });
  assert.deepEqual(both(empty), [1, 1], "no reason, or only quoted");
  // A new feature folder that is not committed yet.
  const fresh = project();
  put(fresh.dir, { ...change, "product/features/other/progress.md": "- 2026-12-23 risky: new rights\n" });
  assert.deepEqual(both(fresh), [2, 2]);
});

test("person-wins: a number a person set wins over the default, also for risky work", () => {
  const risky = { "scripts/land": lines(900) };
  const at = (files = {}, config = {}) => {
    const p = project({}, config);
    put(p.dir, { ...risky, ...files });
    return p.dir;
  };
  assert.equal(count(at(), ["code", "demo"]), 3, "nobody set a number");
  assert.equal(count(at(), ["code", "demo", "--reviewers", "1"]), 1);
  assert.equal(count(at({ [PROGRESS]: "- 2026-12-23 reviewers: 1 (by hyeonjun)\n" }), ["code", "demo"]), 1);
  assert.equal(count(at({}, { review: { reviewers: 1 } }), ["code", "demo"]), 1);
  assert.equal(count(at({}, { review: { reviewers: { min: 1, max: 5 } } }), ["code", "demo"]), 4, "the setting's range works as before");
  // "default" in progress.md is no number: the setting still holds.
  const said = { [PROGRESS]: "- 2026-12-23 reviewers: default (by 자율 작업, 시작 화면에서 승인)\n" };
  assert.equal(count(at(said), ["code", "demo"]), 3);
  assert.equal(count(at(said, { review: { reviewers: 1 } }), ["code", "demo"]), 1);
  // The approved number of an autonomous run, in the runner and in the leader's own review.
  const p = project();
  put(p.dir, risky);
  const home = tempDir("auto-home-");
  const run = (reviewers) => {
    writeJson(paths(stateDir(p.dir, { PMX_AUTO_HOME: home })).run, { id: "20261223-000000", status: "running", reviewers });
    return count(p.dir, ["code", "demo"], env({ PMX_AUTO_HOME: home, PMX_AUTO_RUN: "20261223-000000" }));
  };
  assert.deepEqual([run("1"), run("default")], [1, 3]);
  const head = p.commit();
  assert.deepEqual(["1", "2", "4-5", "default"].map((r) => planned(p.dir, head, r).need), [1, 2, 4, 3]);
});

test("auto-default: autonomous work without a number uses the same default from the start screen to the merge gate", () => {
  const SAYS = { ko: /검토자 1명 \(기본값[^\n]*2~3명/, en: /1 reviewer \(the default[^\n]*2 or 3/, zh: /评审者 1 名（默认[^\n]*2～3 名/ };
  let run;
  for (const [docsLanguage, says] of Object.entries(SAYS)) {
    const { dir } = project({}, { docsLanguage });
    const e = env({ PMX_AUTO_HOME: tempDir("auto-home-") });
    const p = paths(stateDir(dir, e));
    writeJson(p.pending, { promptId: "p", sessionId: "s", words: "x", at: new Date().toISOString() });
    writeFileSync(path.join(dir, "tasks.json"), JSON.stringify({ tasks: [{ id: "T-1", title: "a" }] }));
    const r = spawnSync(process.execPath, [path.join(repo, "scripts/lib/auto/main.mjs"), "prepare", "--tasks", path.join(dir, "tasks.json"), "--root", dir], { env: e, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, says);
    run = runFromApproval(approvalOf(readJson(p.pending)));
    assert.equal(run.reviewers, "default");
  }
  assert.equal(rangeProblem(run), null);
  for (const reviewers of [undefined, null, "", "Default", "auto"]) assert.ok(rangeProblem({ reviewers }), `no number is not ${JSON.stringify(reviewers)}`);
  const text = leaderPrompt({ id: "T-1", title: "x" }, { ...run, lang: "ko" }, "auto/x");
  assert.match(text, /reviewers: default \(by 자율 작업/);
  assert.match(text, /- <date> risky: <why>/);

  // The same count as scripts/review, never fewer than an earlier round, and the gate asks for it.
  const p = project();
  put(p.dir, { "src/a.js": lines(30) });
  assert.deepEqual([count(p.dir, ["code", "demo"]), planned(p.dir, p.commit()).need], [1, 1]);
  put(p.dir, { "src/LoginService.js": lines(30) });
  const cli = count(p.dir, ["code", "demo"]);
  const task = {};
  const head = p.commit();
  const plan = planned(p.dir, head, run.reviewers, task);
  assert.deepEqual([cli, plan.need, plan.seats.length], [2, 2, 2]);
  const facts = {
    approval: { by: "person", runId: "r" }, run: { id: "r" }, autoMerge: true, stopped: false, inScope: true, mainCi: "success", alreadyMerged: false, frozenHashOk: true,
    acceptanceApproved: { a: [1] }, acceptanceNow: { a: [1] }, frozenVerify: "VERIFIED", frozenAudit: "PASS", verifiedSha: head, head, headContainsMain: true, ci: { sha: head, state: "success" }, need: plan.need,
    reviews: [{ reviewer: "bugs-1", sha: head, ok: true, round: 1, findings: [], resolved: [] }],
  };
  assert.match(gateReasons(facts).join(" "), /1 reviewer\(s\) on the head commit, 2 needed/);
  const calm = project();
  put(calm.dir, { "src/a.js": lines(30) });
  assert.equal(planned(calm.dir, calm.commit(), run.reviewers, task).need, 2, "the risky file is gone, the count stays");

  // 10 lines or fewer: CI alone as before, but not for risky work.
  const light = (files) => {
    const q = project();
    put(q.dir, files);
    return planned(q.dir, q.commit(), run.reviewers, {}, { light: true }).need;
  };
  assert.equal(light({ "src/a.js": lines(3) }), 0);
  assert.equal(light({ "src/JwtFilter.js": lines(3) }), 2);
  assert.equal(light({ "src/a.js": lines(3), [PROGRESS]: "- 2026-12-23 risky: who may delete\n" }), 2);
});

test("final-check: one reviewer with all three views, three when the merged changes are risky, a set range as before", () => {
  const views = (seats) => seats.flatMap((s) => s.perspectives).sort();
  const all = ["goal", "security", "together"];
  const p = project();
  put(p.dir, { "src/a.js": lines(400) });
  const calm = p.commit();
  const at = (head, reviewers) => auto.finalPlan({ root: p.dir, head, run: { startMain: p.start, reviewers } });
  assert.equal(at(calm, "default").length, 1);
  assert.deepEqual(views(at(calm, "default")), all);
  put(p.dir, { "src/PaymentService.js": lines(5) });
  const risky = p.commit();
  assert.equal(at(risky, "default").length, 3);
  assert.deepEqual(views(at(risky, "default")), all);
  assert.deepEqual(["1", "1-2", "1-5", "4"].map((r) => [at(calm, r).length, at(risky, r).length]), [[1, 1], [2, 2], [3, 3], [4, 4]]);
  assert.equal(at("0".repeat(40), "default").length, 3, "what changed cannot be read");
});

test("plan-files: the plan review measures the files of the task in progress", () => {
  const at = (files) => project({ "TASKS.md": tasks(files), "scripts/lib/auto/main.mjs": "export {};\n", "src/login/form.js": "export {};\n" }).dir;
  assert.equal(count(at("scripts/lib/auto/, docs/"), ["plan", "demo", "--size", "small"]), 2);
  assert.equal(count(at("scripts/lib/auto"), ["plan", "demo"]), 2);
  assert.equal(count(at("scripts/lib/auto"), ["plan", "demo", "--size", "large"]), 3);
  assert.equal(count(at("scripts/lib/"), ["plan", "demo"]), 2, "a folder above the runner");
  assert.equal(count(at("src/login/"), ["plan", "demo"]), 2);
  assert.equal(count(at("scripts/lib/land.mjs, src/new.js"), ["plan", "demo"]), 2, "a file that is not there yet");
  assert.equal(count(at("src/app.js, docs/"), ["plan", "demo"]), 1);
  assert.equal(count(at(""), ["plan", "demo"]), 1);
  // The mark counts here too.
  const dir = at("");
  put(dir, { [PROGRESS]: "- 2026-12-23 risky: changes who can pay\n" });
  assert.equal(count(dir, ["plan", "demo"]), 2);
});

test("default-texts: the settings, skills and documents tell the new default and no longer the old one", () => {
  const setting = JSON.parse(read("workflow.schema.json")).properties.review.properties.reviewers;
  assert.equal(setting.default, undefined);
  assert.match(setting.description, /1 reviewer/);
  const files = ["docs/pmaster/configuration.md", ".claude/skills/pmx-auto/SKILL.md", ".claude/skills/pmx-review/SKILL.md", ".claude/skills/pmx-run/SKILL.md", "docs/pmaster/how-it-works.md", "docs/pmaster/how-it-works.ko.md", "docs/pmaster/how-it-works.zh.md", "docs/wiki/policy/autonomous-merge.md"];
  const OLD = /(default|기본|默认)[^.。\n]{0,30}\b1-5\b|\| `\{ "min": 1, "max": 5 \}` \|/;
  assert.deepEqual(files.filter((f) => OLD.test(read(f))), [], "the old default");
  assert.deepEqual(files.filter((f) => !/risky work|위험한 작업|高风险/.test(read(f))), [], "the new one");
  const run = read(".claude/skills/pmx-run/SKILL.md");
  assert.match(run, /- <date> risky: <why>/);
  assert.match(run, /reviewers: default/);
  const next = read("docs/adr/0002-autonomous-review-count-from-range.md").match(/^- Status: Superseded by (\d{4})\b/m)?.[1];
  assert.ok(next && readdirSync(path.join(repo, "docs/adr")).some((f) => f.startsWith(`${next}-`)), "docs/adr/0002 names the record that replaced it");
});

test("risky-line-always: every leader hears of the risky line, also when a person set the number of reviewers", () => {
  for (const reviewers of ["1", "2-4", "default"]) {
    const line = leaderPrompt({ id: "T-1", title: "x" }, { reviewers, words: "all", lang: "en", tasks: [] }, "auto/x").split("\n").find((l) => l.includes("- <date> risky: <why>")) ?? "";
    assert.match(line, /no security details/, reviewers);
    assert.match(line, /never lowers the number of reviewers/, reviewers);
    assert.match(line, /can add some where the person set no number/, reviewers);
    assert.match(line, /security an earlier seat/, reviewers);
    assert.doesNotMatch(line, /only adds reviewers/, reviewers);
  }
});
