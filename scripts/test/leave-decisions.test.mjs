// leave-decisions (T-110): prepare leaves out the tasks a person has to decide and shows each with the reason on the
// start screen, so "all tasks" never hands a decision to the leader.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { onAnswer, onPrompt } from "../lib/auto/hook.mjs";
import { nextTask } from "../lib/auto/order.mjs";
import { paths, readJson, readLines, stateDir, writeJson } from "../lib/auto/state.mjs";
import { textOf } from "../lib/auto/text.mjs";
import { checkVerifyFields, readTasks } from "../lib/verify/tasks.mjs";
import { tempDir } from "./temp-dir.mjs";

const REPO = path.join(import.meta.dirname, "..", "..");
const MAIN = path.join(REPO, "scripts", "lib", "auto", "main.mjs");

// Never the real run's state or login. A started runner ends at once: the temporary project has no scripts/ to freeze.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];
process.env.PMX_AUTO_HOME = tempDir("leave-home-");
const bin = tempDir("leave-bin-");
writeFileSync(path.join(bin, "gh"), "#!/bin/sh\nexit 1\n");
chmodSync(path.join(bin, "gh"), 0o755);
process.env.PATH = `${bin}:${process.env.PATH}`;
const ATTENDED = { PMX_AUTO_HOME: process.env.PMX_AUTO_HOME, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };

const LINES = [
  "## Planned",
  "- [ ] T-1 [backend] Login, not a [decision] -> verify: x",
  "- [ ] T-2 [decision] Which database: a person picks one -> verify: x",
  "- [ ] T-3 [decision][backend] Which host -> verify: x",
  "- [ ] T-4 [backend] Orders -> depends: T-2 -> verify: x",
  "- [ ] T-5 [backend] Refunds -> depends: T-4 -> verify: x",
  "- [ ] T-6 [backend] Cart -> verify: x -> feature: cart",
  "- [ ] T-7 [backend] Coupons -> depends: T-6 -> verify: x",
  "- [ ] T-8 [backend] Search -> depends: T-10 -> verify: x",
  "- [ ] T-9 [backend] Loop -> depends: T-11 -> verify: x",
  "- [ ] T-11 [backend] Loop back -> depends: T-9 -> verify: x",
  "## Completed",
  "- [x] T-10 [backend] Index -> depends: T-2 -> verify: x",
  "- [x] T-12 [decision] Which colors -> verify: x",
  "",
].join("\n");
const HARD = (lines) => `## ⚠ 되돌리기 어려운 결정\n<!-- pmx:hard-decisions -->\n${lines}\n`;
// Two other sections say the words too; only the marked one counts.
const intentOf = (hard) => `# cart\n\n## Decisions\n- 확인: 아직\n\n${hard}\n## Notes\n- confirmed: not yet\n`;
const task = (id, more = {}) => ({ id, title: `title of ${id}`, why: "w", ...more });

// One typed /pmx-auto in a project with LINES and the given plan of the feature cart.
function project({ lang = "en", hard = HARD("- 없음") } = {}) {
  const dir = tempDir("leave-");
  const git = (...args) => assert.equal(spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir }).status, 0, args.join(" "));
  const put = (rel, text) => {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text);
  };
  git("init", "-q", "-b", "main");
  put("workflow.config.json", JSON.stringify({ docsLanguage: lang, git: { autoMerge: true } }));
  put("TASKS.md", LINES);
  put("product/features/cart/intent.md", intentOf(hard));
  const p = paths(stateDir(dir));
  const s = textOf(lang).start;
  assert.equal(onPrompt({ prompt: "/pmx-auto all", prompt_id: "p1", session_id: "s1" }, ATTENDED, dir), null);
  return {
    dir,
    s,
    put,
    // What origin/main has: the folder as it is now.
    toMain() {
      git("add", "-A");
      git("commit", "-qm", "main");
      git("update-ref", "refs/remotes/origin/main", "HEAD");
    },
    prepare(...tasks) {
      const file = path.join(tempDir("leave-tasks-"), "tasks.json");
      writeFileSync(file, JSON.stringify({ tasks, reviewers: "1" }));
      const r = spawnSync(process.execPath, [MAIN, "prepare", "--tasks", file, "--root", dir], { encoding: "utf8", env: process.env });
      const pending = readJson(p.pending);
      return { ...r, screen: pending.screen, kept: pending.tasks?.map((t) => t.id ?? t.title), tasks: pending.tasks };
    },
    start: (shown) => onAnswer({ hook_event_name: "PostToolUse", tool_name: "AskUserQuestion", prompt_id: "p1", session_id: "s1", cwd: dir, tool_input: { questions: [{ question: shown }] }, tool_response: { answers: { [shown]: s.start } } }, ATTENDED, dir),
    approval: () => readJson(p.approval),
    // What a leader of a run in this project does with scripts/pmx-auto add-task.
    running: () => writeJson(p.run, { id: "r1", lang, status: "running", tasks: [{ id: "T-1", title: "Login", status: "working" }] }),
    add: (title) => spawnSync(process.execPath, [MAIN, "add-task", "--title", title, "--why", "w", "--root", dir], { cwd: dir, encoding: "utf8", env: process.env }),
    added: () => readLines(path.join(p.runDir("r1"), "added.jsonl")).map((a) => a.title),
    log: () => readLines(path.join(p.runDir("r1"), "log.jsonl")),
  };
}
// A project with a run at work, whose folder and origin/main say the same.
function atWork(options) {
  const t = project(options);
  t.toMain();
  t.running();
  return t;
}
// A project whose origin/main and folder say different things. Each: the lines of TASKS.md, and what cart's plan says.
function apart(main, folder) {
  const t = project();
  for (const [i, side] of [main, folder].entries()) {
    t.put("TASKS.md", ["## Planned", ...side.lines, ""].join("\n"));
    t.put("product/features/cart/intent.md", intentOf(HARD(side.plan ?? "- 없음")));
    if (!i) t.toMain();
  }
  return t;
}
const lineOf = (text, word) => text.split("\n").find((l) => l.includes(word)) ?? "";

test("decision-left-out: a [decision] task is not among the tasks to do; the screen shows it with the reason, and [start] approves only the rest", () => {
  const t = project();
  const r = t.prepare(task("T-1"), task("T-2"), task("T-3"), task("T-12"));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.kept, ["T-1", "T-12"], "the word in the text of a task, and a decision already made, are no reason");
  assert.match(r.screen, /^Tasks: 2 /m);
  for (const id of ["T-2", "T-3"]) assert.match(lineOf(r.screen, id), new RegExp(`${id} title of ${id} \\(.*\\[decision\\]`));
  assert.match(r.screen, /Left out/);
  assert.match(lineOf(r.screen, "Left out"), /\/pmx-auto/, "how to hand it over later");
  assert.match(lineOf(r.screen, "Left out"), /pull/, "the records of this computer are what is read");
  t.start(r.screen);
  assert.deepEqual(t.approval().tasks.map((x) => x.id), ["T-1", "T-12"]);
});

test("decision-left-out: the mark counts when only this folder or only origin/main has it", () => {
  const without = LINES.replace("[decision] Which database", "Which database");
  for (const [main, folder] of [[LINES, without], [without, LINES]]) {
    const t = project();
    t.put("TASKS.md", main);
    t.toMain();
    t.put("TASKS.md", folder);
    assert.deepEqual(t.prepare(task("T-1"), task("T-2")).kept, ["T-1"]);
  }
});

test("unconfirmed-left-out: a task whose feature has a hard-to-reverse decision nobody confirmed is left out", () => {
  const skill = readFileSync(path.join(REPO, ".claude/skills/pmx-plan/SKILL.md"), "utf8");
  const template = skill.slice(skill.indexOf("## ⚠ 되돌리기 어려운 결정"), skill.lastIndexOf("```"));
  assert.match(template, /pmx:hard-decisions/);
  const waiting = ["확인: 아직", "확인 <아직>", "**확인**: 아직 (T-2)", "confirmed: not yet", "Confirmed not yet", "确认：尚未", "确认: 尚未", "确认：尚未确认", "확인: 아직임", "확인: _아직_"].map((x) => HARD(`- Library: pg, ${x}`)).concat(
    HARD("- A lone ` sign\n- Library: pg, 확인: 아직\n- Another ` sign"),
    HARD("- Library: pg, 확인: 아직").replace("<!--", "  <!--"),
    "<!-- pmx:hard-decisions -->\n## ⚠ 되돌리기 어려운 결정\n- Library: pg, 확인: 아직\n",
  );
  for (const hard of [...waiting, template]) {
    const r = project({ hard }).prepare(task("T-1"), task("T-6"));
    assert.deepEqual(r.kept, ["T-1"], hard);
    assert.match(lineOf(r.screen, "T-6"), /cart/, hard);
  }
  const decided = ["없음", "Library: pg, 확인: hyeonjun, 2026-12-23", "Library: pg", "Library: pg, 확인 자율 작업 2026-12-18", "Until then write `확인: 아직`"].map((x) => HARD(`- ${x}`)).concat(`The part after \`<!-- pmx:hard-decisions -->\` with the words 확인: 아직\n\n${HARD("- 없음")}`);
  for (const hard of decided) assert.deepEqual(project({ hard }).prepare(task("T-1"), task("T-6")).kept, ["T-1", "T-6"], hard);
});

test("behind-decision-left-out: a task that needs one of those tasks is left out too, and the screen names what to decide first", () => {
  const t = project({ hard: HARD("- Library: pg, 확인: 아직") });
  const r = t.prepare(...["T-1", "T-4", "T-5", "T-7", "T-8", "T-9"].map((id) => task(id)), task("T-20", { depends: ["T-5"], dependsWhy: "w" }), task("T-21", { after: ["T-4", "T-1"] }), task("T-22", { depends: ["T-2"], dependsWhy: "w" }));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.kept, ["T-1", "T-8", "T-9", "T-21"], "behind a finished task or in a circle is no reason");
  for (const id of ["T-4", "T-5", "T-20", "T-22"]) assert.match(lineOf(r.screen, `${id} title`), /T-2\b.*first/, id);
  assert.match(lineOf(r.screen, "T-7 title"), /T-6\b.*first/);
  assert.deepEqual(r.tasks.at(-1).after, ["T-1"], "only the order: it stays, without the number that is gone");
});

test("behind-decision-left-out: depends in one of the folder and origin/main leads to a mark that only the other has", () => {
  const [ordinary, decision] = ["- [ ] T-2 [backend] Database -> verify: x", "- [ ] T-2 [decision] Database -> verify: x"];
  const [free, bound] = ["- [ ] T-4 [backend] Orders -> verify: x", "- [ ] T-4 [backend] Orders -> depends: T-2 -> verify: x"];
  for (const [main, folder] of [[[decision, free], [ordinary, bound]], [[ordinary, bound], [decision, free]]]) {
    const r = apart({ lines: main }, { lines: folder }).prepare(task("T-1"), task("T-4"));
    assert.deepEqual(r.kept, ["T-1"]);
    assert.match(lineOf(r.screen, "T-4 title"), /T-2\b.*first/);
  }
  // The feature is named in one, the plan nobody confirmed is in the other.
  const waiting = "- Library: pg, 확인: 아직";
  const [named, unnamed] = ["- [ ] T-6 [backend] Cart -> verify: x -> feature: cart", "- [ ] T-6 [backend] Cart -> verify: x"];
  assert.deepEqual(apart({ lines: [unnamed], plan: waiting }, { lines: [named] }).prepare(task("T-1"), task("T-6")).kept, ["T-1"]);
  assert.deepEqual(apart({ lines: [named] }, { lines: [unnamed], plan: waiting }).prepare(task("T-1"), task("T-6")).kept, ["T-1"]);
});

test("behind-decision-left-out: a finished task stops the search also when the list has it with depends of its own", () => {
  const finished = task("T-10", { depends: ["T-2"], dependsWhy: "w" });
  const r = project().prepare(finished, task("T-8"), task("T-20", { depends: ["T-10"], dependsWhy: "w" }), task("T-4"));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.kept, ["T-10", "T-8", "T-20"]);
});

test("nothing-left-refused: with nothing left prepare refuses in the docs language, and an earlier screen no longer starts", () => {
  for (const [lang, word] of [["ko", /사람이 정할/], ["en", /a person decides/], ["zh", /由人决定/]]) {
    const t = project({ lang });
    const { screen } = t.prepare(task("T-1"));
    const r = t.prepare(task("T-2"), task("T-4"));
    assert.equal(r.status, 2, lang);
    assert.match(lineOf(r.stderr, "T-2 title"), word);
    assert.match(r.stderr, /T-4 title/);
    assert.equal(r.screen, undefined);
    t.start(screen);
    assert.equal(t.approval(), null);
  }
});

test("no-way-around: a task with a number of its own is not taken for the decision that its title speaks of", () => {
  const decision = "- [ ] T-2 [decision] Database -> verify: x";
  const later = "- [ ] T-9 [scripts] Left over from T-2: tidy logs -> verify: x";
  const entry = task("T-9", { title: "Left over from T-2" });
  for (const [main, folder] of [[[decision], [decision, later]], [[decision, later], [decision]]]) assert.deepEqual(apart({ lines: main }, { lines: folder }).prepare(entry).kept, ["T-9"]);
  // Finished in both: no other line is looked for either.
  assert.deepEqual(project().prepare(task("T-10", { title: "Index, needed by T-2" })).kept, ["T-10"]);
});

test("no-way-around: a number left out or written otherwise, or a line taken off the screen, does not let a decision through", () => {
  const t = project();
  const named = [{ title: "T-2 pick the database", why: "w" }, { id: "t-2", title: "x", why: "w" }, { title: "Which host", why: "w" }, { title: "Which database: a person picks one", why: "w" }];
  for (const entry of named) assert.deepEqual(t.prepare(task("T-1"), entry).kept, ["T-1"], JSON.stringify(entry));
  assert.deepEqual(t.prepare(task("T-1"), task("T-20", { depends: ["t-2"], dependsWhy: "w" })).kept, ["T-1"], "a lower-case number in depends");
  const { screen } = t.prepare(task("T-1"), task("T-2"));
  const shown = screen.split("\n").filter((l) => !l.includes("T-2")).join("\n");
  assert.notEqual(shown, screen);
  t.start(shown);
  assert.equal(t.approval(), null);
});

test("added-task-judged: a leader cannot add a task that a person has to decide, however its title is written, and hears why", () => {
  const t = atWork({ lang: "ko", hard: HARD("- Library: pg, 확인: 아직") });
  const decided = ["T-2 pick the database", "Which host", "[backend] which host.", "Which\nhost", "Wh\u200bich host", "T\u200b-2 pick", "[decision] Choose a cache", "T-6 the cart", "T-4 the orders"];
  for (const title of decided) {
    const r = t.add(title);
    assert.equal(r.status, 1, JSON.stringify(title));
    assert.match(r.stderr, /not added/, title);
  }
  assert.deepEqual(t.added(), []);
  const { stderr } = t.add("Which host");
  assert.match(stderr, /\[decision\]/);
  assert.match(stderr, /another title/);
  assert.match(stderr, /확인 못 함:/);
  assert.match(stderr, /BLOCKED/);
  assert.match(t.add("T-4 the orders").stderr, /T-2 has to be decided first/);
  assert.match(t.add("T-6 the cart").stderr, /cart/);
  const [first] = t.log();
  assert.deepEqual([first.event, first.task, first.title], ["task-not-added", "T-1", decided[0]]);
  assert.ok(first.why);
});

test("added-task-judged: the mark counts when only the leader's folder or only origin/main has it, and without origin/main nothing is added", () => {
  const without = LINES.replace("[decision] Which database", "Which database");
  for (const [main, folder] of [[LINES, without], [without, LINES]]) {
    const t = project();
    t.put("TASKS.md", main);
    t.toMain();
    t.put("TASKS.md", folder);
    t.running();
    assert.equal(t.add("T-2 pick the database").status, 1);
  }
  const alone = project();
  alone.running();
  const r = alone.add("Tidy the logs");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /origin\/main/);
  assert.deepEqual(alone.added(), []);
});

test("added-task-judged: ordinary work is added as before, and a refusal takes none of the 3 places", () => {
  const t = atWork();
  for (const title of ["T-2 pick the database", "Which host", "[decision] Choose a cache"]) assert.equal(t.add(title).status, 1);
  const ordinary = ["Tidy the logs", "Paint the page in the colors of T-12", "Left over from T-1: a longer session"];
  for (const title of ordinary) assert.equal(t.add(title).status, 0, title);
  assert.deepEqual(t.added(), ordinary);
  assert.match(t.add("One more").stderr, /at most 3/);
  // With no place left a decision is still named as one, and kept in the log.
  assert.match(t.add("Which host").stderr, /not added: a person decides this/);
  assert.deepEqual([t.log().length, t.log().at(-1).title], [4, "Which host"]);
});

test("added-task-judged: hidden characters in the title of TASKS.md do not hide a decision, nor does a number before the tag", () => {
  const t = project();
  t.put("TASKS.md", "## Planned\n- [ ] T-2 [decision] Pick \u{1F468}\u200d\u{1F469} icon -> verify: x\n- [ ] T-3 [decision] Which\u200b host -> verify: x\n");
  t.toMain();
  t.running();
  for (const title of ["Pick \u{1F468}\u200d\u{1F469} icon", "Which\u200b host", "Which host", "T-99 [decision] pick", "T-99: [backend][decision] pick"]) assert.equal(t.add(title).status, 1, JSON.stringify(title));
  assert.equal(t.add("Show the tag [decision] in color").status, 0);
  assert.deepEqual(t.prepare(task("T-1"), { title: "Which\u200b host", why: "w" }).kept, ["T-1"], "the same at the start");
});

const crlf = (text) => text.replace(/\n/g, "\r\n");
test("crlf-records-read: prepare leaves out the same tasks when TASKS.md, the plan or both have CRLF line ends", () => {
  const plain = (text) => text;
  const mixed = (text) => text.split("\n").map((l, i) => (i % 2 ? `${l}\r` : l)).join("\n");
  for (const [tasksAs, planAs] of [[plain, crlf], [crlf, plain], [crlf, crlf], [mixed, mixed]]) {
    const kept = (hard) => {
      const t = project();
      t.put("TASKS.md", tasksAs(LINES));
      t.put("product/features/cart/intent.md", planAs(intentOf(HARD(hard))));
      return t.prepare(task("T-1"), task("T-2"), task("T-4"), task("T-6"), task("T-12")).kept;
    };
    assert.deepEqual(kept("- Library: pg, 확인: 아직"), ["T-1", "T-12"]);
    assert.deepEqual(kept("- Library: pg, 확인: hyeonjun, 2026-12-23"), ["T-1", "T-6", "T-12"]);
  }
});

test("crlf-records-read: verify reads the tasks of a TASKS.md with CRLF line ends", () => {
  const t = project();
  t.put("TASKS.md", crlf("## Planned\n- [ ] T-1 Login -> verify: x\n- [ ] T-2 Orders\n"));
  const tasks = readTasks(t.dir);
  assert.deepEqual(tasks.map((x) => [x.id, x.verify]), [["T-1", "x"], ["T-2", ""]]);
  assert.deepEqual(checkVerifyFields(tasks).missingVerify, ["T-2"]);
});

test("depends-with-words: a number in depends counts with other words around it", () => {
  for (const depends of [["T-2 (database)"], ["needs t-2 first"], ["T-1, T-2"], ["T-1 (login)", "T-3: the host"]]) {
    const r = project().prepare(task("T-1"), task("T-20", { depends, dependsWhy: "w" }));
    assert.deepEqual(r.kept, ["T-1"], JSON.stringify(depends));
    assert.match(lineOf(r.screen, "T-20 title"), /T-[23]\b.*first/);
  }
});

test("depends-with-words: a task waits for the ordinary task it names so, and not for itself", () => {
  const dependsOf = (depends, ...others) => project().prepare(...others, task("T-20", { depends, dependsWhy: "w" })).tasks.at(-1).depends;
  assert.deepEqual(dependsOf(["T-1 (login)"], task("T-1")), ["T-1"]);
  assert.deepEqual(dependsOf("T-1 (login)", task("T-1")), ["T-1"], "one text without a list around it");
  assert.deepEqual(dependsOf(["T-1 (login)"], task("t-1")), ["t-1"], "the number as the list has it: the order compares the letters");
  assert.deepEqual(dependsOf(["T-1 (before T-20)", "T-1"], task("T-1")), ["T-1"]);
  assert.deepEqual(dependsOf(["the login page", "T-1-b"], task("T-1"), task("T-1-b")), ["the login page", "T-1-b"]);
  const { tasks } = project().prepare(task("T-1"), task("T-20", { depends: ["T-1 (login)"], dependsWhy: "w", files: ["b"] }));
  const run = { tasks: tasks.map((t) => ({ ...t, beside: tasks.map((x) => x.id), status: "todo" })) };
  assert.equal(nextTask(run, new Map([[run.tasks[0], null]])), null, "T-20 does not start while T-1 is at work");
});
