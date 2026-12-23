// no-design-question (T-068): the wizard and /pmx-start do not ask for a design tool; answers files keep working.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PassThrough } from "node:stream";
import { QUESTIONS, normalize } from "../lib/install/answers.mjs";
import { runWizard } from "../lib/install/wizard.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");

// Answers each prompt when it appears, so the test does not depend on how many questions there are.
async function drive(reply) {
  const input = new PassThrough();
  input.setRawMode = () => {};
  const output = new PassThrough();
  output.columns = 200;
  const prompts = [];
  let text = "";
  let left = "";
  output.on("data", (d) => {
    text += d;
    left += d;
    for (let m; (m = /\? ([^\n]*?)(?:  \x1b\[2m\(← back\)\x1b\[22m\n|: )/.exec(left)); left = left.slice(m.index + m[0].length)) {
      prompts.push(m[1]);
      setTimeout(() => input.write(reply(m[1], prompts)), 15);
    }
  });
  const { answers } = await runWizard({ input, output, githubLogin: "octo" });
  return { answers, prompts, text };
}

// Runs the wizard with a home folder of its own.
async function wizard(reply) {
  const home = tempDir("pmx-ndq-");
  const saved = { HOME: process.env.HOME, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME };
  process.env.HOME = home;
  process.env.XDG_CONFIG_HOME = path.join(home, ".config");
  try {
    return await drive(reply);
  } finally {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}
const BACK = "\x1b[D";
const LAST = "\x1b[A\r"; // up from the first option: the last one (None)

test("ndq-wizard: the wizard does not ask for a design tool and the project keeps the default", { timeout: 20000 }, async () => {
  let back = false;
  const { answers, prompts, text } = await wizard((label) => {
    if (label.startsWith("Service name")) return "shop\n";
    if (label.startsWith("Infrastructure") && !back) { back = true; return BACK; }
    return "\r";
  });
  assert.ok(!prompts.some((p) => /design/i.test(p)), prompts.join(" | "));
  assert.equal(prompts[prompts.indexOf("Infrastructure") + 1], "Frontend", "back from the infrastructure question");
  assert.deepEqual(normalize(answers), normalize({ name: "shop", githubOwner: "octo" }), "the same project as before");
  assert.equal(normalize(answers).answers.design, "ai");
  assert.match(text, /^Design: AI design page .*"design": "none"/m, "says the step is on and how to leave it out");
  assert.match(text, /^  design: ai$/m, "the summary shows it");
});

test("ndq-wizard: without a frontend the design is none, also after going back to change the frontend", { timeout: 20000 }, async () => {
  const none = await wizard((label) => (label.startsWith("Service name") ? "shop\n" : label === "Frontend" ? LAST : "\r"));
  assert.equal(none.answers.frontend, "none");
  assert.equal(none.answers.design, "none");
  assert.deepEqual(normalize(none.answers).errors, []);
  assert.match(none.text, /^Design: none \(no frontend/m, "says so");
  assert.doesNotMatch(none.text, /^Design: AI design page/m);
  assert.match(none.text, /^  design: none$/m, "the summary shows it");

  let visits = 0;
  const changed = await wizard((label) => {
    if (label.startsWith("Service name")) return "shop\n";
    if (label === "Frontend") return ++visits === 1 ? LAST : "\r";
    if (label === "Infrastructure" && visits === 1) return BACK;
    return "\r";
  });
  assert.equal(visits, 2);
  assert.equal(changed.answers.frontend, "react-vite");
  assert.equal(changed.answers.design, "ai");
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
