// node test reporter that verify adds through NODE_OPTIONS (run.mjs testReportOptions). It prints nothing: every failure
// becomes one JSON line appended to the file PMX_VERIFY_TEST_REPORT names, read back for the failure signature
// (signature.mjs failureOf). Appending keeps the failures of every node --test one command runs.
//   { kind: "test", file, path: [group..., test], failureType, error }   a test or a group whose hook failed
//   { kind: "file", file, exitCode, signal, diagnostics, stderr }        the file itself failed (did not load, exit code,
//                                                                         an error after its tests ended)
// It never throws: a broken report only means verify falls back to reading the output.
import { appendFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";

const out = process.env.PMX_VERIFY_TEST_REPORT;
// A group failing because a test inside failed, and a test cancelled because its group failed, are not where the cause is.
const NOT_THE_CAUSE = new Set(["subtestsFailed", "cancelledByParent"]);
const NAMED = new Set(["test:enqueue", "test:dequeue", "test:start", "test:pass", "test:fail"]);
const MAX_STDERR = 8000;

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

export default async function* nodeTestReport(source) {
  // Test ids are numbered per process: the runner's test for a whole file and a test inside that file can share one,
  // so a test's groups are looked up when it fails, before later events of the runner reuse the number.
  const names = new Map();
  const diagnostics = new Map();
  const stderr = new Map();
  for await (const event of source) {
    try {
      const { type, data = {} } = event;
      const key = (id) => `${data.file}\0${id}`;
      if (NAMED.has(type) && data.testId !== undefined) names.set(key(data.testId), { name: data.name, parentId: data.parentId });
      const file = data.file && canonical(data.file);
      if (type === "test:diagnostic" && file) diagnostics.set(file, [...(diagnostics.get(file) ?? []), String(data.message)]);
      if (type === "test:stderr" && file) stderr.set(file, ((stderr.get(file) ?? "") + String(data.message)).slice(0, MAX_STDERR));
      if (type !== "test:fail" || !out || data.todo || data.skip) continue;
      const error = data.details?.error ?? {};
      let record;
      if (Object.hasOwn(error, "exitCode") || Object.hasOwn(error, "signal")) {
        record = { kind: "file", file: data.file, exitCode: error.exitCode ?? null, signal: error.signal ?? null,
          diagnostics: diagnostics.get(file) ?? [], stderr: stderr.get(file) ?? "" };
      } else if (!NOT_THE_CAUSE.has(error.failureType)) {
        const path = [data.name];
        const seen = new Set();
        for (let id = data.parentId; id !== undefined && id !== null && !seen.has(id); ) {
          seen.add(id);
          const parent = names.get(key(id));
          if (!parent) break;
          path.unshift(parent.name);
          id = parent.parentId;
        }
        record = { kind: "test", file: data.file, path, failureType: error.failureType ?? null, error: errorText(error) };
      }
      if (record) appendFileSync(out, `${JSON.stringify(record)}\n`);
    } catch {}
  }
}
