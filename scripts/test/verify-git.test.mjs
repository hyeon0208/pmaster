// verify's file lists keep non-ASCII names as they are (git quotes them as "\352..." without -z).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { changedFiles, filesAt, git } from "../lib/verify/git.mjs";

test("changedFiles and filesAt return Korean file names unquoted", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-git-"));
  const run = (c) => execSync(c, { cwd: dir, stdio: "pipe" });
  run("git init -q && git -c user.email=t@t -c user.name=t commit -q --allow-empty -m base");
  const base = git(dir, ["rev-parse", "HEAD"]).out;
  mkdirSync(path.join(dir, "기능"));
  writeFileSync(path.join(dir, "기능", "테스트.test.mjs"), "x\n");
  run("git add -A && git -c user.email=t@t -c user.name=t commit -q -m a");
  writeFileSync(path.join(dir, "새 파일.md"), "y\n");
  assert.deepEqual(changedFiles(dir, base).sort(), ["기능/테스트.test.mjs", "새 파일.md"].sort());
  assert.deepEqual(filesAt(dir, "HEAD", "."), ["기능/테스트.test.mjs"]);
});
