// no-design-question (T-068): the wizard and /pmx-start do not ask for a design tool; answers files keep working.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { QUESTIONS, normalize } from "../lib/install/answers.mjs";
import { TEXT } from "../lib/install/screen/text.mjs";
import { runWizard } from "../lib/install/wizard.mjs";
import { terminal } from "./terminal-screen.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");

// Goes through the wizard: keys(title) gives the keys before Enter, or BACK. Keeps the titles asked and all screens.
const BACK = Symbol("back");
async function wizard(keys, lang = "en") {
  const { ui, q: questions } = TEXT[lang];
  const t = terminal({ columns: 100, rows: 50 });
  const done = runWizard({ input: t.input, output: t.output, githubLogin: "octo", env: { HOME: tempDir("pmx-ndq-"), LANG: lang } });
  await t.press();
  const prompts = [], screens = [];
  for (let i = 0; i < 40; i++) {
    screens.push(t.text());
    if (t.text().includes(ui.confirm)) break;
    const { title } = Object.values(questions).find((q) => t.text().includes(q.ask));
    prompts.push(title);
    const k = keys(title) ?? (title === questions.name.title ? ["shop"] : []);
    await t.press(...(k === BACK ? ["left"] : [...k, "enter"]));
  }
  await t.press("enter");
  const { answers } = await done;
  return { answers, prompts, text: screens.join("\n"), last: screens.at(-1) };
}

test("ndq-wizard: the wizard does not ask for a design tool and the project keeps the default", { timeout: 20000 }, async () => {
  let back = false;
  const { answers, prompts, text, last } = await wizard((title) => {
    if (title === "Folders" && !back) { back = true; return BACK; }
  });
  assert.ok(!prompts.some((p) => /design/i.test(p)), prompts.join(" | "));
  assert.equal(prompts[prompts.indexOf("Folders") + 1], "Screens", "back from the question after the screens");
  assert.deepEqual(normalize(answers), normalize({ name: "shop", githubOwner: "octo" }), "the same project as before");
  assert.equal(normalize(answers).answers.design, "ai");
  assert.match(text.replace(/[│\s]+/g, " "), /The AI design canvas comes with it\. To leave it out, set "design": "none"/, "says the step is on and how to leave it out");
  assert.match(last, /^ Design: AI design canvas/m, "the last screen shows it");
});

test("ndq-wizard: without a frontend the design is none, also after going back to change the setup", { timeout: 20000 }, async () => {
  const none = await wizard((title) => (title === "Setup" ? ["down"] : undefined));
  assert.equal(none.answers.frontend, "none");
  assert.equal(none.answers.design, "none");
  assert.deepEqual(normalize(none.answers).errors, []);
  assert.match(none.last, /^ Design: none/m, "the last screen says so");
  assert.doesNotMatch(none.text, /AI design/);

  let visits = 0;
  const changed = await wizard((title) => {
    if (title === "Setup") return ++visits === 1 ? ["down"] : ["up"];
    if (title === "Server" && visits === 1) return BACK;
  });
  assert.equal(visits, 2);
  assert.equal(changed.answers.frontend, "react-vite");
  assert.equal(changed.answers.design, "ai");
  assert.match(changed.last, /^ Design: AI design canvas/m, "the last screen follows the changed setup");
});

test("ndq-answers: answers files keep their design, and the question is marked as not asked", () => {
  const base = { name: "shop", githubOwner: "me" };
  const design = (raw, o) => { const r = normalize(raw, o); assert.deepEqual(r.errors, []); return r.answers.design; };
  assert.equal(design(base), "ai");
  assert.equal(design({ ...base, design: "ai" }), "ai");
  assert.equal(design({ ...base, design: "none" }), "none");
  assert.equal(design({ ...base, frontend: "none" }), "ai", "only the wizard and /pmx-start take none by themselves");
  assert.equal(design({ ...base, backend: "ktor", frontend: "none" }, { adopt: true }), "ai");
  assert.equal(design({ ...base, backend: "ktor", frontend: "none", design: "none" }, { adopt: true }), "none");
  assert.match(normalize({ ...base, design: "pen" }).errors.join(), /design: pen is not available yet/);
  assert.deepEqual(QUESTIONS.filter((q) => q.asked === false).map((q) => q.key), ["design"]);
});

test("ndq-start: /pmx-start does not ask for a design tool and says how to leave the step out", () => {
  const skill = readFileSync(path.join(repo, ".claude", "skills", "pmx-start", "SKILL.md"), "utf8");
  assert.doesNotMatch(skill, /^\| `design` \|/m);
  assert.match(skill, /`design` is `ai` \([^)]*\): mention it, do not ask; write `none` /);
  assert.match(skill, /When `frontend` is `none`, write `"design": "none"` in the answers file/);
});

// T-222: new screens are drawn on one design canvas for the whole service, not on a page per feature (docs/adr/0051).
const OLD_WORDS = /디자인 페이지|design pages?|设计页面/i;

test("dcw-screen: the setup screens call the design step the design canvas in every language", { timeout: 40000 }, async () => {
  const names = { ko: "디자인 캔버스", en: "design canvas", zh: "设计画布" };
  assert.deepEqual(Object.keys(names).sort(), Object.keys(TEXT).sort());
  for (const [lang, name] of Object.entries(names)) {
    const { q, ui } = TEXT[lang];
    const { answers, text, last } = await wizard(() => undefined, lang);
    assert.equal(answers.docsLanguage, lang);
    assert.match(text, new RegExp(`design/ +${name}`), `${lang}: the folder`);
    const notice = q.frontend.all[0];
    assert.ok(notice.includes(name) && text.replace(/[│\s]+/g, "").includes(notice.replace(/\s+/g, "")), `${lang}: what comes with the screens`);
    assert.ok(last.includes(ui.fixed("ai")) && [ui.fixed("ai"), ui.fixedNoDb("ai")].every((l) => l.includes(name)), `${lang}: the last check`);
    assert.doesNotMatch(text, OLD_WORDS, lang);
  }
  const { options } = QUESTIONS.find((q) => q.key === "design");
  assert.match(options.find((o) => o.value === "ai").label, /design canvas/);
  assert.doesNotMatch(JSON.stringify(options), OLD_WORDS);
});

test("dcw-start: /pmx-start calls the design step the design canvas", () => {
  const skill = readFileSync(path.join(repo, ".claude", "skills", "pmx-start", "SKILL.md"), "utf8");
  assert.match(skill, /`design\/` \(the design canvas\)/);
  assert.match(skill, /`design` is `ai` \(the AI design canvas,/);
  assert.doesNotMatch(skill, OLD_WORDS);
});
