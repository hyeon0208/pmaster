// What a process of side-by-side.mjs tells the one that started it: one JSON line per test, on a channel of its own.
import { writeSync } from "node:fs";
import { inspect } from "node:util";

export default async function* reporter(source) {
  let inner = []; // the failed subtests of the test that is reported next
  for await (const { type, data } of source) {
    if (type === "test:diagnostic" && /^(Error|Warning): /.test(data.message)) console.error(data.message); // outside a test
    if (type !== "test:pass" && type !== "test:fail") continue;
    const failed = type === "test:fail" ? inspect(data.details.error.cause ?? data.details.error) : undefined;
    if (data.nesting) {
      if (failed) inner.push(`${data.name} (${data.file}:${data.line}:${data.column}): ${failed}`);
      continue;
    }
    const error = failed && [failed, ...inner].join("\n");
    inner = [];
    const line = JSON.stringify({ name: data.name, error, skip: data.skip, todo: data.todo, ms: data.details.duration_ms });
    writeSync(3, `${line.replace(/[\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`)}\n`); // readline ends a line at these too
  }
}
