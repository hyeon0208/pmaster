#!/usr/bin/env node
// scripts/pmx-config cross-review: turn cross review on or off, pick reviewers and enter their API keys.
// A person runs it in a terminal: keys are typed hidden and go only to the project's .env (gitignored), never to
// workflow.config.json, a command argument or the conversation. Without a terminal it changes nothing.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { PROVIDERS, envFiles, keyEnvOf, parseEnv, reviewerProblems } from "./cross-review.mjs";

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
// Hidden input: nothing typed is echoed.
function hidden(q, input, output) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input, output, terminal: true });
    rl._writeToOutput = (s) => { if (s.startsWith(q)) output.write(q); };
    rl.question(q, (v) => { rl.close(); output.write("\n"); resolve(v.trim()); });
  });
}

export async function crossReviewSetup(root, { input = process.stdin, output = process.stdout } = {}) {
  const file = path.join(root, "workflow.config.json");
  if (!existsSync(file)) throw new Error(`no workflow.config.json in ${root}`);
  const found = JSON.parse(readFileSync(file, "utf8")).crossReview;
  const current = { enabled: found?.enabled === true, reviewers: Array.isArray(found?.reviewers) ? found.reviewers.filter((r) => r && typeof r === "object") : [] };
  output.write(`${INTRO.join("\n")}\n\nNow: ${current.enabled ? "on" : "off"}, reviewers: ${(current.reviewers ?? []).map((r) => r.name).join(", ") || "none"}\n`);
  const rl = readline.createInterface({ input, output });
  const on = await yes(rl, "Turn cross review on?", !!current.enabled);
  let reviewers = current.reviewers ?? [];
  const keys = [];
  if (on) {
    reviewers = [];
    for (const provider of ["gemini", "openrouter", "groq", "codex"]) {
      const was = (current.reviewers ?? []).find((r) => r.provider === provider);
      output.write(`\n${NOTES[provider]}\n`);
      if (!(await yes(rl, `Use ${provider}?`, !!was))) continue;
      const r = { name: provider, provider };
      if (provider !== "codex") {
        let model = "";
        while (!model) model = (await ask(rl, `  model${was?.model ? ` (${was.model})` : ""}: `)) || was?.model || "";
        r.model = model;
        keys.push(keyEnvOf(r));
      }
      reviewers.push(r);
    }
    for (const r of current.reviewers ?? []) if (!PROVIDERS[r.provider] || r.provider === "openai-compatible") reviewers.push(r);
  }
  rl.close();
  const fileVals = Object.assign({}, ...envFiles(root).reverse().filter(existsSync).map((f) => parseEnv(readFileSync(f, "utf8"))));
  const keyValues = {};
  for (const name of keys) {
    const v = await hidden(`  ${name} (hidden${fileVals[name] ? ", Enter keeps the current one" : ""}): `, input, output);
    if (v) keyValues[name] = v;
    else if (!fileVals[name]) output.write(`  ! no ${name}: that reviewer will be left out until it is set\n`);
  }
  const bad = reviewers.flatMap((r) => reviewerProblems(r).map((p) => `${r.name}: ${p}`));
  if (bad.length) throw new Error(bad.join("\n"));
  saveSetup(root, { enabled: on, reviewers }, keyValues);
  output.write(`\ncross review ${on ? "on" : "off"}${on ? ` with ${reviewers.map((r) => r.name).join(", ") || "no reviewers"}` : ""}. Saved in workflow.config.json${keys.length ? "; keys in .env (gitignored)" : ""}.\n`);
}

const USAGE = "usage: scripts/pmx-config cross-review   (in a terminal)";

async function main(argv) {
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
