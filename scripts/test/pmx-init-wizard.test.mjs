// real-use F1, F2: the pmx-init wizard redraws a choice in place when lines wrap, and can go back a question.
import { test } from "node:test";
import assert from "node:assert/strict";
import { runWizard } from "../lib/install/wizard.mjs";
import { terminal } from "./terminal-screen.mjs";
import { tempDir } from "./temp-dir.mjs";

const start = (size) => {
  const t = terminal(size);
  const done = runWizard({ input: t.input, output: t.output, githubLogin: "octo", env: { HOME: tempDir("pmx-wizard-"), LANG: "en" } });
  done.catch(() => {}); // a stop is checked at the end of the test
  return { ...t, done };
};

test("F1: moving in a choice redraws it in place, also when the lines wrap in a narrow window", async () => {
  const t = start({ columns: 40, rows: 40 });
  await t.press("enter", "shop", "enter");
  const before = t.text().split("\n");
  await t.press("down", "up");
  assert.deepEqual(t.text().split("\n"), before, "the same screen after moving there and back");
  await t.press("down");
  assert.equal(t.text().match(/●/g).length, 1, "one cursor");
  assert.equal(t.text().match(/How big is the service\?/g).length, 1, "the question is there once");
  assert.equal(t.scrolled(), 0);
  await t.press("esc");
  await assert.rejects(t.done, /cancelled/);
});

test("F2: left arrow in a choice and in an empty text question goes back one question", async () => {
  const t = start({ columns: 100, rows: 40 });
  await t.press("enter", "a1", "enter", "left");
  assert.match(t.text(), /What is the service called\?[^]*› a1/, "back from a choice, with the answer kept");
  await t.press("left", "left", "left");
  assert.match(t.text(), /What is the service called\?/, "the arrow moves inside a text that is not empty");
  t.input.write("\x05"); // to the end of the line
  await t.press("backspace", "backspace", "backspace", "backspace");
  assert.match(t.text(), /What is the service called\?/, "holding backspace only empties the text");
  await t.press("left");
  assert.match(t.text(), /Which language should we use\?/, "back from an empty text");
  await t.press("enter");
  for (let i = 0; i < 4 && !t.text().includes("› "); i++) await t.press();
  await t.press("backspace", "backspace", "b2", "enter");
  for (let i = 0; i < 20 && !t.text().includes("Create it like this?"); i++) await t.press("enter");
  await t.press("enter");
  const { answers } = await t.done;
  assert.equal(answers.name, "b2");
  assert.equal(answers.docsLanguage, "en");
  assert.equal(answers.backend, "spring-boot");
  assert.equal(answers.githubOwner, "octo");
});
