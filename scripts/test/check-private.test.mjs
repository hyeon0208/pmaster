import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// oss-docs O3: tracked files must not hold personal paths. Paths are built here so this file does not match itself.
const script = path.join(import.meta.dirname, "..", "check-private.mjs");
const mac = ["", "Users", "someone", "app"].join("/");
const linux = ["", "home", "someone", "app"].join("/");
const work = "~" + "/work/app";

function repo(files, untracked = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), "check-private-"));
  const git = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  git("init", "-q");
  for (const [name, text] of Object.entries(files)) { mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); writeFileSync(path.join(dir, name), text); }
  git("add", "-A");
  for (const [name, text] of Object.entries(untracked)) { mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); writeFileSync(path.join(dir, name), text); }
  return dir;
}
const run = (dir) => spawnSync(process.execPath, [script, dir], { encoding: "utf8" });

test("clean tracked files pass, including placeholders and relative paths that contain home/", () => {
  const r = run(repo({ "a.md": "see /Users/<name>/x and src/pages/home/good.ts and ./home/x\n" }));
  assert.equal(r.status, 0, r.stderr);
});

test("a macOS, Linux or home work-folder path in a tracked file fails with file:line", () => {
  for (const p of [mac, linux, work]) {
    const r = run(repo({ "docs/a.md": `line one\nrun \`cd ${p}\`\n` }));
    assert.equal(r.status, 1, p);
    assert.match(r.stderr, /docs\/a\.md:2:/, p);
    assert.match(r.stderr, /relative path or a <placeholder>/);
  }
});

test("a file:// URL to a home folder fails", () => {
  assert.equal(run(repo({ "a.md": "open file://" + mac + "\n" })).status, 1);
});

test("names in .pmaster/private-names.txt are matched case-insensitively; blank and # lines are ignored", () => {
  const files = { "a.md": "made for SecretProject\n", ".pmaster/private-names.txt": "# my names\n\nsecretproject\n" };
  const dir = repo({ "a.md": files["a.md"] }, { ".pmaster/private-names.txt": files[".pmaster/private-names.txt"] });
  const r = run(dir);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /a\.md:1:/);
});

test("without the names file only paths are checked", () => {
  assert.equal(run(repo({ "a.md": "made for SecretProject\n" })).status, 0);
});

test("untracked files and binary files are ignored", () => {
  const dir = repo({ "img.bin": Buffer.concat([Buffer.from([0, 1, 2]), Buffer.from(mac)]) }, { "notes.md": mac + "\n" });
  assert.equal(run(dir).status, 0);
});
