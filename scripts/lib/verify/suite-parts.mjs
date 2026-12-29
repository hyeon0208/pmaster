// The result of the script tests when other machines of the same CI run shared them (suite-part.mjs, docs/adr/0055). Like
// reuse.mjs: a pass is taken only when it is sure, and everything else runs here as before.
import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { git } from "./git.mjs";
import { readSuite, SAYS, SUITE, testsOf } from "./reuse.mjs";
import { failuresShown } from "./signature.mjs";
import { failuresOf, removeReports } from "./test-reports.mjs";

// What makes the results: a pull request that changes one of these could write its own passes, so its tests run here.
const MAKES = [...SAYS, ".github/workflows/ci.yml", "scripts/lib/verify/suite-part.mjs", "scripts/lib/verify/failures-report.mjs", "scripts/test/side-by-side.mjs"];
export const PARTS = "parts";

// What CI gives: the folder with the results, and how GitHub says the jobs ended. Taken out of the environment, so no
// verify that a test starts sees it.
export function givenParts(env = process.env) {
  const { PMX_VERIFY_SUITE_PARTS: folder, PMX_VERIFY_SUITE_ENDED: ended } = env;
  delete env.PMX_VERIFY_SUITE_PARTS;
  delete env.PMX_VERIFY_SUITE_ENDED;
  delete env.PMX_TEST_IN_TWO; // only for the tests that suite-part.mjs starts
  return folder && env.GITHUB_ACTIONS === "true" ? { folder, ended } : null;
}

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};

// The test files the suite's command names: 'folder/*.test.mjs'. null for a command written in another way.
function testFiles(root) {
  const command = readJson(path.join(root, "package.json"))?.scripts?.["test:scripts"] ?? "";
  const [, folder, ending] = /^node --test .*'([\w./-]+)\/\*([\w.]+)'$/.exec(command) ?? [];
  return folder ? readdirSync(path.join(root, folder)).filter((f) => f.endsWith(ending)).map((f) => realpathSync(path.join(root, folder, f))) : null;
}

function readParts(folder) {
  try {
    return readdirSync(folder).filter((f) => /^part-\d+\.json$/.test(f)).map((f) => ({ ...readJson(path.join(folder, f)), base: path.join(folder, f.slice(0, -".json".length)) }));
  } catch {
    return [];
  }
}

// { row }: the suite's row for verify's result, with the tests that passed in suiteFile. { why }: it has to run here.
export function takeParts({ given: { folder, ended }, top, rootRel, root, changed, command, log, suiteFile }) {
  const own = changed.find((f) => MAKES.includes(f));
  if (own) return { why: `this change touches ${own}, which makes them` };
  if (rootRel) return { why: "they are of the project at the top" };
  if (git(top, ["status", "--porcelain", "--untracked-files=no"]).out) return { why: "files changed since the commit" };
  const tree = git(top, ["rev-parse", "HEAD^{tree}"]).out;
  const parts = readParts(folder).filter((p) => p.tree === tree && Number.isInteger(p.exit));
  const textOf = (list, ext) => list.map((p) => { try { return readFileSync(`${p.base}.${ext}`, "utf8"); } catch { return ""; } }).join("");
  const row = { name: SUITE, command, log, attempts: 0, from: PARTS };

  const failed = parts.filter((p) => p.exit !== 0);
  if (failed.length) {
    const output = textOf(failed, "log");
    writeFileSync(log, output);
    const reports = failed.map((p) => `${p.base}.reports`);
    const reported = failuresOf(reports);
    reports.forEach(removeReports); // read, so not kept
    const failures = reported.length ? reported : failuresShown(output, root);
    const tests = failures.map((f) => f.name);
    return { row: { ...row, status: "fail", exitCode: failed[0].exit, output, reason: `part ${failed.map((p) => `${p.part}/${p.of}`).join(", ")} failed`, tests, failures } };
  }
  // A test knows the folder its part writes to, so it could turn a failure there into a pass. What GitHub says it cannot.
  if (ended !== "success") return { why: `GitHub says the jobs that ran them ended as ${ended || "unknown"}, and no part says what failed` };
  const of = parts[0]?.of;
  const numbers = new Set(parts.filter((p) => p.of === of).map((p) => p.part));
  if (!parts.length || parts.length !== of || !Array.from({ length: of }, (_, i) => i + 1).every((n) => numbers.has(n))) return { why: `${parts.length} of ${of ?? "their"} parts ended on these files` };
  writeFileSync(suiteFile, textOf(parts, "jsonl"));
  const suite = readSuite(suiteFile);
  const files = testFiles(root);
  const without = files?.filter((f) => !testsOf(suite, f).some((t) => t.pass === true));
  if (!files?.length) return { why: "the command does not say which test files there are" };
  if (without.length) return { why: `no test passed in ${without.slice(0, 3).map((f) => path.basename(f)).join(", ")}${without.length > 3 ? ` and ${without.length - 3} more` : ""}` };
  writeFileSync(log, textOf(parts, "log"));
  return { row: { ...row, status: "pass", exitCode: 0, parts: of } };
}
