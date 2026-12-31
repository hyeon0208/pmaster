// claude-unavailable (T-262): an expired Claude login stops autonomous work so that logging in and /pmx-auto resume are all
// a person does, and an overload or a dead network is waited out. Real runner processes in temp repositories with fake gh
// and claude. The fake fails in the shape and words of the sessions that failed on 2026-12-26 (name and address made up).
import { test } from "./side-by-side.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import * as claude from "../lib/auto/claude.mjs";
import { onPrompt, startRunner } from "../lib/auto/hook.mjs";
import { paths, pidAlive, readJson, readLines, stateDir, writeJson } from "../lib/auto/state.mjs";
import { lines } from "../lib/auto/watch.mjs";
import { tempDir } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];
const LIB = path.join(import.meta.dirname, "..", "lib");
const put = (file, text, mode) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  if (mode) chmodSync(file, mode);
};
const exe = (file, text) => put(file, text, 0o755);
const passed = ["Verify", "Verify (base checks)"].map((name) => JSON.stringify({ name, status: "completed", conclusion: "success" })).join("\n");

const bin = tempDir("cun-bin-");
exe(path.join(bin, "gh"), `#!/bin/bash
echo "$*" >> "$FAKE/gh"
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  "pr create"*) echo "$6" >> "$FAKE/prs"; echo "https://example.com/o/r/pull/$(grep -c . "$FAKE/prs")" ;;
  *check-runs*) echo '${passed}' ;;
  "pr merge"*) git -C "$FAKE/project" push -q origin "$last:refs/heads/main" && echo "$last" > "$FAKE/merged-$3" ;;
  "pr view"*)
    n=$(grep -nxF -- "$3" "$FAKE/prs" | cut -d: -f1)
    [ -n "$n" ] && echo "{\\"number\\":$n,\\"url\\":\\"https://example.com/o/r/pull/$n\\",\\"state\\":\\"OPEN\\"}"
    [ -f "$FAKE/merged-$3" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE/merged-$3")\\"}}" ;;
esac
exit 0
`);
// Every session leaves a file in $FAKE/calls: who it is, its task and the session it goes on with. $FAKE/how decides how it
// ends: $who is leader, review or final, $id the leader's task, $n how many sessions of that who (and task) there were.
exe(path.join(bin, "claude"), `#!/bin/bash
case "$PWD" in */review/*) who=review id=- ;; */final/*) who=final id=- ;; *) who=leader id=$(basename "$PWD") ;; esac
before=; resume=; for a; do [ "$before" = --resume ] && resume=$a; before=$a; done
cat > /dev/null
echo "$who $id $resume" > "$(mktemp "$FAKE/calls/XXXXXXXX")"
n=$(cat "$FAKE"/calls/* | grep -c "^$who $id ")
session=\${resume:-$who-$id-$n}
# error kind, status, text
fails() {
  echo '{"type":"assistant","message":{"model":"<synthetic>","content":[{"type":"text","text":"'"$3"'"}]},"error":"'"$1"'","parent_tool_use_id":null,"session_id":"'"$session"'"}'
  echo '{"type":"result","subtype":"success","is_error":true,"terminal_reason":"api_error","api_error_status":'"$2"',"result":"'"$3"'","session_id":"'"$session"'"}'
  exit 1
}
login() { fails authentication_failed null "Failed to authenticate: OAuth session expired and could not be refreshed (someone@example.com, Example Org)"; }
overload() { fails overloaded 529 "API Error: 529 Overloaded. someone@example.com"; }
network() { fails server_error null "API Error: Connection refused (ECONNREFUSED)"; }
answers() { echo '{"type":"assistant","message":{"model":"claude-x","content":[{"type":"text","text":"at work"}]},"parent_tool_use_id":null,"session_id":"'"$session"'"}'; }
. "$FAKE/how"
answers
if [ $who = leader ]; then
  mkdir -p "product/features/$id"
  [ -f "product/features/$id/acceptance.json" ] || echo '{"feature":"f","items":[{"id":"a","description":"as approved","verify":"true"}]}' > "product/features/$id/acceptance.json"
  for i in 1 2 3 4 5 6 7 8 9 10 11; do echo "$id $n $i"; done >> "$id.js"
  git add -A >&2; git commit -qm work >&2
  echo '{"type":"result","subtype":"success","is_error":false,"result":"DONE","session_id":"'"$session"'"}'
else
  echo '{"type":"result","subtype":"success","is_error":false,"result":"","session_id":"'"$session"'","structured_output":{"findings":[],"resolved":[]}}'
fi
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
// The notifier of macOS, on every system.
exe(path.join(bin, "osascript"), '#!/bin/sh\nprintf \'%s\\n\' "$@" >> "$FAKE/notes"; echo == >> "$FAKE/notes"\n');
const MAC = path.join(bin, "mac.mjs");
writeFileSync(MAC, 'Object.defineProperty(process, "platform", { value: "darwin" });');
Object.assign(process.env, { PMX_AUTO_HOME: tempDir("cun-home-"), PMX_AUTO_WORK: tempDir("cun-work-"), PMX_AUTO_POLL_MS: "20", PATH: `${bin}${path.delimiter}${process.env.PATH}` });
const PERSON = { ...process.env, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };

const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const CONFIG = { docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } };

// A repository with tasks. how: what the fake claude does; minute: how long a minute of rest is (ms); together: the tasks
// may be made at the same time.
function project(ids, how, { minute = 20, together = false } = {}) {
  const fake = tempDir("cun-");
  const dir = path.join(fake, "project");
  gitIn(fake)("init", "-q", "--bare", "-b", "main", "o.git");
  gitIn(fake)("clone", "-q", path.join(fake, "o.git"), dir);
  mkdirSync(path.join(fake, "calls"));
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  cpSync(LIB, path.join(dir, "scripts", "lib"), { recursive: true });
  exe(path.join(dir, "scripts", "verify"), '#!/bin/bash\necho "verify: VERIFIED"\n');
  for (const f of ["audit-run", "worktree-deps", "check-secrets"]) exe(path.join(dir, "scripts", f), "#!/bin/bash\nexit 0\n");
  put(path.join(dir, "workflow.config.json"), JSON.stringify(CONFIG));
  put(path.join(dir, ".gitignore"), ".pmaster/\n");
  put(path.join(dir, ".github/workflows/ci.yml"), "jobs:\n  a:\n    name: Verify (base checks)\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  const state = stateDir(dir);
  const p = { fake, dir, state, minute, paths: paths(state), parallel: together ? 2 : 1 };
  p.tasks = ids.map((id) => ({ id, title: `title of ${id}`, why: "w", ...(together && { beside: ids.filter((x) => x !== id) }) }));
  p.how = (text) => writeFileSync(path.join(fake, "how"), `${text}\n`);
  p.read = (name) => (existsSync(path.join(fake, name)) ? readFileSync(path.join(fake, name), "utf8") : "");
  p.run = () => readJson(p.paths.run);
  p.log = () => readLines(path.join(p.paths.runDir(p.run().id), "log.jsonl"));
  p.events = (event) => p.log().filter((e) => e.event === event);
  // The sessions in the order they started, of one who.
  p.calls = (who) => readdirSync(path.join(fake, "calls"))
    .map((f) => path.join(fake, "calls", f))
    .map((f) => ({ at: statSync(f).mtimeMs, text: readFileSync(f, "utf8").trimEnd().split(" ") }))
    .map(({ at, text: [by, id, resume] }) => ({ at, who: by, id, resume: resume ?? "" }))
    .filter((c) => !who || c.who === who)
    .sort((a, b) => a.at - b.at);
  p.report = () => {
    const at = path.join(dir, ".pmaster", "auto");
    const files = readdirSync(at, { recursive: true }).filter((f) => /report[^/]*\.md$/.test(f));
    assert.equal(files.length, 1);
    return readFileSync(path.join(at, files[0]), "utf8");
  };
  p.todo = () => p.report().split("## For you to do")[1].split("\n## ")[0];
  p.how(how);
  return p;
}
const environ = (p) => Object.assign(process.env, { FAKE: p.fake, STOP_FILE: p.paths.stop, PMX_AUTO_REST_MS: String(p.minute), PMX_AUTO_NOTIFY: "1" });
const logOf = (p) => readFileSync(path.join(p.state, "runner.log"), "utf8").slice(-2000);
async function until(what, is, p) {
  for (const end = Date.now() + 120_000; !is(); await sleep(20)) assert.ok(Date.now() < end, `${what} did not happen: ${logOf(p)}`);
}
async function ended(p, pid) {
  await until("the end of the runner", () => !pidAlive(pid), p);
  const run = p.run();
  return { run, why: `${run?.stopReason ?? run?.error ?? ""} ${JSON.stringify(run?.tasks.map((t) => [t.id, t.status, t.heldReason]))}\n${logOf(p)}`, states: run?.tasks.map((t) => t.status) };
}
const start = (p) => {
  writeJson(p.paths.approval, { by: "person", runId: null, words: "w", reviewers: "1", lang: "en", parallel: p.parallel, tasks: p.tasks });
  environ(p);
  return ended(p, startRunner(p.dir, p.state, "run"));
};
const resume = (p) => {
  environ(p);
  const said = onPrompt({ prompt: "/pmx-auto resume", cwd: p.dir }, PERSON, p.dir);
  assert.ok(said?.context, `the hook started the runner: ${said?.block}`);
  return ended(p, readJson(p.paths.start).pid);
};
const all = (list) => Promise.all(list);
// The rests as the log has them, in minutes, and that nobody was called before one was over.
function rests(p, who) {
  const calls = p.calls(who);
  return p.events("rest").map((e, i) => {
    const long = Date.parse(e.until) - Date.parse(e.at);
    assert.ok(calls[i + 1].at >= Date.parse(e.until) - 5, `session ${i + 2} started after the rest`);
    return Math.ceil(long / p.minute);
  });
}
const stoppedForClaude = (p, x) => {
  assert.equal(x.run.status, "stopped", x.why);
  assert.deepEqual(p.events("held"), [], "no task is held");
  assert.deepEqual(p.events("final-check"), [], "no final check");
};

test("login-stops-run: a login that has ended holds no task and stops the run, told once", async () => {
  process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} --import=${MAC}`.trim();
  const ways = { login: "login", hold: 'fails account_on_hold 403 "Your account is on hold. someone@example.com"', billing: 'fails billing_error 400 "Credit balance is too low for Example Org"' };
  try {
    await all(Object.entries(ways).map(async ([name, how]) => {
      const p = project(["T-1", "T-2"], how);
      const x = await start(p);
      stoppedForClaude(p, x);
      assert.deepEqual(x.states, ["working", "todo"], name);
      assert.ok(existsSync(x.run.frozenDir), "nothing was cleaned up: the run can go on");
      assert.deepEqual(p.calls().map((c) => c.id), ["T-1", "T-1"], "tried once more, and no other task");
      const notes = p.read("notes").split("==\n").filter(Boolean);
      assert.equal(notes.length, 1, name);
      for (const text of [notes[0], p.todo()]) {
        assert.match(text, name === "login" ? /log in/i : /account.*billing/i, name);
        if (name !== "login") assert.doesNotMatch(text, /log in/i);
        assert.match(text, /\/pmx-auto resume/);
      }
      for (const text of [notes[0], p.report(), JSON.stringify(x.run)]) assert.doesNotMatch(text, /someone@|Example Org/, "claude's own words stay out");
    }));
  } finally {
    delete process.env.NODE_OPTIONS;
  }
});

test("login-then-resume: after a new login the resumed run goes on with the same session", async () => {
  await all([
    (async () => {
      const p = project(["T-1", "T-2"], "login");
      stoppedForClaude(p, await start(p));
      p.how("");
      const x = await resume(p);
      assert.deepEqual([x.run.status, ...x.states], ["done", "merged", "merged"], x.why);
      assert.deepEqual(p.calls("leader").map((c) => [c.id, c.resume]), [["T-1", ""], ["T-1", "leader-T-1-1"], ["T-1", "leader-T-1-1"], ["T-2", ""]]);
      assert.doesNotMatch(p.report(), /log in/i, "the report no longer asks for it");
    })(),
    (async () => {
      const p = project(["T-1"], "[ $who = review ] && login");
      stoppedForClaude(p, await start(p));
      p.how("");
      const x = await resume(p);
      assert.deepEqual([x.run.status, ...x.states], ["done", "merged"], x.why);
      assert.equal(p.calls("review").length, 3, "reviewed again");
    })(),
  ]);
});

test("login-once-goes-on: one failure of the login is rested out", async () => {
  const p = project(["T-1"], "[ $who = leader ] && [ $n = 1 ] && login", { minute: 500 });
  const x = await start(p);
  assert.deepEqual([x.run.status, ...x.states], ["done", "merged"], x.why);
  assert.deepEqual(p.events("held"), []);
  assert.deepEqual(rests(p, "leader"), [1]);
  assert.deepEqual(p.calls("leader").map((c) => c.resume), ["", "leader-T-1-1"]);
});

test("overload-rests: an overload or a dead network is rested out, longer each time, in the same session", async () => {
  assert.deepEqual(claude.REST_MINUTES, [1, 2, 5, 10, 15, 30, 30, 30, 30, 30]);
  await all([
    ["leader", "[ $who = leader ] && case $n in 1|3) overload ;; 2|4) network ;; esac", [1, 2, 5, 10]],
    ["review", "[ $who = review ] && case $n in 1) overload ;; 2) network ;; esac", [1, 2]],
  ].map(async ([who, how, minutes]) => {
    const p = project(["T-1"], how, { minute: 200 });
    const x = await start(p);
    assert.deepEqual([x.run.status, ...x.states], ["done", "merged"], x.why);
    assert.deepEqual(p.events("held"), []);
    assert.deepEqual(rests(p, who), minutes);
    const [first, ...later] = p.calls(who);
    assert.equal(first.resume, "");
    assert.equal(new Set(later.map((c) => c.resume)).size, 1);
    assert.match(later[0].resume, new RegExp(`^${who}-.*-1$`));
    const [task] = x.run.tasks;
    const rested = minutes.reduce((a, b) => a + b) * p.minute;
    assert.ok(task.waitedMs >= rested - 20, `${who}: ${task.waitedMs} of ${rested} ms are told as waiting`);
    assert.ok(task.activeMs <= Date.parse(x.run.endedAt) - Date.parse(x.run.startedAt) - rested + 20, `${who}: the rests are no working time`);
    assert.equal(lines(p.state, x.run).out.filter((l) => /could not be reached.*\d\d:\d\d/.test(l)).length, minutes.length, "each rest has its line of progress");
  }));
});

test("overload-rests: a rest is told as waiting from its start, also while it is being logged", async () => {
  const dir = tempDir("cun-slow-");
  exe(path.join(dir, "claude"), `#!/bin/bash
cat > /dev/null; echo >> "${dir}/calls"
[ "$(grep -c "" "${dir}/calls")" = 5 ] && { echo '{"type":"result","subtype":"success","is_error":false,"result":"DONE","session_id":"s"}'; exit; }
echo '{"type":"result","subtype":"success","is_error":true,"terminal_reason":"api_error","api_error_status":529,"result":"API Error: 529 Overloaded","session_id":"s"}'; exit 1
`);
  let now = 0;
  const r = await claude.runWithLimits({ cwd: dir, bin: path.join(dir, "claude"), prompt: "p" }, { now: () => now, wait: async (ms) => { now += ms; }, log: (e) => { if (e.event === "rest") now += 5000; } });
  assert.equal(r.ok, true);
  assert.equal(now, (1 + 2 + 5 + 10) * 60_000, "writing the log does not make a rest longer");
  assert.equal(r.waitedMs, now);
});

test("overload-rests: a person's stop during a rest starts nothing again", async () => {
  const p = project(["T-1"], "overload", { minute: 2000 });
  const over = start(p);
  const first = until("the first rest", () => p.run()?.id && p.events("rest").length, p);
  await Promise.race([first, over.then((x) => assert.fail(`it ended without a rest: ${x.why}`))]);
  writeFileSync(p.paths.stop, "x person typed /pmx-auto stop\n");
  const x = await over;
  assert.equal(x.run.status, "stopped");
  assert.match(x.run.stopReason, /person typed/);
  assert.equal(p.calls().length, 1);
  assert.deepEqual(x.states, ["working"]);
});

test("outage-keeps-tasks: an outage that does not end stops the run, and it can go on", async () => {
  const p = project(["T-1", "T-2"], "overload", { minute: 50 });
  const x = await start(p);
  stoppedForClaude(p, x);
  assert.deepEqual(x.states, ["working", "todo"]);
  assert.deepEqual(rests(p, "leader"), claude.REST_MINUTES);
  assert.match(p.todo(), /\/pmx-auto resume/);
  p.how("");
  const y = await resume(p);
  assert.deepEqual([y.run.status, ...y.states], ["done", "merged", "merged"], y.why);
});

test("outage-keeps-tasks: only the failing task is held while another session gets answers", async () => {
  await all([
    (async () => {
      // T-2 gets answers until T-1 is held; from then on T-1 does too.
      const held = 'grep -qs \'"event":"held"\' "$(dirname "$STOP_FILE")"/runs/*/log.jsonl';
      const p = project(["T-1", "T-2"], `case $id in T-1) ${held} || overload ;; T-2) for i in $(seq 600); do ${held} && break; answers; sleep 0.1; done ;; esac`, { together: true });
      const x = await start(p);
      const [hold, ...more] = p.events("held");
      assert.equal(hold?.task, "T-1", x.why);
      assert.deepEqual(more, []);
      assert.doesNotMatch(JSON.stringify(x.run), /someone@/, "not in claude's words");
      assert.match(hold.reason, /Claude/);
      assert.deepEqual([x.run.status, ...x.states], ["done", "merged", "merged"], x.why);
    })(),
    (async () => {
      // T-2 got an answer when the outage began, and none since.
      const p = project(["T-1", "T-2"], 'case $id in T-1) overload ;; T-2) answers; for i in $(seq 600); do [ -f "$STOP_FILE" ] && break; sleep 0.1; done; exit 1 ;; esac', { together: true });
      const x = await start(p);
      stoppedForClaude(p, x);
      assert.deepEqual(x.states, ["working", "working"]);
    })(),
  ]);
});

test("reviewer-unavailable: a reviewer without Claude is no review to fix something for", async () => {
  await all([
    ["login", 2, "stopped"],
    ["overload", 1 + 10, "stopped"],
    ["[ $n -lt 3 ] && overload", 3, "done"],
  ].map(async ([how, reviews, status]) => {
    const p = project(["T-1"], `[ $who = review ] && { ${how}; }`);
    const x = await start(p);
    assert.equal(x.run.status, status, x.why);
    assert.deepEqual(p.events("held"), []);
    assert.equal(p.calls("leader").length, 1, `${how}: the leader is not called again`);
    const [first, ...later] = p.calls("review");
    assert.equal(1 + later.length, reviews, how);
    assert.equal(first.resume, "");
    assert.ok(later.every((c) => c.resume), "no new reviewer for the seat");
    if (status === "done") assert.deepEqual(x.states, ["merged"]);
  }));
});

test("reviewer-unavailable: a final check without Claude is done again by a resume", async () => {
  const p = project(["T-1"], "[ $who = final ] && login");
  const x = await start(p);
  assert.equal(x.run.status, "stopped", x.why);
  assert.deepEqual(x.states, ["merged"]);
  assert.equal(x.run.final?.failed ?? null, null);
  p.how("");
  const y = await resume(p);
  assert.equal(y.run.status, "done", y.why);
  assert.equal(y.run.final.failed, null);
  assert.equal(p.calls("final").length, 3);
});

// ---------- what is told apart ----------

test("claude-trouble: which failure is which, and what is none", () => {
  const said = (error, more = {}, before = []) => {
    const own = { type: "assistant", message: { model: "<synthetic>", content: [{ type: "text", text: "x" }] }, session_id: "s", ...(error && { error }) };
    const end = { type: "result", subtype: "success", is_error: true, terminal_reason: "api_error", api_error_status: null, result: "x", session_id: "s", ...more };
    return claude.parseStream([...before, own, end].map((l) => JSON.stringify(l)).join("\n"));
  };
  const cases = [
    ["login", said("authentication_failed")],
    ["login", said("cloud_credential_error")],
    ["account", said("oauth_org_not_allowed", { api_error_status: 403 })],
    ["account", said("account_on_hold")],
    ["account", said("billing_error", { api_error_status: 400 })],
    ["down", said("overloaded", { api_error_status: 529 })],
    ["down", said("server_error", { api_error_status: 502 })],
    ["down", said("rate_limit", { api_error_status: 429, result: "API Error: 429" })],
    // An older Claude Code that names no error.
    ["login", said(null, { api_error_status: 401 })],
    ["login", said(null, { result: "Failed to authenticate: OAuth session expired and could not be refreshed" })],
    ["login", said("unknown", { result: "Login expired · Sign in again to continue" })],
    ["down", said(null)],
    ["down", said(null, { api_error_status: 503 })],
    // Not of these: tried again at once and held after three times, as ever.
    [null, said("invalid_request", { api_error_status: 400 })],
    [null, said("model_not_found", { api_error_status: 404 })],
    [null, said(null, { api_error_status: 400 })],
    [null, said(null, { subtype: "error_max_turns", terminal_reason: "max_turns" })],
    // A session with an answer, whatever it speaks of; and a sub-agent's error.
    [null, said(null, { is_error: false, result: "Failed to authenticate is now handled. DONE" })],
    [null, said(null, { result: "Failed to authenticate", structured_output: { findings: [], resolved: [] } })],
    [null, said(null, { terminal_reason: "completed", api_error_status: 400 }, [{ type: "assistant", parent_tool_use_id: "t", error: "overloaded", message: { content: [] } }])],
  ];
  cases.forEach(([trouble, r], i) => assert.equal(r.trouble, trouble, `case ${i + 1}`));
  // The usage limit goes before an outage, and a login before the limit.
  const limit = [{ type: "rate_limit_event", rate_limit_info: { status: "rejected", rateLimitType: "five_hour", resetsAt: 1 } }];
  const limited = said("rate_limit", { api_error_status: 429 }, limit);
  assert.deepEqual([limited.trouble, limited.limit?.type], [null, "five_hour"]);
  const loggedOut = said("authentication_failed", {}, limit);
  assert.deepEqual([loggedOut.trouble, loggedOut.limit], ["login", null]);
});

test("claude-trouble: another failure is tried again at once, and holds the task after three times", async () => {
  const p = project(["T-1"], 'fails invalid_request 400 "API Error: 400 bad request"');
  const x = await start(p);
  assert.equal(x.run.status, "done", x.why);
  assert.deepEqual(x.states, ["held"]);
  assert.match(x.run.tasks[0].heldReason, /400 bad request/);
  assert.deepEqual(p.events("rest"), []);
  assert.equal(p.calls().length, 6, "three times, and three more in the second try");
});

test("claude-trouble: a session that never got a number is given its whole prompt again", async () => {
  const dir = tempDir("cun-new-");
  exe(path.join(dir, "claude"), `#!/bin/bash
cat >> "${dir}/prompts"; echo " [$*]" >> "${dir}/prompts"
[ -f "${dir}/again" ] && { echo '{"type":"result","subtype":"success","is_error":false,"result":"DONE","session_id":"s"}'; exit; }
touch "${dir}/again"
echo '{"type":"result","subtype":"success","is_error":true,"terminal_reason":"api_error","api_error_status":529,"result":"API Error: 529 Overloaded"}'; exit 1
`);
  let now = 0;
  const r = await claude.runWithLimits({ cwd: dir, bin: path.join(dir, "claude"), prompt: "the whole task" }, { now: () => now, wait: async (ms) => { now += ms; } });
  assert.equal(r.ok, true);
  assert.equal(now, 60_000);
  const prompts = readFileSync(path.join(dir, "prompts"), "utf8").trim().split("\n");
  assert.equal(prompts.length, 2);
  for (const p of prompts) {
    assert.match(p, /^the whole task /);
    assert.doesNotMatch(p, /--resume/);
  }
});
