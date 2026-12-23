// deps-limit (T-077): every dependency install that scripts/worktree-deps does has a time limit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { assertCut, cutLine, fakeTool, LEFT_MS, LIMIT, until, worktree } from "./deps-limit-helpers.mjs";
import { write } from "./verify-helpers.mjs";

const depsEnv = (tool, sec = "") => ({ ...process.env, PATH: tool.path, PMX_DEPS_LIMIT_SEC: sec });
const deps = (p, tool, sec) =>
  spawnSync(path.join(p.dir, "scripts", "worktree-deps"), [p.wt], { encoding: "utf8", env: depsEnv(tool, sec), timeout: 25_000 });

test("deps-cut: an npm ci past the limit is cut with its child, its half folder removed and every folder named", LIMIT, async () => {
  const p = worktree([".", "frontend"]);
  const npm = fakeTool("npm", "hang");
  const start = Date.now();
  const r = deps(p, npm, "2");
  await assertCut(npm, start);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const lines = r.stdout.split("\n");
  for (const folder of [".", "frontend"]) assert.ok(lines.includes(cutLine(folder, 2)), `${folder}\n${r.stdout}`);
  assert.ok(!p.has("node_modules") && !p.has("frontend/node_modules"), "a half node_modules is left");
  // The next run does not take the half folder for an installed one.
  const works = fakeTool("npm", "work");
  const again = deps(p, works);
  assert.equal(again.status, 0, again.stdout + again.stderr);
  assert.equal(works.calls(), 2);
});

test("deps-cut: a value that is no lower number of seconds leaves the limit as it is", LIMIT, () => {
  for (const sec of ["0", "-5", "1.5", "x", "9999999"]) {
    const npm = fakeTool("npm", "work");
    const r = deps(worktree(["."]), npm, sec);
    assert.equal(r.status, 0, `${sec}: ${r.stdout}${r.stderr}`);
    assert.equal(npm.calls(), 1, sec);
  }
});

test("deps-copy-cut: a copy past the limit is cut, no other way of copying starts and the part copied is removed", LIMIT, async () => {
  const p = worktree(["."], { installed: true });
  const cp = fakeTool("cp", "hang");
  const start = Date.now();
  const r = deps(p, cp, "2");
  await assertCut(cp, start);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(r.stdout.split("\n").includes(cutLine(".", 2)), r.stdout);
  assert.ok(!p.has("node_modules"), "a part of node_modules is left");
});

for (const [mode, code] of [["leave", 0], ["leave-failed", 1]]) {
  test(`deps-leftover: an install that ended with ${code} is not waited for when a process it left holds the output`, LIMIT, async () => {
    const p = worktree(["."]);
    const npm = fakeTool("npm", mode);
    const r = deps(p, npm);
    assert.equal(r.status, code, `${r.error ?? ""}${r.stdout}${r.stderr}`);
    assert.equal(/^worktree-deps: \. install failed, node_modules left$/m.test(r.stdout), code !== 0, r.stdout);
    assert.ok(p.has("node_modules/half"), "the installed folder is gone");
    assert.equal(npm.pids().length, 1);
    assert.ok(await npm.dead(), "the process it left is still running");
  });
}

test("deps-leftover: prove-check does not wait for it in any of its installs", LIMIT, async () => {
  const p = worktree(["."]);
  const npm = fakeTool("npm", "leave");
  const patch = (name) => {
    write(p.dir, `.pmaster/${name}.patch`, `diff --git a/${name} b/${name}\nnew file mode 100644\n--- /dev/null\n+++ b/${name}\n@@ -0,0 +1 @@\n+x\n`);
    return path.join(p.dir, ".pmaster", `${name}.patch`);
  };
  const args = ["--check", patch("check"), "--repro", patch("repro"), "--run", "! { test -f check && test -f repro; }", "--base", "HEAD"];
  const r = spawnSync(path.join(p.dir, "scripts", "prove-check"), args, { cwd: p.dir, encoding: "utf8", env: depsEnv(npm), timeout: LEFT_MS - 5000 });
  assert.match(r.stdout, /^prove-check: PROVEN/, `${r.error ?? ""}${r.stdout}${r.stderr}`);
  assert.equal(npm.pids().length, 3);
  assert.ok(await npm.dead(), "a process that an install left is still running");
});

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  test(`deps-stopped: an install stopped by ${signal} leaves no process and no half folder, and starts no other`, LIMIT, async () => {
    const p = worktree([".", "frontend"]);
    const npm = fakeTool("npm", "hang");
    const child = spawn(path.join(p.dir, "scripts", "worktree-deps"), [p.wt], { env: depsEnv(npm), detached: true, stdio: "ignore" });
    const ended = new Promise((resolve) => child.on("exit", (code, sig) => resolve(sig ?? code)));
    assert.ok(await until(() => npm.pids().length === 2, 30_000), "the install did not start");
    const start = Date.now();
    process.kill(-child.pid, signal);
    assert.notEqual(await ended, 0);
    await assertCut(npm, start);
    assert.ok(!p.has("node_modules") && !p.has("frontend/node_modules"), "a half node_modules is left");
  });
}
