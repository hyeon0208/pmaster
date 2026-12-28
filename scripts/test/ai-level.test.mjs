// ai-level (T-145): one question, "how far may the AI go?", sets the commit, push, pull request and merge settings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PassThrough } from "node:stream";
import { tempDir } from "./temp-dir.mjs";
import { terminal } from "./terminal-screen.mjs";

process.env.LC_ALL = "C"; // git gives its reasons in English
const repo = path.join(import.meta.dirname, "..", "..");
const CONFIG = "workflow.config.json";
const LANGS = ["ko", "en", "zh"];
const LEVELS = ["show", "commit", "pr", "auto"];
const FAST = { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false };
const TEAM = { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false };
const PR = { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true };
// What each step sets in a project that had the fast settings.
const SETS = {
  show: { ...FAST, autoMerge: false },
  commit: { ...FAST, mode: "custom", autoCommit: true, autoMerge: false },
  pr: { ...PR, autoMerge: false },
  auto: { ...PR, autoMerge: true },
};
const gitOf = ({ autoMerge = false, ...g }) => ({ ...g, autoMerge }); // off and left out are the same
const levelTexts = async (lang) => (await import("../lib/auto/text.mjs")).TEXT[lang].config.levels;

function project(git = FAST, { lang = "en", branch = git.mergeInto, more = {} } = {}) {
  const dir = tempDir("ai-level-");
  const g = (...args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  const file = path.join(dir, CONFIG);
  const write = (cfg) => writeFileSync(file, `${JSON.stringify(cfg, null, 2)}\n`);
  g("init", "-q", "-b", git.mergeInto);
  g("config", "user.name", "t");
  g("config", "user.email", "t@example.com");
  g("config", "core.hooksPath", ".git/hooks");
  const start = { $schema: "./workflow.schema.json", maxIterations: 5, git, docsLanguage: lang, review: { reviewers: 2 }, ...more };
  write(start);
  writeFileSync(path.join(dir, "app.txt"), "one\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  if (branch !== git.mergeInto) g("switch", "-qc", branch);
  return {
    dir, g, start, write,
    text: () => readFileSync(file, "utf8"),
    config: () => JSON.parse(readFileSync(file, "utf8")),
    now: () => g("branch", "--show-current").stdout.trim(),
    head: (ref = "HEAD") => g("rev-parse", ref).stdout.trim(),
  };
}

// Opens the question and gives these lines; the input ends after them.
async function answer(dir, lines, options = {}) {
  const { aiSetup } = await import("../lib/pmx-config.mjs");
  const input = new PassThrough();
  const output = new PassThrough();
  let text = "";
  output.on("data", (d) => { text += d; });
  const done = aiSetup(dir, { input, output, env: {}, ...options }); // env: a person's terminal
  input.end(lines.map((l) => `${l}\n`).join(""));
  await done;
  return text;
}
const numberOf = (level) => String(LEVELS.indexOf(level) + 1);

test("one-answer-sets-the-rest: each step sets its values, and nothing else changes", async () => {
  const schema = JSON.parse(readFileSync(path.join(repo, "workflow.schema.json"), "utf8"));
  const { validate } = await import("../lib/json-schema.mjs");
  for (const level of LEVELS) {
    const p = project(FAST, { more: { maxSameFailure: 4 } });
    await answer(p.dir, [numberOf(level), "n"]);
    const { git, ...rest } = p.config();
    const { git: _, ...before } = p.start;
    assert.deepEqual(gitOf(git), SETS[level], level);
    assert.deepEqual(rest, before, `${level}: the other settings`);
    assert.deepEqual(validate(schema, p.config()), [], level);
  }
});

test("one-answer-sets-the-rest: a pull request rule and dev stay when the AI may do less", async () => {
  for (const level of ["show", "commit", "pr"]) {
    const p = project({ ...TEAM, mode: "custom", autoPush: true });
    const said = await answer(p.dir, [numberOf(level), "n"]);
    const { git } = p.config();
    assert.deepEqual([git.mergeInto, git.needPR, git.autoCommit, git.autoPush], ["dev", true, level !== "show", level === "pr"], level);
    if (level !== "pr") assert.match(said, /pull request[^\n]*(stay|still)/i, "says that pull requests stay");
  }
  const down = project({ ...PR, autoMerge: true });
  await answer(down.dir, ["1", "n"]);
  assert.deepEqual(gitOf(down.config().git), { ...PR, autoCommit: false, autoPush: false, autoMerge: false });
});

test("one-answer-sets-the-rest: a project that merges into dev cannot pick overnight merging, and is told why", async () => {
  for (const start of [undefined, "auto"]) {
    const p = project(TEAM);
    const before = p.text();
    const said = await answer(p.dir, ["4"], { start });
    assert.equal(p.text(), before);
    assert.match(said, /merges into main[^\n]*dev/i);
    const kept = await answer(p.dir, [""], { start });
    assert.equal(p.text(), before, `Enter keeps it: ${kept}`);
  }
});

test("one-answer-sets-the-rest: a project that merges into dev and has it on already keeps it", async () => {
  for (const picked of ["", "4"]) {
    const p = project({ ...PR, mergeInto: "dev", autoMerge: true });
    const before = p.text();
    const said = await answer(p.dir, [picked]);
    assert.match(said, /● 4\./);
    assert.doesNotMatch(said, /merges into main[^\n]*dev/i);
    assert.equal(p.text(), before);
  }
});

test("one-answer-sets-the-rest: settings of before the git block count as what they meant", async () => {
  const flow = (more) => { const p = project(TEAM); const { git: _, ...rest } = p.start; p.write({ ...rest, branchStrategy: "gitflow", ...more }); p.g("commit", "-qam", "old"); return p; };
  const held = flow();
  const before = held.text();
  for (const start of [undefined, "auto"]) assert.match(await answer(held.dir, ["4"], { start }), /merges into main[^\n]*dev/i);
  assert.equal(held.text(), before);
  const p = flow();
  const said = await answer(p.dir, [numberOf("commit"), "y"]);
  assert.match(said, /git\.autoPush: true → false/);
  assert.doesNotMatch(said, /git\.(needPR|autoCommit): false/);
  assert.deepEqual([p.config().branchStrategy, p.config().git.mergeInto, p.config().git.needPR], [undefined, "dev", true]);
  assert.equal(p.now(), "chore/ai-level-commit");
  const kept = flow();
  await answer(kept.dir, [numberOf("pr"), "n"]);
  assert.deepEqual(gitOf(kept.config().git), { ...SETS.pr, mergeInto: "dev" }, "the step it was at already is written in the new names");
});

test("shows-where-you-are: each step is shown as the current one after it was picked", async () => {
  for (const lang of LANGS) {
    const texts = await levelTexts(lang);
    const p = project(FAST, { lang });
    for (const level of ["commit", "pr", "auto", "show"]) {
      const said = await answer(p.dir, [numberOf(level), "n"]);
      for (const l of LEVELS) {
        assert.ok(said.includes(texts[l].label), `${lang} ${l}\n${said}`);
        for (const line of texts[l].lines) assert.ok(said.includes(line), `${lang} ${l}: ${line}\n${said}`);
      }
      if (level === "commit") assert.match(said, /git\.autoCommit: false → true/);
      const before = p.text();
      const again = await answer(p.dir, [""]);
      assert.equal(p.text(), before, `${lang} ${level}: Enter changes nothing`);
      const current = again.split("\n").filter((l) => l.includes("●"));
      assert.equal(current.length, 1, again);
      assert.ok(current[0].includes(`${numberOf(level)}. ${texts[level].label}`), `${lang} ${level}\n${again}`);
      if (lang !== "ko") assert.doesNotMatch(said + again, /[가-힣]/);
      assert.doesNotMatch(said + again, /undefined/);
    }
  }
});

test("shows-where-you-are: settings of your own are called that, and Enter keeps them", async () => {
  const own = { ...FAST, mode: "custom", autoCommit: true, autoPush: true };
  for (const git of [own, { ...FAST, autoMerge: true }]) {
    const p = project(git);
    const before = p.text();
    const said = await answer(p.dir, [""]);
    assert.match(said, /your own settings/i);
    assert.doesNotMatch(said, /●/);
    assert.equal(p.text(), before);
  }
});

test("shows-where-you-are: the end of the input is no answer, and what is no step is asked again", async () => {
  for (const start of [undefined, "auto"]) {
    const p = project(FAST);
    const before = p.text();
    await answer(p.dir, [], { start }); // Ctrl+D
    assert.equal(p.text(), before, String(start));
  }
  const p = project(FAST);
  await answer(p.dir, ["7", "commit", "2", "n"]);
  assert.deepEqual(gitOf(p.config().git), SETS.commit);
});

test("commit-on-the-spot: yes commits only the settings file", async () => {
  const p = project(FAST);
  writeFileSync(path.join(p.dir, "app.txt"), "two\n");
  p.g("add", "app.txt");
  await answer(p.dir, [numberOf("commit"), "y"]);
  assert.equal(p.now(), "main", "work goes straight into main here");
  assert.equal(p.g("rev-list", "--count", "HEAD").stdout.trim(), "2");
  assert.equal(p.g("show", "--name-only", "--format=", "HEAD").stdout.trim(), CONFIG);
  assert.equal(p.g("status", "--porcelain").stdout, "M  app.txt\n", "what was staged stays staged");
});

test("commit-on-the-spot: where only pull requests go in, the commit is on a new branch", async () => {
  for (const [git, level] of [[FAST, "pr"], [FAST, "auto"], [TEAM, "commit"]]) {
    const p = project(git);
    const base = git.mergeInto;
    const at = p.head();
    const said = await answer(p.dir, [numberOf(level), ""]);
    const branch = `chore/ai-level-${level}`;
    assert.equal(p.now(), branch, said);
    assert.equal(p.head(base), at, `${base} did not move`);
    assert.equal(p.head(`${branch}~1`), at);
    assert.equal(p.g("status", "--porcelain").stdout, "");
    assert.ok(said.includes(`git push -u origin ${branch}`), said);
    assert.ok(said.includes(`gh pr create --base ${base} --head ${branch}`), said);
  }
});

test("commit-on-the-spot: no commits nothing and shows the commands", async () => {
  const p = project(FAST);
  const at = p.head();
  const said = await answer(p.dir, [numberOf("pr"), "n"]);
  assert.deepEqual([p.now(), p.head()], ["main", at]);
  assert.deepEqual(gitOf(p.config().git), SETS.pr, "the setting is saved");
  assert.ok(said.includes("git switch -c chore/ai-level-pr"), said);
  assert.match(said, /git commit [^\n]*-- workflow\.config\.json/);
});

test("commit-on-the-spot: the end of the input is no yes: the setting is saved, nothing is committed", async () => {
  const p = project(FAST);
  const at = p.head();
  const ended = inTerminal(p, ["ai"], [["Pick a number", "3\r"], ["Commit it now?", "\x04"]]); // Ctrl+D
  assert.equal(ended.status, 0, ended.stdout + ended.stderr);
  assert.deepEqual([p.now(), p.head()], ["main", at]);
  assert.deepEqual(gitOf(p.config().git), SETS.pr);
  assert.match(ended.stdout, /git commit/);
});

test("commit-on-the-spot: another change in the settings file is not committed", async () => {
  for (const staged of [false, true]) {
    const p = project(FAST);
    const at = p.head();
    p.write({ ...p.start, maxIterations: 9 });
    if (staged) p.g("add", CONFIG);
    const said = await answer(p.dir, [numberOf("commit"), "y"]);
    assert.equal(p.head(), at, said);
    assert.equal(p.config().maxIterations, 9);
    assert.deepEqual(gitOf(p.config().git), SETS.commit);
    assert.match(said, /other changes/i);
  }
});

test("commit-on-the-spot: the branch of other work gets no commit; back on main the same step can be committed", async () => {
  const p = project(FAST, { branch: "feat/x" });
  const at = p.head();
  const said = await answer(p.dir, [numberOf("commit"), "y"]);
  assert.equal(p.head(), at, said);
  assert.match(said, /feat\/x/);
  assert.match(said, /git switch main/);
  p.g("switch", "-q", "main");
  await answer(p.dir, [numberOf("commit"), "y"]);
  assert.notEqual(p.head("main"), at);
  assert.equal(p.g("show", "--name-only", "--format=", "main").stdout.trim(), CONFIG);
});

// Types the git commands of the last block that was shown.
function typeGit(p, said) {
  const lines = said.split("\n").filter((l) => /^ {2}git (?!push|diff)/.test(l));
  assert.ok(lines.length, said);
  for (const l of lines) {
    const r = spawnSync("sh", ["-c", l], { cwd: p.dir, encoding: "utf8" });
    assert.equal(r.status, 0, `${l}\n${r.stderr}`);
  }
}

test("commit-on-the-spot: changing your mind on the branch it made commits there again", async () => {
  const p = project(FAST);
  const at = p.head();
  await answer(p.dir, [numberOf("pr"), "y"]);
  const said = await answer(p.dir, [numberOf("show"), "y"]);
  assert.equal(p.now(), "chore/ai-level-pr", said);
  assert.equal(p.g("status", "--porcelain").stdout, "", said);
  assert.equal(p.g("rev-list", "--count", `${at}..HEAD`).stdout.trim(), "2");
  assert.equal(p.head("main"), at);
  assert.ok(said.includes("git push -u origin chore/ai-level-pr"), said);
});

test("commit-on-the-spot: on a branch with other settings the commands shown lead back to main", async () => {
  const p = project(FAST, { branch: "feat/x" });
  p.write({ ...p.start, maxIterations: 7 });
  p.g("commit", "-qam", "other settings");
  typeGit(p, await answer(p.dir, [numberOf("commit")]));
  assert.equal(p.now(), "main");
  await answer(p.dir, [numberOf("commit"), "y"]);
  assert.deepEqual(gitOf(p.config().git), SETS.commit);
  assert.equal(p.g("status", "--porcelain").stdout, "");
});

test("commit-on-the-spot: with the branch of an earlier time still there, the commands shown work", async () => {
  const p = project(FAST);
  p.g("branch", "chore/ai-level-pr");
  typeGit(p, await answer(p.dir, [numberOf("pr"), "y"]));
  assert.equal(p.now(), "chore/ai-level-pr-2");
  assert.equal(p.g("status", "--porcelain").stdout, "");
});

test("commit-on-the-spot: a commit refused without a word is not called committed", async () => {
  const p = project(FAST);
  const hook = path.join(p.dir, ".git", "hooks", "pre-commit");
  mkdirSync(path.dirname(hook), { recursive: true });
  writeFileSync(hook, "#!/bin/sh\nexit 1\n");
  chmodSync(hook, 0o755);
  const said = await answer(p.dir, [numberOf("pr"), "y"]);
  assert.match(said, /could not be committed/);
  assert.doesNotMatch(said, /^Committed/m);
  assert.equal(p.now(), "main");
});

test("commit-on-the-spot: says what else is uncommitted, and when the file is in no commit yet", async () => {
  const p = project(FAST);
  p.write({ ...p.start, git: { ...FAST, needPR: true } });
  assert.match(await answer(p.dir, [numberOf("commit"), "y"]), /other changes[^\n]*git\.needPR/);
  const fresh = project(FAST);
  fresh.g("rm", "-q", "--cached", CONFIG);
  fresh.g("commit", "-qm", "without settings");
  assert.match(await answer(fresh.dir, [numberOf("commit")]), /not in a commit yet/);
});

test("commit-on-the-spot: a step that was never committed leaves nothing behind when another is picked", async () => {
  const p = project(FAST);
  await answer(p.dir, [numberOf("pr"), "n"]);
  const back = await answer(p.dir, [numberOf("show"), "y"]);
  assert.match(back, /git\.needPR: true → false/);
  assert.doesNotMatch(back, /other changes/);
  assert.deepEqual(gitOf(p.config().git), SETS.show);
  await answer(p.dir, [numberOf("auto"), "n"]);
  const said = await answer(p.dir, [numberOf("commit"), "y"]);
  assert.equal(p.g("status", "--porcelain").stdout, "", said);
  assert.equal(p.now(), "main");
  assert.deepEqual(gitOf(p.config().git), SETS.commit);
});

test("commit-on-the-spot: after its pull request was squashed into main, the old branch is not used again", async () => {
  for (const isPulled of [true, false]) {
    const p = project(FAST);
    const old = p.head();
    await answer(p.dir, [numberOf("pr"), "y"]);
    p.g("switch", "-q", "main");
    p.g("merge", "-q", "--squash", "chore/ai-level-pr");
    p.g("commit", "-qm", "squashed");
    p.g("update-ref", "refs/remotes/origin/main", "main");
    if (!isPulled) p.g("reset", "-q", "--hard", old);
    p.g("switch", "-q", "chore/ai-level-pr");
    const at = p.head();
    const said = await answer(p.dir, [numberOf("auto"), "y"]);
    assert.equal(p.head(), at, said);
    assert.match(said, /git switch main/);
    assert.equal(/git pull --ff-only/.test(said), !isPulled, said);
    if (!isPulled) continue;
    typeGit(p, said);
    await answer(p.dir, [numberOf("auto"), "y"]);
    assert.equal(p.now(), "chore/ai-level-auto");
    assert.equal(p.head("HEAD~1"), p.head("main"));
  }
});

test("commit-on-the-spot: a branch with other work is that work's, whatever its name", async () => {
  const p = project(FAST, { branch: "chore/ai-level-x" });
  p.write({ ...p.start, maxIterations: 7 });
  writeFileSync(path.join(p.dir, "app.txt"), "two\n");
  p.g("commit", "-qam", "other work");
  const at = p.head();
  const said = await answer(p.dir, [numberOf("commit"), "y"]);
  assert.equal(p.head(), at, said);
  assert.match(said, /git switch main/);
});

test("commit-on-the-spot: another change that is only staged is not committed", async () => {
  const p = project(FAST);
  const at = p.head();
  p.write({ ...p.start, maxIterations: 9 });
  p.g("add", CONFIG);
  p.write(p.start);
  const said = await answer(p.dir, [numberOf("commit"), "y"]);
  assert.equal(p.head(), at, said);
  assert.match(said, /other changes/i);
  assert.match(p.g("show", `:${CONFIG}`).stdout, /"maxIterations": 9/);
});

test("commit-on-the-spot: a taken branch name or a refused commit leaves you where you were, with the setting saved", async () => {
  const taken = project(FAST);
  taken.g("branch", "chore/ai-level-pr");
  const refused = project(FAST);
  const hooks = path.join(refused.dir, ".git", "hooks");
  mkdirSync(hooks, { recursive: true });
  writeFileSync(path.join(hooks, "pre-commit"), "#!/bin/sh\necho 'no secrets tool here' >&2\nexit 1\n");
  chmodSync(path.join(hooks, "pre-commit"), 0o755);
  for (const [p, why] of [[taken, /already exists/], [refused, /no secrets tool here/]]) {
    const at = p.head();
    const said = await answer(p.dir, [numberOf("pr"), "y"]);
    assert.match(said, why);
    assert.deepEqual([p.now(), p.head()], ["main", at]);
    assert.deepEqual(gitOf(p.config().git), SETS.pr);
    assert.ok(said.includes("git commit"), "the commands are shown");
  }
  assert.equal(refused.g("branch", "--list", "chore/*").stdout, "", "no empty branch is left");
});

// ---------- a new project ----------

async function throughWizard(lang, picks) {
  const { runWizard } = await import("../lib/install/wizard.mjs");
  const { TEXT } = await import("../lib/install/screen/text.mjs");
  const { q, ui } = TEXT[lang];
  const t = terminal({ columns: 80, rows: 24 });
  const done = runWizard({ input: t.input, output: t.output, githubLogin: "octo", env: { HOME: tempDir("ai-level-home-"), LANG: lang } });
  done.catch(() => {});
  await t.press();
  const order = [];
  while (!t.text().includes(ui.confirm)) {
    const key = Object.entries(q).find(([, x]) => t.text().includes(x.ask))?.[0];
    assert.ok(key && order.length < 40, t.text());
    order.push(key);
    await t.press(...(key === "name" ? ["shop"] : picks[key] ?? []), "enter");
  }
  await t.press("enter");
  return { order, made: await done };
}

test("new-project-asks-once: one question in place of the way of working, and the project gets the settings of the step", async () => {
  const { projectFiles } = await import("../lib/install/install.mjs");
  const { normalize } = await import("../lib/install/answers.mjs");
  for (const lang of LANGS) await Promise.all(LEVELS.map(async (level, i) => {
    const { order, made } = await throughWizard(lang, { aiLevel: Array(i).fill("down") });
    assert.equal(order.filter((k) => k === "aiLevel").length, 1, order.join());
    for (const k of ["gitMode", "mergeInto", "needPR", "autoCommit", "autoPush"]) assert.ok(!order.includes(k), k);
    const { answers, errors } = normalize(made.answers);
    assert.deepEqual(errors, []);
    const files = projectFiles(answers, { ...made, env: {} });
    assert.deepEqual(gitOf(JSON.parse(files.get(CONFIG).data).git), SETS[level], `${lang} ${level}`);
    assert.doesNotMatch(files.get("pmx-init.answers.json").data.toString(), /autoMerge/, "the answers file never turns merging on");
  }));
});

test("new-project-asks-once: choosing yourself leads to the earlier questions", async () => {
  const { order, made } = await throughWizard("en", { aiLevel: Array(4).fill("down"), gitMode: ["down"] });
  assert.equal(order.indexOf("gitMode"), order.indexOf("aiLevel") + 1);
  assert.equal(made.answers.gitMode, "team");
  assert.ok(!made.autoMerge);
});

// ---------- a conversation ----------

test("conversation-asks-the-same: aiLevel in an answers file becomes the git settings, in a new and a connected project", async () => {
  const { normalize, gitBlock } = await import("../lib/install/answers.mjs");
  for (const adopt of [false, true]) {
    const base = { name: "shop", githubOwner: "octo", ...(adopt ? { frontend: "none", backend: "none" } : {}) };
    const errorsOf = (more) => normalize({ ...base, ...more }, { adopt }).errors.join("\n");
    const block = (more) => {
      assert.equal(errorsOf(more), "", JSON.stringify(more));
      return gitBlock(normalize({ ...base, ...more }, { adopt }).answers);
    };
    for (const level of ["show", "commit", "pr"]) {
      assert.deepEqual(gitOf(block({ aiLevel: level })), SETS[level], level);
      const dev = block({ aiLevel: level, mergeInto: "dev" });
      assert.deepEqual([dev.mergeInto, dev.needPR, dev.autoCommit, dev.autoPush], ["dev", true, level !== "show", level === "pr"], level);
    }
    assert.deepEqual(block({}), FAST, "without it as before");
    assert.deepEqual(block({ gitMode: "team" }), TEAM);
    for (const more of [{ gitMode: "fast" }, { needPR: true }, { autoCommit: false }, { autoPush: false }]) {
      assert.match(errorsOf({ aiLevel: "pr", ...more }), /aiLevel/, JSON.stringify(more));
    }
    for (const bad of ["push", "toString", true, null]) assert.match(errorsOf({ aiLevel: bad }), /aiLevel: must be one of show, commit, pr/, String(bad));
  }
});

test("conversation-asks-the-same: pmx-start and pmx-adopt ask this question", () => {
  for (const name of ["pmx-start", "pmx-adopt"]) {
    const skill = readFileSync(path.join(repo, ".claude", "skills", name, "SKILL.md"), "utf8");
    for (const word of ["`aiLevel`", "`show`", "`commit`", "`pr`", "scripts/pmx-config auto"]) assert.ok(skill.includes(word), `${name}: ${word}`);
  }
});

// ---------- /pmx-auto while it is off ----------

test("auto-off-leads-here: /pmx-auto says what to run, what to pick and what comes after", async () => {
  const { onPrompt } = await import("../lib/auto/hook.mjs");
  for (const lang of LANGS) {
    const p = project(FAST, { lang });
    const env = { PMX_AUTO_HOME: tempDir("auto-home-"), CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
    const said = onPrompt({ prompt: "/pmx-auto T-010", prompt_id: "p1" }, env, p.dir).block;
    const label = (await levelTexts(lang)).auto.label;
    for (const want of ["scripts/pmx-config auto", label, "main", "/pmx-auto"]) assert.ok(said.includes(want), `${lang} ${want}: ${said}`);
  }
});

test("auto-off-leads-here: a project that merges into dev is told at once that the step cannot be picked", async () => {
  const { onPrompt } = await import("../lib/auto/hook.mjs");
  for (const lang of LANGS) {
    const env = { PMX_AUTO_HOME: tempDir("auto-home-"), CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
    const said = onPrompt({ prompt: "/pmx-auto T-010", prompt_id: "p1" }, env, project(TEAM, { lang }).dir).block;
    assert.match(said, /dev/);
    assert.match(said, /git\.mergeInto/);
  }
});

test("auto-off-leads-here: that command has overnight merging picked, so Enter takes it", async () => {
  const p = project(FAST);
  const said = await answer(p.dir, ["", "y"], { start: "auto" });
  assert.deepEqual(gitOf(p.config().git), SETS.auto, said);
  assert.match(said, /main/);
  assert.match(said, /scripts\/pmx-auto check/);
});

// ---------- only a person ----------

// Runs a script with a terminal of its own, the same way on macOS and Linux. steps: [what the screen says, keys]. Keys
// are typed once that is on the screen, as a person does: before the command listens, the terminal itself eats Ctrl+D.
const PTY = `
import fcntl, json, os, pty, signal, struct, sys, termios
signal.alarm(60)
steps = json.loads(sys.argv[1])
pid, fd = pty.fork()
if pid == 0:
    fcntl.ioctl(0, termios.TIOCSWINSZ, struct.pack("HHHH", 40, 100, 0, 0))
    os.execvp(sys.argv[2], sys.argv[2:])
seen = b""
while True:
    try:
        data = os.read(fd, 4096)
    except OSError:
        data = b""
    if not data:
        break
    seen += data
    sys.stdout.buffer.write(data)
    sys.stdout.flush()
    if steps and steps[0][0].encode() in seen:
        seen = b""
        os.write(fd, steps.pop(0)[1].encode())
sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1]))
`;
const command = path.join(repo, "scripts", "pmx-config");
const outsideClaude = () => { const { CLAUDECODE: _, ...env } = process.env; return env; };
function inTerminal(p, args, steps, { script = command, env = {} } = {}) {
  return spawnSync("python3", ["-c", PTY, JSON.stringify(steps), script, ...args], { cwd: p.dir, encoding: "utf8", timeout: 70_000, env: { ...outsideClaude(), ...env } });
}

test("only-a-person-changes-it: refused inside Claude Code also with a terminal, and without a terminal", () => {
  for (const args of [["ai"], ["auto"], ["auto", "on"]]) {
    const p = project(FAST);
    const before = p.text();
    const inside = inTerminal(p, args, [], { env: { CLAUDECODE: "1" } });
    assert.equal(inside.status, 2, inside.stdout + inside.stderr);
    assert.match(inside.stdout, /Claude Code/);
    assert.equal(spawnSync(command, args, { cwd: p.dir, encoding: "utf8", input: "4\nn\n", env: outsideClaude() }).status, 2, "no terminal");
    assert.equal(p.text(), before);
  }
});

test("only-a-person-changes-it: a person's terminal opens it, and auto on changes that one value as before", () => {
  const p = project(FAST);
  const person = inTerminal(p, ["ai"], [["Pick a number", "2\r"], ["Commit it now?", "n\r"]]);
  assert.equal(person.status, 0, person.stdout + person.stderr);
  assert.deepEqual(gitOf(p.config().git), SETS.commit);
  const on = inTerminal(p, ["auto", "on"], []);
  assert.equal(on.status, 0, on.stdout + on.stderr);
  assert.deepEqual(gitOf(p.config().git), { ...SETS.commit, autoMerge: true });
});

test("auto-off-leads-here: scripts/pmx-config auto itself takes overnight merging on Enter", () => {
  const p = project(FAST);
  const r = inTerminal(p, ["auto"], [["Pick a number", "\r"], ["Commit it now?", "n\r"]]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(gitOf(p.config().git), SETS.auto);
});

test("commit-on-the-spot: auto on and auto off change that one value and offer the commit too", () => {
  for (const [name, before] of [["on", { ...PR, autoMerge: false }], ["off", { ...PR, autoMerge: true }]]) {
    const p = project(before);
    const r = inTerminal(p, ["auto", name], [["Commit it now?", "y\r"]]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.deepEqual(gitOf(p.config().git), { ...PR, autoMerge: name === "on" }, name);
    assert.equal(p.now(), `chore/auto-merge-${name}`);
    assert.equal(p.g("log", "-1", "--format=%s").stdout.trim(), `chore: auto merge ${name}`);
    assert.equal(p.g("show", "--name-only", "--format=", "HEAD").stdout.trim(), CONFIG);
  }
});

test("only-a-person-changes-it: the setting is not saved for an agent session, also without the command", async () => {
  const p = project(FAST);
  const before = p.text();
  await assert.rejects(answer(p.dir, [numberOf("auto"), "n"], { env: { CLAUDECODE: "1" } }), /only a person/);
  assert.equal(p.text(), before);
});

test("new-project-asks-once: scripts/pmx-init makes the project with overnight merging on", async () => {
  const { q, ui, after } = (await import("../lib/install/screen/text.mjs")).TEXT.en;
  const home = tempDir("ai-level-home-");
  writeFileSync(path.join(home, ".gitconfig"), "[user]\n\tname = t\n\temail = t@example.com\n");
  const { order } = await throughWizard("en", { aiLevel: Array(3).fill("down") });
  const typed = { name: "shop", githubOwner: "octo" };
  const steps = order.flatMap((k) => k === "aiLevel"
    ? [[q.aiLevel.ask, "\x1b[B"], [q.aiLevel.options.commit.lines[0].slice(0, 30), "\x1b[B"], [q.aiLevel.options.pr.lines[0].slice(0, 30), "\x1b[B"], [q.aiLevel.options.auto.lines[0].slice(0, 30), "\r"]]
    : typed[k] ? [[q[k].ask, typed[k]], [typed[k], "\r"]] : [[q[k].ask, "\r"]]);
  const env = { HOME: home, XDG_CONFIG_HOME: path.join(home, ".config"), LANG: "en", LC_ALL: "en", GH_TOKEN: "", GITHUB_TOKEN: "", NO_COLOR: "1" };
  const r = inTerminal({ dir: home }, [], [...steps, [ui.confirm.slice(0, 20), "\r"], [after.cross.ask, "\r"]], { script: path.join(repo, "scripts", "pmx-init"), env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(gitOf(JSON.parse(readFileSync(path.join(home, "shop", CONFIG), "utf8")).git), SETS.auto);
});

test("only-a-person-changes-it: an answers file cannot turn on overnight merging", async () => {
  const { normalize } = await import("../lib/install/answers.mjs");
  const base = { name: "shop", githubOwner: "octo" };
  for (const adopt of [false, true]) {
    assert.match(normalize({ ...base, aiLevel: "auto" }, { adopt }).errors.join("\n"), /aiLevel[^\n]*scripts\/pmx-config auto/);
  }
  assert.match(normalize({ ...base, gitMode: "custom", autoMerge: true }).errors.join("\n"), /autoMerge/);
});

test("only-a-person-changes-it: the setup screen of a new project is refused inside Claude Code too", async () => {
  const p = project(FAST);
  const inside = inTerminal(p, [], [], { script: path.join(repo, "scripts", "pmx-init"), env: { CLAUDECODE: "1" } });
  assert.equal(inside.status, 2, inside.stdout + inside.stderr);
  assert.match(inside.stdout, /outside Claude Code/);
  const { projectFiles } = await import("../lib/install/install.mjs");
  const { normalize } = await import("../lib/install/answers.mjs");
  const { answers } = normalize({ name: "shop", githubOwner: "octo", aiLevel: "pr" });
  assert.throws(() => projectFiles(answers, { autoMerge: true, env: { CLAUDECODE: "1" } }), /only a person/);
  assert.doesNotThrow(() => projectFiles(answers, { env: { CLAUDECODE: "1" } }));
});

test("only-a-person-changes-it: the guard keeps the AI from running it, whatever git.autoMerge says", () => {
  const p = project(FAST);
  const guard = (c) => spawnSync("node", [path.join(repo, "scripts", "lib", "guard.mjs")], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command: c }, cwd: p.dir }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: p.dir, PMX_AUTO_RUN: "" },
  }).status;
  for (const c of [
    "scripts/pmx-config ai", "scripts/pmx-config auto", "scripts/pmx-config auto on", "bash scripts/pmx-config ai", "node scripts/lib/pmx-config.mjs auto",
    "script -q /dev/null scripts/pmx-config ai", "script -qec 'scripts/pmx-config auto' /dev/null",
    "tmux send-keys -t x 'scripts/pmx-config auto' Enter", "tmux send-keys -t x scripts/pmx-config Space ai Enter",
    "osascript -e 'tell app \"Terminal\" to do script \"scripts/pmx-config ai\"'",
    "tmux send-keys -t x 'cat a' Enter 'scripts/pmx-config ai' Enter", "zellij run -- scripts/pmx-config ai", "open /tmp/x.command",
    "tmux send-keys -t x scripts/pmx-init Enter", "script -q /dev/null scripts/pmx-init",
    "bash -o pipefail scripts/pmx-config ai", "node -r fs scripts/lib/pmx-config.mjs ai", "bun scripts/lib/pmx-config.mjs ai", "source scripts/pmx-config ai",
    "echo ai | xargs scripts/pmx-config", "X=ai; scripts/pmx-config $X",
    "tmux send-keys -t git 'scripts/pmx-config auto on' Enter", "tmux send-keys -t code 'scripts/pmx-config ai' Enter",
    "tmux new-session -d -s code 'scripts/pmx-config ai'", "tmux new-window -n code scripts/pmx-config ai", "tmux new-window -n '#S' scripts/pmx-config ai",
    "tmux send-keys -t x 'git status; scripts/pmx-config ai' Enter", "tmux new-session -d -s pmx-init 'scripts/pmx-init'",
    "tmux send-keys -t x 'node scripts/lib/install/cli.mjs' Enter", "tmux send-keys -t x 'cd scripts/lib/install && node cli.mjs' Enter",
    "tmux new-session -d 'scripts/pmx-init --out /tmp/b # --answers'", "tmux send-keys -t x 'scripts/pmx-init --out /tmp/b # --adopt' Enter",
    // the person's start of autonomous work stays theirs, whatever else is on the line
    "bash scripts/pmx-auto run", "bash scripts/pmx-auto run scripts/pmx-config", "bash scripts/pmx-auto resume pmx-config",
    "node scripts/lib/auto/main.mjs run scripts/pmx-config", "cd scripts/lib/auto && node main.mjs run x/pmx-config",
    "bash scripts/pmx-auto run --root scripts/pmx-config", "bash scripts/pmx-auto handover --tasks f scripts/pmx-config",
  ]) assert.equal(guard(c), 2, c);
  for (const c of [
    "scripts/pmx-config cross-review", "grep -rn 'scripts/pmx-config auto' docs", "echo 'run scripts/pmx-config ai'",
    "git log --grep 'pmx-config auto'", "tmux send-keys -t x hi Enter", "script -q /dev/null ls",
    "tmux new-window 'less scripts/pmx-config'", "tmux capture-pane -p -t pmx-config", "script -q out.txt grep -rn 'pmx-config auto' docs", "tmux new-session -d 'git diff scripts/lib/pmx-config.mjs'",
    "tmux new-session -d 'node --test scripts/test/pmx-config.test.mjs'", "osascript -e 'display notification \"run scripts/pmx-config ai\"'", "tmux send-keys -t x 'scripts/pmx-config cross-review' Enter",
    "tmux new-window 'scripts/pmx-init --answers a.json --out b'", "node --check scripts/lib/pmx-config.mjs", "open docs/index.html",
    "tmux kill-session -t pmx-init", "tmux new-session -d -s pmx-init 'npm test'", "tmux new-session -d 'claude \"explain scripts/pmx-init\"'",
    "tmux send-keys -t x 'node scripts/lib/install/cli.mjs --answers a.json --out b' Enter", "tmux new-window 'npm install && node cli.mjs'",
  ]) assert.equal(guard(c), 0, c);
});
