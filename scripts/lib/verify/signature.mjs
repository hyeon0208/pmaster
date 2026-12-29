// Failure signature: the check or acceptance name plus the failed test that the test tool reported (test-reports.mjs), the
// first by name. Without a report it is the first error-looking line, with numbers, paths and hashes removed. Two runs
// failing the same way get the same signature, so repeated failures can be counted (agent-flow AF8).
// Tool preambles ("> Task :compileKotlin", "Starting a Gradle Daemon"), vitest summaries ("Test Files  1 failed") and
// command echoes ("$ cd frontend && …") are skipped so different failures stay different (self-correct SC4).
// So are the lines of tests that did not fail (✔ ✓ passed, ﹣ ↓ skipped, ▶ a group's header): their names may hold an
// error word ("… assertions passes").
// A failing-test line (vitest "× name", "FAIL file > suite > name", node "✖ name (1.2ms)", TAP "not ok 1 - name") wins over
// other error-looking lines. node's "✖ <file> (1.2ms)" does not: the file failed to load, and the error before it says why. When nothing else
// says it (an exit code, a kill), the file's name stays in the signature so that other files count apart.
import path from "node:path";
import { stripVTControlCharacters } from "node:util";

const ERROR = /error|fail|exception|expected|cannot|could not|not found|undefined|✖|×|assert|denied|refused|timed? ?out/i;
const NOISE = /^(>|\[|-{3,}|⎯{3,}|starting a gradle daemon|welcome to gradle|reusing configuration cache|ℹ|#|\$ |❯ .*\(\d+ tests?\b|test files\s|tests\s+\d|fail\s+\S+\s+\[|[✔✓﹣↓▶]\s)/i;
const TEST_LINE = /^(fail\s.*\s>\s|×\s|✖\s.*\([\d.]+ms\)$|not ok \d+ - (?!.*\s#\s(?:todo|skip)\b))/i;
// A path with spaces is told from a test name by its ".test." (or "-test.", "_test.") ending.
const FILE_LINE = /^✖\s((?:\S+|.*[._-]test)\.[cm]?[jt]sx?)\s\([\d.]+ms\)$/;

// The duration a test line ends with ("(731.8ms)", "15ms") says nothing about the failure and differs on every run.
export const sameTime = (line) => line.replace(/\d+(?:\.\d+)?ms(\)?)$/, "0ms$1");

// The line a signature is made from, as written (self-correct keeps it as the symptom).
export function errorLine(output = "") {
  const lines = stripVTControlCharacters(output).split("\n").map((l) => l.trim()).filter((l) => l && !NOISE.test(l));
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
const TAP_FAILED = /^not ok \d+ - (?!.*\s#\s(?:TODO|SKIP)\b)(.+)$/i;
const GRADLE_FAILED = /^([^>\s].*\s>\s.+)\sFAILED$/;

// In TAP a group fails with its tests, and says so in the lines below it, up to "...".
function isTapGroup(lines, at) {
  const about = lines.slice(at + 1, at + 12).map((l) => l.trim());
  return about.slice(0, Math.max(about.indexOf("..."), 0)).includes("failureType: 'subtestsFailed'");
}

// The names of the failed tests in an output, once each, without their mark and duration (frozen-check-logs), where the test
// tool left no report. For people to read: nothing is decided or counted by them. node lists the failed tests without their
// groups at the end; vitest prints a test twice, the second time with its file, which is the one kept.
export function failedTests(output = "") {
  const text = stripVTControlCharacters(output);
  const names = text.slice(text.search(/^✖ failing tests:$/m) + 1).split("\n").flatMap((l, at, lines) => {
    if (l.length > 1000) return []; // no test name (a minified file, a data dump); the patterns take minutes on a very long line
    const [, tap] = TAP_FAILED.exec(l.trim()) ?? [];
    if (tap) return isTapGroup(lines, at) ? [] : [tap.replaceAll("\\#", "#")];
    const m = [NODE_FAILED, VITEST_FAILED, GRADLE_FAILED].map((re) => re.exec(l.trim())).find(Boolean);
    return m ? [m[1] ?? m[2]] : [];
  });
  return [...new Set(names)].filter((n) => !names.some((other) => other.endsWith(` > ${n}`)));
}

// One failing row of verify as { signature, symptom, silent, test: the reported one }. The report of the test tool is read
// first, then the output, then verify's own reason ("failed, and the rerun timed out …"). When none has a line to read (no
// output, or only skipped lines such as npm's "> script" echo), the cause cannot be told: such a failure is "silent" and its
// signature is the name plus "no output", without the exit code (grep -q exits 1 whatever failed, and a changed exit code must not restart the count).
export function failureOf(row) {
  const name = `${row.kind} ${row.name}`;
  if (row.timedOut) return { signature: signature(name, "timed out"), symptom: "timed out", silent: false };
  const [first] = row.failures ?? [];
  if (first) {
    const why = first.outside && first.error ? `: ${evened(first.error)}` : "";
    return { signature: `${name}: ${first.key}${why}`, symptom: [first.name, first.error].filter(Boolean).join(": "), silent: false, test: first.name };
  }
  const text = [row.output, row.reason].find((t) => errorLine(t ?? ""));
  if (text === undefined) return { signature: `${name}: no output`, symptom: "", silent: true };
  return { signature: signature(name, text), symptom: errorLine(text), silent: false };
}
