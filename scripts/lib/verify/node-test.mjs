// structured-test-report: node's own test report, used only to name a failure (signature.mjs failureOf). The runs that
// decide pass or fail are never changed (run.mjs): after a command finally failed, it runs once more with a reporter
// added through NODE_OPTIONS (node-test-report.mjs writes each failure to a file in the evidence) and a module that
// takes it away again inside the tests (node-test-env.cjs, loaded with --require so test files keep the CommonJS loader
// and its require hooks). That run's exit code and output are ignored; a run node refuses simply leaves no report.
// node puts NODE_OPTIONS' reporters and destinations before the command line's and pairs them in order, so the reporter
// is added when the command (and an npm script it names) has no reporter (spec to stdout, ours to stderr) or one
// reporter without a destination (ours to stderr, theirs to stdout), and not otherwise.
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const REPORTER = pathToFileURL(path.join(import.meta.dirname, "node-test-report.mjs")).href;
const RESTORE = path.join(import.meta.dirname, "node-test-env.cjs");

// `--test` as a word of its own: after a start, space, quote, bracket or shell separator, before an end, space, "=",
// quote, bracket or separator. Not --test-name-pattern; and only where node runs (not cargo test --test api).
const NODE_TEST = /(?:^|[\s"'(;&|])--test(?=$|[\s"'=);&|])/;
const runsNodeTest = (text) => NODE_TEST.test(text) && /\bnode\b/.test(text);

// The scripts of the package.json in cwd that the command runs by name (npm run x, npm run-script x, npm test, npm t).
function npmScripts(cmd, cwd) {
  let scripts = {};
  try {
    scripts = JSON.parse(readFileSync(path.join(cwd, "package.json"), "utf8")).scripts ?? {};
  } catch {}
  const names = [...cmd.matchAll(/\bnpm\s+(?:-\S+\s+)*(?:run(?:-script)?\s+(?:-\S+\s+)*([^\s;&|)"'-][^\s;&|)"']*)|(?:test|t)(?=$|[\s;&|)"']))/g)].map((m) => m[1] ?? "test");
  return names.map((n) => scripts[n]).filter((s) => typeof s === "string");
}

const quoted = (p) => (/\s/.test(p) ? `"${p}"` : p);

// The NODE_OPTIONS of the naming run for cmd, or null when cmd runs no node --test or its reporters cannot be paired.
export function testReportOptions(cmd, cwd, nodeOptions = "") {
  const text = [cmd, ...npmScripts(cmd, cwd)].join("\n");
  if (!runsNodeTest(text)) return null;
  const all = `${text}\n${nodeOptions}`;
  const reporters = (all.match(/--test-reporter(?=[=\s])/g) ?? []).length;
  const destinations = (all.match(/--test-reporter-destination(?=[=\s])/g) ?? []).length;
  let added;
  if (reporters === 0 && destinations === 0) added = ["--test-reporter=spec", "--test-reporter-destination=stdout", `--test-reporter=${REPORTER}`, "--test-reporter-destination=stderr"];
  else if (reporters === 1 && destinations === 0 && !/--test-reporter/.test(nodeOptions)) added = [`--test-reporter=${REPORTER}`, "--test-reporter-destination=stderr", "--test-reporter-destination=stdout"];
  else return null;
  return [nodeOptions.trim(), `--require ${quoted(RESTORE)}`, ...added].filter(Boolean).join(" ");
}

// The environment of the naming run.
export const namingEnv = (nodeOptions, reportFile) => ({ NODE_OPTIONS: nodeOptions, PMX_VERIFY_NODE_OPTIONS: process.env.NODE_OPTIONS ?? "", PMX_VERIFY_TEST_REPORT: reportFile });

// The failures in a report, with file paths relative to base (the project root, so a check in a sub-folder and an
// acceptance command that cds there name one file the same way; node names files by their real path).
export function readTestReport(file, base) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return [];
  }
  let root = base;
  try {
    root = realpathSync(base);
  } catch {}
  return text.split("\n").flatMap((line) => {
    try {
      const f = JSON.parse(line);
      if ((f.kind !== "test" && f.kind !== "file") || typeof f.file !== "string") return [];
      return [{ ...f, file: path.relative(root, f.file).split(path.sep).join("/") || f.file }];
    } catch {
      return [];
    }
  });
}
