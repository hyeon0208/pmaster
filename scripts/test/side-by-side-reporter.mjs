// What a process of side-by-side.mjs tells the one that started it: one JSON line per test, on a channel of its own.
import { writeSync } from "node:fs";
import { inspect } from "node:util";

export default async function* reporter(source) {
  for await (const { type, data } of source) {
    if (type === "test:diagnostic" && /^(Error|Warning): /.test(data.message)) console.error(data.message); // outside a test
    if ((type !== "test:pass" && type !== "test:fail") || data.nesting !== 0) continue;
    const error = type === "test:fail" ? inspect(data.details.error.cause ?? data.details.error) : undefined;
    writeSync(3, `${JSON.stringify({ name: data.name, error, skip: data.skip ?? data.todo })}\n`);
  }
}
