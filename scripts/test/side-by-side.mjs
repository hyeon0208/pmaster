// test() for a file whose tests take long and mostly wait for the processes they start. node runs the tests of one file
// one after another; here the file runs again in PARTS processes, each with its share of the tests, and every test takes
// its result from there. A process each, since such tests change process.env. test(name[, options][, fn]) and
// --test-name-pattern work as with node's own test(); how long a test itself took is told below it.
import { test as nodeTest } from "node:test";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

const PARTS = 4;
const part = process.env.PMX_TEST_PART;
delete process.env.PMX_TEST_PART; // not for the processes that a test starts
const inTwo = process.env.PMX_TEST_IN_TWO === "1";
delete process.env.PMX_TEST_IN_TWO;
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
  const child = spawn(process.execPath, [...naming, REPORTER, process.argv[1]], { env: { ...env, PMX_TEST_PART: String(n), ...(inTwo && { PMX_TEST_IN_TWO: "1" }) }, stdio: ["ignore", "inherit", "inherit", "pipe", "ipc"] });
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
  const where = new Error().stack.split("\n").slice(1).find((line) => !line.includes(import.meta.url)).trim(); // node names this file as the place of every test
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

// test() for a file that is too long even so. CI shares the suite by files (scripts/lib/verify/suite-part.mjs), so there two
// files run the tests of <name>.test.mjs, half each: that one and <name>-2.test.mjs, which only imports it. Anywhere else
// the first runs them all and the second none.
const [, own, second] = /([^/\\]+?)(-2)?\.test\.mjs$/.exec(process.argv[1] ?? "") ?? [];
let given = 0;

export function testInTwo(name, ...rest) {
  if (!given) checkSecond();
  const half = given++ % 2;
  if (inTwo ? half === (second ? 1 : 0) : !second) test(name, ...rest);
}

// Without it half of the tests would not run in CI, and nothing would say so.
function checkSecond() {
  const file = `${own}-2.test.mjs`;
  let text = "";
  try {
    text = readFileSync(process.argv[1].replace(/(-2)?\.test\.mjs$/, "-2.test.mjs"), "utf8");
  } catch {}
  if (!text.split("\n").includes(`import "./${own}.test.mjs";`)) throw new Error(`side-by-side: ${file} has to import ./${own}.test.mjs, to run half of its tests in CI`);
  if (second && !inTwo && part === undefined) console.log(`${file}: ${own}.test.mjs runs them all, and only CI shares them between the two`);
}
