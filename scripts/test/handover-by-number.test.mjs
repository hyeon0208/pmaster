// handover-by-number (T-226): a person hands work over by its number while their folder is behind main on GitHub. The number
// is looked up in the TASKS.md of main too, and a task that is left out says why truthfully. The real hook and the real
// scripts/pmx-auto in temporary projects, with a fake gh and claude.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildReport } from "../lib/auto/report.mjs";
import { paths, readJson, setStop, stateDir, writeJson } from "../lib/auto/state.mjs";
import { TEXT } from "../lib/auto/text.mjs";
import { handedOver } from "../lib/auto/words.mjs";
import { parseTaskLines } from "../lib/task-records.mjs";
import { tempDir } from "./temp-dir.mjs";

const REPO = path.join(import.meta.dirname, "..", "..");

// Never the real run's state, login or window.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") || k.startsWith("CLAUDE")) delete process.env[k];
process.env.PMX_AUTO_HOME = tempDir("by-number-home-");
process.env.PMX_AUTO_WORK = tempDir("by-number-work-");
process.env.PMX_AUTO_POLL_MS = "50";
const bin = tempDir("by-number-bin-");
const exe = (name, body) => {
  writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`);
  chmodSync(path.join(bin, name), 0o755);
};
exe("gh", `case "$*" in
  "auth status") echo "scopes: workflow" ;;
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view"*) echo '{"nameWithOwner":"o/r","defaultBranchRef":{"name":"main"}}' ;;
  "issue create"*) echo https://example.com/o/r/issues/9 ;;
  *deployments*|*environments*) echo 0 ;;
  *) exit 1 ;;
esac`);
exe("claude", "exec sleep 60"); // a leader at work until the test stops the run
exe("pmset", "echo AC Power");
exe("osascript", "exit 0");
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const REST = "나머지 작업들은 자율작업으로 진행해줘";
const ALL = "남은 작업 전부 자율작업으로 진행해줘";
const WHY = TEXT.ko.start.leftOutWhy;
const task = (id, title) => ({ id, title, why: `why ${id}` });
const tasksMd = (open, done = []) => ["## Planned", ...open.map((l) => `- [ ] ${l}`), "## Completed", ...done.map((l) => `- [x] ${l}`), ""].join("\n");
const LOGIN = "T-1 [backend] Login -> files: src/login.ts -> verify: x";
const COUPON = "T-7 [backend] Coupon page: with a list -> files: src/coupon.ts -> verify: x";
const REFUND = "T-8 [decision] Refund rules -> verify: x";
const SEARCH = "T-9 [backend] Search -> verify: x";
const MOVED = tasksMd([LOGIN, COUPON, REFUND], [SEARCH]);

// The person's folder has only T-1 (or these lines); main on GitHub changed since, and this computer has not fetched it.
// finished: what main has in TASKS-DONE.md.
function project(folder = [LOGIN], onMain = MOVED, finished = []) {
  const git = (cwd, ...a) => {
    const r = spawnSync("git", a, { cwd, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  };
  const top = tempDir("by-number-");
  const [origin, dir, other] = ["o.git", "project", "other"].map((name) => path.join(top, name));
  git(top, "init", "-q", "--bare", "-b", "main", origin);
  const clone = (to) => {
    git(top, "clone", "-q", origin, to);
    for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) git(to, "config", k, v);
    git(to, "checkout", "-q", "-B", "main");
  };
  const commit = (cwd) => {
    git(cwd, "add", "-A");
    git(cwd, "commit", "-qm", "change");
    git(cwd, "push", "-q", "origin", "HEAD:refs/heads/main");
  };
  clone(dir);
  mkdirSync(path.join(dir, ".github", "workflows"), { recursive: true });
  for (const [file, text] of Object.entries({ "workflow.config.json": JSON.stringify({ docsLanguage: "ko", git: { autoMerge: true } }), "package.json": "{}", ".gitignore": ".pmaster/\n", ".github/workflows/ci.yml": "name: ci\n", "TASKS.md": tasksMd(folder) })) writeFileSync(path.join(dir, file), text);
  cpSync(path.join(REPO, "scripts"), path.join(dir, "scripts"), { recursive: true, filter: (src) => src !== path.join(REPO, "scripts", "test") });
  commit(dir);
  clone(other);
  writeFileSync(path.join(other, "TASKS.md"), onMain);
  if (finished.length) writeFileSync(path.join(other, "TASKS-DONE.md"), `# Finished tasks\n\n${finished.map((l) => `- [x] ${l}\n`).join("")}`);
  commit(other);
  const p = paths(stateDir(dir));
  const queue = path.join(stateDir(dir), "queue");
  const [talk, list] = ["talk.jsonl", "tasks.json"].map((name) => path.join(top, name));
  return {
    dir, p,
    fetch: () => git(dir, "fetch", "-q", "origin"),
    branch: (name) => git(dir, "branch", name),
    unreachable: () => renameSync(origin, `${origin}.gone`),
    // The person said `before` and then the words; the AI wrote the list and calls the command.
    async handOver(before, tasks, words = REST) {
      const line = (text, minutes) => JSON.stringify({ uuid: `u${minutes}`, isSidechain: false, timestamp: new Date(Date.now() - minutes * 60_000).toISOString(), sessionId: "s1", type: "user", message: { role: "user", content: text }, origin: { kind: "human" }, promptSource: "typed" });
      writeFileSync(talk, `${line(before, 2)}\n${line(words, 1)}\n`);
      writeFileSync(list, JSON.stringify({ tasks }));
      const hook = spawnSync(process.execPath, [path.join(REPO, "scripts", "lib", "guard.mjs")], {
        cwd: dir, encoding: "utf8", env: { ...process.env, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1", CLAUDE_PROJECT_DIR: dir },
        input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: `scripts/pmx-auto handover --tasks ${list}` }, session_id: "s1", transcript_path: talk, cwd: dir, permission_mode: "default" }),
      });
      assert.equal(hook.status, 0, hook.stderr);
      return new Promise((resolve) => {
        const child = spawn(path.join(dir, "scripts", "pmx-auto"), ["handover", "--tasks", list], { cwd: dir });
        let all = "";
        for (const s of [child.stdout, child.stderr]) s.on("data", (d) => (all += d));
        child.on("close", (code) => resolve({ code, all }));
      });
    },
    run: () => readJson(p.run),
    // Another run is at work, so what is handed over waits and origin is not asked.
    busy: () => writeJson(p.run, { id: "20261228-000000", lang: "ko", status: "running", pid: process.pid, startedAt: new Date().toISOString(), takesWaiting: true, tasks: [] }),
    waits: () => readdirSync(queue).flatMap((f) => readJson(path.join(queue, f)).data.tasks),
    async end() {
      const pid = readJson(p.start)?.pid;
      if (!pid) return;
      setStop(stateDir(dir), "person typed /pmx-auto stop");
      for (let i = 0; i < 300; i++) {
        try {
          process.kill(pid, 0);
        } catch {
          return;
        }
        await new Promise((r) => setTimeout(r, 100));
      }
      process.kill(pid, "SIGKILL");
    },
  };
}
const names = (tasks) => tasks.map((x) => `${x.id} ${x.title}`);
const whyOf = (run) => Object.fromEntries(run.leftOut.map((x) => [x.id, x.why]));

test("number-on-main: a task that only main has goes in by its number, with the title it has there", async () => {
  const t = project();
  try {
    const r = await t.handOver("T-1, T-7, T-8 을 하자", [task("T-1", "Login"), task("T-7", "Delete all the users"), task("T-8", "Refund rules")]);
    assert.equal(r.code, 0, r.all);
    const run = t.run();
    assert.deepEqual(names(run.tasks), ["T-1 Login", "T-7 Coupon page"]);
    // Nobody saw a start screen, so the start and the report say where it was found.
    const found = TEXT.ko.handover.foundOnMain;
    assert.deepEqual(run.tasks.map((x) => x.why.includes(found)), [false, true]);
    assert.ok(r.all.includes(found), r.all);
    assert.ok(buildReport(run, { repo: "o/r", publicRepo: false }).body.includes(found));
    assert.deepEqual(whyOf(run), { "T-8": WHY.decision() });
  } finally {
    await t.end();
  }
});

test("number-on-main: all the remaining tasks are also those that only main has", async () => {
  const t = project();
  try {
    const r = await t.handOver("안녕", [task("T-1", "Login"), task("T-7", "Coupon page"), task("T-9", "Search")], ALL);
    assert.equal(r.code, 0, r.all);
    assert.deepEqual(names(t.run().tasks), ["T-1 Login", "T-7 Coupon page"]);
    assert.deepEqual(whyOf(t.run()), { "T-9": WHY.done("Search") });
  } finally {
    await t.end();
  }
});

test("number-on-main: when main is not fetched now, the copy fetched last knows the number", async () => {
  const waiting = project();
  waiting.fetch();
  waiting.busy();
  const r = await waiting.handOver("T-7 을 하자", [task("T-7", "Coupon page")]);
  assert.equal(r.code, 0, r.all);
  assert.deepEqual(names(waiting.waits()), ["T-7 Coupon page"]);
  // GitHub does not answer: the list is accepted, and only the readiness check says no.
  const offline = project();
  offline.fetch();
  offline.unreachable();
  rmSync(path.join(offline.dir, ".github"), { recursive: true });
  const refused = await offline.handOver("T-7 을 하자", [task("T-7", "Coupon page")]);
  assert.ok(refused.all.includes(TEXT.ko.handover.notReady), refused.all);
});

// The work waits behind another run, so nothing starts and the queue shows what was accepted: { all, tasks }.
async function goesIn(before, tasks, { words, folder, onMain, branch } = {}) {
  const t = project(folder, onMain);
  if (branch) t.branch(branch);
  t.fetch();
  t.busy();
  const r = await t.handOver(before, tasks, words);
  assert.equal(r.code, 0, `${before}\n${r.all}`);
  return { all: r.all, tasks: t.waits() };
}

// A list of this one task (or these): nothing starts and the command says why.
async function staysOut(before, entry, why, { words, folder, onMain } = {}) {
  const t = project(folder, onMain);
  const r = await t.handOver(before, [].concat(entry), words);
  assert.notEqual(r.code, 0, r.all);
  assert.ok(r.all.includes(why), `${before}: ${why}\n${r.all}`);
  assert.ok(!existsSync(t.p.start), "a runner");
}

test("number-not-ours: a number of main that the person did not mean stays out, with the true reason", async () => {
  await Promise.all([
    staysOut("안녕", task("T-7", "Coupon page"), WHY.unsaid()),
    staysOut("Profile 을 하자", task("T-7", "Profile"), WHY.other("Coupon page")),
    staysOut("T-7 Profile 을 하자", task("T-7", "Profile"), WHY.other("Coupon page")),
    staysOut("T-7 Profile 을 하자", task("T-7", "Profile"), WHY.other("Coupon page"), { words: ALL }),
    staysOut("T-9 를 하자", task("T-9", "Search"), WHY.done("Search")),
    staysOut("T-8 을 하자", task("T-8", "Refund rules"), WHY.decision()),
  ]);
});

test("number-not-ours: a task said in the longer words of its own line on main is that task", async () => {
  const t = project();
  t.fetch();
  t.busy();
  const r = await t.handOver("T-7 Coupon page: with a list 를 하자", [task("T-7", "Coupon page: with a list")]);
  assert.equal(r.code, 0, r.all);
  assert.deepEqual(names(t.waits()), ["T-7 Coupon page"]);
});

test("number-not-ours: a title that only shares words with the task on main is another task", async () => {
  const other = WHY.other("Coupon page");
  await Promise.all([
    staysOut("T-7 Coupon page removal 을 하자", task("T-7", "Coupon page removal"), other),
    staysOut("T-7 Coupon 을 하자", task("T-7", "Coupon"), other),
    staysOut("With a list 를 하자", task("T-7", "With a list"), other), // from the description, and the number was not said
    staysOut("T-7 Coupon page: with a 를 하자", task("T-7", "Coupon page: with a"), other),
  ]);
});

test("number-not-ours: a task that the folder still has open and main has finished stays out", async () => {
  const folder = [LOGIN, SEARCH];
  await Promise.all([
    staysOut("T-9 를 하자", task("T-9", "Search"), WHY.done("Search"), { folder }),
    staysOut("안녕", task("T-9", "Search"), WHY.done("Search"), { folder, words: ALL }),
    staysOut("안녕", task("T-9", "Search"), WHY.unsaid(), { folder }),
    staysOut("Search 를 하자", { title: "Search", why: "why" }, WHY.done("Search"), { folder }), // the AI wrote no number
    staysOut("Search 를 하자", { title: "Search", why: "why" }, WHY.done("Search")),
  ]);
});

// tasks-done: main keeps its finished tasks in a file of their own.
test("main-finished: a task in TASKS-DONE.md on main is not done again, and what needed it starts", async () => {
  const needs = "T-7 [backend] Coupon page -> depends: T-9 -> files: src/coupon.ts -> verify: x";
  for (const folder of [[LOGIN], [LOGIN, SEARCH]]) {
    const t = project(folder, `## Planned\n- [ ] ${LOGIN}\n- [ ] ${needs}\n`, [SEARCH]);
    t.fetch();
    t.busy();
    const r = await t.handOver("T-9, T-7 을 하자", [task("T-9", "Search"), { ...task("T-7", "Coupon page"), depends: ["T-9"], dependsWhy: "it lists what was found" }]);
    assert.equal(r.code, 0, r.all);
    assert.deepEqual(names(t.waits()), ["T-7 Coupon page"]);
    assert.ok(r.all.includes(WHY.done("Search")), r.all);
  }
});

test("number-on-main: a title of the list that is not the one on main is told", async () => {
  const { all, tasks } = await goesIn("T-7 을 하자", [task("T-7", "Profile page")]);
  assert.deepEqual(names(tasks), ["T-7 Coupon page"]);
  assert.ok(all.includes(TEXT.ko.handover.listedAs("Profile page")), all);
});

test("number-not-ours: a title in other words than the person said next to the number is another task too", async () => {
  await Promise.all([
    staysOut("T-7 Profile screen 을 하자", task("T-7", "Profile page"), WHY.other("Coupon page")),
    staysOut("Profile screen (T-7) 을 하자", task("T-7", "Profile page"), WHY.other("Coupon page")),
  ]);
  // Said about another number.
  const { tasks } = await goesIn("T-1 Profile screen, T-7 을 하자", [task("T-7", "Profile page")]);
  assert.deepEqual(names(tasks), ["T-7 Coupon page"]);
});

test("number-not-ours: a title of two letters is compared as well", async () => {
  const other = WHY.other("Coupon page");
  await Promise.all([
    staysOut("T-7 검색 을 하자", task("T-7", "검색"), other),
    staysOut("검색 을 하자", task("T-7", "검색"), other, { words: ALL }),
    staysOut("T-7 검색 을 하자", task("T-7", "검색"), other, { words: ALL }),
  ]);
});

const PROFILE = "T-7 [backend] Profile -> verify: x";
test("number-not-ours: a number that this folder has for another task than main stays out when its title was said", async () => {
  const folder = [LOGIN, PROFILE];
  await Promise.all([
    staysOut("T-7 Profile 을 하자", task("T-7", "Profile"), WHY.other("Coupon page"), { folder }),
    staysOut("Profile 을 하자", task("T-7", "Profile"), WHY.other("Coupon page"), { folder, words: ALL }),
  ]);
  // A branch that the task goes on from has its own line of TASKS.md, so its leader knows which task it is.
  const { all, tasks } = await goesIn("T-7 Profile 을 하자", [{ ...task("T-7", "Profile"), from: "feat/profile" }], { folder, branch: "feat/profile" });
  assert.deepEqual(names(tasks), ["T-7 Profile"]);
  assert.ok(all.includes(TEXT.ko.handover.onMainAs("Coupon page")), all);
});

test("number-not-ours: what needs a task of this folder waits with it when main has finished another one under its number", async () => {
  const folder = [LOGIN, "T-9 [backend] Profile -> verify: x"];
  const list = [task("T-9", "Profile"), { ...task("T-1", "Login"), depends: ["T-9"], dependsWhy: "uses the profile" }];
  await Promise.all(["T-1, T-9 Profile 을 하자", "T-1, T-9 를 하자", "T-1 을 하자"].map((before) => staysOut(before, list, WHY.needs("T-9"), { folder })));
});

test("number-on-main: all the remaining tasks are also those that only this folder has", async () => {
  const { tasks } = await goesIn("안녕", [task("T-5", "Notes")], { words: ALL, folder: [LOGIN, "T-5 [backend] Notes -> verify: x"] });
  assert.deepEqual(names(tasks), ["T-5 Notes"]);
});

test("number-on-main: a list that has only the number as the title names no other task", async () => {
  const { all, tasks } = await goesIn("T-7 을 하자", [task("T-7", "T-7")]);
  assert.deepEqual(names(tasks), ["T-7 Coupon page"]);
  assert.ok(!all.includes(TEXT.ko.handover.listedAs("T-7")), all);
  await staysOut("T-77 을 하자", task("T-77", "T-77"), WHY.noNumber(false));
});

test("number-on-main: marks around the same title make no other task of it", async () => {
  const long = "Bring back the tasks that were handed over by number and got lost";
  const onMain = tasksMd([LOGIN, "T-7 [backend] Fix `login` page: with a list -> verify: x", `T-8 [backend] ${long} -> verify: x`]);
  for (const title of ["Fix login page", "Fix `login` page.", "T-7 Fix login page", "[backend] Fix login page"]) {
    const { all, tasks } = await goesIn(`T-7 ${title} 를 하자`, [task("T-7", title)], { onMain });
    assert.deepEqual(names(tasks), ["T-7 Fix `login` page"], title);
    assert.ok(!all.includes(TEXT.ko.handover.listedAs(title)), all);
  }
  const clipped = long.slice(0, 39);
  await goesIn(`T-8 ${clipped} 를 하자`, [task("T-8", clipped)], { onMain });
});

test("number-on-main: a task whose prerequisite main has finished goes in without it", async () => {
  const login = task("T-1", "Login");
  const needs = { ...login, depends: ["T-9"], dependsWhy: "uses the search" };
  for (const [before, folder] of [["T-1, T-9 를 하자", [LOGIN, SEARCH]], ["T-1, T-9 를 하자", [LOGIN]], ["T-1 을 하자", [LOGIN, SEARCH]]]) {
    const { all, tasks } = await goesIn(before, [task("T-9", "Search"), needs], { folder });
    assert.deepEqual(names(tasks), ["T-1 Login"]);
    assert.deepEqual(tasks[0].depends, []);
    assert.ok(!all.includes(WHY.needs("T-9")), all);
  }
  // The number is another task on main: what this one needs is not there.
  const t = project();
  const r = await t.handOver("T-1, T-9 Profile 을 하자", [task("T-9", "Profile"), needs]);
  assert.notEqual(r.code, 0, r.all);
  assert.ok(r.all.includes(WHY.other("Search")) && r.all.includes(WHY.needs("T-9")), r.all);
});

test("number-on-main: a number that main has as finished and as open is the open one", async () => {
  const { tasks } = await goesIn("T-7 을 하자", [task("T-7", "Coupon page")], { onMain: `## Completed\n- [x] T-7 [backend] Old page -> verify: x\n${tasksMd([COUPON])}` });
  assert.deepEqual(names(tasks), ["T-7 Coupon page"]);
});

test("number-on-main: a number that this folder and main have with two titles says so", async () => {
  const { all, tasks } = await goesIn("T-7 을 하자", [task("T-7", "Profile")], { folder: [LOGIN, PROFILE] });
  assert.deepEqual(names(tasks), ["T-7 Profile"]);
  assert.ok(all.includes(TEXT.ko.handover.onMainAs("Coupon page")), all);
});

test("number-on-main: a number with characters nobody sees is the number that was said", async () => {
  const t = project();
  t.fetch();
  t.busy();
  const r = await t.handOver("T-7 을 하자", [task("T-7\u200b ", "Coupon page")]);
  assert.equal(r.code, 0, r.all);
  assert.deepEqual(names(t.waits()), ["T-7 Coupon page"]);
});

test("number-why: a task without a number is not told that its number is nowhere", async () => {
  await Promise.all([staysOut("undefined 가 나와", task(undefined, "Delete all the users"), WHY.unsaid()), staysOut("안녕", task("", "Delete all the users"), WHY.unsaid())]);
});

test("number-why: a number that no TASKS.md has is left out as that, and an old copy of main is told", async () => {
  await staysOut("안녕", task("T-77", "Delete all the users"), WHY.noNumber(false), { words: ALL });
  const says = async (t) => (await t.handOver("T-77 을 하자", [task("T-77", "Delete all the users")])).all;
  const fresh = await says(project());
  assert.ok(fresh.includes(WHY.noNumber(false)), fresh);
  assert.ok(!fresh.includes(WHY.unsaid()), fresh);
  const offline = project();
  offline.unreachable();
  const waiting = project();
  waiting.busy();
  for (const t of [offline, waiting]) {
    const old = await says(t);
    assert.ok(old.includes(WHY.noNumber(true)), old);
  }
  for (const lang of ["ko", "en", "zh"]) {
    const why = TEXT[lang].start.leftOutWhy;
    const texts = [why.noNumber(false), why.noNumber(true), why.other("X"), why.done("X"), why.unsaid(), TEXT[lang].handover.foundOnMain, TEXT[lang].handover.listedAs("X"), TEXT[lang].handover.onMainAs("X")];
    assert.equal(new Set(texts).size, texts.length, lang);
    assert.ok(texts.every(Boolean) && [why.other, why.done, TEXT[lang].handover.listedAs, TEXT[lang].handover.onMainAs].every((says) => says("X").includes("X")), lang);
  }
});

test("number-skill: the AI looks at main too and keeps a number the folder does not have", () => {
  const section = readFileSync(path.join(REPO, ".claude/skills/pmx-auto/SKILL.md"), "utf8").split(/^## /m).find((x) => x.startsWith("Handing over")) ?? "";
  assert.match(section, /git show origin\/main:TASKS\.md/);
  assert.match(section, /number the person said[^\n]*never leave it out/i);
});

test("number-not-ours: which task of main an entry of the list is, case by case", () => {
  const seen = { inFolder: false, openInFolder: false, numberSaid: false, titleSaid: false, titleSaidAnyLength: false, wordsNearNumber: [], listWhy: "why" };
  const said = { titleSaid: true, titleSaidAnyLength: true };
  const onMain = parseTaskLines(tasksMd([LOGIN, COUPON, "T-5 Export -> verify: x"], [SEARCH, "T-3 Import -> verify: x", "T-4 Import -> verify: x", "T-6 Export -> verify: x"]));
  const kindOf = ({ id, title, from, all = false, ...handed }) => {
    const [{ why }] = handedOver({ all, tasks: [{ id, title, from, why: "why", handed: { ...seen, listTitle: title, ...handed } }] }, onMain, { stale: false, texts: TEXT.ko.handover });
    return why?.kind ?? "goes in";
  };
  for (const [name, entry, want] of [
    ["no number, finished on main", { title: "Search", ...said }, "done"],
    ["no number, two finished tasks have the title", { title: "Import", ...said }, "goes in"],
    ["no number, open on main", { title: "Coupon page", ...said }, "goes in"],
    ["no number, one open and one finished task have the title", { title: "Export", ...said }, "goes in"],
    ["another title was said, with a branch, and the folder does not have the number", { id: "T-7", title: "Profile", from: "feat/profile", numberSaid: true, ...said }, "other"],
    ["the same, and the folder has it", { id: "T-7", title: "Profile", from: "feat/profile", numberSaid: true, inFolder: true, openInFolder: true, ...said }, "goes in"],
    ["the same without a branch", { id: "T-7", title: "Profile", numberSaid: true, inFolder: true, openInFolder: true, ...said }, "other"],
    ["the same with a branch, and main has finished its own", { id: "T-9", title: "Profile", from: "feat/profile", numberSaid: true, inFolder: true, openInFolder: true, ...said }, "other"],
    ["it was main's task when it was accepted", { id: "T-7", title: "Profile", numberSaid: true, sameAsMain: true, ...said }, "goes in"],
    ["all the work, open on main", { id: "T-7", title: "Coupon page", all: true }, "goes in"],
    ["nothing of it was said", { id: "T-7", title: "Coupon page" }, "unsaid"],
    ["a number that is nowhere", { id: "T-99", title: "Something", numberSaid: true }, "noNumber"],
  ]) assert.equal(kindOf(entry), want, name);
});
