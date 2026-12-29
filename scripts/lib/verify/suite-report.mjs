// node test reporter for pmaster's own test:scripts (package.json): one JSON line per top-level test, appended to the file
// PMX_VERIFY_SUITE_REPORT names. scripts/verify sets it when it runs the suite, so an acceptance item that names tests
// the suite has just passed is not run a second time (reuse.mjs). PMX_VERIFY_SUITE_TIMES names a file for how many seconds
// each test file took (suite-part.mjs). Without the variables it does nothing.
import { appendFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export default async function* suiteReport(source) {
  const out = process.env.PMX_VERIFY_SUITE_REPORT;
  const times = process.env.PMX_VERIFY_SUITE_TIMES;
  const took = {};
  for await (const { type, data } of source) {
    if (times && type === "test:summary" && data.file) {
      took[path.basename(data.file)] = Math.ceil(data.duration_ms / 1000);
      writeFileSync(times, `${JSON.stringify(took)}\n`);
    }
    if (!out || data?.nesting !== 0 || (type !== "test:pass" && type !== "test:fail")) continue;
    const ran = type === "test:pass" && !data.skip && data.skip !== "" && !data.todo && data.todo !== "";
    appendFileSync(out, `${JSON.stringify({ file: data.entryFile ?? data.file, name: data.name, pass: ran })}\n`);
  }
}
