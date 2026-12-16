#!/usr/bin/env node
// scripts/pmx-config cross-review: turn cross review on or off. On sets the default reviewers (unless some are set)
// and says which lines to fill in the project's .env (gitignored); keys never go to workflow.config.json, a command
// argument or the conversation. Reviewers and models are changed in workflow.config.json. Without a terminal it changes
// nothing.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { envFiles, keyEnvOf, parseEnv, reviewerProblems } from "./cross-review.mjs";

// Checked 2026-12-10 on the official pages; limits and models change, so none are fixed in code.
export const NOTES = {
  gemini: "Gemini API. Free tier: prompts are used to improve Google's products (ai.google.dev/gemini-api/docs/pricing). Example model: gemini-3.8-flash",
  openrouter: "OpenRouter, models ending in :free. 20 requests a minute, 50 a day under 10 credits bought; whether a provider trains on prompts depends on it (set it in your OpenRouter privacy settings). Example model: <name>:free",
  groq: "Groq. Its terms say inputs are not used for training; abuse logs up to 30 days. Free limits are small (tokens per minute), so a large change may not fit. Example model: openai/gpt-oss-120b",
  codex: "Codex CLI, if installed (your OpenAI login). Runs in an empty folder with only the material.",
};
export const INTRO = [
  "Cross review: before a plan is approved and when code is reviewed, other AI models give their own opinion.",
  "The main model (leader) decides each point and shows what it accepted and why it rejected the rest. Off by default.",
  "When on, the plan or the code change is sent to the reviewers you pick, after a secret scan. Free tiers may use what you send for training.",
];

// Writes NAME=value into the project's .env, only if git ignores that file. Keeps the other lines.
export function setEnvKey(root, name, value) {
  checkEnvIgnored(root);
  const file = path.join(root, ".env");
  writeFileSync(file, envWithKey(existsSync(file) ? readFileSync(file, "utf8") : "", name, value), { mode: 0o600 });
  chmodSync(file, 0o600);
}

function checkEnvIgnored(root) {
  const ignored = spawnSync("git", ["check-ignore", "-q", ".env"], { cwd: root });
  if (ignored.status !== 0) throw new Error(".env is not ignored by git here; add /.env to .gitignore first. Nothing was written");
}

// .env text with NAME=value as the only line of that name.
function envWithKey(text, name, value) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error(`bad key name ${name}`);
  if (/[\r\n]/.test(value)) throw new Error("the key has a line break");
  const line = `${name}=${value}`;
  const re = new RegExp(`^\\s*(?:export\\s+)?${name}\\s*=.*(?:\\r?\\n|$)`, "gm");
  text = text.replace(re, ""); // every old line of that name goes, so the new one is the only value
  return `${text}${text && !text.endsWith("\n") ? "\n" : ""}${line}\n`;
}

// workflow.config.json text with a new crossReview block. A one-line block is replaced in place and a missing one is
// added at the end, keeping the rest as written; anything else (the multi-line block pmx-init writes) is rewritten
// with two-space JSON, same keys in the same order. Throws when the file is not JSON.
export function configWithCrossReview(text, block) {
  const config = JSON.parse(text);
  const want = JSON.stringify(block);
  const lineText = `"crossReview": ${want}`;
  const candidates = [];
  if ("crossReview" in config) candidates.push(text.replace(/^(\s*)"crossReview":.*?(,?)$/m, (_, sp, comma) => `${sp}${lineText}${comma}`));
  else candidates.push(text.replace(/\s*\}\s*$/, (end) => `,\n  ${lineText}${end.startsWith("\n") ? end : `\n${end.trimStart()}`}`));
  for (const next of candidates) {
    try {
      const parsed = JSON.parse(next);
      if (JSON.stringify(parsed.crossReview) === want && JSON.stringify({ ...parsed, crossReview: null }) === JSON.stringify({ ...config, crossReview: null })) return next;
    } catch {}
  }
  return `${JSON.stringify({ ...config, crossReview: block }, null, 2)}\n`;
}

export function setCrossReview(file, block) {
  writeFileSync(file, configWithCrossReview(readFileSync(file, "utf8"), block));
}

// Saves the setup: everything is checked and built first, so a failure writes neither the keys nor the config.
export function saveSetup(root, block, keyValues) {
  const file = path.join(root, "workflow.config.json");
  const configText = configWithCrossReview(readFileSync(file, "utf8"), block);
  const names = Object.keys(keyValues);
  let envText = null;
  if (names.length) {
    checkEnvIgnored(root);
    const envFile = path.join(root, ".env");
    envText = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
    for (const n of names) envText = envWithKey(envText, n, keyValues[n]);
  }
  if (envText !== null) {
    writeFileSync(path.join(root, ".env"), envText, { mode: 0o600 });
    chmodSync(path.join(root, ".env"), 0o600);
  }
  writeFileSync(file, configText);
}

function ask(rl, q) {
  return new Promise((resolve) => rl.question(q, (v) => resolve(v.trim())));
}
async function yes(rl, q, def) {
  const v = (await ask(rl, `${q} (${def ? "Y/n" : "y/N"}) `)).toLowerCase();
  return v === "" ? def : v.startsWith("y");
}

// Default reviewers (real-use F4, F5: one question, no Groq). Free models change; edit crossReview.reviewers to switch.
export const DEFAULT_REVIEWERS = [
  { name: "gemini", provider: "gemini", model: "gemini-3.8-flash" },
  { name: "openrouter", provider: "openrouter", model: "nvidia/nemotron-3-ultra-550b-a55b:free" },
];

export async function crossReviewSetup(root, { input = process.stdin, output = process.stdout } = {}) {
  const file = path.join(root, "workflow.config.json");
  if (!existsSync(file)) throw new Error(`no workflow.config.json in ${root}`);
  const found = JSON.parse(readFileSync(file, "utf8")).crossReview;
  const current = { enabled: found?.enabled === true, reviewers: Array.isArray(found?.reviewers) ? found.reviewers.filter((r) => r && typeof r === "object") : [] };
  output.write(`${INTRO.join("\n")}\n\nNow: ${current.enabled ? "on" : "off"}, reviewers: ${(current.reviewers ?? []).map((r) => r.name).join(", ") || "none"}\n`);
  const rl = readline.createInterface({ input, output });
  const on = await yes(rl, "Turn cross review on?", !!current.enabled);
  rl.close();
  const reviewers = on && !current.reviewers.length ? DEFAULT_REVIEWERS.map((r) => ({ ...r })) : current.reviewers;
  const bad = reviewers.flatMap((r) => reviewerProblems(r).map((p) => `${r.name}: ${p}`));
  if (bad.length) throw new Error(bad.join("\n"));
  saveSetup(root, { enabled: on, reviewers }, {});
  output.write(`\ncross review ${on ? "on" : "off"}. Saved in workflow.config.json.\n`);
  if (!on) return;
  output.write(`Reviewers: ${reviewers.map((r) => `${r.name}${r.model ? ` (${r.model})` : ""}`).join(", ")}. Change them in workflow.config.json (crossReview.reviewers).\n`);
  for (const r of reviewers) if (NOTES[r.provider]) output.write(`  ${r.name}: ${NOTES[r.provider]}\n`);
  const fileVals = Object.assign({}, ...envFiles(root).reverse().filter(existsSync).map((f) => parseEnv(readFileSync(f, "utf8"))));
  const missing = [...new Set(reviewers.map(keyEnvOf).filter(Boolean))].filter((n) => !fileVals[n]);
  if (missing.length) {
    checkEnvIgnored(root);
    output.write(`\nFill in your API keys in ${path.join(root, ".env")} (gitignored; never paste them in a chat):\n${missing.map((n) => `  ${n}=`).join("\n")}\nA reviewer without its key is left out.\n`);
  }
}

const USAGE = "usage: scripts/pmx-config cross-review | auto [on|off]   (in a terminal)";

// autonomous-work: git.autoMerge on or off. A person runs it; the AI cannot (the guard protects workflow.config.json).
export function setAutoMerge(root, on) {
  const file = path.join(root, "workflow.config.json");
  const cfg = JSON.parse(readFileSync(file, "utf8"));
  cfg.git = { ...(cfg.git ?? {}), autoMerge: on };
  writeFileSync(file, `${JSON.stringify(cfg, null, 2)}\n`);
}

export const AUTO_INTRO = [
  "자율 작업(/pmx-auto): 자기 전에 범위를 정해 시작하면, AI가 작업을 하나씩 만들고 승인된 범위의 검토자 검토를 거쳐 main에 머지합니다.",
  "머지까지만 하고 배포는 하지 않습니다. 켜 두어도 매번 사람이 /pmx-auto를 치고 [시작]을 골라야 돕니다.",
  "자율 작업의 Claude 세션은 자동 모드(--permission-mode auto)로 돌아 밤에 묻지 않습니다. main은 guard와 GitHub 규칙(PR 필수, 필수 CI)이 지킵니다.",
];

async function main(argv) {
  if (argv[0] === "auto" && argv.length <= 2 && [undefined, "on", "off"].includes(argv[1])) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) { console.error("pmx-config: run it yourself in a terminal. Nothing was changed."); return 2; }
    const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
    const root = top.status === 0 ? top.stdout.trim() : process.cwd();
    const on = argv[1] !== "off";
    if (on) for (const l of AUTO_INTRO) console.log(l);
    setAutoMerge(root, on);
    console.log(`\ngit.autoMerge ${on ? "켜짐" : "꺼짐"}. workflow.config.json에 저장했습니다 (커밋해 주세요).${on ? " 준비 확인: scripts/pmx-auto check" : ""}`);
    return 0;
  }
  if (argv[0] !== "cross-review" || argv.length > 1) { console.error(USAGE); return 2; }
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error("pmx-config: run it yourself in a terminal (API keys are typed there, never in a conversation). Nothing was changed.");
    return 2;
  }
  const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
  const root = top.status === 0 ? top.stdout.trim() : process.cwd();
  try {
    await crossReviewSetup(root);
    return 0;
  } catch (e) {
    console.error(`pmx-config: ${e.message}`);
    return 1;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) process.exitCode = await main(process.argv.slice(2));
