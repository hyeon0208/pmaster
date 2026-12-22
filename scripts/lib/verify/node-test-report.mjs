// node test reporter that verify adds to its naming run through NODE_OPTIONS (node-test.mjs testReportOptions). It prints
// nothing: every failure becomes one JSON line appended to the file PMX_VERIFY_TEST_REPORT names, read back for the
// failure signature (signature.mjs failureOf). Appending keeps the failures of every node --test one command runs.
//   { kind: "test", file, path: [group..., test], failureType, error }   a test, or a group whose hook failed
//   { kind: "file", file, exitCode, signal, cause }                      the file itself failed (did not load, exit code,
//                                                                         an error after its tests ended)
// file is the test file node ran (entryFile), also for a test defined in a shared helper. Only one cause line is kept,
// and secrets are hidden in names, errors and causes (hide): the command may have hidden its output on purpose.
// It never throws: a broken report only means verify falls back to reading the output.
import { appendFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";

const out = process.env.PMX_VERIFY_TEST_REPORT;
// A group failing because a test inside failed, and a test cancelled because its group failed, are not where the cause is.
const NOT_THE_CAUSE = new Set(["subtestsFailed", "cancelledByParent"]);
const NAMED = new Set(["test:enqueue", "test:dequeue", "test:start", "test:pass", "test:fail"]);
const ERROR = /error|fail|exception|cannot|could not|not found|denied|refused|timed? ?out/i;
// node's words for an error thrown after a test ended (a timer, a promise): the test and the error are the cause.
const AFTER_TEST = /^Error: Test "(.*)" at \S+ generated asynchronous activity after the test ended\. This activity created the error "(.*)" and would have caused the test to fail/s;
const MAX_LINE = 300;

// Secrets a line may carry: the password of an address (also with no user name, or with "/" in it), an Authorization
// Bearer or Basic value, and key=value or key:value pairs with a secret-looking key. Ordinary words of a test name
// ("Token refresh", "password: required") stay.
const hide = (text) => String(text)
  .replace(/(\/\/[^\s/:@]*):[^\s@]+@/g, "$1:***@")
  .replace(/\b(Bearer|Basic)\s+[\w.~+/=-]{8,}/g, "$1 ***")
  .replace(/\b([\w-]*(?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key)[\w-]*)(\s*=\s*|:(?=\S))[^\s&"',;]+/gi, "$1$2***")
  .slice(0, MAX_LINE);

// test:stderr names a file as the runner was given it (relative), test:fail by its real path.
const real = new Map();
function canonical(file) {
  if (!real.has(file)) {
    let p = resolve(file);
    try {
      p = realpathSync(p);
    } catch {}
    real.set(file, p);
  }
  return real.get(file);
}

const firstLine = (text) => String(text ?? "").split("\n").find((l) => l.trim()) ?? "";

function errorText(error = {}) {
  const cause = error.cause;
  if (cause && typeof cause === "object") return firstLine(`${cause.name ?? "Error"}: ${cause.message ?? ""}`);
  return firstLine(cause ?? error.message);
}

// Why a whole file failed: an error after a test ended, else the first error-looking line it printed to stderr.
function fileCause(diagnostics, stderr) {
  for (const m of diagnostics) {
    const after = AFTER_TEST.exec(m);
    if (after) return `async after "${after[1]}": ${after[2]}`;
  }
  return [...diagnostics, ...stderr.split("\n")].map((l) => l.trim()).find((l) => l && ERROR.test(l)) ?? "";
}

export default async function* nodeTestReport(source) {
  // Test ids are numbered per process: the runner's test for a whole file and a test inside that file can share one,
  // so a test's groups are looked up when it fails, before later events of the runner reuse the number.
  const names = new Map();
  const diagnostics = new Map();
  const stderr = new Map();
  for await (const event of source) {
    try {
      const { type, data = {} } = event;
      const entry = data.entryFile ?? data.file;
      const key = (id) => `${entry}\0${id}`;
      if (NAMED.has(type) && data.testId !== undefined) names.set(key(data.testId), { name: data.name, parentId: data.parentId });
      const file = entry && canonical(entry);
      if (type === "test:diagnostic" && file) diagnostics.set(file, [...(diagnostics.get(file) ?? []), String(data.message)]);
      if (type === "test:stderr" && file) stderr.set(file, ((stderr.get(file) ?? "") + String(data.message)).slice(0, 20_000));
      if (type !== "test:fail" || !out || data.todo || data.skip) continue;
      const error = data.details?.error ?? {};
      let record;
      if (Object.hasOwn(error, "exitCode") || Object.hasOwn(error, "signal")) {
        record = { kind: "file", file, exitCode: error.exitCode ?? null, signal: error.signal ?? null,
          cause: hide(fileCause(diagnostics.get(file) ?? [], stderr.get(file) ?? "")) };
      } else if (!NOT_THE_CAUSE.has(error.failureType)) {
        // A hook at the top of a file (after, before) is reported under the file's own path.
        const own = (name) => typeof name === "string" && (name === data.file || name === entry || canonical(name) === file);
        const path = [own(data.name) ? "<file hook>" : hide(data.name)];
        const seen = new Set();
        for (let id = data.parentId; id !== undefined && id !== null && !seen.has(id); ) {
          seen.add(id);
          const parent = names.get(key(id));
          if (!parent || own(parent.name)) break;
          path.unshift(hide(parent.name));
          id = parent.parentId;
        }
        record = { kind: "test", file, path, failureType: error.failureType ?? null, error: hide(errorText(error)) };
      }
      if (record) appendFileSync(out, `${JSON.stringify(record)}\n`);
    } catch {}
  }
}
