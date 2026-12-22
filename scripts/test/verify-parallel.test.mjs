// Acceptance items side by side (verify.parallel, verify.alone): faster, with the same results as one after another.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parallelOf } from "../lib/verify/acceptance.mjs";
import { acceptance, commit, fakeBin, item, lastResult, tempProject, verify, write } from "./verify-helpers.mjs";

const repoRoot = path.join(import.meta.dirname, "..", "..");
const FILE = "product/features/f/acceptance.json";
const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(ok, ms = 20_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (ok()) return true;
  return false;
}

// meet.mjs <me> <other>: passes only while <other> runs at the same time (each waits for the other's file).
const MEET = `import { existsSync, writeFileSync } from "node:fs";
const [me, other] = process.argv.slice(2);
writeFileSync(".pmaster/" + me, "");
const end = Date.now() + 8000;
const look = () => (existsSync(".pmaster/" + other) ? process.exit(0) : Date.now() > end ? process.exit(1) : setTimeout(look, 50));
look();
`;
// log.mjs <me>: writes when it starts and ends.
const LOG = `import { appendFileSync } from "node:fs";
const me = process.argv[2];
appendFileSync(".pmaster/order", "+" + me + "\\n");
setTimeout(() => appendFileSync(".pmaster/order", "-" + me + "\\n"), 400);
`;
// The items are on main already, so nothing here is a new item (no red check): only step 5 runs them.
const project = (config, items) => {
  const dir = tempProject({ "workflow.config.json": JSON.stringify(config), "meet.mjs": MEET, "log.mjs": LOG, [FILE]: acceptance("f", items) });
  commit(dir, { "docs/a.md": "a\n" });
  return dir;
};
const logs = () => ["a", "b", "c", "d"].map((id) => item(id, `node log.mjs ${id}`));
const order = (dir) => read(path.join(dir, ".pmaster", "order")).trim().split("\n");
const oneByOne = (list) => list.every((x, i) => (i % 2 ? x === `-${list[i - 1].slice(1)}` : x[0] === "+"));

test("items-beside: with verify.parallel two items run at the same time, and results keep the order of the file", () => {
  const dir = project({ verify: { parallel: 2 } }, [item("slow", "node meet.mjs x y && sleep 0.5"), item("quick", "node meet.mjs y x"), item("last", "true")]);
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  assert.deepEqual(lastResult(dir).acceptance.map((a) => [a.id, a.status]), [["slow", "pass"], ["quick", "pass"], ["last", "pass"]]);
});

test("serial-by-default: without the setting items run one at a time", () => {
  for (const config of [{}, { verify: { parallel: 1 } }]) {
    const dir = project(config, logs());
    assert.equal(verify(dir).status, 0);
    assert.equal(order(dir).length, 8);
    assert.ok(oneByOne(order(dir)), order(dir).join(" "));
  }
  assert.deepEqual([undefined, 0, -1, 2.5, "3", 1, 4, 1000, "auto"].map((n) => parallelOf({ verify: { parallel: n } }, 4)), [1, 1, 1, 1, 1, 1, 4, 16, 4]);
  assert.equal(parallelOf({ verify: { parallel: "auto" } }, 32), 6);
});

test("alone-items: items in verify.alone never run beside another one", () => {
  for (const [alone, own] of [[["f/b", "f/c"], ["b", "c"]], [["f/*"], ["a", "b", "c", "d"]]]) {
    const dir = project({ verify: { parallel: 4, alone } }, logs());
    assert.equal(verify(dir).status, 0);
    const list = order(dir);
    assert.equal(list.length, 8);
    for (const id of own) assert.equal(list[list.indexOf(`+${id}`) + 1], `-${id}`, list.join(" "));
  }
});

test("alone-items: an entry that matches no item is named in the report", () => {
  const dir = project({ verify: { parallel: 2, alone: ["f/a", "f/typo", "gone/*"] } }, logs());
  const r = verify(dir);
  assert.equal(r.status, 0, r.stdout);
  assert.deepEqual([...r.stdout.matchAll(/verify\.alone names "([^"]+)"/g)].map((m) => m[1]), ["f/typo", "gone/*"]);
});

test("same-verdict: a failing, a flaky and a hung item are judged side by side as they are one after another", () => {
  const items = [item("ok", "true"), item("bad", "echo broken >&2; exit 3"), item("flaky", "test -f .pmaster/again || { touch .pmaster/again; exit 1; }"), item("hung", "sleep 30")];
  const seen = [1, 4].map((parallel) => {
    const dir = project({ verify: { parallel } }, items);
    const r = verify(dir, "", { PMX_VERIFY_LIMIT_SEC: "3" });
    assert.equal(r.status, 1, r.stdout);
    return lastResult(dir).acceptance.map(({ id, status, exitCode, attempts, timedOut }) => ({ id, status, exitCode, attempts, cut: Boolean(timedOut) }));
  });
  assert.deepEqual(seen[1], seen[0]);
  assert.deepEqual(seen[1].map((x) => x.status), ["pass", "fail", "flaky", "inconclusive"]);
});

test("stopped-beside: SIGTERM ends every item that was running and names them", async () => {
  const hang = (id) => item(id, `echo $$ > .pmaster/${id}.pid; exec sleep 60`);
  const dir = project({ verify: { parallel: 3 } }, [hang("one"), hang("two"), hang("three")]);
  const child = spawn("scripts/verify", [], { cwd: dir, env: { ...process.env, PATH: fakeBin(), CI: "", GITHUB_ACTIONS: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" }, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  for (const s of [child.stdout, child.stderr]) s.on("data", (d) => (out += d));
  const closed = new Promise((r) => child.on("close", r));
  const pids = () => ["one", "two", "three"].map((id) => Number(read(path.join(dir, ".pmaster", `${id}.pid`))));
  try {
    assert.ok(await until(() => pids().every(Boolean)), `the three items never ran together: ${out}`);
    const runs = path.join(dir, ".pmaster", "evidence", "_run");
    const running = JSON.parse(read(path.join(runs, readdirSync(runs)[0], "running.json")));
    assert.equal([running.name, ...running.others].length, 3);
  } finally {
    child.kill("SIGTERM");
  }
  assert.equal(await closed, 143);
  for (const id of ["one", "two", "three"]) assert.match(out, new RegExp(`stopped by SIGTERM.*acceptance-f-${id}`));
  const alive = (pid) => /^[^Z]/.test(spawnSync("ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8" }).stdout.trim());
  assert.ok(await until(() => !pids().some(alive), 5000), "an item is still running");
});

test("stopped-beside: when verify itself breaks at one item, the others do not outlive it", async () => {
  // The log of "breaks" cannot be written: its place is taken by a folder the item makes.
  const dir = project({ verify: { parallel: 2 } }, [
    item("stays", "echo $$ > .pmaster/stays.pid; exec sleep 60"),
    item("breaks", "until test -s .pmaster/stays.pid; do sleep 0.1; done; cd .pmaster/evidence/_run/*/logs && mkdir acceptance-f-breaks.log"),
    item("last", "true"),
  ]);
  const r = verify(dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /EISDIR/);
  const pid = Number(read(path.join(dir, ".pmaster", "stays.pid")));
  assert.ok(pid);
  const alive = () => /^[^Z]/.test(spawnSync("ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8" }).stdout.trim());
  assert.ok(await until(() => !alive(), 5000), "the item beside it is still running");
});

test("setting-checked: check:config takes the setting and refuses a wrong one", () => {
  const dir = tempProject();
  const check = (v) => {
    write(dir, "c.json", JSON.stringify({ ...JSON.parse(readFileSync(path.join(repoRoot, "workflow.config.json"), "utf8")), verify: v }));
    return spawnSync("node", [path.join(repoRoot, "scripts", "check-config.mjs"), path.join(dir, "c.json")], { encoding: "utf8" }).status;
  };
  for (const v of [{ parallel: 4 }, { parallel: "auto" }, { alone: ["f/a", "f/*"] }, {}]) assert.equal(check(v), 0, JSON.stringify(v));
  for (const v of [{ parallel: 0 }, { parallel: 17 }, { parallel: "all" }, { alone: ["*"] }, { alone: "f/a" }, { fast: true }]) assert.equal(check(v), 1, JSON.stringify(v));
});
