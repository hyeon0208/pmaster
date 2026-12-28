// One part of pmaster's own script tests, for CI to share them over several machines (ci-in-parts, docs/adr/0055):
//   node scripts/lib/verify/suite-part.mjs <part>/<of> <folder>
// Writes to the folder part-<n>.jsonl (which tests passed, by suite-report.mjs), part-<n>.log (the output) and, only once
// the tests have ended, part-<n>.json (what ran, on which files, how it ended). scripts/verify reads them (suite-parts.mjs).
// Imports only what Node has built in: a pull request that changes this file is not judged by what it wrote (reuse.mjs).
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const [share = "", folder] = process.argv.slice(2);
const [, part, of] = (/^(\d+)\/(\d+)$/.exec(share) ?? []).map(Number);
const suite = JSON.parse(readFileSync("package.json", "utf8")).scripts["test:scripts"];
if (!folder || !(part >= 1 && part <= of) || !suite.startsWith("node --test ")) {
  console.error("usage: node scripts/lib/verify/suite-part.mjs <part>/<of> <folder>, where test:scripts is a node --test command");
  process.exit(2);
}

mkdirSync(folder, { recursive: true });
const own = (ext) => path.resolve(folder, `part-${part}.${ext}`);
for (const ext of ["json", "jsonl", "log"]) rmSync(own(ext), { force: true });
const tree = spawnSync("git", ["rev-parse", "HEAD^{tree}"], { encoding: "utf8" }).stdout.trim();

const child = spawn("sh", ["-c", suite.replace("node --test ", `node --test --test-shard=${part}/${of} `)], { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, PMX_VERIFY_SUITE_REPORT: own("jsonl") } });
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
