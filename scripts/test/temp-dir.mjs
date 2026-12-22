// Temp folders of tests, removed when the test process ends, so a test file run on its own leaves nothing either.
// (scripts/verify also gives every command it runs a temp folder of its own and removes it.)
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const made = [];
export function tempDir(prefix) {
  if (!made.length) {
    process.on("exit", () => {
      for (const dir of made) {
        try {
          rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
        } catch {} // a left folder fails no test
      }
    });
  }
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), prefix)));
  made.push(dir);
  return dir;
}
