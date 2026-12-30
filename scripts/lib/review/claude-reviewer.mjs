// The Claude a person already pays for as one reviewer of a review that runs in Codex (codex-basic-flow, docs/adr/0067).
// Their answer is kept beside the one about Codex (subscription.mjs), in their own config file, and only
// scripts/pmx-config reviewer writes it, in the person's own terminal: Codex has no hook that takes a person's answer.
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { requirePerson } from "../git-config.mjs";
import { entryOf, runCli, saveEntry } from "./subscription.mjs";

// Raise it when what is sent, or what the question says about training or cost, changes: a yes to an older question does
// not count.
export const CLAUDE_QUESTION_VERSION = 1;
const LOGIN_MS = 10_000;

const TEXT = {
  ko: {
    question: [
      "Codex에서 여는 이 프로젝트의 리뷰에 Claude(Claude 구독)도 쓸까요? 답을 기억하고 다음부터 알리지 않습니다.",
      "- 보내는 것: 리뷰마다 기획 글이나 바뀐 코드 전체가 Anthropic으로 갑니다. git에 아직 넣지 않은 새 파일도 들어갑니다. 비밀값이 보이면 보내지 않습니다.",
      "- 학습: Free·Pro·Max 같은 개인 계정은 Claude의 개인정보 설정에서 모델 개선에 쓰기를 켜 두었으면 보낸 내용이 학습에 쓰일 수 있습니다. pmaster는 이 설정을 볼 수 없으니 claude.ai의 Settings > Privacy에서 확인하세요.",
      "- 사용량: Claude 구독 한도를 씁니다. Claude 앱, Claude Code와 함께 쓰는 한도입니다. API 요금으로 로그인돼 있으면 부르지 않습니다.",
      "- 회사 코드라면 회사 규칙을 먼저 확인하세요.",
    ],
    ask: "Claude에게 검토자 한 자리를 맡길까요? (y/N) ",
    now: { yes: "지금 답: 쓰기", no: "지금 답: 쓰지 않기" },
    yes: "저장했습니다: Claude가 검토자 한 자리를 맡습니다. Claude가 답하지 못하면 Codex가 맡습니다.",
    no: "저장했습니다: Claude로 아무것도 보내지 않습니다.",
    kept: "아무것도 바꾸지 않았습니다.",
    tell: "이 컴퓨터에 Claude 구독이 로그인돼 있습니다. 리뷰에 Claude도 쓰려면 사람이 자기 터미널에서 scripts/pmx-config reviewer를 실행합니다. 그 전에는 Claude로 아무것도 가지 않습니다. (한 번만 알립니다)",
  },
  en: {
    question: [
      "Should reviews of this project that run in Codex also use Claude (your Claude subscription)? The answer is kept.",
      "- What is sent: for each review, the whole plan or all of the changed code goes to Anthropic. New files not yet in git are included. When a secret is found, nothing is sent.",
      "- Training: with a personal account (Free, Pro, Max), what is sent may be used for training while you let Claude use your data to improve its models. pmaster cannot see this setting; check it on claude.ai under Settings > Privacy.",
      "- Usage: this uses the limit of your Claude subscription, which the Claude app and Claude Code share. It is not called while it is logged in for API billing.",
      "- For company code, check your company's rules first.",
    ],
    ask: "Give Claude one reviewer's seat? (y/N) ",
    now: { yes: "Answer now: use Claude", no: "Answer now: do not use Claude" },
    yes: "Saved: Claude takes one reviewer's seat. When it cannot answer, Codex takes the seat.",
    no: "Saved: nothing is sent to Claude.",
    kept: "Nothing was changed.",
    tell: "A Claude subscription is logged in on this computer. To use Claude in reviews too, a person runs scripts/pmx-config reviewer in a terminal of their own. Until then nothing goes to Claude. (Said only once)",
  },
  zh: {
    question: [
      "在 Codex 中进行的本项目评审也使用 Claude（Claude 订阅）吗？会记住你的回答。",
      "- 发送的内容：每次评审时，整份计划或全部改动的代码会发送到 Anthropic。尚未加入 git 的新文件也包括在内。发现密钥时不会发送。",
      "- 训练：Free、Pro、Max 等个人账号如果允许 Claude 使用数据改进模型，发送的内容可能被用于训练。pmaster 看不到这项设置，请在 claude.ai 的 Settings > Privacy 中确认。",
      "- 用量：会使用 Claude 订阅额度，与 Claude 应用和 Claude Code 共用。以 API 计费方式登录时不会调用。",
      "- 如果是公司的代码，请先确认公司的规定。",
    ],
    ask: "让 Claude 担任一个评审席位吗？(y/N) ",
    now: { yes: "现在的回答：使用", no: "现在的回答：不使用" },
    yes: "已保存：Claude 担任一个评审席位。Claude 无法回答时由 Codex 接替。",
    no: "已保存：不向 Claude 发送任何内容。",
    kept: "没有更改任何内容。",
    tell: "这台电脑上已登录 Claude 订阅。如果评审也要使用 Claude，请本人在自己的终端运行 scripts/pmx-config reviewer。在此之前不会向 Claude 发送任何内容。（只提示一次）",
  },
};
export const claudeText = (lang) => TEXT[lang] ?? TEXT.en;

// "yes", "no" or null. A yes to an older question, and a file that cannot be read, are no answer: nothing is sent.
export function claudeAnswer(root, env = process.env) {
  let saved;
  try {
    saved = entryOf(root, env)?.claude;
  } catch {
    return null;
  }
  return saved?.answer === "no" || (saved?.answer === "yes" && saved.asked >= CLAUDE_QUESTION_VERSION) ? saved.answer : null;
}

export function saveClaudeAnswer(root, answer, env = process.env) {
  for (const session of [env, process.env]) requirePerson(session, "decides whether reviews may send code to Claude"); // whatever env a caller makes up
  saveEntry(root, { claude: { answer, asked: CLAUDE_QUESTION_VERSION, at: new Date().toISOString() } }, env);
}

// The entry for a review's outside models. No provider of workflow.config.json: callReviewer knows it by this very
// object, so a project cannot turn it on for a person.
export const CLAUDE_REVIEWER = Object.freeze({ name: "Claude subscription", provider: "claude", subscription: true });

// Only what claude needs to find its login: no key, and no mark of the session it is called from.
function claudeEnv() {
  const kept = ["PATH", "HOME", "USER", "LOGNAME", "CLAUDE_CONFIG_DIR"].filter((k) => process.env[k]);
  return Object.fromEntries(kept.map((k) => [k, process.env[k]]));
}

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// null when claude is logged in with a subscription, else why it is not used. claude's own words are not passed on: they
// name the account.
export async function claudeLoginProblem(env = process.env) {
  let r;
  try {
    r = await runCli("claude", ["auth", "status"], { env: claudeEnv(), timeoutMs: Math.min(LOGIN_MS, Number(env.CROSS_REVIEW_TIMEOUT_MS) || LOGIN_MS) });
  } catch (e) {
    return e.message;
  }
  if (r.missing) return "claude CLI not installed";
  if (r.timedOut) return "claude auth status did not answer";
  const status = parsed(r.stdout);
  if (status?.loggedIn === false) return "claude is not logged in (a person logs in with the claude CLI)";
  if (status?.loggedIn !== true) return "the output of claude auth status could not be read";
  return status.authMethod === "claude.ai" ? null : "claude is logged in for API billing, not with a Claude subscription";
}

// Claude Code in an empty folder, without tools, MCP servers, the person's own settings or a saved session: it can only
// answer from the text it is given. --tools leaves MCP tools alone, and --strict-mcp-config a server built into Claude Code.
export async function callClaude(prompt, timeoutMs) {
  const dir = realpathSync(mkdtempSync(path.join(os.tmpdir(), "cross-review-claude-")));
  const args = ["-p", "--output-format", "json", "--tools", "", "--disallowedTools", "mcp__*", "--strict-mcp-config", "--setting-sources", "project", "--no-session-persistence", "--disable-slash-commands"];
  try {
    const done = await runCli("claude", args, { cwd: dir, env: claudeEnv(), input: `Answer from the text below only.\n\n${prompt}`, timeoutMs });
    if (done.missing) throw new Error("claude CLI not installed");
    if (done.timedOut) throw new Error(`timed out after ${timeoutMs} ms`);
    const answer = parsed(done.stdout);
    const said = typeof answer?.result === "string" ? answer.result.trim() : "";
    if (done.code !== 0) throw new Error(`claude exit ${done.code}${said ? `: ${said}` : ""}`);
    if (answer?.is_error) throw new Error(`claude: ${said || "error"}`);
    if (!said) throw new Error("claude gave no answer that could be read");
    return said;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
