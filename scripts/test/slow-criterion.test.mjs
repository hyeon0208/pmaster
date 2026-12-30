// slow-criterion (T-242): an acceptance item that is only slow is not cut before the 40 minutes that the checks have too.
// The real scripts/verify runs with a clock that is FAST times as fast: a timeout of a minute or longer ends that much
// sooner. The commands themselves (sleep) and the look for hung processes keep the usual speed.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { tempDir } from "./temp-dir.mjs";
import { acceptance, commit, item, lastResult, tempProject, verify } from "./verify-helpers.mjs";

const FAST = 150; // the 10 minutes of before are 4 seconds, 40 minutes are 16
const SLOW = "sleep 7"; // 17 minutes
const ENDLESS = "sleep 60"; // two and a half hours

const clock = path.join(tempDir("pmx-fast-clock-"), "clock.mjs");
writeFileSync(clock, `const usual = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms, ...rest) => usual(fn, ms >= 60_000 ? ms / ${FAST} : ms, ...rest);
`);
const verifyFast = (dir) => {
  const r = verify(dir, "--base main", { NODE_OPTIONS: `--import=${clock}` });
  return { code: r.status, out: r.stdout + r.stderr, result: lastResult(dir) };
};
const criteria = (one, others = "true") => ({ "product/features/demo/acceptance.json": acceptance("demo", [item("one", one), item("two", others), item("three", others)]) });
const FIX = { "app.js": "1\n" };
const first = (rows) => rows.find((r) => r.id === "one");

test("slow-passes: an item that ends after more than ten minutes passes", () => {
  const dir = tempProject(criteria(SLOW));
  commit(dir, FIX);
  const { code, out, result } = verifyFast(dir);
  assert.equal(first(result.acceptance).status, "pass", out);
  assert.equal(result.verdict, "VERIFIED", out);
  assert.equal(code, 0, out);
});

test("slow-red: a new item that fails only after more than ten minutes where the fix is missing is red", () => {
  const dir = tempProject();
  commit(dir, criteria(`[ -f app.js ] || { ${SLOW}; echo no app yet; exit 1; }`, "[ -f app.js ]"), "criteria");
  commit(dir, FIX, "the fix");
  const { code, out, result } = verifyFast(dir);
  assert.equal(first(result.red).status, "pass", out);
  assert.equal(result.verdict, "VERIFIED", out);
  assert.equal(code, 0, out);
});

test("endless-cut: an item that does not end is cut after 40 minutes and is no pass", () => {
  const dir = tempProject(criteria(ENDLESS));
  commit(dir, FIX);
  const { code, out, result } = verifyFast(dir);
  const { status, timedOut } = first(result.acceptance);
  assert.equal(status, "inconclusive", out);
  assert.equal(timedOut.afterSec, 2400, out);
  assert.equal(timedOut.idle, false, out);
  assert.equal(result.verdict, "INCONCLUSIVE", out);
  assert.equal(code, 2, out);
});
