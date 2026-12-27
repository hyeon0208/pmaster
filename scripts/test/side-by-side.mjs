// test() for a file whose tests take long and mostly wait for the processes they start. node runs the tests of one file
// one after another; here the file runs again in PARTS processes, each with its share of the tests, and every test takes
// its result from there. A process each, since such tests change process.env. test(name[, options][, fn]) and
// --test-name-pattern work as with node's own test(); how long a test itself took is told below it.
import { test as nodeTest } from "node:test";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const PARTS = 4;
const part = process.env.PMX_TEST_PART;
delete process.env.PMX_TEST_PART; // not for the processes that a test starts
const REPORTER = `--test-reporter=${new URL("side-by-side-reporter.mjs", import.meta.url).href}`;
const parts = [];
const names = new Set();

// A part ends with the process that started it, however that one ends.
if (part !== undefined) {
  if (!process.channel) throw new Error("PMX_TEST_PART is only for the processes that side-by-side.mjs starts: unset it"); // else most tests would not run, and nothing would say so
  process.on("disconnect", () => process.exit(1));
  process.channel.unref();
}

// The options that name tests, written as --option=value or as two words.
const naming = process.execArgv.flatMap((a, i, all) => {
  const [, option, value] = /^(--test-(?:name|skip)-pattern)(?:=(.*))?$/s.exec(a) ?? [];
  return option ? [`${option}=${value ?? all[i + 1]}`] : [];
});

// Starts one part. What it returns gives the result of a test by its name.
function start(n) {
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const child = spawn(process.execPath, [...naming, REPORTER, process.argv[1]], { env: { ...env, PMX_TEST_PART: String(n) }, stdio: ["ignore", "inherit", "inherit", "pipe", "ipc"] });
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

export function test(name, ...rest) {
  // The results go by name, so a second test of that name could take the result of the first.
  if (typeof name !== "string" || names.has(name)) throw new Error(`side-by-side: every test needs a name of its own: ${name}`);
  const n = names.size % PARTS;
  names.add(name);
  if (part !== undefined) {
    if (n === Number(part)) nodeTest(name, ...rest);
    return;
  }
  const where = new Error().stack.split("\n")[2].trim(); // node names this file as the place of every test
  nodeTest(name, async (t) => {
    // The first test that node picks starts them all.
    if (!parts.length) for (let i = 0; i < PARTS; i++) parts.push(start(i));
    const r = await parts[n](name);
    if (r.ms !== undefined) t.diagnostic(`took ${Math.round(r.ms)} ms itself`);
    if (r.skip !== undefined) t.skip(r.skip);
    if (r.todo !== undefined) t.todo(r.todo);
    if (r.error) throw new Error(`${r.error}\nthe test is ${where}`);
  });
}
