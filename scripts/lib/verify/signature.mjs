// Failure signature: the check or acceptance name plus the first error-looking line, with numbers, paths and hashes
// removed. Two runs failing the same way get the same signature, so repeated failures can be counted (agent-flow AF8).
// Tool preambles ("> Task :compileKotlin", "Starting a Gradle Daemon"), vitest summaries ("Test Files  1 failed") and
// command echoes ("$ cd frontend && …") are skipped so different failures stay different (self-correct SC4).
// So are the lines of tests that did not fail (✔ ✓ passed, ﹣ ↓ skipped, ▶ a group's header): their names may hold an
// error word ("… assertions passes").
// A failing-test line (vitest "× name", "FAIL file > suite > name", node "✖ name (1.2ms)") wins over other error-looking
// lines. node's "✖ <file> (1.2ms)" does not: the file failed to load, and the error before it says why. When nothing else
// says it (an exit code, a kill), the file's name stays in the signature so that other files count apart.
import path from "node:path";
import { stripVTControlCharacters } from "node:util";

const ERROR = /error|fail|exception|expected|cannot|could not|not found|undefined|✖|×|assert|denied|refused|timed? ?out/i;
const NOISE = /^(>|\[|-{3,}|⎯{3,}|starting a gradle daemon|welcome to gradle|reusing configuration cache|ℹ|#|\$ |❯ .*\(\d+ tests?\b|test files\s|tests\s+\d|fail\s+\S+\s+\[|[✔✓﹣↓▶]\s)/i;
const TEST_LINE = /^(fail\s.*\s>\s|×\s|✖\s.*\([\d.]+ms\)$)/i;
// A path with spaces is told from a test name by its ".test." (or "-test.", "_test.") ending.
const FILE_LINE = /^✖\s((?:\S+|.*[._-]test)\.[cm]?[jt]sx?)\s\([\d.]+ms\)$/;

// The duration a test line ends with ("(731.8ms)", "15ms") says nothing about the failure and differs on every run.
export const sameTime = (line) => line.replace(/\d+(?:\.\d+)?ms(\)?)$/, "0ms$1");

// The line a signature is made from, as written (self-correct keeps it as the symptom).
export function errorLine(output = "") {
  const lines = stripVTControlCharacters(output).split("\n").map((l) => l.trim()).filter((l) => l && !NOISE.test(l));
  return lines.find((l) => TEST_LINE.test(l) && !FILE_LINE.test(l)) ?? lines.find((l) => ERROR.test(l)) ?? lines.at(-1) ?? "";
}

// Hashes, paths and numbers differ from run to run for the same failure.
const normalize = (line) => line
  .replace(/\b[0-9a-f]{7,40}\b/gi, "#")
  .replace(/(?:[\w.@-]+\/)+[\w.@-]+/g, "<path>")
  .replace(/\d+/g, "N")
  .slice(0, 160);

export function signature(name, output = "") {
  const line = errorLine(output);
  const file = FILE_LINE.exec(line)?.[1];
  return `${name}: ${normalize(sameTime(file ? line.replace(file, path.basename(file)) : line))}`;
}

// node's words for an error thrown after a test ended (a timer, a promise): the test and the error are the cause.
const AFTER_TEST = /^Error: Test "(.*)" at \S+ generated asynchronous activity after the test ended\. This activity created the error "(.*)" and would have caused the test to fail/s;

// Why a whole file failed: an error after a test ended, else the first error line it printed, else nothing.
function fileCause(f) {
  const messages = (f.diagnostics ?? []).map(String);
  for (const m of messages) {
    const after = AFTER_TEST.exec(m);
    if (after) return `async after "${after[1]}": ${after[2]}`;
  }
  const line = errorLine([...messages, f.stderr ?? ""].join("\n"));
  return ERROR.test(line) ? line : "";
}

// Names and errors from the report are the test's own text: a line break or control character would put a second record
// line into progress.md (the same-failure line), so they become one space.
const oneLine = (text) => String(text ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").trim();

// structured-test-report: the failure node's own report names (run.mjs readTestReport), or null. A failing test wins over
// a failing file; then the first by file path and, in one file, by report order, so parallel files sign the same way
// every run. The test's name is exact (no number is removed): "case 1" and "case 2" are different tests.
function reportFailure(failures) {
  if (!Array.isArray(failures) || !failures.length) return null;
  const order = failures.map((f, i) => ({ ...f, i })).sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.i - b.i));
  const t = order.find((f) => f.kind === "test" && Array.isArray(f.path));
  if (t) {
    const line = `✖ ${oneLine(t.file)} > ${t.path.map(oneLine).join(" > ")}`.slice(0, 300);
    return { line, symptom: t.error ? `${line}: ${oneLine(t.error)}` : line };
  }
  const f = order.find((x) => x.kind === "file");
  if (!f) return null;
  const cause = oneLine(fileCause(f));
  const file = oneLine(f.file);
  return { line: `✖ ${file}${cause ? `: ${normalize(sameTime(cause))}` : ""}`, symptom: `✖ ${file}${cause ? `: ${cause}` : ""}` };
}

// One failing row of verify as { signature, symptom, silent }. node's test report comes first (structured-test-report),
// then the output is read, then verify's own reason
// ("failed, and the rerun timed out …"). When neither has a line to read (no output, or only skipped lines such as npm's
// "> script" echo), the cause cannot be told: such a failure is "silent" and its signature is the name plus
// "no output", without the exit code (grep -q exits 1 whatever failed, and a changed exit code must not restart the count).
export function failureOf(row) {
  const name = `${row.kind} ${row.name}`;
  if (row.timedOut) return { signature: signature(name, "timed out"), symptom: "timed out", silent: false };
  const reported = reportFailure(row.testFailures);
  if (reported) return { signature: `${name}: ${reported.line}`, symptom: reported.symptom, silent: false };
  const text = [row.output, row.reason].find((t) => errorLine(t ?? ""));
  if (text === undefined) return { signature: `${name}: no output`, symptom: "", silent: true };
  return { signature: signature(name, text), symptom: errorLine(text), silent: false };
}
