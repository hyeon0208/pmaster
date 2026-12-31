// run-cost (T-264): what autonomous work cost, counted once. A resumed Claude session reports its whole total again, so only
// the largest amount of each session counts. Real runner processes in temp repositories with fake gh and claude.
import { test } from "./side-by-side.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseStream } from "../lib/auto/claude.mjs";
import { onPrompt, startRunner } from "../lib/auto/hook.mjs";
import { buildReport } from "../lib/auto/report.mjs";
import { paths, pidAlive, readJson, readLines, stateDir, writeJson } from "../lib/auto/state.mjs";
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

const bin = tempDir("rc-bin-");
exe(path.join(bin, "gh"), `#!/bin/bash
echo "$*" >> "$FAKE/gh"
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  *visibility*) cat "$FAKE/visibility" 2>/dev/null ;;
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
// Every session leaves a line in $FAKE/calls. $FAKE/how says what one costs and how it ends: $who is leader, review or final, $n how
// many sessions of that who there were. cost: the total it reports ("" for none); form: a reviewer's answer.
exe(path.join(bin, "claude"), `#!/bin/bash
case "$PWD" in */review/*) who=review ;; */final/*) who=final ;; *) who=leader ;; esac
before=; resume=; for a; do [ "$before" = --resume ] && resume=$a; before=$a; done
cat > /dev/null
echo "$who $resume" >> "$FAKE/calls"
n=$(grep -c "^$who " "$FAKE/calls")
session=\${resume:-$who-$n}
cost= form='{"findings":[],"resolved":[]}'
result() { usd=; [ -n "$cost" ] && usd=',"total_cost_usd":'$cost; echo '{"type":"result","subtype":"success",'"$1"',"session_id":"'"$session"'"'"$usd"'}'; }
# error kind, terminal reason, text
fails() {
  echo '{"type":"assistant","message":{"model":"<synthetic>","content":[{"type":"text","text":"x"}]},"error":"'"$1"'","parent_tool_use_id":null,"session_id":"'"$session"'"}'
  result '"is_error":true,"terminal_reason":"api_error","api_error_status":null,"result":"'"$2"'"'
  exit 1
}
answers() { echo '{"type":"assistant","message":{"model":"claude-x","content":[{"type":"text","text":"at work"}]},"parent_tool_use_id":null,"session_id":"'"$session"'"}'; }
. "$FAKE/how"
answers
if [ $who = leader ]; then
  mkdir -p product/features/f
  [ -f product/features/f/acceptance.json ] || echo '{"feature":"f","items":[{"id":"a","description":"as approved","verify":"true"}]}' > product/features/f/acceptance.json
  for i in 1 2 3 4 5 6 7 8 9 10 11; do echo "$n $i"; done >> f.js
  git add -A >&2; git commit -qm work >&2
  result '"is_error":false,"result":"DONE"'
else
  result '"is_error":false,"result":"","structured_output":'"$form"
fi
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
Object.assign(process.env, { PMX_AUTO_HOME: tempDir("rc-home-"), PMX_AUTO_WORK: tempDir("rc-work-"), PMX_AUTO_POLL_MS: "20", PMX_AUTO_REST_MS: "20", PATH: `${bin}${path.delimiter}${process.env.PATH}` });
const PERSON = { ...process.env, CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };

const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const CONFIG = { docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } };

// A repository with the task T-1. how: what the fake claude does; visibility: what GitHub says of the repository.
function project(how, visibility) {
  const fake = tempDir("rc-");
  const dir = path.join(fake, "project");
  gitIn(fake)("init", "-q", "--bare", "-b", "main", "o.git");
  gitIn(fake)("clone", "-q", path.join(fake, "o.git"), dir);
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
  const p = { fake, dir, state, paths: paths(state) };
  p.how = (text) => writeFileSync(path.join(fake, "how"), `${text}\n`);
  if (visibility) writeFileSync(path.join(fake, "visibility"), `${visibility}\n`);
  const written = (name) => {
    const at = path.join(dir, ".pmaster", "auto");
    const files = readdirSync(at, { recursive: true }).filter((f) => name.test(f));
    assert.equal(files.length, 1);
    return readFileSync(path.join(at, files[0]), "utf8");
  };
  p.report = () => written(/report[^/]*\.md$/);
  p.issue = () => `${readFileSync(path.join(fake, "gh"), "utf8")}\n${written(/issue-[^/]*\.md$/)}`; // its title is in the calls of gh
  p.costs = () => readLines(path.join(p.paths.runDir(readJson(p.paths.run).id), "log.jsonl")).filter((e) => e.event === "cost");
  p.how(how);
  return p;
}
const environ = (p) => Object.assign(process.env, { FAKE: p.fake });
async function ended(p, pid, status) {
  for (const end = Date.now() + 120_000; pidAlive(pid); await sleep(20)) assert.ok(Date.now() < end, "the runner did not end");
  const run = readJson(p.paths.run);
  const why = `${run?.stopReason ?? run?.error ?? ""} ${JSON.stringify(run?.tasks)}\n${readFileSync(path.join(p.state, "runner.log"), "utf8").slice(-2000)}`;
  assert.deepEqual([run.status, run.tasks[0].status], status, why);
}
const DONE = ["done", "merged"];
const start = (p, status = DONE) => {
  writeJson(p.paths.approval, { by: "person", runId: null, words: "w", reviewers: "1", lang: "en", parallel: 1, tasks: [{ id: "T-1", title: "title", why: "w" }] });
  environ(p);
  return ended(p, startRunner(p.dir, p.state, "run"), status);
};
const resume = (p) => {
  environ(p);
  const said = onPrompt({ prompt: "/pmx-auto resume", cwd: p.dir }, PERSON, p.dir);
  assert.ok(said?.context, `the hook started the runner: ${said?.block}`);
  return ended(p, readJson(p.paths.start).pid, DONE);
};
// The line in the place it has to have: after the counts, before the first section.
const AMOUNT = /\$\d/;
const lineOf = (body, is = AMOUNT) => {
  const [before, after] = body.split("\n## ")[0].split(/^(?=(?:완료|Done|完成) \d)/m);
  assert.doesNotMatch(before, is, "not above the counts");
  assert.ok(after, `the counts are in:\n${before}`);
  const lines = body.split("\n## ")[0].split("\n").filter((l) => is.test(l));
  assert.equal(lines.length, 1, `one line in:\n${body.split("\n## ")[0]}`);
  return lines[0];
};
const CRITICAL = `form='{"findings":[{"severity":"critical","perspective":"bugs","title":"broken","detail":"d"}],"resolved":[]}'`;
const fixed = (id) => `form='{"findings":[],"resolved":[{"id":"${id}","verdict":"fixed","reason":"r"}]}'`;

// The leader works, a reviewer finds something critical, the same leader session goes on, a reviewer closes it.
const sentBack = (leader, more = "") => `case $who-$n in
  review-1) ${CRITICAL} ;;
  review-2) ${fixed("bugs-1-r1-1")} ;;
esac
${leader}
${more}`;

test("session-counted-once: a session that goes on counts with its last total, not with all of them", async () => {
  const p = project(sentBack("[ $who-$n = leader-1 ] && cost=10; [ $who-$n = leader-2 ] && cost=14"), "PUBLIC");
  await start(p);
  const line = lineOf(p.report());
  assert.match(line, /\$14\.00.*T-1 \$14\.00/);
  assert.doesNotMatch(p.report(), /\$24/);
  assert.doesNotMatch(p.issue(), AMOUNT, "a public issue has no amount");
});

test("session-counted-once: no amount, none at all or a smaller one leaves what was known", async () => {
  await Promise.all([["cost=0", "PRIVATE"], ["cost=", "INTERNAL"], ["cost=4", undefined]].map(async ([then, visibility]) => {
    // The second call is cut by an overload and rested out in the same step of the runner, the third ends the work.
    const p = project(sentBack(`[ $who-$n = leader-1 ] && cost=10
[ $who-$n = leader-2 ] && { ${then}; answers; fails overloaded busy; }
[ $who-$n = leader-3 ] && ${then}
[ $who != leader ] && cost=1`), visibility);
    await start(p);
    assert.match(lineOf(p.report()), /T-1 \$12\.00/, `${then}: 10 of the leader, 1 of each review`);
    assert.match(lineOf(p.report()), /\b1 session/, "one session whose amount is not fully known");
    if (visibility === "PRIVATE") assert.match(p.issue(), /T-1 \$12\.00/);
    else assert.doesNotMatch(p.issue(), AMOUNT, `${visibility}: not known to be private`);
  }));
});

test("session-counted-once: an amount before a rest is kept when the call after it reports none", async () => {
  const p = project(`[ $who-$n = leader-1 ] && { cost=10; answers; fails overloaded busy; }
[ $who-$n = leader-2 ] && cost=0`);
  await start(p);
  assert.match(lineOf(p.report()), /T-1 \$10\.00/);
});

test("session-counted-once: a call that did not end well leaves its session not fully known, also when a later one reports more", async () => {
  await Promise.all([
    // Cut before it could say what it cost, or failed after it said so: that total may not be kept, and the next call starts lower.
    ["[ $who-$n = leader-1 ] && { answers; exit 1; }; [ $who-$n = leader-2 ] && cost=14", 14],
    ["[ $who-$n = leader-1 ] && { cost=3; answers; fails overloaded busy; }; [ $who-$n = leader-2 ] && cost=5", 5],
    ["[ $who-$n = leader-1 ] && { cost=3; answers; fails overloaded busy; }; [ $who-$n = leader-2 ] && { cost=5; result '\"is_error\":false,\"result\":\"at work\"'; cost=0; }", 5],
  ].map(async ([how, usd]) => {
    const p = project(`${how}\n[ $who != leader ] && cost=1`);
    await start(p);
    const line = lineOf(p.report());
    assert.ok(line.includes(`T-1 $${usd + 1}.00`), `${how}: ${line}`);
    assert.match(line, /\b1 session/, how);
  }));
});

test("session-counted-once: a crash that ends with 0 does not take back what the call said before", () => {
  const costOf = (...usd) => parseStream(usd.map((n) => JSON.stringify({ type: "result", subtype: "success", session_id: "s", total_cost_usd: n })).join("\n")).cost;
  assert.deepEqual([costOf(10, 0), costOf(10, undefined), costOf(10, 12), costOf(0)], [10, 10, 12, 0]);
});

test("session-counted-once: the log has what each call reported and how it ended", async () => {
  const p = project("[ $who-$n = leader-1 ] && { cost=3; answers; fails overloaded busy; }; [ $who-$n = leader-2 ] && cost=5; [ $who = review ] && cost=1; [ $who = final ] && cost=2");
  await start(p);
  assert.deepEqual(p.costs().map(({ at, ...e }) => e), [
    { task: "T-1", event: "cost", session: "leader-1", usd: 3, ok: false, answered: true },
    { task: "T-1", event: "cost", session: "leader-1", usd: 5, ok: true, answered: true },
    { task: "T-1", event: "cost", session: "review-1", usd: 1, ok: true, answered: true },
    { task: "final", event: "cost", session: "final-1", usd: 2, ok: true, answered: true },
  ]);
});

test("session-counted-once: a run that stopped and was resumed keeps the amounts and counts none twice", async () => {
  const p = project(sentBack("[ $who-$n = leader-1 ] && cost=10; [ $who = review ] && cost=2; [ $who = leader ] && [ $n -gt 1 ] && fails authentication_failed login"));
  await start(p, ["stopped", "working"]);
  assert.match(lineOf(p.report()), /T-1 \$12\.00/);
  p.how(sentBack("[ $who = leader ] && cost=14; [ $who = review ] && cost=2"));
  await resume(p);
  assert.match(lineOf(p.report()), /T-1 \$18\.00/);
});

test("session-counted-once: a task done again in a new session has the amounts of both", async () => {
  const p = project("[ $who = leader ] && [ $n -le 3 ] && { cost=5; fails invalid_request bad; }; [ $who = leader ] && cost=3");
  await start(p);
  assert.match(lineOf(p.report()), /T-1 \$8\.00/);
});

test("reviewers-counted: every reviewer of a task, also one whose answer did not count, and the final check apart", async () => {
  const p = project(`case $who-$n in
  leader-*) cost=10 ;;
  review-1) cost=0.5; form='{"findings":"none"}' ;;
  review-2) cost=1.5 ;;
  final-*) cost=3 ;;
esac`);
  await start(p);
  assert.match(lineOf(p.report()), /\$15\.00.*T-1 \$12\.00.*Final check \$3\.00/);
});

const WORDS = {
  ko: { estimate: /추정/, left: /바깥 모델.*결정 의견/, unsure: /세션 2개/, final: "최종 점검", here: /비용.*이 컴퓨터의 보고서/ },
  en: { estimate: /estimate/i, left: /outside models.*decisions/i, unsure: /2 session/, final: "Final check", here: /cost.*report on this computer/i },
  zh: { estimate: /估算/, left: /外部模型.*决定/, unsure: /2 个会话/, final: "最终检查", here: /费用.*本机的报告/ },
};
const COST = { a: { of: "T-1", usd: 10 }, b: { of: "T-1", usd: 4.024 }, c: { of: "T-2", usd: 1, unsure: true }, d: { of: "final", usd: 2.5 }, e: { of: "T-2", usd: 0, unsure: true } };
const bodyOf = (lang, more, opts = {}) => buildReport({ id: "r1", lang, status: "done", startedAt: "2026-12-30T16:00:00Z", endedAt: "2026-12-30T22:00:00Z", startMain: "a1", tasks: [1, 2, 3].map((n) => ({ id: `T-${n}`, title: "t", status: "merged", pr: n, cost: 99 })), ...more }, { repo: "o/r", ...opts });

test("cost-line: the total, each task and the final check in one line, in each language", () => {
  for (const [lang, w] of Object.entries(WORDS)) {
    const line = lineOf(bodyOf(lang, { cost: COST }).body);
    for (const has of ["$17.52", "T-1 $14.02", "T-2 $1.00", `${w.final} $2.50`]) assert.ok(line.includes(has), `${lang}: ${has} in ${line}`);
    assert.doesNotMatch(line, /T-3/, "a task with no known amount is not named");
    for (const is of [w.estimate, w.left, w.unsure]) assert.match(line, is, lang);
    assert.doesNotMatch(lineOf(bodyOf(lang, { cost: { a: COST.a } }).body), w.unsure, "nothing is unknown");
  }
});

test("cost-line: no line without an amount, and the old sum of a task is never shown", () => {
  assert.ok(lineOf(bodyOf("en", { cost: COST }).body));
  for (const cost of [undefined, {}, { e: COST.e }]) {
    const { body } = bodyOf("en", { cost });
    assert.doesNotMatch(body, AMOUNT);
    assert.doesNotMatch(body, /estimate/i);
  }
});

test("no-public-amount: a public issue says where the amounts are, and has none", () => {
  for (const [lang, w] of Object.entries(WORDS)) {
    const { title, body } = bodyOf(lang, { cost: COST }, { publicRepo: true });
    assert.doesNotMatch(`${title}\n${body}`, AMOUNT, lang);
    lineOf(body, w.here);
    assert.match(lineOf(bodyOf(lang, { cost: COST }, { publicRepo: false }).body), /T-1 \$14\.02/);
  }
});

test("no-public-amount: only a repository that GitHub calls private gets the amounts in its issue", async () => {
  await Promise.all(["PRIVATE", "PUBLIC", "INTERNAL", undefined].map(async (visibility) => {
    const p = project("cost=7", visibility);
    await start(p);
    assert.match(lineOf(p.report()), AMOUNT);
    if (visibility === "PRIVATE") assert.match(lineOf(p.issue().split("\n# ").at(-1)), AMOUNT);
    else {
      assert.doesNotMatch(p.issue(), AMOUNT, `${visibility}`);
      assert.match(p.issue(), WORDS.en.here);
    }
  }));
});
