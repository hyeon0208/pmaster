// Fails when fn takes more CPU time than limitMs. Time on the clock also grows with whatever else the computer does.
import assert from "node:assert/strict";

export function assertCpuUnder(limitMs, fn) {
  const start = process.cpuUsage();
  fn();
  const { user, system } = process.cpuUsage(start);
  const ms = Math.round((user + system) / 1000);
  assert.ok(ms < limitMs, `${ms} ms of CPU time, the limit is ${limitMs}`);
}
