// A fake npm or cp for the dependency install tests (deps-limit): it hangs, leaves a process behind, fails or works.
// Everything a fake starts writes its pid down, and the test process kills what is left of them at its end.
import { after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";
import { commit, sh, tempProject, write } from "./verify-helpers.mjs";

export const LIFE_MS = 40_000; // a hanging install ends by itself after this: only a cut one ends sooner, also on a busy computer
export const LEFT_MS = 60_000; // how long a process that an ended install left holds its output
export const LIMIT = { timeout: 180_000 };
export const NPM_SAID = "npm-output-with-a-registry-login";
export const LOCK = '{"lockfileVersion":3}\n';

const words = (file) => (existsSync(file) ? readFileSync(file, "utf8").split(/\s+/).filter(Boolean) : []);
const alive = (pid) => /^\s*[^Z\s]/.test(spawnSync("ps", ["-o", "stat=", "-p", pid], { encoding: "utf8" }).stdout);
export async function until(ok, ms = 10_000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 100))) if (ok()) return true;
  return ok();
}

const tools = [];
after(() => {
  for (const pid of tools.flatMap((t) => t.pids())) {
    try {
      process.kill(Number(pid), "SIGKILL");
    } catch {} // gone, as it should be
  }
});

// Ignores the signals that ask it to end, and holds the output together with a child. Notes when another one runs at
// the same time.
const HANG = `import { spawn } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
const [pids, overlap] = process.argv.slice(2);
for (const s of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(s, () => {});
const child = spawn("sleep", ["${LIFE_MS / 1000}"], { stdio: "inherit" });
const own = [process.pid, child.pid];
appendFileSync(pids, own.join(" ") + " ");
setInterval(() => {
  const others = readFileSync(pids, "utf8").split(" ").filter(Boolean).map(Number).filter((p) => !own.includes(p));
  for (const p of others) try { process.kill(p, 0); appendFileSync(overlap, "x "); } catch {}
}, 100);
setTimeout(() => process.exit(0), ${LIFE_MS});
`;

// name: npm (makes node_modules in its folder) or cp (makes its last argument). mode: hang, leave, leave-failed or work.
// hangIn: a shell pattern; in a folder that does not match it, a hanging tool works.
export function fakeTool(name, mode, { hangIn = "*" } = {}) {
  const dir = tempDir("dl-tool-");
  const file = (f) => path.join(dir, f);
  const leave = (code) => `sleep ${LEFT_MS / 1000} &\necho $! >> "${file("pids")}"\nexit ${code}`;
  const ends = {
    hang: `case "$PWD" in ${hangIn}) exec "${process.execPath}" "${file("hang.mjs")}" "${file("pids")}" "${file("overlap")}" ;; esac`,
    leave: leave(0),
    "leave-failed": leave(1),
    work: "exit 0",
  };
  mkdirSync(file("bin"));
  writeFileSync(file("hang.mjs"), HANG);
  writeFileSync(file(`bin/${name}`), `#!/bin/sh
echo x >> "${file("calls")}"
to=node_modules
${name === "cp" ? "for to; do :; done" : ""}
mkdir -p "$to/half"
echo "${NPM_SAID}"
echo "${NPM_SAID}" >&2
${ends[mode]}
`);
  chmodSync(file(`bin/${name}`), 0o755);
  const tool = {
    bin: file("bin"),
    path: `${file("bin")}${path.delimiter}${process.env.PATH}`,
    calls: () => words(file("calls")).length,
    pids: () => words(file("pids")),
    overlapped: () => words(file("overlap")).length > 0,
    dead: () => until(() => !tool.pids().some(alive)),
  };
  tools.push(tool);
  return tool;
}

export const cutLine = (folder, sec) => `worktree-deps: ${folder} install cut at the ${sec}s limit, no node_modules`;

export const soon = (start) => assert.ok(Date.now() - start < LIFE_MS - 4000, `took ${Date.now() - start} ms`);

// The hanging tool was started once and is gone with its child, before it would have ended by itself.
export async function assertCut(tool, start) {
  soon(start);
  assert.equal(tool.calls(), 1, "started more than once, or never");
  assert.equal(tool.pids().length, 2, "it did not hang");
  assert.ok(await tool.dead(), "the install or its child is still running");
}

// A project with a lockfile in each folder and a clean worktree of it. installed: the project has node_modules there.
export function worktree(folders, { installed = false } = {}) {
  const dir = tempProject();
  commit(dir, Object.fromEntries(folders.map((f) => [path.join(f, "package-lock.json"), LOCK])));
  if (installed) for (const f of folders) write(dir, path.join(f, "node_modules/x/index.js"), "1\n");
  const wt = path.join(tempDir("dl-wt-"), "wt");
  const add = sh(dir, `git worktree add -q --detach "${wt}"`);
  assert.equal(add.status, 0, add.stderr);
  return { dir, wt, has: (f) => existsSync(path.join(wt, f)) };
}
