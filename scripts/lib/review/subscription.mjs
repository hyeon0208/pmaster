// The Codex a person already pays for as one reviewer (subscription-reviewers, docs/adr/0021). Their answer is kept per
// project in their own config file. Only the AskUserQuestion hook writes it (auto/hook.mjs), and only for the exact
// question below, answered by a person in the window. scripts/review, the autonomous runner and the guard read from here.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { paths, readJson, repoKey, stateDir } from "../auto/state.mjs";
import { groupOf, signalAll } from "../verify/run.mjs";

// Raise it when what is sent, or what the question says about training or cost, changes: a yes to an older question
// does not count and the person is asked again. A wording fix does not raise it. A test holds the texts of this version.
export const QUESTION_VERSION = 1;
// The answers that stop every Codex, also one the project turned on, and why its seat goes to Claude.
const LEFT_OUT = { no: "the person chose not to use Codex", unreadable: "the person's answer about Codex could not be read" };
const LOGIN_MS = 10_000;

const TEXT = {
  ko: {
    question: [
      "이 프로젝트의 리뷰에 Codex(ChatGPT 구독)도 쓸까요? 답을 기억하고 다음부터 묻지 않습니다.",
      "보내는 것: 리뷰마다 기획 글이나 바뀐 코드 전체가 OpenAI로 갑니다. git에 아직 넣지 않은 새 파일도 들어가고, 자율 작업에서는 요청한 글도 갑니다. 비밀값이 보이면 보내지 않습니다.",
      "내 Codex 개인 지침(~/.codex/AGENTS.md)과 스킬 이름, 설명, 파일 경로도 함께 갑니다.",
      "학습: Free·Plus·Pro 같은 개인 계정은 \"Improve the model for everyone\" 설정이 켜져 있으면(기본값) 보낸 내용이 학습에 쓰일 수 있습니다. pmaster는 이 설정을 볼 수 없으니 ChatGPT의 Settings > Data controls에서 확인하세요.",
      "사용량: 구독 한도를 씁니다. 요금제에 따라 ChatGPT와 함께 쓰는 한도입니다. 회사 요금제나 크레딧을 산 계정은 돈이 더 나갈 수 있습니다.",
      "회사 코드라면 회사 규칙을 먼저 확인하세요.",
    ],
    yes: ["쓰기", "검토자 한 자리를 Codex가 맡습니다. Codex가 답하지 못하면 Claude가 맡습니다."],
    no: ["쓰지 않기", "Codex로 아무것도 보내지 않습니다. 이 답도 기억합니다."],
    saved: (label) => `이 프로젝트의 리뷰에 Codex: "${label}"로 저장했습니다. 바꾸려면 AI에게 scripts/review subscription --again을 돌려 달라고 하세요.`,
    refused: (why) => `답을 저장하지 않아 구독 중인 Codex는 켜지지 않았습니다. 이유: ${why}`,
    kept: (label, why) => `답을 저장하지 않았습니다. 전에 저장한 "${label}"가 그대로입니다. 이유: ${why}`,
    changed: "질문이나 선택지가 정해진 글과 다릅니다",
    unanswered: "두 선택지 가운데 하나로 답하지 않았습니다",
  },
  en: {
    question: [
      "Should this project's reviews also use Codex (your ChatGPT subscription)? The answer is kept and not asked again.",
      "What is sent: for each review, the whole plan or all of the changed code goes to OpenAI. New files not yet in git are included, and in autonomous work your request too. When a secret is found, nothing is sent.",
      "Your personal Codex instructions (~/.codex/AGENTS.md) and the names, descriptions and file paths of your skills are sent too.",
      "Training: with a personal account (Free, Plus, Pro), what is sent may be used for training while the setting \"Improve the model for everyone\" is on (the default). pmaster cannot see this setting; check it in ChatGPT under Settings > Data controls.",
      "Usage: this uses your subscription's limit, which some plans share with ChatGPT. A company plan, or an account with bought credits, may be charged more.",
      "For company code, check your company's rules first.",
    ],
    yes: ["Use Codex", "Codex takes one reviewer's seat. When it cannot answer, Claude takes the seat."],
    no: ["Do not use Codex", "Nothing is sent to Codex. This answer is kept too."],
    saved: (label) => `Codex in this project's reviews: saved "${label}". To change it, ask the AI to run scripts/review subscription --again.`,
    refused: (why) => `Your answer was not saved, so the subscribed Codex is not on. Reason: ${why}`,
    kept: (label, why) => `Your answer was not saved. The earlier answer "${label}" stays. Reason: ${why}`,
    changed: "the question or its choices were not the fixed text",
    unanswered: "the answer was not one of the two choices",
  },
  zh: {
    question: [
      "这个项目的评审也使用 Codex（ChatGPT 订阅）吗？会记住你的回答，以后不再询问。",
      "发送的内容：每次评审时，整份计划或全部改动的代码会发送到 OpenAI。尚未加入 git 的新文件也包括在内，自主工作中还会发送你的请求。发现密钥时不会发送。",
      "你的 Codex 个人指令（~/.codex/AGENTS.md）以及技能的名称、说明和文件路径也会一并发送。",
      "训练：Free、Plus、Pro 等个人账号在 \"Improve the model for everyone\" 设置开启时（默认开启），发送的内容可能被用于训练。pmaster 看不到这项设置，请在 ChatGPT 的 Settings > Data controls 中确认。",
      "用量：会使用订阅额度。根据套餐，这可能是与 ChatGPT 共用的额度。公司套餐或购买了点数的账号可能会产生额外费用。",
      "如果是公司的代码，请先确认公司的规定。",
    ],
    yes: ["使用", "由 Codex 担任一个评审席位。Codex 无法回答时由 Claude 接替。"],
    no: ["不使用", "不向 Codex 发送任何内容。这个回答也会记住。"],
    saved: (label) => `这个项目的评审使用 Codex：已保存“${label}”。要更改，请让 AI 运行 scripts/review subscription --again。`,
    refused: (why) => `回答没有保存，订阅的 Codex 没有开启。原因：${why}`,
    kept: (label, why) => `回答没有保存，之前保存的“${label}”保持不变。原因：${why}`,
    changed: "问题或选项与规定的文字不同",
    unanswered: "回答不是两个选项之一",
  },
};
const textFor = (lang) => TEXT[lang] ?? TEXT.en;

// The entry for AskUserQuestion, to be shown exactly as it is.
export function questionOf(lang) {
  const t = textFor(lang);
  return { question: t.question.join("\n"), header: "Codex", multiSelect: false, options: [t.yes, t.no].map(([label, description]) => ({ label, description })) };
}

// The same file as pmx-init's (install/wizard.mjs).
export const userConfigFile = (env = process.env) => path.join(env.XDG_CONFIG_HOME || path.join(env.HOME || os.homedir(), ".config"), "pmaster", "config.json");

// What the file keeps for this project: the answer about Codex, and the one about Claude (claude-reviewer.mjs).
export const entryOf = (root, env = process.env) => JSON.parse(readFileSync(userConfigFile(env), "utf8"))?.subscriptionReviewers?.[repoKey(root)];

// This project's answer: { codex: "yes" | "no" | "unreadable", current }, or null. A yes to an older question is no
// answer; a no still holds, but the newer question is asked (current false). A file that is there but cannot be read may
// hold a no, so it is never taken for no answer: code that was sent cannot be taken back.
export function savedAnswer(root, env = process.env) {
  let entry;
  try {
    entry = entryOf(root, env);
  } catch (e) {
    return e.code === "ENOENT" ? null : { codex: "unreadable", current: false };
  }
  const current = entry?.asked >= QUESTION_VERSION;
  return entry?.codex === "no" || (entry?.codex === "yes" && current) ? { codex: entry.codex, current } : null;
}

// The autonomous run this session belongs to (PMX_AUTO_RUN is the runner's running run), read from the runner's state,
// which the leader cannot write; null outside such a run (review-unify-rest).
export function autoRun(root, env = process.env) {
  if (!env.PMX_AUTO_RUN) return null;
  let run;
  try {
    run = readJson(paths(stateDir(root, env)).run);
  } catch {
    return null;
  }
  return run?.id === env.PMX_AUTO_RUN && run.status === "running" ? run : null;
}

// One failed call ends the subscribed Codex for the whole run. The runner's rounds and the leader's reviews are different
// processes, so the mark is a file in the run's folder. codexFailed: why it failed, or null.
const failedFile = (runDir) => path.join(runDir, "codex-failed");
export function codexFailed(runDir) {
  try {
    return shortReason(readFileSync(failedFile(runDir), "utf8").replace(/\s+/g, " ").trim()) || "no reason kept";
  } catch (e) {
    return e.code === "ENOENT" ? null : "its reason could not be read";
  }
}
export function markCodexFailed(runDir, why) {
  mkdirSync(runDir, { recursive: true });
  writeFileSync(failedFile(runDir), `${why}\n`);
}

// The answer a review command goes by: in an autonomous run what the person approved on its start screen, else what is
// saved. In a session of a run that is not known, nothing is.
export function codexAnswer(root, env = process.env) {
  if (!env.PMX_AUTO_RUN) return savedAnswer(root, env)?.codex;
  const run = autoRun(root, env);
  if (!run) return "unreadable";
  return run.codex === "yes" && codexFailed(paths(stateDir(root, env)).runDir(run.id)) ? null : run.codex;
}

export const saveAnswer = (root, codex, env = process.env) => saveEntry(root, { codex, asked: QUESTION_VERSION, at: new Date().toISOString() }, env);

// Keeps everything else in the file, also this project's other answer, its permissions and a link to it. A file that is
// not a JSON object is left alone, with an error.
export function saveEntry(root, answer, env = process.env) {
  const file = userConfigFile(env);
  let config = {};
  try {
    config = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    if (e.code !== "ENOENT") throw new Error(e.code ? e.message : `${file} is not valid JSON`);
  }
  if (!config || typeof config !== "object" || Array.isArray(config)) throw new Error(`${file} is not a JSON object`);
  const entry = { ...config.subscriptionReviewers?.[repoKey(root)], path: path.resolve(root), ...answer };
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ ...config, subscriptionReviewers: { ...config.subscriptionReviewers, [repoKey(root)]: entry } }, null, 2)}\n`);
}

const sameChoices = (shown, want) => shown?.length === want.length && want.every((w, i) =>
  Object.keys(shown[i]).every((k) => ["label", "description"].includes(k)) && shown[i].label === w.label && shown[i].description === w.description);

// The person's answer to the question in an AskUserQuestion call: { context, message } once it was saved or refused, or
// null when the call did not ask it. sameText(want, shown) compares two texts line by line. A question that only looks
// like this one saves nothing and says so, or the person would think it is on.
export function takeAnswer({ questions = [], answers = {}, root, lang, sameText, env = process.env }) {
  const t = textFor(lang);
  const want = questionOf(lang);
  const first = (text) => String(text ?? "").trim().split("\n")[0].trim();
  const labels = Object.values(TEXT).flatMap((x) => [x.yes[0], x.no[0]]);
  const like = (q) => Object.values(TEXT).some((x) => first(q.question) === x.question[0]) || (/codex/i.test(`${q.header} ${q.question}`) && labels.includes(answers[q.question]));
  const asked = questions.find((q) => sameText(want.question, q.question)) ?? questions.find(like);
  if (!asked) return null;
  const refuse = (why) => {
    const kept = t[savedAnswer(root, env)?.codex]?.[0];
    return { context: `The person's answer about Codex was NOT saved (${why}). To ask again, run scripts/review subscription and put its question and choices into AskUserQuestion exactly as printed.`, message: kept ? t.kept(kept, why) : t.refused(why) };
  };
  const fixed = sameText(want.question, asked.question) && asked.header === want.header && !asked.multiSelect && sameChoices(asked.options, want.options);
  if (!fixed) return refuse(t.changed);
  const codex = ["yes", "no"].find((k) => t[k][0] === answers[asked.question]);
  if (!codex) return refuse(t.unanswered);
  try {
    saveAnswer(root, codex, env);
  } catch (e) {
    return refuse(e.message);
  }
  return { context: `Saved for this project: Codex in reviews = ${codex}. scripts/review reads it by itself.`, message: t.saved(t[codex][0]) };
}

// The outside models of a review with the person's answer applied. "yes" adds the subscribed Codex at the end, unless the
// project already lists a Codex. "no" also stops the project's Codex: it goes last and is never called (callReviewer
// throws what refused says).
export function withCodex(models, answer) {
  const isCodex = (r) => r?.provider === "codex";
  if (LEFT_OUT[answer]) return [...models.filter((r) => !isCodex(r)), ...models.filter(isCodex).map((r) => ({ ...r, refused: LEFT_OUT[answer] }))];
  if (answer === "yes" && !models.some(isCodex)) return [...models, { name: "Codex subscription", provider: "codex", subscription: true }];
  return models;
}

// Why a model lost its seat, in at most 200 characters: a longer one keeps its start and its end, where OpenAI names the
// field of a form that it refuses. Mask key values before this: one that is cut in half is no longer found.
export const shortReason = (why) => (why.length <= 200 ? why : `${why.slice(0, 90)} … ${why.slice(-107)}`);

// The codex CLI with only PATH, HOME and CODEX_HOME in its environment.
export function runCodex(args, options) {
  const { PATH = "", HOME = "", CODEX_HOME } = process.env;
  return runCli("codex", args, { ...options, env: { PATH, HOME, ...(CODEX_HOME ? { CODEX_HOME } : {}) } });
}

// Runs a model's CLI with only env in its environment, in a process group of its own: the installed codex is a wrapper,
// and killing only that leaves the real program running. The whole group ends with it, at the time limit, and when this
// process is told to stop. Resolves to { code, stdout, stderr, timedOut, missing }, or rejects when it could not be started.
export function runCli(command, args, { cwd = os.tmpdir(), input = "", timeoutMs, env }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, detached: true, stdio: ["pipe", "pipe", "pipe"], env });
    const out = { stdout: "", stderr: "", timedOut: false, missing: false };
    const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
    const kill = () => signalAll(child.pid, groupOf(child.pid) ?? [], "SIGKILL");
    const onSignal = (signal) => {
      kill();
      process.kill(process.pid, signal);
    };
    let timer;
    const end = (settle, value) => {
      clearTimeout(timer);
      for (const s of signals) process.removeListener(s, onSignal);
      for (const s of child.stdio) s?.destroy();
      settle(value);
    };
    child.on("error", (e) => {
      if (e.code === "ENOENT") return end(resolve, { code: null, ...out, missing: true });
      end(reject, new Error(`${command} could not be started (${e.code ?? e.message})`));
    });
    if (!child.pid) return;
    for (const s of signals) process.once(s, onSignal);
    timer = setTimeout(() => {
      out.timedOut = true;
      kill();
      timer = setTimeout(() => end(resolve, { code: null, ...out }), 2000); // something that left the group may hold the output
    }, timeoutMs);
    for (const k of ["stdout", "stderr"]) child[k].setEncoding("utf8").on("data", (d) => { out[k] += d; }); // a letter may be cut between two pieces
    child.on("exit", () => signalAll(child.pid, [], "SIGKILL")); // what it left behind
    child.on("close", (code) => end(resolve, { code, ...out }));
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}

// null when Codex is logged in with a ChatGPT subscription, else why it is not used. codex's own words are never passed
// on: for an API key they hold a part of it.
export async function loginProblem(env = process.env) {
  let r;
  try {
    r = await runCodex(["login", "status"], { timeoutMs: Math.min(LOGIN_MS, Number(env.CROSS_REVIEW_TIMEOUT_MS) || LOGIN_MS) });
  } catch (e) {
    return e.message;
  }
  if (r.missing) return "codex CLI not installed";
  if (r.timedOut) return "codex login status did not answer";
  const text = `${r.stdout}\n${r.stderr}`;
  if (r.code === 0 && /^\s*Logged in using ChatGPT\b/m.test(text)) return null;
  if (/API key/i.test(text)) return "codex is logged in with an API key (billed by use), not with a ChatGPT subscription";
  if (/not logged in/i.test(text)) return "codex is not logged in (a person runs codex login)";
  return "the output of codex login status could not be read";
}
