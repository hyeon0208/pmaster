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

// Names and errors from the report are the test's own text: a line break or control character would put a second record
// line into progress.md (the same-failure line), so they become one space.
const oneLine = (text) => String(text ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").trim();

// A test name with a value that changes every run (a seed, a port, a temp path, a short hash) never repeats exactly:
// such names are also compared with numbers, paths and hashes removed, as the text path does with its line.
const looseName = (name) => name
  .replace(/\b[0-9a-f]{7,40}\b/gi, "#")
  .replace(/(?:[\w.@-]+\/)+[\w.@-]+/g, "<path>")
  .replace(/\d+/g, "N");

// structured-test-report: the failure node's own report names (node-test.mjs readTestReport), or null. A failing test wins
// over a failing file; then the first by file path and, in one file, by report order, so parallel files sign the same
// way every run. The report comes from a later run than the one that failed (run.mjs nameFailure), so a failure is used
// only when the deciding output names it too (its test or file name appears there), or when that output has nothing to
// read (hidden: then its error text is left out, as the command hid it). The test's name is exact in the signature:
// "case 1" and "case 2" are different tests.
function reportFailure(failures, output) {
  if (!Array.isArray(failures) || !failures.length) return null;
  const order = failures.map((f, i) => ({ ...f, i })).sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.i - b.i));
  const candidates = [...order.filter((f) => f.kind === "test" && Array.isArray(f.path)), ...order.filter((f) => f.kind === "file")];
  const hidden = !errorLine(output);
  const shown = oneLine(stripVTControlCharacters(output));
  // A hook at the top of a file is reported under the file (node-test-report.mjs "<file hook>").
  const nameOf = (f) => (f.kind === "test" && f.path.at(-1) !== "<file hook>" ? oneLine(f.path.at(-1)) : path.basename(oneLine(f.file)));
  const f = hidden ? candidates[0] : candidates.find((c) => nameOf(c) && shown.includes(nameOf(c)));
  if (!f) return null;
  const file = oneLine(f.file);
  if (f.kind === "test") {
    const names = f.path.map(oneLine);
    const line = `✖ ${file} > ${names.join(" > ")}`.slice(0, 300);
    return { line, echo: line, loose: `✖ ${file} > ${names.map(looseName).join(" > ")}`.slice(0, 300), byName: `✖ ${looseName(names.at(-1))}`,
      symptom: f.error && !hidden ? `${line}: ${oneLine(f.error)}` : line };
  }
  const cause = hidden ? "" : oneLine(f.cause ?? "");
  const line = `✖ ${file}${cause ? `: ${normalize(sameTime(cause))}` : ""}`;
  return { line, echo: line, loose: line, symptom: `✖ ${file}${cause ? `: ${cause}` : ""}` };
}

// node's line for a failing test in its spec output: "✖ name (1.2ms)".
const NODE_TEST_LINE = /^✖ (.+) \([\d.]+ms\)$/;

// One failing row of verify as { signature, symptom, silent, loose?, byName?, echo? }. node's test report comes first
// (structured-test-report), then the output is read, then verify's own reason ("failed, and the rerun timed out …").
// When neither has a line to read (no output, or only skipped lines such as npm's "> script" echo), the cause cannot be
// told: such a failure is "silent" and its signature is the name plus "no output", without the exit code (grep -q exits 1
// whatever failed, and a changed exit code must not restart the count).
// loose: the signature with values that change every run removed (main.mjs counts it to twice the limit; the mistake log
// uses it as the class). byName: the failing node test's name alone, the same whether the report or the output named it,
// so a run whose report came back empty (a flaky test passed in the naming run) still carries on the count.
// echo: what a check row and the acceptance row running the same test have in common (mistakes.mjs dropEchoes).
export function failureOf(row) {
  const name = `${row.kind} ${row.name}`;
  if (row.timedOut) return { signature: signature(name, "timed out"), symptom: "timed out", silent: false };
  const reported = reportFailure(row.testFailures, row.output ?? "");
  if (reported) {
    const signature = `${name}: ${reported.line}`;
    const loose = `${name}: ${reported.loose}`;
    return { signature, symptom: reported.symptom, silent: false, echo: reported.echo,
      ...(loose !== signature && { loose }), ...(reported.byName && { byName: `${name}: ${reported.byName}` }) };
  }
  const text = [row.output, row.reason].find((t) => errorLine(t ?? ""));
  if (text === undefined) return { signature: `${name}: no output`, symptom: "", silent: true };
  const node = NODE_TEST_LINE.exec(errorLine(text));
  return { signature: signature(name, text), symptom: errorLine(text), silent: false,
    ...(node && !FILE_LINE.test(errorLine(text)) && { byName: `${name}: ✖ ${looseName(oneLine(node[1]))}` }) };
}
