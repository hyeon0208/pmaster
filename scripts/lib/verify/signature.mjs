// Failure signature: the check or acceptance name plus the first error-looking line, with numbers, paths and hashes
// removed. Two runs failing the same way get the same signature, so repeated failures can be counted (agent-flow AF8).
// Tool preambles ("> Task :compileKotlin", "Starting a Gradle Daemon") are skipped so different failures stay different.
const ERROR = /error|fail|exception|expected|cannot|could not|not found|undefined|✖|assert|denied|refused|timed? ?out/i;
const NOISE = /^(>|\[|-{3,}|starting a gradle daemon|welcome to gradle|reusing configuration cache|ℹ|#)/i;

export function signature(name, output = "") {
  const lines = output.split("\n").map((l) => l.trim()).filter((l) => l && !NOISE.test(l));
  const line = lines.find((l) => ERROR.test(l)) ?? lines.at(-1) ?? "";
  const norm = line
    .replace(/\b[0-9a-f]{7,40}\b/gi, "#")
    .replace(/(?:[\w.@-]+\/)+[\w.@-]+/g, "<path>")
    .replace(/\d+/g, "N")
    .slice(0, 160);
  return `${name}: ${norm}`;
}
