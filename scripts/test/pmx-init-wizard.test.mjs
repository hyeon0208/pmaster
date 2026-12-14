// real-use F1, F2: the pmx-init wizard redraws a choice in place when labels wrap, and can go back a question.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

const wizard = () => import("../lib/install/wizard.mjs");

function streams(columns) {
  const input = new PassThrough();
  input.setRawMode = () => {};
  const output = new PassThrough();
  output.columns = columns;
  let text = "";
  output.on("data", (d) => { text += d; });
  return { input, output, text: () => text };
}
const tick = () => new Promise((r) => setTimeout(r, 15));

test("F1: moving in a choice goes up as many rows as the wrapped labels took", async () => {
  const { choose, rowsOf } = await wizard();
  assert.equal(rowsOf("x".repeat(80), 40), 2);
  assert.equal(rowsOf("\x1b[2mshort\x1b[22m", 40), 1);
  const s = streams(40);
  const q = { label: "Mode", kind: "choice", options: [{ value: "a", label: "a ".repeat(30) }, { value: "b", label: "b" }] };
  const done = choose(q, {}, s.input, s.output);
  await tick();
  s.input.write("\x1b[B");
  await tick();
  s.input.write("\r");
  assert.equal((await done).value, "b");
  // first label "> a a …" is 62 characters: 2 rows at 40 columns, plus 1 for "b"
  assert.match(s.text(), /\x1b\[3A/);
  assert.doesNotMatch(s.text(), /\x1b\[2A/);
});

test("F2: left arrow in a choice and < in a text question go back one question", async () => {
  const { runWizard, BACK, choose } = await wizard();
  const s0 = streams(80);
  const d0 = choose({ label: "x", kind: "bool", fallback: () => true }, {}, s0.input, s0.output);
  await tick();
  s0.input.write("\x1b[D");
  assert.equal(await d0, BACK);

  const home = mkdtempSync(path.join(tmpdir(), "pmx-wizard-"));
  const saved = { HOME: process.env.HOME, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME };
  process.env.HOME = home;
  process.env.XDG_CONFIG_HOME = path.join(home, ".config");
  try {
    const s = streams(80);
    const done = runWizard({ input: s.input, output: s.output, githubLogin: "octo" });
    // name, back from the language choice, name again, then defaults; < on the package goes back to the backend choice.
    for (const k of ["a1\n", "\x1b[D", "b2\n", "\r", "\r", "\r", "<\n", "\r", "\n", "\r", "\r", "\r", "\r", "\n", "\n", "\n", "\r"]) {
      await tick();
      s.input.write(k);
    }
    const { answers } = await done;
    assert.equal(answers.name, "b2");
    assert.equal(answers.docsLanguage, "en");
    assert.equal(answers.backend, "spring-boot");
    assert.equal(answers.githubOwner, "octo");
  } finally {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
});
