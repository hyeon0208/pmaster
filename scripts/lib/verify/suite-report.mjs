// node test reporter for pmaster's own test:scripts (package.json): one JSON line per top-level test, appended to the file
// PMX_VERIFY_SUITE_REPORT names. scripts/verify sets it when it runs the suite, so an acceptance item that names tests
// the suite has just passed is not run a second time (reuse.mjs). Without the variable it does nothing.
import { appendFileSync } from "node:fs";

export default async function* suiteReport(source) {
  const out = process.env.PMX_VERIFY_SUITE_REPORT;
  for await (const { type, data } of source) {
    if (!out || data?.nesting !== 0 || (type !== "test:pass" && type !== "test:fail")) continue;
    const ran = type === "test:pass" && !data.skip && data.skip !== "" && !data.todo && data.todo !== "";
    appendFileSync(out, `${JSON.stringify({ file: data.entryFile ?? data.file, name: data.name, pass: ran })}\n`);
  }
}
