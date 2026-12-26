// long-prompt (T-127): a text longer than the operating system allows in a command's arguments reaches the claude session
// whole. A fake claude keeps what it was given; the real runClaude, reviewCommit and merge gate run it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runClaude } from "../lib/auto/claude.mjs";
import { gateReasons } from "../lib/auto/gate.mjs";
import { givenOf, reviewCommit } from "../lib/auto/review.mjs";
import { tempDir } from "./temp-dir.mjs";

const LIMIT = { timeout: 60_000 };
// Over 2 MB: Linux allows 128 KB in one argument, macOS 1 MB in all of them.
const LONG = `처음 ${"가나다라 마바사\n".repeat(110_000)}끝`;
const DONE = JSON.stringify({ type: "result", subtype: "success", is_error: false, result: "DONE", structured_output: { findings: [], resolved: [] } });

// A claude that runs `code`; read() is all of its standard input. What it keeps is read back with kept().
function fake(code) {
  const dir = tempDir("long-prompt-");
  writeFileSync(path.join(dir, "fake.mjs"), `import { readFileSync, writeFileSync } from "node:fs";
const dir = ${JSON.stringify(dir)};
const read = () => readFileSync(0);
${code}
`);
  const bin = path.join(dir, "claude");
  writeFileSync(bin, `#!/bin/sh\nexec "${process.execPath}" "${path.join(dir, "fake.mjs")}" "$@"\n`);
  chmodSync(bin, 0o755);
  return { opts: { bin, cwd: dir, prompt: LONG, timeoutMs: 30_000 }, kept: (name) => readFileSync(path.join(dir, name), "utf8") };
}
const KEEPS = `writeFileSync(dir + "/args", JSON.stringify(process.argv.slice(2)));
writeFileSync(dir + "/prompt", read());
console.log(${JSON.stringify(DONE)});`;

test("long-prompt-arrives: a session starts with a text of over 2 MB and gets all of it, a resumed one too", LIMIT, async () => {
  assert.ok(Buffer.byteLength(LONG) > 2 * 1024 * 1024, "control");
  for (const resume of [undefined, "s-1"]) {
    const f = fake(KEEPS);
    const r = await runClaude({ ...f.opts, resume });
    assert.equal(r.ok, true, r.error);
    assert.ok(f.kept("prompt") === LONG, "the text arrived changed"); // no diff of 2 MB
    const args = JSON.parse(f.kept("args"));
    assert.ok(!args.some((a) => a.includes("가나다라")), "the text is in the arguments too");
    assert.deepEqual(args.filter((a) => a === "--resume" || a === "s-1"), resume ? ["--resume", "s-1"] : []);
  }
});

test("long-prompt-review: the longest change a review text holds is reviewed, and the review counts", LIMIT, async () => {
  const f = fake(KEEPS);
  const head = "a".repeat(40);
  const patch = `diff --git a/글.md b/글.md\n+${"가".repeat(399_000)}\n`;
  const given = givenOf(patch);
  assert.deepEqual(given, { diff: patch, missing: [] }, "control: nothing is cut");
  const seat = { id: "bugs-1", lead: "bugs", perspective: "bugs", perspectives: ["bugs"], persona: "p", kind: "claude" };
  const ctx = {
    runDir: f.opts.cwd, root: f.opts.cwd, sha: head, round: 1, settings: "", words: "", acceptance: null, ...given, open: [], decisions: "", runId: "r",
    worktreeAt: async () => f.opts.cwd, run: (o) => runClaude({ ...o, bin: f.opts.bin, settings: null }),
  };
  const [review] = await reviewCommit(ctx, [seat]);
  assert.equal(review.ok, true, review.error);
  assert.ok(f.kept("prompt").includes(patch), "the reviewer did not get the whole change");
  assert.deepEqual(gateReasons({ head, need: 1, reviews: [review] }).filter((x) => /reviewer/.test(x)), []);
});

test("long-prompt-unread: a session that does not read its text ends as it says, and the runner lives on", LIMIT, async () => {
  const failed = await runClaude(fake('console.error("not logged in"); process.exitCode = 1;').opts);
  assert.equal(failed.ok, false);
  assert.equal(failed.error, "not logged in");
  const done = await runClaude(fake(`console.log(${JSON.stringify(DONE)});`).opts);
  assert.equal(done.ok, true, done.error);
  const hung = await runClaude({ ...fake("setTimeout(() => {}, 20_000);").opts, timeoutMs: 1500, graceMs: 500 });
  assert.equal(hung.ok, false);
  assert.equal(hung.cut, "timeout");
});
