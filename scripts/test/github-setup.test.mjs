// github-setup (T-146): scripts/pmx-config github makes the GitHub repository, uploads main and sets main's rule. The real
// command runs with a fake gh and ssh (fake-github.mjs), real git and real gitleaks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PassThrough } from "node:stream";
import { fakeGithub, fakePrograms } from "./fake-github.mjs";
import { inOwnTerminal, outsideClaude } from "./own-terminal.mjs";
import { tempDir } from "./temp-dir.mjs";
import { throughWizard } from "./through-wizard.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_|GH_|GITHUB_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
const programs = fakePrograms();
Object.assign(process.env, { LC_ALL: "C", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", PMX_AUTO_HOME: tempDir("github-setup-home-"), PATH: `${programs}${path.delimiter}${process.env.PATH}` });

const repo = path.join(import.meta.dirname, "..", "..");
const command = path.join(repo, "scripts", "pmx-config");
const LANGS = ["ko", "en", "zh"];
const COMMAND = "scripts/pmx-config github";
const [VERIFY, SECRETS] = ["Verify (scripts/verify)", "Scan secrets"];
const FAST = { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false };
const PR = { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true };
const TEAM = { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false };
const needsGitleaks = { skip: spawnSync("gitleaks", ["version"]).status !== 0 && "gitleaks is not installed" };
const SECRET = `aws_key = "${["AKIA", "Z7QX4MTR", "2LWNP5VB"].join("")}"\n`; // in pieces, so that no scan of this file finds one

// A project in a folder called shop, on main (and dev, when it merges there).
function project({ git = FAST, lang = "en", jobs = [VERIFY, SECRETS], origin, more = {} } = {}) {
  const dir = path.join(tempDir("github-setup-"), "shop");
  const put = (file, text) => { mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); writeFileSync(path.join(dir, file), text); };
  const g = (...args) => {
    const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const settings = (value) => put("workflow.config.json", `${JSON.stringify({ docsLanguage: lang, git: value, ...more }, null, 2)}\n`);
  settings(git);
  put(".github/workflows/ci.yml", `jobs:\n${jobs.map((name, i) => `  job${i}:\n    name: ${name}\n`).join("")}`);
  for (const f of ["check-secrets", "lib/env-files.mjs"]) { mkdirSync(path.join(dir, "scripts", "lib"), { recursive: true }); cpSync(path.join(repo, "scripts", f), path.join(dir, "scripts", f)); }
  g("init", "-q", "-b", "main");
  g("config", "user.name", "t");
  g("config", "user.email", "me@example.com");
  put(".git/hooks/pre-push", "#!/bin/sh\necho 'a push to main is refused' >&2\nexit 1\n");
  chmodSync(path.join(dir, ".git", "hooks", "pre-push"), 0o755);
  const commit = (message) => { g("add", "-A"); g("commit", "-qm", message); };
  commit("init");
  if (git.mergeInto === "dev") g("branch", "dev");
  if (origin) g("remote", "add", "origin", origin);
  // Puts the branches on the fake GitHub, as an earlier push did.
  const pushed = (...branches) => g("push", "-q", "--no-verify", "origin", ...branches);
  return { dir, g, put, commit, settings, pushed, head: (ref = "HEAD") => g("rev-parse", ref) };
}
const SHOP = "git@github.com:octo/shop.git";

// Runs the command behind the terminal check; the input ends after these lines.
async function run(p, lines = [], { name, env = {} } = {}) {
  const { githubSetup } = await import("../lib/pmx-config.mjs");
  const input = new PassThrough();
  const output = new PassThrough();
  let said = "";
  output.on("data", (d) => { said += d; });
  const done = githubSetup(p.dir, { name, input, output, env });
  input.end(lines.map((l) => `${l}\n`).join(""));
  return { code: await done, said };
}
const made = (hub) => hub.calls().filter((c) => c[0] === "repo" && c[1] === "create");
const ruleFor = (hub, name, branch) => hub.puts().filter((x) => x.url === `repos/${name}/branches/${branch}/protection`).map((x) => x.body);
const BLOCKS = { required_status_checks: null, enforce_admins: false, required_pull_request_reviews: null, restrictions: null, allow_force_pushes: false, allow_deletions: false };
const REQUIRES = (...checks) => ({ ...BLOCKS, enforce_admins: true, required_pull_request_reviews: { required_approving_review_count: 0 }, required_status_checks: checks.length ? { strict: false, contexts: checks } : null });
const untouched = (hub) => { assert.deepEqual(made(hub), []); assert.deepEqual(hub.puts(), []); assert.equal(hub.head("octo/shop", "main"), ""); };
const PICK = /Pick a number/g;

// ---------- one-command-publishes ----------

test("one-command-publishes: private and public are made as picked, with one question and main's rule, in ko, en and zh", needsGitleaks, async () => {
  for (const lang of LANGS) for (const [pick, flag] of [["1", "--private"], ["2", "--public"]]) {
    const hub = fakeGithub();
    const p = project({ lang });
    const { code, said } = await run(p, [pick]);
    assert.equal(code, 0, said);
    assert.deepEqual(made(hub).map((c) => c.slice(2)), [["octo/shop", flag, "--source", ".", "--remote", "origin"]]);
    assert.equal(hub.head("octo/shop", "main"), p.head("main"));
    assert.deepEqual(ruleFor(hub, "octo/shop", "main"), [BLOCKS]);
    const { TEXT } = await import("../lib/auto/text.mjs");
    const t = TEXT[lang].config.github;
    assert.equal(said.split(t.pick).length, 2, `one question: ${said}`);
    assert.ok(said.indexOf("octo/shop") < said.indexOf(t.pick), "the name is there before the answer");
    assert.ok(said.includes("https://github.com/octo/shop"), said);
    assert.match(said, /scripts\/pmx-config auto/);
    assert.doesNotMatch(said, /undefined|\[object/);
    if (lang !== "ko") assert.doesNotMatch(said, /[가-힣]/);
  }
});

test("one-command-publishes: a project that merges into dev gets both branches and both rules", needsGitleaks, async () => {
  const hub = fakeGithub();
  const p = project({ git: TEAM });
  p.g("switch", "-q", "dev");
  p.put("app.txt", "more\n");
  p.commit("more");
  const { code, said } = await run(p, ["1"]);
  assert.equal(code, 0, said);
  for (const b of ["main", "dev"]) {
    assert.equal(hub.head("octo/shop", b), p.head(b), b);
    assert.deepEqual(ruleFor(hub, "octo/shop", b), [REQUIRES(VERIFY, SECRETS)], b);
  }
  assert.doesNotMatch(said, /scripts\/pmx-config auto/, "it cannot be picked in a project that merges into dev");
});

test("one-command-publishes: Enter is private, another answer is asked again, and the end of the input makes nothing", needsGitleaks, async () => {
  const hub = fakeGithub();
  const { said } = await run(project(), ["yes", ""]);
  assert.equal(said.match(PICK).length, 2, said);
  assert.equal(hub.read().repos["octo/shop"].visibility, "PRIVATE");
  const none = fakeGithub();
  const p = project();
  const ended = await run(p, []);
  assert.match(ended.said, /Nothing was made/);
  assert.notEqual(ended.code, 0);
  untouched(none);
  assert.equal(p.g("remote"), "");
});

test("one-command-publishes: owner/name after the command is the repository it makes", needsGitleaks, async () => {
  const hub = fakeGithub();
  const p = project();
  const { code, said } = await run(p, ["1"], { name: "acme/store" });
  assert.equal(code, 0, said);
  assert.equal(hub.head("acme/store", "main"), p.head("main"));
  assert.deepEqual(Object.keys(hub.read().repos), ["acme/store"]);
});

test("one-command-publishes: in a person's terminal, only what is committed goes up, and with autoMerge on the readiness check is next", needsGitleaks, () => {
  const hub = fakeGithub();
  const p = project({ git: { ...PR, autoMerge: true } });
  p.put("draft.txt", "not committed\n");
  const r = inOwnTerminal(command, ["github"], [["Pick a number", "\r"]], { cwd: p.dir });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(hub.head("octo/shop", "main"), p.head("main"));
  assert.deepEqual(ruleFor(hub, "octo/shop", "main"), [REQUIRES(VERIFY, SECRETS)]);
  assert.match(p.g("status", "--porcelain"), /draft\.txt/);
  assert.equal(p.g("rev-parse", "--abbrev-ref", "main@{upstream}"), "origin/main");
  assert.match(r.stdout, /scripts\/pmx-auto check/);
});

// ---------- rule-for-a-project-on-github ----------

function onGithub(options = {}, repoState = {}) {
  const hub = fakeGithub(options.state);
  hub.addRepo("octo/shop", repoState);
  const p = project({ origin: SHOP, ...options });
  p.pushed(...(options.branches ?? (options.git?.mergeInto === "dev" ? ["main", "dev"] : ["main"])));
  return { hub, p };
}

test("rule-for-a-project-on-github: only the rule is set; nothing is asked, and commits that are only here stay here", async () => {
  const { hub, p } = onGithub();
  const there = p.head("main");
  p.put("app.txt", "only here\n");
  p.commit("only here");
  const { code, said } = await run(p);
  assert.equal(code, 0, said);
  assert.deepEqual(made(hub), []);
  assert.equal(hub.head("octo/shop", "main"), there);
  assert.deepEqual(ruleFor(hub, "octo/shop", "main"), [BLOCKS]);
  assert.doesNotMatch(said, /Pick a number|y\/N/);
});

test("rule-for-a-project-on-github: with needPR a pull request is required, and of the two checks only those in its CI", async () => {
  for (const [jobs, checks] of [[[VERIFY, SECRETS, "Lint"], [VERIFY, SECRETS]], [[SECRETS], [SECRETS]], [["Lint"], []]]) {
    const { hub, p } = onGithub({ git: PR, jobs });
    const { code, said } = await run(p);
    assert.equal(code, 0, said);
    assert.deepEqual(ruleFor(hub, "octo/shop", "main"), [REQUIRES(...checks)], jobs.join());
    if (!checks.length) assert.match(said, /no check is required/i, said);
  }
});

test("rule-for-a-project-on-github: the settings and CI on GitHub decide, not those of this folder", async () => {
  const { hub, p } = onGithub({ git: FAST });
  p.settings(PR);
  p.commit("only here");
  const { said } = await run(p);
  assert.deepEqual(ruleFor(hub, "octo/shop", "main"), [BLOCKS], said);
  const other = onGithub({ git: PR, jobs: [SECRETS] });
  other.p.put(".github/workflows/ci.yml", `jobs:\n  a:\n    name: ${VERIFY}\n`);
  other.p.commit("only here");
  await run(other.p);
  assert.deepEqual(ruleFor(other.hub, "octo/shop", "main"), [REQUIRES(SECRETS)]);
});

test("rule-for-a-project-on-github: a project that merges into dev gets the rule there too, or is told that dev is missing", async () => {
  const both = onGithub({ git: { ...TEAM, needPR: false } });
  await run(both.p);
  assert.deepEqual(ruleFor(both.hub, "octo/shop", "main"), [REQUIRES(VERIFY, SECRETS)]);
  assert.deepEqual(ruleFor(both.hub, "octo/shop", "dev"), [BLOCKS]);
  const { hub, p } = onGithub({ git: TEAM, branches: ["main"] });
  const { code, said } = await run(p);
  assert.equal(code, 0, said);
  assert.match(said, /dev is not on GitHub/);
  assert.equal(hub.head("octo/shop", "dev"), "");
  assert.equal(hub.puts().length, 1);
});

test("rule-for-a-project-on-github: the commands shown for a missing dev work as they are, with a dev here or without one", needsGitleaks, async () => {
  for (const isHere of [true, false]) {
    const { hub, p } = onGithub({ git: TEAM, branches: ["main"] });
    if (!isHere) p.g("branch", "-D", "dev");
    const { said } = await run(p);
    const shown = said.split("dev is not on GitHub")[1].split("\n").filter((l) => l.startsWith("  ") && !l.includes("pmx-config")).join("\n");
    const r = spawnSync("bash", ["-e", "-c", shown], { cwd: p.dir, encoding: "utf8" });
    assert.equal(r.status, 0, `${shown}\n${r.stderr}`);
    assert.equal(hub.head("octo/shop", "dev"), p.head("dev"));
    const again = await run(p);
    assert.equal(again.code, 0, again.said);
    assert.deepEqual(ruleFor(hub, "octo/shop", "dev"), [REQUIRES(VERIFY, SECRETS)]);
  }
});

test("rule-for-a-project-on-github: without the settings on GitHub's main it stops, since nothing says what the rule is", async () => {
  const { hub, p } = onGithub();
  p.g("rm", "-q", "workflow.config.json");
  p.g("commit", "-qm", "before pmaster");
  p.pushed("main");
  p.g("reset", "-q", "--hard", "HEAD~1");
  const { code, said } = await run(p);
  assert.equal(code, 1, said);
  assert.match(said, /no workflow\.config\.json on main/);
  assert.deepEqual(hub.puts(), []);
});

// ---------- your-rule-stays ----------

const off = { enabled: false };
const ONLY_BLOCKS = { url: "x", enforce_admins: { url: "x", ...off }, required_linear_history: off, allow_force_pushes: off, allow_deletions: off };

test("your-rule-stays: a rule of a person's own is not changed, and what is missing is told", async () => {
  const reviews = { required_pull_request_reviews: { required_approving_review_count: 1 } };
  const withChecks = (required) => ({ rules: { main: { ...ONLY_BLOCKS, ...reviews, required_status_checks: required } } });
  const ruleset = (...names) => [{ type: "pull_request" }, { type: "required_status_checks", parameters: { required_status_checks: names.map((context) => ({ context })) } }];
  for (const [what, more, missing] of [
    ["a pull request rule", { rules: { main: { ...ONLY_BLOCKS, ...reviews } } }, /does not ask for[^\n]*checks/],
    ["all that is needed", withChecks({ contexts: [VERIFY, SECRETS] }), null],
    ["all that is needed, in the newer form", withChecks({ checks: [{ context: VERIFY }, { context: SECRETS }] }), null],
    ["all that is needed, in a ruleset", { rulesets: { main: ruleset(VERIFY, SECRETS) } }, null],
    ["one of the two checks", withChecks({ contexts: [VERIFY] }), /does not ask for[^\n]*\(Scan secrets\)/],
    ["one of the two checks, in a ruleset", { rulesets: { main: ruleset(SECRETS) } }, /does not ask for[^\n]*\(Verify \(scripts\/verify\)\)/],
    ["another demand", { rules: { main: { ...ONLY_BLOCKS, required_linear_history: { enabled: true } } } }, /does not ask for[^\n]*pull request/],
    ["allowed force pushes", { rules: { main: { ...ONLY_BLOCKS, allow_force_pushes: { enabled: true } } } }, /does not ask for[^\n]*pull request/],
    ["people who may push", { rules: { main: { ...ONLY_BLOCKS, restrictions: { users: ["octo"] } } } }, /does not ask for[^\n]*pull request/],
    ["a ruleset", { rulesets: { main: [{ type: "deletion" }] } }, /does not ask for[^\n]*pull request/],
    ["a ruleset beside our own rule", { rules: { main: ONLY_BLOCKS }, rulesets: { main: [{ type: "deletion" }] } }, /does not ask for[^\n]*pull request/],
  ]) {
    const { hub, p } = onGithub({ git: PR }, more);
    const { code, said } = await run(p);
    assert.equal(code, 0, `${what}: ${said}`);
    assert.deepEqual(hub.puts(), [], what);
    assert.match(said, /already has a rule/, what);
    if (missing) assert.match(said, missing, what);
    else assert.doesNotMatch(said, /does not ask for/, what);
  }
});

test("your-rule-stays: the rule that only blocks force pushes and deletion becomes stricter once pull requests are required", async () => {
  const { hub, p } = onGithub({ git: PR }, { rules: { main: ONLY_BLOCKS } });
  const { code, said } = await run(p);
  assert.equal(code, 0, said);
  assert.deepEqual(ruleFor(hub, "octo/shop", "main"), [REQUIRES(VERIFY, SECRETS)]);
  const fast = onGithub({ git: FAST }, { rules: { main: ONLY_BLOCKS } });
  assert.equal((await run(fast.p)).code, 0);
  assert.deepEqual(fast.hub.puts(), [], "nothing to add while pull requests are not required");
});

test("your-rule-stays: a rule that cannot be read is not changed; GitHub's words are shown and the command fails", async () => {
  const { hub, p } = onGithub({ git: PR, state: { unread: "Server Error" } });
  const { code, said } = await run(p);
  assert.equal(code, 1, said);
  assert.match(said, /Server Error/);
  assert.deepEqual(hub.puts(), []);
});

// ---------- plan-without-rules ----------

test("plan-without-rules: the limit is told before the pick, and without a rule it still ends well and says so", needsGitleaks, async () => {
  for (const noPlan of [true, "only when it is set"]) for (const lang of LANGS) {
    const hub = fakeGithub({ noPlan });
    const p = project({ lang });
    const { code, said } = await run(p, ["1"]);
    const t = (await import("../lib/auto/text.mjs")).TEXT[lang].config.github;
    assert.equal(code, 0, said);
    assert.equal(hub.head("octo/shop", "main"), p.head("main"));
    assert.ok(said.includes(t.planLimit) && said.indexOf(t.planLimit) < said.indexOf(t.pick), said);
    assert.ok(said.includes(t.rule.plan("main")), said);
  }
});

// ---------- no-secret-goes-up ----------

function withOldSecret(p, branch = "main") {
  const at = p.g("branch", "--show-current");
  p.g("switch", "-q", branch);
  p.put("settings.txt", SECRET);
  p.commit("settings");
  p.put("settings.txt", "none\n");
  p.commit("take it out");
  p.g("switch", "-q", at);
}

test("no-secret-goes-up: a secret value in an old commit of main or dev stops it before a repository is made", needsGitleaks, async () => {
  for (const [git, branch] of [[FAST, "main"], [TEAM, "dev"]]) {
    const hub = fakeGithub();
    const p = project({ git });
    withOldSecret(p, branch);
    const { code, said } = await run(p, ["1"]);
    assert.equal(code, 1, said);
    assert.match(said, /Secret found/);
    assert.doesNotMatch(said, PICK, "it is not even asked");
    assert.ok(!said.includes(SECRET.slice(11, -2)), "the value is not shown");
    untouched(hub);
    assert.equal(p.g("remote"), "");
  }
});

test("no-secret-goes-up: an origin that is there and empty stays empty", needsGitleaks, async () => {
  const hub = fakeGithub();
  hub.addRepo("octo/shop");
  const p = project({ origin: SHOP });
  withOldSecret(p);
  const { code, said } = await run(p, ["y"]);
  assert.equal(code, 1, said);
  assert.match(said, /Secret found/);
  untouched(hub);
});

test("no-secret-goes-up: without the scanner, or with a git too old for a whole scan, nothing is made", async () => {
  const before = process.env.PATH;
  const real = (name) => spawnSync("sh", ["-c", `command -v ${name}`], { encoding: "utf8" }).stdout.trim();
  const few = tempDir("few-programs-");
  for (const name of ["node", "git", "bash", "env", "dirname", "mktemp", "rm", "sed", "cat", "grep"]) symlinkSync(real(name), path.join(few, name));
  const old = tempDir("old-git-");
  writeFileSync(path.join(old, "git"), `#!/bin/bash\ncase "$1" in --attr-source=*) echo "unknown option: $1" >&2; exit 129 ;; esac\nexec '${real("git")}' "$@"\n`);
  chmodSync(path.join(old, "git"), 0o755);
  try {
    for (const [PATH, why] of [[`${programs}:${few}`, /gitleaks not found/], [`${programs}:${old}:${before}`, /git 2\.41/]]) {
      const hub = fakeGithub();
      const p = project();
      process.env.PATH = PATH;
      const { code, said } = await run(p, ["1"]);
      process.env.PATH = before;
      assert.equal(code, 1, said);
      assert.match(said, why);
      untouched(hub);
    }
  } finally {
    process.env.PATH = before;
  }
});

// A listed .env file, which the scan leaves out by the project's own setting, and one that was committed by mistake and
// taken out again, with a password that no scan knows.
function withEnvFiles(options) {
  const p = project({ more: { committedEnvFiles: [".env.dev", ".env.never"] }, ...options });
  p.put(".env.dev", SECRET);
  p.put("api/.env", "DB_PASSWORD=hunter2horse\n");
  p.put("api/.env.example", "DB_PASSWORD=\n");
  p.commit("settings");
  p.g("rm", "-q", "api/.env");
  p.g("commit", "-qm", "take it out");
  return p;
}
const ON_PURPOSE = /on purpose go up too, and the secret scan does not look at them: \.env\.dev\n/;
const BY_MISTAKE = /not listed[^\n]*: api\/\.env\n/;

test("no-secret-goes-up: every .env file in the commits and the emails that would be public are shown before the pick, and nothing goes up without one", needsGitleaks, async () => {
  const hub = fakeGithub();
  const { said } = await run(withEnvFiles(), []);
  for (const shown of [ON_PURPOSE, BY_MISTAKE, /me@example\.com/]) assert.ok(shown.test(said) && said.search(shown) < said.search(PICK), `${shown}: ${said}`);
  untouched(hub);
});

test("no-secret-goes-up: an empty origin shows the same before anything goes up, and the emails only where others can read them", needsGitleaks, async () => {
  for (const visibility of ["PUBLIC", "PRIVATE"]) {
    const hub = fakeGithub();
    hub.addRepo("octo/shop", { visibility });
    const { said } = await run(withEnvFiles({ origin: SHOP }), []);
    const next = visibility === "PUBLIC" ? "y/N" : "Uploaded main";
    for (const shown of [ON_PURPOSE, BY_MISTAKE]) assert.ok(shown.test(said) && said.search(shown) < said.indexOf(next), `${visibility}: ${said}`);
    assert.equal(said.includes("me@example.com"), visibility === "PUBLIC", said);
  }
});

test("no-secret-goes-up: a .env file that only a merge commit added is named too", needsGitleaks, async () => {
  fakeGithub();
  const p = project();
  p.g("switch", "-qc", "side");
  p.put("side.txt", "side\n");
  p.commit("side");
  p.g("switch", "-q", "main");
  p.put("main.txt", "main\n");
  p.commit("main");
  p.g("merge", "-q", "--no-commit", "side");
  p.put("api/.env", "DB_PASSWORD=hunter2horse\n");
  p.commit("merge");
  p.g("rm", "-q", "api/.env");
  p.g("commit", "-qm", "take it out");
  assert.match((await run(p, [])).said, BY_MISTAKE);
});

test("no-secret-goes-up: what is committed while the question is open stays here, since nothing scanned it", needsGitleaks, async () => {
  const { setUpGithub } = await import("../lib/github-setup.mjs");
  const { TEXT } = await import("../lib/auto/text.mjs");
  const hub = fakeGithub();
  const p = project();
  const scanned = p.head("main");
  const ask = async () => { p.put("settings.txt", SECRET); p.commit("meanwhile"); return "1"; };
  assert.equal(await setUpGithub(p.dir, { t: TEXT.en.config.github, env: {}, say: () => {}, openQuestion: () => ({ ask, close: () => {} }) }), 0);
  assert.notEqual(p.head("main"), scanned);
  assert.equal(hub.head("octo/shop", "main"), scanned);
});

// ---------- goes-on-after-a-failure ----------

test("goes-on-after-a-failure: a repository that was made is told, also when git cannot reach it, and never that nothing was changed", needsGitleaks, async () => {
  const hub = fakeGithub();
  const p = project();
  writeFileSync(hub.noKey, "");
  const first = await run(p, ["1"]);
  assert.equal(first.code, 1, first.said);
  assert.match(first.said, /✔ Repository made: octo\/shop \(private\) https:\/\/github\.com\/octo\/shop/);
  assert.match(first.said, /Permission denied/);
  assert.doesNotMatch(first.said, /Nothing was/);
  const nothingYet = await run(p);
  assert.match(nothingYet.said, /Permission denied[^\n]*Nothing was changed/);
  rmSync(hub.noKey);
  assert.equal((await run(p)).code, 0);
  assert.equal(made(hub).length, 1);
});

test("goes-on-after-a-failure: when GitHub refuses dev, main does not go up alone, and the same command uploads both later", needsGitleaks, async () => {
  const hub = fakeGithub();
  hub.addRepo("octo/shop");
  hub.refuseBranch("octo/shop", "dev");
  const p = project({ git: TEAM, origin: SHOP });
  const { code, said } = await run(p);
  assert.equal(code, 1, said);
  assert.ok(said.indexOf("Uploading") >= 0 && said.indexOf("Uploading") < said.indexOf("Could not upload"), said);
  for (const b of ["main", "dev"]) assert.equal(hub.head("octo/shop", b), "", b);
  hub.refuseBranch("octo/shop", "nothing");
  assert.equal((await run(p)).code, 0);
  for (const b of ["main", "dev"]) assert.equal(hub.head("octo/shop", b), p.head(b), b);
});

test("goes-on-after-a-failure: after a failed upload the same command does not make a repository again, and finishes", needsGitleaks, async () => {
  const hub = fakeGithub();
  const p = project();
  writeFileSync(hub.pushFails, "");
  const first = await run(p, ["1"]);
  assert.equal(first.code, 1, first.said);
  assert.match(first.said, /the connection was cut/);
  assert.match(first.said, /✔[^\n]*octo\/shop/, "says what was done");
  assert.match(first.said, /same command[^\n]*\n +scripts\/pmx-config github/);
  assert.deepEqual(hub.puts(), []);
  rmSync(hub.pushFails);
  const again = await run(p);
  assert.equal(again.code, 0, again.said);
  assert.equal(made(hub).length, 1);
  assert.equal(hub.head("octo/shop", "main"), p.head("main"));
  assert.deepEqual(ruleFor(hub, "octo/shop", "main"), [BLOCKS]);
});

test("goes-on-after-a-failure: after a refused rule the same command only sets the rule", needsGitleaks, async () => {
  const hub = fakeGithub({ refused: "Resource not accessible by personal access token" });
  const p = project();
  const first = await run(p, ["1"]);
  assert.equal(first.code, 1, first.said);
  assert.match(first.said, /Resource not accessible/);
  assert.equal(hub.head("octo/shop", "main"), p.head("main"));
  hub.change({ refused: null });
  const again = await run(p);
  assert.equal(again.code, 0, again.said);
  assert.deepEqual(ruleFor(hub, "octo/shop", "main"), [BLOCKS]);
});

test("goes-on-after-a-failure: an empty origin that is public or somebody else's is asked about, and Enter uploads nothing", needsGitleaks, async () => {
  for (const [name, visibility] of [["octo/shop", "PUBLIC"], ["acme/shop", "PRIVATE"], ["acme/shop", "INTERNAL"]]) {
    const hub = fakeGithub();
    hub.addRepo(name, { visibility });
    const p = project({ origin: `git@github.com:${name}.git` });
    for (const lines of [[""], [], ["n"]]) {
      const { code, said } = await run(p, lines);
      assert.equal(code, 1, said);
      assert.ok(said.includes(`${name} (${visibility.toLowerCase()})`), said);
      assert.match(said, /y\/N/);
      assert.equal(hub.head(name, "main"), "");
    }
    assert.equal((await run(p, ["y"])).code, 0);
    assert.equal(hub.head(name, "main"), p.head("main"));
  }
});

test("goes-on-after-a-failure: a taken name, or an origin that is not the one meant, uploads nothing and says why", needsGitleaks, async () => {
  const taken = fakeGithub();
  taken.addRepo("octo/shop");
  const p = project();
  const { code, said } = await run(p, ["1"]);
  assert.equal(code, 1, said);
  assert.match(said, /Name already exists/);
  assert.match(said, /git remote add origin \S*octo\/shop/);
  assert.match(said, /scripts\/pmx-config github owner\/name/);
  assert.equal(taken.head("octo/shop", "main"), "");

  for (const [origin, why, options, setUp] of [
    [SHOP, /no main/, {}, (q) => q.g("push", "-q", "--no-verify", "origin", "main:refs/heads/work")],
    ["git@gitlab.com:octo/shop.git", /not a repository on github\.com/],
    [path.join(tempDir("elsewhere-"), "x.git"), /not a repository on github\.com/],
    ["git@github.com:octo/gone.git", /Could not resolve/],
    [SHOP, /already octo\/shop/, { name: "acme/store" }],
    [SHOP, /would push[^\n]*evil\/shop/, {}, (q) => q.g("remote", "set-url", "--push", "origin", "git@github.com:evil/shop.git")],
    [SHOP, /would push[^\n]*evil\.example/, {}, (q) => q.g("remote", "set-url", "--add", "--push", "origin", "git@evil.example:octo/shop.git")],
    [SHOP, /would push[^\n]*evil\.example/, {}, (q) => q.g("config", "url.git@evil.example:.pushInsteadOf", "git@github.com:")],
  ]) {
    const hub = fakeGithub();
    hub.addRepo("octo/shop");
    const q = project({ origin });
    setUp?.(q);
    const r = await run(q, ["y"], options);
    assert.equal(r.code, 1, r.said);
    assert.match(r.said, why, origin);
    untouched(hub);
  }
});

test("goes-on-after-a-failure: a login or token in origin's address is not shown", async () => {
  fakeGithub();
  const { said } = await run(project({ origin: "https://octo:hush-hush@gitlab.com/octo/shop.git" }));
  assert.match(said, /gitlab\.com\/octo\/shop/);
  assert.doesNotMatch(said, /hush/);
});

test("goes-on-after-a-failure: an origin through a name in the ssh config, or in other letters, is the same repository", needsGitleaks, async () => {
  for (const origin of ["hub:octo/shop.git", "ssh://git@github.com/Octo/Shop"]) {
    const hub = fakeGithub();
    hub.addRepo("octo/shop");
    const p = project({ origin });
    if (origin.includes("Octo")) symlinkSync(path.join(process.env.FAKE, "repos", "octo", "shop.git"), path.join(process.env.FAKE, "repos", "octo", "Shop"));
    const { said } = await run(p);
    assert.doesNotMatch(said, /not a repository|would push/, said);
  }
});

test("goes-on-after-a-failure: no login, no workflow permission or no main stops it first, with the command to type", needsGitleaks, async () => {
  for (const [state, setUp, commandToType] of [
    [{ loggedOut: true }, null, "gh auth login"],
    [{ scopes: "'gist', 'repo'" }, null, "gh auth refresh -h github.com -s workflow"],
    [{}, (p) => p.g("branch", "-m", "main", "master"), "git branch -m master main"],
    [{}, (p) => p.g("branch", "-m", "main", "work"), "git branch main"],
  ]) {
    const hub = fakeGithub(state);
    const p = project();
    setUp?.(p);
    const { code, said } = await run(p, ["1"]);
    assert.equal(code, 1, said);
    assert.ok(said.includes(commandToType), said);
    untouched(hub);
  }
});

test("goes-on-after-a-failure: only the login in use counts: an expired other account is no reason to stop, and a token without scopes is tried", needsGitleaks, async () => {
  for (const state of [{ otherAccount: true }, { scopes: null }]) {
    const hub = fakeGithub(state);
    const p = project();
    const { code, said } = await run(p, ["1"]);
    assert.equal(code, 0, said);
    assert.equal(hub.head("octo/shop", "main"), p.head("main"));
  }
});

test("goes-on-after-a-failure: a folder name that GitHub would change is not used; the name has to be given", needsGitleaks, async () => {
  const hub = fakeGithub();
  const p = project();
  const dir = path.join(path.dirname(p.dir), "가게");
  spawnSync("mv", [p.dir, dir]);
  const { code, said } = await run({ dir }, ["1"]);
  assert.equal(code, 1, said);
  assert.match(said, /scripts\/pmx-config github octo\//);
  untouched(hub);
  assert.equal((await run({ dir }, ["1"], { name: "just-a-name" })).code, 1);
  untouched(hub);
});

// ---------- only-a-person-publishes ----------

test("only-a-person-publishes: refused inside Claude Code also with a terminal, and without a terminal; GitHub is asked nothing", () => {
  const hub = fakeGithub();
  const p = project();
  for (const args of [["github"], ["github", "acme/store"]]) {
    const inside = inOwnTerminal(command, args, [], { cwd: p.dir, env: { CLAUDECODE: "1" } });
    assert.equal(inside.status, 2, inside.stdout + inside.stderr);
    assert.match(inside.stdout, /only a person[^\n]*GitHub[^\n]*outside Claude Code/);
    const piped = spawnSync(command, args, { cwd: p.dir, encoding: "utf8", input: "1\n", env: outsideClaude() });
    assert.equal(piped.status, 2, piped.stderr);
    assert.match(piped.stderr, /in a terminal\. Nothing was changed/);
  }
  assert.deepEqual(hub.calls(), []);
});

test("only-a-person-publishes: the older first push of pmx-init is refused inside Claude Code before it makes anything", () => {
  const hub = fakeGithub();
  const dir = tempDir("github-setup-older-");
  const answers = path.join(dir, "answers.json");
  cpSync(path.join(repo, "scripts", "test", "fixtures", "pmx-init", "default.answers.json"), answers);
  const r = spawnSync(path.join(repo, "scripts", "pmx-init"), ["--answers", answers, "--out", path.join(dir, "shop"), "--github", "octo/shop", "--yes"], { encoding: "utf8", env: { ...process.env, CLAUDECODE: "1" } });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /a person[^\n]*scripts\/pmx-config github/);
  assert.equal(existsSync(path.join(dir, "shop")), false);
  assert.deepEqual(hub.calls(), []);
});

test("only-a-person-publishes: the function behind the command is refused too", async () => {
  const hub = fakeGithub();
  await assert.rejects(run(project(), ["1"], { env: { CLAUDECODE: "1" } }), /only a person/);
  assert.deepEqual(hub.calls(), []);
});

function guard(p, tool_name, tool_input) {
  const r = spawnSync("node", [path.join(repo, "scripts", "lib", "guard.mjs")], {
    input: JSON.stringify({ tool_name, tool_input, cwd: p.dir }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: p.dir, PMX_AUTO_RUN: "" },
  });
  return { status: r.status, why: r.stderr };
}

test("only-a-person-publishes: the guard keeps the AI from the command, here and in another window, and lets texts about it pass", () => {
  const p = project({ git: PR });
  for (const c of [
    "scripts/pmx-config github", "scripts/pmx-config github acme/store", "bash scripts/pmx-config github", "node scripts/lib/pmx-config.mjs github",
    "script -q /dev/null scripts/pmx-config github", "tmux send-keys -t x 'scripts/pmx-config github' Enter", "tmux send-keys -t x scripts/pmx-config Space github Enter",
    "tmux new-window 'scripts/pmx-config github acme/store'", "osascript -e 'tell app \"Terminal\" to do script \"scripts/pmx-config github\"'",
  ]) {
    const { status, why } = guard(p, "Bash", { command: c });
    assert.equal(status, 2, c);
    assert.match(why, /pmx-config github|person/, c);
  }
  for (const c of ["echo 'run scripts/pmx-config github'", "grep -rn 'scripts/pmx-config github' docs", "git log --grep 'pmx-config github'", "tmux new-window 'less scripts/pmx-config'"]) {
    assert.equal(guard(p, "Bash", { command: c }).status, 0, c);
  }
});

test("only-a-person-publishes: the guard refuses to make, publish or delete a repository, also with git.autoPush on", () => {
  const p = project({ git: PR });
  for (const c of [
    "gh repo create", "gh repo create octo/shop --public --source . --push", "gh repo new shop --private", "gh repo delete octo/shop --yes",
    "gh repo edit octo/shop --visibility public --accept-visibility-change-consequences", "gh repo edit --visibility=public",
    "gh -R octo/shop repo edit --visibility public", "bash -c 'gh repo create x --public'",
    "gh api user/repos -f name=shop", "gh api -X POST /user/repos --input body.json", "gh api orgs/acme/repos -f name=shop", "gh api -X POST repos/octo/base/generate -f name=shop",
    "gh api -X DELETE repos/octo/shop", "gh api -X PATCH repos/octo/shop -f visibility=public", "gh api -X PATCH repos/octo/shop -F private=false", "gh api --method=PATCH /repos/octo/shop --input body.json",
    "gh api graphql -f query='mutation { createRepository(input: {name: \"x\", visibility: PUBLIC}) { repository { id } } }'",
    "gh api graphql -f query='mutation { cloneTemplateRepository(input: {}) { repository { id } } }'",
    "gh api https://api.github.com/user/repos -f name=shop", "gh -Rocto/shop repo delete --yes",
    // The word graphql in a name or a description makes it no GraphQL call.
    "gh api user/repos -f name=shop -f description='a graphql server'", "gh api user/repos -f name=graphql", "gh api orgs/acme/repos -f name=graphql-api -F private=false",
    "gh api -X DELETE repos/octo/graphql-server", "gh api -X PATCH repos/octo/graphql-api -f visibility=public",
    // Every way gh reads a field and a method.
    ...["--field=visibility=public", "--raw-field=visibility=public", "--field=private=false", "-f=visibility=public", "-F=private=false", "--field visibility=public", "-fvisibility=public", "-if visibility=public", "--input=body.json"].map((f) => `gh api -X PATCH repos/octo/shop ${f}`),
    "gh api repos/octo/shop -X=DELETE", "gh api repos/octo/shop -iXDELETE", "gh api repos/octo/shop --method delete", "gh api -H 'Accept: x' --jq .id -XDELETE repos/octo/shop", "gh api 'repos/{owner}/{repo}' -X DELETE",
    "gh api -X DELETE repositories/12345", "gh api -X PATCH repositories/12345 -f visibility=public",
    // An address that the shell fills in later and that may be a repository's own.
    ...['"repos/$REPO"', '"repos/${REPO}"', '"repos/$(gh repo view --json nameWithOwner -q .nameWithOwner)"', "repos/`cat name`", '"repos/$O/$N"', '"repos/$O/shop"', '"$URL"', '"$API/repos/$REPO"', '"$(cat url)"', '"repositories/$ID"', '"https://api.github.com/repos/$REPO"']
      .flatMap((at) => [`gh api -X DELETE ${at}`, `gh api -X PATCH ${at} -f visibility=public`, `gh api ${at} -X PATCH -F private=false`, `gh api -X PATCH ${at} --input body.json`]),
    "REPO=octo/shop; gh api -X DELETE \"repos/$REPO\"", "for r in octo/a octo/b; do gh api -X DELETE repos/$r; done", "xargs -I{} gh api -X DELETE repos/{} < list", "xargs gh api -X DELETE < list",
    "P=user/repos; gh api \"$P\" -f name=shop", "gh api \"$P\" -f name=shop -F private=false", "gh api \"orgs/$ORG/repos\" -f name=shop", "gh api \"$OWNER/repos\" -f name=shop", "gh api \"repos/$BASE/generate\" -f name=shop",
    "gh api 'user/repos#x' -f name=shop", "gh api //user//repos -f name=shop", "gh api -X POST repositories/1/generate -f name=shop", "gh repo $VERB octo/shop",
    "Q='mutation { createRepository(input: {}) { clientMutationId } }'; gh api graphql -f query=\"$Q\"", "gh api graphql -f query=\"$(cat <<'E'\nmutation { createRepository(input: {}) { clientMutationId } }\nE\n)\"",
    "V=visibility; gh api -X PATCH repos/octo/shop -f $V=public", "gh api -X $M repos/octo/shop",
    "gh api graphql -f query='mutation { deleteRepository(input: {}) { clientMutationId } }'",
  ]) {
    const { status, why } = guard(p, "Bash", { command: c });
    assert.equal(status, 2, c);
    assert.match(why, /scripts\/pmx-config github/, `${c}: ${why}`);
  }
  assert.match(guard(p, "mcp__github__create_repository", { name: "shop" }).why, /scripts\/pmx-config github/);
  for (const c of [
    "gh repo view octo/shop", "gh repo view --json visibility", "gh repo list", "gh repo clone octo/shop", "gh repo edit --description 'a shop'", "gh api user/repos", "gh api -X GET user/repos -f per_page=5",
    "gh api repos/octo/shop", "gh api -X PATCH repos/octo/shop -f description=shop", "gh api repos/octo/shop/issues -f title=x", "gh api -X DELETE repos/octo/shop/issues/comments/1",
    "gh api -X PATCH repos/octo/shop -f description=visibility=public", "gh api repos/octo/shop --jq .visibility", "gh api -X PATCH repos/octo/shop -f description=\"$D\"", "gh api repos/octo/graphql/issues -f title=x",
    "gh api -X POST repos/octo/shop/issues -f title=user/repos -f body=createRepository",
    "gh api \"repos/$REPO/issues\" -f title=x", "gh api \"repos/$REPO/issues\" --input body.json", "gh api \"$BASE/issues\" --input body.json", "gh api \"repos/$REPO/labels\" -f name=bug", "gh api \"repos/$REPO\" -X PATCH -f description=shop",
    "gh api -X PATCH \"repos/$REPO/pulls/$N\" --input body.json", "gh api -X DELETE \"repos/$REPO/issues/comments/$ID\"", "gh api -X DELETE \"repos/$(gh repo view --json nameWithOwner -q .nameWithOwner)/issues/1/labels/bug\"", "gh api -X PUT \"repos/$REPO/topics\" --input body.json",
    "gh api \"repos/$REPO\"", "gh api \"$URL\"", "gh api \"$URL\" -f body=thanks", "gh api graphql -f query=\"$Q\" -f id=1", "gh repo view $REPO", "gh repo edit $REPO --description shop",
    "gh issue create --title 'gh repo create is refused'", "gh api graphql -f query='{ repository(owner: \"o\", name: \"r\") { visibility } }'",
  ]) assert.equal(guard(p, "Bash", { command: c }).status, 0, c);
  for (const [tool, input] of [["mcp__github__search_repositories", { query: "shop" }], ["mcp__github__create_issue", { title: "x" }]]) assert.equal(guard(p, tool, input).status, 0, tool);
});

// ---------- the-command-is-told ----------

test("the-command-is-told: scripts/pmx-auto check names it without a repository, before the first push and without a rule", async () => {
  const { readiness } = await import("../lib/auto/main.mjs");
  const { TEXT } = await import("../lib/auto/text.mjs");
  for (const lang of LANGS) {
    const t = TEXT[lang].check;
    const fixOf = (p, name) => readiness(p.dir, { platform: "linux" }).find((i) => i.name === name)?.fix ?? "";
    fakeGithub();
    assert.ok(fixOf(project({ lang }), t.repo[0]).includes(COMMAND), `${lang}: no repository`);
    const hub = fakeGithub();
    hub.addRepo("octo/shop");
    const p = project({ lang, origin: SHOP });
    assert.ok(fixOf(p, t.notPushed[0]).includes(COMMAND), `${lang}: not pushed`);
    p.pushed("main");
    assert.ok(fixOf(p, t.protection("")[0]).includes(COMMAND), `${lang}: no rule`);
  }
});

test("the-command-is-told: the setup screen of a new project ends with this one command in place of a list to paste", async () => {
  const { q, ui, after } = (await import("../lib/install/screen/text.mjs")).TEXT.en;
  const home = path.join(tempDir("github-setup-home-"), "my work");
  mkdirSync(home);
  writeFileSync(path.join(home, ".gitconfig"), "[user]\n\tname = t\n\temail = t@example.com\n");
  const { order, made: answers, stuck } = await throughWizard("en");
  assert.ok(answers, stuck);
  const typed = { name: "shop", githubOwner: "octo" };
  const steps = order.flatMap((k) => (typed[k] ? [[q[k].ask, typed[k]], [typed[k], "\r"]] : [[q[k].ask, "\r"]]));
  const env = { HOME: home, XDG_CONFIG_HOME: path.join(home, ".config"), GIT_CONFIG_GLOBAL: path.join(home, ".gitconfig"), LANG: "en", LC_ALL: "en", NO_COLOR: "1" };
  fakeGithub({ login: "" });
  const r = inOwnTerminal(path.join(repo, "scripts", "pmx-init"), [], [...steps, [ui.confirm.slice(0, 20), "\r"], [after.cross.ask, "\r"]], { cwd: home, env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(existsSync(path.join(home, "shop", "workflow.config.json")));
  const shown = /cd (.*) && scripts\/pmx-config github/.exec(r.stdout)?.[1];
  assert.equal(spawnSync("sh", ["-c", `cd ${shown} && ls workflow.config.json`], { encoding: "utf8" }).status, 0, `it can be pasted: ${shown}`);
  assert.doesNotMatch(r.stdout, /gh api -X PUT|git push --no-verify/);
});

test("the-command-is-told: the texts after connecting a project, and pmx-start and pmx-adopt, name it", async () => {
  const { nextText } = await import("../lib/install/adopt.mjs");
  const next = nextText(project().dir, { frontend: "none", backend: "none", gitMode: "fast" }, "main");
  assert.ok(next.includes(COMMAND), next);
  assert.doesNotMatch(next, /gh api -X PUT/);
  for (const name of ["pmx-start", "pmx-adopt"]) {
    const skill = readFileSync(path.join(repo, ".claude", "skills", name, "SKILL.md"), "utf8");
    assert.ok(skill.includes(COMMAND), name);
    assert.doesNotMatch(skill, /--github/, `${name}: the AI does not upload a project`);
  }
});
