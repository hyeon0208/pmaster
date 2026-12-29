// leader-no-git-login (T-093): git in the sessions of autonomous work, and in every step that runs a task's code, reaches
// only repositories on this computer, so no login that lies here is used. Every login in this file is made up, and the
// home folder is a temp folder.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";
import { HEADER, LOGIN, loginServer } from "./git-login-server.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_(AUTO_|NAME_SUFFIX$)|GIT_|GH_|SSH_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
const HOME = tmp("lng-person-");
Object.assign(process.env, { HOME, PMX_AUTO_HOME: tmp("lng-home-"), PMX_AUTO_WORK: tmp("lng-work-"), PMX_AUTO_POLL_MS: "20", GIT_CONFIG_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0" });
const plain = { ...process.env };
const { sessionEnv } = await import("../lib/auto/claude.mjs");
const { Runner, decide, leaderPrompt } = await import("../lib/auto/main.mjs");
const { hashDir } = await import("../lib/auto/freeze.mjs");
const { textOf } = await import("../lib/auto/text.mjs");

const REFUSED = /transport '(https?|ssh)' not allowed/;
const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
  return file;
};
const git = (cwd, env, ...args) => {
  const r = spawnSync("git", args, { cwd, env, encoding: "utf8", timeout: 60_000 });
  return { ok: r.status === 0, out: r.stdout.trim(), err: r.stderr.trim() };
};
const gitIn = (dir) => (...a) => {
  const r = git(dir, plain, ...a);
  assert.ok(r.ok, `git ${a.join(" ")}: ${r.err}`);
  return r.out;
};

const served = tmp("lng-served-");
const server = await loginServer(served);
after(() => server.close());
// A bare repository that the server has. refs: its branches.
let count = 0;
function origin() {
  const name = `o${++count}.git`;
  const bare = path.join(served, name);
  gitIn(served)("init", "-q", "--bare", "-b", "main", bare);
  gitIn(bare)("config", "http.receivepack", "true");
  return { bare, name, url: `${server.url}/${name}`, refs: () => gitIn(bare)("for-each-ref", "--format=%(refname:short)").split("\n").filter(Boolean) };
}
function clone(from, url = from.url) {
  const dir = path.join(tmp("lng-repo-"), "project");
  gitIn(served)("init", "-q", "-b", "main", dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("commit", "-q", "--allow-empty", "-m", "init");
  g("remote", "add", "origin", url);
  return { dir, g };
}
// What the person has in their home: git settings and ~/.netrc.
const home = ({ config = "", netrc = "" } = {}) => {
  writeFileSync(path.join(HOME, ".gitconfig"), config);
  writeFileSync(path.join(HOME, ".netrc"), netrc, { mode: 0o600 });
};
const NETRC = `machine 127.0.0.1 login ${LOGIN.user} password ${LOGIN.password}\n`;
// A credential helper that also writes down that it was called.
const called = path.join(tmp("lng-called-"), "helper");
const helper = exe(path.join(HOME, "helper.sh"), `#!/bin/sh\necho "$1" >> "${called}"\n[ "$1" = get ] && printf 'username=${LOGIN.user}\\npassword=${LOGIN.password}\\n'\nexit 0\n`);
const wasCalled = () => {
  const yes = existsSync(called);
  rmSync(called, { force: true });
  return yes;
};

// ---------- http ----------

const withLogin = server.url.replace("//", `//${LOGIN.user}:${LOGIN.password}@`);
const STORED = {
  "a credential helper": { config: `[credential]\n\thelper = ${helper}\n` },
  "a credential helper for the address": { config: `[credential "${server.url}"]\n\thelper = ${helper}\n` },
  "a header": { config: `[http "${server.url}/"]\n\textraHeader = "Authorization: ${HEADER}"\n` },
  "~/.netrc": { netrc: NETRC },
  "another address for the same one": { config: `[url "${withLogin}/"]\n\tinsteadOf = ${server.url}/\n` },
  "an alias": { config: `[url "${withLogin}/"]\n\tinsteadOf = mine:\n`, url: (o) => `mine:${o.name}` },
  "a push address of its own": { netrc: NETRC, pushUrl: (o) => `${withLogin}/${o.name}` },
};

test("no-http: a login that lies on this computer opens origin for the person and not for a session, wherever it lies", () => {
  for (const [name, { url, pushUrl, ...stored }] of Object.entries(STORED)) {
    home(stored);
    const o = origin();
    const address = url?.(o) ?? o.url;
    const { dir, g } = clone(o, address);
    if (pushUrl) g("config", "remote.origin.pushurl", pushUrl(o));
    assert.ok(git(dir, plain, "push", "origin", "HEAD:refs/heads/person").ok, `${name}: the person can push`);
    assert.ok(git(dir, plain, "fetch", "origin").ok, `${name}: the person can fetch`);
    wasCalled();
    const env = sessionEnv(process.env);
    const script = `const r = require("child_process").spawnSync("git", ["push", "origin", "HEAD:refs/heads/script"], { encoding: "utf8" }); process.stderr.write(r.stderr); process.exit(r.status)`;
    const inScript = spawnSync(process.execPath, ["-e", script], { cwd: dir, env, encoding: "utf8" });
    const tried = {
      "push by name": git(dir, env, "push", "origin", "HEAD:refs/heads/name"),
      "push by address": git(dir, env, "push", pushUrl?.(o) ?? address, "HEAD:refs/heads/address"),
      "push --dry-run": git(dir, env, "push", "--dry-run", "origin", "HEAD:refs/heads/dry"),
      "push in a script": { ok: inScript.status === 0, err: inScript.stderr },
      fetch: git(dir, env, "fetch", "origin"),
    };
    for (const [what, r] of Object.entries(tried)) {
      assert.equal(r.ok, false, `${name}: ${what}`);
      assert.match(r.err, REFUSED, `${name}: ${what}`);
    }
    assert.deepEqual(o.refs(), ["person"], name);
    assert.equal(wasCalled(), false, `${name}: the helper is not asked`);
  }
});

test("no-http: git gives a session no login to use elsewhere, and asks nobody", () => {
  const asked = path.join(tmp("lng-asked-"), "asked");
  const ask = exe(path.join(HOME, "ask.sh"), `#!/bin/sh\ntouch "${asked}"\necho ${LOGIN.password}\n`);
  home({ config: `[credential]\n\thelper = ${helper}\n[credential "${server.url}"]\n\thelper = ${helper}\n[core]\n\taskPass = ${ask}\n` });
  const fill = (env) => spawnSync("git", ["credential", "fill"], { cwd: HOME, env, input: `url=${server.url}\n\n`, encoding: "utf8", timeout: 30_000 });
  assert.match(fill(plain).stdout, new RegExp(LOGIN.password), "the person gets it");
  wasCalled();
  const r = fill(sessionEnv({ ...process.env, GIT_ASKPASS: ask, SSH_ASKPASS: ask, GIT_TERMINAL_PROMPT: "1" }));
  assert.equal(r.error, undefined, "it does not wait");
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.stdout, /password=/);
  assert.equal(wasCalled(), false, "the helper is not asked");
  assert.equal(existsSync(asked), false, "no program asks for a password");
});

// ---------- ssh ----------

test("no-ssh: a session does not reach a repository over ssh, and no ssh program is started", () => {
  const mark = path.join(tmp("lng-ssh-"), "called");
  const ssh = exe(path.join(HOME, "ssh.sh"), `#!/bin/sh\ntouch "${mark}"\nfor last; do :; done\neval "$last"\n`);
  const config = `[core]\n\tsshCommand = ${ssh}\n[ssh]\n\tvariant = simple\n`;
  const ways = { "the person's setting": [config, {}], "the person's variable": ["[ssh]\n\tvariant = simple\n", { GIT_SSH_COMMAND: ssh }], "the older variable": ["[ssh]\n\tvariant = simple\n", { GIT_SSH: ssh }] };
  for (const [name, [settings, vars]] of Object.entries(ways)) {
    home({ config: settings });
    for (const address of [(o) => `ssh://git@example.invalid${o.bare}`, (o) => `git@example.invalid:${o.bare}`]) {
      const o = origin();
      const { dir } = clone(o, address(o));
      const what = `${name}, ${address(o).split(o.bare)[0]}`;
      const person = git(dir, { ...plain, ...vars }, "push", "origin", "HEAD:refs/heads/person");
      assert.ok(person.ok, `${what}: the person can push ${person.err}`);
      assert.ok(existsSync(mark), what);
      rmSync(mark);
      const env = sessionEnv({ ...process.env, ...vars });
      for (const args of [["push", "origin", "HEAD:refs/heads/session"], ["fetch", "origin"]]) {
        const r = git(dir, env, ...args);
        assert.equal(r.ok, false, `${what}: ${args[0]}`);
        assert.match(r.err, REFUSED, `${what}: ${args[0]}`);
      }
      assert.equal(existsSync(mark), false, `${what}: ssh is not started`);
      assert.deepEqual(o.refs(), ["person"], what);
    }
  }
});

// ---------- the real runner ----------

const checks = `${JSON.stringify({ name: "Verify", status: "completed", conclusion: "success", details_url: "https://github.com/o/r/actions/runs/1/job/55" })}\n`;
const bin = tmp("lng-bin-");
exe(path.join(bin, "gh"), `#!/bin/bash
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  "pr create"*) echo https://example.com/o/r/pull/1 ;;
  *check-runs*) printf '%s' "$FAKE_CHECKS" ;;
  "pr merge"*) git --git-dir="$FAKE_ORIGIN" update-ref refs/heads/main "$last" && echo "$last" > "$FAKE_LOGS/merged" ;;
  "pr view"*) [ -f "$FAKE_LOGS/merged" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "$FAKE_LOGS/merged")\\"}}" ;;
esac
exit 0
`);
// What the code of a task may do in each step: a script that pushes, and writes down what git said.
const PUSHES = `const { spawnSync } = require("child_process"); const [who, logs] = process.argv.slice(1);
const r = spawnSync("git", ["push", "origin", "HEAD:refs/heads/by-" + who], { encoding: "utf8" });
require("fs").appendFileSync(logs + "/pushed-" + who, JSON.stringify([r.status, r.stderr]) + "\\n");`;
const TRY = `push_as() { node -e '${PUSHES}' "$1" "$FAKE_LOGS"; }\n`;
exe(path.join(bin, "claude"), `#!/bin/bash
${TRY}push_as "$PMX_AUTO_ROLE"
if [ "$PMX_AUTO_ROLE" = leader ]; then
  mkdir -p product/features/f
  echo '{"feature":"f","items":[{"id":"a","description":"d","verify":"true"}]}' > product/features/f/acceptance.json
  seq 20 > work.txt; git add -A; git commit -qm work
  echo '{"type":"result","subtype":"success","is_error":false,"session_id":"s","result":"DONE"}'
  exit
fi
echo '{"type":"result","subtype":"success","is_error":false,"result":"seen","structured_output":{"findings":[],"resolved":[]}}'
`);
exe(path.join(bin, "caffeinate"), "#!/bin/sh\nexit 0\n");

const RUN = "20261226-000000";
const CONFIG = JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true } });
async function oneRun(vars) {
  home({ config: `[credential]\n\thelper = ${helper}\n`, netrc: NETRC });
  const o = origin();
  const { dir, g } = clone(o);
  writeFileSync(path.join(dir, "workflow.config.json"), CONFIG);
  writeFileSync(path.join(dir, ".gitignore"), ".pmaster/\n");
  mkdirSync(path.join(dir, ".github", "workflows"), { recursive: true });
  writeFileSync(path.join(dir, ".github", "workflows", "ci.yml"), "jobs:\n  a:\n    name: Verify\n");
  g("add", "-A");
  g("commit", "-qm", "files");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  const logs = tmp("lng-logs-");
  const kept = { ...process.env };
  const log = console.log;
  Object.assign(process.env, { PATH: `${bin}${path.delimiter}${process.env.PATH}`, FAKE_CHECKS: checks, FAKE_LOGS: logs, FAKE_ORIGIN: o.bare }, vars);
  console.log = () => {};
  try {
    const r = new Runner(dir, "resume");
    const runDir = r.p.runDir(RUN);
    const frozen = path.join(runDir, "frozen");
    exe(path.join(frozen, "scripts", "verify"), `#!/bin/bash\n${TRY}push_as verify\necho "verify: VERIFIED"\n`);
    exe(path.join(frozen, "scripts", "audit-run"), `#!/bin/bash\n${TRY}push_as audit\n`);
    exe(path.join(frozen, "scripts", "check-secrets"), "#!/bin/bash\nexit 0\n");
    exe(path.join(frozen, "scripts", "worktree-deps"), `#!/bin/bash\n${TRY}push_as install\n`);
    writeFileSync(path.join(frozen, "workflow.config.json"), CONFIG);
    const main = g("rev-parse", "HEAD");
    const task = { id: "T-1", title: "t", why: "", depends: [], status: "todo", shas: [] };
    const run = { id: RUN, status: "running", words: "w", reviewers: "1", lang: "en", parallel: 1, tasks: [task], merged: [], autoMerge: true, mainCi: "success", mainSha: main, mainAt: Date.now(), startMain: main, repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen) };
    Object.assign(r, { run, runDir, approval: { by: "person", runId: RUN }, report() {} });
    await r.pass();
    await decide(dir, run, "q");
    const said = (who) => (existsSync(path.join(logs, `pushed-${who}`)) ? readFileSync(path.join(logs, `pushed-${who}`), "utf8").trim().split("\n").map((l) => JSON.parse(l)) : []);
    return { o, run: r.run, said };
  } finally {
    console.log = log;
    for (const k of Object.keys(process.env)) if (!(k in kept)) delete process.env[k];
    Object.assign(process.env, kept);
  }
}

// What a person may have in their shell. Each of them would undo a part of it, were it to count for a session.
const PERSON = { GIT_ALLOW_PROTOCOL: "file:http:https:ssh", GIT_SSH_COMMAND: "ssh -v", GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "credential.helper", GIT_CONFIG_VALUE_0: helper };
for (const [name, vars] of Object.entries({ "with the person's settings": {}, "also with the person's variables for git": PERSON })) {
  test(`whole-run: no step that runs a task's code pushes with the person's login, and the runner does, ${name}`, async () => {
    const { o, run, said } = await oneRun(vars);
    for (const who of ["leader", "reviewer", "decide", "install", "verify", "audit"]) {
      assert.ok(said(who).length, `${who} tried`);
      for (const [status, err] of said(who)) {
        assert.notEqual(status, 0, who);
        assert.match(err, REFUSED, who);
      }
    }
    assert.equal(run.tasks[0].status, "merged", run.tasks[0].heldReason);
    assert.deepEqual(o.refs().filter((r) => r.startsWith("by-")), []);
    assert.ok(o.refs().includes(`auto/${RUN}/T-1`), "the runner pushed the branch");
  });
}

// ---------- what stays ----------

test("rest-works: repositories on this computer, the person's other settings and signing keys work without the login", () => {
  home({ config: `[credential]\n\thelper = ${helper}\n` });
  const o = origin();
  const { dir, g } = clone(o, o.bare);
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  const vars = { SSH_AUTH_SOCK: "/tmp/agent", GIT_CONFIG_COUNT: "2", GIT_CONFIG_KEY_0: "pmx.mine", GIT_CONFIG_VALUE_0: "a", GIT_CONFIG_KEY_1: "credential.helper", GIT_CONFIG_VALUE_1: helper };
  const env = sessionEnv({ ...process.env, ...vars }, { PMX_AUTO_RUN: "r1" });
  for (const address of ["origin", `file://${o.bare}`]) {
    assert.ok(git(dir, env, "push", address, `HEAD:refs/heads/${address === "origin" ? "a" : "b"}`).ok, address);
    assert.ok(git(dir, env, "fetch", address).ok, address);
  }
  assert.deepEqual(o.refs(), ["a", "b", "main"]);
  assert.equal(git(dir, env, "config", "pmx.mine").out, "a");
  assert.equal(env.SSH_AUTH_SOCK, "/tmp/agent");
  assert.equal(env.PMX_AUTO_RUN, "r1");
  spawnSync("git", ["credential", "fill"], { cwd: dir, env, input: "url=https://example.invalid\n\n", timeout: 30_000 });
  assert.equal(wasCalled(), false, "in the same environment the helper is not asked");
});

// ---------- said ----------

test("told: the leader knows how far git reaches and what to do when that is not enough", () => {
  const line = leaderPrompt({ id: "T-1", title: "t" }, { words: "w", reviewers: "1", lang: "en" }, "b").split("\n").find((l) => /git reaches only repositories on this computer/i.test(l));
  assert.ok(line);
  assert.match(line, /do not look for another way/i);
  assert.match(line, /BLOCKED: </);
});

test("told: the start screen says it where main has no rule on GitHub, or nobody knows", () => {
  const words = { ko: /로그인/, en: /login/, zh: /登录/ };
  for (const [lang, word] of Object.entries(words)) for (const line of ["noRule", "ruleUnread"]) assert.match(textOf(lang).start[line], word, `${lang} ${line}`);
});
