#!/usr/bin/env node
// scripts/pmx-config ai: one question, how far the AI may go, sets the git values (docs/adr/0054) and offers to commit
// them. auto is the same question with overnight merging picked; auto on|off changes git.autoMerge alone.
// scripts/pmx-config cross-review: turn cross review on or off. On sets the default reviewers (unless some are set)
// and says which lines to fill in the project's .env (gitignored); keys never go to workflow.config.json, a command
// argument or the conversation. Reviewers and models are changed in workflow.config.json. Without a terminal it changes
// nothing.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { configLang, textOf } from "./auto/text.mjs";
import { envFiles, keyEnvOf, parseEnv, reviewerProblems } from "./cross-review.mjs";
import { gitConfig, LEVELS, levelOf, needsPullRequest, withLevel } from "./git-config.mjs";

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

// workflow.config.json text with a new block (crossReview, git). A one-line block is replaced in place and a missing one is
// added at the end, keeping the rest as written; anything else (the multi-line block pmx-init writes) is rewritten
// with two-space JSON, same keys in the same order. Throws when the file is not JSON.
function configWithBlock(text, key, block) {
  const config = JSON.parse(text);
  const want = JSON.stringify(block);
  const lineText = `"${key}": ${want}`;
  const candidates = [];
  if (key in config) candidates.push(text.replace(new RegExp(`^(\\s*)"${key}":.*?(,?)$`, "m"), (_, sp, comma) => `${sp}${lineText}${comma}`));
  else candidates.push(text.replace(/\s*\}\s*$/, (end) => `,\n  ${lineText}${end.startsWith("\n") ? end : `\n${end.trimStart()}`}`));
  for (const next of candidates) {
    try {
      const parsed = JSON.parse(next);
      if (JSON.stringify(parsed[key]) === want && JSON.stringify({ ...parsed, [key]: null }) === JSON.stringify({ ...config, [key]: null })) return next;
    } catch {}
  }
  return `${JSON.stringify({ ...config, [key]: block }, null, 2)}\n`;
}
export const configWithCrossReview = (text, block) => configWithBlock(text, "crossReview", block);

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

const USAGE = "usage: scripts/pmx-config ai | auto [on|off] | cross-review   (in a terminal)";

const CONFIG = "workflow.config.json";
const withAutoMerge = (cfg, on) => ({ ...cfg, git: { ...(cfg.git ?? {}), autoMerge: on } });

function readConfig(root) {
  const file = path.join(root, CONFIG);
  if (!existsSync(file)) throw new Error(`no ${CONFIG} in ${root}`);
  return JSON.parse(readFileSync(file, "utf8"));
}

// Writes the new git block; a config that still had the old keys changes in more places and is written whole.
function saveGit(root, next) {
  const file = path.join(root, CONFIG);
  const text = readFileSync(file, "utf8");
  const isOnlyGit = isDeepStrictEqual({ ...JSON.parse(text), git: null }, { ...next, git: null });
  writeFileSync(file, isOnlyGit ? configWithBlock(text, "git", next.git) : `${JSON.stringify(next, null, 2)}\n`);
}

// Asks one line at a time. Answers null once the input has ended (Ctrl+C, Ctrl+D), which never counts as an answer.
function asker(input, output) {
  const rl = readline.createInterface({ input, output });
  const lines = rl[Symbol.asyncIterator]();
  let isOpen = true;
  rl.once("close", () => { isOpen = false; });
  const ask = async (question) => {
    rl.setPrompt(question);
    if (isOpen) rl.prompt(); // lines typed before the end are still read below
    const { value, done } = await lines.next();
    return done ? null : value.trim();
  };
  return { ask, close: () => rl.close() };
}

// Autonomous work always merges into main, so in a project that collects work in dev it would skip that branch.
const cannotPick = (cfg, level) => level === "auto" && gitConfig(cfg).mergeInto === "dev" && levelOf(cfg) !== "auto";

function levelList(cfg, t) {
  const now = levelOf(cfg);
  const lines = Object.keys(LEVELS).flatMap((level, i) => [
    `${level === now ? "●" : " "} ${i + 1}. ${t.levels[level].label}`,
    ...t.levels[level].lines.map((l) => `     ${l}`),
    ...(cannotPick(cfg, level) ? [`     ${t.ai.notWithDev}`] : []),
  ]);
  return [t.ai.ask, "", ...lines, "", ...(now ? [] : [t.ai.own, ""])].join("\n");
}

// The picked step; null when the person keeps what is there.
async function askLevel(cfg, t, start, ask, say) {
  const names = Object.keys(LEVELS);
  const byEnter = start && !cannotPick(cfg, start) ? start : levelOf(cfg);
  for (;;) {
    const answer = await ask(t.ai.pick(byEnter && t.levels[byEnter].label));
    if (answer === null) return null;
    const level = answer === "" ? byEnter : names[["1", "2", "3", "4"].indexOf(answer)];
    if (answer === "" || (level && !cannotPick(cfg, level))) return level;
    say(level ? t.ai.notWithDev : t.ai.again);
  }
}

// scripts/pmx-config ai. start: the step that Enter picks (scripts/pmx-config auto).
export async function aiSetup(root, { input = process.stdin, output = process.stdout, start } = {}) {
  const t = textOf(configLang(root)).config;
  const say = (line) => output.write(`${line}\n`);
  const cfg = readConfig(root);
  const { ask, close } = asker(input, output);
  try {
    say(levelList(cfg, t));
    const level = await askLevel(cfg, t, start, ask, say);
    if (!level) return say(`\n${t.ai.kept}`);
    const next = level === levelOf(cfg) ? cfg : withLevel(cfg, level);
    if (next !== cfg) saveGit(root, next);
    tellChange(cfg, next, t, say);
    const change = { next, apply: (from) => withLevel(from, level), branch: `chore/ai-level-${level}`, message: `chore: ai level ${level}`, command: "scripts/pmx-config ai" };
    await offerCommit(root, change, { t: t.commit, ask, close, say });
    if (level === "auto") say(`\n${t.ai.overnight}`);
  } finally {
    close();
  }
}

// scripts/pmx-config auto on|off: that one value, whatever the others are.
async function autoMergeSetup(root, on, { input = process.stdin, output = process.stdout } = {}) {
  const t = textOf(configLang(root)).config;
  const say = (line) => output.write(`${line}\n`);
  const next = withAutoMerge(readConfig(root), on);
  if (on) t.intro.forEach(say);
  saveGit(root, next);
  say(`\n${t.saved(on)}`);
  const name = on ? "on" : "off";
  const { ask, close } = asker(input, output);
  try {
    const change = { next, apply: (from) => withAutoMerge(from, on), branch: `chore/auto-merge-${name}`, message: `chore: auto merge ${name}`, command: `scripts/pmx-config auto ${name}` };
    await offerCommit(root, change, { t: t.commit, ask, close, say });
  } finally {
    close();
  }
}

function tellChange(before, after, t, say) {
  const [was, is] = [gitConfig(before), gitConfig(after)];
  const changed = ["needPR", "autoCommit", "autoPush", "autoMerge"].filter((k) => was[k] !== is[k]);
  say("");
  if (!changed.length) return say(t.ai.same);
  for (const k of changed) say(`  git.${k}: ${was[k]} → ${is[k]}`);
  say(t.ai.saved);
  if (is.needPR && !is.autoPush) say(t.ai.stillPr);
}

// Offers to commit the setting where it was changed: only this file, and only when nothing else in it is uncommitted.
// change: next (the config now), apply (makes this change to another config), branch (a new one, for when the branch
// takes only pull requests), message, command (what a person types to come back here).
async function offerCommit(root, change, { t, ask, close, say }) {
  const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
  const read = (ref) => { try { return JSON.parse(git("show", `${ref}:./${CONFIG}`).stdout); } catch { return null; } };
  const same = (a, b) => isDeepStrictEqual({ ...a, git: gitConfig(a) }, { ...b, git: gitConfig(b) });
  const [committed, staged] = [read("HEAD"), read("")];
  if (!committed || !staged || (same(committed, change.next) && same(staged, change.next))) return;

  const g = gitConfig(change.next);
  const base = g.mergeInto;
  const at = git("branch", "--show-current").stdout.trim();
  if (at !== base) return say(`\n${t.elsewhere(at, base)}\n  git switch ${base}\n  ${change.command}`);
  const branch = needsPullRequest(g, base) ? change.branch : null;
  const upload = branch ? [`git push -u origin ${branch}`, `gh pr create --base ${base} --head ${branch} --fill`] : ["git push"];
  const commands = [...(branch ? [`git switch -c ${branch}`] : []), `git commit -m "${change.message}" -- ${CONFIG}`, ...upload].map((c) => `  ${c}`).join("\n");
  const isOnlyThis = same(change.apply(committed), change.next) && (same(staged, committed) || same(staged, change.next));
  if (!isOnlyThis) return say(`\n${t.mixed}\n  git diff HEAD -- ${CONFIG}\n${t.yourself}\n${commands}`);

  const answer = await ask(`\n${t.ask(branch)} (Y/n) `);
  close(); // git may ask something of its own in this terminal (a signing key)
  if (answer === null || !/^(y.*)?$/i.test(answer)) return say(`\n${t.yourself}\n${commands}`);
  const failed = commitSetting(git, change.message, at, branch);
  if (failed) return say(`\n${t.failed(at)}\n${failed}\n\n${t.yourself}\n${commands}`);
  say(`\n${t.done}\n${upload.map((c) => `  ${c}`).join("\n")}`);
  if (branch) say(t.onBranch(branch, base));
}

// Returns why it did not work, back on the branch it started from; the setting stays in the file.
function commitSetting(git, message, at, branch) {
  const why = (r) => (r.stderr + r.stdout).trim();
  const made = branch ? git("switch", "-q", "-c", branch) : null;
  if (made && made.status !== 0) return why(made);
  const done = git("commit", "-q", "-m", message, "--", CONFIG);
  if (done.status === 0) return null;
  if (branch) {
    git("switch", "-q", at);
    git("branch", "-q", "-d", branch);
  }
  return why(done);
}

async function main(argv) {
  const isAi = argv[0] === "ai" && argv.length === 1;
  if (isAi || (argv[0] === "auto" && argv.length <= 2 && [undefined, "on", "off"].includes(argv[1]))) {
    if (process.env.CLAUDECODE) { console.error("pmx-config: only a person sets how far the AI may go. Run it in a terminal outside Claude Code. Nothing was changed."); return 2; }
    if (!process.stdin.isTTY || !process.stdout.isTTY) { console.error("pmx-config: run it yourself in a terminal. Nothing was changed."); return 2; }
    const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
    const root = top.status === 0 ? top.stdout.trim() : process.cwd();
    try {
      await (argv[1] ? autoMergeSetup(root, argv[1] === "on") : aiSetup(root, { start: isAi ? undefined : "auto" }));
      return 0;
    } catch (e) {
      console.error(`pmx-config: ${e.message}`);
      return 1;
    }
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

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) process.exitCode = await main(process.argv.slice(2));
