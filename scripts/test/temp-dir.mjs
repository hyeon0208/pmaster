// Temp folders of tests, removed when the test process ends, so a test file run on its own leaves nothing either.
// (scripts/verify also gives every command it runs a temp folder of its own and removes it.)
// Importing this gives the process a temp folder of its own (TMPDIR), so what the code under test and its child
// processes make there goes with it.
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const own = realpathSync(mkdtempSync(path.join(tmpdir(), "pmt-")));
process.env.TMPDIR = own;
// The tests run the same in a session of Codex as anywhere else (codex-basic-flow).
for (const name of ["CODEX_THREAD_ID", "CODEX_SESSION_ID"]) delete process.env[name];
process.on("exit", () => {
  try {
    rmSync(own, { recursive: true, force: true, maxRetries: 3 });
  } catch (e) {
    console.error(`temp-dir: could not remove ${own} (${e.code ?? e.message})`); // told, but it fails no test
  }
});

export const tempDir = (prefix) => mkdtempSync(path.join(own, prefix));
