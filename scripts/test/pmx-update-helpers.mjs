// Temporary pmaster "releases" and connected projects for the pmx-update tests (T-018, T-035).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

export const repo = path.join(import.meta.dirname, "..", "..");
export const GUARD = path.join(repo, "scripts", "lib", "guard.mjs");
export const tmp = () => tempDir("pmx-update-");
export const AUTO_HOME = tmp();
// The tests may run inside an autonomous session: drop its variables (T-011) and keep run records in a temp folder.
export const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("PMX_AUTO_") && !k.startsWith("CLAUDE_CODE_") && k !== "CLAUDECODE" && k !== "CLAUDE_PROJECT_DIR" && k !== "GITHUB_ACTIONS")),
  PMX_AUTO_HOME: AUTO_HOME, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t",
  // git 2.54 tidies a repository in the background after a commit, which breaks a clone of it made right then.
  GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "maintenance.auto", GIT_CONFIG_VALUE_0: "false",
};
export const git = (cwd, ...a) => spawnSync("git", a, { cwd, encoding: "utf8", env });
export const out = (cwd, ...a) => git(cwd, ...a).stdout.trim();
export const sha = (data) => createHash("sha256").update(data).digest("hex");
export const read = (dir, f) => readFileSync(path.join(dir, f), "utf8");
export const write = (dir, f, t, mode) => { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), t); if (mode) chmodSync(path.join(dir, f), mode); };
export const state = (dir) => ({ status: out(dir, "status", "--porcelain"), branches: out(dir, "branch", "--format=%(refname:short)"), head: out(dir, "rev-parse", "HEAD") });
export const STUB_OK = "#!/bin/sh\necho 'verify: VERIFIED (fixture)'\nexit 0\n";
export const STUB_FAIL = "#!/bin/sh\necho 'verify: NOT VERIFIED'\necho 'fixture-check failed: rule X broke'\nexit 1\n";

export function commitTag(dir, tag) {
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", tag);
  git(dir, "tag", tag);
}

// This working tree's files, new ones too, in another folder.
function copyHere(dir) {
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
}

// A pmaster source with v1.1.0 (this working tree, stub verify) and v1.2.0 (doctor changed, new-tool added,
// .editorconfig removed, a line in AGENTS.md and CLAUDE.md, a CHANGELOG section).
let SOURCE;
export function source() {
  if (SOURCE) return SOURCE;
  const dir = path.join(tmp(), "pmaster");
  copyHere(dir);
  write(dir, "scripts/verify", STUB_OK, 0o755);
  // Not pmaster's own changelog: a WEAKER line there would show in every preview (T-159).
  write(dir, "CHANGELOG.md", "# Changelog\n\n## Unreleased\n\n## v1.0.0\n\nFirst public release.\n");
  // The fixtures' tags are not signed: no release key here, also once pmaster itself has one.
  write(dir, "scripts/lib/update/allowed_signers", "# no keys in the fixtures\n");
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
export function sourceWith(tag, change) {
  const dir = path.join(tmp(), "pmaster");
  git(path.dirname(dir), "clone", "-q", source(), dir);
  git(dir, "checkout", "-q", "main");
  change(dir);
  commitTag(dir, tag);
  return dir;
}

// pmaster with the real release `last` and, on top of it, this working tree as release `next` (stub verify, no signing key).
export function releasedThenHere(last, next) {
  assert.equal(git(repo, "rev-parse", "-q", "--verify", `${last}^{commit}`).status, 0, `the tag ${last} is here (git fetch --tags)`);
  const src = path.join(tmp(), "pmaster");
  git(path.dirname(src), "clone", "-q", "--no-checkout", repo, src);
  const older = out(repo, "tag", "--merged", last).split("\n");
  git(src, "tag", "-d", ...out(src, "tag").split("\n").filter((t) => !older.includes(t))); // later real releases come with the clone
  git(src, "checkout", "-q", "-b", "next", last);
  git(src, "rm", "-rq", ".");
  copyHere(src);
  write(src, "scripts/verify", STUB_OK, 0o755);
  write(src, "scripts/lib/update/allowed_signers", "# no keys in the fixtures\n");
  commitTag(src, next);
  return src;
}

// A checkout of the source at a tag, to run its pmx-init from.
export function at(src, tag) {
  const dir = path.join(tmp(), "wt");
  git(src, "worktree", "add", "-q", "--detach", dir, tag);
  return dir;
}

export const ANSWERS = { name: "shop", githubOwner: "o", docsLanguage: "en", gitMode: "fast", backend: "none", frontend: "none", design: "none", infra: "none" };

// A new project made by pmx-init at a tag. Hooks off, so the tests' own commits do not run the secret scan.
export function initProject({ tag = "v1.1.0", src = source(), answers = {} } = {}) {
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
export function adoptProject({ tag = "v1.1.0", src = source(), extra = {} } = {}) {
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

export const commitAll = (dir, msg = "change") => { git(dir, "add", "-A"); git(dir, "commit", "-q", "-m", msg); };
// Commit adopt's branch and merge it into main, as a person does after adopt.
export const landAdopt = (dir, msg = "chore: pmx-adopt") => { commitAll(dir, msg); git(dir, "switch", "-q", "main"); git(dir, "merge", "-q", "--ff-only", "chore/pmx-adopt"); };
export const update = (proj, args, { extraEnv = {}, script = path.join(proj, "scripts", "pmx-update") } = {}) =>
  spawnSync(script, args, { cwd: proj, encoding: "utf8", env: { ...env, ...extraEnv }, timeout: 120000 });
export const digestOf = (r) => {
  const m = /--yes ([0-9a-f]{12})\b/.exec(r.stdout);
  assert.ok(m, `no apply digest in the preview:\n${r.stdout}\n${r.stderr}`);
  return m[1];
};
export const record = (proj) => JSON.parse(read(proj, ".pmaster/installed.json"));
// The update is written in a worktree beside the project, on its own branch; the project checkout stays as it was.
export const wtOf = (proj, to = "v1.2.0") => `${proj}-pmx-update-${to}`;
export const blockOf = (text, begin, end) => text.slice(text.indexOf(begin), text.indexOf(end) + end.length);
export const outside = (text, begin, end) => text.slice(0, text.indexOf(begin)) + text.slice(text.indexOf(end) + end.length);

// The lines under WEAKER in a preview, without their marker.
export const weakerLines = (text) => text.split("\n").filter((l) => l.startsWith("  ! ")).map((l) => l.slice(4));

// A pmx-init project as it was before T-035: .gitignore without the pmaster block, and no block in the record.
export function oldIgnore(proj) {
  const text = read(proj, ".gitignore").replace("# pmaster:begin\n", "# Claude Code: only the required skills are shared; skills added locally stay out of git.\n").replace("# pmaster:end\n", "");
  write(proj, ".gitignore", text);
  write(proj, ".pmaster/installed.json", `${JSON.stringify({ ...record(proj), blocks: {} }, null, 2)}\n`);
  commitAll(proj, "before the block");
}
