// test() for a file whose tests take long and mostly wait for the processes they start. node runs the tests of one file
// one after another; here the file runs again in PARTS processes, each with its share of the tests, and every test takes
// its result from there. A process each, since such tests change process.env. Names, files and --test-name-pattern stay
// as with node's own test().
import { test as nodeTest } from "node:test";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const PARTS = 4;
const part = process.env.PMX_TEST_PART;
delete process.env.PMX_TEST_PART; // not for the processes that a test starts
const REPORTER = `--test-reporter=${new URL("side-by-side-reporter.mjs", import.meta.url).href}`;
const parts = [];
let count = 0;

// Starts one part. What it returns gives the result of a test by its name.
function start(n) {
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const named = process.execArgv.filter((a) => /^--test-(name|skip)-pattern=/.test(a));
  const child = spawn(process.execPath, [...named, REPORTER, process.argv[1]], { env: { ...env, PMX_TEST_PART: String(n) }, stdio: ["ignore", "inherit", "inherit", "pipe"] });
  process.on("exit", () => child.kill());
  const results = new Map();
  const waiting = new Map();
  let ended;
  createInterface({ input: child.stdio[3] }).on("line", (line) => {
    const r = JSON.parse(line);
    results.set(r.name, r);
    waiting.get(r.name)?.(r);
  });
  child.on("close", (code, signal) => {
    ended = { error: `its process ended without a result (${signal ?? `exit code ${code}`})` };
    for (const answer of waiting.values()) answer(ended); // one that has its answer keeps it
    // An error outside the tests fails the file, as it does with node's own test().
    if (code !== 0 && ![...results.values()].some((r) => r.error)) {
      console.error(`side-by-side: a part of the tests failed outside a test (${signal ?? `exit code ${code}`})`);
      process.exitCode = 1;
    }
  });
  return (name) => new Promise((resolve) => {
    if (results.has(name) || ended) resolve(results.get(name) ?? ended);
    else waiting.set(name, resolve);
  });
}

export function test(name, fn) {
  const n = count++ % PARTS;
  if (part !== undefined) {
    if (n === Number(part)) nodeTest(name, fn);
    return;
  }
  nodeTest(name, async (t) => {
    // The first test that node picks starts them all.
    if (!parts.length) for (let i = 0; i < PARTS; i++) parts.push(start(i));
    const r = await parts[n](name);
    if (r.error) throw new Error(r.error);
    if (r.skip) t.skip(r.skip);
  });
}
