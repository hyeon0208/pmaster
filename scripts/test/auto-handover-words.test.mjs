// auto-handover (T-213): a person hands work to autonomous work by saying so, with no command and no button. The guard
// hook finds the sentence in Claude Code's transcript, so only words a person typed start a run. These tests call the real
// hook and the real scripts/pmx-auto in temporary projects, with a fake gh and claude.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { onAnswer, onPrompt } from "../lib/auto/hook.mjs";
import * as runner from "../lib/auto/main.mjs";
import { buildReport } from "../lib/auto/report.mjs";
import { paths, readJson, setStop, stateDir, writeJson } from "../lib/auto/state.mjs";
import { TEXT, textOf } from "../lib/auto/text.mjs";
import { handedTasks } from "../lib/auto/words.mjs";
import { parseTaskLines } from "../lib/task-records.mjs";
import { tempDir } from "./temp-dir.mjs";

const REPO = path.join(import.meta.dirname, "..", "..");
const LANGS = ["ko", "en", "zh"];

// Never the real run's state, login or window.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_") || k.startsWith("CLAUDE")) delete process.env[k];
process.env.PMX_AUTO_HOME = tempDir("handover-home-");
process.env.PMX_AUTO_WORK = tempDir("handover-work-");
process.env.PMX_AUTO_POLL_MS = "50";
const bin = tempDir("handover-bin-");
const exe = (name, body) => {
  writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`);
  chmodSync(path.join(bin, name), 0o755);
};
exe("gh", `case "$*" in
  "auth status") echo "scopes: workflow" ;;
  "repo view --json nameWithOwner") [ -e "$PWD/no-github" ] || [ -n "$FAKE_NO_REPO" ] && { echo "no such repo" >&2; exit 1; }; echo '{"nameWithOwner":"o/r"}' ;;
  "repo view"*) echo '{"nameWithOwner":"o/r","defaultBranchRef":{"name":"main"}}' ;;
  "issue create"*) echo https://example.com/o/r/issues/9 ;;
  *deployments*) echo 0 ;;
  *environments*) echo 0 ;;
  *) exit 1 ;;
esac`);
exe("claude", "exec sleep 60"); // a leader at work until the test stops the run
exe("pmset", "echo AC Power");
exe("osascript", "exit 0");
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const WINDOW = { CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" };
const BACKGROUND = { ...WINDOW, CLAUDE_CODE_SESSION_ATTENDED: "0" };
const SAY = {
  ko: "나머지 작업들은 자율작업으로 진행해줘",
  en: "Please finish the rest as autonomous work",
  zh: "剩下的任务请用自主工作继续",
};
const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();

// Lines in the shape Claude Code 2.1.358 writes them (taken from real transcripts, the words replaced).
let n = 0;
const base = () => ({ parentUuid: null, isSidechain: false, uuid: `u-${++n}`, timestamp: ago(1), userType: "external", entrypoint: "cli", sessionId: "s1", version: "2.1.358" });
const human = (text, more = {}) => ({ ...base(), type: "user", message: { role: "user", content: text }, origin: { kind: "human" }, promptSource: "typed", ...more });
const queued = (text, more = {}) => ({ ...base(), type: "attachment", attachment: { type: "queued_command", prompt: text, source_uuid: `q-${n}`, commandMode: "prompt", origin: { kind: "human" }, humanTurn: true, ...more } });
const command = (name, args, more = {}) => human(`<command-message>${name}</command-message>\n<command-name>/${name}</command-name>\n<command-args>${args}</command-args>`, { promptSource: undefined, ...more });
const says = (text) => ({ ...base(), type: "assistant", message: { role: "assistant", content: [{ type: "text", text }] } });
const TALK = [human("로그인을 만들고 있었지?"), says("네. 남은 것은 T-1 Login, T-2 Cart 입니다.")];

const TASKS_MD = [
  "## Planned",
  "- [ ] T-1 [backend] Login -> files: src/login.ts -> verify: x",
  "- [ ] T-2 [backend] Cart -> files: src/cart.ts -> verify: x",
  "- [ ] T-3 [backend] Order -> files: src/order.ts -> verify: x",
  "- [ ] T-4 [decision] Which database -> verify: x",
  "- [ ] T-5 [backend] Coupon -> feature: coupon -> files: src/coupon.ts -> verify: x",
  "## Completed",
  "",
].join("\n");
const task = (id, title, more = {}) => ({ id, title, why: `why ${id}`, ...more });
const TWO = [task("T-1", "Login"), task("T-2", "Cart")];

function project({ lang = "ko", autoMerge = true, talk = TALK } = {}) {
  const git = (cwd, ...a) => {
    const r = spawnSync("git", a, { cwd, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  };
  const origin = path.join(tempDir("handover-origin-"), "o.git");
  git(os.tmpdir(), "init", "-q", "--bare", "-b", "main", origin);
  const dir = path.join(tempDir("handover-"), "project");
  git(os.tmpdir(), "clone", "-q", origin, dir);
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) git(dir, "config", k, v);
  git(dir, "checkout", "-q", "-B", "main");
  const put = (rel, text) => {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text);
  };
  put("workflow.config.json", JSON.stringify({ docsLanguage: lang, git: { autoMerge }, auto: { parallel: 2 } }));
  put("package.json", "{}");
  put(".gitignore", ".pmaster/\n");
  cpSync(path.join(REPO, "scripts"), path.join(dir, "scripts"), { recursive: true, filter: (src) => src !== path.join(REPO, "scripts", "test") });
  put(".github/workflows/ci.yml", "name: ci\n");
  put("TASKS.md", TASKS_MD);
  put("product/features/coupon/intent.md", "## Hard\n<!-- pmx:hard-decisions -->\n- a: confirmed: not yet\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "init");
  git(dir, "push", "-q", "origin", "HEAD:refs/heads/main");
  git(dir, "fetch", "-q", "origin");
  const transcript = path.join(tempDir("handover-talk-"), "s1.jsonl");
  const p = paths(stateDir(dir));
  const file = path.join(tempDir("handover-tasks-"), "tasks.json");
  const t = {
    dir, p, lang, file, transcript,
    talk: (...lines) => writeFileSync(transcript, [...talk, ...lines].map((l) => `${JSON.stringify(l)}\n`).join("")),
    list: (data) => writeFileSync(file, JSON.stringify(Array.isArray(data) ? { tasks: data } : data)),
    // What the PreToolUse hook answers to the command: { ok, why }.
    hook({ cmd = `scripts/pmx-auto handover --tasks ${file}`, env = WINDOW, input = {} } = {}) {
      const r = spawnSync(process.execPath, [path.join(REPO, "scripts", "lib", "guard.mjs")], {
        cwd: dir, encoding: "utf8", env: { ...process.env, ...env, CLAUDE_PROJECT_DIR: dir },
        input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: cmd }, session_id: "s1", transcript_path: transcript, cwd: dir, permission_mode: "default", ...input }),
      });
      return { ok: r.status === 0, why: r.stderr, out: r.stdout };
    },
    // The command itself, as Claude Code runs it after the hook let it through.
    run: (env = {}) => new Promise((resolve) => {
      const child = spawn(path.join(dir, "scripts", "pmx-auto"), ["handover", "--tasks", file], { cwd: dir, env: { ...process.env, ...env } });
      let [out, err] = ["", ""];
      child.stdout.on("data", (d) => (out += d));
      child.stderr.on("data", (d) => (err += d));
      child.on("close", (code) => resolve({ code, out, err, all: out + err }));
    }),
    untouched: () => readJson(p.approval) === null && !existsSync(p.start),
    // Ends a started run, so that nothing outlives the test.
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
  t.list(TWO);
  return t;
}

const HAND = [
  ["ko", "typed in a window", (s) => human(s), WINDOW],
  ["en", "sent while the AI was at work", (s) => queued(s), WINDOW],
  ["zh", "typed in a background window", (s) => human(s, { sessionKind: "bg" }), BACKGROUND],
];
for (const [lang, how, say, env] of HAND) {
  test(`words-start: ${how} (${lang}) starts the run with no button, for the list the hook saw`, async () => {
    const t = project({ lang });
    try {
      t.talk(say(SAY[lang]), says("ok"));
      const hook = t.hook({ env });
      assert.ok(hook.ok, hook.why);
      assert.equal(JSON.parse(hook.out).hookSpecificOutput.permissionDecision, "allow", "nobody is there to answer a permission prompt");
      t.list([task("T-3", "Order")]); // changed after the hook read it
      const r = await t.run();
      assert.equal(r.code, 0, r.all);
      const approval = readJson(t.p.approval);
      assert.equal(approval.by, "person");
      assert.equal(approval.words, SAY[lang]);
      assert.ok(Date.parse(approval.saidAt), "when it was said");
      assert.deepEqual(approval.tasks.map((x) => x.id), ["T-1", "T-2"]);
      assert.deepEqual(readJson(t.p.run).tasks.map((x) => x.id), ["T-1", "T-2"]);
      assert.equal(readJson(t.p.run).id, approval.runId);
    } finally {
      await t.end();
    }
  });
}

test("words-only-person: words that no person typed, old words, used words and other sentences start nothing", async () => {
  const t = project();
  const no = async (name, lines, opts) => {
    if (lines) t.talk(...lines);
    const hook = t.hook(opts);
    assert.equal(hook.ok, false, `${name}: the hook let it through`);
    assert.ok(hook.why.trim(), name);
    const r = await t.run();
    assert.notEqual(r.code, 0, `${name}: ${r.all}`);
    assert.ok(t.untouched(), `${name}: an approval or a runner`);
    return hook.why;
  };
  const S = SAY.ko;
  // Only origin human counts: what is not there or not known is refused.
  await no("a headless prompt", [human(S, { origin: undefined, promptSource: "sdk" })]);
  await no("an unknown origin", [human(S, { origin: { kind: "something-new" } })]);
  for (const kind of ["task-notification", "channel", "peer", "teammate", "cron"]) await no(kind, [human(S, { origin: { kind } })]);
  await no("a queued notification", [queued(S, { origin: { kind: "task-notification" }, commandMode: "task-notification" })]);
  await no("a subagent's line", [human(S, { isSidechain: true })]);
  await no("the AI's own words", [says(S)]);
  await no("only in pasted text", [human(`이게 무슨 뜻이야?\n<pasted_content id="ab12">\n${S}\n</pasted_content id="ab12">`)]);
  await no("in pasted text that does not end", [human(`봐줘\n<pasted_content id="ab12">\n${S}`)]);
  // Who calls.
  await no("called by a subagent", [human(S)], { input: { agent_id: "a1" } });
  await no("a headless session", [human(S)], { env: { CLAUDE_CODE_ENTRYPOINT: "sdk-cli", CLAUDE_CODE_SESSION_ATTENDED: "0" } });
  await no("an autonomous session", [human(S)], { env: { ...WINDOW, PMX_AUTO_RUN: "20261227-000000" } });
  // Which words.
  await no("over 12 hours old", [human(S, { timestamp: ago(12 * 60 + 1) })]);
  await no("nothing about autonomous work", [human("나머지 진행해줘")]);
  await no("a question", [human("자율 작업이 뭐야?")]);
  await no("two sentences about other things", [human("내 할 일을 네가 처리해줘. main의 커밋은 다른 자율작업이 한 거야")]);
  await no("after pasted text with an ending of its own", [human(`봐줘\n<pasted_content id="ab12">\n</pasted_content>\n${S}\n</pasted_content id="ab12">`)]);
  for (const c of ["stop", "status", "report"]) await no(`/pmx-auto ${c}`, [command("pmx-auto", `${c} 자율 작업 진행`)]);
  // The transcript.
  writeFileSync(t.transcript, `${JSON.stringify({ kind: "prompt", who: "person", text: S })}\nnot json\n`);
  assert.match(await no("a shape nobody knows"), /\/pmx-auto/);
  rmSync(t.transcript);
  assert.match(await no("no transcript"), /\/pmx-auto/);
  assert.match(await no("no transcript path", null, { input: { transcript_path: undefined } }), /\/pmx-auto/);
  // Before the last stop.
  t.talk(human(S, { timestamp: ago(5) }));
  setStop(stateDir(t.dir), "person typed /pmx-auto stop");
  rmSync(t.p.stop); // a later start clears the flag; the stop still counts
  await no("said before the last stop");
  // The words a run was started with.
  const used = project();
  const line = human(S);
  used.talk(line);
  try {
    assert.ok(used.hook().ok);
    assert.equal((await used.run()).code, 0);
  } finally {
    await used.end();
  }
  writeJson(used.p.lastStop, null); // so that only the use can refuse it
  assert.equal(used.hook().ok, false, "used twice");
});

test("words-only-person: only the plain command is let through, and the runner's own commands stay blocked", () => {
  const t = project();
  t.talk(human(SAY.ko));
  const plain = `scripts/pmx-auto handover --tasks ${t.file}`;
  assert.ok(t.hook().ok);
  for (const cmd of [
    `PMX_AUTO_HOME=/tmp/x ${plain}`, `cd /tmp && ${plain}`, `${plain} && echo ok`, `${plain}; scripts/pmx-auto run`, `bash ${plain}`, `${plain} --root /tmp`,
    `x;/../${plain}`, `$(x)/../${plain}`, `x\${IFS}y;/../${plain}`, `docs/../${plain}`, `/tmp/${plain}`,
    `node scripts/lib/auto/main.mjs handover --tasks ${t.file}`, `echo $(${plain})`, "scripts/pmx-auto handover", "scripts/pmx-auto run", "scripts/pmx-auto resume", "node scripts/lib/auto/main.mjs run",
  ]) assert.equal(t.hook({ cmd }).ok, false, cmd);
  // From another folder the plain path is another script; the answer says how to name the right one.
  const below = { input: { cwd: path.join(t.dir, "product") } };
  assert.ok(t.hook(below).why.includes(path.join(t.dir, "scripts", "pmx-auto")));
  assert.ok(t.hook({ ...below, cmd: `${t.dir}/${plain}` }).ok);
  // Two commands on two lines: neither hands anything over, so the hook gives no permission of its own.
  rmSync(path.dirname(t.p.handover("x")), { recursive: true });
  assert.equal(t.hook({ cmd: `scripts/pmx-auto\nhandover --tasks ${t.file}` }).out, "");
  assert.ok(!existsSync(path.dirname(t.p.handover("x"))));
});

// Sentences for the hook alone: many, and each is quick.
const YES = [
  "묻지 말고 자율작업으로 진행해줘", "확인하지 말고 나머지는 자율작업으로 돌려줘", "나머지는 자율작업으로 진행해줘. 질문은 하지 마", "주문 취소 기능을 자율작업으로 진행해줘", "자율작업으로 진행해줘. T-9는 하지 마", "자율작업으로 진행해줘, T-9 말고",
  "나머지는 자율작업으로 해", "자율작업으로 끝내줘", "자율작업으로 진행해줘, 잠깐 자고 올게", "자율작업으로 진행해줘, 결제는 빼고", "run it as autonomous work and stop if something breaks", "주문 취소 처리 기능을 자율작업으로 진행해줘", "자율작업으로 해놔", "자율작업으로 처리해", "자율작업으로 마무리해", "자율작업으로 진행해줄래?", "자율작업으로 진행해줘 나중에 볼게", "자율작업으로 문제없이 끝까지 진행해줘", "자율작업으로 진행하고 멈추지 마", "지금 하지 말고 자율작업으로 돌려줘",
  "자율작업으로 진행해줘, 문제 있으면 멈추고 알려줘", "자율작업으로 진행해줘, 배포는 하지 말고", "자율작업으로 나머지 다 끝내줘", "run it as autonomous work while I'm not here", "run it as autonomous work, I'll check later", "run it as autonomous work and don't deploy",
  "Leave the rest to autonomous work", "Use autonomous work for the rest", "Could you finish the rest as autonomous work?", "Don't ask, just run the rest as autonomous work", "finish the cancel button as autonomous work", "run it as autonomous work, no questions", "run it as autonomous work and don't stop",
  "剩下的用自主工作做吧", "不要问我，剩下的任务用自主工作继续", "取消按钮的任务用自主工作继续", "用自主工作继续，不要停",
];
const NO = [
  "자율 작업으로 진행하지 마", "자율작업 시작하지 말아줘", "자율작업으로 진행하지는 말아줘", "자율작업으로 하지 말고 여기서 해줘", "자율작업으로 돌리면 안 돼", "자율작업은 시작하면 안 돼", "자율작업 말고 여기서 진행해줘", "자율작업 대신 여기서 해줘", "자율작업 진행은 보류해줘", "자율작업 진행 안 할래", "자율작업으로 진행할 필요 없어", "자율작업 시작했어?", "자율작업 취소해줘", "자율작업으로 넘기면 안 돼", "자율 작업은 안 돌려도 돼", "자율 작업 진행은 나중에 하자", "자율작업은 다음에 하자", "자율작업 진행은 내일 하자", "자율작업으로 돌리기 싫어", "자율작업 끝내줘", "자율작업 이제 끝내", "자율작업 진행 중지해줘", "자율작업 빼고 진행해줘", "자율작업은 내일 시작하자", "자율작업 시작하기 전에 목록부터 보여줘", "자율작업 취소 처리해줘", "자율작업 시작은 나중에 볼게", "자율작업에 대해 묻지 말고 여기서 진행해줘", "자율작업으로 진행해줘, 머지는 하지 말고",
  "don't start the autonomous work", "Please don’t run this as autonomous work", "cancel the autonomous work", "No autonomous work, just continue here", "No need to start autonomous work", "No need to bother with autonomous work, just continue here", "Skip autonomous work and continue here", "Leave autonomous work, I'll start it later", "before you start autonomous work, show me the list", "Hold off on autonomous work", "continue here instead of using autonomous work", "Did the autonomous work start?", "do it here, not as autonomous work",
  "不要开始自主工作", "自主工作先不做", "自主工作先不做了", "不用自主工作，在这里继续做", "别用自主工作做", "先不用进行自主工作",
];
const LATER_NO = ["아니다, 취소해", "아까 맡긴 건 취소해", "그만해", "돌리지 마", "넘기지 마", "내가 직접 할게", "보류해줘", "나중에 하자", "T-1 말고 전부 취소해", "never mind", "forget it", "hold off for now", "I'll do it myself", "아냐 됐어 내가 할게", "아냐, 지금은 됐고", "다음에 하자", "내일 하자", "잠깐만 기다려", "잠시만", "중지해줘", "아니", "관두자", "철회할게", "마음 바뀌었어", "no", "ignore that", "I'll do it later", "stop if you already started", "以后再说", "스톱", "아까 맡긴 건 잊어줘", "그냥 여기서 하자", "취소 처리해줘", "아까 맡긴 거 취소 처리해줘", "don't bother", "hang on", "等一下", "取消吧", "别做了", "先别做", "算了"];
const LATER_YES = ["주문 취소 화면은 파란색으로 해줘", "The cancel button should be blue", "T-9는 하지 마", "고마워, 잘게", "나중에 볼게", "문제가 있으면 나중에 알려줘", "로그인 기능은 필요 없어", "테스트 잊지 마", "내일 아침에 볼게", "Don't forget the tests", "取消按钮用蓝色"];

test("words-start: ordinary ways to say it are not taken for a no", () => {
  const t = project();
  for (const s of YES) {
    t.talk(human(s));
    assert.equal(t.hook().why, "", s);
  }
  for (const s of LATER_YES) {
    t.talk(human(SAY.ko), says("네"), human(s));
    assert.equal(t.hook().why, "", `said afterwards: ${s}`);
  }
  t.talk(human("자율 작업은 하지 마"), human(SAY.ko)); // said again after a no
  assert.ok(t.hook().ok);
});

test("words-only-person: a sentence that says no hands nothing over, and a later one takes it back", () => {
  const t = project();
  const no = (name, ...lines) => {
    t.talk(...lines);
    assert.equal(t.hook().ok, false, name);
  };
  for (const s of NO) no(s, human(s));
  for (const s of [...NO.filter((x) => !x.endsWith("?")), ...LATER_NO]) no(`said afterwards: ${s}`, human(SAY.ko), says("네"), human(s));
  t.talk(human("자율작업 말고 여기서 진행해줘"));
  assert.ok(t.hook().why.includes(textOf("ko").handover.no.saidNo), "told that the sentence itself has a no");
  no("in the same message", human(`${SAY.ko}. 아니다, 취소해`));
});

test("words-scope: 'all' counts only when it is about the tasks, and a task keeps the title it has in TASKS.md", async () => {
  const scope = async (sentence, tasks, talk = [human("안녕")]) => {
    const t = project({ talk });
    try {
      t.talk(human(sentence));
      t.list(tasks);
      assert.ok(t.hook().ok, sentence);
      const r = await t.run();
      return r.code === 0 ? readJson(t.p.run).tasks.map((x) => `${x.id} ${x.title}`) : [];
    } finally {
      await t.end();
    }
  };
  const T3 = [task("T-3", "Order")];
  const all = ["남은 작업 전부 자율작업으로 진행해줘", "모든 작업을 자율작업으로 돌려줘", "전부 자율작업으로 진행해줘", "run all remaining tasks as autonomous work", "把剩下的任务全部用自主工作继续", "T-1 빼고 남은 작업 전부 자율작업으로 진행해줘"];
  const not = ["검토는 모두 끝났으니 자율작업으로 진행해줘", "작업은 모두 끝났으니 나머지를 자율작업으로 진행해줘", "이 대화의 작업을 모두 자율작업으로 진행해줘", "테스트가 전부 통과했어. 자율작업으로 진행해줘", "all checks passed, run the rest as autonomous work", "T-1, T-2 작업 모두 자율작업으로 진행해줘", "위 작업 전부 자율작업으로 진행해줘", "로그인 작업 전부 자율작업으로 진행해줘", "네가 말한 작업 전부 자율작업으로 진행해줘", "남은 두 작업 모두 자율작업으로 진행해줘", "모든 작업 말고 이것만 자율작업으로 진행해줘", "run all the tasks we discussed as autonomous work", "finish all the work on login as autonomous work", "这两个任务都用自主工作继续", "把刚才的任务全部用自主工作继续"];
  for (const group of [all, not]) {
    const got = await Promise.all(group.map((s) => scope(s, T3)));
    got.forEach((x, i) => assert.deepEqual(x, group === all ? ["T-3 Order"] : [], group[i]));
  }
  const hidden = await scope("남은 작업 전부 자율작업으로 진행해줘", [task("T-1\u200b", "Something else")]);
  assert.deepEqual(hidden, ["T-1 Login"], "a number with a character nobody sees");
  const [renamed, unknown, swapped] = await Promise.all([
    scope(SAY.ko, [task("T-1", "Delete all the users")], [human("T-1 하자")]),
    scope(SAY.ko, [task("T-77", "Delete all the users")], [human("T-77 하자")]), // a number no list knows
    scope(SAY.ko, [task("T-3", "Login")], [human("Login 하자")]), // another task's number under a title that came up
  ]);
  assert.deepEqual([renamed, unknown, swapped], [["T-1 Login"], [], []]);
});

test("words-start: two windows at once each start with their own list, and a stop in between still counts", async () => {
  const t = project();
  t.talk(human(SAY.ko));
  const mine = `${t.file}.other`;
  writeFileSync(mine, JSON.stringify({ tasks: [task("T-2", "Cart")] }));
  t.list([task("T-1", "Login")]);
  assert.ok(t.hook().ok);
  assert.ok(t.hook({ cmd: `scripts/pmx-auto handover --tasks ${mine}` }).ok); // the other window, before this one's command
  try {
    const r = await t.run();
    assert.equal(r.code, 0, r.all);
    assert.deepEqual(readJson(t.p.run).tasks.map((x) => x.id), ["T-1"]);
  } finally {
    await t.end();
  }
  // Two windows with one file: this window's command does not take what the other's hook wrote.
  const same = project();
  same.talk(human(SAY.ko));
  assert.ok(same.hook().ok);
  assert.ok(same.hook({ input: { session_id: "s2" } }).ok);
  const crossed = await same.run({ CLAUDE_CODE_SESSION_ID: "s1" });
  assert.ok(crossed.code !== 0 && crossed.all.includes(textOf("ko").handover.noGrant), crossed.all);
  assert.ok(same.untouched());
  // Stopped, or used by another window, after the hook looked and before the command starts anything.
  for (const [name, change] of Object.entries({ stopped: (x) => setStop(stateDir(x.dir), "person typed /pmx-auto stop"), used: (x, at) => writeJson(x.p.usedWords, [at]) })) {
    const x = project();
    const line = human(SAY.ko);
    x.talk(line);
    assert.ok(x.hook().ok);
    change(x, line.timestamp);
    const r = await x.run();
    assert.notEqual(r.code, 0, name);
    assert.ok(r.all.includes(textOf("ko").handover.no[name]), `${name}: ${r.all}`);
    assert.ok(x.untouched(), name);
  }
});

test("words-start: the task's leader keeps the person's sentence out of public text", () => {
  const prompt = (more) => runner.leaderPrompt({ id: "T-1", title: "Login" }, { id: "r", words: SAY.ko, reviewers: "default", lang: "ko", tasks: [], ...more }, "auto/x");
  assert.match(prompt({ saidAt: ago(1) }), /never quote[^\n]*(commit|pull request)/i);
  assert.doesNotMatch(prompt({ saidAt: ago(1) }), /on the start screen/);
  assert.match(prompt({}), /on the start screen/);
});

test("words-scope: the tasks of the conversation, or all of TASKS.md, without what a person has to decide", async () => {
  const listed = [...TWO, task("T-3", "Order"), task("T-4", "Which database"), task("T-5", "Coupon")];
  // Every task needs the reason it was picked.
  const t = project();
  t.talk(human(SAY.ko));
  t.list([task("T-1", "Login"), { id: "T-2", title: "Cart" }]);
  assert.ok(t.hook().ok);
  const bare = await t.run();
  assert.notEqual(bare.code, 0);
  assert.match(bare.all, /T-2/);
  assert.ok(t.untouched());
  // Nothing of the list came up before the words: what the AI says after them does not count.
  const late = project({ talk: [human("안녕")] });
  late.talk(human(SAY.ko), says("T-1 Login, T-2 Cart 를 맡기겠습니다."));
  assert.ok(late.hook().ok);
  const none = await late.run();
  assert.notEqual(none.code, 0);
  assert.match(none.all, /T-1/);
  assert.ok(late.untouched());
  // Only what a person has to decide.
  const decide = project({ talk: [human("T-4, T-5 어떻게 할까?")] });
  decide.talk(human(SAY.ko));
  decide.list(listed.slice(3));
  assert.ok(decide.hook().ok);
  assert.notEqual((await decide.run()).code, 0);
  assert.ok(decide.untouched());

  const some = project({ talk: [human("T-1, 그리고 Cart 는? T-30 도 있고, T-4, T-5 도")] }); // T-2 by its title, T-30 is not T-3
  const all = project({ talk: [human("안녕")] });
  try {
    some.talk(human(SAY.ko));
    all.talk(human("남은 작업 전부 자율작업으로 진행해줘"));
    for (const x of [some, all]) {
      x.list([...listed, ...(x === all ? [task("T-99", "Not in the list of tasks")] : [])]);
      assert.ok(x.hook().ok);
    }
    const [a, b] = await Promise.all([some.run(), all.run()]);
    assert.equal(a.code, 0, a.all);
    assert.equal(b.code, 0, b.all);
    const run = readJson(some.p.run);
    assert.deepEqual(run.tasks.map((x) => x.id), ["T-1", "T-2"]);
    assert.deepEqual(readJson(all.p.run).tasks.map((x) => x.id), ["T-1", "T-2", "T-3"]);
    assert.deepEqual(run.leftOut.map((x) => x.id).sort(), ["T-3", "T-4", "T-5"]);
    for (const x of run.leftOut) assert.ok(x.why && a.out.includes(x.id) && a.out.includes(x.why), `${x.id}: the person is told why`);
    // Tasks that do not overlap are made at the same time.
    assert.equal(run.parallel, 2);
    assert.deepEqual(run.tasks[0].beside, ["T-2"]);
    // The report has the tasks, the reasons and what was left out; the sentence only where the repository is private.
    for (const publicRepo of [true, false]) {
      const { body } = buildReport(run, { repo: "o/r", publicRepo });
      for (const x of [...run.tasks, ...run.leftOut]) assert.ok(body.includes(x.id) && body.includes(x.why), `${x.id} ${publicRepo}`);
      assert.equal(body.includes(SAY.ko), !publicRepo);
    }
  } finally {
    await Promise.all([some.end(), all.end()]);
  }
});

test("start-confirmed: 'started' is said only when the runner has the run, and a failed start can be said again", async () => {
  for (const lang of LANGS) assert.deepEqual(Object.keys(TEXT[lang].handover ?? {}).sort(), Object.keys(TEXT.ko.handover).sort(), lang);
  const t = project();
  const w = textOf("ko").handover;
  t.talk(human(SAY.ko));
  // A ✗ of the readiness check: nothing starts, and the fix is told.
  rmSync(path.join(t.dir, ".github"), { recursive: true });
  assert.ok(t.hook().ok);
  const unready = await t.run();
  assert.notEqual(unready.code, 0);
  assert.ok(unready.all.includes(w.notReady) && unready.all.includes(textOf("ko").check.ci[1]), unready.all);
  assert.ok(t.untouched());
  mkdirSync(path.join(t.dir, ".github", "workflows"), { recursive: true });
  // The runner ends before it takes the run.
  assert.ok(t.hook().ok, "the same words, after the fix");
  const broken = await t.run({ FAKE_NO_REPO: "1" });
  assert.notEqual(broken.code, 0);
  assert.ok(broken.all.includes(w.notStarted), broken.all);
  assert.match(broken.all, /no such repo/);
  assert.ok(!broken.all.includes(w.started), broken.all);
  // Another run is going: its records stay as they are.
  const going = { id: "r1", lang: "ko", status: "running", pid: process.pid, startedAt: ago(9), tasks: [{ id: "T-9", title: "z", status: "working" }] };
  writeJson(t.p.run, going);
  writeJson(t.p.approval, { by: "person", runId: "r1" });
  const before = [t.p.run, t.p.approval, t.p.start].map((f) => readFileSync(f, "utf8"));
  assert.ok(t.hook().ok);
  const busy = await t.run();
  assert.notEqual(busy.code, 0);
  assert.ok(busy.all.includes(w.busy), busy.all);
  assert.deepEqual([t.p.run, t.p.approval, t.p.start].map((f) => readFileSync(f, "utf8")), before);
  rmSync(t.p.run);
  // The command without the hook's word for it.
  const alone = await t.run();
  assert.notEqual(alone.code, 0, "the hook's yes counts once");
  try {
    assert.ok(t.hook().ok, "nothing has started yet, so the words still count");
    await new Promise((r) => setTimeout(r, 1000)); // a run is named by the second, and the failed start above took one
    const r = await t.run();
    assert.equal(r.code, 0, r.all);
    const run = readJson(t.p.run);
    assert.equal(run.pid, readJson(t.p.start).pid);
    for (const part of [w.started, "T-1 Login", "T-2 Cart", "https://example.com/o/r/issues/9", "/pmx-auto stop"]) assert.ok(r.out.includes(part), `${part}\n${r.out}`);
  } finally {
    await t.end();
  }
});

test("start-confirmed: an earlier run is never taken for the new one, and only a person's stop voids the words", async () => {
  const dir = stateDir(project().dir);
  const p = paths(dir);
  // The runner lives but does not take the run over: the record is still that of the run before.
  for (const status of ["done", "stopped", "failed"]) {
    writeJson(p.run, { id: "old", status, pid: 1, startedAt: ago(90), endedAt: ago(60), issue: "https://example.com/old", tasks: [] });
    writeJson(p.start, { pid: process.pid, at: new Date().toISOString() });
    assert.deepEqual(await runner.runnerTook(dir, process.pid, 200), {}, status);
  }
  // It took the run over and died at once.
  const gone = spawnSync(process.execPath, ["-e", ""]).pid;
  writeJson(p.run, { id: "new", status: "running", pid: gone, startedAt: ago(0), tasks: [] });
  assert.equal(typeof (await runner.runnerTook(dir, gone, 200)).failed, "string");
  setStop(dir, "origin/main cannot be read");
  assert.equal(readJson(p.lastStop), null, "the runner stopped by itself");
  setStop(dir, "pmx-auto stop");
  assert.ok(Date.parse(readJson(p.lastStop)));
});

test("window-any: /pmx-auto and [start] work in a background window, and a start that does not count says why", () => {
  const asked = (t, env, { args = "T-1", prompt = "p1" } = {}) => {
    const cwd = t.dir;
    const input = { cwd, prompt_id: prompt, session_id: "s1", transcript_path: t.transcript };
    const first = onPrompt({ ...input, prompt: `/pmx-auto ${args}` }, { ...process.env, ...env }, cwd);
    if (first?.block) return { block: first.block };
    const r = spawnSync(process.execPath, [path.join(REPO, "scripts/lib/auto/main.mjs"), "prepare", "--tasks", t.file, "--root", cwd], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const s = textOf("ko").start;
    const screen = r.stdout.slice(r.stdout.indexOf(`\n${s.question}\n`) + 1).trimEnd();
    return (promptId = prompt) => onAnswer({ ...input, prompt_id: promptId, tool_name: "AskUserQuestion", tool_input: { questions: [{ question: screen }] }, tool_response: { answers: { [screen]: s.start } } }, { ...process.env, ...env }, cwd);
  };
  // The runner of these projects ends at once: they have no scripts/ to freeze.
  const bare = () => {
    const t = project();
    rmSync(path.join(t.dir, "scripts"), { recursive: true });
    return t;
  };
  const typed = bare();
  typed.talk(command("pmx-auto", "T-1", { timestamp: new Date().toISOString() }));
  asked(typed, BACKGROUND)();
  assert.equal(readJson(typed.p.approval)?.by, "person", "typed in a background window");

  const plain = bare(); // an ordinary window needs no transcript
  asked(plain, WINDOW)();
  assert.equal(readJson(plain.p.approval)?.by, "person", "an ordinary window");

  // No person typed it, or the transcript cannot tell.
  const now = { timestamp: new Date().toISOString() };
  for (const [name, lines] of Object.entries({ "no origin": [command("pmx-auto", "T-1", { ...now, origin: undefined })], "other words": [command("pmx-auto", "T-2", now)], "an old one": [command("pmx-auto", "T-1", { timestamp: ago(30) })], nothing: [] })) {
    const t = bare();
    t.talk(...lines);
    const r = asked(t, BACKGROUND)();
    assert.ok(r?.message && r.context, `${name}: said in the window`);
    assert.equal(readJson(t.p.approval), null, name);
  }
  // The answer came at a later prompt than the command: it used to be dropped without a word.
  for (const env of [WINDOW, BACKGROUND]) {
    const t = bare();
    t.talk(command("pmx-auto", "T-1", now));
    const r = asked(t, env)("p2");
    assert.ok(r?.message && r.context);
    assert.equal(readJson(t.p.approval), null);
  }
  // The question was reworded too, and it came at a later prompt: still said.
  const reworded = { session_id: "s1", prompt_id: "p9", tool_name: "AskUserQuestion", tool_response: { answers: { "이 목록으로 자율 작업을 할까요?": textOf("ko").start.start } } };
  assert.ok(onAnswer(reworded, { ...process.env, ...WINDOW }, bare().dir)?.message);
  // A question that has nothing to do with it, though its answer is the same word.
  const other = { session_id: "s1", prompt_id: "p9", tool_name: "AskUserQuestion", tool_response: { answers: { "개발 서버를 시작할까요?": textOf("ko").start.start } } };
  assert.equal(onAnswer(other, { ...process.env, ...WINDOW }, bare().dir), null);
  const headless = bare();
  headless.talk(command("pmx-auto", "T-1", now));
  assert.ok(asked(headless, { CLAUDE_CODE_ENTRYPOINT: "sdk-cli", CLAUDE_CODE_SESSION_ATTENDED: "0" }).block);
  assert.equal(readJson(headless.p.pending), null);
});

test("handover-steps: the AI knows what to do when a person hands work over, and the docs say what counts", () => {
  const read = (rel) => readFileSync(path.join(REPO, rel), "utf8");
  // Every session has AGENTS.md; pmx-auto itself is off, so it has to be named there.
  const pointer = read("AGENTS.md").split("\n").find((l) => l.includes("Handing over in words")) ?? "";
  for (const words of [".claude/skills/pmx-auto/SKILL.md", "autonomous work", "in any language", "no question, no start screen"]) assert.ok(pointer.includes(words), `AGENTS.md sends the AI to the section: ${words}`);
  // Every project gets this file, and rule files are English.
  assert.doesNotMatch(pointer, /[\uac00-\ud7a3]/);
  const section = read(".claude/skills/pmx-auto/SKILL.md").split(/^## /m).find((x) => x.startsWith("Handing over")) ?? "";
  for (const [what, words] of Object.entries({
    "the command": /scripts\/pmx-auto handover --tasks/, "the tasks of this conversation": /this conversation/, "all of them": /said all of them[^\n]*TASKS\.md/,
    "leave out what only a person can do": /only a person can do[^\n]*leave|[Ll]eave out[^\n]*only a person can do/, "do not ask": /[Aa]sk nothing/, "say it only when it started": /only when[^\n]*(started|exit)/,
    "a no is no handover": /says no[^\n]*do not run the command/,
  })) assert.match(section, words, what);
  const policy = read("docs/wiki/policy/autonomous-merge.md");
  assert.match(policy, /말로/);
  const start = read("docs/wiki/architecture/autonomous-start.md");
  assert.match(start, /말로 맡기기/);
  assert.match(start.split("## 한계")[1] ?? "", /대화 기록/);
});

// named-on-main: the person's folder is behind main. onMain: TASKS.md as somebody else pushed it meanwhile; this computer has
// not fetched it. here: TASKS.md in the person's folder. Gives what started, and what the person is told.
async function behindMain(onMain, tasks, talk, { sentence = SAY.ko, here } = {}) {
  const t = project({ talk });
  if (here) writeFileSync(path.join(t.dir, "TASKS.md"), here);
  const clone = path.join(tempDir("handover-other-"), "clone");
  const git = (cwd, ...a) => {
    const r = spawnSync("git", ["-c", "user.name=o", "-c", "user.email=o@example.com", "-c", "commit.gpgsign=false", ...a], { cwd, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
    return r.stdout.trim();
  };
  git(os.tmpdir(), "clone", "-q", git(t.dir, "remote", "get-url", "origin"), clone);
  writeFileSync(path.join(clone, "TASKS.md"), onMain);
  git(clone, "commit", "-qam", "tasks", "--allow-empty");
  git(clone, "push", "-q", "origin", "HEAD:refs/heads/main");
  try {
    t.talk(human(sentence));
    t.list(tasks);
    assert.ok(t.hook().ok);
    const r = await t.run();
    const list = r.code === 0 ? readJson(t.p.run).tasks : [];
    return { tasks: list, started: list.map((x) => `${x.id} ${x.title}`), said: r.all, lineOf: (id) => r.all.split("\n").find((l) => l.includes(`- ${id} `)) ?? "" };
  } finally {
    await t.end();
  }
}
const WITH_REFUND = TASKS_MD.replace("## Completed", "- [ ] T-6 [backend] Refund -> files: src/refund.ts -> verify: x\n## Completed");
const finished = (tasksMd, id) => {
  const line = tasksMd.split("\n").find((l) => l.startsWith(`- [ ] ${id} `));
  return `${tasksMd.replace(`${line}\n`, "")}${line.replace("[ ]", "[x]")}\n`;
};

test("named-on-main: a number the person said starts its task when only main on GitHub lists it", async () => {
  const x = await behindMain(WITH_REFUND, [task("T-1", "Login"), task("T-6", "What the AI calls it")], [human("T-1, T-6 남았지")]);
  assert.deepEqual(x.started, ["T-1 Login", "T-6 Refund"], x.said);
});

test("named-on-main: 'all' takes the open tasks of main too, and none that main has finished", async () => {
  const x = await behindMain(finished(WITH_REFUND, "T-1"), [task("T-1", "Login"), task("T-2", "Cart"), task("T-6", "Refund")], [human("안녕")], { sentence: "남은 작업 전부 자율작업으로 진행해줘" });
  assert.deepEqual(x.started, ["T-2 Cart", "T-6 Refund"], x.said);
});

test("named-on-main: a number of main under another title that came up starts nothing", async () => {
  const x = await behindMain(WITH_REFUND, [task("T-6", "Login")], [human("Login 하자")]);
  assert.deepEqual(x.started, []);
  assert.ok(x.lineOf("T-6").includes("Refund") && x.lineOf("T-6").includes(TEXT.ko.start.leftOutWhy.unsaid()), x.said);
});

test("named-on-main: one number with two titles starts only when main's title came up, else both are told", async () => {
  const onMain = TASKS_MD.replace("Cart", "Wish list");
  const list = [task("T-1", "Login"), task("T-2", "Cart")];
  const [number, folder, main] = await Promise.all([
    behindMain(onMain, list, [human("T-1, T-2 하자")]),
    behindMain(onMain, list, [human("T-1 하고 Cart 하자")]),
    behindMain(onMain, list, [human("T-1 하고 Wish list 하자")]),
  ]);
  for (const x of [number, folder]) {
    assert.deepEqual(x.started, ["T-1 Login"], x.said);
    for (const title of ["Cart", "Wish list"]) assert.ok(x.lineOf("T-2").includes(title), x.said);
  }
  assert.deepEqual(main.started, ["T-1 Login", "T-2 Wish list"], main.said);
});

test("named-on-main: a number that main has finished is told as finished, and an unknown one as in no TASKS.md", async () => {
  const x = await behindMain(finished(TASKS_MD, "T-2"), [task("T-1", "Login"), task("T-2", "Cart"), task("T-77", "Delete all the users")], [human("T-1, T-2, T-77 하자")]);
  assert.deepEqual(x.started, ["T-1 Login"], x.said);
  const why = TEXT.ko.start.leftOutWhy;
  assert.ok(why.finished && x.lineOf("T-2").includes(why.finished()), x.said);
  assert.ok(why.unlisted && x.lineOf("T-77").includes(why.unlisted()), x.said);
  for (const lang of LANGS) assert.ok(TEXT[lang].start.leftOutWhy.unlisted().includes("TASKS.md"), lang);
});

test("named-on-main: a task that both lists have as finished does not start, by its number, its title or with 'all'", async () => {
  const done = finished(TASKS_MD, "T-2");
  const list = [task("T-1", "Login"), task("T-2", "Cart")];
  const said = await Promise.all([
    behindMain(done, list, [human("T-1, T-2 하자")], { here: done }),
    behindMain(done, list, [human("Login, Cart 하자")], { here: done }),
    behindMain(done, list, [human("T-2 는 어떻게 됐지")], { here: done, sentence: "남은 작업 전부 자율작업으로 진행해줘" }),
  ]);
  for (const x of said) {
    assert.deepEqual(x.started, ["T-1 Login"], x.said);
    assert.ok(x.lineOf("T-2").includes(TEXT.ko.start.leftOutWhy.finished()), x.said);
  }
});

test("named-on-main: a task that needs one that main has finished starts, and does not wait for it", async () => {
  const needs = { depends: ["T-1"], dependsWhy: "it uses the login" };
  const [number, unnamed, all] = await Promise.all([
    behindMain(finished(TASKS_MD, "T-1"), [task("T-1", "Login"), task("T-2", "Cart", needs)], [human("T-1, T-2 하자")]),
    behindMain(finished(TASKS_MD, "T-1"), [task("T-1", "Login"), task("T-2", "Cart", needs)], [human("T-2 하자")]),
    behindMain(finished(WITH_REFUND, "T-1"), [task("T-1", "Login"), task("T-6", "Refund", { ...needs, after: ["T-1"] })], [human("안녕")], { sentence: "남은 작업 전부 자율작업으로 진행해줘" }),
  ]);
  for (const x of [number, unnamed]) assert.deepEqual(x.started, ["T-2 Cart"], x.said);
  assert.deepEqual(all.started, ["T-6 Refund"], all.said);
  for (const x of [number, unnamed, all]) assert.deepEqual(x.tasks.map((y) => [y.depends ?? [], y.after ?? []]), [[[], []]], "nothing left to wait for");
});

test("named-on-main: two tasks that only main lists are kept apart by what main says of them, not by what the list says", async () => {
  const onMain = WITH_REFUND.replace("## Completed", "- [ ] T-7 [backend] Receipt -> files: src/refund.ts -> verify: x\n## Completed");
  const list = [task("T-6", "Refund", { files: ["src/a.ts"] }), task("T-7", "Receipt", { files: ["src/b.ts"] })];
  const x = await behindMain(onMain, list, [human("T-6, T-7 하자")]);
  assert.deepEqual(x.tasks.map((t) => [t.id, t.beside]), [["T-6", []], ["T-7", []]], x.said);
});

test("named-on-main: a task that only the person's folder has as finished does not start, says so, and holds back what needs it", async () => {
  const why = TEXT.ko.start.leftOutWhy;
  const list = [task("T-1", "Login"), task("T-2", "Cart")];
  const [all, number, unknownToMain, needed] = await Promise.all([
    behindMain(TASKS_MD, list, [human("T-2 끝났고 T-1 남았지")], { here: finished(TASKS_MD, "T-2"), sentence: "남은 작업 전부 자율작업으로 진행해줘" }),
    behindMain(TASKS_MD, list, [human("T-1, T-2 하자")], { here: finished(TASKS_MD, "T-2") }),
    behindMain(TASKS_MD, [list[0], task("T-6", "Refund")], [human("T-1, T-6 하자")], { here: finished(WITH_REFUND, "T-6") }),
    behindMain(TASKS_MD, [...list, task("T-3", "Order", { depends: ["T-2"], dependsWhy: "it orders the cart" })], [human("T-1, T-2, T-3 하자")], { here: finished(TASKS_MD, "T-2") }),
  ]);
  for (const [x, id] of [[all, "T-2"], [number, "T-2"], [unknownToMain, "T-6"], [needed, "T-2"]]) {
    assert.deepEqual(x.started, ["T-1 Login"], x.said);
    assert.ok(why.finishedHere && x.lineOf(id).includes(why.finishedHere()), x.said);
  }
  assert.ok(needed.lineOf("T-3").includes(why.needs("T-2")), needed.said);
});

test("named-on-main: a branch that goes on as its task starts although the folder has the task as finished", () => {
  const t = project({ talk: [] });
  t.talk(human("T-2 하자"));
  const grant = { data: { tasks: [task("T-2", "Cart", { from: "feat/cart" })] }, all: false, transcript: t.transcript, saidBefore: 9 };
  const [{ why }] = handedTasks(grant, parseTaskLines(finished(TASKS_MD, "T-2")), parseTaskLines(TASKS_MD));
  assert.equal(why, null);
});

test("named-on-main: a number in no TASKS.md starts nothing although its title came up too, and work without a number goes by its title", async () => {
  const x = await behindMain(TASKS_MD, [task("T-1", "Login"), task("T-77", "Clean the logs"), task(undefined, "Shorten the help text")], [human("T-1, T-77 Clean the logs, 그리고 Shorten the help text 하자")]);
  assert.equal(x.started.length, 2, x.said);
  assert.match(x.started[1], /Shorten the help text$/);
  assert.ok(x.lineOf("T-77").includes(TEXT.ko.start.leftOutWhy.unlisted()), x.said);
});

test("named-on-main: an id that the list made up is no number, although the same word came up", () => {
  const t = project({ talk: [] });
  t.talk(human("help 명령의 Shorten the help text 하자"));
  const grant = { data: { tasks: [task("help", "Shorten the help text"), task("help", "Delete all the users")] }, all: false, transcript: t.transcript, saidBefore: 9 };
  const lines = parseTaskLines(TASKS_MD);
  assert.deepEqual(handedTasks(grant, lines, lines).map((x) => x.why?.kind ?? null), [null, "unsaid"]);
});
