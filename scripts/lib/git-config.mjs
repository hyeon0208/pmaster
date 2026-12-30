// Git settings (git-modes): the "git" block of workflow.config.json, its presets, safe reading and the move off the
// old keys. Every script reads git settings through gitConfig(), so a missing or partial block means the safest values.
//   scripts/pmx-init --mode <fast|team|custom> [--root <folder>]  rewrites that folder's git block (setModeMain below)
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MODES = ["fast", "team", "custom"];
export const PRESETS = {
  fast: { mergeInto: "main", needPR: false, autoCommit: false, autoPush: false },
  team: { mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false },
};
// One line each for the wizard, pmx-start and check-config.
export const MODE_HELP = {
  fast: "fast (solo): feature branch -> main without a pull request. The AI does not commit or push; it shows the commands.",
  team: "team (gitflow): feature branch -> dev through a pull request; main moves when a person releases. The AI does not commit or push.",
  custom: "custom: choose mergeInto, needPR, autoCommit and autoPush yourself.",
};
// How far the AI may go (ai-level): one answer sets these; the other values stay. A step below pull requests leaves
// needPR alone: whether work goes through one is the project's rule, not what the AI may do.
export const LEVELS = {
  show: { autoCommit: false, autoPush: false, autoMerge: false },
  commit: { autoCommit: true, autoPush: false, autoMerge: false },
  pr: { needPR: true, autoCommit: true, autoPush: true, autoMerge: false },
  auto: { needPR: true, autoCommit: true, autoPush: true, autoMerge: true },
};
export const OLD_KEYS = ["branchStrategy", "mainAutoCommit", "mainLanding", "autoPush"];
const VALUES = ["mergeInto", "needPR", "autoCommit", "autoPush"];

export function gitConfig(cfg) {
  const g = cfg && typeof cfg.git === "object" && cfg.git !== null ? cfg.git : {};
  return {
    mode: MODES.includes(g.mode) ? g.mode : "fast",
    mergeInto: g.mergeInto === "dev" ? "dev" : "main",
    needPR: g.needPR === true,
    autoCommit: g.autoCommit === true,
    autoPush: g.autoPush === true,
    autoMerge: g.autoMerge === true,
  };
}

// CI judges the change (ci-judges): the agent opens the pull request itself, and a workflow there also runs the base
// branch's own checks. Then no local full verify and no judge agent; anywhere else they stay.
export const BASE_CHECKS = "Verify (base checks)";
// The one rule. names: the files of .github/workflows; textOf(name): one file's text. Autonomous work reads them from main.
export function judgedByCi(cfg, names, textOf) {
  const g = gitConfig(cfg);
  if (!(g.needPR && g.autoCommit && g.autoPush)) return false;
  return names.some((f) => /\.ya?ml$/.test(f) && textOf(f).split("\n").some((l) => l.trim() === `name: ${BASE_CHECKS}`));
}
export function ciJudges(root, cfg) {
  try {
    const dir = path.join(root, ".github", "workflows");
    return judgedByCi(cfg, readdirSync(dir), (f) => readFileSync(path.join(dir, f), "utf8"));
  } catch {
    return false;
  }
}

// The checks of pmaster's own CI, by the names of their jobs.
export const REQUIRED_CHECKS = ["Verify (scripts/verify)", "Scan secrets"];
// The protection rule that pmx-init --github sets, as GitHub's API takes it. checks: the ones a pull request has to pass.
export function protectionBody(withPullRequest, checks = REQUIRED_CHECKS) {
  return {
    required_status_checks: withPullRequest && checks.length ? { strict: false, contexts: checks } : null,
    enforce_admins: withPullRequest,
    required_pull_request_reviews: withPullRequest ? { required_approving_review_count: 0 } : null,
    restrictions: null,
    allow_force_pushes: false,
    allow_deletions: false,
  };
}
// needPR false: a person merges into mergeInto locally and pushes it, so that branch cannot require pull requests.
export const needsPullRequest = (g, branch) => !(branch === g.mergeInto && !g.needPR);

// The mode the values amount to: a preset name when they equal it, otherwise custom.
export function modeOf(g) {
  return Object.keys(PRESETS).find((m) => VALUES.every((k) => PRESETS[m][k] === g[k])) ?? "custom";
}

// How far the AI may go is a person's answer, and so is what goes on GitHub: whatever turns merging on or uploads a
// project calls requirePerson first.
// CLAUDECODE: Claude Code. CODEX_THREAD_ID: Codex sets it for every command its AI runs, in the sandbox and outside.
export const isCodexSession = (env = process.env) => Boolean(env.CODEX_THREAD_ID) && !env.CLAUDECODE;
export const isAgentSession = (env = process.env) => Boolean(env.CLAUDECODE || env.CODEX_THREAD_ID);
export function requirePerson(env = process.env, what = "sets how far the AI may go (git.autoMerge)") {
  if (isAgentSession(env)) throw new Error(`only a person ${what}`);
}

// The config with a whole git block: the old keys, or nothing at all, written as the block that behaves the same.
export function withGitBlock(cfg) {
  if (cfg.git) return cfg;
  const next = withMode(cfg, "custom");
  return { ...next, git: { ...next.git, mode: modeOf(next.git) } };
}

// The step these settings amount to, or null when a person set them another way.
export function levelOf(cfg) {
  const g = gitConfig(withGitBlock(cfg));
  return Object.keys(LEVELS).find((l) => Object.entries(LEVELS[l]).every(([k, v]) => g[k] === v)) ?? null;
}

export const oldKeysIn = (cfg) => OLD_KEYS.filter((k) => cfg && Object.hasOwn(cfg, k));

// The git block that behaves like the old keys: the old flow always committed on the feature branch, and gitflow
// always pushed the branch for its pull request.
export function fromOldKeys(cfg) {
  const gitflow = cfg.branchStrategy === "gitflow";
  const g = { mergeInto: gitflow ? "dev" : "main", needPR: gitflow || cfg.mainLanding === "pr", autoCommit: true, autoPush: gitflow || cfg.autoPush === true };
  return { mode: modeOf(g), ...g };
}

// Lines check-config prints for a config that still has the old keys (success criterion 5).
export function migrationHelp(cfg) {
  const old = oldKeysIn(cfg);
  if (!old.length) return [];
  const same = fromOldKeys(cfg);
  return [
    `old git settings: ${old.join(", ")}. They were replaced by one "git" block (docs/pmaster/configuration.md):`,
    "  branchStrategy main|gitflow -> git.mergeInto main|dev; mainLanding pr or gitflow -> git.needPR true;",
    "  mainAutoCommit -> gone (merging into main is always a command a person runs); autoPush -> git.autoPush;",
    "  new: git.autoCommit (false: the AI never commits, it shows the commit commands).",
    `  Same behavior as before: "git": ${JSON.stringify(same)}`,
    `  To switch, run one of: scripts/pmx-init --mode custom (keeps that behavior) | --mode fast | --mode team`,
  ];
}

// Notes for a valid config: never a failure (plan D8).
export function configNotes(cfg) {
  if (!cfg?.git) return [];
  const g = gitConfig(cfg);
  const notes = [];
  const actual = modeOf(g);
  if (g.mode !== "custom" && actual !== g.mode) {
    notes.push(`note: git.mode is "${g.mode}" but the values are not the ${g.mode} preset, so this is "custom" (the values decide). Set "mode": "custom", or run scripts/pmx-init --mode ${g.mode} to restore the preset.`);
  }
  if (g.autoPush && !g.autoCommit) notes.push("note: git.autoPush has no effect while git.autoCommit is false (the AI makes no commits to push).");
  return notes;
}

// New config object with the git block for mode; the other keys keep their order. The block takes the place of the
// first old key, else of an existing block, else goes after maxSameFailure (or last).
export function withMode(cfg, mode) {
  if (!MODES.includes(mode)) throw new Error(`mode must be one of ${MODES.join(", ")}`);
  const current = cfg.git ? gitConfig(cfg) : oldKeysIn(cfg).length ? fromOldKeys(cfg) : { ...PRESETS.fast };
  const values = mode === "custom" ? Object.fromEntries(VALUES.map((k) => [k, current[k]])) : PRESETS[mode];
  const block = { mode, ...values };
  const out = {};
  let placed = false;
  const place = () => { if (!placed) { out.git = block; placed = true; } };
  for (const [k, v] of Object.entries(cfg)) {
    if (k === "git" || OLD_KEYS.includes(k)) { place(); continue; }
    out[k] = v;
    if (k === "maxSameFailure" && !cfg.git && !oldKeysIn(cfg).length) place();
  }
  place();
  return out;
}

// New config object with the git values of a step (LEVELS).
export function withLevel(cfg, level) {
  const next = withMode(cfg, "custom");
  const { autoMerge, ...values } = { ...next.git, ...LEVELS[level] };
  const isWritten = autoMerge || Object.hasOwn(cfg.git ?? {}, "autoMerge");
  return { ...next, git: { ...values, mode: modeOf(values), ...(isWritten ? { autoMerge } : {}) } };
}

export function setModeMain(argv) {
  let mode, root = ".";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--mode" && argv[i + 1]) mode = argv[++i];
    else if (argv[i] === "--root" && argv[i + 1]) root = argv[++i];
    else return { code: 2, out: ["usage: scripts/pmx-init --mode <fast|team|custom> [--root <folder>]"] };
  }
  if (!MODES.includes(mode)) return { code: 2, out: [`pmx-init: --mode must be one of ${MODES.join(", ")}`] };
  const file = path.join(path.resolve(root), "workflow.config.json");
  if (!existsSync(file)) return { code: 2, out: [`pmx-init: ${file} does not exist. Run --mode from a pmaster project folder or pass --root <folder>.`] };
  let cfg;
  try {
    cfg = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    return { code: 1, out: [`pmx-init: ${file}: ${e.message}`] };
  }
  const removed = oldKeysIn(cfg);
  const next = withMode(cfg, mode);
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
  return { code: 0, out: [
    `pmx-init: ${file}: "git": ${JSON.stringify(next.git)}`,
    ...(removed.length ? [`  removed the old keys: ${removed.join(", ")}`] : []),
    `  ${MODE_HELP[mode]}`,
  ] };
}

const isMain = (() => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (isMain) {
  const r = setModeMain(process.argv.slice(2));
  (r.code ? console.error : console.log)(r.out.join("\n"));
  process.exit(r.code);
}
