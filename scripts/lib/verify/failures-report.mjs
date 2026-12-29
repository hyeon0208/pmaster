// node test reporter: one JSON line per failed test, with its file, its groups and what it said, in the folder that
// PMX_TEST_REPORTS names. scripts/verify adds it to its node --test commands (test-reports.mjs), and suite-part.mjs to its
// part of the suite. It says nothing of tests that passed: that is suite-report.mjs, by which verify leaves out a second
// run, so a change of that one makes CI run every criterion on its own.
import { appendFileSync } from "node:fs";
import path from "node:path";

const reports = process.env.PMX_TEST_REPORTS;
delete process.env.PMX_TEST_REPORTS; // not for the tests: what they start could write failures of its own there
// Named by NODE_OPTIONS (npm run …): the tests get the variable as it was.
if (process.env.PMX_TEST_NODE_OPTIONS) process.env.NODE_OPTIONS = process.env.PMX_TEST_NODE_OPTIONS;
else if (process.env.PMX_TEST_NODE_OPTIONS === "") delete process.env.NODE_OPTIONS;
delete process.env.PMX_TEST_NODE_OPTIONS;

const MAX_STDERR = 64 * 1024;
const MAX_ERROR = 4000;
const ERROR_LINE = /^(?:Uncaught )?[\w$.]*(?:Error|Exception)\b.*$/gm;

function messageOf(error) {
  const cause = error?.cause ?? error;
  return String(cause?.message || cause);
}

// Tells write() of each failed test, but not of a group that failed only because of one in it, nor of a todo.
function failedTests(write) {
  const names = []; // of the test that runs and the groups around it
  const said = new Map(); // test file -> { late: the first error after a test ended, stderr }
  const of = (file) => said.get(file) ?? said.set(file, { late: "", stderr: "" }).get(file);
  return (type, data) => {
    const file = path.resolve(data.entryFile ?? data.file ?? "");
    if (type === "test:start") names[data.nesting] = data.name;
    if (type === "test:diagnostic" && /^Error: /.test(data.message)) of(file).late ||= data.message;
    if (type === "test:stderr") of(file).stderr = `${of(file).stderr}${data.message}`.slice(-MAX_STDERR);
    const isTodo = data.todo !== undefined && data.todo !== false;
    if (type !== "test:fail" || isTodo || data.details.error?.failureType === "subtestsFailed") return;
    // node tells of a file that failed outside its tests as of a test with the file's name.
    const outside = data.nesting === 0 && path.resolve(data.name) === file;
    const error = outside ? of(file).late || (of(file).stderr.match(ERROR_LINE)?.at(-1) ?? "") : messageOf(data.details.error);
    write({ file: path.relative(process.cwd(), file), names: outside ? [] : [...names.slice(0, data.nesting), data.name], error: error.slice(0, MAX_ERROR) });
  };
}

export default async function* failuresReport(source) {
  const tell = reports ? failedTests((failed) => appendFileSync(path.join(reports, "node.jsonl"), `${JSON.stringify(failed)}\n`)) : () => {};
  for await (const { type, data } of source) {
    try {
      tell(type, data);
    } catch {} // a name is lost, never a result: an error here would change the exit code
  }
}
