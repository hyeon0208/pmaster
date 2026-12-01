import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = new URL("../check-config.mjs", import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), "pmx-config-"));

function check(config) {
  const file = join(dir, `${Math.random()}.json`);
  writeFileSync(file, JSON.stringify(config));
  return spawnSync(process.execPath, [script, file], { encoding: "utf8" });
}

test("default config passes", () => {
  const r = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("unknown key fails", () => {
  const r = check({ maxIterations: 10, unknownKey: true });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknownKey/);
});

test("string maxIterations fails", () => {
  const r = check({ maxIterations: "10" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /maxIterations must be integer/);
});

test("maxIterations below 1 fails", () => {
  const r = check({ maxIterations: 0 });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /maxIterations must be >= 1/);
});
