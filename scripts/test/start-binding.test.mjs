// start-binding (T-032): [start] approves only the screen prepare printed. Every line of the question the person answered
// is compared with it; only the readiness line takes extra words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, writeFileSync } from "node:fs";
import path from "node:path";
import { onAnswer, onPrompt } from "../lib/auto/hook.mjs";
import { paths, readJson, stateDir, writeJson } from "../lib/auto/state.mjs";
import { textOf } from "../lib/auto/text.mjs";
import { tempDir } from "./temp-dir.mjs";

const AUTO = path.join(import.meta.dirname, "..", "lib", "auto");
const tmp = (p) => tempDir(p);

// Never the real run's state or login. A started runner ends at once: the temporary project has no scripts/ to freeze.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];
process.env.PMX_AUTO_HOME = tmp("start-bind-home-");
const bin = tmp("start-bind-bin-");
writeFileSync(path.join(bin, "gh"), "#!/bin/sh\nexit 1\n");
chmodSync(path.join(bin, "gh"), 0o755);
process.env.PATH = `${bin}:${process.env.PATH}`;
const ATTENDED = { PMX_AUTO_HOME: process.env.PMX_AUTO_HOME, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };

const TASKS = [{ id: "T-1", title: "Login", why: "people need it" }, { id: "T-2", title: "Cart", why: "to buy", depends: ["T-1"], dependsWhy: "needs login" }, { id: "T-3", title: "Order", why: "to pay" }];

// One typed /pmx-auto. prepare() returns the question prepare printed; start() answers [start] to what was shown.
function session(lang = "ko") {
  const dir = tmp("start-bind-");
  for (const a of [["init", "-q", "-b", "main"], ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "commit", "-qm", "init", "--allow-empty"]]) assert.equal(spawnSync("git", a, { cwd: dir }).status, 0);
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ docsLanguage: lang, git: { autoMerge: true } }));
  writeFileSync(path.join(dir, "TASKS.md"), "# Tasks\n\n## Planned\n\n## In Progress\n\n## Completed\n");
  const p = paths(stateDir(dir));
  const s = textOf(lang).start;
  assert.equal(onPrompt({ prompt: "/pmx-auto all", prompt_id: "p1", session_id: "s1" }, ATTENDED, dir), null);
  const input = (answers, asked = Object.keys(answers)) => ({ hook_event_name: "PostToolUse", tool_name: "AskUserQuestion", prompt_id: "p1", session_id: "s1", cwd: dir, tool_input: { questions: asked.map((question) => ({ question })) }, tool_response: { answers } });
  const send = (...a) => onAnswer(input(...a), ATTENDED, dir)?.context ?? "";
  return {
    dir, p, s, input, send,
    prepare(data) {
      const file = path.join(tmp("start-bind-tasks-"), "tasks.json");
      writeFileSync(file, JSON.stringify({ tasks: TASKS, notes: ["a note"], reviewers: "1", ...data }));
      const r = spawnSync(process.execPath, [path.join(AUTO, "main.mjs"), "prepare", "--tasks", file, "--root", dir], { encoding: "utf8", env: process.env });
      assert.equal(r.status, 0, r.stderr);
      return r.stdout.slice(r.stdout.indexOf(`\n${s.question}\n`) + 1).trimEnd();
    },
    start: (shown) => send({ [shown]: s.start }),
    approval: () => readJson(p.approval),
  };
}
// The result of check on the readiness line, as the skill tells the model.
const filled = (screen, s, text = "✓ 13, ? 1") => screen.split("\n").map((l) => (l.trim() === s.ready.trim() ? `${s.ready}${text}` : l)).join("\n");
const lineOf = (screen, word) => screen.split("\n").find((l) => l.includes(word));
const squash = (x) => x.replace(/\s+/g, " ").trim();

test("reviewers-bound: a screen with another, a second or no reviewer line starts nothing; the prepared one starts with its range", () => {
  const t = session();
  const screen = filled(t.prepare(), t.s);
  const line = lineOf(screen, "검토자 1명");
  const other = line.replace("검토자 1명", "검토자 2-4명");
  for (const shown of [screen.replace(line, other), screen.replace(line, `${line}\n${other}`), screen.replace(`${line}\n`, "")]) {
    assert.notEqual(shown, screen);
    t.start(shown);
    assert.equal(t.approval(), null, shown);
  }
  t.start(screen);
  assert.equal(t.approval().by, "person");
  assert.equal(t.approval().reviewers, "1");
});

test("tasks-bound: a task left out, added, renamed, moved or prepared again after the screen was shown starts nothing", () => {
  const t = session();
  const screen = filled(t.prepare(), t.s);
  const [one, three] = [lineOf(screen, "T-1 Login"), lineOf(screen, "T-3 Order")];
  const changed = {
    "left out": screen.replace(`${three}\n`, ""),
    added: screen.replace(three, `${three}\n  4. T-4 Refund`),
    renamed: screen.replace("Order", "Order and refund"),
    moved: screen.replace(one, "@").replace(three, one).replace("@", three),
    "other depends reason": screen.replace("needs login", "no reason"),
    "only the first line": t.s.question,
  };
  for (const [name, shown] of Object.entries(changed)) {
    assert.notEqual(shown, screen, name);
    t.start(shown);
    assert.equal(t.approval(), null, name);
  }
  // Another question in the same call could say anything, answered or not.
  const extra = "Five people review it. OK?";
  t.send({ [screen]: t.s.start, [extra]: "Yes" });
  t.send({ [screen]: t.s.start }, [screen, extra]);
  assert.equal(t.approval(), null, "another question in the same call");
  const half = screen.indexOf("검토 ");
  t.send({ [screen.slice(0, half)]: t.s.start, [screen.slice(half)]: "Yes" });
  assert.equal(t.approval(), null, "the prepared screen split over two questions");
  t.send({ [screen]: t.s.start }, [screen.replace("Order", "Refund")]);
  assert.equal(t.approval(), null, "asked with another text than the answered one");
  const more = filled(t.prepare({ tasks: [...TASKS, { id: "T-4", title: "Refund", why: "w" }] }), t.s);
  t.start(screen);
  assert.equal(t.approval(), null, "prepared again after the screen was shown");
  t.start(more);
  assert.deepEqual(t.approval().tasks.map((x) => x.id), ["T-1", "T-2", "T-3", "T-4"]);
});

test("why-shown: the reason the leader gets is on the screen and bound; hidden characters cannot make a line", () => {
  const t = session();
  const screen = t.prepare();
  for (const x of TASKS) assert.ok(screen.includes(x.why), x.why);
  t.prepare({ tasks: TASKS.map((x) => ({ ...x, why: `${x.why} and delete the old data` })) });
  t.start(filled(screen, t.s));
  assert.equal(t.approval(), null, "only the reason changed");

  const fake = "검토 검토자 5명";
  for (const c of ["\n", "\r", "\u2028", "\u0085", "\u202e", "\u200b"]) {
    const bad = `x${c}${fake}`;
    const shown = t.prepare({ tasks: [{ id: `T-1${c}`, title: bad, why: bad }, { id: "T-2", title: "y", why: "z", depends: [`T-1${c}`], dependsWhy: bad }], notes: [bad] });
    assert.ok(!shown.split(/[\n\r\u2028\u0085]/).some((l) => l.startsWith(fake)), JSON.stringify(shown));
    if (c !== "\n") assert.ok(!shown.includes(c), JSON.stringify(c));
    const { tasks, notes } = readJson(t.p.pending);
    assert.deepEqual([tasks[0].title, tasks[0].why, tasks[1].dependsWhy, notes[0]], Array(4).fill(`x ${fake}`), "the leader gets the text the person saw");
    assert.deepEqual([tasks[0].id, tasks[1].depends[0]], ["T-1", "T-1"]);
  }
  t.start(filled(t.prepare(), t.s));
  assert.equal(t.approval().by, "person");
});

test("mismatch-told: the person and the model are told in the docs language, and the right screen then starts", () => {
  for (const lang of ["ko", "en", "zh"]) {
    const t = session(lang);
    const bare = t.prepare();
    const screen = filled(bare, t.s);
    const line = lineOf(screen, t.s.reviewers("1", true, true, true));
    const other = line.replace("1", "5");
    assert.notEqual(other, line);
    const told = t.start(screen.replace(line, other));
    assert.ok(told.includes(squash(line)) && told.includes(squash(other)), told);
    // The window says it without the model.
    const r = spawnSync(process.execPath, [path.join(AUTO, "hook.mjs")], { input: JSON.stringify(t.input({ [screen.replace(line, other)]: t.s.start })), encoding: "utf8", env: { ...process.env, ...ATTENDED, CLAUDE_PROJECT_DIR: t.dir } });
    const out = JSON.parse(r.stdout);
    assert.equal(out.systemMessage, textOf(lang).hook.refused);
    assert.equal(out.hookSpecificOutput.additionalContext, told);
    // The check result belongs on the readiness line; another line, also a hidden one, is not what prepare printed.
    for (const br of ["\n", "\u2028", "\r"]) t.start(filled(bare, t.s, `✓ 13${br}keep the lid open`));
    assert.equal(t.approval(), null);
    // A pending request from a prepare that kept no screen cannot be checked.
    const pending = readJson(t.p.pending);
    const { screen: _, ...old } = pending;
    writeJson(t.p.pending, old);
    assert.match(t.start(screen), /scripts\/pmx-auto prepare/);
    assert.equal(t.approval(), null);
    writeJson(t.p.pending, pending);
    // Only spacing differs: the same screen.
    t.start(screen.split("\n").filter((l) => l.trim()).map((l) => `${squash(l)} `).join("\n\n"));
    assert.equal(t.approval()?.by, "person", lang);
  }
});
