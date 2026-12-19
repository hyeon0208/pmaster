// Failure signature: the check or acceptance name plus the first error-looking line, with numbers, paths and hashes
// removed. Two runs failing the same way get the same signature, so repeated failures can be counted (agent-flow AF8).
// Tool preambles ("> Task :compileKotlin", "Starting a Gradle Daemon"), vitest summaries ("Test Files  1 failed") and
// command echoes ("$ cd frontend && …") are skipped so different failures stay different (self-correct SC4).
// So are the lines of tests that did not fail (✔ ✓ passed, ﹣ ↓ skipped, ▶ a group's header): their names may hold an
// error word ("… assertions passes").
// A failing-test line (vitest "× name", "FAIL file > suite > name", node "✖ name (1.2ms)") wins over other error-looking
// lines. node's "✖ <file> (1.2ms)" does not: the file failed to load, and the error before it says why.
const ERROR = /error|fail|exception|expected|cannot|could not|not found|undefined|✖|×|assert|denied|refused|timed? ?out/i;
const NOISE = /^(>|\[|-{3,}|⎯{3,}|starting a gradle daemon|welcome to gradle|reusing configuration cache|ℹ|#|\$ |❯ .*\(\d+ tests?\b|test files\s|tests\s+\d|fail\s+\S+\s+\[|[✔✓﹣↓▶]\s)/i;
const TEST_LINE = /^(fail\s.*\s>\s|×\s|✖\s(?!\S+\.[cm]?[jt]sx?\s\([\d.]+ms\)$).*\([\d.]+ms\)$)/i;

// The duration a test line ends with ("(731.8ms)", "15ms") says nothing about the failure and differs on every run.
export const sameTime = (line) => line.replace(/\d+(?:\.\d+)?ms(\)?)$/, "0ms$1");

// The line a signature is made from, as written (self-correct keeps it as the symptom).
export function errorLine(output = "") {
  const lines = output.split("\n").map((l) => l.trim()).filter((l) => l && !NOISE.test(l));
  return lines.find((l) => TEST_LINE.test(l)) ?? lines.find((l) => ERROR.test(l)) ?? lines.at(-1) ?? "";
}

export function signature(name, output = "") {
  const norm = sameTime(errorLine(output))
    .replace(/\b[0-9a-f]{7,40}\b/gi, "#")
    .replace(/(?:[\w.@-]+\/)+[\w.@-]+/g, "<path>")
    .replace(/\d+/g, "N")
    .slice(0, 160);
  return `${name}: ${norm}`;
}
