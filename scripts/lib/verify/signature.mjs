// Failure signature: the check or acceptance name plus its first failed test by name, as the test tool reported it
// (test-reports.mjs) or else as the output shows it. When no test is named it is the first error-looking line, with numbers,
// paths and hashes removed. Two runs failing the same way get the same signature, so repeated failures can be counted
// (agent-flow AF8).
// Tool preambles ("> Task :compileKotlin", "Starting a Gradle Daemon"), vitest summaries ("Test Files  1 failed") and
// command echoes ("$ cd frontend && …") are skipped so different failures stay different (self-correct SC4).
// So are the lines of tests that did not fail (✔ ✓ passed, ﹣ ↓ skipped, ▶ a group's header): their names may hold an
// error word ("… assertions passes").
// A failing-test line (vitest "× name", "FAIL file > suite > name", node "✖ name (1.2ms)") wins over other error-looking
// lines. node's "✖ <file> (1.2ms)" does not: the file failed to load, and the error before it says why. When nothing else
// says it (an exit code, a kill), the file's name stays in the signature so that other files count apart.
import path from "node:path";
import { readTap } from "./tap.mjs";
import { failure, firstOf, withoutColors } from "./test-reports.mjs";

const ERROR = /error|fail|exception|expected|cannot|could not|not found|undefined|✖|×|assert|denied|refused|timed? ?out/i;
const NOISE = /^(>|\[|-{3,}|⎯{3,}|starting a gradle daemon|welcome to gradle|reusing configuration cache|ℹ|#|\$ |❯ .*\(\d+ tests?\b|test files\s|tests\s+\d|fail\s+\S+\s+\[|[✔✓﹣↓▶]\s)/i;
const TEST_LINE = /^(fail\s.*\s>\s|×\s|✖\s.*\([\d.]+ms\)$)/i;
// A path with spaces is told from a test name by its ".test." (or "-test.", "_test.") ending.
const FILE_LINE = /^✖\s((?:\S+|.*[._-]test)\.[cm]?[jt]sx?)\s\([\d.]+ms\)$/;

// The duration a test line ends with ("(731.8ms)", "15ms") says nothing about the failure and differs on every run.
export const sameTime = (line) => line.replace(/\d+(?:\.\d+)?ms(\)?)$/, "0ms$1");

// The line a signature is made from, as written (self-correct keeps it as the symptom).
export function errorLine(output = "") {
  const lines = withoutColors(output).split("\n").map((l) => l.trim()).filter((l) => l && !NOISE.test(l));
  return lines.find((l) => TEST_LINE.test(l) && !FILE_LINE.test(l)) ?? lines.find((l) => ERROR.test(l)) ?? lines.at(-1) ?? "";
}

const evened = (line) => sameTime(line)
  .replace(/\b[0-9a-f]{7,40}\b/gi, "#")
  .replace(/(?:[\w.@-]+\/)+[\w.@-]+/g, "<path>")
  .replace(/\d+/g, "N");

export function signature(name, output = "") {
  const line = errorLine(output);
  const file = FILE_LINE.exec(line)?.[1];
  return `${name}: ${evened(file ? line.replace(file, path.basename(file)) : line).slice(0, 160)}`;
}

const NODE_FAILED = /^✖\s(.+)\s\([\d.]+ms\)$/;
const VITEST_FAILED = /^(?:×\s(.+?)(?:\s[\d.]+ms)?|FAIL\s+(.+?)(?:\s+\[ .+ \])?)$/;
const GRADLE_FAILED = /^([^>\s].*\s>\s.+)\sFAILED$/;
const IS_FILE = /^(?:\S+|.*[._-]test)\.[cm]?[jt]sx?$/;

// The failed tests that an output shows, once each (frozen-check-logs), where the test tool left no report. node lists the
// failed tests without their groups at the end; vitest prints a test twice, the second time with its file, which is the one
// kept. shown: the file and groups may be missing.
export function failuresShown(output = "", cwd = process.cwd()) {
  const text = withoutColors(output);
  const { rest, failures } = readTap(text.slice(text.search(/^✖ failing tests:$/m) + 1).split("\n"), cwd);
  const names = rest.flatMap((l) => {
    if (l.length > 1000) return []; // no test name (a minified file, a data dump); the patterns take minutes on a very long line
    const m = [NODE_FAILED, VITEST_FAILED, GRADLE_FAILED].map((re) => re.exec(l.trim())).find(Boolean);
    return m ? [m[1] ?? m[2]] : [];
  });
  const once = [...new Set(names)].filter((n) => !names.some((other) => other.endsWith(` > ${n}`)));
  const line = once.some((n) => IS_FILE.test(n)) ? errorLine(rest.join("\n")) : "";
  const why = TEST_LINE.test(line) ? "" : line; // of a file that failed outside its tests
  return [...failures, ...once.map((n) => ({ ...(IS_FILE.test(n) ? failure(n, [], why) : failure("", [n], "")), shown: true }))];
}
export const failedTests = (output) => failuresShown(output).map((f) => f.name);

// One failing row of verify as { signature, symptom, silent, failures }. Where no failed test is known, the output is read,
// then verify's own reason ("failed, and the rerun timed out …"). When neither has a line to read (no output, or only
// skipped lines such as npm's "> script" echo), the cause cannot be told: such a failure is "silent" and its signature is the
// name plus "no output", without the exit code (grep -q exits 1 whatever failed, and a changed exit code must not restart
// the count).
export function failureOf(row) {
  const name = `${row.kind} ${row.name}`;
  if (row.timedOut) return { signature: signature(name, "timed out"), symptom: "timed out", silent: false };
  const { failures = [] } = row;
  const first = firstOf(failures);
  if (first) {
    const why = first.outside && first.error ? `: ${evened(first.error)}` : "";
    return { signature: `${name}: ${first.key}${why}`, symptom: [first.name, first.error].filter(Boolean).join(": "), silent: false, failures };
  }
  const text = [row.output, row.reason].find((t) => errorLine(t ?? ""));
  if (text === undefined) return { signature: `${name}: no output`, symptom: "", silent: true };
  return { signature: signature(name, text), symptom: errorLine(text), silent: false };
}
