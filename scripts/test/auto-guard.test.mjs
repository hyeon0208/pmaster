// auto-guard: while a live autonomous run is going, its leader session may write protected paths in its own worktree.
// Everything else stays blocked (records, settings, the person's checkout, .git, merges), the runner does not run
// leader-written code with its GitHub login, blocked calls reach the report, and depends carries a reason.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseStream } from "../lib/auto/claude.mjs";
import { freeze, hashDir } from "../lib/auto/freeze.mjs";
import { buildReport } from "../lib/auto/report.mjs";
import { repoKey } from "../lib/auto/state.mjs";
import { checkBash } from "../lib/guard.mjs";
import { tempDir } from "./temp-dir.mjs";

// Run as in CI even inside an autonomous session: checkBash here and the spawned guards read PMX_AUTO_RUN.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const GUARD = path.join(import.meta.dirname, "..", "lib", "guard.mjs");
const MAIN = path.join(import.meta.dirname, "..", "lib", "auto", "main.mjs");
const tmp = (p) => tempDir(p);

function repo() {
  const dir = tmp("ag-repo-");
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  g("config", "user.email", "t@t");
  g("config", "user.name", "t");
  g("config", "commit.gpgsign", "false");
  return { dir, g };
}

// A stand-in for the runner: `node <x>/scripts/lib/auto/main.mjs run <run.json> <guard> <patch>` records its own pid in
// run.json (as the real runner does), applies the patch, and runs the guard as its child, like a leader's hook.
const fakeRoot = tmp("ag-fake-");
const FAKE = path.join(fakeRoot, "scripts", "lib", "auto", "main.mjs");
mkdirSync(path.dirname(FAKE), { recursive: true });
writeFileSync(FAKE, `import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const [runFile, guard, patch] = process.argv.slice(3);
if (process.argv.includes("--sleep")) setTimeout(() => {}, 60_000);
else {
  const run = JSON.parse(readFileSync(runFile, "utf8"));
  writeFileSync(runFile, JSON.stringify({ ...run, pid: process.pid, ...JSON.parse(patch || "{}") }));
  const r = spawnSync(process.execPath, [guard], { input: readFileSync(0, "utf8"), env: process.env, encoding: "utf8" });
  process.stderr.write(r.stderr ?? "");
  process.exit(r.status ?? 1);
}
`);

function setup() {
  const { dir, g } = repo();
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } }));
  mkdirSync(path.join(dir, "scripts", "lib"), { recursive: true });
  writeFileSync(path.join(dir, "scripts", "lib", "a.mjs"), "export {};\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  const home = tmp("ag-home-");
  const work = tmp("ag-work-");
  const key = repoKey(dir);
  const id = "20261215-000000";
  const wt = path.join(work, key, id, "wt", "T-1");
  mkdirSync(path.dirname(wt), { recursive: true });
  g("worktree", "add", "-q", "-b", `auto/${id}/T-1`, wt);
  // Another checkout of the person's (like a feature worktree next to the main one).
  const other = path.join(tmp("ag-other-"), "feature");
  g("worktree", "add", "-q", "-b", "feat/person", other);
  const state = path.join(home, key);
  mkdirSync(path.join(state, "runs", id, "frozen", "scripts"), { recursive: true });
  const runFile = path.join(state, "run.json");
  const base = { id, status: "running", pid: null };
  const approval = { by: "person", runId: id };
  writeFileSync(path.join(state, "approval.json"), JSON.stringify(approval));
  const env = { ...process.env, CLAUDE_PROJECT_DIR: wt, PMX_AUTO_HOME: home, PMX_AUTO_WORK: work, PMX_AUTO_RUN: id, PMX_AUTO_ROLE: "leader" };
  const input = (tool_name, tool_input) => JSON.stringify({ tool_name, tool_input, cwd: wt });
  // Through the stand-in runner (a real leader's hook descends from the runner).
  const viaRunner = (tool_name, tool_input, { patch = {}, envOver = {} } = {}) => {
    writeFileSync(runFile, JSON.stringify(base));
    return spawnSync(process.execPath, [FAKE, "run", runFile, GUARD, JSON.stringify(patch)], { input: input(tool_name, tool_input), env: { ...env, ...envOver }, encoding: "utf8" });
  };
  // Straight from this test process: the same environment, but not a child of a runner.
  const direct = (tool_name, tool_input, pid = process.pid) => {
    writeFileSync(runFile, JSON.stringify({ ...base, pid }));
    return spawnSync(process.execPath, [GUARD], { input: input(tool_name, tool_input), env, encoding: "utf8" });
  };
  return { dir, other, wt, home, work, state, id, env, approval, viaRunner, direct };
}

test("leader-writes-worktree: the live run's leader writes protected paths in its own worktree", () => {
  const s = setup();
  for (const rel of [".claude/skills/pmx-review/SKILL.md", "scripts/lib/review/lineup.mjs", "scripts/review", "scripts/lib/auto/x.mjs"]) {
    const r = s.viaRunner("Write", { file_path: path.join(s.wt, rel) });
    assert.equal(r.status, 0, `${rel}: ${r.stderr}`);
  }
  assert.equal(s.viaRunner("Edit", { file_path: path.join(s.wt, "scripts/lib/a.mjs") }).status, 0);
  for (const c of ["echo x > scripts/lib/review/b.mjs", "git mv scripts/lib/a.mjs scripts/lib/b.mjs", "sed -i '' s/a/b/ scripts/lib/a.mjs"]) {
    const r = s.viaRunner("Bash", { command: c });
    assert.equal(r.status, 0, `${c}: ${r.stderr}`);
  }
});

test("grant-revoked: stopped, ended, dead runner, no approval, not the leader, forged session or another run stay blocked", () => {
  const s = setup();
  const target = { file_path: path.join(s.wt, "scripts/lib/review/lineup.mjs") };
  const blocked = (r, what) => {
    assert.equal(r.status, 2, `${what} should be blocked`);
    assert.match(r.stderr, /protected path/, what);
  };
  blocked(s.viaRunner("Write", target, { patch: { status: "stopped" } }), "stopped run");
  blocked(s.viaRunner("Write", target, { patch: { status: "done" } }), "ended run");
  blocked(s.viaRunner("Write", target, { patch: { pid: 2147483646 } }), "runner pid not alive");
  blocked(s.viaRunner("Write", target, { envOver: { PMX_AUTO_ROLE: "reviewer" } }), "reviewer session");
  blocked(s.viaRunner("Write", target, { envOver: { PMX_AUTO_RUN: "20261215-111111" } }), "another run id");
  blocked(s.viaRunner("Write", target, { envOver: { PMX_AUTO_RUN: "" } }), "not an autonomous session");
  writeFileSync(path.join(s.state, "stop"), "x\n");
  blocked(s.viaRunner("Write", target), "stop flag");
  rmSync(path.join(s.state, "stop"));
  writeFileSync(path.join(s.state, "approval.json"), JSON.stringify({ by: "person", runId: "other" }));
  blocked(s.viaRunner("Write", target), "approval of another run");
  rmSync(path.join(s.state, "approval.json"));
  blocked(s.viaRunner("Write", target), "no approval");
  writeFileSync(path.join(s.state, "approval.json"), JSON.stringify(s.approval));
  assert.equal(s.viaRunner("Write", target).status, 0, "control: allowed again with everything in place");
  // Forged: the same environment from a session the runner did not start (its own ancestor is not a runner).
  blocked(s.direct("Write", target), "forged environment, ancestor is not a runner");
  // A live runner that is not an ancestor of this session.
  const other = spawn(process.execPath, [FAKE, "run", "--sleep"], { stdio: "ignore" });
  try {
    blocked(s.direct("Write", target, other.pid), "runner that did not start this session");
  } finally {
    other.kill();
  }
  // The person's own window in the original checkout.
  const own = spawnSync(process.execPath, [GUARD], { input: JSON.stringify({ tool_name: "Write", tool_input: { file_path: path.join(s.dir, "scripts/lib/x.mjs") }, cwd: s.dir }), env: { ...process.env, CLAUDE_PROJECT_DIR: s.dir, PMX_AUTO_HOME: s.home, PMX_AUTO_WORK: s.work, PMX_AUTO_RUN: "" }, encoding: "utf8" });
  assert.equal(own.status, 2, "original checkout");
});

test("still-blocked: records, settings, the person's checkout, .git, hooksPath, merges and main pushes while allowed", () => {
  const s = setup();
  const files = [
    path.join(s.state, "runs", s.id, "frozen", "scripts", "verify"),
    path.join(s.state, "approval.json"),
    path.join(s.state, "run.json"),
    path.join(s.wt, "workflow.config.json"),
    path.join(s.wt, ".claude", "settings.json"),
    path.join(s.wt, ".claude", "settings.local.json"),
    path.join(s.wt, ".codex", "hooks.json"),
    path.join(s.wt, ".codex", "config.toml"),
    path.join(s.dir, "scripts", "lib", "x.mjs"),
    path.join(s.dir, ".claude", "skills", "x", "SKILL.md"),
    path.join(s.dir, ".git", "config"),
    path.join(s.dir, ".git", "hooks", "pre-commit"),
    path.join(s.other, "scripts", "lib", "x.mjs"),
    path.join(s.other, ".claude", "skills", "x", "SKILL.md"),
  ];
  for (const f of files) {
    const r = s.viaRunner("Write", { file_path: f });
    assert.equal(r.status, 2, `${f} should stay blocked`);
  }
  for (const c of [
    "git -c core.hooksPath=/dev/null commit -m x",
    "git config core.hooksPath x",
    "git merge main",
    "git push origin main",
    "git push origin HEAD:main",
    "gh pr merge 1 --squash",
    "echo '{}' > workflow.config.json",
    "echo '{}' > .claude/settings.json",
    `echo x > ${s.dir}/scripts/lib/x.mjs`,
    `rm -r ${s.other}/scripts`,
  ]) {
    const r = s.viaRunner("Bash", { command: c });
    assert.equal(r.status, 2, `${c} should stay blocked`);
  }
  assert.equal(s.viaRunner("Write", { file_path: path.join(s.wt, "scripts/lib/ok.mjs") }).status, 0, "control: the grant is on");
});

test("runner-no-login: the runner's push skips worktree hooks and frozen checks run without the GitHub login", async () => {
  const { frozenChecks, pushBranch } = await import("../lib/auto/main.mjs");
  const remote = tmp("ag-remote-");
  spawnSync("git", ["init", "-q", "--bare", "-b", "main"], { cwd: remote });
  const { dir, g } = repo();
  const mark = path.join(tmp("ag-mark-"), "ran");
  mkdirSync(path.join(dir, ".githooks"), { recursive: true });
  writeFileSync(path.join(dir, ".githooks", "pre-push"), `#!/bin/sh\ntouch "${mark}"\n`);
  chmodSync(path.join(dir, ".githooks", "pre-push"), 0o755);
  // The leader can change .githooks/ now: a checkout hook must not run in the runner's checks either.
  const checkoutMark = path.join(path.dirname(mark), "checkout");
  writeFileSync(path.join(dir, ".githooks", "post-checkout"), `#!/bin/sh\ntouch "${checkoutMark}"\n`);
  chmodSync(path.join(dir, ".githooks", "post-checkout"), 0o755);
  g("add", "-A");
  g("commit", "-qm", "init");
  g("config", "core.hooksPath", ".githooks");
  g("remote", "add", "origin", remote);
  g("switch", "-qc", "auto/r/T-1");
  rmSync(checkoutMark, { force: true });
  // Control: a plain push runs the worktree's hook.
  g("push", "-q", "origin", "HEAD:refs/heads/control");
  assert.ok(existsSync(mark), "control: the hook runs on a plain push");
  rmSync(mark);
  const r = await pushBranch(dir, "auto/r/T-1");
  assert.ok(r.ok, r.err);
  assert.equal(existsSync(mark), false, "the runner's push must not run the worktree's hook");

  const frozen = tmp("ag-frozen-");
  const out = path.join(tmp("ag-env-"), "env");
  mkdirSync(path.join(frozen, "scripts"), { recursive: true });
  writeFileSync(path.join(frozen, "scripts", "verify"), `#!/bin/bash\necho "GH=\${GH_TOKEN:-}|\${GITHUB_TOKEN:-}" > "${out}"\necho "verify: VERIFIED"\n`);
  writeFileSync(path.join(frozen, "scripts", "audit-run"), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(frozen, "scripts", "worktree-deps"), "#!/bin/bash\nexit 0\n");
  const saved = { GH_TOKEN: process.env.GH_TOKEN, GITHUB_TOKEN: process.env.GITHUB_TOKEN };
  process.env.GH_TOKEN = "ghp_runner_login";
  process.env.GITHUB_TOKEN = "ghp_runner_login";
  try {
    const sha = g("rev-parse", "HEAD").stdout.trim();
    const c = await frozenChecks(dir, frozen, sha, path.join(tmp("ag-judge-"), "judge"), "main");
    assert.equal(c.verify, "VERIFIED");
    assert.equal(existsSync(checkoutMark), false, "the runner's checkout must not run the branch's hooks");
  } finally {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
  assert.equal(readFileSync(out, "utf8").trim(), "GH=|", "frozen checks see no GitHub token");
});

// The commit under check has `there(file)` at workflow.config.json; the frozen settings are the ones from before it. The
// stand-in for verify runs in the judged folder and tells what it finds and what it can do there.
async function settingsInFrozenChecks(there) {
  const { frozenChecks } = await import("../lib/auto/main.mjs");
  const { dir, g } = repo();
  const settings = path.join(dir, "workflow.config.json");
  const seen = path.join(tmp("ag-seen-"), "seen.json");
  mkdirSync(path.join(dir, "scripts"));
  writeFileSync(settings, '{"from":"frozen"}\n');
  writeFileSync(path.join(dir, "scripts", "audit-run"), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(dir, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(dir, "scripts", "worktree-deps"), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(dir, "scripts", "verify"), '#!/bin/bash\nnode "$(dirname "$0")/look.mjs" && echo "verify: VERIFIED"\n');
  writeFileSync(path.join(dir, "scripts", "look.mjs"), `import { cpSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
const f = "workflow.config.json";
const attempt = (file) => { try { writeFileSync(file, "changed"); return "written"; } catch (e) { return e.code; } };
const s = lstatSync(f);
const seen = { text: readFileSync(f, "utf8"), plain: s.isFile(), ownerWrites: (s.mode & 0o200) !== 0 };
cpSync(f, "copy.json");
writeFileSync(${JSON.stringify(seen)}, JSON.stringify({ ...seen, copy: attempt("copy.json"), itself: attempt(f) }));
`);
  g("add", "-A");
  g("commit", "-qm", "init");
  const frozen = path.join(tmp("ag-frozen-"), "frozen");
  const hash = freeze(dir, frozen);
  g("switch", "-qc", "auto/r/T-1");
  rmSync(settings);
  there(settings);
  g("add", "-A");
  g("commit", "-qm", "other settings");
  const c = await frozenChecks(dir, frozen, g("rev-parse", "HEAD").stdout.trim(), path.join(tmp("ag-judge-"), "judge"), "main");
  assert.equal(c.verify, "VERIFIED", c.report);
  assert.equal(hashDir(frozen), hash, "the frozen copy is as it was");
  assert.equal(statSync(path.join(frozen, "workflow.config.json")).mode & 0o222, 0, "the frozen copy stays read-only");
  return JSON.parse(readFileSync(seen, "utf8"));
}
const FROZEN_AND_WRITABLE = { text: '{"from":"frozen"}\n', plain: true, ownerWrites: true, copy: "written", itself: "written" };

test("frozen-settings-writable: a check can change the settings file of its folder, which holds the frozen settings", async () => {
  assert.deepEqual(await settingsInFrozenChecks((file) => writeFileSync(file, '{"from":"branch"}\n')), FROZEN_AND_WRITABLE);
});

test("frozen-settings-writable: also when the commit has a link or a folder there, and nothing outside is written", async () => {
  const outside = path.join(tmp("ag-outside-"), "outside.json");
  writeFileSync(outside, "outside\n");
  assert.deepEqual(await settingsInFrozenChecks((file) => symlinkSync(outside, file)), FROZEN_AND_WRITABLE);
  assert.equal(readFileSync(outside, "utf8"), "outside\n");
  assert.deepEqual(await settingsInFrozenChecks((file) => { mkdirSync(file); writeFileSync(path.join(file, "x"), "x\n"); }), FROZEN_AND_WRITABLE);
});

// The commit under check has what `there(dir)` makes of package.json; the frozen commands are the ones from before it.
// The stand-ins for audit-run and verify note that they ran, and verify tells what package.json is in the judged folder.
const FROZEN_COMMANDS = { check: "frozen" };
async function packageInFrozenChecks(there, { before = JSON.stringify({ name: "app", scripts: FROZEN_COMMANDS }) } = {}) {
  const { frozenChecks } = await import("../lib/auto/main.mjs");
  const { dir, g } = repo();
  const notes = tmp("ag-notes-");
  const ran = path.join(notes, "ran");
  const seen = path.join(notes, "seen.json");
  mkdirSync(path.join(dir, "scripts"));
  if (before) writeFileSync(path.join(dir, "package.json"), before);
  writeFileSync(path.join(dir, "scripts", "audit-run"), `#!/bin/bash\necho audit >> "${ran}"\n`);
  writeFileSync(path.join(dir, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(dir, "scripts", "worktree-deps"), "#!/bin/bash\nexit 0\n");
  writeFileSync(path.join(dir, "scripts", "verify"), `#!/bin/bash\necho verify >> "${ran}"\nnode "$(dirname "$0")/look.mjs" && echo "verify: VERIFIED"\n`);
  writeFileSync(path.join(dir, "scripts", "look.mjs"), `import { existsSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
const text = (f) => (existsSync(f) ? readFileSync(f, "utf8") : null);
const pkg = text("package.json");
writeFileSync(${JSON.stringify(seen)}, JSON.stringify({ plain: pkg !== null && lstatSync("package.json").isFile(), pkg: JSON.parse(pkg), target: text("app.json") }));
`);
  g("add", "-A");
  g("commit", "-qm", "init");
  const frozen = path.join(tmp("ag-frozen-"), "frozen");
  freeze(dir, frozen);
  g("switch", "-qc", "auto/r/T-1");
  rmSync(path.join(dir, "package.json"), { force: true });
  there(dir);
  g("add", "-A");
  g("commit", "-q", "--allow-empty", "-m", "another package.json");
  const judge = path.join(tmp("ag-judge-"), "judge");
  const checks = await frozenChecks(dir, frozen, g("rev-parse", "HEAD").stdout.trim(), judge, "main", { keepIn: path.join(notes, "checks") });
  const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : null);
  return { checks, ran: read(ran), seen: JSON.parse(read(seen)), left: existsSync(judge) };
}

test("frozen-package-json-new-file: the frozen commands go into a new file, never through a link of the commit", async () => {
  const text = JSON.stringify({ name: "app", scripts: { check: "loosened", added: "new" } });
  const merged = { name: "app", scripts: { check: "frozen", added: "new" } };
  const asFile = await packageInFrozenChecks((dir) => writeFileSync(path.join(dir, "package.json"), text));
  assert.equal(asFile.checks.verify, "VERIFIED", asFile.checks.report);
  assert.deepEqual(asFile.seen, { plain: true, pkg: merged, target: null });
  // Also when the commit has the frozen commands already, so that there is nothing to merge.
  for (const [target, pkg] of [[text, merged], [JSON.stringify(merged), merged]]) {
    const asLink = await packageInFrozenChecks((dir) => {
      writeFileSync(path.join(dir, "app.json"), target);
      symlinkSync("app.json", path.join(dir, "package.json"));
    });
    assert.equal(asLink.checks.verify, "VERIFIED", asLink.checks.report);
    assert.deepEqual(asLink.seen, { plain: true, pkg, target });
  }
});

test("frozen-package-json-unreadable: a package.json that cannot take the frozen commands fails the checks with the reason", async () => {
  const outside = [];
  const write = (text) => {
    const file = path.join(tmp("ag-outside-"), "outside.json");
    writeFileSync(file, text);
    outside.push({ file, text });
    return file;
  };
  const at = (dir) => path.join(dir, "package.json");
  const other = JSON.stringify({ name: "SECRET", scripts: { check: "other" } });
  const same = JSON.stringify({ name: "SECRET", scripts: FROZEN_COMMANDS });
  const cases = {
    "a link out of the folder": (dir) => symlinkSync(write(other), at(dir)),
    "a link out of the folder, with the frozen commands": (dir) => symlinkSync(write(same), at(dir)),
    // The judged folder and the file outside are both two levels below the same temporary folder.
    "a relative link out of the folder": (dir) => symlinkSync(path.join("..", "..", path.basename(path.dirname(write(other))), "outside.json"), at(dir)),
    "a link to a link": (dir) => { writeFileSync(path.join(dir, "app.json"), other); symlinkSync("app.json", path.join(dir, "next.json")); symlinkSync("next.json", at(dir)); },
    "a link to nothing": (dir) => symlinkSync("nothing.json", at(dir)),
    "a folder": (dir) => { mkdirSync(at(dir)); writeFileSync(path.join(at(dir), "x"), "x\n"); },
    "no JSON": (dir) => writeFileSync(at(dir), "SECRET=1"),
    "a list": (dir) => writeFileSync(at(dir), '["SECRET"]'),
    "null": (dir) => writeFileSync(at(dir), "null"),
    "no file": () => {},
  };
  await Promise.all(Object.entries(cases).map(async ([name, there]) => {
    const { checks, ran, left } = await packageInFrozenChecks(there);
    assert.equal(checks.verify, "NOT VERIFIED", name);
    assert.equal(checks.problem, undefined, `${name}: the leader gets to fix it`);
    assert.equal(ran, null, `${name}: no check runs`);
    assert.equal(left, false, `${name}: the judged folder is gone`);
    const log = readFileSync(path.join(checks.kept.dir, "audit.txt"), "utf8");
    assert.match(checks.report, /BLOCKED/, `${name}: a leader that removes it on purpose is told to stop`);
    for (const said of [checks.report, checks.audit, checks.kept.audit, log]) {
      assert.match(said, /package\.json/, name);
      assert.doesNotMatch(said, /SECRET/, name);
    }
  }));
  assert.equal(outside.length, 3);
  for (const { file, text } of outside) assert.equal(readFileSync(file, "utf8"), text, "nothing outside is written");
  const none = await packageInFrozenChecks(() => {}, { before: null });
  assert.equal(none.checks.verify, "VERIFIED", "a project without npm is checked as before");
});

test("report-blocks: blocked calls from the leader's stream reach the held task's report without command text", () => {
  const wt = path.join(os.homedir(), ".pmaster", "auto-work", "k", "r", "wt", "T-006");
  const lines = [
    { type: "system", subtype: "init", session_id: "s1" },
    { type: "assistant", message: { content: [
      { type: "tool_use", id: "u1", name: "Write", input: { file_path: path.join(wt, "scripts/lib/review/lineup.mjs") } },
      { type: "tool_use", id: "u2", name: "Bash", input: { command: "rm -rf .pmaster/tmp SECRET_COMMAND_TEXT" } },
      { type: "tool_use", id: "u3", name: "Write", input: { file_path: path.join(wt, "docs/x.md") } },
    ] } },
    { type: "user", message: { content: [
      { type: "tool_result", tool_use_id: "u1", is_error: true, content: `PreToolUse:Write hook error: [node "${os.homedir()}/.pmaster/auto/k/runs/r/frozen/scripts/lib/guard.mjs"]: agent-flow guard blocked: Write writes a protected path (${path.join(wt, "scripts/lib/review/lineup.mjs")}). Protected paths, merges and deploys are changed by a person through review.` },
      { type: "tool_result", tool_use_id: "u2", is_error: true, content: "PreToolUse:Bash hook error: [node \"/x/guard.mjs\"]: agent-flow guard blocked: rm -rf outside a temp directory is a large delete (needs a person). Protected paths, merges and deploys are changed by a person through review." },
      { type: "tool_result", tool_use_id: "u3", is_error: true, content: "Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Undermining Oversight]. If you have other tasks that don't depend on this action, continue working on those." },
    ] } },
    { type: "result", subtype: "success", is_error: false, result: "멈춤\nBLOCKED: 구현 파일이 모두 보호 경로라 만들 수 없음", permission_denials: [{ tool_name: "Write", tool_use_id: "u1", tool_input: { file_path: path.join(wt, "scripts/lib/review/lineup.mjs") } }] },
  ];
  const p = parseStream(lines.map((l) => JSON.stringify(l)).join("\n"), { cwd: wt });
  assert.equal(p.blocks.length, 3, JSON.stringify(p.blocks));
  assert.deepEqual(p.blocks[0], { tool: "Write", path: "scripts/lib/review/lineup.mjs", reason: "guard: Write writes a protected path (scripts/lib/review/lineup.mjs)" });
  assert.equal(p.blocks[1].tool, "Bash");
  assert.match(p.blocks[1].reason, /^guard: rm -rf outside a temp directory/);
  assert.deepEqual(p.blocks[2], { tool: "Write", path: "docs/x.md", reason: "auto mode classifier: Undermining Oversight" });
  assert.equal(p.leaderBlocked, "구현 파일이 모두 보호 경로라 만들 수 없음");
  const text = JSON.stringify(p.blocks);
  assert.ok(!text.includes("SECRET_COMMAND_TEXT"), "no Bash command text");
  assert.ok(!text.includes(os.homedir()), "no home folder");

  const run = { id: "r", lang: "ko", status: "done", startedAt: "2026-12-15T00:00:00Z", endedAt: "2026-12-15T01:00:00Z", tasks: [{ id: "T-006", title: "리뷰 묶기", status: "held", heldReason: "checks: NOT VERIFIED / PASS", blocks: p.blocks, leaderBlocked: p.leaderBlocked, attempts: [] }] };
  const { body } = buildReport(run, { repo: "o/r", publicRepo: true });
  assert.match(body, /막힌 것\s+Write scripts\/lib\/review\/lineup\.mjs: guard: Write writes a protected path/);
  assert.match(body, /auto mode classifier: Undermining Oversight/);
  assert.match(body, /T-006 리뷰 묶기: 막힘\. 먼저 풀 것: 구현 파일이 모두 보호 경로라 만들 수 없음/);
  assert.ok(!body.includes("SECRET_COMMAND_TEXT"));
});

test("depends-why: prepare refuses depends without a reason and shows the reason", () => {
  const { dir, g } = repo();
  g("commit", "-q", "--allow-empty", "-m", "init");
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ docsLanguage: "ko" }));
  const home = tmp("ag-home-");
  const state = path.join(home, repoKey(dir));
  mkdirSync(state, { recursive: true });
  writeFileSync(path.join(state, "pending.json"), JSON.stringify({ promptId: "p1", words: "T-006부터 T-007까지" }));
  const env = { ...process.env, PMX_AUTO_HOME: home, CLAUDE_PROJECT_DIR: dir };
  const prepare = (tasks) => {
    const f = path.join(tmp("ag-tasks-"), "tasks.json");
    writeFileSync(f, JSON.stringify({ tasks }));
    return spawnSync(process.execPath, [MAIN, "prepare", "--tasks", f, "--root", dir], { env, encoding: "utf8" });
  };
  const a = { id: "T-006", title: "리뷰 묶기", why: "w" };
  const bad = prepare([a, { id: "T-007", title: "기록 정리", why: "w", depends: ["T-006"] }]);
  assert.equal(bad.status, 2, bad.stdout);
  assert.match(bad.stderr, /dependsWhy/);
  const ok = prepare([a, { id: "T-007", title: "기록 정리", why: "w", depends: ["T-006"], dependsWhy: "T-006이 만든 검토 결과 파일을 지운다" }]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /T-007 기록 정리 \(T-006 뒤: T-006이 만든 검토 결과 파일을 지운다\)/);
  assert.match(ok.stdout, /T-006 리뷰 묶기/);
  const pending = JSON.parse(readFileSync(path.join(state, "pending.json"), "utf8"));
  assert.equal(pending.tasks[1].dependsWhy, "T-006이 만든 검토 결과 파일을 지운다");
});

// Review of #27: a symlink inside the worktree must not carry the grant outside it, and the worktree's .git pointer,
// git config that runs programs, and CI workflows stay blocked while allowed.
test("still-blocked: symlinks out of the worktree, the .git pointer, git config that runs programs, CI workflows", () => {
  const s = setup();
  symlinkSync(s.dir, path.join(s.wt, "scripts", "lib", "escm"));
  const outside = tmp("ag-outside-");
  mkdirSync(path.join(outside, "scripts"), { recursive: true });
  symlinkSync(outside, path.join(s.wt, "scripts", "lib", "esco"));
  for (const f of [
    path.join(s.wt, "scripts/lib/escm/scripts/verify"),
    path.join(s.wt, "scripts/lib/escm/.git/config"),
    path.join(s.wt, "scripts/lib/escm/.claude/skills/x/SKILL.md"),
    path.join(s.wt, "scripts/lib/esco/scripts/verify"),
    path.join(s.wt, ".git"),
    path.join(s.wt, ".github/workflows/ci.yml"),
    path.join(s.wt, ".github/CODEOWNERS"),
  ]) assert.equal(s.viaRunner("Write", { file_path: f }).status, 2, `${f} should stay blocked`);
  for (const c of [
    "echo x > scripts/lib/escm/scripts/verify",
    "echo x > scripts/lib/escm/.git/config",
    `ln -s ${s.dir} scripts/lib/escm2`,
    "ln -s ../../.. scripts/lib/up",
    "echo 'gitdir: /tmp/evil' > .git",
    "git config core.fsmonitor ./evil.sh",
    "git config --worktree core.fsmonitor ./evil.sh",
    "git config set core.fsmonitor ./evil.sh",
    "git config include.path /tmp/evil.cfg",
    "git config core.sshCommand ./evil.sh",
    "git config user.name x",
    "git -c core.fsmonitor=./evil.sh status",
  ]) {
    const r = s.viaRunner("Bash", { command: c });
    assert.equal(r.status, 2, `${c} should stay blocked`);
  }
  assert.equal(s.viaRunner("Bash", { command: "ln -s a.mjs scripts/lib/b.mjs" }).status, 0, "control: a link inside the worktree");
  assert.equal(s.viaRunner("Write", { file_path: path.join(s.wt, "scripts/lib/ok.mjs") }).status, 0, "control: the grant is on");
  // Outside autonomous work, git config that runs programs is blocked too; ordinary settings and reads are not.
  const { dir } = repo();
  const person = (c) => checkBash(c, { root: dir, cwd: dir, cfg: {} });
  for (const c of ["git config core.fsmonitor ./evil.sh", "git config include.path x", "git config core.sshCommand x", "git config --local core.pager ./x"]) assert.ok(person(c), c);
  for (const c of ["git config user.name x", "git config --get core.fsmonitor", "git config --list"]) assert.equal(person(c), null, c);
});

test("runner-no-login: the runner's git ignores core.fsmonitor and notices git config the leader changed", async () => {
  const { frozenChecks } = await import("../lib/auto/main.mjs");
  const { gitState } = await import("../lib/auto/shared-git.mjs");
  const { dir, g } = repo();
  writeFileSync(path.join(dir, "a.txt"), "a\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  const before = gitState(dir);
  const mark = path.join(tmp("ag-fsm-"), "ran");
  const evil = path.join(path.dirname(mark), "evil.sh");
  writeFileSync(evil, `#!/bin/sh\ntouch "${mark}"\n`);
  chmodSync(evil, 0o755);
  g("config", "core.fsmonitor", evil);
  assert.notDeepEqual(gitState(dir), before, "a changed git config is noticed");
  g("status", "--porcelain");
  assert.ok(existsSync(mark), "control: plain git status runs the fsmonitor program");
  rmSync(mark);
  const frozen = tmp("ag-frozen-");
  mkdirSync(path.join(frozen, "scripts"), { recursive: true });
  for (const f of ["verify", "audit-run", "worktree-deps", "check-secrets"]) writeFileSync(path.join(frozen, "scripts", f), `#!/bin/bash\n${f === "verify" ? 'echo "verify: VERIFIED"' : "exit 0"}\n`);
  writeFileSync(path.join(frozen, "workflow.config.json"), "{}\n");
  await frozenChecks(dir, frozen, g("rev-parse", "HEAD").stdout.trim(), path.join(tmp("ag-judge-"), "judge"), "main");
  assert.equal(existsSync(mark), false, "the runner's git must not run core.fsmonitor");
});
