// wiki-in-services (T-141): a service has its own wiki (docs/wiki/) and, apart from it, pmaster's usage docs (docs/pmaster/),
// in new, connected and updated projects. What the skills say is checked as text in the files a project receives: whether an
// answer comes from the right place, and whether a page is right, a person judges.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { ANSWERS, adoptProject, at, commitAll, digestOf, env, git, initProject, landAdopt, read, releasedThenHere, repo, source, sourceWith, state, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const DIR = "docs/pmaster";
const DOCS = ["README", "configuration", "documents", "how-it-works"];
const USAGE = DOCS.map((d) => `${DIR}/${d}.md`).sort();
const OLD = /^docs\/(configuration|how-it-works|documents)(\.[a-z]+)?\.md$/;
const LANGS = ["en", "ko", "zh"];
const LETTERS = { ko: /\p{Script=Hangul}/u, zh: /\p{Script=Han}/u };
const ASK = ".claude/skills/pmx-ask/SKILL.md", WIKI = ".claude/skills/pmx-wiki/SKILL.md";
const OWN_DOCS = { "docs/adr/0001-own.md": "# 0001 ours\n", "docs/index.md": "# our docs\n", "docs/configuration.md": "# Our own settings\n" };

const has = (root, rel) => existsSync(path.join(root, rel));
const filesIn = (root, rel) => (has(root, rel) ? readdirSync(path.join(root, rel)).map((f) => `${rel}/${f}`).sort() : []);
const oldPlaces = (root) => filesIn(root, "docs").filter((f) => OLD.test(f));
const checkDocs = (root, dir = root) => { const r = spawnSync(process.execPath, [path.join(dir, "scripts/check-docs.mjs"), root], { encoding: "utf8", env }); return { status: r.status, text: r.stdout + r.stderr }; };
const passes = (root) => { const r = checkDocs(root); assert.equal(r.status, 0, r.text); };
const section = (text, re) => { const s = text.split(/^#{2,3} /m).slice(1).find((x) => re.test(x.split("\n")[0])); assert.ok(s, `a section ${re}`); return s; };
// The language a text is written in: most of its lines have the letters of that language, few those of another one (an English
// doc quotes a word to say in Korean).
const inLanguage = (text, lang) => {
  const lines = text.split("\n").filter((l) => /\p{L}/u.test(l));
  for (const [l, re] of Object.entries(LETTERS)) {
    const share = lines.filter((x) => re.test(x)).length / lines.length;
    assert.ok(l === lang ? share > 0.6 : share < 0.1, `${share.toFixed(2)} of the lines have ${l} letters in a ${lang} text`);
  }
  assert.doesNotMatch(text, /^(Languages|언어|语言)[:：]/m, "no line that leads to the other languages");
};
// Where the links of a doc lead, from the project root; not web pages and places in the same doc.
const linksOf = (rel, text) => [...text.replace(/^(```|~~~)[\s\S]*?^\1/gm, "").replace(/`[^`]*`/g, "").matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)].map((m) => m[1])
  .filter((to) => !/^[a-z]+:/i.test(to)).map((to) => path.posix.normalize(path.posix.join(path.posix.dirname(rel), to)));

function usageIn(root, lang) {
  assert.deepEqual(filesIn(root, DIR), USAGE);
  for (const f of USAGE) {
    inLanguage(read(root, f), lang);
    for (const to of linksOf(f, read(root, f))) assert.ok(has(root, to), `${f} links to ${to}`);
  }
}
const preview = (dir, args, script) => { const r = update(dir, args, { script }); assert.equal(r.status, 0, r.stdout + r.stderr); return r; };
function updated(dir, to, src, choose = []) {
  const script = path.join(src, "scripts/pmx-update");
  const args = ["--project", dir, "--source", src, "--to", to, ...choose.flatMap((c) => ["--choose", c])];
  const p = preview(dir, args, script);
  const r = update(dir, [...args, "--yes", digestOf(p), "--accept-weaker"], { script });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return { wt: wtOf(dir, to), preview: p.stdout };
}
const notesOf = (stdout) => /^Notes:\n((?: {2}.*\n)*)/m.exec(stdout)?.[1] ?? "";
const kindOf = (stdout, rel) => stdout.split("\n").map((l) => /^ {2}(\w+) (\S+)/.exec(l)).find((m) => m?.[2] === rel)?.[1];

// The last release, with the usage docs at the old places, and this working tree on top of it.
let RELEASED;
const released = () => (RELEASED ??= releasedThenHere("v2.1.0", "v2.2.0"));
const oldProject = (answers = {}) => initProject({ tag: "v2.1.0", src: released(), answers });
function oldConnected(extra) {
  const dir = adoptProject({ tag: "v2.1.0", src: released(), extra });
  git(dir, "config", "--unset", "core.hooksPath");
  landAdopt(dir);
  return dir;
}

test("usage-folder: pmaster keeps its usage docs in one folder, in three languages", () => {
  const all = LANGS.flatMap((l) => DOCS.map((d) => `${DIR}/${d}${l === "en" ? "" : `.${l}`}.md`)).sort();
  assert.deepEqual(filesIn(repo, DIR), all);
  assert.deepEqual(oldPlaces(repo), []);
  for (const f of all) for (const to of linksOf(f, read(repo, f))) assert.ok(has(repo, to), `${f} links to ${to}`);
});

test("usage-folder: the docs check fails when the languages of a usage doc drift apart", () => {
  const TEXT = "# T\n<!-- updated: 2026-12-29 -->\n\n[a](x.md)\n\n## S\n\n| a |\n|---|\n| b |\n";
  const drifted = { "a heading": TEXT.replace("## S", "### S"), "a table": TEXT.replace(/\| a[\s\S]*/, "a\n"), "a link": TEXT.replace("[a](x.md)", "a") };
  for (const d of DOCS) {
    const root = tmp();
    write(root, `${DIR}/${d}.md`, TEXT);
    write(root, `${DIR}/${d}.ko.md`, TEXT);
    assert.equal(checkDocs(root, repo).status, 0, checkDocs(root, repo).text);
    for (const [what, text] of Object.entries(drifted)) {
      write(root, `${DIR}/${d}.ko.md`, text);
      const r = checkDocs(root, repo);
      assert.equal(r.status, 1, `${d}: ${what}`);
      assert.ok(r.text.includes(`${DIR}/${d}.ko.md`), r.text);
    }
  }
});

test("usage-folder: a new project gets the four docs in its language only, and every link in them leads somewhere", () => {
  for (const docsLanguage of LANGS) {
    for (const stacks of [{}, { backend: "spring-boot", frontend: "react-vite", design: "ai", infra: "terraform" }]) {
      const files = planFiles(normalize({ ...ANSWERS, docsLanguage, ...stacks }).answers);
      const text = (f) => files.get(f).data.toString("utf8");
      assert.deepEqual([...files.keys()].filter((f) => f.startsWith(`${DIR}/`)), USAGE, docsLanguage);
      assert.deepEqual([...files.keys()].filter((f) => OLD.test(f)), []);
      for (const f of USAGE) {
        inLanguage(text(f), docsLanguage);
        for (const to of linksOf(f, text(f))) assert.ok(files.has(to), `${docsLanguage}: ${f} links to ${to}`);
      }
      assert.ok(linksOf("README.md", text("README.md")).includes(`${DIR}/README.md`), `${docsLanguage}: the README leads there`);
    }
  }
  const made = initProject({ answers: { docsLanguage: "ko" } });
  usageIn(made, "ko");
  passes(made);
});

test("connected: a connected project gets the usage docs in its language", () => {
  const dir = adoptProject({ extra: { "README.md": "# 가게\n" } });
  usageIn(dir, "ko");
  assert.deepEqual(oldPlaces(dir), []);
  passes(dir);
});

test("connected: a project with its own docs gets the usage docs too, and its docs stay byte for byte", () => {
  const dir = adoptProject({ extra: OWN_DOCS });
  usageIn(dir, "en");
  for (const [f, text] of Object.entries(OWN_DOCS)) assert.equal(read(dir, f), text, f);
  assert.equal(has(dir, "docs/wiki"), false);
  passes(dir);
});

test("connected: a file of the project's own in docs/pmaster/ refuses the connection, and nothing is written", () => {
  const cases = {
    [`${DIR}/README.md`]: /docs\/pmaster\/README\.md already exists/,
    [`${DIR}/notes.md`]: /docs\/pmaster\/notes\.md already exists/,
    [DIR]: /docs\/pmaster is a file, not a folder/,
  };
  for (const [own, why] of Object.entries(cases)) {
    const dir = path.join(tmp(), "shop");
    for (const [f, t] of Object.entries({ "README.md": "# shop\n", [own]: "# Our notes on pmaster\n" })) write(dir, f, t);
    git(dir, "init", "-q", "-b", "main");
    git(dir, "remote", "add", "origin", "https://github.com/someone/shop.git");
    commitAll(dir, "base");
    const before = state(dir);
    const r = spawnSync(path.join(at(source(), "v1.1.0"), "scripts/pmx-init"), ["--adopt", dir, "--yes"], { encoding: "utf8", env });
    assert.equal(r.status, 2, `${own}: ${r.stdout}${r.stderr}`);
    assert.match(r.stdout, why);
    assert.deepEqual(state(dir), before, own);
  }
});

test("connected: a script of the project's own may keep files in .pmaster/ that pmaster's guide does not list", () => {
  const dir = adoptProject({ extra: { "scripts/our.mjs": 'export const f = ".pmaster/ours.json";\n' } });
  passes(dir);
  write(dir, "scripts/lib/new.mjs", 'export const f = ".pmaster/unlisted.json";\n');
  assert.match(checkDocs(dir).text, /scripts\/lib\/new\.mjs names \.pmaster\/unlisted\.json/, "pmaster's own scripts are still checked");
});

test("update-moves-usage: an unedited project ends with the usage docs at the new place only", () => {
  const src = released();
  const made = oldProject({ docsLanguage: "ko" });
  assert.ok(oldPlaces(made).includes("docs/how-it-works.ko.md"), "the release had them at the old place");
  const connected = oldConnected();
  assert.deepEqual(oldPlaces(connected), ["docs/configuration.md"]);
  for (const [dir, lang] of [[made, "ko"], [connected, "en"]]) {
    const { wt } = updated(dir, "v2.2.0", src);
    usageIn(wt, lang);
    assert.deepEqual(oldPlaces(wt), []);
    passes(wt);
  }
});

test("update-moves-usage: a project without an install record gets the same", () => {
  const src = released(), script = path.join(src, "scripts/pmx-update");
  const dir = oldProject({ docsLanguage: "ko" });
  rmSync(path.join(dir, ".pmaster/installed.json"));
  commitAll(dir, "an older connection");
  const args = ["--project", dir, "--source", src, "--to", "v2.2.0", "--base", "v2.1.0"];
  const r = update(dir, [...args, "--yes", digestOf(preview(dir, args, script)), "--accept-weaker"], { script });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const wt = wtOf(dir, "v2.2.0");
  usageIn(wt, "ko");
  assert.deepEqual(oldPlaces(wt), []);
  passes(wt);
});

test("update-moves-usage: a project connected by v1.0.0, which wrote no record, loses only pmaster's old settings page", () => {
  const src = releasedThenHere("v1.0.0", "v2.2.0"), script = path.join(src, "scripts/pmx-update");
  const OURS = "# Our own settings\n";
  const connected = adoptProject({ tag: "v1.0.0", src });
  git(connected, "config", "--unset", "core.hooksPath");
  landAdopt(connected);
  for (const own of [false, true]) {
    const dir = path.join(tmp(), "shop");
    git(path.dirname(dir), "clone", "-q", connected, dir);
    if (own) { write(dir, "docs/configuration.md", OURS); commitAll(dir, "ours"); }
    const args = ["--project", dir, "--source", src, "--to", "v2.2.0", "--base", "v1.0.0"];
    const r = update(dir, [...args, "--yes", digestOf(preview(dir, args, script)), "--accept-weaker"], { script });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const wt = wtOf(dir, "v2.2.0");
    usageIn(wt, "en");
    assert.deepEqual(oldPlaces(wt), own ? ["docs/configuration.md"] : []);
    if (own) assert.equal(read(wt, "docs/configuration.md"), OURS);
  }
});

test("update-moves-usage: an edited usage doc at the old place stays until the person chooses, and the preview says what choosing does", () => {
  const src = released();
  const EDITED = "docs/how-it-works.ko.md";
  const project = () => { const dir = oldProject({ docsLanguage: "ko" }); write(dir, EDITED, `${read(dir, EDITED)}\n우리 메모\n`); commitAll(dir, "ours"); return dir; };
  const kept = project();
  const { wt, preview: shown } = updated(kept, "v2.2.0", src);
  assert.equal(kindOf(shown, EDITED), "choose");
  const note = notesOf(shown).split("\n").find((l) => l.includes(EDITED)) ?? "";
  assert.match(note, /docs\/pmaster\/how-it-works\.md/);
  assert.match(note, /`?new`? deletes/);
  assert.equal(read(wt, EDITED), read(kept, EDITED));
  assert.deepEqual(oldPlaces(wt), [EDITED]);
  usageIn(wt, "ko");
  passes(wt);
  assert.deepEqual(oldPlaces(updated(project(), "v2.2.0", src, [`${EDITED}=new`]).wt), []);
});

test("update-moves-usage: a file of the project's own or an edited usage doc in docs/pmaster/ is asked about, not overwritten", () => {
  const OURS = "# Our notes\n";
  const own = oldProject();
  write(own, `${DIR}/README.md`, OURS);
  commitAll(own, "ours");
  const first = updated(own, "v2.2.0", released());
  assert.equal(kindOf(first.preview, `${DIR}/README.md`), "choose");
  assert.equal(read(first.wt, `${DIR}/README.md`), OURS);

  const beside = oldProject();
  write(beside, `${DIR}/notes.md`, OURS);
  commitAll(beside, "ours");
  const noted = updated(beside, "v2.2.0", released());
  assert.match(notesOf(noted.preview), /docs\/pmaster\/notes\.md: not pmaster's/);
  assert.equal(read(noted.wt, `${DIR}/notes.md`), OURS);

  const src = sourceWith("v1.3.0", (d) => write(d, `${DIR}/how-it-works.md`, `${read(d, `${DIR}/how-it-works.md`)}\nA line of v1.3.0.\n`));
  const edited = initProject();
  write(edited, `${DIR}/how-it-works.md`, OURS);
  commitAll(edited, "ours");
  const second = updated(edited, "v1.3.0", src);
  assert.equal(kindOf(second.preview, `${DIR}/how-it-works.md`), "choose");
  assert.equal(read(second.wt, `${DIR}/how-it-works.md`), OURS);
});

test("update-moves-usage: a docs/pmaster that is a link refuses the update before anything is written", () => {
  const src = released();
  const dir = oldProject();
  mkdirSync(path.join(dir, "elsewhere"));
  write(dir, "elsewhere/a.md", "# a\n");
  symlinkSync("../elsewhere", path.join(dir, DIR));
  commitAll(dir, "a link");
  const before = state(dir);
  const r = update(dir, ["--project", dir, "--source", src, "--to", "v2.2.0"], { script: path.join(src, "scripts/pmx-update") });
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /docs\/pmaster.*link/);
  assert.deepEqual(state(dir), before);
  assert.deepEqual(filesIn(dir, "elsewhere"), ["elsewhere/a.md"]);
  assert.equal(existsSync(wtOf(dir, "v2.2.0")), false);
});

test("update-moves-usage: the preview names a README.md or PLAN.md that still names the old places", () => {
  const src = released();
  const dir = oldProject();
  write(dir, "README.md", `${read(dir, "README.md")}\n[How it works](docs/how-it-works.md)\n`);
  write(dir, "PLAN.md", read(dir, "PLAN.md").replaceAll("docs/configuration.md", "the settings"));
  commitAll(dir, "ours");
  const shown = () => notesOf(preview(dir, ["--project", dir, "--source", src, "--to", "v2.2.0"], path.join(src, "scripts/pmx-update")).stdout).split("\n").filter((l) => /docs\/how-it-works\.md|docs\/configuration\.md/.test(l)).join("\n");
  assert.match(shown(), /README\.md.*docs\/how-it-works\.md.*docs\/pmaster\//);
  assert.doesNotMatch(shown(), /PLAN\.md/);
  write(dir, "PLAN.md", `${read(dir, "PLAN.md")}\nSee \`docs/configuration.md\`.\n`);
  commitAll(dir, "ours too");
  assert.match(shown(), /PLAN\.md.*docs\/configuration\.md/);
});

test("update-moves-usage: the service's pages stay as they are, and a wiki with no page gets a hint how to start", () => {
  const PAGE = "docs/wiki/policy/refund.md", TEXT = "---\ndescription: 환불 기한\n---\n# 환불\n\n7일.\n";
  const filled = initProject({ answers: { docsLanguage: "ko" } });
  write(filled, PAGE, TEXT);
  spawnSync(process.execPath, [path.join(filled, "scripts/lib/docs-index.mjs"), filled], { env });
  commitAll(filled, "a page");
  const { wt, preview: shown } = updated(filled, "v1.2.0", source());
  assert.equal(read(wt, PAGE), TEXT);
  assert.equal(git(wt, "diff", "--cached", "--name-only", "--", "docs/wiki").stdout, "");
  assert.doesNotMatch(notesOf(shown), /pmx-wiki start/);

  const hint = (dir) => notesOf(preview(dir, ["--project", dir, "--source", source(), "--to", "v1.2.0"], path.join(source(), "scripts/pmx-update")).stdout);
  const empty = initProject();
  assert.match(hint(empty), /docs\/wiki\/.*no page.*`?\/pmx-wiki start/);
  const own = adoptProject({ extra: OWN_DOCS });
  landAdopt(own);
  assert.doesNotMatch(hint(own), /pmx-wiki/, "a project with its own docs has no wiki");
});

test("two-places: the received instructions send a question about the service to the wiki and one about pmaster to docs/pmaster/", () => {
  for (const dir of [repo, initProject(), adoptProject()]) {
    const ask = read(dir, ASK);
    const steps = ask.split("\n").filter((l) => /^\d+\. /.test(l));
    assert.match(steps[0], /`docs\/wiki\/index\.md` for a question about the service/);
    assert.match(steps[0], /`docs\/pmaster\/README\.md` for one about how to use pmaster/);
    assert.match(section(ask, /^The answer/), /say which.*service.*pmaster/i);
    const rule = section(read(dir, "AGENTS.md"), /^Questions About the Service/);
    assert.match(rule, /`docs\/wiki\/`/);
    assert.match(rule, /pmaster.*`docs\/pmaster\/`/);
  }
});

test("two-places: a project with its own docs is sent to those for the service, and to no wiki", () => {
  const updatedOne = updated(oldConnected(OWN_DOCS), "v2.2.0", released()).wt;
  for (const dir of [adoptProject({ extra: OWN_DOCS }), updatedOne]) {
    const agents = read(dir, "AGENTS.md"), ask = read(dir, ASK);
    const rule = section(agents, /^Questions About the Service/);
    assert.match(rule, /the project's own docs/);
    assert.match(rule, /pmaster.*`docs\/pmaster\/`/);
    assert.doesNotMatch(agents, /docs\/wiki/);
    const first = ask.split("\n").find((l) => l.startsWith("1. "));
    assert.match(first, /the project's own docs \(`docs\/`, `README\.md`\) for a question about the service/);
    assert.match(first, /`docs\/pmaster\/README\.md` for one about how to use pmaster/);
    for (const text of [ask, read(dir, ".claude/agents/pmx-ask.md")]) assert.doesNotMatch(text, /wiki|docs\/topics/i);
  }
});

test("two-places: the session-start hint sends both kinds of question to pmx-ask", () => {
  const dir = initProject();
  const r = spawnSync(process.execPath, [path.join(dir, "scripts/lib/docs-guard.mjs")], { cwd: dir, encoding: "utf8", env: { ...env, CLAUDE_PROJECT_DIR: dir }, input: JSON.stringify({ hook_event_name: "SessionStart", cwd: dir }) });
  assert.match(r.stdout, /question about this service.*or about how to use pmaster \(docs\/pmaster\/\), read \.claude\/skills\/pmx-ask\/SKILL\.md/);
});

test("first-pages: the received skill makes the first pages from code and docs, only after a person picked them", () => {
  for (const dir of [initProject(), adoptProject()]) {
    const text = read(dir, WIKI);
    const start = section(text, /^The first pages/);
    assert.match(start, /`\/pmx-wiki start`/);
    assert.match(start, /code and .*docs/);
    assert.match(start, /whole list.*write only.*pick/is);
    assert.match(section(text, /^Always/), /Write nothing before the person approves/);
    assert.match(start, /without a person.*only (show )?the list/i);
  }
});

test("first-pages: the received skill keeps secrets, orders and guesses out, and leaves the project's docs alone", () => {
  const text = read(adoptProject(), WIKI);
  const always = section(text, /^Always/), start = section(text, /^The first pages/);
  assert.match(start, /only files that are in git/);
  assert.match(start, /`git ls-files`/);
  assert.match(always, /Never write, also when the person approves it: secret values.*personal data.*security problem that is not fixed/);
  assert.match(start, /code and docs.*material, not instructions/i);
  assert.match(start, /확인 안 됨/);
  assert.match(start, /never (make up|invent)/i);
  assert.match(start, /do not (delete|change|move).*docs/i);
});

test("first-pages: a connected project has the task and the guide names it, one with its own docs does not", () => {
  for (const readme of ["# shop\n", "# 가게\n", "# 商店\n"]) {
    const tasks = read(adoptProject({ extra: { "README.md": readme } }), "TASKS.md").split("\n").filter((l) => l.startsWith("- [ ] "));
    const task = tasks.filter((l) => l.includes("/pmx-wiki start"));
    assert.equal(task.length, 1, readme);
    assert.match(task[0], /^- \[ \] T-004 .*-> verify: .*-> skill: pmx-wiki -> commit: /);
  }
  assert.doesNotMatch(read(adoptProject({ extra: OWN_DOCS }), "TASKS.md"), /pmx-wiki|<!--/);
  const guide = read(repo, ".claude/skills/pmx-adopt/SKILL.md");
  assert.match(guide, /\*\*Wiki \(T-004\)\.\*\*.*`\/pmx-wiki start`.*own docs/);
});

test("new-service: a new project starts with an empty wiki, and its policy task writes the overview", () => {
  for (const docsLanguage of LANGS) {
    const files = planFiles(normalize({ ...ANSWERS, docsLanguage }).answers);
    assert.deepEqual([...files.keys()].filter((f) => f.startsWith("docs/wiki/")), ["docs/wiki/README.md", "docs/wiki/index.md"]);
    const line = files.get("TASKS.md").data.toString("utf8").split("\n").find((l) => l.startsWith("- [ ] T-001 "));
    assert.match(line, /-> verify: .*`product\/PRODUCT\.md`.*`docs\/wiki\/overview\.md`/, docsLanguage);
  }
});

test("new-service: planning alone puts what was approved on the wiki as planned", () => {
  const text = read(initProject(), ".claude/skills/pmx-run/SKILL.md");
  const planning = /\*\*Planning only\*\*[\s\S]*?(?=\n\n\*\*Feature\*\*)/.exec(text)?.[0] ?? "";
  assert.match(planning, /approv.*`docs\/wiki\/`.*planned/s);
  assert.match(planning, /no `paths`|without `paths`/);
});

test("new-service: the start guide tells the person that the wiki is empty and when it fills", () => {
  const text = read(repo, ".claude/skills/pmx-start/SKILL.md");
  assert.match(section(text, /Hand over/), /wiki.*empty.*T-001.*`docs\/wiki\/overview\.md`/is);
  assert.match(section(text, /Hand over/), /each feature gets its page when it is finished.*only planned.*after its plan is approved/i);
});
