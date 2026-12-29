// cut-off-wait (T-183): a killed process still answers signal 0 until its parent collects it, which takes a moment on a
// busy machine. The test that Codex is cut at the time limit must wait for that, and must still fail when the process
// stays. The preload below plays both: the ended process goes on answering for the given time.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");

function cutOffTest(answersForMs) {
  const preload = path.join(tempDir("cut-off-"), "slow-to-go.mjs");
  writeFileSync(preload, `const kill = process.kill.bind(process);
let firstAsked;
process.kill = (pid, signal) => {
  try {
    return kill(pid, signal);
  } catch (e) {
    if (signal !== 0 || e.code !== "ESRCH") throw e;
    firstAsked ??= Date.now();
    if (Date.now() - firstAsked < ${answersForMs}) return true;
    throw e;
  }
};
`);
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "NODE_TEST_CONTEXT"));
  const args = ["--import", preload, "--test", "--test-reporter=spec", "--test-name-pattern", "past the time limit codex is cut", "scripts/test/subscription-reviewers.test.mjs"];
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: repo, env, stdio: ["ignore", "pipe", "inherit"] });
    let stdout = "";
    child.stdout.setEncoding("utf8").on("data", (d) => { stdout += d; });
    child.on("error", reject);
    child.on("close", (status) => resolve({ status, stdout }));
  });
}

test("cut-off-wait: the time limit test passes when the cut process is slow to go, and fails when it stays", async () => {
  const [slow, stays] = await Promise.all([cutOffTest("1000"), cutOffTest("Infinity")]);
  assert.match(slow.stdout, /ℹ pass 1\b/, slow.stdout.slice(-1500));
  assert.equal(slow.status, 0);
  assert.match(stays.stdout, /ℹ fail 1\b/, stays.stdout.slice(-1500));
  assert.match(stays.stdout, /the child ended too/);
});
