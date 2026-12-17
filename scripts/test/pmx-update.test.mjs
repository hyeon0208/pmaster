import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { sourceInfo } from "../lib/install/install.mjs";
import { OFFICIAL_SOURCE, latestRemote, recordedSource, updateNotice } from "../lib/update/notice.mjs";

// pmx-update (T-018). Every test builds its own pmaster "releases" in a temp git repository from this working tree
// (tags v1.1.0, v1.2.0, …) and projects connected from them; nothing reaches the network. scripts/verify in the
// releases is a stub, so a project's verify after the update is quick and decided by the release.

const repo = path.join(import.meta.dirname, "..", "..");
const GUARD = path.join(repo, "scripts", "lib", "guard.mjs");
const tmp = () => realpathSync(mkdtempSync(path.join(tmpdir(), "pmx-update-")));
const AUTO_HOME = tmp();
// The tests may run inside an autonomous session: drop its variables (T-011) and keep run records in a temp folder.
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("PMX_AUTO_") && !k.startsWith("CLAUDE_CODE_") && k !== "CLAUDE_PROJECT_DIR" && k !== "GITHUB_ACTIONS")),
  PMX_AUTO_HOME: AUTO_HOME, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t",
};
const git = (cwd, ...a) => spawnSync("git", a, { cwd, encoding: "utf8", env });
const out = (cwd, ...a) => git(cwd, ...a).stdout.trim();
const sha = (data) => createHash("sha256").update(data).digest("hex");
const read = (dir, f) => readFileSync(path.join(dir, f), "utf8");
const write = (dir, f, t, mode) => { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), t); if (mode) chmodSync(path.join(dir, f), mode); };
const state = (dir) => ({ status: out(dir, "status", "--porcelain"), branches: out(dir, "branch", "--format=%(refname:short)"), head: out(dir, "rev-parse", "HEAD") });
const STUB_OK = "#!/bin/sh\necho 'verify: VERIFIED (fixture)'\nexit 0\n";
const STUB_FAIL = "#!/bin/sh\necho 'verify: NOT VERIFIED'\necho 'fixture-check failed: rule X broke'\nexit 1\n";

function commitTag(dir, tag) {
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", tag);
  git(dir, "tag", tag);
}

// A pmaster source with v1.1.0 (this working tree, stub verify) and v1.2.0 (doctor changed, new-tool added,
// .editorconfig removed, a line in AGENTS.md and CLAUDE.md, a CHANGELOG section).
let SOURCE;
function source() {
  if (SOURCE) return SOURCE;
  const dir = path.join(tmp(), "pmaster");
  const files = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).stdout.split("\0").filter(Boolean);
  for (const f of files) {
    const from = path.join(repo, f);
    let st;
    try { st = lstatSync(from); } catch { continue; }
    if (!st.isFile()) continue;
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    copyFileSync(from, path.join(dir, f));
    chmodSync(path.join(dir, f), st.mode & 0o777);
  }
  write(dir, "scripts/verify", STUB_OK, 0o755);
  git(dir, "init", "-q", "-b", "main");
  commitTag(dir, "v1.1.0");
  write(dir, "scripts/doctor", `${read(dir, "scripts/doctor")}# fixture v1.2.0\n`);
  write(dir, "scripts/new-tool", "#!/bin/sh\necho new\n", 0o755);
  rmSync(path.join(dir, ".editorconfig"));
  write(dir, "AGENTS.md", read(dir, "AGENTS.md").replace("## Change Rules\n\n", "## Change Rules\n\n* Fixture rule from v1.2.0.\n"));
  write(dir, "CLAUDE.md", `${read(dir, "CLAUDE.md")}- Fixture line from v1.2.0.\n`);
  write(dir, "CHANGELOG.md", read(dir, "CHANGELOG.md").replace("## v1.0.0", "## v1.2.0\n\n- Fixture change for pmx-update.\n\n## v1.0.0"));
  commitTag(dir, "v1.2.0");
  SOURCE = dir;
  return dir;
}

// A copy of the source with one more release on top.
function sourceWith(tag, change) {
  const dir = path.join(tmp(), "pmaster");
  git(path.dirname(dir), "clone", "-q", source(), dir);
  git(dir, "checkout", "-q", "main");
  change(dir);
  commitTag(dir, tag);
  return dir;
}

// A checkout of the source at a tag, to run its pmx-init from.
function at(src, tag) {
  const dir = path.join(tmp(), "wt");
  git(src, "worktree", "add", "-q", "--detach", dir, tag);
  return dir;
}

const ANSWERS = { name: "shop", githubOwner: "o", docsLanguage: "en", gitMode: "fast", backend: "none", frontend: "none", design: "none", infra: "none" };

// A new project made by pmx-init at a tag. Hooks off, so the tests' own commits do not run the secret scan.
function initProject({ tag = "v1.1.0", src = source(), answers = {} } = {}) {
  const d = tmp();
  const file = path.join(d, "answers.json");
  writeFileSync(file, JSON.stringify({ ...ANSWERS, ...answers }));
  const proj = path.join(d, "shop");
  const r = spawnSync(path.join(at(src, tag), "scripts", "pmx-init"), ["--answers", file, "--out", proj], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stderr);
  git(proj, "config", "--unset", "core.hooksPath");
  return proj;
}

// An existing project connected with pmx-init --adopt --yes at a tag (staged, not committed).
function adoptProject({ tag = "v1.1.0", src = source(), extra = {} } = {}) {
  const proj = path.join(tmp(), "shop");
  const files = { "README.md": "# shop\n", "AGENTS.md": "# Shop rules\n\n- keep it small\n", "CLAUDE.md": "- claude only line\n", ".gitignore": "build/\n", "src/app.js": "export const a = 1;\n", ...extra };
  for (const [f, t] of Object.entries(files)) write(proj, f, t);
  git(proj, "init", "-q", "-b", "main");
  git(proj, "remote", "add", "origin", "https://github.com/someone/shop.git");
  git(proj, "add", "-A");
  git(proj, "commit", "-q", "-m", "base");
  const r = spawnSync(path.join(at(src, tag), "scripts", "pmx-init"), ["--adopt", proj, "--yes"], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return proj;
}

const commitAll = (dir, msg = "change") => { git(dir, "add", "-A"); git(dir, "commit", "-q", "-m", msg); };
// Commit adopt's branch and merge it into main, as a person does after adopt.
const landAdopt = (dir, msg = "chore: pmx-adopt") => { commitAll(dir, msg); git(dir, "switch", "-q", "main"); git(dir, "merge", "-q", "--ff-only", "chore/pmx-adopt"); };
const update = (proj, args, { extraEnv = {}, script = path.join(proj, "scripts", "pmx-update") } = {}) =>
  spawnSync(script, args, { cwd: proj, encoding: "utf8", env: { ...env, ...extraEnv }, timeout: 120000 });
const digestOf = (r) => {
  const m = /--yes ([0-9a-f]{12})\b/.exec(r.stdout);
  assert.ok(m, `no apply digest in the preview:\n${r.stdout}\n${r.stderr}`);
  return m[1];
};
const record = (proj) => JSON.parse(read(proj, ".pmaster/installed.json"));
// The update is written in a worktree beside the project, on its own branch; the project checkout stays as it was.
const wtOf = (proj, to = "v1.2.0") => `${proj}-pmx-update-${to}`;
const blockOf = (text, begin, end) => text.slice(text.indexOf(begin), text.indexOf(end) + end.length);
const outside = (text, begin, end) => text.slice(0, text.indexOf(begin)) + text.slice(text.indexOf(end) + end.length);

test("record-written: pmx-init and adopt leave .pmaster/installed.json with version, commit and file hashes, in git", () => {
  const init = initProject();
  const r = record(init);
  assert.equal(r.version, "v1.1.0");
  assert.equal(r.commit, out(source(), "rev-parse", "v1.1.0^{commit}"));
  assert.equal(r.files["scripts/verify"], sha(readFileSync(path.join(init, "scripts/verify"))));
  assert.equal(r.files["AGENTS.md"], sha(readFileSync(path.join(init, "AGENTS.md"))));
  assert.ok(!r.files["PLAN.md"] && !r.files["TASKS.md"] && !r.files["workflow.config.json"], "project files are not pmaster's");
  assert.equal(out(init, "ls-files", ".pmaster/installed.json"), ".pmaster/installed.json", "committed although .pmaster/ is ignored");

  const adopted = adoptProject();
  const staged = out(adopted, "diff", "--cached", "--name-only").split("\n");
  assert.ok(staged.includes(".pmaster/installed.json"), staged.join(","));
  const a = record(adopted);
  assert.equal(a.version, "v1.1.0");
  assert.equal(a.files["scripts/verify"], sha(readFileSync(path.join(adopted, "scripts/verify"))));
  const agents = read(adopted, "AGENTS.md");
  assert.equal(a.blocks["AGENTS.md"], sha(blockOf(agents, "<!-- pmaster:begin -->", "<!-- pmaster:end -->")));
  assert.ok(!a.files["AGENTS.md"], "an adopted AGENTS.md is the project's; only its block is recorded");

  // The record is committed: no token from the clone's origin, and any spelling of the official URL is the official one.
  const clone = tmp();
  git(clone, "init", "-q", "-b", "main");
  git(clone, "remote", "add", "origin", "https://someone:ghp_FAKEtoken123@github.com/someone/pmaster-fork.git/");
  assert.equal(sourceInfo(clone).source, "https://github.com/someone/pmaster-fork.git");
  git(clone, "remote", "set-url", "origin", "https://x-access-token:abc@GitHub.com/hyeon0208/pmaster");
  assert.equal(sourceInfo(clone).source, OFFICIAL_SOURCE);
  assert.equal(recordedSource("https://github.com/hyeon0208/PMaster/"), OFFICIAL_SOURCE);
  assert.equal(recordedSource("https://u:p@example.com/a/b.git?x=1#y"), "https://example.com/a/b.git");
  assert.equal(recordedSource("/srv/pmaster"), null, "a local path is never recorded");
});

test("preview-apply: the preview lists changes and changes nothing; --yes with its digest applies on a new branch", () => {
  const proj = initProject();
  const before = state(proj);
  const p = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  assert.equal(p.status, 0, p.stdout + p.stderr);
  assert.match(p.stdout, /v1\.1\.0 .*-> v1\.2\.0/);
  assert.match(p.stdout, /^\s*replace scripts\/doctor$/m);
  assert.match(p.stdout, /^\s*add scripts\/new-tool$/m);
  assert.match(p.stdout, /^\s*delete \.editorconfig$/m);
  assert.match(p.stdout, /Fixture change for pmx-update/);
  assert.deepEqual(state(proj), before, "the preview writes nothing");

  // From another branch the update is refused: its branch would carry that branch's unmerged work into main.
  git(proj, "switch", "-q", "-c", "feat/x");
  const other = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  assert.notEqual(other.status, 0);
  assert.match(other.stderr, /switch to main/);
  git(proj, "switch", "-q", "main");
  git(proj, "branch", "-q", "-D", "feat/x");

  const bad = update(proj, ["--source", source(), "--to", "v1.2.0", "--yes", "000000000000"]);
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr + bad.stdout, /digest/);
  assert.deepEqual(state(proj), before, "a wrong digest writes nothing");

  const r = update(proj, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual({ ...state(proj), branches: undefined }, { ...before, branches: undefined }, "the person's checkout (and its hooks) stays as it was");
  assert.equal(out(proj, "branch", "--show-current"), "main");
  const wt = wtOf(proj);
  assert.equal(out(wt, "branch", "--show-current"), "chore/pmx-update-v1.2.0");
  assert.equal(out(wt, "rev-parse", "HEAD"), before.head, "cut from the merge target");
  assert.match(read(wt, "scripts/doctor"), /# fixture v1\.2\.0\n$/);
  assert.equal(read(wt, "scripts/new-tool"), "#!/bin/sh\necho new\n");
  assert.ok(lstatSync(path.join(wt, "scripts/new-tool")).mode & 0o100, "executable");
  assert.ok(!existsSync(path.join(wt, ".editorconfig")));
  assert.match(read(wt, "AGENTS.md"), /Fixture rule from v1\.2\.0/);
  assert.equal(record(wt).version, "v1.2.0");
  assert.equal(record(wt).source, "https://github.com/hyeon0208/pmaster.git", "a local --source is not written into the committed record");
  assert.equal(record(wt).files["scripts/doctor"], sha(readFileSync(path.join(wt, "scripts/doctor"))));
  const changed = out(wt, "status", "--porcelain").split("\n").map((l) => l.slice(3));
  assert.ok(changed.includes(".pmaster/installed.json") && changed.includes("scripts/new-tool"), changed.join(","));
  assert.ok(!changed.some((l) => l.startsWith("PLAN.md") || l.startsWith("TASKS.md") || l.startsWith("product/PRODUCT.md")), "project files untouched");
});

test("modified-kept: a pmaster file the project changed is kept by default; --choose new or merge", () => {
  const proj = initProject();
  write(proj, "scripts/doctor", `${read(proj, "scripts/doctor")}# project line\n`);
  commitAll(proj);
  const mine = read(proj, "scripts/doctor");
  const p = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  assert.equal(p.status, 0, p.stderr);
  assert.match(p.stdout, /^\s*choose scripts\/doctor\b.*keep/m);
  const diff = update(proj, ["--source", source(), "--to", "v1.2.0", "--diff", "scripts/doctor"]);
  assert.match(diff.stdout, /^-# project line$/m, "the two sides of the file are shown");
  assert.match(diff.stdout, /^\+# fixture v1\.2\.0$/m);
  const r = update(proj, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(read(wtOf(proj), "scripts/doctor"), mine, "kept");
  assert.equal(record(wtOf(proj)).files["scripts/doctor"], sha(read(source(), "scripts/doctor")), "the record holds pmaster's new hash, so the file still counts as changed by the project");

  const merged = initProject();
  write(merged, "scripts/doctor", `# project head line\n${read(merged, "scripts/doctor")}`);
  commitAll(merged);
  const pm = update(merged, ["--source", source(), "--to", "v1.2.0", "--choose", "scripts/doctor=merge"]);
  const rm = update(merged, ["--source", source(), "--to", "v1.2.0", "--choose", "scripts/doctor=merge", "--yes", digestOf(pm)]);
  assert.equal(rm.status, 0, rm.stdout + rm.stderr);
  const m = read(wtOf(merged), "scripts/doctor");
  assert.match(m, /^# project head line\n/);
  assert.match(m, /# fixture v1\.2\.0\n$/);

  const fresh = initProject();
  write(fresh, "scripts/doctor", `${read(fresh, "scripts/doctor")}# project line\n`);
  commitAll(fresh);
  const pn = update(fresh, ["--source", source(), "--to", "v1.2.0", "--choose", "scripts/doctor=new"]);
  const rn = update(fresh, ["--source", source(), "--to", "v1.2.0", "--choose", "scripts/doctor=new", "--yes", digestOf(pn)]);
  assert.equal(rn.status, 0, rn.stdout + rn.stderr);
  assert.equal(read(wtOf(fresh), "scripts/doctor"), read(source(), "scripts/doctor"));
});

test("config-merged: existing values stay, missing keys get defaults, old git keys move to the git block", () => {
  const proj = initProject();
  const cfg = JSON.parse(read(proj, "workflow.config.json"));
  delete cfg.git;
  delete cfg.crossReview;
  cfg.maxIterations = 7;
  cfg.branchStrategy = "gitflow";
  write(proj, "workflow.config.json", `${JSON.stringify(cfg, null, 2)}\n`);
  commitAll(proj);
  git(proj, "switch", "-q", "-c", "dev"); // gitflow merges into dev: the update starts there
  const p = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  assert.match(p.stdout, /workflow\.config\.json/);
  const r = update(proj, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const now = JSON.parse(read(wtOf(proj), "workflow.config.json"));
  assert.equal(now.maxIterations, 7);
  assert.deepEqual(now.crossReview, { enabled: false, reviewers: [] });
  assert.equal(now.branchStrategy, undefined);
  assert.equal(now.git.mergeInto, "dev");
  assert.equal(now.git.needPR, true);
  assert.equal(now.git.autoPush, true);
  assert.equal(now.docsLanguage, "en");
});

test("blocks-only: an adopted project's AGENTS.md, CLAUDE.md and .gitignore change only inside the pmaster block", () => {
  const proj = adoptProject();
  landAdopt(proj);
  const files = { "AGENTS.md": ["<!-- pmaster:begin -->", "<!-- pmaster:end -->"], "CLAUDE.md": ["<!-- pmaster:begin -->", "<!-- pmaster:end -->"], ".gitignore": ["# pmaster:begin", "# pmaster:end"] };
  const before = Object.fromEntries(Object.entries(files).map(([f, [b, e]]) => [f, outside(read(proj, f), b, e)]));
  const p = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  assert.equal(p.status, 0, p.stdout + p.stderr);
  const r = update(proj, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const wt = wtOf(proj);
  for (const [f, [b, e]] of Object.entries(files)) assert.equal(outside(read(wt, f), b, e), before[f], `${f} outside the block`);
  assert.match(blockOf(read(wt, "AGENTS.md"), ...files["AGENTS.md"]), /Fixture rule from v1\.2\.0/);
  assert.match(blockOf(read(wt, "CLAUDE.md"), ...files["CLAUDE.md"]), /Fixture line from v1\.2\.0/);
  assert.match(read(wt, "scripts/doctor"), /# fixture v1\.2\.0/);

  const own = adoptProject();
  write(own, "AGENTS.md", read(own, "AGENTS.md").replace("<!-- pmaster:end -->", "- a project line inside the block\n<!-- pmaster:end -->"));
  landAdopt(own);
  const po = update(own, ["--source", source(), "--to", "v1.2.0"]);
  assert.match(po.stdout, /^\s*choose AGENTS\.md\b/m);
  const ro = update(own, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(po)]);
  assert.equal(ro.status, 0, ro.stdout + ro.stderr);
  assert.match(read(wtOf(own), "AGENTS.md"), /a project line inside the block/);
  assert.doesNotMatch(read(wtOf(own), "AGENTS.md"), /Fixture rule from v1\.2\.0/);

  // A project with its own root CODEOWNERS: adopt left .github/CODEOWNERS out, and the update does not add it.
  const owners = adoptProject({ extra: { CODEOWNERS: "* @shop-team\n" } });
  landAdopt(owners);
  assert.ok(record(owners).install.skipped.includes(".github/CODEOWNERS"));
  const pc = update(owners, ["--source", source(), "--to", "v1.2.0"]);
  assert.doesNotMatch(pc.stdout, /CODEOWNERS/);
  const rc = update(owners, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(pc)]);
  assert.equal(rc.status, 0, rc.stdout + rc.stderr);
  assert.ok(!existsSync(path.join(wtOf(owners), ".github/CODEOWNERS")));
  assert.ok(record(wtOf(owners)).install.skipped.includes(".github/CODEOWNERS"), "kept for the next update");
});

test("verify-after: verify runs after writing; passing with autoCommit commits, failing commits nothing and says do not merge", () => {
  const proj = initProject({ answers: { gitMode: "custom" } });
  const cfg = JSON.parse(read(proj, "workflow.config.json"));
  cfg.git = { ...cfg.git, autoCommit: true };
  write(proj, "workflow.config.json", `${JSON.stringify(cfg, null, 2)}\n`);
  commitAll(proj);
  const head = out(proj, "rev-parse", "HEAD");
  const p = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  const r = update(proj, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /VERIFIED/);
  assert.equal(out(wtOf(proj), "rev-parse", "HEAD~1"), head, "one commit on the update branch");
  assert.equal(out(wtOf(proj), "status", "--porcelain"), "");
  assert.equal(out(proj, "rev-parse", "HEAD"), head, "the person's checkout is not moved");

  const failing = sourceWith("v1.2.1", (d) => write(d, "scripts/verify", STUB_FAIL, 0o755));
  const proj2 = initProject({ src: failing });
  const head2 = out(proj2, "rev-parse", "HEAD");
  const p2 = update(proj2, ["--source", failing, "--to", "v1.2.1"]);
  const r2 = update(proj2, ["--source", failing, "--to", "v1.2.1", "--yes", digestOf(p2)]);
  assert.equal(r2.status, 1, r2.stdout + r2.stderr);
  assert.match(r2.stdout + r2.stderr, /fixture-check failed: rule X broke/);
  assert.match(r2.stdout + r2.stderr, /do not merge/i);
  assert.equal(out(wtOf(proj2, "v1.2.1"), "rev-parse", "HEAD"), head2, "no commit");
});

test("no-record: a project connected before records finds the nearest version and applies only with --base", () => {
  const proj = initProject();
  rmSync(path.join(proj, ".pmaster/installed.json"));
  rmSync(path.join(proj, "scripts/pmx-update"));
  commitAll(proj, "an older connection");
  const script = path.join(at(source(), "v1.2.0"), "scripts", "pmx-update");
  const p = update(proj, ["--project", proj, "--source", source(), "--to", "v1.2.0"], { script });
  assert.equal(p.status, 0, p.stdout + p.stderr);
  assert.match(p.stdout, /nearest.*v1\.1\.0.*\d+\/\d+/i);
  const d = digestOf(p);
  const before = state(proj);
  const refused = update(proj, ["--project", proj, "--source", source(), "--to", "v1.2.0", "--yes", d], { script });
  assert.notEqual(refused.status, 0);
  assert.match(refused.stdout + refused.stderr, /--base/);
  assert.deepEqual(state(proj), before);
  const pb = update(proj, ["--project", proj, "--source", source(), "--to", "v1.2.0", "--base", "v1.1.0"], { script });
  const r = update(proj, ["--project", proj, "--source", source(), "--to", "v1.2.0", "--base", "v1.1.0", "--yes", digestOf(pb)], { script });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(record(wtOf(proj)).version, "v1.2.0");
  assert.match(read(wtOf(proj), "scripts/doctor"), /# fixture v1\.2\.0/);
  assert.ok(existsSync(path.join(wtOf(proj), "scripts/pmx-update")), "the update brings the wrapper back");
});

// The real first release: a project made by the v1.0.0 tag (old answer keys, an older AGENTS.md and ci.yml) updates
// to this tree with --base. Skipped where the repository has no v1.0.0 tag (a shallow CI checkout).
const hasV1 = spawnSync("git", ["rev-parse", "--verify", "--quiet", "v1.0.0^{commit}"], { cwd: repo }).status === 0;
test("no-record: projects made by the real v1.0.0 (init and adopt) update with --base v1.0.0", { skip: !hasV1 && "no v1.0.0 tag here" }, () => {
  const src = path.join(tmp(), "pmaster");
  git(path.dirname(src), "clone", "-q", "--no-checkout", repo, src);
  git(src, "checkout", "-q", "-b", "next", "v1.0.0");
  git(src, "rm", "-rq", ".");
  const files = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).stdout.split("\0").filter(Boolean);
  for (const f of files) {
    let st;
    try { st = lstatSync(path.join(repo, f)); } catch { continue; }
    if (!st.isFile()) continue;
    mkdirSync(path.dirname(path.join(src, f)), { recursive: true });
    copyFileSync(path.join(repo, f), path.join(src, f));
    chmodSync(path.join(src, f), st.mode & 0o777);
  }
  write(src, "scripts/verify", STUB_OK, 0o755);
  commitTag(src, "v1.1.0");
  const old = at(src, "v1.0.0");
  const d = tmp();
  const answers = path.join(d, "a.json");
  writeFileSync(answers, read(old, "scripts/test/fixtures/pmx-init/default.answers.json"));
  const init = path.join(d, "init");
  assert.equal(spawnSync(path.join(old, "scripts", "pmx-init"), ["--answers", answers, "--out", init], { encoding: "utf8", env }).status, 0);
  git(init, "config", "--unset", "core.hooksPath");
  const adopted = path.join(tmp(), "shop");
  write(adopted, "README.md", "# shop\n");
  write(adopted, "AGENTS.md", "# rules\n");
  git(adopted, "init", "-q", "-b", "main");
  git(adopted, "remote", "add", "origin", "https://github.com/someone/shop.git");
  commitAll(adopted, "base");
  assert.equal(spawnSync(path.join(old, "scripts", "pmx-init"), ["--adopt", adopted, "--yes"], { encoding: "utf8", env }).status, 0);
  landAdopt(adopted, "adopt");
  const script = path.join(src, "scripts", "pmx-update");
  for (const proj of [init, adopted]) {
    const p = update(proj, ["--project", proj, "--source", src, "--to", "v1.1.0", "--base", "v1.0.0"], { script });
    assert.equal(p.status, 0, p.stdout + p.stderr);
    assert.match(p.stdout, /Nearest release: v1\.0\.0/);
    const r = update(proj, ["--project", proj, "--source", src, "--to", "v1.1.0", "--base", "v1.0.0", "--yes", digestOf(p), ...(/WEAKER/.test(p.stdout) ? ["--accept-weaker"] : [])], { script });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const wt = wtOf(proj, "v1.1.0");
    assert.equal(record(wt).version, "v1.1.0");
    assert.ok(JSON.parse(read(wt, "workflow.config.json")).git, "the old git keys became the git block");
    assert.ok(existsSync(path.join(wt, "scripts/pmx-update")));
  }
});

test("weaker-confirm: a release that deletes a protected file or drops a hook warns first and needs --accept-weaker", () => {
  const weak = sourceWith("v1.3.0", (d) => {
    rmSync(path.join(d, ".githooks/pre-push"));
    const s = JSON.parse(read(d, ".claude/settings.json"));
    delete s.hooks.Stop;
    s.hooks.PreToolUse[0].matcher = s.hooks.PreToolUse[0].matcher.replace("|Bash", ""); // same command, narrower matcher
    write(d, ".claude/settings.json", `${JSON.stringify(s, null, 2)}\n`);
  });
  const proj = initProject({ src: weak, tag: "v1.2.0" });
  const p = update(proj, ["--source", weak, "--to", "v1.3.0"]);
  assert.equal(p.status, 0, p.stdout + p.stderr);
  const lines = p.stdout.split("\n");
  const w = lines.findIndex((l) => /WEAKER/.test(l));
  assert.ok(w >= 0 && w < lines.findIndex((l) => /^Files:/.test(l)), p.stdout);
  assert.match(p.stdout, /\.githooks\/pre-push/);
  assert.match(p.stdout, /stop-hook\.mjs/);
  assert.match(p.stdout, /drops the hook PreToolUse [^\n]*Bash[^\n]*guard\.mjs/, "a narrowed matcher is a lost hook");
  const before = state(proj);
  const r = update(proj, ["--source", weak, "--to", "v1.3.0", "--yes", digestOf(p)]);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /--accept-weaker/);
  assert.deepEqual(state(proj), before);
  const ok = update(proj, ["--source", weak, "--to", "v1.3.0", "--yes", digestOf(p), "--accept-weaker"]);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.ok(!existsSync(path.join(wtOf(proj, "v1.3.0"), ".githooks/pre-push")));
  assert.ok(existsSync(path.join(proj, ".githooks/pre-push")), "the session's own hooks stay until a person merges");
});

// Runs the guard as Claude Code runs a PreToolUse hook, in an attended terminal session by default.
function guard(root, command, { mode = "default", extraEnv = {} } = {}) {
  const input = { session_id: "s1", hook_event_name: "PreToolUse", cwd: root, tool_name: "Bash", tool_input: { command }, permission_mode: mode };
  const r = spawnSync(process.execPath, [GUARD], { input: JSON.stringify(input), env: { ...env, CLAUDE_PROJECT_DIR: root, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1", ...extraEnv }, encoding: "utf8" });
  const o = r.stdout.trim() ? JSON.parse(r.stdout) : null;
  return { blocked: r.status === 2, ask: o?.hookSpecificOutput?.permissionDecision === "ask", text: `${r.stderr}${o?.systemMessage ?? ""}` };
}

const repoKeyOf = (dir) => spawnSync(process.execPath, ["--input-type=module", "-e",
  `const m = await import(${JSON.stringify(path.join(repo, "scripts/lib/auto/state.mjs"))}); process.stdout.write(m.repoKey(process.argv[1]));`, dir], { encoding: "utf8" }).stdout;

test("apply-gate: the guard asks a person before an agent's pmx-update --yes and blocks it where nobody can answer", () => {
  const root = tmp();
  git(root, "init", "-q", "-b", "main");
  // autoCommit on, so the guard's commit rule does not decide the commit-message case below.
  write(root, "workflow.config.json", JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: false, autoCommit: true, autoPush: false } }));
  const ask = guard(root, "scripts/pmx-update --to v1.2.0 --yes abcdef123456");
  assert.ok(ask.ask && !ask.blocked, ask.text);
  assert.match(ask.text, /pmx-update/);
  assert.ok(guard(root, "node /tmp/x/scripts/lib/install/update.mjs --project . --yes abcdef123456").ask);
  assert.ok(guard(root, "scripts/pmx-update --yes abcdef123456", { mode: "bypassPermissions" }).blocked);
  assert.ok(guard(root, "scripts/pmx-update --yes abcdef123456 && echo done").blocked);
  // Wrapped or nested forms are blocked (only the plain call is asked), in default and bypassPermissions mode.
  for (const cmd of ["time scripts/pmx-update --yes X", "nice scripts/pmx-update --yes X", "sudo scripts/pmx-update --yes X",
    "timeout 900 scripts/pmx-update --yes X", 'bash -c "scripts/pmx-update --yes X"', "{ scripts/pmx-update --yes X; }",
    "if true; then scripts/pmx-update --yes X; fi", "echo $(scripts/pmx-update --yes X)", "VAR=1 scripts/pmx-update --yes X",
    'node -e "require(\'child_process\').execSync(\'scripts/pmx-update --yes X\')"']) {
    for (const mode of ["default", "bypassPermissions"]) assert.ok(guard(root, cmd, { mode }).blocked, `${mode}: ${cmd}`);
  }
  // Globs the shell expands to the entry, command words it expands, and other programs that run it are blocked too.
  for (const cmd of ["scripts/pmx-upd?te --yes X", "scripts/pmx-upd[a]te --yes X", "scripts/pmx-*date --yes X", "node scripts/lib/upd*/run.mjs --yes X",
    "P=scripts/pmx-update; $P --yes X", "scripts/pmx-update $(echo --yes) X", "printf -- '--yes\\nX' | xargs scripts/pmx-update",
    "echo 'scripts/pmx-update --yes X' | sh", "find scripts -name pmx-update -exec {} --yes X \\;", "eval 'scripts/pmx-update --yes X'"]) {
    for (const mode of ["default", "bypassPermissions"]) assert.ok(guard(root, cmd, { mode }).blocked, `${mode}: ${cmd}`);
  }
  // Text that only names the script is not a call.
  for (const cmd of ["grep -n -- --yes scripts/lib/install/update.mjs", 'rg -- "--yes" scripts/pmx-update', 'git commit -m "fix: pmx-update --yes digest"',
    'git log --grep "pmx-update --yes"', '"$CLAUDE_PROJECT_DIR"/scripts/verify --root "$PWD"']) {
    const g = guard(root, cmd);
    assert.ok(!g.blocked && !g.ask, `not a call: ${cmd} (${g.text})`);
  }
  const launcher = guard(root, "node scripts/lib/update/run.mjs --yes X");
  assert.ok(launcher.ask && !launcher.blocked, "the launcher the wrapper runs is asked about too");
  assert.ok(guard(root, "node scripts/lib/update/run.mjs --yes X", { mode: "bypassPermissions" }).blocked);
  assert.match(guard(root, "scripts/pmx-update --yes X '--accept-weaker'").text, /⚠/, "a quoted --accept-weaker still shows the warning");
  assert.ok(guard(root, "cat > /tmp/notes.md <<'EOF'\nscripts/pmx-update --yes X\nEOF").blocked === false, "a heredoc body is data");
  assert.ok(guard(root, "scripts/pmx-update --yes abcdef123456", { extraEnv: { PMX_AUTO_RUN: "r1" } }).blocked);
  const preview = guard(root, "scripts/pmx-update --to v1.2.0");
  assert.ok(!preview.blocked && !preview.ask, "a preview is not asked about");

  const proj = initProject();
  const before = state(proj);
  const r = update(proj, ["--source", source(), "--to", "v1.2.0"], { extraEnv: { PMX_AUTO_RUN: "r1" } });
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /autonomous/i);
  assert.deepEqual(state(proj), before);
  // A live run of this repository: a person's own terminal has no PMX_AUTO_RUN.
  const runDir = path.join(AUTO_HOME, repoKeyOf(proj));
  write(runDir, "run.json", JSON.stringify({ id: "r1", status: "running", pid: process.pid }));
  const live = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  rmSync(runDir, { recursive: true, force: true });
  assert.notEqual(live.status, 0);
  assert.match(live.stdout + live.stderr, /autonomous/i);
  assert.deepEqual(state(proj), before);
  // A record that names another source is not fetched unless the person names it on the command line.
  const rec = record(proj);
  write(proj, ".pmaster/installed.json", JSON.stringify({ ...rec, source: "https://example.invalid/other.git" }));
  const other = update(proj, ["--to", "v1.2.0"]);
  assert.notEqual(other.status, 0);
  assert.match(other.stderr, /--source https:\/\/example\.invalid\/other\.git/);
});

function sessionStart(root) {
  const r = spawnSync(process.execPath, [path.join(repo, "scripts", "lib", "skills-hook.mjs")], { input: JSON.stringify({ hook_event_name: "SessionStart", cwd: root }), env: { ...env, CLAUDE_PROJECT_DIR: root }, encoding: "utf8" });
  return r.stdout.trim() ? JSON.parse(r.stdout).systemMessage : "";
}

test("latest-check: up to date changes nothing; the session start names a newer release in one line", () => {
  const proj = initProject({ tag: "v1.2.0" });
  const before = state(proj);
  const r = update(proj, ["--source", source(), "--to", "v1.2.0"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /up to date/i);
  assert.deepEqual(state(proj), before);
  const latest = update(proj, ["--source", source()]);
  assert.match(latest.stdout, /up to date/i, "without --to the newest release is used");

  const root = tmp();
  git(root, "init", "-q", "-b", "main");
  write(root, "workflow.config.json", JSON.stringify({ docsLanguage: "ko" }));
  write(root, ".pmaster/installed.json", JSON.stringify({ version: "v1.1.0", commit: "x", source: "https://github.com/hyeon0208/pmaster.git", files: {} }));
  const cache = (latestTag) => write(root, ".pmaster/state/update-check.json", JSON.stringify({ checkedAt: Date.now(), source: "https://github.com/hyeon0208/pmaster.git", latest: latestTag }));
  cache("v1.2.0");
  const line = sessionStart(root).split("\n").filter((l) => /\/pmx-update/.test(l));
  assert.equal(line.length, 1, sessionStart(root));
  assert.match(line[0], /v1\.2\.0/);
  assert.match(line[0], /[가-힣]/, "in docsLanguage ko");
  cache("v1.1.0");
  assert.doesNotMatch(sessionStart(root), /\/pmx-update/);
  rmSync(path.join(root, ".pmaster/installed.json"));
  cache("v1.2.0");
  assert.doesNotMatch(sessionStart(root), /\/pmx-update/, "no record, no notice");

  // The once-a-day lookup: only the official repository is asked, and a day-old answer is asked again.
  assert.equal(latestRemote("https://example.invalid/other.git"), null, "another host is never contacted");
  const dir = tmp();
  write(dir, ".pmaster/installed.json", JSON.stringify({ version: "v1.1.0", source: "https://github.com/hyeon0208/pmaster" }));
  const asked = [];
  const lookup = (src) => { asked.push(src); return "v1.3.0"; };
  const t0 = 1_000_000_000_000;
  assert.match(updateNotice(dir, { now: t0, lookup }), /v1\.3\.0/);
  assert.deepEqual(asked, [OFFICIAL_SOURCE], "an official URL without .git is the official source");
  updateNotice(dir, { now: t0 + 60_000, lookup });
  assert.equal(asked.length, 1, "within a day the cache answers");
  updateNotice(dir, { now: t0 + 25 * 60 * 60 * 1000, lookup });
  assert.equal(asked.length, 2, "after a day it asks again");
});
