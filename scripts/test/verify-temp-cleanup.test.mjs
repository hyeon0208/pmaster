// verify-temp-cleanup (T-070): what the commands of scripts/verify leave in the temp folder is removed. Before, test
// fixtures piled up there (142 GB in a day) until the disk was full.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { sh } from "../lib/verify/run.mjs";
import { tempDir } from "./temp-dir.mjs";
import { acceptance, commit, fakeBin, item, tempProject } from "./verify-helpers.mjs";

const LEAVE = 'd=$(mktemp -d "$TMPDIR/left-XXXXXX"); echo x > "$d/file"; echo "made $d"';
const madeIn = (r) => /^made (.+)$/m.exec(r.output)[1];
const until = async (ok, ms = 10_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 50))) if (ok()) return true;
  return ok();
};
// scripts/verify with its temp folder in a folder that also holds a file of someone else.
const inTemp = () => {
  const base = tempDir("vtc-base-");
  mkdirSync(path.join(base, "other"));
  writeFileSync(path.join(base, "other", "keep"), "x");
  return { base, env: { ...process.env, PATH: fakeBin(), TMPDIR: base, CI: "", GITHUB_ACTIONS: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" } };
};

test("temp-removed: each command has its own temp folder, gone after a pass, a failure and a timeout", async () => {
  const dir = tempDir("vtc-");
  const [pass, fail] = await Promise.all([sh(LEAVE, dir), sh(`${LEAVE}; exit 3`, dir)]);
  const hung = await sh(`${LEAVE}; exec sleep 60`, dir, 1);
  assert.deepEqual([pass.status, fail.status], [0, 3]);
  assert.ok(hung.timedOut);
  const parents = [pass, fail, hung].map((r) => path.dirname(madeIn(r)));
  assert.equal(new Set(parents).size, 3);
  for (const p of parents) assert.ok(!existsSync(p), p);
});

test("verify-leaves-nothing: a whole scripts/verify leaves nothing in the temp folder and touches nothing else there", () => {
  const dir = tempProject();
  commit(dir, { "product/features/f/acceptance.json": acceptance("f", ["a", "b", "c"].map((id) => item(id, `${LEAVE}; test -f done`))) }, "test: criteria");
  commit(dir, { done: "x", "package.json": JSON.stringify({ private: true, scripts: { "test:scripts": LEAVE, "check:config": LEAVE, "check:docs": LEAVE } }) });
  const { base, env } = inTemp();
  const r = spawnSync("scripts/verify", ["--all"], { cwd: dir, encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /3 acceptance items, 3 red checks/);
  assert.deepEqual(readdirSync(base), ["other"]);
  assert.ok(existsSync(path.join(base, "other", "keep")));
});

test("verify-leaves-nothing: also when verify is stopped from outside", async () => {
  const dir = tempProject({ "product/features/f/acceptance.json": acceptance("f", [item("a", `${LEAVE}; touch .pmaster/started; exec sleep 60`), item("b", "true"), item("c", "true")]) });
  const { base, env } = inTemp();
  const v = spawn("scripts/verify", ["--all"], { cwd: dir, env, stdio: "ignore" });
  const ended = new Promise((r) => v.on("exit", r));
  const started = await until(() => existsSync(path.join(dir, ".pmaster", "started")), 30_000);
  const used = readdirSync(base).length;
  v.kill("SIGTERM");
  await ended;
  assert.ok(started);
  assert.ok(used > 1, "control: it was using the folder");
  assert.deepEqual(readdirSync(base), ["other"]);
});

test("tests-clean-up: the tests with the largest fixtures leave nothing when a file is run on its own", () => {
  for (const file of ["verify-base.test.mjs", "pmx-update-guard.test.mjs"]) {
    const { base, env } = inTemp();
    const { NODE_TEST_CONTEXT: _, ...clean } = env;
    const r = spawnSync(process.execPath, ["--test", path.join(import.meta.dirname, file)], { encoding: "utf8", env: { ...clean, PATH: process.env.PATH } });
    assert.equal(r.status, 0, r.stdout);
    assert.deepEqual(readdirSync(base).filter((n) => /^pmx-(verify|update)-/.test(n)), [], file);
  }
});
