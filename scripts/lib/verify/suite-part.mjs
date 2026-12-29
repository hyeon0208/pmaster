// One part of pmaster's own script tests, for CI to share them over several machines (ci-in-parts, docs/adr/0055):
//   node scripts/lib/verify/suite-part.mjs <part>/<of> <folder>
// The files are shared by how long each took the last time (scripts/test/file-times.json, docs/adr/0057).
// Writes to the folder part-<n>.jsonl (which tests passed, by suite-report.mjs), part-<n>.log (the output),
// part-<n>.reports/ (which tests failed, by failures-report.mjs), part-<n>.times.json (how many seconds each file took: the four put together are a
// new table) and, only once the tests have ended, part-<n>.json (what ran, on which files, how it ended). scripts/verify
// reads them (suite-parts.mjs).
// Imports only what Node has built in: a pull request that changes this file is not judged by what it wrote (reuse.mjs).
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const [share = "", folder] = process.argv.slice(2);
const [, part, of] = (/^(\d+)\/(\d+)$/.exec(share) ?? []).map(Number);
const suite = JSON.parse(readFileSync("package.json", "utf8")).scripts["test:scripts"];
const [, command, pattern] = /^(node --test .*)'([^']+)'$/.exec(suite) ?? [];
if (!folder || !(part >= 1 && part <= of) || !pattern) {
  console.error("usage: node scripts/lib/verify/suite-part.mjs <part>/<of> <folder>, where test:scripts is node --test ... '<files>'");
  process.exit(2);
}

mkdirSync(folder, { recursive: true });
const own = (ext) => path.resolve(folder, `part-${part}.${ext}`);
for (const ext of ["json", "jsonl", "log", "times.json"]) rmSync(own(ext), { force: true });
rmSync(own("reports"), { recursive: true, force: true });
mkdirSync(own("reports"));
const tree = spawnSync("git", ["rev-parse", "HEAD^{tree}"], { encoding: "utf8" }).stdout.trim();

// The longest file first, each to the part that has the least so far. The table only balances: the files are those of the
// folder, and one with no time in it counts as the average.
function filesOfPart() {
  let table;
  try {
    table = JSON.parse(readFileSync(path.join(path.dirname(pattern), "file-times.json"), "utf8"));
  } catch {}
  const known = Object.entries(table ?? {}).filter(([, seconds]) => Number.isFinite(seconds) && seconds > 0);
  const average = known.reduce((sum, [, seconds]) => sum + seconds, 0) / known.length || 1;
  const times = new Map(known);
  const files = globSync(pattern).sort().map((file) => ({ file, seconds: times.get(path.basename(file)) ?? average }));
  const parts = Array.from({ length: of }, () => ({ files: [], seconds: 0 }));
  for (const { file, seconds } of files.sort((a, b) => b.seconds - a.seconds)) {
    const least = parts.reduce((a, b) => (b.seconds < a.seconds ? b : a));
    least.files.push(file);
    least.seconds += seconds;
  }
  return parts[part - 1].files;
}

const files = filesOfPart();
const env = { ...process.env, PMX_VERIFY_SUITE_REPORT: own("jsonl"), PMX_VERIFY_SUITE_TIMES: own("times.json"), PMX_TEST_REPORTS: own("reports"), PMX_TEST_IN_TWO: "1" }; // the last: scripts/test/side-by-side.mjs
// Without a file node --test would look for tests by itself.
// Beside the reporters that the script names.
const run = !command.includes("--test-reporter") ? command : command.replace("node --test ", () => `node --test --test-reporter=./scripts/lib/verify/failures-report.mjs --test-reporter-destination=stderr `);
const child = spawn("sh", ["-c", files.length ? `${run}"$@"` : "true", "sh", ...files], { stdio: ["ignore", "pipe", "pipe"], env });
const log = createWriteStream(own("log"));
for (const [from, to] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
  from.on("data", (d) => {
    to.write(d);
    log.write(d);
  });
}
child.on("close", (code) => {
  log.end(() => {
    writeFileSync(own("json"), `${JSON.stringify({ part, of, tree, exit: code })}\n`);
    process.exitCode = code ?? 1;
  });
});
