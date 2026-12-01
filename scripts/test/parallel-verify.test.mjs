import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import net from "node:net";

const script = path.join(import.meta.dirname, "..", "parallel-verify");
const env = (root) => spawnSync(script, [root], { encoding: "utf8", env: { ...process.env, PARALLEL_VERIFY_ENV_ONLY: "1" } });
const parse = (out) => Object.fromEntries(out.trim().split(" ").map((kv) => kv.split("=")));

test("each worktree gets its own ports and container suffix", () => {
  const a = parse(env(mkdtempSync(path.join(tmpdir(), "pmx-pv-a-"))).stdout);
  const b = parse(env(mkdtempSync(path.join(tmpdir(), "pmx-pv-b-"))).stdout);
  assert.notEqual(a.PGPORT, a.APP_PORT);
  assert.notEqual(a.PGPORT, b.PGPORT);
  assert.notEqual(a.PMX_NAME_SUFFIX, b.PMX_NAME_SUFFIX);
  assert.match(a.PMX_NAME_SUFFIX, /^[0-9a-f]{8}$/);
});

test("a port that is already listening is skipped", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-pv-c-"));
  const first = parse(env(dir).stdout);
  const server = net.createServer();
  await new Promise((resolve) => server.listen(Number(first.PGPORT), "127.0.0.1", resolve));
  try {
    const again = parse(env(dir).stdout);
    assert.notEqual(again.PGPORT, first.PGPORT);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
