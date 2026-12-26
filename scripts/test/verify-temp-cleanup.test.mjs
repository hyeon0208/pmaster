// verify-temp-cleanup (T-070): what the commands of scripts/verify leave in the temp folder is removed. Before, test
// fixtures piled up there (142 GB in a day) until the disk was full.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isToolError, sh } from "../lib/verify/run.mjs";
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

// Runs fn with TMPDIR of this process at dir, which sh makes its temp folders in, and returns what it wrote to stderr.
async function withTemp(dir, fn) {
  const { TMPDIR } = process.env;
  const { error } = console;
  const said = [];
  process.env.TMPDIR = dir;
  console.error = (m) => said.push(m);
  try {
    return { r: await fn(), said: said.join("\n") };
  } finally {
    console.error = error;
    if (TMPDIR === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = TMPDIR;
  }
}

test("temp-problems: a folder that cannot be removed is named and changes no result", async () => {
  const base = tempDir("vtc-");
  const { r, said } = await withTemp(base, () => sh('mkdir "$TMPDIR/ro" && touch "$TMPDIR/ro/f" && chmod 500 "$TMPDIR/ro"', base));
  const [left] = readdirSync(base);
  assert.equal(r.status, 0, r.output);
  assert.ok(left, "control: it could not be removed");
  chmodSync(path.join(base, left, "ro"), 0o700); // so that tempDir can remove it
  assert.ok(said.includes(path.join(base, left)), said);
});

test("temp-problems: when no temp folder can be made, the command is not judged as failing code", async () => {
  const { r } = await withTemp(path.join(tempDir("vtc-"), "missing"), () => sh("true", "."));
  assert.ok(isToolError(r.status, r.output));
  assert.match(r.output, /could not make a temp folder/);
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

test("tests-clean-up: a test process removes the folders tempDir gave it when it ends, also after a failure", () => {
  const { base, env } = inTemp();
  const code = `import { writeFileSync } from "node:fs";
    import { tempDir } from ${JSON.stringify(path.join(import.meta.dirname, "temp-dir.mjs"))};
    for (const p of ["a-", "b-"]) { const d = tempDir(p); writeFileSync(d + "/f", "x"); console.log(d); }
    throw new Error("a failing test");`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8", env });
  assert.equal(r.status, 1);
  assert.equal(r.stdout.trim().split("\n").length, 2, "control: two folders were made");
  assert.deepEqual(readdirSync(base), ["other"]);
});

test("own-run-leaves-nothing: a test file run on its own leaves nothing, nor does what its code makes in the temp folder", () => {
  const { base, env } = inTemp();
  delete env.NODE_TEST_CONTEXT; // else the inner node --test runs nothing
  const file = path.join(import.meta.dirname, "check-versions.test.mjs");
  const r = spawnSync(process.execPath, ["--test", file], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /^ℹ pass 0$/m, "control: it ran tests");
  const code = `import { mkdtempSync } from "node:fs";
    import { tmpdir } from "node:os";
    import { tempDir } from ${JSON.stringify(path.join(import.meta.dirname, "temp-dir.mjs"))};
    tempDir("a-");
    console.log(mkdtempSync(tmpdir() + "/code-under-test-"));`;
  const c = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8", env });
  assert.match(c.stdout, /code-under-test-/, c.stderr);
  assert.deepEqual(readdirSync(base), ["other"]);
});

test("left-folder-named: a folder that cannot be removed is named when the test process ends, and changes no result", () => {
  const { env } = inTemp();
  const code = `import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
    import { tempDir } from ${JSON.stringify(path.join(import.meta.dirname, "temp-dir.mjs"))};
    const d = tempDir("a-") + "/ro";
    mkdirSync(d);
    writeFileSync(d + "/f", "x");
    chmodSync(d, 0o500);
    console.log(d);`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8", env });
  const ro = r.stdout.trim();
  assert.ok(existsSync(ro), "control: it could not be removed");
  chmodSync(ro, 0o700); // so that this process can remove it
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stderr.includes(path.dirname(path.dirname(ro))), `the left folder is not named: ${r.stderr}`);
});

// Whatever way a test makes its temp folders, they are under the folder of its process once temp-dir.mjs is loaded.
const loadsTempDir = (file, seen = new Set()) => {
  if (file === "temp-dir.mjs") return true;
  if (seen.has(file)) return false;
  seen.add(file);
  const text = readFileSync(path.join(import.meta.dirname, file), "utf8");
  return [...text.matchAll(/^(?:import|\}) .*?"\.\/([^"/]+\.mjs)";/gm)].some(([, next]) => loadsTempDir(next, seen));
};

test("every-test-loads-temp-dir: directly or through a helper, so its temp folders go when it ends", () => {
  assert.equal(loadsTempDir("terminal-screen.mjs"), false, "control: a file that does not load it");
  assert.equal(loadsTempDir("verify-helpers.mjs"), true, "control: a helper that loads it");
  const bad = readdirSync(import.meta.dirname).filter((f) => f.endsWith(".test.mjs") && !loadsTempDir(f));
  assert.deepEqual(bad, [], 'add import "./temp-dir.mjs" (or make temp folders with its tempDir(prefix))');
});

test("direct-temp-refused: every test makes its temp folders with tempDir", () => {
  const direct = /\bmkdtemp(Sync)?\([^;]*?\btmpdir\(\)/;
  for (const c of ['mkdtempSync(path.join(os.tmpdir(), "x-"))', 'mkdtempSync(tmpdir() + "/x-")', "mkdtemp(`${tmpdir()}/x-`)"]) assert.match(c, direct, "control");
  const bad = readdirSync(import.meta.dirname).filter((f) => f.endsWith(".mjs") && !["temp-dir.mjs", path.basename(import.meta.filename)].includes(f))
    .filter((f) => direct.test(readFileSync(path.join(import.meta.dirname, f), "utf8")));
  assert.deepEqual(bad, [], "use tempDir(prefix) of scripts/test/temp-dir.mjs instead of mkdtemp in the system temp folder");
});
