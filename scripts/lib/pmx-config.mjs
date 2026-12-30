#!/usr/bin/env node
// scripts/pmx-config ai: one question, how far the AI may go, sets the git values (docs/adr/0054) and offers to commit
// them. auto is the same question with overnight merging picked; auto on|off changes git.autoMerge alone.
// scripts/pmx-config github [owner/name]: puts the project on GitHub and sets main's protection rule (github-setup.mjs).
// scripts/pmx-config reviewer: whether reviews that run in Codex may use the person's Claude (review/claude-reviewer.mjs).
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
import { gitConfig, isAgentSession, LEVELS, levelOf, needsPullRequest, oldKeysIn, requirePerson, withGitBlock, withLevel } from "./git-config.mjs";
import { setUpGithub } from "./github-setup.mjs";
import { claudeAnswer, claudeText, saveClaudeAnswer } from "./review/claude-reviewer.mjs";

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

const USAGE = "usage: scripts/pmx-config ai | auto [on|off] | github [owner/name] | reviewer | cross-review   (in a terminal)";

const CONFIG = "workflow.config.json";
const withAutoMerge = (cfg, on) => { const whole = withGitBlock(cfg); return { ...whole, git: { ...whole.git, autoMerge: on } }; };

function readConfig(root) {
  const file = path.join(root, CONFIG);
  if (!existsSync(file)) throw new Error(`no ${CONFIG} in ${root}`);
  return JSON.parse(readFileSync(file, "utf8"));
}

// The settings as git has them: at a commit, or staged (""). null when they are not there.
function configAt(root, ref) {
  try { return JSON.parse(spawnSync("git", ["show", `${ref}:./${CONFIG}`], { cwd: root, encoding: "utf8" }).stdout); } catch { return null; }
}

// Writes the new git block; a config that still had the old keys changes in more places and is written whole.
function saveGit(root, next, env) {
  requirePerson(env);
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

// What a new pick starts from. A step picked before and never committed is no setting of the project yet, so it leaves
// nothing behind (needPR): the committed settings are the start then.
function pickedFrom(root, cfg) {
  const committed = configAt(root, "HEAD");
  return committed && Object.keys(LEVELS).some((l) => isSame(withLevel(committed, l), cfg)) ? committed : cfg;
}

// scripts/pmx-config ai. start: the step that Enter picks (scripts/pmx-config auto).
export async function aiSetup(root, { input = process.stdin, output = process.stdout, env = process.env, start } = {}) {
  const t = textOf(configLang(root)).config;
  const say = (line) => output.write(`${line}\n`);
  const saved = readConfig(root);
  const cfg = withGitBlock(saved);
  const { ask, close } = asker(input, output);
  try {
    say(levelList(cfg, t));
    const level = await askLevel(cfg, t, start, ask, say);
    if (!level) return say(`\n${t.ai.kept}`);
    const isThere = level === levelOf(cfg) && !oldKeysIn(saved).length;
    const next = isThere ? saved : withLevel(pickedFrom(root, saved), level);
    if (!isThere) saveGit(root, next, env);
    tellChange(cfg, next, t, say);
    const change = { next, apply: (from) => withLevel(from, level), branch: `chore/ai-level-${level}`, message: `chore: ai level ${level}`, command: "scripts/pmx-config ai" };
    await offerCommit(root, change, { t: t.commit, ask, close, say });
    if (level === "auto") say(`\n${t.ai.overnight}`);
  } finally {
    close();
  }
}

// scripts/pmx-config auto on|off: that one value, whatever the others are.
async function autoMergeSetup(root, on, { input = process.stdin, output = process.stdout, env = process.env } = {}) {
  const t = textOf(configLang(root)).config;
  const say = (line) => output.write(`${line}\n`);
  const next = withAutoMerge(readConfig(root), on);
  if (on) t.intro.forEach(say);
  saveGit(root, next, env);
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

// The settings that differ, as a person knows them (git.needPR, maxIterations).
function differing(a, b) {
  const flat = ({ git, ...rest }) => ({ ...rest, ...Object.fromEntries(Object.entries(gitConfig({ git })).filter(([k]) => k !== "mode").map(([k, v]) => [`git.${k}`, v])) });
  const [x, y] = [flat(a), flat(b)];
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => !isDeepStrictEqual(x[k], y[k]));
}
const isSame = (a, b) => differing(a, b).length === 0;

// A branch this command made and that is still open: named so, with nothing on it but the settings file, and with
// settings that base does not have yet (a squashed pull request leaves the branch behind).
function isSettingBranch(root, git, name, base) {
  if (!/^chore\/(ai-level|auto-merge)-/.test(name) || git("diff", "--name-only", `${base}...HEAD`).stdout.trim() !== CONFIG) return false;
  const here = configAt(root, "HEAD");
  return ![base, `origin/${base}`].some((ref) => { const there = configAt(root, ref); return there && isSame(there, here); });
}

const asCommands = (lines) => lines.map((l) => `  ${l}`).join("\n");
const uploadOf = (branch, base) => [`git push -u origin ${branch}`, `gh pr create --base ${base} --head ${branch} --fill`];

// What a person types to commit it alone. A new branch gets a name that is still free.
function commitCommands(git, { branch, base, own, message }) {
  const commit = `git commit -m "${message}" -- ${CONFIG}`;
  if (own) return asCommands([commit, ...uploadOf(own, base)]);
  if (!branch) return asCommands([commit, "git push"]);
  const isTaken = (name) => git("rev-parse", "-q", "--verify", `refs/heads/${name}`).status === 0;
  let free = branch;
  for (let n = 2; isTaken(free); n++) free = `${branch}-${n}`;
  return asCommands([`git switch -c ${free}`, commit, ...uploadOf(free, base)]);
}

// The way back to the branch where it can be committed. Git does not carry the file along when that branch has other
// settings; the person picks the same there again, so what is only this change may go first. A base behind the one on
// origin is brought up to date first.
function wayBack(git, base, command, isOnlyThis) {
  const textOn = (ref) => { const r = git("show", `${ref}:./${CONFIG}`); return r.status === 0 ? r.stdout : null; };
  const [local, remote] = [textOn(base), textOn(`origin/${base}`)];
  const isBehind = local !== null && remote !== null && local !== remote;
  const there = local ?? remote;
  const isCarried = !isBehind && (there === null || there === textOn("HEAD"));
  return asCommands([...(isCarried || !isOnlyThis ? [] : [`git restore -SW ${CONFIG}`]), `git switch ${base}`, ...(isBehind ? ["git pull --ff-only"] : []), command]);
}

// Offers to commit the setting where it was changed: only this file, and only when nothing else in it is uncommitted.
// change: next (the config now), apply (makes this change to another config), branch (a new one, for when the branch
// takes only pull requests), message, command (what a person types to come back here).
async function offerCommit(root, change, { t, ask, close, say }) {
  const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
  const [committed, staged] = [configAt(root, "HEAD"), configAt(root, "")];
  if (!committed || !staged) return say(`\n${t.notInGit}`);
  if (isSame(committed, change.next) && isSame(staged, change.next)) return;

  const g = gitConfig(change.next);
  const base = g.mergeInto;
  const at = git("branch", "--show-current").stdout.trim();
  const own = isSettingBranch(root, git, at, base) ? at : null;
  const branch = !own && needsPullRequest(g, base) ? change.branch : null;
  const others = differing(change.apply(committed), change.next);
  const isOnlyThis = !others.length && (isSame(staged, committed) || isSame(staged, change.next));
  const commands = () => `${t.yourself}\n${commitCommands(git, { branch, base, own, message: change.message })}`;
  if (!isOnlyThis) say(`\n${t.mixed(others.join(", "))}\n  git diff HEAD -- ${CONFIG}`);
  if (at !== base && !own) return say(`\n${t.elsewhere(at, base)}\n${wayBack(git, base, change.command, isOnlyThis)}`);
  if (!isOnlyThis) return say(commands());

  const answer = await ask(`\n${t.ask(branch)} (Y/n) `);
  close(); // git may ask something of its own in this terminal (a signing key)
  if (answer === null || !/^(y.*)?$/i.test(answer)) return say(`\n${commands()}`);
  const failed = commitSetting(git, change.message, at, branch);
  if (failed) return say(`\n${t.failed(at)}\n${failed}\n\n${commands()}`);
  const now = own ?? branch;
  say(`\n${t.done}\n${asCommands(now ? uploadOf(now, base) : ["git push"])}`);
  if (now) say(t.onBranch(now, base));
}

// Returns why it did not work, back on the branch it started from; the setting stays in the file.
function commitSetting(git, message, at, branch) {
  const why = (r) => (r.stderr + r.stdout).trim() || `git exited with ${r.status ?? r.signal}`; // a hook may refuse without a word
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

// scripts/pmx-config github. Returns the exit code.
export function githubSetup(root, { name, input = process.stdin, output = process.stdout, env = process.env } = {}) {
  const t = textOf(configLang(root)).config.github;
  return setUpGithub(root, { name, t, env, say: (line) => output.write(`${line}\n`), openQuestion: () => asker(input, output) });
}

// scripts/pmx-config reviewer. What is sent, where and what it uses comes before the question; only y is a yes.
export async function reviewerSetup(root, { input = process.stdin, output = process.stdout, env = process.env } = {}) {
  const t = claudeText(configLang(root));
  const say = (line) => output.write(`${line}\n`);
  const now = claudeAnswer(root, env);
  t.question.forEach(say);
  say(now ? `\n${t.now[now]}` : "");
  const { ask, close } = asker(input, output);
  try {
    const typed = await ask(t.ask);
    if (typed === null) return say(`\n${t.kept}`);
    const answer = /^y(es)?$/i.test(typed) ? "yes" : "no";
    saveClaudeAnswer(root, answer, env);
    say(`\n${t[answer]}`);
  } finally {
    close();
  }
}

// What each command decides, for the refusal.
const PERSONS = {
  ai: "sets how far the AI may go",
  auto: "sets how far the AI may go",
  github: "puts a project on GitHub and sets its rules",
  reviewer: "decides whether reviews may send code to Claude",
};

async function main(argv) {
  const isAi = argv[0] === "ai" && argv.length === 1;
  const isGithub = argv[0] === "github" && argv.length <= 2 && !argv[1]?.startsWith("-");
  const isReviewer = argv[0] === "reviewer" && argv.length === 1;
  if (isAi || isGithub || isReviewer || (argv[0] === "auto" && argv.length <= 2 && [undefined, "on", "off"].includes(argv[1]))) {
    if (isAgentSession()) { console.error(`pmx-config: only a person ${PERSONS[argv[0]]}. Run it in a terminal outside Claude Code and Codex. Nothing was changed.`); return 2; }
    if (!process.stdin.isTTY || !process.stdout.isTTY) { console.error("pmx-config: run it yourself in a terminal. Nothing was changed."); return 2; }
    const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
    const root = top.status === 0 ? top.stdout.trim() : process.cwd();
    try {
      if (isGithub) return await githubSetup(root, { name: argv[1] });
      if (isReviewer) return await reviewerSetup(root), 0;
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
