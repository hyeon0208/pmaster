// auto-finish-notice (T-049): the person learns that autonomous work ended — a desktop notification from the runner, the
// window that started or resumed it, and a window opened later. The real runner runs with a fake gh and notifier.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashDir } from "../lib/auto/freeze.mjs";
import * as hook from "../lib/auto/hook.mjs";
import { Runner } from "../lib/auto/main.mjs";
import { isStopped, paths, readJson, setStop, stateDir, writeJson } from "../lib/auto/state.mjs";
import { watch } from "../lib/auto/watch.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];
const scripts = path.join(import.meta.dirname, "..");
const AUTO = path.join(scripts, "lib", "auto");
const SKILL = path.join(scripts, "..", ".claude", "skills", "pmx-auto", "SKILL.md");
const tmp = (p) => tempDir(p);
process.env.PMX_AUTO_HOME = tmp("afn-home-");
process.env.PMX_AUTO_WORK = tmp("afn-work-");
const ATTENDED = { ...process.env, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
const RUN = "20261221-030000";
const T0 = "2026-12-21T03:00:00.000Z";
const ISSUE = "https://example.com/o/r/issues/7";
const DEAD = spawnSync(process.execPath, ["-e", ""]).pid;

function repo(lang = "en") {
  const dir = tmp("afn-repo-");
  const g = (...a) => assert.equal(spawnSync("git", a, { cwd: dir }).status, 0, a.join(" "));
  g("init", "-q", "-b", "main");
  writeFileSync(path.join(dir, "workflow.config.json"), JSON.stringify({ docsLanguage: lang, git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } }));
  g("add", "-A");
  g("-c", "user.email=t@t", "-c", "user.name=t", "-c", "commit.gpgsign=false", "commit", "-qm", "init");
  g("remote", "add", "origin", dir);
  g("fetch", "-q", "origin");
  const state = stateDir(dir);
  return { dir, state, p: paths(state) };
}
const runOf = (over = {}) => ({ id: RUN, lang: "en", status: "running", pid: process.pid, startedAt: T0, words: "w", reviewers: "1", issue: ISSUE, issueNumber: 7, merged: [], tasks: [{ id: "T-1", title: "a", status: "merged" }, { id: "T-2", title: "b", status: "merged" }], ...over });
const ended = (over = {}) => runOf({ status: "done", pid: null, endedAt: "2026-12-21T04:00:00.000Z", ...over });

// Runs the real runner (resume of an ended run) with a fake gh and osascript; notes: what the notifier was called with.
// The runner believes it is on macOS, so the same check runs on every platform (CI is Linux).
function runner(r, { tasks, gh = "", ci = "success", notifier = "", person = false, state = {}, ask = "1" } = {}) {
  const bin = tmp("afn-bin-");
  const note = path.join(bin, "notes");
  const exe = (name, body) => { writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`); chmodSync(path.join(bin, name), 0o755); };
  exe("gh", `${gh}\ncase "$*" in\n"repo view"*) echo '{"nameWithOwner":"o/r"}';;\n*check-runs*) ${person ? `echo "x person typed /pmx-auto stop" > "${r.p.stop}"\n` : ""}echo '{"status":"completed","conclusion":"${ci}"}';;\nesac`);
  exe("claude", "exit 1");
  const mac = path.join(bin, "mac.mjs");
  writeFileSync(mac, 'Object.defineProperty(process, "platform", { value: "darwin" });');
  exe("caffeinate", "exit 0");
  if (notifier !== null) exe("osascript", `printf '%s\\n' "$@" >> "${note}"; echo == >> "${note}"\n${notifier}`);
  const runDir = r.p.runDir(RUN);
  const frozenDir = path.join(runDir, "frozen");
  mkdirSync(frozenDir, { recursive: true });
  // Saved by a runner, so origin has the record a resume needs (resume-record).
  const before = Object.assign(new Runner(r.dir, "run"), { runDir, run: ended({ autoMerge: true, tasks, endedAt: T0, frozenHash: hashDir(frozenDir), frozenDir, ...state }) });
  assert.equal(before.save(), true, "control: origin has the run's record");
  writeJson(r.p.approval, { by: "person", runId: RUN, resumedBy: "person", resumedAt: new Date().toISOString() });
  const out = spawnSync(process.execPath, [path.join(AUTO, "main.mjs"), "resume", "--root", r.dir], { encoding: "utf8", timeout: 60_000, env: { ...process.env, STOP_FILE: r.p.stop, PMX_AUTO_NOTIFY: ask, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import=${mac}`.trim(), PMX_AUTO_RUNNER: "1", PMX_AUTO_POLL_MS: "10", PATH: `${bin}${path.delimiter}${process.env.PATH}` } });
  return { out, calls: existsSync(note) ? readFileSync(note, "utf8").split("==\n").filter(Boolean) : [], run: readJson(r.p.run) };
}
const HELD = [{ id: "T-1", title: "a", status: "held", heldReason: "over 4 hours of work" }, { id: "T-2", title: "b", status: "held", heldReason: "over 4 hours of work" }];

test("notify-end: the runner tells the desktop once when every task was handled", () => {
  const { calls, run, out } = runner(repo(), { tasks: HELD });
  assert.equal(run.status, "done", out.stderr);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /ended.*not finished|not finished/i);
  assert.match(calls[0], /Done 0 · On hold 2/);
  assert.equal(runner(repo(), { tasks: HELD, ask: "" }).calls.length, 0, "a test's run shows nothing on the person's screen by itself");
});

test("notify-end: the texts go in as arguments or environment, never into the script; in the docs language", async () => {
  const { notifyCommand, notice } = await import("../lib/auto/notify.mjs");
  const evil = '"; do shell script "x" $(y) `z`';
  const mac = notifyCommand("t", evil, "darwin");
  assert.equal(mac.cmd, "osascript");
  assert.deepEqual(mac.args.slice(-2), ["t", evil]);
  assert.ok(!mac.args.slice(0, -2).join("\n").includes(evil));
  const win = notifyCommand("t", evil, "win32");
  assert.match(win.cmd, /powershell/);
  assert.ok(!win.args.join(" ").includes(evil));
  assert.ok(Object.values(win.env).includes(evil));
  assert.equal(notifyCommand("t", "b", "linux"), null);
  const [en, ko, zh] = ["en", "ko", "zh"].map((lang) => notice(ended({ lang })));
  assert.equal(new Set([en.title, ko.title, zh.title]).size, 3);
  assert.match(ko.body, /완료 2/);
  assert.notEqual(notice(ended({ tasks: HELD })).title, en.title, "unfinished work has its own title");
});

test("notify-stop: a stop of its own and a start that failed are told, with the reason", () => {
  const stopped = runner(repo(), { tasks: [{ id: "T-1", title: "a", status: "todo" }], ci: "failure" });
  assert.equal(stopped.run.status, "stopped", stopped.out.stderr);
  assert.equal(stopped.calls.length, 1);
  assert.match(stopped.calls[0], /main CI is failure/);
  const r = repo();
  const failed = runner(r, { tasks: HELD, gh: "echo no login >&2; exit 1" });
  assert.notEqual(failed.out.status, 0);
  assert.equal(failed.calls.length, 1);
  assert.match(failed.calls[0], /could not start[\s\S]*no login/i);
});

test("notify-stop: silent when a person stopped it; a broken, missing or hanging notifier changes nothing", async () => {
  const person = runner(repo(), { tasks: [{ id: "T-1", title: "a", status: "todo" }], person: true });
  assert.equal(person.run.status, "stopped", person.out.stderr);
  assert.equal(person.calls.length, 0);
  const agent = runner(repo(), { tasks: [{ id: "T-1", title: "a", status: "todo" }], gh: 'case "$*" in *check-runs*) echo "x pmx-auto stop" > "$STOP_FILE";; esac' });
  assert.equal(agent.run.status, "stopped", agent.out.stderr);
  assert.equal(agent.calls.length, 1, "scripts/pmx-auto stop can be an agent's");
  const broken = runner(repo(), { tasks: HELD, notifier: "exit 3" });
  assert.equal(broken.run.status, "done");
  assert.equal(broken.out.status, 0);
  const { notify } = await import("../lib/auto/notify.mjs");
  assert.equal(notify("t", "b", { spawn: () => { throw new Error("no such program"); }, platform: "darwin" }), false);
  let limit;
  notify("t", "b", { spawn: (_c, _a, o) => { limit = o.timeout; return { status: 0 }; }, platform: "darwin", env: {} });
  assert.ok(limit > 0 && limit <= 30_000);
});

// The hook as Claude Code runs it, from a copy whose runner only stays alive for a while.
function hookIn(r, event, input = {}, env = ATTENDED) {
  const copy = path.join(tempDir("afn-copy-"), "scripts");
  assert.equal(spawnSync("cp", ["-R", scripts, copy]).status, 0);
  writeFileSync(path.join(copy, "lib", "auto", "main.mjs"), "setTimeout(() => {}, 3000);\n");
  const o = spawnSync(process.execPath, [path.join(copy, "lib", "auto", "hook.mjs")], { encoding: "utf8", input: JSON.stringify({ hook_event_name: event, cwd: r.dir, session_id: "s", prompt_id: "p", ...input }), env: { ...env, CLAUDE_PROJECT_DIR: r.dir } });
  assert.equal(o.status, 0, o.stderr);
  const j = o.stdout.trim() ? JSON.parse(o.stdout) : {};
  return { block: j.decision === "block" ? j.reason : null, message: j.systemMessage ?? "", context: j.hookSpecificOutput?.additionalContext ?? "" };
}
const resume = (r, env) => hookIn(r, "UserPromptSubmit", { prompt: "/pmx-auto resume" }, env);

test("resume-watch: resume starts the runner and goes on to the model, which watches; the person sees it at once", () => {
  const r = repo();
  writeJson(r.p.run, ended({ status: "stopped" }));
  const o = resume(r);
  assert.equal(o.block, null);
  assert.match(o.context, /Watching/);
  assert.doesNotMatch(o.context, /has ended/, "the old end is not told with it");
  assert.match(o.message, /goes on/);
  assert.equal(readJson(r.p.approval).resumedBy, "person");
  const skill = readFileSync(SKILL, "utf8");
  assert.match(skill, /\`resume\`[^\n]*Watching/);
});

test("resume-watch: nothing to resume, already running and headless sessions are answered as before", () => {
  const r = repo();
  assert.ok(resume(r).block);
  writeJson(r.p.run, ended());
  assert.ok(resume(r).block);
  writeJson(r.p.run, runOf());
  assert.match(resume(r).block, /already running/i);
  const h = repo();
  writeJson(h.p.run, ended({ status: "stopped" }));
  assert.ok(resume(h, { ...ATTENDED, CLAUDE_CODE_ENTRYPOINT: "sdk-cli" }).block);
  assert.equal(readJson(h.p.approval), null, "no runner was started");
});

// Watches with a fake clock: each sleep runs the next step; without steps left the test fails instead of hanging.
async function watched(r, opts, steps) {
  const out = [];
  const waits = [];
  await watch(r.state, { ...opts, lang: "en", write: (s) => out.push(s), sleep: async () => { waits.push(out.length); const s = steps.shift(); assert.ok(s, "watch waits longer than expected"); s(); } });
  return { out: out.join("\n"), waits, left: steps.length };
}

test("wait-end: --wait says nothing until the run ends, then the summary and the report link", async () => {
  const r = repo();
  writeJson(r.p.run, runOf());
  mkdirSync(r.p.runDir(RUN), { recursive: true });
  writeFileSync(path.join(r.p.runDir(RUN), "log.jsonl"), `${JSON.stringify({ at: T0, event: "start", tasks: 2 })}\n`);
  const w = await watched(r, { wait: true }, [() => {}, () => writeJson(r.p.run, ended())]);
  assert.deepEqual(w.waits, [0, 0], "no progress lines");
  assert.match(w.out, /Done 2/);
  assert.ok(w.out.includes(ISSUE));
  const s = repo();
  writeJson(s.p.run, ended({ status: "stopped", stopReason: "main CI is failure" }));
  assert.match((await watched(s, { wait: true }, [])).out, /main CI is failure/, "why it stopped");
  const cli = spawnSync(process.execPath, [path.join(AUTO, "main.mjs"), "watch", "--wait", "--root", r.dir], { encoding: "utf8", timeout: 20_000 });
  assert.match(cli.stdout, /Done 2/);
  assert.match(readFileSync(SKILL, "utf8"), /watch --wait[^\n]*background/);
});

test("wait-end: a runner that was just started is waited for; when it could not start, that is said, not the old end", async () => {
  for (const opts of [{ wait: true }, { follow: true }]) {
    const r = repo();
    writeJson(r.p.run, ended({ id: "old", status: "stopped" }));
    writeJson(r.p.start, { pid: process.pid, at: new Date().toISOString() });
    const w = await watched(r, opts, [() => writeJson(r.p.run, runOf()), () => writeJson(r.p.run, ended({ endedAt: new Date(Date.now() + 1000).toISOString() }))]);
    assert.equal(w.left, 0, "waited for the start and for the end");
    assert.equal(w.waits[0], 0, "nothing of the old run");
    const f = repo();
    writeJson(f.p.run, ended({ id: "old" }));
    writeJson(f.p.start, { pid: DEAD, at: new Date().toISOString(), error: "gh repo view failed: no login" });
    const x = await watched(f, opts, []);
    assert.match(x.out, /could not start[\s\S]*no login/i);
    assert.doesNotMatch(x.out, /Done 2/);
  }
});

test("wait-end: the hook records the runner it started; a second resume meanwhile starts no other", () => {
  const r = repo();
  writeJson(r.p.run, ended({ status: "stopped" }));
  resume(r);
  const first = readJson(r.p.start).pid;
  assert.ok(first > 0);
  assert.ok(resume(r).block);
  assert.equal(readJson(r.p.start).pid, first);
  assert.match(hook.statusText(r.state, "en"), /starting/);
});

test("wait-end: a refused second runner does not end the watch of the run that is going", async () => {
  const r = repo();
  writeJson(r.p.run, runOf());
  writeJson(r.p.start, { pid: DEAD, at: new Date().toISOString(), error: "a run is already going" });
  const w = await watched(r, { wait: true }, [() => writeJson(r.p.run, ended({ endedAt: new Date(Date.now() + 1000).toISOString() }))]);
  assert.match(w.out, /Done 2/);
});

test("cut-off: a run whose runner is gone is told as cut off, with how to go on", async () => {
  const r = repo();
  const cut = () => writeJson(r.p.run, runOf({ pid: DEAD }));
  cut();
  const said = (t, label) => { assert.match(t, /cut off/i, label); assert.match(t, /\/pmx-auto resume/, label); };
  said(hook.statusText(r.state, "en"), "status");
  said((await watched(r, { follow: true }, [])).out, "watch");
  said((await watched(r, { wait: true }, [])).out, "wait");
  const o = hookIn(r, "SessionStart", { source: "startup" });
  said(o.message, "to the person");
  said(o.context, "to the model");
});

test("cut-off: after a reboot another process with the same number is not the runner", () => {
  const r = repo();
  writeJson(r.p.run, runOf());
  assert.doesNotMatch(hook.statusText(r.state, "en"), /cut off/i);
  const before = new Date(Date.now() - (os.uptime() + 600) * 1000);
  utimesSync(r.p.run, before, before);
  assert.match(hook.statusText(r.state, "en"), /cut off/i);
  assert.equal(resume(r).block, null, "it can be resumed");
  const { run, out } = runner(r, { tasks: HELD, state: { status: "running", endedAt: undefined, pid: readJson(r.p.run).pid } });
  assert.equal(run.status, "done", `the real runner takes it over: ${out.stderr}`);
});

test("open-window: a window opened during a run watches it; one opened after the end shows the summary at once", () => {
  const r = repo();
  writeJson(r.p.run, runOf());
  assert.match(hookIn(r, "SessionStart", { source: "startup" }).context, /Watching/);
  assert.equal(hookIn(r, "SessionStart", { source: "compact" }).context, "", "the same window goes on after a compaction");
  for (const env of [{ ...ATTENDED, CLAUDE_CODE_ENTRYPOINT: "sdk-cli" }, { ...ATTENDED, PMX_AUTO_RUN: RUN }]) assert.equal(hookIn(r, "SessionStart", { source: "startup" }, env).context, "");
  writeJson(r.p.run, ended());
  const o = hookIn(r, "SessionStart", { source: "startup" });
  assert.match(o.message, /Done 2/);
  assert.match(o.context, /Done 2/);
});
