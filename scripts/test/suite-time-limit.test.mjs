// The whole suite takes more than 20 minutes on a slow or busy computer: verify gives a check that works 40 (T-209).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { runCheck } from "../lib/verify/checks.mjs";
import { assertCpuUnder } from "./cpu-time.mjs";
import { tempDir } from "./temp-dir.mjs";

// verify's timers run SPEED times as fast, so a minute of its limits takes 0.6 s here.
const SPEED = 100;
async function fast(fn) {
  const { setTimeout: timeout, setInterval: interval } = globalThis;
  globalThis.setTimeout = (f, ms, ...rest) => timeout(f, ms / SPEED, ...rest);
  globalThis.setInterval = (f, ms, ...rest) => interval(f, ms / SPEED, ...rest);
  try {
    return await fn();
  } finally {
    Object.assign(globalThis, { setTimeout: timeout, setInterval: interval });
  }
}
const check = (code) => {
  const dir = tempDir("pmx-limit-");
  return runCheck({ name: "x", cwd: ".", cmd: `node -e "${code}"`, needs: [] }, dir, path.join(dir, "x.log"));
};
const works = (minutes) => check(`const e = Date.now() + ${(minutes * 60_000) / SPEED}; while (Date.now() < e);`);

test("suite-limit: a check that works for 25 minutes passes, one without an end is cut after 40, a hung one before", async () => {
  // Alone and with a shorter idle limit: verify's look at the processes cannot keep up with this speed on a busy computer.
  process.env.PMX_VERIFY_IDLE_SEC = "60";
  const hung = await fast(() => check(`setTimeout(() => {}, ${(100 * 60_000) / SPEED})`)).finally(() => delete process.env.PMX_VERIFY_IDLE_SEC);
  assert.equal(hung.status, "inconclusive");
  assert.equal(hung.timedOut.idle, true);
  const [long, endless] = await fast(() => Promise.all([works(25), works(100)]));
  assert.equal(long.status, "pass", long.reason);
  assert.equal(endless.status, "inconclusive");
  assert.equal(endless.timedOut.idle, false);
  assert.equal(endless.timedOut.afterSec, 2400);
});

test("judged-by-cpu: waiting does not count, work past the limit fails and says how long it took", () => {
  const wait = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 600);
  const work = () => {
    for (const start = process.cpuUsage().user; process.cpuUsage().user - start < 400_000; );
  };
  assertCpuUnder(300, wait);
  assert.throws(() => assertCpuUnder(300, work), /\d+ ms of CPU time/);
});

test("judged-by-cpu: the guard's tests of how long it takes all measure it so, with the same limits", () => {
  const guard = readFileSync(new URL("guard.test.mjs", import.meta.url), "utf8");
  assert.equal(guard.match(/assertCpuUnder\(2000, /g)?.length, 5);
  assert.equal(guard.match(/assertCpuUnder\(1000, /g)?.length, 1);
  assert.doesNotMatch(guard, /performance\.now\(\) - \w+ </);
});
