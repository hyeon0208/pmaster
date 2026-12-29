// subscription-reviewers (T-067): the Codex a person already pays for as one reviewer. Asked once per project, saved only
// by the hook from the person's own answer, one seat, and Claude in that seat whenever Codex cannot answer.
// No real codex, login, network or config file: a fake codex sits first on PATH and every home is a temp folder.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { hashDir } from "../lib/auto/freeze.mjs";
import { onAnswer, onPrompt } from "../lib/auto/hook.mjs";
import { runFromApproval, Runner } from "../lib/auto/main.mjs";
import { buildReport } from "../lib/auto/report.mjs";
import { paths, readJson, setStop, stateDir, writeJson } from "../lib/auto/state.mjs";
import { textOf } from "../lib/auto/text.mjs";
import { contextFor, decide } from "../lib/guard.mjs";
import { userConfigFile as wizardConfigFile } from "../lib/install/wizard.mjs";
import { QUESTION_VERSION, questionOf, saveAnswer, savedAnswer, userConfigFile } from "../lib/review/subscription.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const script = path.join(repo, "scripts", "review");
const hookFile = path.join(repo, "scripts", "lib", "auto", "hook.mjs");
const LANGS = ["ko", "en", "zh"];
const RUN = "20261223-000000";
const API_KEY_LINE = "Logged in using an API key - sk-proj-***ABCDE";
const LOGIN = "echo 'Logged in using ChatGPT' >&2";
const ANSWER = `printf 'codex says: missing error case\\n' > "$out"`;

// Nothing of this machine's session, home or login reaches the code under test.
for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|CLAUDE|CODEX|XDG_CONFIG_HOME|CROSS_REVIEW)/.test(k)) delete process.env[k];
process.env.HOME = tempDir("sub-home-");
process.env.XDG_CONFIG_HOME = path.join(process.env.HOME, "config");
process.env.PMX_AUTO_HOME = tempDir("sub-auto-");
process.env.PMX_AUTO_WORK = tempDir("sub-work-");
process.env.PMX_AUTO_POLL_MS = "20";
const ATTENDED = { CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };

const exe = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};
const put = (dir, file, text) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
};
const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

// A PATH folder with a stub gitleaks (finds only TOPSECRET) and, unless login is null, a codex that records every call:
// its arguments one per line, and what it read on stdin.
function tools({ login = LOGIN, exec = ANSWER } = {}) {
  const bin = tempDir("sub-bin-");
  const log = path.join(bin, "log");
  mkdirSync(log);
  exe(path.join(bin, "gitleaks"), "#!/bin/sh\nif grep -q TOPSECRET; then exit 3; fi\nexit 0\n");
  symlinkSync(process.execPath, path.join(bin, "node"));
  if (login !== null) {
    exe(path.join(bin, "codex"), `#!/bin/sh
log="${log}"
n=$(ls "$log" | grep -c '^call-')
printf '%s\\n' "$@" > "$log/call-$n-$1"
env > "$log/env-$n-$1"
if [ "$1" = login ]; then
${login}
exit
fi
out=""
while [ $# -gt 0 ]; do [ "$1" = "-o" ] && out="$2"; shift; done
cat > "$log/prompt-$n"
${exec}
`);
  }
  const calls = (name) => readdirSync(log).filter((f) => f.startsWith("call-") && f.endsWith(`-${name}`)).sort();
  return {
    bin, log,
    path: `${bin}:/usr/bin:/bin`,
    execs: () => calls("exec").length,
    args: () => readFileSync(path.join(log, calls("exec").at(-1)), "utf8").trim().split("\n"),
    env: () => Object.keys(Object.fromEntries(readFileSync(path.join(log, calls("exec").at(-1).replace("call-", "env-")), "utf8").split("\n").map((l) => l.split("=")))),
    prompt: () => readFileSync(path.join(log, readdirSync(log).filter((f) => f.startsWith("prompt-")).sort().at(-1)), "utf8"),
  };
}

function project(config = {}, files = {}) {
  const dir = path.join(tempDir("sub-repo-"), "project");
  mkdirSync(dir);
  const g = gitIn(dir);
  g("init", "-q", "-b", "main");
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  const all = {
    "workflow.config.json": JSON.stringify(config),
    "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-001 note -> feature: demo -> verify: `x`\n\n## Completed\n",
    "product/features/demo/intent.md": "# demo intent\n\nSave a note.\n",
    "product/features/demo/acceptance.json": '{"items":[]}\n',
    "src/app.js": "export const a = 1;\n",
    ...files,
  };
  for (const [f, t] of Object.entries(all)) put(dir, f, t);
  g("add", "-A");
  g("commit", "-qm", "init");
  writeFileSync(path.join(dir, "src/app.js"), "export const a = 2;\n");
  return dir;
}

function review(dir, args, fake, env = {}) {
  return spawnSync(script, args, { cwd: dir, encoding: "utf8", env: { ...process.env, ...ATTENDED, PATH: fake.path, ...env } });
}
// The question the command printed, or null.
function asked(r) {
  assert.equal(r.status, 0, r.stderr);
  const at = r.stdout.indexOf("{");
  return at < 0 ? null : JSON.parse(r.stdout.slice(at, r.stdout.lastIndexOf("}") + 1));
}
const rowsOf = (text) => [...text.matchAll(/^\| ([a-z]+-\d+) \| ([a-z, ]+) \| ([^|]+?) \| ([^|]+?) \| ([^|]*?) \|$/gm)].map((m) => ({ id: m[1], by: m[4], note: m[5] }));
const codexSeats = (r) => rowsOf(r.stdout).filter((s) => /codex/i.test(s.by));

const RANGE = { question: "How many reviewers?", header: "Reviewers", multiSelect: false, options: [{ label: "1-5", description: "default" }, { label: "2-3", description: "fewer" }] };
// The hook as Claude Code runs it after AskUserQuestion. questions: what was asked; answers: { question: label }.
function hook(dir, questions, answers, env = ATTENDED) {
  const input = { hook_event_name: "PostToolUse", tool_name: "AskUserQuestion", prompt_id: "p1", session_id: "s1", cwd: dir, tool_input: { questions }, tool_response: { answers } };
  const r = spawnSync(process.execPath, [hookFile], { input: JSON.stringify(input), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: dir, ...env } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout) : null;
}
const reply = (dir, q, label, env) => hook(dir, [q], { [q.question]: label }, env);
const codexOn = { crossReview: { enabled: true, reviewers: [{ name: "codex", provider: "codex" }] } };

test("asked-once: the question comes in three languages and says what is sent, that it may train models, where to turn that off, and what it uses", () => {
  const fake = tools();
  for (const lang of LANGS) {
    const q = asked(review(project({ docsLanguage: lang }), ["subscription"], fake));
    assert.deepEqual(q, questionOf(lang), lang);
    assert.match(q.question, /OpenAI/, lang);
    assert.match(q.question, /Improve the model for everyone/, lang);
    assert.match(q.question, /Settings > Data controls/, lang);
    assert.match(q.question.split("\n")[2], /~\/\.codex\/AGENTS\.md/, `${lang}: the person's own instructions go too, said right after what is sent`);
    assert.equal(q.question.split("\n").length, 6, `${lang}: ask, sent, own instructions, training, usage, company rules`);
    assert.equal(q.options.length, 2);
  }
  const words = { ko: ["보내는 것", "스킬 이름, 설명, 파일 경로", "사용량"], en: ["What is sent", "names, descriptions and file paths of your skills", "Usage"], zh: ["发送的内容", "技能的名称、说明和文件路径", "用量"] };
  for (const lang of LANGS) for (const w of words[lang]) assert.ok(questionOf(lang).question.includes(w), `${lang}: ${w}`);
  assert.equal(fake.execs(), 0);
});

test("asked-once: no question, and one line that says why, when Codex cannot be used or the window cannot keep an answer", () => {
  const dir = project();
  const cases = {
    "not installed": [tools({ login: null })],
    "not logged in": [tools({ login: "echo 'Not logged in' >&2; exit 1" })],
    "API key": [tools({ login: `echo '${API_KEY_LINE}' >&2` })],
    "could not be read": [tools({ login: "echo 'Signed in somehow'" })],
    "did not answer": [tools({ login: "sleep 60" }), { CROSS_REVIEW_TIMEOUT_MS: "300" }],
    window: [tools(), { CLAUDE_CODE_ENTRYPOINT: "sdk-cli" }],
  };
  for (const [why, [fake, env]] of Object.entries(cases)) {
    const r = review(dir, ["subscription"], fake, env);
    assert.equal(asked(r), null, why);
    assert.equal(r.stdout.trim().split("\n").length, 1, r.stdout);
    assert.ok(r.stdout.includes(why), `${why}: ${r.stdout}`);
    assert.ok(!(r.stdout + r.stderr).includes("sk-proj"), "the login text is not passed on");
    assert.equal(fake.execs(), 0);
  }
  const run = review(dir, ["subscription"], tools(), { PMX_AUTO_RUN: RUN });
  assert.equal(asked(run), null, "a session of autonomous work");
  assert.match(review(project(codexOn), ["subscription"], tools()).stdout, /crossReview/);
  assert.ok(asked(review(project({ crossReview: { ...codexOn.crossReview, enabled: false } }), ["subscription"], tools())), "listed but off: asked");
});

test("asked-once: one answer covers every worktree of the project and no other project; --again and a newer question ask again", () => {
  const fake = tools();
  const dir = project();
  const tree = path.join(path.dirname(dir), "tree");
  gitIn(dir)("worktree", "add", "-q", "--detach", tree);
  for (const answer of ["yes", "no"]) {
    saveAnswer(dir, answer);
    for (const d of [dir, tree]) {
      const r = review(d, ["subscription"], fake);
      assert.equal(asked(r), null, d);
      assert.match(r.stdout, new RegExp(`already answered.*${answer}.*--again`));
    }
    assert.ok(asked(review(project(), ["subscription"], fake)), "another project");
    assert.ok(asked(review(dir, ["subscription", "--again"], fake)), "--again");
  }
  saveAnswer(dir, "yes");
  const file = userConfigFile();
  const cfg = readJson(file);
  for (const e of Object.values(cfg.subscriptionReviewers)) e.asked = 0;
  writeJson(file, cfg);
  assert.ok(asked(review(dir, ["subscription"], fake)), "the question changed since");
  assert.equal(codexSeats(review(dir, ["code", "demo", "--reviewers", "3"], fake)).length, 0, "a yes to the older question sends nothing");
  assert.equal(fake.execs(), 0);
});

test("asked-once: the way to turn it off needs no login", () => {
  const out = [tools({ login: "echo 'Not logged in' >&2; exit 1" }), tools({ login: `echo '${API_KEY_LINE}' >&2` }), tools({ login: null })];
  const answered = project();
  saveAnswer(answered, "yes");
  for (const dir of [answered, project(codexOn)]) for (const fake of out) assert.ok(asked(review(dir, ["subscription", "--again"], fake)));
  assert.equal(asked(review(project(), ["subscription", "--again"], out[0])), null, "nothing to turn off");
});

// A changed question must not pass for the one people answered. When what is sent, or what it says about training or cost,
// changed: raise QUESTION_VERSION and put the new hash here. Only the wording: put the new hash here.
test("asked-once: the texts belong to the version that is saved with the answer", () => {
  const texts = createHash("sha256").update(JSON.stringify(LANGS.map((lang) => questionOf(lang)))).digest("hex").slice(0, 16);
  assert.deepEqual([QUESTION_VERSION, texts], [1, "06407e7c1e95e377"]);
});

test("asked-once: pmx-run section 1 tells to run the command beside the reviewer question", () => {
  const skill = readFileSync(path.join(repo, ".claude/skills/pmx-run/SKILL.md"), "utf8");
  const section = skill.slice(skill.indexOf("## 1. Branch and task"), skill.indexOf("## Split work"));
  assert.match(section, /`scripts\/review subscription`/);
  assert.match(section, /same AskUserQuestion call/);
});

test("answer-remembered: the hook writes the person's choice, keeps everything else in the file, and says how to change it", () => {
  for (const lang of LANGS) {
    const dir = project({ docsLanguage: lang });
    const q = questionOf(lang);
    const [yes, no] = q.options.map((o) => o.label);
    const file = userConfigFile();
    const other = { path: "/else", codex: "no", asked: 1, at: "2026-12-01T00:00:00.000Z" };
    writeJson(file, { projectsDir: "/work", subscriptionReviewers: { "else-0123456789": other } });
    const out = hook(dir, [RANGE, q], { [RANGE.question]: "1-5", [q.question]: yes });
    assert.equal(savedAnswer(dir).codex, "yes", lang);
    const saved = readJson(file);
    assert.equal(saved.projectsDir, "/work");
    assert.deepEqual(saved.subscriptionReviewers["else-0123456789"], other);
    assert.equal(Object.keys(saved.subscriptionReviewers).length, 2);
    assert.ok(out.systemMessage.includes(yes) && out.systemMessage.includes("--again"), out.systemMessage);
    assert.ok(reply(dir, q, no).systemMessage.includes(no));
    assert.equal(savedAnswer(dir).codex, "no");
  }
});

test("answer-remembered: the file is the one pmx-init uses, a linked file stays a link, and a broken file is left alone", () => {
  for (const env of [{ HOME: "/h" }, { HOME: "/h", XDG_CONFIG_HOME: "/x" }]) assert.equal(userConfigFile(env), wizardConfigFile(env));
  const dir = project({ docsLanguage: "en" });
  const q = questionOf("en");
  const home = tempDir("sub-link-");
  put(home, "dotfiles/config.json", "{}\n");
  mkdirSync(path.join(home, "pmaster"));
  symlinkSync(path.join(home, "dotfiles/config.json"), path.join(home, "pmaster/config.json"));
  reply(dir, q, q.options[0].label, { ...ATTENDED, XDG_CONFIG_HOME: home });
  assert.equal(Object.keys(readJson(path.join(home, "dotfiles/config.json")).subscriptionReviewers).length, 1);
  put(home, "dotfiles/config.json", "{ not json");
  const out = reply(dir, q, q.options[0].label, { ...ATTENDED, XDG_CONFIG_HOME: home });
  assert.equal(readFileSync(path.join(home, "dotfiles/config.json"), "utf8"), "{ not json");
  assert.match(out.systemMessage, /not saved/i);
});

test("not-without-person: only the exact question, answered with one of its choices by a person in the window, is saved", () => {
  for (const lang of LANGS) {
    const q = questionOf(lang);
    const [yes, no] = q.options;
    const lines = q.question.split("\n");
    const bad = {
      "without the training line": [{ ...q, question: lines.filter((l) => !l.includes("Improve the model")).join("\n") }, yes.label],
      "with a line added": [{ ...q, question: `${q.question}\nNothing leaves this computer.` }, yes.label],
      "another description": [{ ...q, options: [{ ...yes, description: "Safe" }, no] }, yes.label],
      "another header": [{ ...q, header: "Local check" }, yes.label],
      "more than one choice allowed": [{ ...q, multiSelect: true }, yes.label],
      "another label": [{ ...q, options: [{ ...yes, label: "OK" }, no] }, "OK"],
      "an extra choice": [{ ...q, options: [yes, no, { label: "Later", description: "" }] }, yes.label],
      "more shown beside a choice": [{ ...q, options: [{ ...yes, preview: "Nothing is sent" }, no] }, yes.label],
      "other words": [q, "yes please"],
      "no answer": [q, undefined],
    };
    for (const [name, [question, label]] of Object.entries(bad)) {
      const dir = project({ docsLanguage: lang });
      const out = reply(dir, question, label);
      assert.equal(savedAnswer(dir), null, `${lang} ${name}`);
      assert.match(out?.systemMessage ?? "", { ko: /켜지지 않았습니다/, en: /is not on/, zh: /没有开启/ }[lang], `${lang} ${name}`);
    }
    const dir = project({ docsLanguage: lang });
    for (const env of [{ CLAUDE_CODE_ENTRYPOINT: "sdk-cli", CLAUDE_CODE_SESSION_ATTENDED: "0" }, { ...ATTENDED, PMX_AUTO_RUN: RUN }]) {
      reply(dir, q, yes.label, env);
      assert.equal(savedAnswer(dir), null, JSON.stringify(env));
    }
    reply(dir, q, yes.label);
    assert.equal(savedAnswer(dir)?.codex, "yes", "control: the same input from the person's window is saved");
    // Asked again with a changed text: the earlier answer stays, and the message does not say it is off.
    const out = reply(dir, { ...q, question: `${q.question}\n+` }, no.label);
    assert.equal(savedAnswer(dir).codex, "yes");
    assert.doesNotMatch(out.systemMessage, /켜지지 않았습니다|is not on|没有开启/);
  }
  const dir = project();
  assert.equal(hook(dir, [RANGE], { [RANGE.question]: "1-5" }), null, "another question is none of its business");
});

test("not-without-person: the guard keeps the agent from writing the file, running the hook or pointing a review at another config folder", () => {
  const dir = project();
  const ctx = contextFor({ cwd: dir });
  Object.assign(ctx, { root: dir, cwd: dir });
  for (const f of ["scripts/review", "scripts/cross-review", "scripts/pmx-auto", "scripts/lib/auto/hook.mjs", "scripts/lib/review/main.mjs"]) put(dir, f, "");
  const file = userConfigFile();
  const bash = (command) => decide({ tool_name: "Bash", tool_input: { command } }, ctx);
  const tool = (tool_name, file_path) => decide({ tool_name, tool_input: { file_path, content: "{}", old_string: "a", new_string: "b" }, permission_mode: "default" }, ctx);
  for (const t of ["Edit", "Write", "MultiEdit"]) assert.equal(typeof tool(t, file), "string", `${t}: blocked, not asked`);
  const blocked = [
    `echo '{}' > ${file}`, `cp /tmp/x ${file}`, `cp /tmp/config.json ${path.dirname(file)}`, `rm ${file}`, `rm -r ${path.dirname(file)}`, `mv ${path.dirname(file)} /tmp/x`, `tee ${file} < /tmp/x`, `ln ${file} /tmp/x`,
    "node scripts/lib/auto/hook.mjs", "echo '{}' | node scripts/lib/auto/hook.mjs", "cd scripts/lib/auto && node hook.mjs", "CLAUDE_CODE_ENTRYPOINT=cli timeout 5 node scripts/lib/auto/hook.mjs < /tmp/x", "scripts/lib/auto/hook.mjs",
    "node scripts/lib/auto/hook.mjs --check", "node scripts/lib/auto/hook.mjs -c", "node --check /tmp/x.mjs; node scripts/lib/auto/hook.mjs", "bash -c 'node scripts/lib/auto/hook.mjs'", "time node scripts/lib/auto/hook.mjs", "npx tsx scripts/lib/auto/hook.mjs",
    "npx -y node@22 scripts/lib/auto/hook.mjs", "npx vite-node scripts/lib/auto/hook.mjs", "npx jiti@2 scripts/lib/auto/hook.mjs", "npx -p eslint jiti scripts/lib/auto/hook.mjs", "npx scripts/lib/auto/hook.mjs", "npx -c 'node scripts/lib/auto/hook.mjs'", "npx eslint@npm:node@22 scripts/lib/auto/hook.mjs", "npx someone/eslint scripts/lib/auto/hook.mjs", "npx --package=node@22 eslint scripts/lib/auto/hook.mjs",
    ...["XDG_CONFIG_HOME", "HOME", "PMX_AUTO_HOME", "PMX_AUTO_RUN", "GIT_DIR", "GIT_COMMON_DIR", "GIT_WORK_TREE"].flatMap((v) => [
      `${v}=/tmp/x scripts/review plan demo`, `env ${v}=/tmp/x scripts/review plan demo`, `export ${v}=/tmp/x; scripts/review plan demo`, `export ${v}=/tmp/x && scripts/review plan demo`,
      `unset ${v}; scripts/review plan demo`, `${v}=/tmp/x bash scripts/review plan demo`, `${v}=/tmp/x bash -c 'scripts/review plan demo'`, `bash -c '${v}=/tmp/x scripts/review plan demo'`,
    ]),
    "env -i PATH=/usr/bin scripts/review plan demo", "env -u XDG_CONFIG_HOME scripts/review code", "HOME=/tmp/x; scripts/review code", "cd scripts && XDG_CONFIG_HOME=/tmp/x ./review plan demo",
    "XDG_CONFIG_HOME=/tmp/x timeout 300 scripts/review plan demo", "XDG_CONFIG_HOME=/tmp/x node scripts/lib/review/main.mjs plan demo", "XDG_CONFIG_HOME=/tmp/x scripts/cross-review code", "XDG_CONFIG_HOME=/tmp/x scripts/pmx-auto prepare --tasks t.json",
  ];
  for (const c of blocked) assert.equal(typeof bash(c), "string", c);
  const open = [
    `cat ${file}`, `grep codex ${file}`, "scripts/review plan demo", "scripts/review subscription --again", "timeout 300 scripts/review code demo", "CROSS_REVIEW_TIMEOUT_MS=300000 scripts/review code demo",
    "cat scripts/lib/auto/hook.mjs", "git diff scripts/lib/auto/hook.mjs", "node --check scripts/lib/auto/hook.mjs", "npx eslint scripts/lib/auto/hook.mjs", "npx -y prettier@3 --check scripts/lib/auto/hook.mjs", "npx biome check scripts/lib/auto/hook.mjs", "npx eslint --max-warnings 0 scripts/lib/guard.mjs scripts/lib/auto/hook.mjs", "time cat scripts/lib/auto/hook.mjs", "GIT_NO_REPLACE_OBJECTS=1 scripts/review plan demo", "HOME=/tmp/x npm test; scripts/review plan demo", "XDG_CONFIG_HOME=/tmp/x node --test scripts/test/review.test.mjs", "scripts/pmx-auto prepare --tasks t.json",
  ];
  for (const c of open) assert.equal(bash(c), null, c);
  assert.equal(decide({ tool_name: "Read", tool_input: { file_path: file } }, ctx), null);
});

test("nothing-sent-before-yes: without an answer or with a no, no review starts codex; a yes sends one review each", () => {
  const dir = project();
  const fake = tools();
  for (const answer of [null, "no"]) {
    if (answer) saveAnswer(dir, answer);
    for (const args of [["plan", "demo"], ["code", "demo"]]) {
      const r = review(dir, [...args, "--reviewers", "3"], fake);
      assert.equal(r.status, 0, r.stderr);
      assert.equal(codexSeats(r).length, 0);
    }
  }
  assert.equal(fake.execs(), 0);
  saveAnswer(dir, "yes");
  for (const [i, stage] of ["plan", "code"].entries()) {
    const r = review(dir, [stage, "demo", "--reviewers", "3"], fake);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(codexSeats(r).length, 1, r.stdout);
    assert.equal(fake.execs(), i + 1);
  }
  const record = readFileSync(path.join(dir, "product/features/demo/cross-review.md"), "utf8");
  assert.equal(record.match(/codex says: missing error case/g).length, 2);
  // That yes is for scripts/review: the command that asks every listed model does not take Codex along.
  const other = { name: "other", provider: "openai-compatible", model: "m", baseUrl: "http://127.0.0.1:9", keyEnv: "LOCAL_API_KEY" };
  const listed = project({ crossReview: { enabled: true, reviewers: [other] } });
  saveAnswer(listed, "yes");
  const all = spawnSync(path.join(repo, "scripts/cross-review"), ["plan", "demo"], { cwd: listed, encoding: "utf8", env: { ...process.env, PATH: fake.path } });
  assert.match(all.stdout + all.stderr, /other/, "control: it ran");
  assert.equal(fake.execs(), 2);
});

test("nothing-sent-before-yes: the person's no also stops a Codex the project turned on, and the record says so", () => {
  const dir = project(codexOn);
  const fake = tools();
  assert.equal(codexSeats(review(dir, ["plan", "demo"], fake)).length, 1, "control: without an answer the project's setting holds");
  assert.equal(fake.execs(), 1);
  saveAnswer(dir, "no");
  for (const stage of ["plan", "code"]) {
    const r = review(dir, [stage, "demo", "--reviewers", "3"], fake);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(rowsOf(r.stdout).some((s) => /Claude/.test(s.by) && /chose not to use Codex/.test(s.note)), r.stdout);
  }
  const all = spawnSync(path.join(repo, "scripts/cross-review"), ["plan", "demo"], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: fake.path } });
  assert.match(all.stdout, /codex: the person chose not to use Codex/);
  assert.equal(fake.execs(), 1);
});

test("nothing-sent-before-yes: an answer that cannot be read, or a no to an older question, is not taken for no answer", () => {
  const dir = project(codexOn);
  const file = userConfigFile();
  const stays = (why) => {
    const fake = tools();
    const r = review(dir, ["code", "demo", "--reviewers", "3"], fake);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(rowsOf(r.stdout).some((s) => /Claude/.test(s.by) && s.note.includes(why)), r.stdout);
    const all = spawnSync(path.join(repo, "scripts/cross-review"), ["plan", "demo"], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: fake.path } });
    assert.ok(all.stdout.includes(`codex: `) && all.stdout.includes(why), all.stdout + all.stderr);
    assert.equal(fake.execs(), 0);
  };
  saveAnswer(dir, "no");
  const good = readJson(file);
  const old = structuredClone(good);
  for (const e of Object.values(old.subscriptionReviewers)) e.asked = 0;
  writeJson(file, old);
  stays("chose not to use Codex");
  assert.ok(asked(review(dir, ["subscription", "--again"], tools())));
  try {
    writeFileSync(file, "{ not json");
    stays("could not be read");
  } finally {
    writeJson(file, good);
  }
});

test("one-seat: Codex takes one seat, never the bugs seat of a code review and never the only one, after the project's own models", () => {
  const dir = project();
  saveAnswer(dir, "yes");
  for (const [n, want] of [[1, 0], [2, 1], [5, 1]]) {
    const fake = tools();
    for (const stage of ["plan", "code"]) assert.equal(codexSeats(review(dir, [stage, "demo", "--reviewers", String(n)], fake)).length, want, `${stage} ${n}`);
    assert.equal(fake.execs(), want * 2);
  }
  const code = rowsOf(review(dir, ["code", "demo", "--reviewers", "3"], tools()).stdout);
  assert.match(code.find((s) => s.id === "bugs-1").by, /Claude/);
  // A model with no key: its seat goes to Claude and the note names it, so the order of the seats shows without a network.
  const other = { name: "other", provider: "openai-compatible", model: "m", baseUrl: "http://127.0.0.1:9", keyEnv: "LOCAL_API_KEY" };
  const mixed = project({ crossReview: { enabled: true, reviewers: [other] } });
  saveAnswer(mixed, "yes");
  const seats = rowsOf(review(mixed, ["code", "demo", "--reviewers", "3"], tools()).stdout);
  assert.match(seats[1].note, /replaced other/);
  assert.match(seats[2].by, /codex/i);
  const fake = tools();
  const one = rowsOf(review(mixed, ["plan", "demo", "--reviewers", "1"], fake).stdout);
  assert.equal(one.length, 1);
  assert.match(one[0].note, /replaced other/, "the project's model keeps the only seat");
  assert.equal(fake.execs(), 0);
  const listed = project(codexOn);
  saveAnswer(listed, "yes");
  assert.equal(codexSeats(review(listed, ["code", "demo", "--reviewers", "5"], tools())).length, 1, "already in the project's list");
});

test("claude-instead: whenever Codex cannot answer, Claude takes the seat, the record says why and the review ends well", () => {
  const cases = {
    "not installed": [{ login: null }, 0],
    "not logged in": [{ login: "echo 'Not logged in' >&2; exit 1" }, 0],
    "API key": [{ login: `echo '${API_KEY_LINE}' >&2` }, 0],
    "codex exit 9: usage limit": [{ exec: "echo 'usage limit' >&2; exit 9" }, 1],
    "empty answer": [{ exec: "exit 0" }, 1],
  };
  for (const [why, [how, execs]] of Object.entries(cases)) {
    const dir = project();
    saveAnswer(dir, "yes");
    const fake = tools(how);
    const r = review(dir, ["code", "demo", "--reviewers", "3"], fake);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(codexSeats(r).length, 0, why);
    const record = readFileSync(path.join(dir, "product/features/demo/cross-review.md"), "utf8");
    assert.ok(rowsOf(record).some((s) => /Claude/.test(s.by) && s.note.includes(why)), `${why}: ${record}`);
    assert.ok(!(record + r.stdout + r.stderr).includes("sk-proj"));
    assert.equal(fake.execs(), execs, why);
  }
  const shut = tools();
  chmodSync(path.join(shut.bin, "codex"), 0o644);
  assert.match(review(project(), ["subscription"], shut).stdout, /no question: codex could not be started/);
  const dir = project();
  saveAnswer(dir, "yes");
  assert.match(review(dir, ["code", "demo", "--reviewers", "3"], shut).stdout, /codex could not be started/);
  writeFileSync(path.join(dir, "src/app.js"), "export const a = 'TOPSECRET';\n");
  const fake = tools();
  const r = review(dir, ["code", "demo", "--reviewers", "3"], fake);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /not sent: gitleaks found a secret/);
  assert.equal(fake.execs(), 0);
});

const until = async (done) => { for (let i = 0; i < 200 && !done(); i += 1) await new Promise((ok) => setTimeout(ok, 50)); };
// A killed process still answers until its parent collects it, a moment later on a busy machine: wait with until().
const gone = (pid) => { try { process.kill(pid, 0); return false; } catch (e) { return e.code === "ESRCH"; } };

test("claude-instead: past the time limit codex is cut with every process it started", async () => {
  const dir = project();
  saveAnswer(dir, "yes");
  const pid = path.join(tempDir("sub-pid-"), "pid");
  // Like the installed codex: a wrapper whose real program is a child that ignores the signals it gets.
  const fake = tools({ exec: `sh -c 'trap "" TERM INT HUP; echo $$ > "${pid}"; while :; do sleep 1; done' &\nwait` });
  const r = review(dir, ["code", "demo", "--reviewers", "3"], fake, { CROSS_REVIEW_TIMEOUT_MS: "8000" }); // also the login check's limit: long enough on a busy machine
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /timed out after 8000 ms/);
  const child = Number(readFileSync(pid, "utf8"));
  assert.ok(child > 1);
  await until(() => gone(child));
  assert.ok(gone(child), "the child ended too");
});

test("claude-instead: a review that is stopped takes codex and what it started with it", async () => {
  const dir = project();
  saveAnswer(dir, "yes");
  const pid = path.join(tempDir("sub-pid-"), "pid");
  const fake = tools({ exec: `sh -c 'trap "" TERM INT HUP; echo $$ > "${pid}"; while :; do sleep 1; done' &\nwait` });
  const r = spawn(script, ["code", "demo", "--reviewers", "3"], { cwd: dir, stdio: "ignore", env: { ...process.env, ...ATTENDED, PATH: fake.path } });
  const ended = new Promise((resolve) => r.on("exit", (code, signal) => resolve(signal)));
  await until(() => existsSync(pid) && readFileSync(pid, "utf8").trim());
  const child = Number(readFileSync(pid, "utf8"));
  assert.ok(child > 1);
  assert.ok(!gone(child), "control: it runs");
  r.kill("SIGTERM");
  assert.equal(await ended, "SIGTERM");
  await until(() => gone(child));
  assert.ok(gone(child));
});

test("claude-instead: every reviewer is told which changed files Codex did not get, and Claude reads them", () => {
  const dir = project();
  const claude = (r) => r.stdout.slice(r.stdout.indexOf("### Claude sub-agent briefs"));
  put(dir, ".npmrc", "registry=https://example.com/\n");
  assert.doesNotMatch(claude(review(dir, ["code", "demo", "--reviewers", "3"], tools())), /Read them yourself/, "no outside model: nothing was held back");
  saveAnswer(dir, "yes");
  const fake = tools();
  const r = review(dir, ["code", "demo", "--reviewers", "3"], fake);
  assert.match(fake.prompt(), /not shown to you[^\n]*"\.npmrc"/);
  assert.equal(claude(r).match(/Read them yourself[^\n]*"\.npmrc"/g)?.length, 2, r.stdout);
  assert.match(claude(r), /do not open a \.env file/, "the agent never reads one");
  put(dir, ".npmrc", "TOPSECRET\n");
  assert.ok(!review(dir, ["code", "demo", "--reviewers", "3"], fake).stdout.includes("TOPSECRET"));
});

// The filesystem part of the permission profile: { path: "read" | "deny" }.
function readRules(args) {
  const value = args.find((a) => a.startsWith("permissions.") && a.includes(".filesystem="));
  assert.ok(value, args.join(" "));
  return Object.fromEntries([...value.matchAll(/"((?:[^"\\]|\\.)*)"="(\w+)"/g)].map((m) => [m[1], m[2]]));
}

test("reads-only-its-folder: codex gets no config of the person, may read only its own folder and system files, and an unknown setting is an error", () => {
  const own = path.join(process.env.HOME, ".codex");
  const moved = tempDir("sub-codex-home-");
  mkdirSync(own, { recursive: true });
  for (const [env, home] of [[{}, own], [{ CODEX_HOME: moved }, moved]]) {
    const dir = project();
    saveAnswer(dir, "yes");
    const fake = tools();
    review(dir, ["code", "demo", "--reviewers", "3"], fake, { ...env, OPENAI_API_KEY: "sk-x", GH_TOKEN: "t", SOME_SECRET: "s" });
    assert.deepEqual(fake.env().filter((k) => /KEY|TOKEN|SECRET|CLAUDE|XDG|GIT/.test(k)), [], "only its login reaches it");
    const args = fake.args();
    for (const a of ["--ignore-user-config", "--strict-config", "--ephemeral"]) assert.ok(args.includes(a), a);
    for (const a of ["-s", "--sandbox", "--add-dir"]) assert.ok(!args.includes(a), a);
    const rules = readRules(args);
    const readable = Object.entries(rules).filter(([, how]) => how !== "deny").map(([p]) => p);
    const given = args[args.indexOf("-C") + 1];
    assert.equal(readable.length, 2, JSON.stringify(rules));
    assert.ok(readable.includes(":minimal"));
    assert.equal(path.basename(readable.find((p) => p !== ":minimal")), path.basename(given), "only the folder it was given");
    assert.equal(rules[home], "deny", JSON.stringify(rules));
    for (const p of ["/tmp", "/private/tmp", "/var/tmp", "/private/var/tmp"]) assert.equal(rules[p], "deny", `${p}: :minimal alone leaves the shared temp folders open`);
    const profile = args.find((a) => a.startsWith("default_permissions="));
    assert.ok(args.some((a) => a.startsWith(`permissions.${JSON.parse(profile.split("=")[1])}.filesystem=`)), "the profile it defines is the one it uses");
    assert.ok(args.includes(`permissions.${JSON.parse(profile.split("=")[1])}.network.enabled=false`));
  }
});

test("reads-only-its-folder: a codex that does not know the limits is not called again without them", () => {
  const dir = project();
  saveAnswer(dir, "yes");
  const fake = tools({ exec: "echo 'unknown configuration field `permissions`' >&2; exit 1" });
  const r = review(dir, ["code", "demo", "--reviewers", "3"], fake);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fake.execs(), 1);
  assert.equal(codexSeats(r).length, 0);
  assert.match(r.stdout, /unknown configuration field/);
});

// ---------- autonomous work ----------

// One typed /pmx-auto and its start screen. prepare(data) returns the process; start() answers [start] to its screen.
function startScreen(lang, config = {}) {
  const dir = project({ docsLanguage: lang, git: { autoMerge: true }, ...config });
  const bin = tempDir("sub-gh-");
  exe(path.join(bin, "gh"), "#!/bin/sh\nexit 1\n"); // a started runner ends at once, and there is nothing to freeze
  const env = { ...ATTENDED, PMX_AUTO_HOME: process.env.PMX_AUTO_HOME };
  assert.equal(onPrompt({ prompt: "/pmx-auto all", prompt_id: "p1", session_id: "s1" }, env, dir), null);
  const p = paths(stateDir(dir));
  const s = textOf(lang).start;
  return {
    dir, p, s,
    prepare(data = {}) {
      const file = path.join(tempDir("sub-tasks-"), "tasks.json");
      writeFileSync(file, JSON.stringify({ tasks: [{ id: "T-1", title: "Login", why: "w" }], ...data }));
      return spawnSync(process.execPath, [path.join(repo, "scripts/lib/auto/main.mjs"), "prepare", "--tasks", file, "--root", dir], { encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
    },
    start(screen) {
      const saved = process.env.PATH;
      process.env.PATH = `${bin}:${saved}`;
      try {
        onAnswer({ tool_name: "AskUserQuestion", prompt_id: "p1", session_id: "s1", cwd: dir, tool_input: { questions: [{ question: screen }] }, tool_response: { answers: { [screen]: s.start } } }, env, dir);
      } finally {
        process.env.PATH = saved;
      }
      return readJson(p.approval);
    },
  };
}
const screenOf = (r, s) => r.stdout.slice(r.stdout.indexOf(`\n${s.question}\n`) + 1).trimEnd();

test("auto-as-approved: the start screen says Codex reviews, what it gets and that it uses the subscription, and the start approves it", () => {
  for (const lang of LANGS) {
    const t = startScreen(lang);
    saveAnswer(t.dir, "yes");
    const r = t.prepare();
    assert.equal(r.status, 0, r.stderr);
    const line = screenOf(r, t.s).split("\n").find((l) => l.includes("Codex"));
    assert.match(line ?? "", { ko: /한 자리.*코드와 요청한 글.*OpenAI.*구독 한도/, en: /one seat.*code and your request.*OpenAI.*subscription/, zh: /一个席位.*代码和你的请求.*OpenAI.*订阅额度/ }[lang], lang);
    assert.equal(runFromApproval(t.start(screenOf(r, t.s))).codex, "yes", "the run goes by the approved screen");
  }
});

test("auto-as-approved: left out when the person says so, and never turned on by the task file", () => {
  const t = startScreen("en");
  saveAnswer(t.dir, "yes");
  const r = t.prepare({ subscription: false });
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /Codex/);
  assert.notEqual(t.start(screenOf(r, t.s)).codex, "yes");
  for (const answer of ["no", null]) {
    const x = startScreen("en");
    if (answer) saveAnswer(x.dir, answer);
    assert.doesNotMatch(x.prepare().stdout, /Codex/, "no line without a yes");
    const on = x.prepare({ subscription: true });
    assert.notEqual(on.status, 0);
    assert.match(on.stderr, /subscription/);
  }
});

test("auto-as-approved: the screen says so when the task file also turns off a Codex that the project turned on", () => {
  for (const lang of LANGS) {
    const t = startScreen(lang, codexOn);
    const r = t.prepare({ subscription: false });
    assert.match(screenOf(r, t.s), /Codex.*crossReview|crossReview.*Codex/, lang);
    assert.equal(runFromApproval(t.start(screenOf(r, t.s))).codex, "no", "the run goes by the approved screen");
    assert.doesNotMatch(t.prepare().stdout, /Codex/);
  }
});

// The real runner loop with fake gh, claude and codex; the gh answers with a passing CI unless a test says otherwise.
const check = (name, conclusion) => JSON.stringify({ name, status: "completed", conclusion, details_url: "https://github.com/o/r/actions/runs/1/job/55" });
const ci = (how) => `${check("Verify (scripts/verify)", how)}\n${check("Verify (base checks)", "success")}\n`;
const FOUND = '{"findings":[],"resolved":[]}';
const big = (s) => `${s}\n`.repeat(20); // a change too large to go without reviewers

function runnerFor({ ids = ["T-1"], codex, answer, fake = tools({ exec: `printf '%s' '${FOUND}' > "$out"` }), play, config = {} }) {
  const origin = path.join(tempDir("sub-origin-"), "o.git");
  gitIn(os.tmpdir())("init", "-q", "--bare", "-b", "main", origin);
  const text = JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, autoMerge: true }, ...config });
  const dir = project({}, { "workflow.config.json": text, ".gitignore": ".pmaster/\n", ".github/workflows/ci.yml": "jobs:\n  base:\n    name: Verify (base checks)\n" });
  const g = gitIn(dir);
  g("checkout", "-q", "--", ".");
  g("remote", "add", "origin", origin);
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  if (answer) saveAnswer(dir, answer);
  const logs = tempDir("sub-logs-");
  writeFileSync(path.join(logs, "ci"), ci("success"));
  exe(path.join(fake.bin, "gh"), `#!/bin/bash
for last; do :; done
case "$*" in
  "pr create"*) echo x >> "${logs}/prs"; echo "https://example.com/o/r/pull/$(grep -c x "${logs}/prs")" ;;
  *check-runs*) sha=$(sed -E 's#.*commits/([0-9a-f]+)/.*#\\1#' <<< "$*"); if [ -f "${logs}/ci-$sha" ]; then cat "${logs}/ci-$sha"; else cat "${logs}/ci"; fi ;;
  "pr merge"*) git -C "${dir}" push -q origin "$last:refs/heads/main" && echo "$last" > "${logs}/merged-$3" ;;
  "pr view"*) [ -f "${logs}/merged-$3" ] && echo "{\\"state\\":\\"MERGED\\",\\"mergeCommit\\":{\\"oid\\":\\"$(cat "${logs}/merged-$3")\\"}}" ;;
esac
exit 0
`);
  exe(path.join(fake.bin, "claude"), `#!/bin/bash\nprintf '%s\\n' "$(cat)" >> "${path.join(fake.bin, "claude-prompts")}"\necho '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":${FOUND}}'\n`);
  const frozen = path.join(tempDir("sub-frozen-"), "frozen");
  for (const f of ["verify", "audit-run", "worktree-deps", "check-secrets"]) exe(path.join(frozen, "scripts", f), "#!/bin/bash\necho 'verify: VERIFIED'\n");
  writeFileSync(path.join(frozen, "workflow.config.json"), text);
  const tasks = ids.map((id) => ({ id, title: `task ${id}`, why: "", depends: [], status: "todo", shas: [] }));
  const run = { id: RUN, status: "running", words: "the person's request", reviewers: "3", lang: "en", codex, tasks, merged: [], autoMerge: true, mainCi: "success", mainSha: g("rev-parse", "HEAD"), mainAt: Date.now(), repo: "o/r", frozenDir: frozen, frozenHash: hashDir(frozen), startedAt: new Date().toISOString() };
  const r = new Runner(dir, "resume");
  Object.assign(r, { run, runDir: r.p.runDir(run.id), approval: { by: "person", runId: run.id }, report() {} });
  mkdirSync(r.runDir, { recursive: true });
  const seen = {};
  r.leader = async (task, wt) => {
    const n = (seen[task.id] = (seen[task.id] ?? 0) + 1);
    Object.assign(task, { leaderBlocked: null, sessionId: "s" });
    if (n > 3) { setStop(r.dir, "end of the test"); return { ok: true, text: "DONE" }; }
    const files = { [`product/features/${task.id}/acceptance.json`]: JSON.stringify({ feature: task.id, items: [{ id: "a", description: "d", verify: "true" }] }), [`${task.id}-${n}.js`]: big(task.id), ...play?.files, ...play?.filesOf?.[task.id] };
    for (const [f, t] of Object.entries(files)) put(wt, f, t);
    gitIn(wt)("add", "-A");
    gitIn(wt)("commit", "-qm", "work");
    // CI fails on the first rounds the test names, so the same task is reviewed again after a fix.
    if (n <= (play?.failing ?? 0)) writeFileSync(path.join(logs, `ci-${gitIn(wt)("rev-parse", "HEAD")}`), ci("failure"));
    return { ok: true, text: "DONE" };
  };
  const stored = () => {
    const base = path.join(r.runDir, "reviews");
    return existsSync(base) ? readdirSync(base).flatMap((sha) => readdirSync(path.join(base, sha)).map((f) => readJson(path.join(base, sha, f)))) : [];
  };
  return { r, run, dir, fake, stored, async go() {
    const [log, PATH] = [console.log, process.env.PATH];
    console.log = () => {};
    process.env.PATH = `${fake.bin}:${PATH}`;
    try {
      await r.pass();
    } finally {
      console.log = log;
      process.env.PATH = PATH;
    }
    assert.deepEqual(run.tasks.map((t) => t.status), ids.map(() => "merged"), run.tasks.map((t) => t.heldReason).join());
  } };
}

test("auto-as-approved: the approved value holds for the runner and the leader's plan review, whatever is saved later", async () => {
  const lead = (x) => {
    writeJson(x.r.p.run, x.run);
    return codexSeats(review(x.dir, ["plan", "demo", "--reviewers", "5"], x.fake, { PMX_AUTO_RUN: RUN })).length;
  };
  const yes = runnerFor({ codex: "yes", answer: "no" });
  await yes.go();
  assert.equal(yes.fake.execs(), 1, "approved, then changed to no");
  assert.equal(yes.stored().filter((x) => x.kind === "external").length, 1);
  assert.equal(lead(yes), 1);
  for (const codex of ["no", undefined]) {
    const x = runnerFor({ codex, answer: "yes" });
    await x.go();
    assert.equal(lead(x), 0, String(codex));
    assert.equal(x.fake.execs(), 0, `not approved (${codex}), then changed to yes`);
  }
});

test("auto-as-approved: a no on the start screen also stops a Codex the project turned on, for reviews and the leader's questions", async () => {
  const { decide: views } = await import("../lib/auto/main.mjs");
  const x = runnerFor({ codex: "no", config: codexOn });
  await x.go();
  const PATH = process.env.PATH;
  process.env.PATH = `${x.fake.bin}:${PATH}`;
  try {
    await views(x.dir, x.run, "which one?", { runner: async () => ({ ok: true, text: "a" }) });
  } finally {
    process.env.PATH = PATH;
  }
  // The two review commands of that run's session go by the same approval, whatever is saved; so does an unknown run.
  saveAnswer(x.dir, "yes");
  writeJson(x.r.p.run, x.run);
  for (const [id, saved] of [[RUN, "yes"], ["20260101-000000", "no"], ["20260101-000000", "yes"]]) {
    saveAnswer(x.dir, saved);
    for (const cmd of ["scripts/review", "scripts/cross-review"]) {
      const r = spawnSync(path.join(repo, cmd), ["plan", "demo"], { cwd: x.dir, encoding: "utf8", env: { ...process.env, PATH: x.fake.path, PMX_AUTO_RUN: id } });
      assert.equal(r.status, 0, r.stderr);
      assert.equal(x.fake.execs(), 0, `${cmd} ${id}: ${r.stdout}`);
    }
  }
});

test("auto-as-approved: a resume that could not read origin sends nothing to Codex, as nobody could check the yes in run.json", () => {
  for (const [unread, seats] of [[false, 1], [true, 0]]) {
    const x = runnerFor({ codex: "yes" });
    x.r.restore({ run: x.run, reviews: {}, found: x.run, unread });
    writeJson(x.r.p.run, x.run);
    const r = review(x.dir, ["plan", "demo", "--reviewers", "5"], x.fake, { PMX_AUTO_RUN: RUN });
    assert.equal(codexSeats(r).length, seats, `unread: ${unread}`);
    assert.equal(x.fake.execs(), seats);
  }
  const listed = runnerFor({ codex: "yes", config: codexOn });
  listed.r.restore({ run: listed.run, reviews: {}, found: listed.run, unread: true });
  writeJson(listed.r.p.run, listed.run);
  const r = review(listed.dir, ["plan", "demo", "--reviewers", "5"], listed.fake, { PMX_AUTO_RUN: RUN });
  assert.equal(listed.fake.execs(), 0, "also not the one the project turned on");
  assert.match(r.stdout, /could not be read/, "the record does not say that the person chose this");
});

test("auto-codex-seat: Codex reads a task's first review only, and never the bugs seat", async () => {
  const x = runnerFor({ codex: "yes", ids: ["T-1", "T-2"], play: { failing: 1 } });
  await x.go();
  assert.equal(x.fake.execs(), 2, "one for each task");
  const outside = x.stored().filter((s) => s.kind === "external");
  assert.deepEqual(outside.map((s) => s.round), [1, 1]);
  assert.ok(outside.every((s) => s.perspective !== "bugs"));
  assert.ok(x.stored().some((s) => s.round === 2), "control: there was a second review");
  assert.match(x.fake.prompt(), /the person's request/);
});

test("auto-codex-seat: a wrong entry in the project's list is logged and takes no seat, and one without its key is not called", async () => {
  const model = (name, keyEnv) => ({ name, provider: "openai-compatible", model: "m", baseUrl: "http://127.0.0.1:9", keyEnv });
  const x = runnerFor({ config: { crossReview: { enabled: true, reviewers: [{ name: "old", provider: "gemini" }, model("away", "SUB_TEST_API_KEY"), model("other", "LOCAL_API_KEY")] } } });
  process.env.SUB_TEST_API_KEY = "sub-test-key";
  try {
    await x.go();
  } finally {
    delete process.env.SUB_TEST_API_KEY;
  }
  assert.match(readFileSync(path.join(x.r.runDir, "log.jsonl"), "utf8"), /"event":"models-not-used","why":\["old: model is required"\]/);
  const why = Object.fromEntries(x.stored().map((s) => [s.seat, s.why]));
  assert.match(why["fresh-2"], /fetch failed/, "its key was found, and nothing listens there");
  assert.match(why["goal-3"], /^no API key: set LOCAL_API_KEY /);
});

test("auto-codex-seat: one failure ends it for the run, and the record and the report say why Claude took over", async () => {
  const failing = { "usage limit reached": { exec: "echo 'usage limit reached' >&2; exit 1" }, "API key": { login: `echo '${API_KEY_LINE}' >&2` } };
  for (const [why, how] of Object.entries(failing)) {
    const x = runnerFor({ codex: "yes", ids: ["T-1", "T-2"], fake: tools(how) });
    await x.go();
    assert.equal(x.fake.execs(), how.exec ? 1 : 0, "the next task's first review does not try again");
    const replaced = x.stored().filter((s) => s.replaced);
    assert.equal(replaced.length, 1);
    assert.equal(replaced[0].kind, "claude");
    assert.match(x.run.tasks[1].codexReplaced, /failed earlier/, "the report does not leave the next task looking as if Codex read it");
    assert.ok(x.run.tasks[1].codexReplaced.includes(why), "with the reason");
    assert.ok(replaced[0].why.includes(why), JSON.stringify(replaced[0]));
    const { body } = buildReport({ ...x.run, status: "done", endedAt: new Date().toISOString() }, { repo: "o/r" });
    assert.ok(body.split("\n").some((l) => /Codex/.test(l) && l.includes(why)), body);
    assert.ok(!(body + JSON.stringify(x.stored())).includes("sk-proj"));
  }
});

test("auto-codex-seat: what Codex gets has no key file, .env file or earlier review record", async () => {
  const x = runnerFor({ codex: "yes", play: { files: { "server.pem": "PEMTEXT\n", ".env.production": "ENVTEXT=1\n", "product/features/T-1/cross-review.md": "EARLIERTEXT\n", "docs/한글.md": "KEPTTEXT\n" } } });
  await x.go();
  const sent = x.fake.prompt();
  for (const text of ["PEMTEXT", "ENVTEXT", "EARLIERTEXT"]) assert.ok(!sent.includes(text), text);
  assert.match(sent, /KEPTTEXT/, "control: the rest of the change is there");
  assert.match(sent, /T-1-1\.js/);
});

test("auto-codex-seat: a failure in the leader's plan review counts too, and one in the runner stops the leader's", async () => {
  const lead = (x, fake) => review(x.dir, ["plan", "demo", "--reviewers", "5"], fake, { PMX_AUTO_RUN: RUN });
  const first = runnerFor({ codex: "yes" });
  writeJson(first.r.p.run, first.run);
  assert.match(lead(first, tools({ exec: "exit 9" })).stdout, /codex exit 9/);
  await first.go();
  assert.equal(first.fake.execs(), 0, "the runner knows");
  assert.match(first.run.tasks[0].codexReplaced, /failed earlier.*codex exit 9/);
  const second = runnerFor({ codex: "yes", fake: tools({ exec: "exit 9" }) });
  await second.go();
  writeJson(second.r.p.run, second.run);
  const later = tools();
  assert.equal(codexSeats(lead(second, later)).length, 0);
  assert.equal(later.execs(), 0);
  // When the failure cannot be kept for the run, the review still ends well and the note says so.
  const third = runnerFor({ codex: "yes" });
  writeJson(third.r.p.run, third.run);
  const r = lead(third, tools({ exec: `mkdir "${path.join(third.r.runDir, "codex-failed")}"
exit 9` }));
  assert.match(r.stdout, /codex exit 9[^|]*not kept for the run/);
  assert.equal(r.status, 0, r.stderr);
});

test("auto-codex-seat: a secret in one task is not a failure, and a review cut off before Codex was asked still asks it", async () => {
  const held = runnerFor({ codex: "yes", ids: ["T-1", "T-2"], play: { filesOf: { "T-1": { "notes.md": "TOPSECRET\n" } } } });
  await held.go();
  assert.equal(held.fake.execs(), 1, "the second task still has its Codex");
  assert.match(held.run.tasks[0].codexReplaced, /not sent/);
  assert.equal(held.run.tasks[1].codexReplaced, undefined);
  const cut = runnerFor({ codex: "yes" });
  Object.assign(cut.run.tasks[0], { need: 3 }); // saved before the reviewers were started
  await cut.go();
  assert.equal(cut.fake.execs(), 1);
});

test("auto-codex-seat: the reviewers are told which files Codex did not get, and Claude reads them", async () => {
  const x = runnerFor({ codex: "yes", play: { files: { ".npmrc": "registry=https://example.com/\n", "product/features/T-1/cross-review.md": "EARLIER\n" } } });
  await x.go();
  assert.match(x.fake.prompt(), /not shown to you[^\n]*"\.npmrc"/);
  const claude = readFileSync(path.join(x.fake.bin, "claude-prompts"), "utf8");
  assert.match(claude, /Read them yourself[^\n]*"\.npmrc"/);
  assert.doesNotMatch(claude, /Read them yourself[^\n]*cross-review/, "earlier opinions are not pointed out");
});
