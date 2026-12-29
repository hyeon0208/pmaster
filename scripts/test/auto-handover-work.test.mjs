// auto-handover-work (T-214): work handed over in words goes on from the branch at hand, starts also when the person's
// folder has uncommitted files, and waits behind autonomous work that is already going. Real runs from the hook to the
// merge, started by the project's own scripts/pmx-auto in temp repositories, with a fake gh and claude.
import { testInTwo as test } from "./side-by-side.mjs";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { approvalOf, onPrompt, statusText } from "../lib/auto/hook.mjs";
import * as runner from "../lib/auto/main.mjs";
import { waiting, wait } from "../lib/auto/queue.mjs";
import { paths, pendingStart, pidAlive, readJson, stateDir, writeJson } from "../lib/auto/state.mjs";
import { textOf } from "../lib/auto/text.mjs";
import { watch } from "../lib/auto/watch.mjs";
import { tempDir } from "./temp-dir.mjs";

const REPO = path.join(import.meta.dirname, "..", "..");
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") || k.startsWith("CLAUDE")) delete process.env[k];

const bin = tempDir("ahw-bin-");
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
const check = (name) => JSON.stringify({ name, status: "completed", conclusion: "success", details_url: "https://github.com/o/r/actions/runs/1/job/55" });
// $FAKE is the project's own folder of what the fakes read and write.
exe(path.join(bin, "gh"), `#!/bin/bash
for last; do :; done
case "$*" in
  "auth status") echo "scopes: workflow" ;;
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view --json visibility"*) echo PRIVATE ;;
  "repo view"*) echo '{"nameWithOwner":"o/r","defaultBranchRef":{"name":"main"}}' ;;
  "issue create"*) echo https://example.com/o/r/issues/9 ;;
  *deployments*|*environments*) echo 0 ;;
  *protection*|*rulesets*|*"/rules/"*) exit 1 ;;
  *check-runs*) echo '${check("Verify")}'; echo '${check("Verify (base checks)")}' ;;
  "pr create"*) echo "$6" >> "$FAKE/prs"; echo "https://example.com/o/r/pull/$(grep -c . "$FAKE/prs")" ;;
  "pr merge"*) # one squashed commit, as GitHub makes it
    export GIT_DIR="$FAKE/o.git" GIT_AUTHOR_NAME=g GIT_AUTHOR_EMAIL=g@g GIT_COMMITTER_NAME=g GIT_COMMITTER_EMAIL=g@g
    git merge-base --is-ancestor main "$last" && squashed=$(git commit-tree "$last^{tree}" -p main -m "squashed $3") && git update-ref refs/heads/main "$squashed" && echo "$squashed" > "$FAKE/merged-$3" ;;
  "pr view"*) if [ -f "$FAKE/merged-$3" ]; then echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE/merged-$3")\\"}}"; else echo '{"state":"OPEN"}'; fi ;;
esac
exit 0
`);
const says = (o) => JSON.stringify({ type: "result", subtype: "success", is_error: false, session_id: "s", result: "", ...o });
// A leader keeps what it was told and how its branch was, then runs $FAKE/leader-<task>, or else does some work.
exe(path.join(bin, "claude"), `#!/bin/bash
if [ "$PMX_AUTO_ROLE" != leader ]; then
  cat > /dev/null
  echo '${says({ structured_output: { findings: [], resolved: [] } })}'
  exit
fi
id=$(basename "$PWD")
cat >> "$FAKE/told-$id"
[ -f "$FAKE/log-$id" ] || git log --format=%s origin/main..HEAD > "$FAKE/log-$id"
git merge-base --is-ancestor origin/main HEAD && echo yes >> "$FAKE/on-main-$id"
hold() { touch "$FAKE/at-work-$id"; while [ -d "$FAKE" ] && [ ! -f "$FAKE/go-$id" ]; do sleep 0.05; done; }
work() {
  mkdir -p "product/features/$id"
  [ -n "$(git diff --name-only origin/main HEAD -- product/features)" ] || echo '{"feature":"f","items":[{"id":"a","description":"d","verify":"true"}]}' > "product/features/$id/acceptance.json"
  for i in 1 2 3 4 5 6 7 8 9 10 11; do echo "$id $i"; done >> "$id.js"
  git add -A; git commit -qm "leader works on $id"
}
answer=DONE
if [ -f "$FAKE/leader-$id" ]; then . "$FAKE/leader-$id" >&2; else work; fi
echo '${says({ result: "SAYS" })}' | sed "s/SAYS/$answer/"
`);
exe(path.join(bin, "pmset"), "#!/bin/sh\necho AC Power\n");
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");
// The runner tells the person after its last look at main: $FAKE/on-notice is what happens right then, once.
exe(path.join(bin, "osascript"), `#!/bin/bash
echo "$*" >> "$FAKE/notices"
if [ -f "$FAKE/on-notice" ]; then mv "$FAKE/on-notice" "$FAKE/noticed"; . "$FAKE/noticed"; fi
`);
Object.assign(process.env, { PMX_AUTO_HOME: tempDir("ahw-home-"), PMX_AUTO_WORK: tempDir("ahw-work-"), PMX_AUTO_POLL_MS: "20", PMX_AUTO_NOTIFY: "1", PATH: `${bin}${path.delimiter}${process.env.PATH}` });
// The runner believes it is on macOS, so what it tells the person is seen on every platform (CI is Linux).
const mac = path.join(bin, "mac.mjs");
writeFileSync(mac, `import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
Object.defineProperty(process, "platform", { value: "darwin" });
const { existsSync } = fs;
fs.existsSync = (file) => file === "/usr/bin/caffeinate" || existsSync(file);
syncBuiltinESMExports();
`);
const WINDOW = { CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
const T = textOf("ko");
const WORDS = "나머지 작업들은 자율작업으로 진행해줘";

const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trimEnd();
};
const TITLES = ["Login", "Cart", "Order", "Coupon"];
const TASKS_MD = ["## Planned", ...TITLES.map((title, i) => `- [ ] T-${i + 1} [backend] ${title} -> files: T-${i + 1}.js -> verify: x`), "## Completed", ""].join("\n");
const task = (n, more = {}) => ({ id: `T-${n}`, title: TITLES[n - 1], why: `why T-${n}`, ...more });
const ACCEPTANCE = "product/features/login/acceptance.json";
const PROGRESS = "product/features/login/progress.md";
const APPROVED = "- 2026-12-27 approved: intent and acceptance (1 items) by a person\n";
const criteria = (description) => `${JSON.stringify({ feature: "login", items: [{ id: "a", description, verify: "true" }] }, null, 2)}\n`;

// The runners outlive the test that started them: one that failed leaves none behind.
const started = new Set();
process.on("exit", () => {
  for (const pid of started) if (pidAlive(pid)) process.kill(pid, "SIGKILL");
});

function project() {
  const fake = tempDir("ahw-");
  const origin = path.join(fake, "o.git");
  const dir = path.join(fake, "project");
  gitIn(fake)("init", "-q", "--bare", "-b", "main", origin);
  const clone = (to) => {
    gitIn(fake)("clone", "-q", origin, to);
    const g = gitIn(to);
    for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
    return g;
  };
  const g = clone(dir);
  g("checkout", "-q", "-B", "main");
  const put = (file, text) => {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  };
  cpSync(path.join(REPO, "scripts", "lib"), path.join(dir, "scripts", "lib"), { recursive: true });
  for (const f of ["pmx-auto", "check-secrets"]) cpSync(path.join(REPO, "scripts", f), path.join(dir, "scripts", f));
  // Every runner of the project says where it lies.
  const main = path.join(dir, "scripts", "lib", "auto", "main.mjs");
  writeFileSync(main, `${readFileSync(main, "utf8")}\n;(await import("node:fs")).appendFileSync(process.env.FAKE + "/ran", import.meta.url + "\\n");\n`);
  exe(path.join(dir, "scripts", "verify"), '#!/bin/bash\necho "verify: VERIFIED"\n');
  for (const f of ["audit-run", "worktree-deps"]) exe(path.join(dir, "scripts", f), "#!/bin/bash\nexit 0\n");
  put("workflow.config.json", JSON.stringify({ docsLanguage: "ko", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } }));
  put(".gitignore", ".pmaster/\n");
  put(".github/workflows/ci.yml", "jobs:\n  a:\n    name: Verify (base checks)\n");
  put("TASKS.md", TASKS_MD);
  put("shared.js", "a\nb\nc\n");
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  const state = stateDir(dir);
  const p = paths(state);
  const env = { ...process.env, FAKE: fake, STOP_FILE: p.stop, NODE_OPTIONS: `--import=${mac}` };
  const talk = path.join(fake, "talk.jsonl");
  const list = path.join(fake, "tasks.json");
  let said = 60; // minutes ago; every sentence has a time of its own
  const t = {
    dir, fake, state, p, g, put, env,
    read: (name) => (existsSync(path.join(fake, name)) ? readFileSync(path.join(fake, name), "utf8") : ""),
    flag: (name) => writeFileSync(path.join(fake, name), ""),
    leader: (id, text) => writeFileSync(path.join(fake, `leader-${id}`), `${text}\n`),
    run: () => readJson(p.run),
    status: () => statusText(state, "ko"),
    // Whether origin has a commit, on any branch, that has this text.
    onOrigin: (text) => gitIn(origin)("log", "--all", "--format=%s", `-S${text}`) !== "",
    onMain: (file) => spawnSync("git", ["--git-dir", origin, "show", `main:${file}`], { encoding: "utf8" }).stdout,
    // Bash that runs when the first run has ended and looked at main for the last time, before the turn of what waits.
    afterRun: (text) => writeFileSync(path.join(fake, "on-notice"), `${text}\n`),
    mainMovesAfterRun(files) {
      const changed = path.join(fake, "changed");
      for (const [file, text] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(changed, file)), { recursive: true });
        writeFileSync(path.join(changed, file), text);
      }
      t.afterRun('git clone -q "$FAKE/o.git" "$FAKE/after" && cp -R "$FAKE/changed/." "$FAKE/after/" && cd "$FAKE/after" && git add -A && git -c user.name=t -c user.email=t@t -c commit.gpgsign=false commit -qm "main moved" && git push -q origin HEAD:refs/heads/main');
    },
    // Somebody else merges to main; this computer has not fetched it.
    mainMoves(files) {
      const other = path.join(fake, `other-${readdirSync(fake).length}`);
      const og = clone(other);
      for (const [file, text] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(other, file)), { recursive: true });
        writeFileSync(path.join(other, file), text);
      }
      og("add", "-A");
      og("commit", "-qm", "main moved");
      og("push", "-q", "origin", "HEAD:refs/heads/main");
    },
    // A person takes back the first merge of autonomous work on main.
    mainTakesBack() {
      const og = clone(path.join(fake, "taken-back"));
      og("revert", "--no-edit", t.read("merged-1").trim());
      og("push", "-q", "origin", "HEAD:refs/heads/main");
    },
    // The person's folder goes to a new branch with these commits.
    branch(name, commits, from = "origin/main") {
      g("checkout", "-q", "--no-track", "-b", name, from);
      for (const [message, files] of commits) {
        for (const [file, text] of Object.entries(files)) put(file, text);
        g("add", "-A");
        g("commit", "-qm", message);
      }
    },
    // A person says it in the window, the AI writes the list and calls the command, as the hook and the command see it.
    async handOver(tasks, before = "T-1, T-2, T-3, T-4 를 하자", words = WORDS) {
      const line = (text) => JSON.stringify({ parentUuid: null, isSidechain: false, uuid: `u${said}`, timestamp: new Date(Date.now() - said-- * 60_000).toISOString(), entrypoint: "cli", sessionId: "s1", type: "user", message: { role: "user", content: text }, origin: { kind: "human" }, promptSource: "typed" });
      writeFileSync(talk, `${line(before)}\n${line(words)}\n`);
      writeFileSync(list, JSON.stringify({ tasks, parallel: 1 }));
      const hook = spawnSync(process.execPath, [path.join(REPO, "scripts", "lib", "guard.mjs")], {
        cwd: dir, encoding: "utf8", env: { ...env, ...WINDOW, CLAUDE_PROJECT_DIR: dir },
        input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: `scripts/pmx-auto handover --tasks ${list}` }, session_id: "s1", transcript_path: talk, cwd: dir, permission_mode: "default" }),
      });
      assert.equal(hook.status, 0, hook.stderr);
      const r = await t.command("handover", "--tasks", list);
      if (existsSync(p.start)) started.add(readJson(p.start).pid);
      return r;
    },
    async handsOver(tasks, before, words) {
      const r = await t.handOver(tasks, before, words);
      assert.equal(r.code, 0, r.all);
      return r.all;
    },
    // A person types /pmx-auto and picks [start] on the screen that prepare made of this list.
    async starts(tasks) {
      writeFileSync(list, JSON.stringify({ tasks, parallel: 1 }));
      writeJson(p.pending, { promptId: "p1", sessionId: "s1", words: "T-1, T-2", at: new Date().toISOString() });
      const r = await t.command("prepare", "--tasks", list);
      assert.equal(r.code, 0, r.all);
      writeJson(p.approval, approvalOf(readJson(p.pending)));
      const child = spawn(process.execPath, [path.join(dir, "scripts", "lib", "auto", "main.mjs"), "run", "--root", dir], { cwd: dir, env: { ...env, PMX_AUTO_RUNNER: "1" }, stdio: ["ignore", openSync(path.join(state, "runner.log"), "a"), "ignore"] });
      started.add(child.pid);
      writeJson(p.start, { pid: child.pid, at: new Date().toISOString() });
    },
    command: (...args) => new Promise((resolve) => {
      const child = spawn(path.join(dir, "scripts", "pmx-auto"), args, { cwd: dir, env });
      let all = "";
      for (const s of [child.stdout, child.stderr]) s.on("data", (d) => (all += d));
      child.on("close", (code) => resolve({ code, all }));
    }),
    log: () => (existsSync(path.join(state, "runner.log")) ? readFileSync(path.join(state, "runner.log"), "utf8") : ""),
    async until(what, is) {
      for (const end = Date.now() + 240_000; !is(); await sleep(30)) assert.ok(Date.now() < end, `never: ${what}\n${t.log().slice(-3000)}`);
    },
    atWork: (id) => t.until(`${id} at work`, () => existsSync(path.join(fake, `at-work-${id}`))),
    // The runner's process also does what waits behind the run, so its end is the end of all.
    async ended() {
      await t.until("the runner ends", () => !pidAlive(readJson(p.start)?.pid));
      return t.run();
    },
    runs: () => t.log().split("\n").filter((l) => l.includes('"event":"start"')).length,
    is(want) {
      assert.deepEqual(Object.fromEntries((t.run()?.tasks ?? []).map((x) => [x.id, x.status])), want, t.log().slice(-3000));
    },
    nothingStarted() {
      assert.equal(readJson(p.approval), null, "an approval");
      assert.ok(!existsSync(p.start), "a runner");
    },
  };
  return t;
}

test("carry-branch: a task goes on from its branch, brought onto the newest main, with the approved plan and criteria as they are", async () => {
  const t = project();
  // A person approved a better version of the criteria than the one that was committed first.
  t.branch("feat/login", [
    ["plan the login", { [ACCEPTANCE]: criteria("first idea"), "login.test.js": "red\n" }],
    ["approve the login", { [ACCEPTANCE]: criteria("as approved"), [PROGRESS]: `# login progress\n\n- 2026-12-27 task: T-1\n${APPROVED}` }],
    ["half of the login", { "login.js": "half\n" }],
  ]);
  const tip = t.g("rev-parse", "feat/login");
  t.put("login.js", "not committed\n");
  t.mainMoves({ "news.js": "news\n" });
  t.leader("T-1", `git show HEAD:${PROGRESS} > "$FAKE/progress"; work`);

  const shown = await t.handsOver([task(1, { from: "feat/login" })]);
  assert.match(shown, /feat\/login/, "the person sees which branch goes on");
  const run = await t.ended();

  t.is({ "T-1": "merged" });
  assert.deepEqual(t.read("log-T-1").trim().split("\n"), ["half of the login", "approve the login", "plan the login"], "every commit, on the newest main");
  assert.match(t.read("on-main-T-1"), /^yes/);
  assert.equal(t.onMain("login.js"), "half\n");
  assert.equal(t.onMain("news.js"), "news\n");
  assert.equal(t.onMain(ACCEPTANCE), criteria("as approved"));
  assert.equal(run.tasks[0].acceptanceApproved[ACCEPTANCE].items[0].description, "as approved", "the merge gate goes by them too");
  assert.ok(t.read("progress").includes(APPROVED), "the person's approval line");
  assert.match(t.read("told-T-1"), /feat\/login/);
  assert.match(t.read("told-T-1"), /do not plan again/i);
  // The person's branch and folder are as they were.
  assert.equal(t.g("rev-parse", "feat/login"), tip);
  assert.equal(t.g("rev-parse", "--abbrev-ref", "HEAD"), "feat/login");
  assert.equal(t.g("status", "--porcelain"), " M login.js");
  assert.equal(readFileSync(path.join(t.dir, "login.js"), "utf8"), "not committed\n");
});

test("carry-branch: a conflict with main is solved by the leader of that task", async () => {
  const t = project();
  t.branch("feat/login", [["change the shared file", { "shared.js": "a\nmine\nc\n", [ACCEPTANCE]: criteria("as approved") }]]);
  t.g("checkout", "-q", "main"); // git moves a branch of commits it rebases, when nobody has it checked out and this is set
  t.g("config", "rebase.updateRefs", "true");
  const tip = t.g("rev-parse", "feat/login");
  t.mainMoves({ "shared.js": "a\ntheirs\nc\n" });
  t.leader("T-1", 'git rebase origin/main || { printf "a\\ntheirs and mine\\nc\\n" > shared.js; git add shared.js; GIT_EDITOR=true git rebase --continue; }; work');
  await t.handsOver([task(1, { from: "feat/login" })]);
  await t.ended();
  t.is({ "T-1": "merged" });
  assert.match(t.read("told-T-1"), /git rebase/);
  assert.equal(t.onMain("shared.js"), "a\ntheirs and mine\nc\n");
  assert.equal(t.g("rev-parse", "feat/login"), tip);
});

test("carry-branch: what only a merge commit of the branch changed is not lost without a word", async () => {
  const t = project();
  t.branch("feat/login", [["the login", { "login.js": "login\n", [ACCEPTANCE]: criteria("as approved") }]]);
  t.mainMoves({ "news.js": "news\n" });
  t.g("fetch", "-q", "origin");
  t.g("merge", "-q", "--no-commit", "--no-ff", "origin/main");
  t.put("login.js", "login that works with the news\n");
  t.g("add", "-A");
  t.g("commit", "-qm", "merge main");
  t.mainMoves({ "more.js": "more\n" });
  t.leader("T-1", `git show ${t.g("rev-parse", "HEAD")}:login.js > login.js; work`);
  await t.handsOver([task(1, { from: "feat/login" })]);
  await t.ended();
  t.is({ "T-1": "merged" });
  assert.match(t.read("told-T-1"), /merge commit[^\n]*login\.js/i);
});

test("carry-branch: a branch that is not there, or that two tasks name, is refused before anything starts", async () => {
  const t = project();
  t.branch("feat/login", [["one", { "login.js": "login\n" }], ["two", { "login.js": "more\n" }]]);
  for (const [name, tasks, why] of [
    ["not there", [task(1, { from: "feat/nothing" })], /T-1.*feat\/nothing/],
    ["a commit and no branch", [task(1, { from: "feat/login~1" })], /T-1.*feat\/login~1/],
    ["two tasks", [task(1, { from: "feat/login" }), task(2, { from: "feat/login" })], /T-1.*T-2.*feat\/login/],
  ]) {
    const r = await t.handOver(tasks);
    assert.notEqual(r.code, 0, name);
    assert.match(r.all, why, name);
    t.nothingStarted();
  }
});

test("carry-branch: a task whose branch holds the commits of another one is not merged without that one", async () => {
  const t = project();
  t.branch("feat/login", [["the login", { "login.js": "login\n" }]]);
  t.branch("feat/cart", [["the cart", { "cart.js": "cart\n" }]], "feat/login");
  t.leader("T-1", "answer='BLOCKED: x'");
  await t.handsOver([task(1, { from: "feat/login" }), task(2, { from: "feat/cart" })]);
  await t.ended();
  t.is({ "T-1": "held", "T-2": "skipped" });
  assert.equal(t.read("told-T-2"), "");
  // The report of a public repository has this reason, and the name of a branch that nobody pushed may tell too much.
  const { heldReason } = t.run().tasks[1];
  assert.match(heldReason, /T-1/);
  assert.doesNotMatch(heldReason, /feat\//);
});

test("carry-branch: a branch built on another one brings only its own commits, once that one is merged", async () => {
  const t = project();
  t.branch("feat/login", [["the login", { "login.js": "login\n" }], ["a better login", { "login.js": "better login\n" }]]);
  t.branch("feat/cart", [["the cart", { "cart.js": "cart\n" }]], "feat/login");
  t.g("checkout", "-q", "main");
  t.g("config", "rebase.updateRefs", "true"); // git would move both branches with their commits
  const tips = () => t.g("rev-parse", "feat/login", "feat/cart");
  const before = tips();
  t.mainMoves({ "news.js": "news\n" });
  await t.handsOver([task(1, { from: "feat/login" }), task(2, { from: "feat/cart" })]);
  await t.ended();
  t.is({ "T-1": "merged", "T-2": "merged" });
  assert.equal(t.read("log-T-2").trim(), "the cart");
  assert.doesNotMatch(t.read("told-T-2"), /conflicts/);
  assert.equal(t.onMain("login.js"), "better login\n");
  assert.equal(t.onMain("cart.js"), "cart\n");
  assert.equal(tips(), before);
});

test("carry-branch: a secret in the history of the branch never leaves this computer", async () => {
  const t = project();
  const token = `ghp_${"x7Kq9Lm2Np4Rs6Tv"}${"8Wy0Zb1Cd3Ef5Gh7Jk9M"}`;
  t.branch("feat/login", [["the login", { "login.js": `const key = "${token}";\n` }], ["without the key", { "login.js": "login\n" }]]);
  await t.handsOver([task(1, { from: "feat/login" }), task(2)]);
  await t.ended();
  t.is({ "T-1": "held", "T-2": "merged" });
  assert.equal(t.run().tasks[0].heldReason, T.runner.secretScan);
  assert.ok(!t.onOrigin(token));
  assert.ok(!t.log().includes(token));
  assert.equal(t.read("told-T-1"), "", "no leader works for nothing");
});

test("carry-branch: a secret that only a merge commit of the branch held is never pushed", async () => {
  const t = project();
  const token = `ghp_${"x7Kq9Lm2Np4Rs6Tv"}${"8Wy0Zb1Cd3Ef5Gh7Jk9M"}`;
  t.branch("feat/login", [["the login", { "login.js": "login\n" }]]);
  t.mainMoves({ "news.js": "news\n" });
  t.g("fetch", "-q", "origin");
  t.g("merge", "-q", "--no-commit", "--no-ff", "origin/main");
  t.put("login.js", `const key = "${token}";\n`);
  t.g("add", "-A");
  t.g("commit", "-qm", "merge main");
  t.put("login.js", "login\n");
  t.g("commit", "-qam", "without the key");
  await t.handsOver([task(1, { from: "feat/login" })]);
  await t.ended();
  t.is({ "T-1": "held" });
  assert.equal(t.run().tasks[0].heldReason, T.runner.secretScan);
  assert.ok(!t.onOrigin(token));
});

test("carry-branch: a scan that cannot run is not told as a secret, and without the scanner nothing starts", async () => {
  const t = project();
  t.branch("feat/login", [["the login", { "login.js": "login\n" }]]);
  t.env.PATH = `${path.join(t.fake, "bin")}${path.delimiter}${t.env.PATH}`;
  const scanner = (text) => exe(path.join(t.fake, "bin", "gitleaks"), `#!/bin/bash\n${text}\n`);
  scanner("exit 127");
  const r = await t.handOver([task(1, { from: "feat/login" })]);
  assert.notEqual(r.code, 0);
  assert.ok(r.all.includes(T.check.gitleaks[0]), r.all);
  t.nothingStarted();
  scanner('[ "$1" = version ] || { echo "no such option"; exit 1; }');
  await t.handsOver([task(1, { from: "feat/login" }), task(2)]);
  await t.ended();
  t.is({ "T-1": "held", "T-2": "held" });
  assert.equal(t.run().tasks[0].heldReason, T.runner.scanFailed);
  assert.match(readFileSync(path.join(t.p.runDir(t.run().id), "log.jsonl"), "utf8"), /no such option/, "why, for later");
});

// verify-needs-base (T-082): the runner pushes without git hooks, and these projects have none for the leader's commits either.
const SECRET = `ghp_${"x7Kq9Lm2Np4Rs6Tv"}${"8Wy0Zb1Cd3Ef5Gh7Jk9M"}`;
const leaks = `echo 'const key = "${SECRET}";' > key.js; git add key.js; git commit -qm 'the key'`;

test("leader-commits-scanned: a secret in one commit of a leader never leaves this computer, and other work is merged", async () => {
  const t = project();
  t.leader("T-1", `${leaks}; git rm -q key.js; work`);
  await t.handsOver([task(1), task(2)]);
  await t.ended();
  t.is({ "T-1": "held", "T-2": "merged" });
  assert.ok(!t.onOrigin(SECRET));
  assert.ok(!t.log().includes(SECRET));
  assert.equal(t.run().tasks[0].heldReason, T.runner.leaderSecret);
});

// Each on its own, and each does let the secret through where it is heard: the scan of the leader's own folder.
const HEARD = "scripts/check-secrets range origin/main..HEAD > /dev/null 2>&1; echo $? >> $FAKE/own-scan";
for (const [what, commits] of [
  [".gitleaksignore", `${leaks}; echo "$(git rev-parse HEAD):key.js:github-pat:1" > .gitleaksignore`],
  [".gitleaks.toml", `${leaks}; printf '[extend]\\nuseDefault = true\\n[allowlist]\\npaths = ["key.js"]\\n' > .gitleaks.toml`],
  ["a comment beside it", `echo 'const key = "${SECRET}"; // gitleaks:allow' > key.js; git add key.js; git commit -qm 'the key'`],
]) {
  test(`leader-commits-scanned: the rules of main count, not an exception that the task wrote itself: ${what}`, async () => {
    const t = project();
    t.leader("T-1", `${commits}; ${HEARD}; work`);
    await t.handsOver([task(1)]);
    await t.ended();
    assert.equal(t.read("own-scan").split("\n")[0], "0", "the exception is one that works");
    t.is({ "T-1": "held" });
    assert.ok(!t.onOrigin(SECRET));
    assert.equal(t.run().tasks[0].heldReason, T.runner.leaderSecret);
  });
}

test("leader-commits-scanned: a comment in a branch that a person handed over is no exception either", async () => {
  const t = project();
  t.branch("feat/login", [["the login", { "login.js": `const key = "${SECRET}"; // gitleaks:allow\n` }]]);
  await t.handsOver([task(1, { from: "feat/login" })]);
  await t.ended();
  t.is({ "T-1": "held" });
  assert.ok(!t.onOrigin(SECRET));
  assert.equal(t.run().tasks[0].heldReason, T.runner.secretScan);
});

test("leader-commits-scanned: the leader is told beforehand that an exception on its branch does not count", () => {
  const text = runner.leaderPrompt({ id: "T-1", title: "Login" }, { words: "w", reviewers: "1", lang: "en" }, "auto/x");
  assert.match(text, /scans every commit for secrets with the rules of main.*An exception on this branch does not count.*BLOCKED/);
});

test("leader-commits-scanned: a scan that cannot run is not told as a secret, and without the scanner nothing starts", async () => {
  const t = project();
  t.env.PATH = `${path.join(t.fake, "bin")}${path.delimiter}${t.env.PATH}`;
  const scanner = (text) => exe(path.join(t.fake, "bin", "gitleaks"), `#!/bin/bash\n${text}\n`);
  scanner("exit 127");
  const r = await t.handOver([task(1)]);
  assert.notEqual(r.code, 0, r.all);
  assert.ok(r.all.includes(T.check.gitleaks[0]), r.all);
  t.nothingStarted();
  scanner('[ "$1" = version ] || { echo "no such option"; exit 1; }');
  await t.handsOver([task(1)]);
  await t.ended();
  t.is({ "T-1": "held" });
  assert.equal(t.run().tasks[0].heldReason, T.runner.leaderScanFailed);
});

test("carry-branch: what only a person may change does not count when main has the same by now", async () => {
  const t = project();
  const workflow = { ".github/workflows/more.yml": "on: push\n" };
  t.branch("feat/login", [["a workflow", workflow], ["the login", { "login.js": "login\n" }]]);
  t.mainMoves(workflow);
  await t.handsOver([task(1, { from: "feat/login" })]);
  await t.ended();
  t.is({ "T-1": "merged" });
  assert.equal(t.onMain("login.js"), "login\n");
});

test("carry-branch: a branch that changes what only a person may change is left out, and so is what is built on it", async () => {
  const t = project();
  t.branch("feat/ci", [["a workflow", { ".github/workflows/more.yml": "on: push\n" }]]);
  t.branch("feat/on-ci", [["more", { "more.js": "more\n" }]], "feat/ci");
  for (const [name, file, text] of [["feat/config", "workflow.config.json", "{}"], ["feat/hooks", ".claude/settings.json", '{"hooks":{}}']]) t.branch(name, [["settings", { [file]: text }]]);
  t.g("checkout", "-q", "--no-track", "-b", "feat/link", "origin/main");
  t.put("elsewhere/settings.json", '{"hooks":{}}');
  symlinkSync("elsewhere", path.join(t.dir, ".claude"));
  t.g("add", "-A");
  t.g("commit", "-qm", "settings behind a link");
  const none = await t.handOver([task(1, { from: "feat/config" }), task(2, { from: "feat/hooks" }), task(3, { from: "feat/link" })]);
  assert.notEqual(none.code, 0);
  t.nothingStarted();
  t.g("checkout", "-q", "main");
  const shown = await t.handsOver([task(1, { from: "feat/ci" }), task(2, { from: "feat/on-ci" }), task(3)]);
  assert.ok(shown.includes(T.start.leftOutWhy.personOnly()), shown);
  const run = await t.ended();
  t.is({ "T-3": "merged" });
  assert.deepEqual(run.leftOut.map((x) => x.id), ["T-1", "T-2"]);
  assert.ok(!t.onOrigin("on: push"));
});

test("carry-branch: what only a person may change is not pushed either when it changes after the handover", async () => {
  const t = project();
  t.branch("feat/login", [["the login", { "login.js": "login\n" }]]);
  t.leader("T-1", "mkdir -p .github/workflows; echo 'on: push' > .github/workflows/more.yml; work");
  await t.handsOver([task(1, { from: "feat/login" })]);
  await t.ended();
  t.is({ "T-1": "held" });
  assert.match(t.run().tasks[0].heldReason, /\.github\/workflows\/more\.yml/);
  assert.ok(!t.onOrigin("on: push"));
});

const PLAN = "product/features/login/intent.md";
const plan = (confirmed, text = "") => `# Login${text}\n\n<!-- pmx:hard-decisions -->\n## Hard to undo\n\n- drop the table: ${confirmed ? "확인: 2026-12-27" : "확인: 아직"}\n`;
for (const [name, onMain, onBranch, later, starts] of [
  ["that the branch confirmed is no reason to wait", plan(false), plan(true), null, true],
  ["that main got after the branch began still waits for a person", plan(true), plan(true, " again"), plan(false), false],
  ["whose plan the branch deleted still waits for a person", plan(false), null, null, false],
]) {
  test(`carry-branch: a decision ${name}`, async () => {
    const t = project();
    t.g("checkout", "-q", "main");
    t.put("TASKS.md", TASKS_MD.replaceAll("-> verify", "-> feature: login -> verify"));
    t.put(PLAN, onMain);
    t.g("add", "-A");
    t.g("commit", "-qm", "the plan");
    t.g("push", "-q", "origin", "HEAD:refs/heads/main");
    t.g("fetch", "-q", "origin");
    if (onBranch) t.branch("feat/login", [["the plan", { [PLAN]: onBranch, [ACCEPTANCE]: criteria("as approved") }]]);
    else {
      t.branch("feat/login", [["the login", { "login.js": "login\n" }]]);
      t.g("rm", "-q", PLAN);
      t.g("commit", "-qm", "no plan");
    }
    t.g("checkout", "-q", "main");
    if (later) t.mainMoves({ [PLAN]: later });
    // The second task has the same feature and begins at main, where the branch's word does not count.
    const r = await t.handOver([task(1, { from: "feat/login" }), task(2)]);
    if (!starts) return assert.notEqual(r.code, 0), t.nothingStarted();
    assert.equal(r.code, 0, r.all);
    const run = await t.ended();
    t.is({ "T-1": "merged" });
    assert.deepEqual(run.leftOut.map((x) => x.id), ["T-2"]);
  });
}

test("carry-branch: the skill commits only its own changes, and leaves out a task it cannot bring to a clean point", () => {
  const skill = readFileSync(path.join(REPO, ".claude", "skills", "pmx-auto", "SKILL.md"), "utf8");
  const section = skill.split("## Handing over in words")[1].split("\n## ")[0];
  assert.match(section, /commit only what you changed/i);
  assert.match(section, /"from"/);
  assert.match(section, /git\.autoCommit[^\n]*false[^\n]*leave[^\n]*out/i);
  assert.match(section, /same file[^\n]*(someone|somebody) else[^\n]*leave[^\n]*out/i);
});

test("carry-clean: a folder with uncommitted files starts, they stay as they are, and main's own tools judge", async () => {
  const t = project();
  // The branch at hand loosens the checks, and more of that is not committed.
  t.branch("feat/tools", [["loosen the checks", { "scripts/verify": "#!/bin/bash\necho loosened\n", "scripts/only-here": "x\n", ".claude/settings.json": '{"hooks":{}}\n' }]]);
  const gate = "scripts/lib/auto/gate.mjs";
  t.put(gate, `${readFileSync(path.join(t.dir, gate), "utf8")}\n// loosened\n`);
  t.put("mine.txt", "mine\n");
  const status = t.g("status", "--porcelain");
  t.mainMoves({ "scripts/audit-run": "#!/bin/bash\n# newer\nexit 0\n" });
  t.leader("T-1", "hold; work");

  const shown = await t.handsOver([task(1)]);
  assert.match(shown, /커밋하지 않은/);
  assert.match(shown, /맡겨지지 않/);
  await t.atWork("T-1");
  const frozen = t.run().frozenDir;
  for (const f of t.g("ls-tree", "-r", "--name-only", "origin/main", "--", "scripts").split("\n")) assert.equal(readFileSync(path.join(frozen, f), "utf8").trimEnd(), t.g("show", `origin/main:${f}`), f);
  assert.match(readFileSync(path.join(frozen, "scripts", "audit-run"), "utf8"), /newer/, "main as origin has it now");
  assert.ok(!existsSync(path.join(frozen, "scripts", "only-here")));
  assert.ok(!existsSync(path.join(frozen, "settings.json")), "main has no hooks, whatever the folder says");
  assert.match(t.read("ran"), /\/frozen\/scripts\/lib\/auto\/main\.mjs$/m, "the merge gate is that of main too");
  t.flag("go-T-1");
  await t.ended();
  t.is({ "T-1": "merged" });
  assert.equal(t.g("status", "--porcelain"), status);
  assert.equal(readFileSync(path.join(t.dir, "mine.txt"), "utf8"), "mine\n");
});

test("carry-clean: the check before a start names uncommitted files and has no ✗ for them", () => {
  const t = project();
  for (const lang of ["ko", "en", "zh"]) {
    t.put("workflow.config.json", JSON.stringify({ docsLanguage: lang, git: { autoMerge: true } })); // itself not committed
    const [name] = textOf(lang).check.clean;
    const item = runner.readiness(t.dir).find((i) => i.name === name);
    assert.equal(item.ok, null, lang);
    assert.ok(runner.readinessText([item], lang).startsWith(`? ${name} → `), lang);
  }
});

test("carry-clean: a folder cannot turn merging on when main has it off, and a main without the tools starts nothing", async () => {
  const off = project();
  const config = readFileSync(path.join(off.dir, "workflow.config.json"), "utf8");
  off.mainMoves({ "workflow.config.json": config.replace('"autoMerge":true', '"autoMerge":false') }); // not fetched here
  const r = await off.handOver([task(1)]);
  assert.notEqual(r.code, 0);
  assert.ok(r.all.includes(T.check.autoMerge[0]), r.all);
  off.nothingStarted();

  const bare = project();
  bare.g("rm", "-rq", "--cached", "scripts");
  bare.g("commit", "-qm", "no tools on main");
  bare.g("push", "-q", "origin", "HEAD:refs/heads/main");
  const none = await bare.handOver([task(1)]);
  assert.notEqual(none.code, 0);
  assert.match(none.all, /scripts\//);
  assert.deepEqual(readdirSync(path.join(bare.state, "runs")), [], "nothing of it stays");

  const on = project();
  on.mainMoves({ "news.js": "news\n", "workflow.config.json": config });
  on.g("update-ref", "refs/remotes/origin/main", on.g("commit-tree", "HEAD^{tree}", "-m", "older"));
  assert.equal((await on.command("check")).all.split("\n").filter((l) => l.startsWith("✗") && l.includes(T.check.autoMerge[0])).length, 0);
  assert.equal(bare.read("told-T-1"), "");
});

test("queue-next: work handed over during a run waits, is shown, and starts when that run has ended", async () => {
  const t = project();
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1)]);
  await t.atWork("T-1");
  const first = t.run().id;
  const second = await t.handsOver([task(1), task(2)]); // the first one is at work already
  assert.match(second, /기다리는 중/);
  assert.match(second, /T-2 Cart/);
  await t.handsOver([task(3)]);
  assert.equal(t.run().id, first, "nothing else has started");
  assert.match(t.status(), /기다리는[\s\S]*T-2 Cart[\s\S]*T-3 Order/);
  const watched = t.command("watch", "--wait");
  t.flag("go-T-1");
  const end = await watched;
  assert.equal(end.code, 0, end.all);
  assert.ok(end.all.includes("https://example.com/o/r/issues/9"), `the end of the run that was watched: ${end.all}`);
  const run = await t.ended();
  assert.equal(t.runs(), 3, "one run after the other");
  t.is({ "T-3": "merged" });
  for (const id of ["T-1", "T-2", "T-3"]) assert.ok(t.onMain(`${id}.js`).includes(id), id);
  assert.equal(run.words, WORDS);
  assert.doesNotMatch(t.status(), /기다리는/);
});

test("queue-next: a run that ends with a held task is followed by the next, without what needed that task", async () => {
  const t = project();
  t.leader("T-1", "hold; answer='BLOCKED: x'");
  await t.handsOver([task(1)]);
  await t.atWork("T-1");
  await t.handsOver([task(2, { depends: ["T-1"], dependsWhy: "uses the login" }), task(3), task(4, { depends: ["T-2"], dependsWhy: "uses the cart" })]);
  t.flag("go-T-1");
  const run = await t.ended();
  t.is({ "T-3": "merged" });
  assert.deepEqual(run.leftOut.map((x) => x.id).sort(), ["T-2", "T-4"]);
});

test("queue-next: a held task that is handed over again comes with the task that needs it", async () => {
  const t = project();
  t.leader("T-1", `if [ -f "$FAKE/at-work-T-3" ]; then work; else answer='BLOCKED: x'; fi`);
  t.leader("T-3", "hold; work");
  await t.handsOver([task(1), task(3)]);
  await t.atWork("T-3");
  await t.handsOver([task(1), task(2, { depends: ["T-1"], dependsWhy: "uses the login" })]);
  t.flag("go-T-3");
  await t.ended();
  t.is({ "T-1": "merged", "T-2": "merged" });
});

test("queue-next: a branch built on one that the run before merged brings only its own commits", async () => {
  const t = project();
  t.branch("feat/login", [["the login", { "login.js": "login\n" }], ["a better login", { "login.js": "better login\n" }]]);
  t.branch("feat/cart", [["the cart", { "cart.js": "cart\n" }]], "feat/login");
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1, { from: "feat/login" })]);
  await t.atWork("T-1");
  await t.handsOver([task(2, { from: "feat/cart" })]);
  t.flag("go-T-1");
  await t.ended();
  t.is({ "T-2": "merged" });
  assert.equal(t.read("log-T-2").trim(), "the cart");
});

// A leader that keeps what main has of the cart when its branch does not fit any more.
const SOLVES_CART = "git rebase origin/main || { git checkout -q --ours cart.js; git add cart.js; GIT_EDITOR=true git rebase --continue || git rebase --skip; }; work";
const DONE_2 = `${TASKS_MD.replace(/^- \[ \] T-2 .*\n/m, "")}- [x] T-2 [backend] Cart -> files: T-2.js -> verify: x\n`;
const leftOut = (run) => Object.fromEntries(run.leftOut.map((x) => [x.id, x.why]));

test("queue-next: a task that main has finished by its turn is not done again, and what needed it starts", async () => {
  const t = project();
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1)]);
  await t.atWork("T-1");
  await t.handsOver([task(2), task(3, { depends: ["T-2"], dependsWhy: "uses the cart" })]);
  t.mainMovesAfterRun({ "TASKS.md": DONE_2 });
  t.flag("go-T-1");
  const run = await t.ended();
  t.is({ "T-3": "merged" });
  assert.equal(t.read("told-T-2"), "");
  assert.deepEqual(leftOut(run), { "T-2": T.start.leftOutWhy.done("Cart") });
});

test("queue-next: a number that main gave to another task by its turn is not started", async () => {
  const t = project();
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1)]);
  await t.atWork("T-1");
  await t.handsOver([{ id: "T-5", title: "Refund rules", why: "why T-5" }], "T-5 Refund rules 를 하자");
  t.mainMovesAfterRun({ "TASKS.md": TASKS_MD.replace("## Completed", "- [ ] T-5 [backend] Search -> files: T-5.js -> verify: x\n## Completed") });
  t.flag("go-T-1");
  await t.ended();
  assert.equal(t.read("told-T-5"), "");
  assert.ok(t.status().includes(T.start.leftOutWhy.other("Search")), t.status());
});

test("queue-next: a task whose title main changes while it waits is still that task", async () => {
  const t = project();
  const withRefund = (title) => TASKS_MD.replace("## Completed", `- [ ] T-5 [backend] ${title} -> files: T-5.js -> verify: x\n## Completed`);
  t.mainMoves({ "TASKS.md": withRefund("Refund") });
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1)]);
  await t.atWork("T-1");
  await t.handsOver([task(2), { id: "T-5", title: "Refund", why: "why T-5" }], "T-2 Cart, T-5 Refund 를 하자"); // the folder has only the first
  t.mainMovesAfterRun({ "TASKS.md": withRefund("Refund rules").replace("Cart", "Shopping cart") });
  t.flag("go-T-1");
  await t.ended();
  t.is({ "T-2": "merged", "T-5": "merged" });
});

// Main has finished another task under the number that this folder has for the cart.
const SEARCH_2 = DONE_2.replace("Cart", "Search page");

test("queue-next: a branch built on work that is not on main is not merged without it, whatever main has under its number", async () => {
  const t = project();
  t.branch("feat/cart", [["the cart", { "cart.js": "cart\n" }]]);
  t.branch("feat/order", [["the order", { "order.js": "order\n" }]], "feat/cart");
  t.g("checkout", "-q", "main");
  t.mainMoves({ "TASKS.md": SEARCH_2 });
  const r = await t.handOver([task(2, { from: "feat/cart" }), task(3, { from: "feat/order" })], "T-2 Cart, T-3 을 하자");
  assert.notEqual(r.code, 0, r.all);
  assert.ok(r.all.includes(T.start.leftOutWhy.needs("T-2")), r.all);
  t.nothingStarted();
});

test("queue-next: work that needs a task the run before left out waits for it, whatever main has under its number", async () => {
  const t = project();
  t.mainMoves({ "TASKS.md": SEARCH_2 });
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1), task(2)]);
  await t.atWork("T-1");
  await t.handsOver([task(3, { depends: ["T-2"], dependsWhy: "uses the cart" }), task(4)]);
  t.flag("go-T-1");
  const run = await t.ended();
  t.is({ "T-4": "merged" });
  assert.equal(leftOut(run)["T-3"], T.start.leftOutWhy.needs("T-2"));
});

// Nobody can tell from main whether it has all of a finished task's branch, so what was built on that branch brings it along.
const CART_THEN_ORDER = [task(2, { from: "feat/cart" }), task(3, { from: "feat/order" })];
const NEEDS_CART = { depends: ["T-2"], dependsWhy: "uses the cart" };
const CART_IS_THERE = T.handover.needsFinished("T-2", "Cart");
const cartAndOrder = (t, cart = [["the cart", { "cart.js": "cart\n" }]], more = () => {}) => {
  t.branch("feat/cart", cart);
  more();
  t.branch("feat/order", [["the order", { "order.js": "order\n" }]], "feat/cart");
  t.g("checkout", "-q", "main");
};
const CART = { "cart.js": "cart\n", "debug.js": "debug\n" };
const PART = { ...CART, "TASKS.md": DONE_2 }; // a person merged the first commit of feat/cart, and T-2 is finished on main
const partOfCart = (t, second) => cartAndOrder(t, [["the cart", CART]], () => (second(t), t.g("commit", "-qm", "a fix of the cart")));
const addsFix = (t) => (t.put("cart-fix.js", "fix\n"), t.g("add", "-A"));
const behindRun = async (t) => {
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1)]);
  await t.atWork("T-1");
};

for (const [name, second, file, text] of [
  ["adds a file", addsFix, "cart-fix.js", "fix\n"],
  ["takes a file out again", (t) => t.g("rm", "-q", "debug.js"), "debug.js", ""],
]) for (const [when, waits, late] of [["now", false, false], ["behind a run", true, false], ["merged while it waits", true, true]]) {
  test(`queue-next: work built on a branch that a person merged only in part brings the rest along (it ${name}, ${when})`, async () => {
    const t = project();
    partOfCart(t, second);
    if (!late) t.mainMoves(PART);
    if (waits) t.g("fetch", "-q", "origin");
    if (waits) await behindRun(t);
    const shown = await t.handsOver([...CART_THEN_ORDER, task(4, NEEDS_CART)]);
    if (late) t.mainMovesAfterRun(PART);
    t.flag("go-T-1");
    const run = await t.ended();
    t.is({ "T-3": "merged", "T-4": "merged" });
    assert.equal(t.onMain(file), text);
    assert.equal(t.onMain("order.js"), "order\n");
    assert.deepEqual(leftOut(run), { "T-2": T.start.leftOutWhy.rest("Cart") });
    assert.equal(run.tasks.find((x) => x.id === "T-4").why, `why T-4 (${CART_IS_THERE})`);
    assert.equal(shown.includes(CART_IS_THERE), !late, shown);
    assert.ok(t.read("told-T-4").includes(CART_IS_THERE), "its leader knows it too");
  });
}

test("queue-next: what a branch took back is not left on main when main got its commits one by one", async () => {
  const t = project();
  cartAndOrder(t, [["the cart", { "cart.js": "v1\n" }], ["an experiment", { "cart.js": "v2\n" }], ["back again", { "cart.js": "v1\n" }]]);
  t.mainMoves({ "cart.js": "v1\n" });
  t.mainMoves({ "cart.js": "v2\n", "TASKS.md": DONE_2 });
  const run = (await t.handsOver(CART_THEN_ORDER), await t.ended());
  t.is({ "T-3": "merged" });
  assert.equal(t.onMain("cart.js"), "v1\n");
  assert.deepEqual(leftOut(run), { "T-2": T.start.leftOutWhy.rest("Cart") });
});

const DOES_CART = 'cp "$FAKE/done-2.md" TASKS.md; work';
for (const [name, list, merged] of [
  ["the task itself", [CART_THEN_ORDER[0]], { "T-2": "merged" }],
  ["the work built on it", [CART_THEN_ORDER[1]], { "T-3": "merged" }],
  ["both", CART_THEN_ORDER, { "T-2": "merged", "T-3": "merged" }],
]) {
  test(`queue-next: a merge that a person took back does not lose the branch when ${name} is handed over again`, async () => {
    const t = project();
    cartAndOrder(t);
    writeFileSync(path.join(t.fake, "done-2.md"), DONE_2);
    t.leader("T-2", DOES_CART);
    await t.handsOver([CART_THEN_ORDER[0]]);
    await t.ended();
    t.is({ "T-2": "merged" });
    t.mainTakesBack();
    assert.equal(t.onMain("cart.js"), "");
    await t.handsOver(list);
    await t.ended();
    t.is(merged);
    assert.equal(t.onMain("cart.js"), "cart\n");
    if (merged["T-3"]) assert.equal(t.onMain("order.js"), "order\n");
  });
}

test("queue-next: work that waits is not merged without the branch it was built on when a person takes that merge back", async () => {
  const t = project();
  cartAndOrder(t);
  writeFileSync(path.join(t.fake, "done-2.md"), DONE_2);
  t.leader("T-2", DOES_CART);
  t.leader("T-1", "hold; answer='BLOCKED: x'");
  await t.handsOver([CART_THEN_ORDER[0], task(1)]);
  await t.atWork("T-1");
  await t.handsOver([CART_THEN_ORDER[1], task(4)]);
  t.mainTakesBack();
  t.flag("go-T-1");
  const run = await t.ended();
  t.is({ "T-4": "merged" });
  assert.deepEqual(leftOut(run), { "T-3": T.start.leftOutWhy.needs("T-2") });
  assert.equal(t.onMain("order.js"), "");
});

test("queue-next: work built on a branch that the run before merged with a fix of its own brings only its own commits", async () => {
  const t = project();
  cartAndOrder(t);
  writeFileSync(path.join(t.fake, "done-2.md"), DONE_2);
  t.leader("T-2", `echo fixed >> cart.js; ${DOES_CART}`);
  t.leader("T-1", "hold; work");
  await t.handsOver([CART_THEN_ORDER[0], task(1)]);
  await t.atWork("T-1");
  await t.handsOver(CART_THEN_ORDER);
  t.flag("go-T-1");
  await t.ended();
  t.is({ "T-3": "merged" });
  assert.equal(t.read("log-T-3").trim(), "the order");
  assert.equal(t.onMain("cart.js"), "cart\nfixed\n");
  assert.equal(t.onMain("order.js"), "order\n");
});

for (const [name, leader, files, cart] of [
  ["what its leader made of the branch", 'echo fixed >> cart.js; git add -A; git commit -qm "fix from the review"', { "cart.js": "cart\nfixed\n" }, "cart\nfixed\n"],
  ["nothing, since its leader dropped the commits", "git reset -q --hard origin/main", {}, "cart\n"],
]) {
  test(`queue-next: work that needs a held task starts when a person finished that one, and loses nothing (main has ${name})`, async () => {
    const t = project();
    cartAndOrder(t);
    t.leader("T-2", `${leader}; answer='BLOCKED: x'`);
    t.leader("T-1", "hold; work");
    t.leader("T-3", SOLVES_CART);
    await t.handsOver([task(4), CART_THEN_ORDER[0], task(1)]);
    await t.atWork("T-1");
    await t.handsOver([CART_THEN_ORDER[1], { id: "T-5", title: "Search", why: "why T-5", ...NEEDS_CART }], "T-3, T-5 Search 를 하자");
    t.mainMovesAfterRun({ ...files, "TASKS.md": DONE_2 });
    t.flag("go-T-1");
    const run = await t.ended();
    t.is({ "T-3": "merged", "T-5": "merged" });
    assert.equal(t.onMain("cart.js"), cart);
    assert.equal(t.onMain("order.js"), "order\n");
    assert.ok(run.tasks[1].why.includes(CART_IS_THERE), run.tasks[1].why);
  });
}

test("queue-next: work built on a branch that a person merged with a change of their own is not left out", async () => {
  const t = project();
  cartAndOrder(t);
  t.mainMoves({ "cart.js": "cart\nchanged in the merge\n", "TASKS.md": DONE_2 });
  t.leader("T-3", SOLVES_CART);
  await t.handsOver(CART_THEN_ORDER);
  await t.ended();
  t.is({ "T-3": "merged" });
  assert.match(t.read("told-T-3"), /git rebase/, "its leader solves what main has already");
  assert.equal(t.onMain("cart.js"), "cart\nchanged in the merge\n");
  assert.equal(t.onMain("order.js"), "order\n");
});

for (const [name, second] of [
  ["alone", [task(4, NEEDS_CART)]],
  ["with the finished one, without its branch", [task(2), task(4, NEEDS_CART)]],
]) {
  test(`queue-next: work that needs a finished task starts behind the run that left that one out, and says what was not looked at (${name})`, async () => {
    const t = project();
    partOfCart(t, addsFix);
    t.mainMoves(PART);
    t.leader("T-1", "hold; work");
    await t.handsOver([CART_THEN_ORDER[0], task(1)]);
    await t.atWork("T-1");
    const shown = await t.handsOver(second);
    assert.ok(shown.includes(CART_IS_THERE), shown);
    t.flag("go-T-1");
    const run = await t.ended();
    t.is({ "T-4": "merged" });
    assert.equal(run.tasks[0].why, `why T-4 (${CART_IS_THERE})`);
  });
}

test("queue-next: all the remaining work, with no task named, still starts at its turn", async () => {
  const t = project();
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1)]);
  await t.atWork("T-1");
  await t.handsOver([task(4)], "안녕", "남은 작업 전부 자율작업으로 진행해줘");
  t.flag("go-T-1");
  await t.ended();
  t.is({ "T-4": "merged" });
});

const RETITLED_2 = DONE_2.replace("Cart", "Shopping cart");
for (const [name, first] of [
  ["held", async (t) => {
    t.leader("T-2", "answer='BLOCKED: x'");
    await t.handsOver([task(2), task(1)]);
  }],
  ["left out", (t) => t.handsOver([task(2), task(1)], "T-1 을 하자")],
  ["not started at its turn", async (t) => {
    await t.handsOver([task(1)]);
    await t.atWork("T-1");
    await t.handsOver([task(2)]);
  }],
  ["held, in words of its own on the start screen", async (t) => {
    t.leader("T-2", "answer='BLOCKED: x'");
    await t.starts([{ ...task(2), title: "The cart of the shop" }, task(1)]);
  }],
]) {
  test(`queue-next: work that needs a task of the run before starts when main finished that one under a new title (${name})`, async () => {
    const t = project();
    t.leader("T-1", "hold; work");
    await first(t);
    await t.atWork("T-1");
    await t.handsOver([task(3, { depends: ["T-2"], dependsWhy: "uses the cart" }), task(4)]);
    t.mainMovesAfterRun({ "TASKS.md": RETITLED_2 });
    t.flag("go-T-1");
    await t.ended();
    t.is({ "T-3": "merged", "T-4": "merged" });
  });
}

for (const [name, reason] of [["a safety stop", "git config changed"], ["the usage limit", "weekly usage limit"]]) {
  test(`queue-next: after ${name} nothing that waits is started, and the person is told`, async () => {
    const t = project();
    t.leader("T-1", `hold; echo "x ${reason}" > "$STOP_FILE"`);
    await t.handsOver([task(1)]);
    await t.atWork("T-1");
    await t.handsOver([task(2)]);
    t.flag("go-T-1");
    const run = await t.ended();
    assert.equal(run.status, "stopped");
    assert.equal(t.runs(), 1);
    assert.equal(t.read("told-T-2"), "");
    for (const [where, text] of [["status", t.status()], ["notification", t.read("notices")]]) assert.ok(text.includes("T-2 Cart"), `${where}: ${text}`);
    assert.doesNotMatch(t.status(), /기다리는 작업/);
  });
}

for (const [name, change, why] of [
  ["merging is turned off", (t) => t.put("workflow.config.json", readFileSync(path.join(t.dir, "workflow.config.json"), "utf8").replace('"autoMerge":true', '"autoMerge":false')), T.check.autoMerge[0]],
  ["the check before a start has a ✗", (t) => rmSync(path.join(t.dir, ".github"), { recursive: true }), T.check.ci[1]],
  ["merging is turned off on main by somebody else", (t) => t.mainMovesAfterRun({ "workflow.config.json": readFileSync(path.join(t.dir, "workflow.config.json"), "utf8").replace('"autoMerge":true', '"autoMerge":false') }), T.check.autoMerge[0]],
  ["somebody else's change to main says that a person has to decide it", (t) => t.mainMovesAfterRun({ "TASKS.md": TASKS_MD.replace("T-2 [backend]", "T-2 [decision]") }), "[decision]"],
  ["main cannot be read any more", (t) => t.afterRun('mv "$FAKE/o.git" "$FAKE/gone.git"'), T.runner.mainUnread("").split(" (")[0]],
  ["a person has to decide it", (t) => t.put("TASKS.md", TASKS_MD.replace("T-2 [backend]", "T-2 [decision]")), "[decision]"],
]) {
  test(`queue-next: when its turn comes and ${name}, it is not started`, async () => {
    const t = project();
    t.leader("T-1", "hold; work");
    await t.handsOver([task(1)]);
    await t.atWork("T-1");
    await t.handsOver([task(2)]);
    change(t);
    t.flag("go-T-1");
    await t.ended();
    t.is({ "T-1": "merged" });
    assert.equal(t.read("told-T-2"), "");
    assert.ok(t.status().includes("T-2 Cart") && t.status().includes(why), t.status());
    assert.ok(t.read("notices").includes("T-2 Cart"));
  });
}

test("queue-next: /pmx-auto stop ends the run and what waits behind it", async () => {
  const t = project();
  t.leader("T-1", "hold; work");
  await t.handsOver([task(1)]);
  await t.atWork("T-1");
  await t.handsOver([task(2)]);
  const { block } = onPrompt({ prompt: "/pmx-auto stop", cwd: t.dir }, { ...process.env, ...WINDOW }, t.dir);
  assert.ok(block.includes("T-2 Cart"), block);
  t.flag("go-T-1");
  const run = await t.ended();
  assert.equal(run.status, "stopped");
  assert.equal(t.runs(), 1);
  assert.equal(t.read("told-T-2"), "");
  assert.doesNotMatch(t.status(), /기다리는/);
});

test("queue-next: work behind a run of an older version is refused, since that one would never start it", async () => {
  const t = project();
  writeJson(t.p.run, { id: "20261227-000000", lang: "ko", status: "running", pid: process.pid, startedAt: new Date().toISOString(), tasks: [{ id: "T-9", title: "z", status: "working" }] });
  const r = await t.handOver([task(1)]);
  assert.notEqual(r.code, 0);
  assert.ok(r.all.includes(T.handover.busy), r.all);
  t.nothingStarted();
});

test("queue-next: work handed over between the last look at the queue and the end of the run is started too", () => {
  const dir = tempDir("ahw-release-");
  const p = paths(dir);
  const id = "20261227-000000";
  const run = { id, lang: "ko", status: "done", pid: process.pid, startedAt: new Date(Date.now() - 1000).toISOString(), endedAt: new Date().toISOString(), tasks: [] };
  const entry = { lang: "ko", behind: id, data: { tasks: [task(1)] } };
  writeJson(p.run, run);
  let taken = null;
  const ending = {
    run, dir, p, runDir: p.runDir(id),
    get next() { return taken; },
    set next(x) { // the first look found nothing; the work comes right after it
      taken = x;
      if (!x) wait(dir, entry);
    },
  };
  runner.Runner.prototype.release.call(ending);
  assert.deepEqual(taken, entry);
  assert.deepEqual(waiting(dir), [], "nobody else can start it");
  assert.equal(pendingStart(dir, readJson(p.run))?.failed, false, "this process is named as the one that starts");
});

for (const [name, later] of [["in the very moment the run before ended", 0], ["after the clock was set back", 1000]]) {
  test(`same-moment: a runner that goes on with the next work ${name} is named as the one that starts`, (t) => {
    const now = Date.now();
    t.mock.timers.enable({ apis: ["Date"], now });
    const dir = tempDir("ahw-moment-");
    const p = paths(dir);
    const id = "20261227-000000";
    const run = { id, lang: "ko", status: "done", pid: process.pid, startedAt: new Date(now - 1000).toISOString(), endedAt: new Date(now + later).toISOString(), tasks: [] };
    wait(dir, { lang: "ko", behind: id, data: { tasks: [task(1)] } });
    runner.Runner.prototype.release.call({ run, dir, p, runDir: p.runDir(id), next: null });
    assert.equal(pendingStart(dir, readJson(p.run))?.failed, false);
  });
}

test("queue-next: a window that follows a run sees its last lines, also when the next one has begun", async () => {
  const dir = tempDir("ahw-watch-");
  const p = paths(dir);
  const run = (id, more) => ({ id, lang: "ko", startedAt: new Date().toISOString(), tasks: [{ id: "T-1", title: "Login", status: "merged" }], ...more });
  const [first, second] = ["20261227-000000", "20261227-000001"];
  const log = path.join(p.runDir(first), "log.jsonl");
  const event = (reason) => `${JSON.stringify({ at: new Date().toISOString(), event: "stop", reason })}\n`;
  mkdirSync(path.dirname(log), { recursive: true });
  writeFileSync(log, event("early"));
  writeJson(p.run, run(first, { status: "running", pid: process.pid }));
  const said = [];
  await watch(dir, {
    follow: true, lang: "ko", write: (line) => said.push(line),
    sleep: async () => {
      writeFileSync(log, event("early") + event("late"));
      writeJson(path.join(p.runDir(first), "run.json"), run(first, { status: "done", pid: null, endedAt: new Date().toISOString() }));
      writeJson(p.run, run(second, { status: "running", pid: process.pid }));
    },
  });
  const all = said.join("\n");
  assert.equal(all.split("early").length, 2, all);
  assert.ok(all.indexOf("late") > all.indexOf("early"), all);
  assert.ok(all.includes(T.watch.next));
});
