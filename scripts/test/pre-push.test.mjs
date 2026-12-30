import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

const repoRoot = path.resolve(import.meta.dirname, "..", "..");
const zero = "0".repeat(40);

// A throwaway repo with the guard module and its own config. CLAUDE_PROJECT_DIR points elsewhere on purpose:
// the hook must read the config of the repository being pushed, not of the session.
function repo(cfg) {
  const dir = tempDir("pmx-hooks-");
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t"], { cwd: dir });
  cpSync(path.join(repoRoot, "scripts", "lib"), path.join(dir, "scripts", "lib"), { recursive: true });
  if (cfg) writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify(cfg));
  return dir;
}
const env = { ...process.env, CLAUDE_PROJECT_DIR: repoRoot };

const TEAM = { git: { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false } };
const FAST = { git: { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false } };
// line may be a function of the repo, to name real commits made by setup.
function prePush(line, cfg = TEAM, setup, as = env) {
  const dir = repo(cfg);
  try {
    const shas = setup?.(dir);
    // The branch rules are under test, not the secret scan that follows them.
    if (setup) writeFileSync(path.join(dir, "scripts", "check-secrets"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
    return spawnSync("bash", [path.join(repoRoot, ".githooks", "pre-push")], { cwd: dir, input: typeof line === "function" ? line(shas) : line, encoding: "utf8", env: as });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("pushing to main with team (gitflow) is refused", () => {
  const r = prePush("refs/heads/feat/x abc refs/heads/main def\n");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /push to main is blocked/);
});

test("pushing to dev is refused", () => {
  const r = prePush(`refs/heads/feat/x abc refs/heads/dev ${zero}\n`);
  assert.equal(r.status, 1);
});

test("deleting main or dev is refused, even when main pushes are allowed", () => {
  assert.equal(prePush(`(delete) ${zero} refs/heads/dev abc\n`).status, 1);
  assert.equal(prePush(`(delete) ${zero} refs/heads/main abc\n`, FAST).status, 1);
});

// The second layer for forms the guard does not read (resume-record). A person may clean up what an old run left.
test("the record of an autonomous run is not written or removed by an agent's push", () => {
  const push = (session) => {
    const { CLAUDECODE, CODEX_THREAD_ID, ...person } = env;
    const line = `(delete) ${zero} refs/pmx-auto/20261223-000000 abc\n`;
    return prePush(line, TEAM, undefined, { ...person, ...session });
  };
  for (const session of [{ CLAUDECODE: "1" }, { CODEX_THREAD_ID: "t" }]) {
    assert.equal(push(session).status, 1);
    assert.match(push(session).stderr, /refs\/pmx-auto/);
  }
  assert.equal(push({}).status, 0);
});

// Two real commits on main: a, then b on top of it; c is a sibling of b (a rewrite).
const history = (dir) => {
  const run = (c) => spawnSync("bash", ["-c", c], { cwd: dir, encoding: "utf8" }).stdout.trim();
  run("git commit -q --allow-empty -m a");
  const a = run("git rev-parse HEAD");
  run("git commit -q --allow-empty -m b");
  const b = run("git rev-parse HEAD");
  run(`git checkout -q -b other ${a} && git commit -q --allow-empty -m c`);
  return { a, b, c: run("git rev-parse HEAD") };
};

test("fast: a person may push main as a fast-forward, read from the pushed repo; needPR or team refuses it", () => {
  const ff = ({ a, b }) => `refs/heads/main ${b} refs/heads/main ${a}\n`;
  const allowed = prePush(ff, FAST, history);
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.doesNotMatch(allowed.stderr, /blocked/);
  assert.equal(prePush(ff, { git: { ...FAST.git, mode: "custom", needPR: true } }, history).status, 1);
  assert.equal(prePush(ff, TEAM, history).status, 1);
  assert.equal(prePush(ff, null, history).status, 0, "no workflow.config.json is fast");
});

test("a force push to main is refused even in fast (not a fast-forward, or the remote commit is unknown)", () => {
  const r = prePush(({ b, c }) => `refs/heads/main ${c} refs/heads/main ${b}\n`, FAST, history);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not a fast-forward \(force pushes to main\/dev are never allowed\)/);
  assert.equal(prePush(({ b }) => `refs/heads/main ${b} refs/heads/main ${"f".repeat(40)}\n`, FAST, history).status, 1);
});

// verify-needs-base (T-082): what only this computer's git shows for a commit is not what the push sends.
for (const [mark, show] of [
  ["git replace", (run, sha, parent) => run(`git replace ${sha} $(git commit-tree ${sha}^{tree} ${parent ? `-p ${parent}` : ""} -m shown)`)],
  [".git/info/grafts", (run, sha, parent) => run(`mkdir -p .git/info && echo "${sha} ${parent}" > .git/info/grafts`)],
]) {
  test(`push-real-history: ${mark} does not make a force push look like a fast-forward, nor the other way round`, () => {
    // The variables that turn the marks off are inherited inside verify; the hook has to set them itself.
    const { GIT_NO_REPLACE_OBJECTS, GIT_GRAFT_FILE, ...plain } = env;
    const shown = (sha, parent) => (dir) => {
      const shas = history(dir);
      const run = (c) => spawnSync("bash", ["-c", c], { cwd: dir, encoding: "utf8", env: plain }).stdout.trim();
      show(run, shas[sha], shas[parent] ?? "");
      const seen = run(`git merge-base --is-ancestor ${parent ? shas.b : shas.a} ${shas[sha]} && echo yes || echo no`);
      assert.equal(seen, parent ? "yes" : "no", "the mark works");
      return shas;
    };
    const forced = prePush(({ b, c }) => `refs/heads/main ${c} refs/heads/main ${b}\n`, FAST, shown("c", "b"), plain);
    assert.equal(forced.status, 1);
    assert.match(forced.stderr, /not a fast-forward/);
    const straight = prePush(({ a, b }) => `refs/heads/main ${b} refs/heads/main ${a}\n`, FAST, shown("b", ""), plain);
    assert.equal(straight.status, 0, straight.stderr);
  });
}

test("a feature branch is not refused by the branch check", () => {
  assert.doesNotMatch(prePush("refs/heads/feat/x abc refs/heads/feat/x def\n").stderr, /blocked/);
});

test("pre-commit refuses a staged .env file but not .env.example", () => {
  const dir = repo();
  try {
    writeFileSync(path.join(dir, ".env"), "TOKEN=x\n");
    writeFileSync(path.join(dir, ".env.example"), "TOKEN=\n");
    spawnSync("git", ["add", ".env", ".env.example"], { cwd: dir });
    const r = spawnSync("bash", [path.join(repoRoot, ".githooks", "pre-commit")], { cwd: dir, encoding: "utf8", env });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /\.env files are staged/);
    assert.doesNotMatch(r.stderr, /\.env\.example/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
