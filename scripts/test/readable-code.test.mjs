// readable-code (T-102): the glossary every project gets, the naming rules in the AI's instructions, and the reviewer who
// looks at names. What the planning skill and AGENTS.md say is checked as text: whether an AI follows it is not.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { reviewPrompt, lineup } from "../lib/auto/review.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { adoptProject, commitAll, digestOf, env, git, initProject, out, read, repo, source, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const GLOSSARY = "product/GLOSSARY.md";
const HEAD = { en: ["Term", "Code name", "Plain meaning"], ko: ["용어", "코드 이름", "쉬운 설명"], zh: ["术语", "代码名称", "通俗说明"] };
const base = { name: "shop", githubOwner: "me", gitMode: "fast", backend: "none", frontend: "none", design: "none", infra: "none" };
const answers = (more) => {
  const r = normalize({ ...base, ...more });
  assert.deepEqual(r.errors, []);
  return r.answers;
};
const rows = (text) => text.split("\n").filter((l) => l.startsWith("|"));
const cells = (row) => row.split("|").slice(1, -1).map((c) => c.trim());
// The empty table in the project's language: its head and the line under it, no example rows a reader could take for terms.
function assertEmptyGlossary(text, lang) {
  assert.deepEqual(rows(text).map(cells), [HEAD[lang], ["---", "---", "---"]], lang);
}
// A section of a document, from its heading to the next one of the same level.
function section(text, heading) {
  const level = heading.match(/^#+/)[0];
  const at = `\n${text}`.indexOf(`\n${heading}\n`);
  assert.ok(at >= 0, `no "${heading}" section`);
  return text.slice(at + heading.length).split(new RegExp(`\\n${level} `))[0];
}

test("glossary-in-new-project: every documents language gets its own empty table", () => {
  for (const lang of Object.keys(HEAD)) {
    const file = planFiles(answers({ docsLanguage: lang })).get(GLOSSARY);
    assert.ok(file, `${lang}: ${GLOSSARY} is written`);
    assertEmptyGlossary(file.data.toString("utf8"), lang);
  }
});

const MINE = "# Our words\n\n| Term | Code name | Plain meaning |\n|---|---|---|\n| Order | `order` | a confirmed purchase |\n";
// An existing project, not connected yet, and pmx-init --adopt run on it.
function existing(files) {
  const dir = path.join(tmp(), "shop");
  for (const [f, t] of Object.entries({ "README.md": "# shop\n", "src/app.js": "export const a = 1;\n", ...files })) write(dir, f, t);
  git(dir, "init", "-q", "-b", "main");
  git(dir, "remote", "add", "origin", "https://github.com/someone/shop.git");
  commitAll(dir, "base");
  return dir;
}
function adopt(dir, lang, ...args) {
  const cli = path.join(repo, "scripts", "pmx-init");
  const draft = JSON.parse(spawnSync(cli, ["--adopt", dir, "--print-answers"], { encoding: "utf8", env }).stdout);
  const file = path.join(tmp(), "answers.json");
  writeFileSync(file, JSON.stringify({ ...draft, docsLanguage: lang }));
  const r = spawnSync(cli, ["--adopt", dir, "--answers", file, ...args], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}

test("glossary-in-connected-project: made when missing, and never changed by connecting or updating", () => {
  for (const lang of Object.keys(HEAD)) {
    const dir = existing({});
    adopt(dir, lang, "--yes");
    assertEmptyGlossary(read(dir, GLOSSARY), lang);
  }

  const own = existing({ [GLOSSARY]: MINE });
  assert.match(adopt(own, "en", "--yes"), /^ {2}= product\/GLOSSARY\.md$/m, "the preview says it is kept");
  assert.equal(read(own, GLOSSARY), MINE);

  // A glossary in another place: the person hears about it before anything is written, and it stays as it is.
  const elsewhere = existing({ "docs/Glossary.md": MINE });
  write(elsewhere, "용어집.md", MINE); // not in git yet
  const preview = adopt(elsewhere, "en");
  assert.match(preview, /^ {2}! .*docs\/Glossary\.md.*용어집\.md.*product\/GLOSSARY\.md/m);
  assert.ok(!existsSync(path.join(elsewhere, GLOSSARY)), "the preview writes nothing");
  adopt(elsewhere, "en", "--yes");
  assertEmptyGlossary(read(elsewhere, GLOSSARY), "en");
  assert.equal(read(elsewhere, "docs/Glossary.md"), MINE);
  assert.doesNotMatch(adopt(existing({}), "en"), /^ {2}! .*glossary/im, "no such note without one");

  // An update: terms stay, and a project from before the glossary does not get one (planning makes it).
  const filled = initProject();
  write(filled, GLOSSARY, MINE);
  commitAll(filled);
  const older = initProject();
  rmSync(path.join(older, GLOSSARY));
  commitAll(older);
  const connected = adoptProject();
  write(connected, GLOSSARY, MINE);
  commitAll(connected);
  git(connected, "switch", "-q", "main");
  git(connected, "merge", "-q", "--ff-only", "chore/pmx-adopt");
  for (const [dir, want] of [[filled, MINE], [older, null], [connected, MINE]]) {
    const p = update(dir, ["--source", source(), "--to", "v1.2.0"]);
    assert.equal(p.status, 0, p.stdout + p.stderr);
    assert.doesNotMatch(p.stdout, /GLOSSARY/);
    const r = update(dir, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const wt = wtOf(dir);
    assert.match(out(wt, "status", "--porcelain"), /scripts\/new-tool/, "the update was applied");
    assert.equal(existsSync(path.join(wt, GLOSSARY)) ? read(wt, GLOSSARY) : null, want);
  }
});

test("terms-kept-after-approval: planning asks about a clash before the approval and moves confirmed terms after it", () => {
  const plan = read(repo, ".claude/skills/pmx-plan/SKILL.md");
  const step = (n) => plan.split("\n").find((l) => l.startsWith(`${n}. `)) ?? "";
  assert.match(step(0), /Read .*`product\/GLOSSARY\.md`/, "read before the draft");

  const terms = section(plan, "## Terms");
  assert.match(terms, /Only terms the person confirms/);
  for (const part of ["the term", "code name (English)", "plain meaning"]) assert.ok(terms.includes(part), part);
  const clash = terms.split(/(?<=\.) /).find((s) => s.includes("another code name")) ?? "";
  assert.match(clash, /ask the person.*before the approval/, "a clash is asked about, in the same sentence");
  assert.match(plan, /^\| 용어 \| 코드 이름 \| 쉬운 설명 \|$/m, "the intent template has the table");

  assert.match(step(7), /the confirmed terms/, "the approval page shows them");
  assert.match(step(8), /approved: intent and acceptance/);
  assert.match(step(8), /Leave `product\/GLOSSARY\.md` as it is/, "planning does not write it: the file would stay behind in this folder");
  const feature = section(read(repo, ".claude/skills/pmx-run/SKILL.md"), "## 2. Procedure by type").split("**Feature**")[1].split("**Bug**")[0].split("\n");
  const at = (start) => feature.findIndex((l) => l.startsWith(start));
  assert.ok(at("1. ") >= 0 && at("1. ") < at("2a. ") && at("2a. ") < at("3. "), "after the approval of step 1, before the first commit of step 3");
  assert.match(feature[at("1. ")], /not approved, run `pmx-plan`/);
  const move = feature[at("2a. ")];
  assert.match(move, /copy the confirmed terms of the approved intent.*`product\/GLOSSARY\.md`/);
  assert.match(move, /on this task's branch/);
  assert.match(move, /missing, make it/);
  assert.match(move, /Skip this.*autonomous work/);
  assert.match(plan, /every piece but the first of the merge order, the line `Glossary: /, "a split copies them once");
  assert.match(read(repo, "scripts/lib/auto/main.mjs"), /do not (create or )?change .*product\/GLOSSARY\.md/i, "the leader of autonomous work is told so too");
});

test("naming-rules: the same rules reach every stack and connected projects", () => {
  const check = (text, heading, label) => {
    const s = section(text, heading);
    assert.match(s, /`product\/GLOSSARY\.md`.*when (it|the file) (is there|exists)/i, label);
    assert.match(s, /one name for one meaning/i, label);
    for (const what of ["folder", "class", "file", "method"]) assert.match(s, new RegExp(what, "i"), `${label}: ${what}`);
    for (const example of ["placeOrder", "cancelPayment", "Manager", "Util", "Helper", "Common", "process", "handle"]) assert.ok(s.includes(`\`${example}\``), `${label}: ${example}`);
    assert.match(s, /framework requires are fine/i, label);
    assert.match(s, /`handlePaymentError` is fine/, label);
    assert.match(s, /a folder name says .* class or file name .* method name what it does/i, label);
    assert.match(s, /only to (the )?names you add/i, label);
    assert.match(s, /do not rename/i, label);
  };
  for (const more of [{}, { backend: "spring-boot" }, { frontend: "react-vite" }, { backend: "spring-boot", frontend: "nextjs", design: "ai" }]) {
    for (const docsLanguage of ["ko", "en"]) {
      const a = answers({ ...more, docsLanguage });
      check(planFiles(a).get("AGENTS.md").data.toString("utf8"), "## Naming", JSON.stringify(more));
    }
  }
  const dir = existing({});
  adopt(dir, "ko", "--yes");
  check(read(dir, "AGENTS.md"), "### Naming", "connected");
});

const NAMES = /names the change adds.*product\/GLOSSARY\.md/i;
test("review-checks-names: a code reviewer who opens the repository looks at the new names", () => {
  const dir = tmp();
  const files = {
    ".gitignore": "/.env\n", "workflow.config.json": JSON.stringify({ docsLanguage: "en" }), "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-001 note -> feature: demo -> verify: `x`\n\n## Completed\n",
    "product/features/demo/intent.md": "# demo intent\n\n<!-- pmx:ai-assumptions -->\n\n<!-- pmx:hard-decisions -->\n", "product/features/demo/acceptance.json": '{"items":[]}\n', "src/app.js": "export const a = 1;\n",
  };
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  git(dir, "init", "-q", "-b", "main");
  commitAll(dir, "init");
  git(dir, "switch", "-q", "-c", "feat/x");
  write(dir, "src/app.js", "export const processData = 2;\n");
  commitAll(dir);
  const review = (...args) => {
    const r = spawnSync(path.join(repo, "scripts", "review"), [...args], { cwd: dir, encoding: "utf8", env });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r.stdout;
  };
  for (const n of ["1", "3"]) assert.match(review("code", "demo", "--reviewers", n), NAMES, `${n} reviewers`);
  assert.doesNotMatch(review("plan", "demo", "--reviewers", "1"), NAMES);

  // Autonomous work: with outside models in the other seats too, the seat that asks for names is one that opens the code.
  for (const [count, external] of [[1, []], [2, [{ name: "a" }]], [3, [{ name: "a" }, { name: "b" }]]]) {
    const asked = lineup({ count, changed: ["src/app.js"], external }).filter((seat) =>
      NAMES.test(reviewPrompt({ seat, words: "", acceptance: null, diff: "", open: [], decisions: "", canRun: seat.kind === "claude" })));
    assert.deepEqual(asked.map((s) => s.kind), ["claude"], `${count} reviewers`);
  }
});
