#!/usr/bin/env node
// PreToolUse guard (agent-flow). Reads the hook JSON on stdin and exits 2 to block a call that would write a
// protected path or bypass the workflow (direct push to main/dev, merge, --no-verify, hooksPath, deploy, .env commit).
// This is the first layer only. It parses commands, so code that writes files itself (node -e, python -c, a script
// file) gets through; pre-push, CODEOWNERS, branch protection and CI are the layers that enforce.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { criteriaWrite } from "./auto/criteria.mjs";
import { repoKey } from "./auto/state.mjs";
import { grantHandover, handoverCommand } from "./auto/words.mjs";
import { gitConfig } from "./git-config.mjs";
import { askOrBlock } from "./protected-ask.mjs";
import { PMASTER_SCRIPTS, PROTECTED_PATHS, fold, protectedRow, realish as realPath } from "./protected-paths.mjs";
import { userConfigFile } from "./review/subscription.mjs";
import { EVIDENCE_PROTECTED as EVIDENCE_RUN } from "./verify/evidence.mjs";
import { envBashBlock, envCodeBlock, envToolBlock, gitleaksExtends, isEnvFile } from "./env-files.mjs";

// The protected paths, with what the permission prompt does for each, are one table in protected-paths.mjs (T-024).
// Re-exported here for the files that import them from the guard.
export { PMASTER_SCRIPTS };

// CODEOWNERS lines (P9, pmx-init): the owners of the table's rows, each glob once, from the first row that names it. The
// one source for pmaster's .github/CODEOWNERS and the file pmx-init writes; `needs` names a folder the line only applies to.
export const CODEOWNERS = PROTECTED_PATHS.flatMap((row) => (row.owners ?? []).map((glob) => ({ glob, needs: row.needs })))
  .filter((line, i, all) => all.findIndex((l) => l.glob === line.glob) === i);

export function codeownersText(owner, has = () => true, { adopted = false } = {}) {
  const globs = CODEOWNERS.filter((l) => !l.needs || has(l.needs)).flatMap((l) =>
    adopted && l.glob === "/scripts/" ? ["/scripts/lib/", ...PMASTER_SCRIPTS.map((s) => `/scripts/${s}`)] : [l.glob]);
  const lines = globs.map((g) => `${g} @${owner}`);
  return `# Protected paths need a person (agent-flow). Generated from CODEOWNERS in scripts/lib/guard.mjs; keep in step with PROTECTED.\n${lines.join("\n")}\n`;
}

// cfg: the project's workflow.config.json; only `adopted: true` narrows scripts/ (a missing or unread config does not).
export const isProtectedRel = (rel, cfg) => protectedRow(rel, cfg) !== null;

// Real paths are remembered while one patch is judged: it may name thousands of files, and nothing changes meanwhile.
let known = null;
function realish(p) {
  if (!known) return realPath(p);
  if (known.has(p)) return known.get(p);
  const folder = path.dirname(p);
  const real = existsSync(folder) ? realPath(p) : path.join(realish(folder), path.basename(p)); // a missing folder is looked up once; p has no ..
  known.set(p, real);
  return real;
}
function remembering(judge) {
  known = new Map();
  try {
    return judge();
  } finally {
    known = null;
  }
}

const TMP_ROOTS = [...new Set(["/tmp", "/private/tmp", "/var/folders", "/private/var/folders", os.tmpdir()])];
const underTmp = (abs) => TMP_ROOTS.some((t) => abs === t || abs.startsWith(`${t}/`));

function expand(word, ctx) {
  return word
    .replace(/^~(?=\/|$)/, os.homedir())
    .replace(/\$\{?CLAUDE_PROJECT_DIR\}?/g, ctx.root)
    .replace(/\$\{?(PWD)\}?/g, ctx.cwd)
    .replace(/\$\{?HOME\}?/g, os.homedir());
}

function absPath(word, ctx) {
  return path.resolve(ctx.cwd, expand(word, ctx));
}

// Where a tool that changes its folder itself (git -C, patch -d, env -C, cd -P) ends up: for it .. after a link is the parent
// of where the link leads, while the shell's cd goes back to where the link is.
function enter(word, ctx) {
  const written = absPath(word, ctx);
  const parts = expand(word, ctx).split("/");
  if (!parts.includes("..")) return written;
  const real = parts.reduce((at, part) => (part === ".." ? path.dirname(realish(at)) : path.join(at, part)), parts[0] === "" ? "/" : ctx.cwd);
  return realish(real) === realish(written) ? written : real;
}

// autonomous-work keeps its approval, review records and frozen tools here (scripts/lib/auto/state.mjs).
export const autoHome = () => process.env.PMX_AUTO_HOME || path.join(os.homedir(), ".pmaster", "auto");
const underAutoHome = (given) => {
  const home = realish(autoHome());
  const abs = realish(given);
  return abs === home || abs.startsWith(`${home}/`) || home.startsWith(`${abs}/`);
};

// subscription-reviewers (T-067): whether reviews send code to the person's Codex is their answer in this file, saved
// only by the AskUserQuestion hook. The agent does not write, replace or remove it, nor a folder that holds it.
const underUserConfig = (given) => {
  const forms = (p) => [fold(p), fold(realish(p))];
  return forms(userConfigFile()).some((file) => forms(given).some((abs) => file === abs || file.startsWith(`${abs}/`)));
};

// auto-guard (intent decision 4, 2026-12-15): the leader of a live autonomous run may change protected paths inside its
// own worktree, so a task can fix safety files; the run's frozen checks and the approved reviewers judge the merge. These stay
// blocked even then: the config (git.autoMerge), the session's own hook settings, git internals and verify state.
// CI workflows too: CI runs the pushed branch's workflow with the repository's token, before any review.
const AUTO_KEEP = [/(^|\/)workflow\.config\.json$/, /(^|\/)\.claude\/settings(\.local)?\.json$/, /^\.git(\/|$)/, /^\.github(\/|$)/, /(^|\/)\.pmaster\/state(\/|$)/, EVIDENCE_RUN];
// Also for what comes in another way than by an edit: the branch that a task goes on from (auto/main.mjs).
export const personOnly = (rel) => AUTO_KEEP.some((re) => re.test(fold(rel)));
const inside = (base, abs) => abs === base || abs.startsWith(`${base}/`);
const relIn = (base, abs) => {
  const rel = path.relative(base, abs);
  return rel === ".." || rel.startsWith("../") || path.isAbsolute(rel) ? null : rel;
};
const autoAllowed = (rel, ctx) => Boolean(ctx.grant?.()) && !personOnly(rel);

// The runner (`node …/auto/main.mjs run|resume`) must be an ancestor of this hook process: the runner starts the leader's
// claude, and claude starts its hooks. A session that only copies the environment (`PMX_AUTO_RUN=… claude -p`) or
// points PMX_AUTO_HOME at a made-up run.json has no runner above it.
function runnerIsAncestor(pid) {
  if (!Number.isInteger(pid) || pid <= 1) return false;
  for (let p = process.ppid, i = 0; p > 1 && i < 40; i++) {
    const r = spawnSync("ps", ["-ww", "-o", "ppid=,command=", "-p", String(p)], { encoding: "utf8" });
    const m = (r.stdout ?? "").trim().match(/^(\d+)\s+([\s\S]*)$/);
    if (!m) return false;
    if (p === pid) return /\/auto\/main\.mjs\s+(run|resume)(\s|$)/.test(m[2]);
    p = Number(m[1]);
  }
  return false;
}

// The grant holds only for the leader of the run that is going now: run.json is that run and running, no stop flag, a
// person's approval for it, this project is the run's worktree, and the runner started this session. Any doubt: no grant.
export function autoGrant(root, cfg, env = process.env) {
  if (!env.PMX_AUTO_RUN || env.PMX_AUTO_ROLE !== "leader" || !gitConfig(cfg).autoMerge) return null;
  try {
    const key = repoKey(root);
    const work = env.PMX_AUTO_WORK || path.join(os.homedir(), ".pmaster", "auto-work");
    if (path.dirname(realpathSync(root)) !== realish(path.join(work, key, env.PMX_AUTO_RUN, "wt"))) return null;
    const dir = path.join(autoHome(), key);
    const run = JSON.parse(readFileSync(path.join(dir, "run.json"), "utf8"));
    const approval = JSON.parse(readFileSync(path.join(dir, "approval.json"), "utf8"));
    if (run.id !== env.PMX_AUTO_RUN || run.status !== "running" || existsSync(path.join(dir, "stop"))) return null;
    if (approval.by !== "person" || approval.runId !== run.id) return null;
    return runnerIsAncestor(run.pid) ? { runId: run.id } : null;
  } catch {
    return null;
  }
}

// The other checkouts of the repository a session works in (the person's main checkout and worktrees). Their
// protected paths stay protected from an autonomous session, granted or not (and a pmx-update staging worktree from any session).
// A reviewer's folder has a .git of its own, which knows none of them: git lists them all in the checkout that the runner
// named (PMX_AUTO_MAIN). The runner of a run that began before T-087 names none and gives its reviewers worktrees of the
// person's repository, where git lists them too. A reviewer in a folder of the run without any list is blocked.
function othersOf(root, { PMX_AUTO_MAIN: checkout, PMX_AUTO_RUN: run, PMX_AUTO_ROLE: role } = process.env) {
  const r = spawnSync("git", ["worktree", "list", "--porcelain"], { cwd: checkout || root, encoding: "utf8" });
  if (r.status !== 0 && checkout) throw new Error(`the checkouts of ${checkout} could not be listed`);
  const own = realish(root);
  const others = (r.status === 0 ? r.stdout : "").split("\n").filter((l) => l.startsWith("worktree ")).map((l) => realish(l.slice(9))).filter((w) => w !== own);
  if (role === "reviewer" && !others.length && runFolder(root, run)) throw new Error("the person's checkouts are not known, so their protected paths are not either");
  return others;
}
const isUpdateStaging = (w) => /-pmx-update-v\d+\.\d+\.\d+$/.test(w); // worktreeFor in install/update.mjs
// The folder that holds all work folders of the session's run (Runner.workDir): the leaders', the reviewers' and the checks'.
// It is named after the run. Each of them belongs to one session, and git lists only some, so they are told by their place.
function runFolder(root, id) {
  for (let dir = realish(root); dir !== path.dirname(dir); dir = path.dirname(dir)) if (path.basename(dir) === id) return dir;
  return null;
}
const otherSession = (ctx, real) => Boolean(ctx.run) && inside(ctx.run, real) && !inside(realish(ctx.root), real);
// A word of a command that names such a folder, also as the value of an option or a variable (--output=…, GIT_DIR=…).
const namesOther = (ctx, word) => Boolean(ctx.run) && otherSession(ctx, realish(absPath(word.replace(/^[\w-]+=/, ""), ctx)));
const otherOf = (ctx, abs) => {
  const real = realish(abs);
  return otherSession(ctx, real) ? ctx.run : (ctx.others ?? []).find((o) => inside(o, real));
};

// T-035: git in a pmx-update staging worktree. Its files wait there, staged, until a person commits them, so git that
// drops or rewrites them needs a person. A list of what is open, not of what is closed: rebase, read-tree and the like
// cannot be forgotten. commit and push still follow git.autoCommit and git.autoPush (checkGit).
const STAGING_READS = new Set(["status", "diff", "log", "show", "ls-files", "ls-tree", "rev-parse", "rev-list", "cat-file", "blame", "grep", "describe", "shortlog", "merge-base", "for-each-ref", "show-ref", "check-ignore", "config", "add", "commit", "push", "help", "version"]);
function stagingOpen(sub, rest) {
  if (rest.some((a) => /^--(out|open|ext-diff)|^-O/.test(a))) return false; // writes a file or runs a program
  if (STAGING_READS.has(sub)) return true;
  if (sub === "stash") return ["list", "show"].includes(rest[0]);
  if (sub === "worktree") return rest[0] === "list";
  if (sub === "branch") return rest.every((a) => /^(--show-current|--list|--all|--remotes|--verbose|-[arv]+)$/.test(a));
  if (sub === "remote") return rest.every((a) => a === "-v");
  if (sub === "fetch") return !rest.some((a) => a.includes(":") || a.startsWith("+") || /^--(refmap|update-head-ok|force)|^-[a-zA-Z]*[fu]/.test(a)); // a refspec moves a branch
  return false;
}

// adopt-followup: files a .gitleaks.toml extends, matched by where the path really goes and folded like the rest.
function extendsTarget(ctx, abs, real) {
  const ext = gitleaksExtends(ctx.root).map((e) => path.isAbsolute(e) ? e : path.join(ctx.root, e)).flatMap((e) => [fold(e), fold(realish(e))]);
  return ext.length > 0 && [abs, real].some((p) => ext.includes(fold(p)));
}

// records-cleanup-fixes: the docs guard trusts Claude Code's transcripts (docs-guard.mjs), so the agent may not write,
// copy into, move or delete them. They live in <config>/projects/<project>/: the projects folder of the hook's
// transcript_path and of $CLAUDE_CONFIG_DIR (default ~/.claude). A project's memory/ folder stays open (Claude Code's
// memory). Reading stays open. A script that writes the file itself still gets through (first layer, docs/adr/0003).
function claudeProjects(ctx) {
  const roots = [path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude"), "projects")];
  if (typeof ctx.transcript === "string" && path.isAbsolute(ctx.transcript)) {
    const p = path.dirname(path.dirname(ctx.transcript));
    if (path.basename(p) === "projects") roots.push(p);
  }
  return [...new Set(roots.flatMap((r) => [path.resolve(r), realish(r)]))];
}
const inTranscripts = (abs, ctx) => {
  const roots = claudeProjects(ctx);
  return [abs, realish(abs)].some((p) => roots.some((r) => {
    const rel = relIn(r, p);
    if (rel === null) return false;
    const parts = rel.split(path.sep).filter(Boolean);
    return parts.length < 2 || parts[1] !== "memory";
  }));
};

export function isProtected(word, ctx) {
  if (!word) return false;
  const abs = absPath(word, ctx);
  if (underAutoHome(abs) || underUserConfig(abs) || inTranscripts(abs, ctx)) return true;
  const rel = path.relative(ctx.root, abs);
  // Judged where the path really goes: a symlink in the worktree may lead into another checkout or out of the worktree.
  const real = realish(abs);
  const other = ctx.others && !inside(realish(ctx.root), real) && otherOf(ctx, real);
  if (other) return other === ctx.run || isProtectedRel(path.relative(other, real));
  // A path that goes through a symlink into a protected place is that place (a link to .pmaster/state or into
  // .pmaster/evidence, made where writing is allowed, does not open it).
  const realRel = relIn(realish(ctx.root), real);
  if (!isProtectedRel(rel, ctx.cfg) && !(realRel !== null && isProtectedRel(realRel, ctx.cfg)) && !extendsTarget(ctx, abs, real)) return false;
  // The grant covers only paths that stay inside the worktree once resolved, judged by their resolved place.
  if (!ctx.grant) return true;
  return realRel === null || !(autoAllowed(rel, ctx) && autoAllowed(realRel, ctx));
}

// A folder that holds a protected path (the project root, `scripts`, `.pmaster`, `backend`): deleting or moving it
// removes what it holds. Tracked files come from git; `.pmaster/state` and verify's evidence results are not tracked,
// so they are looked for on disk.
export function holdsProtected(word, ctx) {
  if (!word) return false;
  const abs = absPath(word, ctx);
  const rel = relIn(realish(ctx.root), realish(abs)) ?? path.relative(ctx.root, abs);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    if ([...(ctx.others ?? []), ctx.run].some((o) => o && (inside(o, realish(abs)) || inside(realish(abs), o)))) return true;
    // A transcript, or a folder holding the projects folder (a hard link to a transcript is the transcript).
    if (underUserConfig(abs) || inTranscripts(abs, ctx) || claudeProjects(ctx).some((p) => inside(realish(abs), p) || inside(path.resolve(abs), p))) return true;
    return inside(realish(abs), realish(ctx.root));
  }
  if (isProtected(word, ctx)) return true;
  if (!existsSync(abs)) return false;
  const tracked = spawnSync("git", ["ls-files", "-z", "--", rel || "."], { cwd: ctx.root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (tracked.status === 0 && tracked.stdout.split("\0").some((f) => f && isProtectedRel(f, ctx.cfg) && !autoAllowed(f, ctx))) return true;
  const state = spawnSync("find", [abs, "-name", "node_modules", "-prune", "-o", "(", "-type", "d", "-path", "*/.pmaster/state", ")", "-print", "-quit",
    // A run's result.json sits at exactly .pmaster/evidence/<feature>/<run>/ (evidence.mjs newRunDir); deeper ones are
    // screenshots or API calls in a drive folder.
    "-o", "(", "-path", "*/.pmaster/evidence/*/*/result.json", "!", "-path", "*/.pmaster/evidence/*/*/*/result.json", ")", "-print", "-quit"], { encoding: "utf8" });
  return Boolean(state.stdout?.trim());
}

// Uncommitted changes to protected paths (a person's patch waiting to be committed).
function dirtyProtected(ctx) {
  const r = spawnSync("git", ["status", "--porcelain", "-z"], { cwd: ctx.root, encoding: "utf8" });
  if (r.status !== 0) return [];
  return r.stdout.split("\0").filter(Boolean).map((l) => l.slice(3)).filter((f) => isProtectedRel(f, ctx.cfg));
}

// Config is read from the project root given in ctx, never from another repository.
export function readConfig(root) {
  try {
    const f = path.join(root, "workflow.config.json");
    return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
  } catch {
    return {};
  }
}

// pre-push (people and the agent): main or dev may be pushed only when it is git.mergeInto and no pull request is needed
// (a person merged the feature branch there). The agent never pushes main or dev (checkGit), and nobody force-pushes them.
export function pushAllowed(branch, cfg = {}) {
  if (branch !== "main" && branch !== "dev") return true;
  const g = gitConfig(cfg);
  return branch === g.mergeInto && !g.needPR;
}

// git-modes: with git.autoCommit / git.autoPush false the agent makes no commit / push; it shows the commands instead.
const NO_COMMIT = "git.autoCommit is false: the AI does not commit. Show the commit message and the command; a person commits (scripts/land prints them)";
const directPush = (ref) => {
  const branch = ref.replace(/^(refs\/)?heads\//, "");
  return ["main", "dev"].includes(branch) ? `direct push to ${branch} is not allowed through the agent (a person merges and pushes, or merges the pull request)` : null;
};
const NO_PUSH = "git.autoPush is false: the AI does not push or open pull requests. Show the command; a person runs it (scripts/land prints it)";

// Syntax the parser does not model, where a # may not start a comment, and settings that change what # means.
const NO_COMMENTS = /\$\{|\[\[|\(\(|\$\[|\$'|>&|\\\n|histchars|interactive_?comments/i;

// Shell parsing: segments of words, honouring quotes; redirect targets kept apart; heredoc bodies skipped.
// comments: skip `# ...` to the end of the line. Only for a top-level command (nested shells keep their # as words)
// with none of NO_COMMENTS, and only when everything before the # (skipped comments aside) is PLAIN: a quote, $, (,
// `, <, [ or \ there may mean the parser miscounted, so the # stays an ordinary word (can only block more, never less).
const PLAIN = /^[\w \t\n./:,@%+=|&;>-]*$/;
// groups: also end a command at ( ) { } and drop the shell's own words before one (if, then, do, …), so each command
// written in a group is a segment of its own. A segment with a scope marks where a ( … ) opens and closes. The values of
// an array, the inside of [[ … ]] and the patterns of a case are data, not commands.
const LEADING = new Set(["if", "then", "elif", "else", "while", "until", "do", "!", "coproc", "nocorrect"]);
const DATA = new Set(["array", "test", "pattern"]);
const ARITHMETIC = /^\(\((?:[^()\n]|\([^()\n]*\))*\)\)/; // (( … )) on one line, where # and << are no comment and no heredoc
// The only expansions that stay one word between double quotes, by what stands after the $. Any other form may become several
// words ("$@", "${ARGS[@]}", "${!NAME}", in zsh "$ARGS[@]" and "${(f)A}"), so a form that is not known here counts as a list.
const ONE_WORD = [
  String.raw`\(|[?#$!*-](?!\[)|\w+(?![\w[])`, // $(…), $?, $*, $NAME, $1
  String.raw`\{#\w+(\[[@*]\])?\}|\{\w+[,^]{1,2}\}`, // ${#NAME}, ${NAME,,}
  String.raw`\{\w+(\[(\$?\w+|-\d+|\*)\])?(\}|[#%/]|:?[-+=?]|:[\s\d$])`, // ${NAME}, ${NAME[1]}, ${NAME:-text}, ${NAME%text}
  String.raw`[\s.,;:/|)\]}%&<>\\'"${"`"}]|$`, // a $ that is only text
].join("|");
const LIST_IN_QUOTES = new RegExp(`\\$(?!${ONE_WORD})`, "y");
// Does this unquoted text have a list that the shell writes out, {a,b} or {1..3}? The shells pair the braces in different ways,
// so one { with a , or .. and a } anywhere after it is enough; only a ${ ends at its }. One pass, however long it is.
function hasBraceList(text) {
  let isOpen = false;
  let isExpansion = false;
  let isDivided = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{" && text[i - 1] === "$") isExpansion = true;
    else if (text[i] === "{") isOpen = true;
    else if (text[i] === "}" && isDivided) return true;
    else if (text[i] === "}") isExpansion = false;
    else if ((isOpen || isExpansion) && (text[i] === "," || (text[i] === "." && text[i + 1] === "."))) isDivided = true;
  }
  return false;
}
// The text of $'…' as the shell reads it: a letter may be written as its number.
const ESCAPED = { a: "\x07", b: "\b", e: "\x1b", E: "\x1b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v" };
const withoutEscapes = (text) => text.replace(/\\(?:x([\da-fA-F]{1,2})|u([\da-fA-F]{1,4})|U([\da-fA-F]{1,8})|([0-7]{1,3})|c([^])|([^]))/g, (_, hex, short, long, octal, control, other) => {
  const code = octal ? parseInt(octal, 8) & 255 : parseInt(hex ?? short ?? long, 16);
  if (control) return String.fromCharCode(control.charCodeAt(0) & 31);
  if (other) return ESCAPED[other] ?? other;
  return code <= 0x10ffff ? String.fromCodePoint(code) : "";
}).split("\0")[0]; // nothing after a 0 reaches the program
const EXPANSION = /^\$\{[^\s|]/; // ${ … }; with a blank or | after the { it runs a command
// Where the ( at `at` closes, leaving out the ones in quotes; -1 when it does not.
function closingParen(cmd, at) {
  let depth = 0;
  let text = false; // inside double quotes, where only $( … ) counts
  for (let k = at; k < cmd.length; k++) {
    const c = cmd[k];
    if (c === "\\") k++;
    else if (c === '"') text = !text;
    else if (c === "'" && !text) k = cmd.indexOf("'", k + 1);
    else if (text && c === "$" && cmd[k + 1] === "(") k = closingParen(cmd, k + 1);
    else if (!text && c === "(") depth++;
    else if (!text && c === ")" && --depth === 0) return k;
    if (k < 0) return -1;
  }
  return -1;
}
// Whether the # at i, the first character of a word, starts a comment in a shell. Right after ( ) | & it may be a zsh pattern,
// (#i) (a|#b) (a)#, so there only when a blank follows or the ( begins a command.
function startsComment(cmd, i, start) {
  if (i === start || /^([\s;]|[()|&]#\s)/.test(cmd.slice(i - 1, i + 2)) || /^(&&|\|\|)$/.test(cmd.slice(i - 2, i))) return true;
  const before = cmd.slice(cmd.lastIndexOf("\n", i - 1) + 1, i - 1).trimEnd();
  return cmd[i - 1] === "(" && /^$|[;&|({]$/.test(before);
}
// comments "shell" (with groups): a # that starts a word is a comment whatever stands before it, and a $( … ) ends where
// the shell ends it, after the comments, heredocs and case patterns in it (docs/adr/0042). closes is for the parser itself:
// it reads one $( … ) from start and returns only where it ends (-1: nowhere).
export function parse(cmd, { comments = false, groups = false, start = 0, closes = null } = {}) {
  const known = groups !== "all"; // whether data is told apart; with "all" every word may be a command
  const within = []; // for groups, what is open: "(", "array", "test", and "pattern" or "body" of a case
  const shell = comments === "shell";
  const ends = closes ?? new Map(); // where the $( … ) at each place ends, so each is read once however deep it is
  let expansions = 0; // open ${ … }, where a blank or a # is text
  const skipComments = comments && !shell && !NO_COMMENTS.test(cmd);
  let seen = ""; // the command up to the last skipped comment, without comments
  let from = 0; // where the text after the last skipped comment starts
  const segs = [];
  let words = [];
  let redirs = [];
  let inputs = [];
  let cur = null;
  let mode = null; // "redir" | "input" | "heredoc"
  const heredocs = [];
  // Command substitutions run too: $(...) and `...`, found only where the shell expands them (unquoted or inside
  // double quotes), never inside single quotes or heredoc bodies, which are data.
  const subs = [];
  const capture = (at, inQuotes = false) => {
    if (cmd[at] === "`") {
      let end = at + 1;
      while (end < cmd.length && cmd[end] !== "`") end += shell && cmd[end] === "\\" ? 2 : 1;
      const text = cmd.slice(at + 1, end);
      subs.push(shell ? text.replace(inQuotes ? /\\(["$`\\])/g : /\\([$`\\])/g, "$1") : text); // the shell takes these off first
      return end + 1;
    }
    if (shell) {
      const sum = ARITHMETIC.exec(cmd.slice(at + 1));
      if (!ends.has(at)) ends.set(at, sum ? at + sum[0].length : parse(cmd, { comments, groups, start: at + 2, closes: ends }));
      if (ends.get(at) >= 0) {
        subs.push(cmd.slice(at + 2, ends.get(at)));
        return ends.get(at) + 1;
      }
    }
    const end = groups ? closingParen(cmd, at + 1) : -1;
    const sure = end >= 0 && !/(?<!<)<<(?!<)|[\s;&|()]#/.test(cmd.slice(at, end)); // a quote in a heredoc or a comment opens nothing
    let depth = 0;
    let k = sure ? end : at + 1;
    for (; !sure && k < cmd.length; k++) {
      if (cmd[k] === "(") depth++;
      else if (cmd[k] === ")" && --depth === 0) break;
    }
    subs.push(cmd.slice(at + 2, k));
    return k + 1;
  };
  const isSub = (at) => cmd[at] === "`" || (cmd[at] === "$" && cmd[at + 1] === "(");
  let bare = null; // of the current word, for groups: whether its first and last character are unquoted, and its open {
  let mayBecomeMany = false; // of the current word: the shell may make several of it
  let unquoted = ""; // of the current word, the text outside quotes
  let splits = []; // the words of the segment that may become many
  let isFilled = false; // of the current word: the shell puts something in it
  let filled = []; // the words of the segment it does that to
  const add = (text, isBare = false) => {
    if (cur === null) [bare, mayBecomeMany, isFilled, unquoted] = [{ first: isBare, braces: 0 }, false, false, ""];
    if (isBare) {
      unquoted += text;
      isFilled ||= /[$`]/.test(text);
      // A pattern becomes names of files, which begin like the word does: only then can one be an option. A ( in it may be code of zsh.
      if (/[$`(]/.test(text) || (/[*?[]/.test(text) && /^(-|$)/.test(cur ?? ""))) mayBecomeMany = true;
    }
    bare.last = isBare;
    if (isBare && /[{}]/.test(text)) bare.braces += text === "{" ? 1 : -1;
    cur = (cur ?? "") + text;
  };
  // For groups: reads the words that belong to the shell and not to a command. True when nothing is left of the word.
  const shellWord = () => {
    const start = mode === null && words.every((w) => /^(time|-p)$/.test(w)); // where a command begins
    // zsh runs {git push} as a group too; {a,b}, HEAD@{1} and -I{} are plain words.
    const opens = bare.first && cur[0] === "{" && ((cur === "{" && (start || !shell)) || (start && (bare.braces > 0 || /^\{[^,]+\}$/.test(cur))));
    if (opens) [cur, bare.braces] = [cur.slice(1), bare.braces - 1];
    let closes = bare.last && bare.braces < 0 && cur.endsWith("}");
    if (closes && shell && !(start && cur === "}")) { // the end of a group in zsh, a word like any other in bash: read as both
      const before = cur.slice(0, -1);
      segs.push({ words: before ? [...words, before] : [...words], redirs: [...redirs], inputs: [...inputs], splits: [...splits], filled: [...filled] });
      closes = false;
    }
    if (closes) cur = cur.slice(0, -1);
    const ends = closes || (opens && cur === "");
    const top = within.at(-1);
    if (bare.first && bare.last) {
      if (cur === "]]" && top === "test") {
        within.pop();
        [cur, words, redirs] = ["", [], []];
      }
      if (start && cur === "esac" && ["pattern", "body"].includes(top)) within.pop();
      if (start && cur === "[[" && known && !DATA.has(top)) within.push("test");
      if (start && cur === "case" && known && !DATA.has(top)) within.push("pattern");
      if (start && LEADING.has(cur)) cur = "";
      if (cur === "") cur = null;
    }
    if (!ends) return cur === null;
    bare = { first: false, last: false, braces: 0 }; // what is left is a plain word
    cur = cur || null;
    endSeg();
    return true;
  };
  // For groups: an unquoted ( or ) at i.
  const paren = (c) => {
    const array = known && /^[A-Za-z_]\w*\+?=$/.test(cur ?? "");
    pushWord();
    mode = null;
    const top = within.at(-1);
    if (top === "pattern") {
      if (c === "(") return; // case x in (a) …
      words = [];
      within[within.length - 1] = "body";
      return;
    }
    if (c === "(" && /^\(\s*\)/.test(cmd.slice(i))) words = []; // the name of a function
    endSeg();
    const what = c === ")" ? top : array || top === "array" ? "array" : "("; // what this one opens or closes
    if (c === "(") within.push(what);
    else if (what === "(" || what === "array") within.pop();
    if (what === "(") segs.push({ words: [], redirs: [], inputs: [], scope: c });
  };
  const pushWord = () => {
    if (cur === null) return;
    if (groups && shellWord()) return;
    if (mode === "redir") redirs.push(cur);
    else if (mode === "heredoc") heredocs.push(cur);
    else if (mode === "input") inputs.push(cur);
    else {
      words.push(cur);
      if (mayBecomeMany || hasBraceList(unquoted)) splits.push(cur);
      if (isFilled) filled.push(cur);
    }
    mode = null;
    cur = null;
  };
  const endSeg = () => {
    pushWord();
    if ((words.length || redirs.length) && !DATA.has(within.at(-1))) segs.push({ words, redirs, inputs, splits, filled });
    words = [];
    splits = [];
    filled = [];
    redirs = [];
    inputs = [];
  };
  let i = start;
  while (i < cmd.length) {
    const c = cmd[i];
    const expands = shell && c === "$" && EXPANSION.test(cmd.slice(i, i + 3));
    if (shell && c === "$" && cmd[i + 1] === "'") {
      const [all, text] = /^\$'((?:[^'\\]|\\[^])*)'?/.exec(cmd.slice(i)); // \' does not end it
      add(withoutEscapes(text));
      i += all.length;
      continue;
    }
    if (c === "'") {
      const j = cmd.indexOf("'", i + 1);
      const e = j < 0 ? cmd.length : j;
      add(cmd.slice(i + 1, e));
      i = e + 1;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let s = "";
      let open = 0; // ${ … } in the text, which may hold quotes of its own
      let isList = false;
      let hasFilled = false;
      while (j < cmd.length && (open || cmd[j] !== '"')) {
        if (shell && EXPANSION.test(cmd.slice(j, j + 3))) open++;
        else if (open && cmd[j] === "}") open--;
        if (cmd[j] === "\\" && j + 1 < cmd.length) {
          if (!shell) s += cmd[j + 1];
          else if (cmd[j + 1] !== "\n") s += /["$`\\]/.test(cmd[j + 1]) ? cmd[j + 1] : cmd.slice(j, j + 2); // not a line that goes on
          j += 2;
        } else if (shell && cmd[j] === "$" && cmd[j + 1] === "$") { // the number of the shell; a ( after it opens nothing
          s += "$$";
          j += 2;
          hasFilled = true;
        } else if (isSub(j)) {
          hasFilled = true;
          const e = capture(j, true);
          s += cmd.slice(j, e);
          j = e;
        } else {
          LIST_IN_QUOTES.lastIndex = j;
          isList ||= LIST_IN_QUOTES.test(cmd);
          hasFilled ||= cmd[j] === "$";
          s += cmd[j++];
        }
      }
      add(s);
      mayBecomeMany ||= isList;
      isFilled ||= hasFilled;
      i = j + 1;
      continue;
    }
    if (c === "\\" && i + 1 < cmd.length) {
      if (cmd[i + 1] !== "\n") add(cmd[i + 1]);
      i += 2;
      continue;
    }
    if (expands || (expansions && !isSub(i))) {
      if (expands) expansions++;
      else if (c === "}") expansions--;
      add(expands ? "${" : c);
      mayBecomeMany = isFilled = true;
      i += expands ? 2 : 1;
      continue;
    }
    if (shell && c === "#" && cur === null && mode === null && within.at(-1) !== "test" && startsComment(cmd, i, start)) {
      const nl = cmd.indexOf("\n", i);
      i = nl < 0 ? cmd.length : nl;
      continue;
    }
    // A comment: # at the start of a word after a blank, newline or ; runs to the end of the line (the newline is kept,
    // so the next line is read). Not after a redirect (`>#x` writes #x) or | & ( ) (zsh patterns such as (a|#*)).
    if (skipComments && c === "#" && cur === null && mode === null && (i === 0 || /[ \t\n;]/.test(cmd[i - 1])) && (comments === "all" || PLAIN.test(seen + cmd.slice(from, i)))) {
      seen += cmd.slice(from, i);
      const nl = cmd.indexOf("\n", i);
      i = nl < 0 ? cmd.length : nl;
      from = i;
      continue;
    }
    if (c === " " || c === "\t") {
      pushWord();
      i++;
      continue;
    }
    if (c === "\n") {
      endSeg();
      i++;
      // Skip heredoc bodies: lines up to each terminator.
      while (heredocs.length) {
        const term = heredocs.shift();
        while (i < cmd.length) {
          const nl = cmd.indexOf("\n", i);
          const line = cmd.slice(i, nl < 0 ? cmd.length : nl);
          i = nl < 0 ? cmd.length : nl + 1;
          if (line.replace(/^\t+/, "").trim() === term) break;
        }
      }
      continue;
    }
    if (c === ";" || c === "|" || (c === "&" && cmd[i + 1] !== ">")) {
      endSeg();
      if (within.at(-1) === "body" && /^;[;&|]/.test(cmd.slice(i, i + 2))) within[within.length - 1] = "pattern"; // ;;
      i += (c === "&" || c === "|") && cmd[i + 1] === c ? 2 : 1;
      continue;
    }
    // <( … ) and >( … ) run too; the words after them still belong to the command.
    if (isSub(i) || (groups && (c === "<" || c === ">") && cmd[i + 1] === "(")) {
      const e = capture(i);
      add(cmd.slice(i, e));
      mayBecomeMany = isFilled = true;
      i = e;
      continue;
    }
    if (groups && c === ")" && cur === "]]") pushWord(); // ([[ … ]])
    if (groups && (c === "(" || c === ")") && within.at(-1) !== "test") {
      if (closes && c === ")") {
        pushWord();
        if (!within.length) return i;
      }
      if (shell && c === "(" && cur === null && ARITHMETIC.test(cmd.slice(i))) {
        i = capture(i - 1);
        add("((…))");
        continue;
      }
      paren(c);
      i++;
      continue;
    }
    if (c === ">" || (c === "&" && cmd[i + 1] === ">")) {
      if (cur !== null && /^\d+$/.test(cur)) cur = null;
      else pushWord();
      i += c === "&" ? 2 : 1;
      if (cmd[i] === ">" || cmd[i] === "|") i++;
      if (shell && cmd[i] === "|" && cmd[i - 1] === ">") i++; // >>| of zsh
      if (cmd[i] === "&") {
        i++;
        while (/[\d-]/.test(cmd[i] ?? "")) i++;
        continue;
      }
      mode = "redir";
      continue;
    }
    if (c === "<") {
      if (shell && cur !== null && cur === unquoted && /^(\d+|\{\w+\})$/.test(cur)) cur = null; // 0<file, {name}<file
      else pushWord();
      i++;
      if (cmd[i] === "<") {
        i++;
        if (cmd[i] === "<") {
          i++;
          mode = "input";
        } else {
          if (cmd[i] === "-") i++;
          mode = "heredoc";
        }
      } else {
        if (shell && cmd[i] === "&") i++; // <&0 and <&-: the next word says from where
        mode = "input";
      }
      continue;
    }
    add(c, true);
    i++;
  }
  if (closes) return -1;
  endSeg();
  // Quotes left open inside skipped comments can pair up and hide a command: then read it again with no comments.
  if (comments === true && from && !PLAIN.test(seen + cmd.slice(from))) return parse(cmd, { groups });
  // Data that never ended was no data (a comment read as words, say): then nothing after it may be left out.
  if (known && within.some((what) => DATA.has(what) || what === "body")) return parse(cmd, { comments, groups: "all" });
  segs.subs = subs;
  return segs;
}

// Is this command written only in ordinary shell syntax, which the parser is known to read as bash and zsh do (a test runs
// both)? Words, quotes, plain variables, $( … ), pipes, files, comments, groups and heredocs between quotes. Returns where it
// ends (at the ) that closes a $( … ), else the end of the text), or -1 for anything else.
const PLAIN_WORD = /[\w./:@%+,={}-]+|\\;|'[^']*'|\$(\w+(?![\w[])|[?#*!](?![\w[({$])|\{\w+\})/y;
const PLAIN_BETWEEN = /[ \t]+|\\\n|&&|\|\|?(?![&|])|&(?![>&!|])|;(?![;&|])|>&\d(?=[\s;|&)]|$)|>>?(?=[ \t]*["'\w./$])|<(?=[ \t]*["'\w./$])/y;
const PLAIN_QUOTED = /[^"\\$`]+|\\["\\$`\n]|\$(\w+(?![\w[])|[?#*!](?![\w[({$])|\{\w+\}|(?=[\s.,;:/|)\]}%&<>\\'"]))/y;
const PLAIN_COMMENT = /#[^\n'"`$\\]*/y;
const PLAIN_HEREDOC = /<<-?[ \t]*(['"])(\w+)\1(?=[\s;|&)])/y;
const CHANGES_SYNTAX = /\b(alias|setopt|unsetopt|shopt|emulate)\b|\bset\b[^\n;&|]*\s[-+]\w*o[ \t]+(?!(pipefail|errexit|nounset|xtrace|noclobber)\b)/;
function plainEnd(text, start = 0, depth = 0) {
  const terms = []; // of the heredocs whose text comes after this line
  let isQuoted = false;
  let mayBegin = true; // a command may begin here
  let word = null; // the current word, a quoted or filled part of it as "
  let last = ""; // the word before
  let i = start;
  const reads = (pattern) => {
    pattern.lastIndex = i;
    const found = pattern.exec(text);
    if (found) i = pattern.lastIndex;
    return found;
  };
  // At the end of a word: a { or } in it has its pair, or is a group where one may stand. zsh makes a path of =name.
  const endsWord = () => {
    if (word === null) return true;
    const isGroup = mayBegin && (word === "{" || word === "}");
    let open = 0;
    for (const c of word) if ((open += c === "{" ? 1 : c === "}" ? -1 : 0) < 0) break;
    const isRead = isGroup || (open === 0 && !(mayBegin && word.startsWith("{")) && !/^=./.test(word));
    mayBegin &&= word === "{" || LEADING.has(word);
    [last, word] = [word, null];
    return isRead;
  };
  while (i < text.length) {
    const c = text[i];
    const at = i;
    if (c === "$" && text[i + 1] === "(" && text[i + 2] !== "(") {
      const end = depth < 20 ? plainEnd(text, i + 2, depth + 1) : -1;
      if (end < 0 || text[end] !== ")") return -1;
      i = end + 1;
      word = `${word ?? ""}"`;
    } else if (c === '"') {
      isQuoted = !isQuoted;
      word = `${word ?? ""}"`;
      i++;
    } else if (isQuoted) {
      if (!reads(PLAIN_QUOTED)) return -1;
    } else if (c === ")") {
      return depth && endsWord() && !terms.length ? i : -1;
    } else if (c === "\n") {
      if (!endsWord()) return -1;
      mayBegin = true;
      i++;
      while (terms.length) {
        const term = new RegExp(`^${terms.shift()}$`, "m").exec(text.slice(i));
        if (!term) return -1;
        i += term.index + term[0].length;
      }
    } else if (c === "#" && word === null) {
      reads(PLAIN_COMMENT);
      if (i < text.length && text[i] !== "\n") return -1;
    } else if (reads(PLAIN_WORD)) {
      word = (word ?? "") + (/['$\\]/.test(c) ? '"' : text.slice(at, i));
    } else {
      if (/^\{\w+\}$/.test(word ?? last) && /[<>]/.test(c)) return -1; // the name of a file in some shells only
      if (/^\d+$/.test(word ?? "") && /[<>]/.test(c)) word = null; // the number of a file
      if (!(text.startsWith("\\\n", i) || endsWord())) return -1;
      const heredoc = reads(PLAIN_HEREDOC);
      if (heredoc) terms.push(heredoc[2]);
      else if (!reads(PLAIN_BETWEEN)) return -1;
      if (/[;&|]/.test(c)) mayBegin = true;
    }
  }
  return isQuoted || depth || terms.length || !endsWord() ? -1 : i;
}
export const isPlainText = (command) => !CHANGES_SYNTAX.test(command) && plainEnd(command) === command.length;

// The tools that run the command written after them, all in this one table. valued: their options that take the next word as
// a value. skip: the words of their own before the command. dir and text: the option that names the folder the command
// runs in, and the one that holds the command as text; name: the option that says which text in the command stands for a name
// the tool reads. What is glued to the option is the first group. joined: the words of the command are text for a shell, and
// exec: the option after which they are not;
// file: the options that name a file it writes, as the first of its own words does.
const TIMEOUT = { valued: /^(-[fpv]*[ks]|--(kill-after|signal))$/, skip: 1 };
const RUNNERS = {
  env: { valued: /^(-[iv0]*[uCPa]|--unset|--chdir|--argv0)$/, dir: /^(?:-[iv0]*C|--chdir(?:=|$))([\s\S]*)$/, text: /^(?:-[iv0]*S|--split-string(?:=|$))([\s\S]*)$/ },
  command: {},
  exec: { valued: /^-[cl]*a$/ },
  nohup: {},
  time: { valued: /^(-[ahlpqv]*[fo]|--format|--output)$/ },
  sudo: { valued: /^(-[ABbEHiKklNnPSs]*[CDghpRrTtUu]|--(user|group|host|prompt|chdir|chroot|role|type|other-user|close-from|command-timeout))$/, dir: /^(?:-[ABbEHiKklNnPSs]*D|--chdir(?:=|$))([\s\S]*)$/ },
  nice: { valued: /^(-n|--adjustment)$/ },
  builtin: {},
  timeout: TIMEOUT,
  gtimeout: TIMEOUT,
  xargs: { valued: /^(-[0oprtx]*[adEIJLnPRSs]|--(arg-file|delimiter|max-args|max-procs|max-chars|process-slot-var))$/, name: /^(?:-[0oprtx]*[IJi]|--replace(?:=|$))([\s\S]*)$/ },
  caffeinate: { valued: /^-[dimsu]*[tw]$/ },
  stdbuf: { valued: /^(-[eio]|--(input|output|error))$/ },
  setsid: {},
  noglob: {}, // zsh
  repeat: { skip: 1 }, // zsh
  arch: { valued: /^-(arch|[de])$/ },
  doas: { valued: /^-[Lns]*[aCu]$/ },
  watch: { valued: /^(-[bcdefgprtwxC]*[nqs]|--(interval|equexit|shotsdir))$/, joined: true, exec: /^(-[bcdefgprtwC]*x|--ex)/ },
  flock: { valued: /^(-[enosuxFv]*[wE]|--(timeout|wait|conflict-exit-code))$/, skip: 1, text: /^(?:-[enosuxFv]*c|--command(?:=|$))([\s\S]*)$/ },
  script: {
    valued: /^(-[adeFfkpqr]*[tEIOBTmo]|--(echo|log-[a-z]+|logging-format|output-limit))$/, skip: 1,
    file: /^(?:-[adeFfkpqr]*[tIOBT]|--(?:log-[a-z]+|timing)(?:=|$))([\s\S]*)$/, text: /^(?:-[adeFfkpqr]*c|--command(?:=|$))([\s\S]*)$/,
  },
};
// The package managers that run a command. sub: their words for that; the others run one at once. bins: they also run an
// installed tool by its name alone, which is read when a deploy rule names it (pnpm rm is their own command). dir and text: as
// above; script: the word whose command is text for a shell, and shell: the switch that makes it so. place: the option that names
// a workspace, which is where the command runs when it is a folder. SWITCHES take no value;
// every other option is read both with and without the next word as its value, so one this does not know hides no command.
const NPM = { text: /^(?:-[abd-z]*c=?|--call(?:=|$))([\s\S]*)$/, place: /^(?:-w=?|--workspace(?:=|$))([\s\S]*)$/ };
const PNPM = { dir: /^(?:-C|--dir(?:=|$))([\s\S]*)$/, shell: /^(-[a-z]*c|--shell-mode)$/, place: /^(?:-F=?|--filter(?:-prod)?(?:=|$))([\s\S]*)$/ };
const CWD = /^--cwd(?:=|$)([\s\S]*)$/;
const PACKAGE_RUNNERS = {
  npx: NPM,
  npm: { ...NPM, sub: /^(exec?|x)$/ }, // npm takes exe for exec
  pnpm: { ...PNPM, sub: /^(dlx|exec)$/, bins: true },
  pn: { ...PNPM, sub: /^(dlx|exec)$/, bins: true },
  pnpx: PNPM,
  pnx: PNPM,
  yarn: { dir: CWD, sub: /^(dlx|exec)$/, script: "exec", bins: true },
  bun: { dir: CWD, sub: /^(x|exec)$/, script: "exec", bins: true },
  bunx: {},
  corepack: {},
};
const SWITCHES = /^(--|-[yqs]+|--(yes|quiet|silent|verbose|offline|prefer-offline|bun|no-(?!proxy$).+|[^=]+=[\s\S]*))$/;
const VERSION = /(?<=[^/])@[^/:@]+$/; // vercel@latest, not vercel@npm:other
const WRAPPERS = new Set([...Object.keys(RUNNERS), ...Object.keys(PACKAGE_RUNNERS)]);
const FIRST_READING = new Set(["env", "command", "exec", "nohup", "time", "sudo", "nice", "npx", "builtin"]); // it stays as it was
const UNKNOWN = "$stdin"; // a name xargs reads, judged like any variable
const WORDS_XARGS_ADDS = "${stdin[@]}"; // at the end of a command, any number of them
const flags = (args) => args.filter((a) => a.startsWith("-"));
const operands = (args) => args.filter((a) => !a.startsWith("-"));
const shortLetters = (args) => args.filter((a) => /^-[a-zA-Z]+$/.test(a)).map((a) => a.slice(1)).join("");
const GIT_PATH_SUBS = new Set(["checkout", "restore", "rm", "mv", "apply", "update-index"]);
const GIT_BUILTINS = new Set(["push", "commit", "config", "merge", "add", "checkout", "restore", "rm", "mv", "apply", "status", "log", "diff", "show", "fetch", "pull", "branch", "switch", "worktree", "stash", "rebase", "reset", "clean", "tag", "rev-parse", "update-index", "ls-files", "remote", "init", "clone"]);

// Branch name of the current branch's upstream (origin/main -> main), or null.
// Read from branch.<name>.merge, so it works before the remote-tracking branch exists.
function upstreamBranch(ctx) {
  const b = currentBranch(ctx);
  if (!b) return null;
  const r = spawnSync("git", ["config", "--get", `branch.${b}.merge`], { cwd: ctx.cwd, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim().replace(/^refs\/heads\//, "") : null;
}

function currentBranch(ctx) {
  const r = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd: ctx.cwd, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

function gitAlias(name, ctx) {
  const r = spawnSync("git", ["config", "--get", `alias.${name}`], { cwd: ctx.cwd, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

// git settings that make git run a program, read another config or talk to another server (review of #27: a leader's
// core.fsmonitor would run under the runner's GitHub login). Nobody sets them through the agent.
const GIT_RISKY = /^(core\.(hookspath|fsmonitor|sshcommand|pager|editor|askpass|gitproxy|worktree|attributesfile|excludesfile)|alias\.|include\.|includeif\.|filter\.|diff\.external|diff\..+\.(textconv|command)|merge\..+\.driver|credential\.|gpg\.|ssh\.|url\.|http\.|remote\..+\.(url|pushurl|push|fetch|receivepack|uploadpack|proxy)|protocol\.|uploadpack\.|receive\.|sequence\.editor|interactive\.difffilter|extensions\.)/i;
const riskyMsg = (key) => (/^(core\.hookspath|alias\.)/i.test(key) ? "setting core.hooksPath or a git alias is not allowed" : `setting git ${key.split("=")[0]} is not allowed (it can run a program or change where git reads from)`);

// one-base-rule (T-027): verify, audit-run and /pmx-status compare with origin's remote-tracking refs (verify/git.mjs
// resolveBase), so only a plain fetch from the real remote moves them. Moved to HEAD, they would leave nothing to compare.
// Case-insensitive: on macOS refs/REMOTES/ is the same folder. First layer, like the rest (replace, a script file and
// moving the local main get through; CI compares with its own copy).
const TRACKING = /(^|\/)refs\/remotes(\/|$)/i;
const TRACKING_DEST = /:((refs\/)?remotes\/|refs\/[^/:]*\*)/i; // <src>:<dst> of a refspec; refs/* covers refs/remotes
const ORIGIN = /^origin$/i;
const RUN_RECORD = /^(refs\/)?(pmx-auto\/|[^/]*\*)/i; // the record of an autonomous run (auto/record.mjs), also under refs/* or *
const OWN_RECORD = "refs/pmx-auto/ on origin holds what a resume of autonomous work is checked against; only its runner writes or removes it";
function movesTracking(sub, rest) {
  // In a session of autonomous work git refuses that fetch too, and no person is there (docs/adr/0041).
  const advice = process.env.PMX_AUTO_RUN
    ? "the runner brings main, and git in this session reaches only repositories on this computer: go on with origin/main as it is"
    : "`git fetch origin` updates them (a person runs anything else)";
  const no = (what) => `${what} can move or drop origin's remote-tracking refs, which verify compares with; ${advice}`;
  const ops = operands(rest);
  if (sub === "fast-import") return no("git fast-import");
  if (sub === "update-ref") {
    if (rest.some((a) => /^--s/.test(a))) return no("git update-ref --stdin");
    const at = rest.findIndex((a, i) => !a.startsWith("-") && rest[i - 1] !== "-m");
    return TRACKING.test(rest[at] ?? "") ? no("git update-ref on refs/remotes/") : null;
  }
  if (sub === "symbolic-ref") {
    const writes = ops.length > 1 || rest.some((a) => a === "-d" || /^--d/.test(a));
    return writes && ops.some((a) => TRACKING.test(a)) ? no("git symbolic-ref on refs/remotes/") : null;
  }
  if (sub === "fetch" || sub === "pull") return rest.some((a) => TRACKING_DEST.test(a) || (sub === "fetch" && /^--st/.test(a))) ? no(`git ${sub} into refs/remotes/ or with --stdin`) : null;
  // push . HEAD:origin/main writes this repository's own refs/remotes/origin/main.
  if (sub === "push") return ops.some((a) => TRACKING_DEST.test(a) || /^(refs\/heads\/)?origin\//i.test(a.split(":").pop())) ? no("git push to refs/remotes/ or origin/…") : null;
  if (sub === "branch") {
    const remotes = /r/.test(shortLetters(rest)) || rest.some((a) => /^--rem/.test(a));
    const del = /d/i.test(shortLetters(rest)) || rest.some((a) => /^--del/.test(a));
    return remotes && del && ops.some((a) => /^origin\//i.test(a)) ? no("git branch -r -d origin/…") : null;
  }
  if (sub === "remote") {
    const [verb, ...names] = ops;
    if (verb === "add") return rest.some((a) => /^--mi/.test(a)) ? no("git remote add --mirror") : null;
    if (verb === "set-head" && rest.some((a) => a === "-a" || /^--a/.test(a))) return null;
    return ["set-url", "set-branches", "set-head", "rename", "remove", "rm"].includes(verb) && names.some((a) => ORIGIN.test(a)) ? no(`git remote ${verb} origin`) : null;
  }
  return null;
}

function checkGit(args, ctx, depth) {
  // Global options before the subcommand.
  let i = 0;
  while (i < args.length && args[i].startsWith("-")) {
    const a = args[i];
    if (a === "-c" || a === "-C" || a === "--git-dir" || a === "--work-tree" || a === "--namespace") {
      const v = args[i + 1] ?? "";
      if (a === "-c" && GIT_RISKY.test(v)) return riskyMsg(v);
      if (a === "--work-tree") ctx = { ...ctx, workTree: enter(v, ctx) }; // where git apply may write
      if (a === "-C" || (/^--(git-dir|work-tree)$/.test(a) && otherSession(ctx, realish(absPath(v, ctx))))) ctx = { ...ctx, cwd: enter(v, ctx) };
      i += 2;
    } else {
      if (/^-c./.test(a) && GIT_RISKY.test(a.slice(2))) return riskyMsg(a.slice(2));
      if (/^--config-env/.test(a)) return "git --config-env is not allowed through the agent";
      if (/^--(git-dir|work-tree)=/.test(a) || /^-C./.test(a)) return "git with another --git-dir or --work-tree is not allowed through the agent";
      i++;
    }
  }
  const sub = args[i];
  const rest = args.slice(i + 1);
  if (!sub) return null;

  if (!GIT_BUILTINS.has(sub)) {
    const alias = gitAlias(sub, ctx);
    if (alias) return alias.startsWith("!") ? checkBash(`${alias.slice(1)} ${rest.join(" ")}`, ctx, depth + 1) : checkGit([...parse(alias)[0]?.words ?? [], ...rest], ctx, depth + 1);
  }

  // Another session's folder of the same run is only read, also when git works elsewhere and is given its path.
  const reads = stagingOpen(sub, rest) && !["add", "commit", "push", "fetch"].includes(sub);
  const from = sub === "clone" ? operands(rest)[0] : null;
  const given = sub !== "fetch" && rest.some((a) => a !== from && namesOther(ctx, a));
  if (!reads && (given || otherSession(ctx, realish(ctx.cwd)))) return `git ${sub} changes the folder of another session of this run`;

  // The worktree git works in (after -C and cd), and one that worktree move or remove names from outside.
  const staging = [otherOf(ctx, ctx.cwd)].find((o) => o && isUpdateStaging(o));
  if (staging && !stagingOpen(sub, rest)) return `git ${sub} in the worktree of a pmaster update (${staging}) may drop or change files waiting for a person's commit; a person runs it (reading, add, commit, push and a plain fetch are open)`;
  if (sub === "worktree" && (rest[0] === "move" || (rest[0] === "remove" && rest.some((a) => a === "--force" || /^-[a-zA-Z]*f/.test(a))))) {
    const hit = operands(rest.slice(1)).map((a) => otherOf(ctx, absPath(a, ctx))).find((o) => o && isUpdateStaging(o));
    if (hit) return `git worktree ${rest[0]} of a pmaster update's worktree (${hit}) drops or hides changes waiting for a person's commit; a person runs it`;
  }

  const tracking = movesTracking(sub, rest);
  if (tracking) return tracking;

  if (sub === "push") {
    const fl = flags(rest);
    if (fl.includes("--no-verify")) return "git push --no-verify skips the pre-push hook";
    if (fl.some((f) => f === "-f" || f.startsWith("--force") || f === "--mirror")) return "force push is not allowed";
    if (/f/.test(shortLetters(rest))) return "force push is not allowed";
    const ops = operands(rest);
    if (ops.some((r) => RUN_RECORD.test(r.split(":").pop()))) return OWN_RECORD;
    const refspecs = ops.slice(1);
    if (refspecs.some((r) => r.startsWith("+"))) return "force push (+refspec) is not allowed";
    if (fl.includes("--all")) return "git push --all includes protected branches";
    const deleting = fl.includes("--delete") || fl.includes("-d");
    // No refspec: the current branch and its upstream (push.default upstream pushes there).
    const targets = refspecs.length ? refspecs : [currentBranch(ctx) ?? "", upstreamBranch(ctx) ?? ""];
    for (const r of targets) {
      let dest = r.includes(":") ? r.split(":").pop() : r;
      if (dest === "HEAD" || dest === "@") dest = currentBranch(ctx) ?? dest;
      const direct = directPush(dest);
      if (direct) return direct;
    }
    if (!gitConfig(ctx.cfg).autoPush) return NO_PUSH;
    return null;
  }
  if (sub === "commit") {
    if (rest.includes("--no-verify") || /n/.test(shortLetters(rest))) return "git commit --no-verify skips the pre-commit hook";
    if (!gitConfig(ctx.cfg).autoCommit) return NO_COMMIT;
    return null;
  }
  // send-pack pushes without running the pre-push hook.
  if (sub === "send-pack") return "git send-pack skips the pre-push hook; use git push";
  // Other commands that make commits or move a branch to a new commit.
  if (!gitConfig(ctx.cfg).autoCommit) {
    const stop = rest.some((a) => /^--(abort|quit|skip|no-commit)$/.test(a) || a === "-n");
    if (["cherry-pick", "revert", "rebase"].includes(sub) && !stop) return NO_COMMIT;
    if (sub === "commit-tree") return NO_COMMIT;
    if (sub === "update-ref" && rest.some((a) => /^(refs\/)?heads\//.test(a) || a === "HEAD")) return NO_COMMIT;
    if (sub === "pull" && !rest.includes("--ff-only")) return `${NO_COMMIT} (git pull may make a merge commit; use git pull --ff-only)`;
  }
  if (sub === "merge") {
    if (rest.some((a) => a === "--abort" || a === "--quit")) return null;
    return "git merge is not allowed through the agent (the user merges)";
  }
  if (sub === "config") {
    // Reading is fine (`git config core.hooksPath`, `--get`, `--list`); setting risky keys is not, and an autonomous
    // session sets no git config at all (it is shared with the person's checkout and read by the runner's git).
    const ops = [];
    for (let k = 0; k < rest.length; k++) {
      if (/^(--file|-f|--blob|--type|--default|--comment|--value)$/.test(rest[k])) k++;
      else if (!rest[k].startsWith("-")) ops.push(rest[k]);
    }
    const verb = ["set", "unset", "rename-section", "remove-section", "edit", "get", "list", "get-color", "get-colorbool"].includes(ops[0]) ? ops.shift() : null;
    const writes = ["set", "unset", "rename-section", "remove-section", "edit"].includes(verb) || rest.some((a) => /^--(unset|unset-all|add|replace-all|rename-section|remove-section|edit)$|^-e$/.test(a));
    const reads = ["get", "list", "get-color", "get-colorbool"].includes(verb) || rest.some((a) => /^--(get|get-all|get-regexp|get-urlmatch|list)$|^-l$/.test(a));
    if (!writes && (reads || ops.length < 2)) return null;
    if (process.env.PMX_AUTO_RUN) return "an autonomous session does not change git config (the runner's git reads it)";
    if (/section$/.test(verb ?? rest.find((a) => /^--(rename|remove)-section$/.test(a)) ?? "") && ops.some((a) => /^remote\./i.test(a))) return riskyMsg(`${ops[0]} section`);
    const key = ops[0] ?? "";
    if (GIT_RISKY.test(key) || rest.some((a) => /^-e$|^--edit$/.test(a)) || verb === "edit") return /^(core\.hookspath|alias\.)/i.test(key) ? "changing core.hooksPath or git aliases is not allowed" : riskyMsg(key || "config --edit");
    return null;
  }
  // Forced deletes skip git's own refusals (branch not merged, worktree with changes): a person decides (real-use F17).
  if (sub === "branch") {
    const letters = shortLetters(rest);
    const del = letters.includes("D") || letters.includes("d") || rest.includes("--delete");
    if ((letters.includes("D") || (del && (letters.includes("f") || rest.includes("--force"))))) return "git branch -D deletes a branch even if it is not merged (needs a person; git branch -d is allowed)";
    return null;
  }
  // A worktree in a temp directory (the judge's clean copies) may be force-removed.
  const scratch = (a) => underTmp(absPath(a, ctx));
  if (sub === "worktree" && rest[0] === "remove" && rest.some((a) => a === "--force" || /^-[a-zA-Z]*f/.test(a)) && !operands(rest.slice(1)).every(scratch)) {
    return "git worktree remove --force discards the worktree's uncommitted changes (needs a person; without --force is allowed)";
  }
  if (sub === "clean") {
    if (rest.some((a) => a === "-n" || a === "--dry-run" || /^-[a-zA-Z]*n/.test(a))) return null;
    if (/[xX]/.test(shortLetters(rest))) return "git clean -x/-X also deletes ignored files such as .pmaster/state (needs a person)";
    if (operands(rest).some((a) => isProtected(a, ctx))) return "git clean on a protected path is not allowed";
    return null;
  }
  if (sub === "reset" && rest.includes("--hard")) {
    const dirty = dirtyProtected(ctx);
    if (dirty.length) return `git reset --hard would discard uncommitted changes to protected paths (${dirty.slice(0, 3).join(", ")})`;
    return null;
  }
  if (sub === "apply" || sub === "am") {
    const patchProblem = checkGitPatch(sub, rest, ctx);
    if (patchProblem || sub === "apply" || gitConfig(ctx.cfg).autoCommit || rest.some((a) => /^--(abort|quit|skip|show-current-patch)/.test(a))) return patchProblem;
    return NO_COMMIT; // git am makes commits
  }
  if (sub === "add") {
    if (operands(rest).some(isEnvFile)) return "adding a .env file is not allowed (secrets)";
    return null;
  }
  if (GIT_PATH_SUBS.has(sub)) {
    const ops = operands(rest);
    if (ops.some((a) => isProtected(a, ctx))) return `git ${sub} on a protected path is not allowed`;
    if ((sub === "rm" || sub === "mv") && ops.some((a) => holdsProtected(a, ctx))) return `git ${sub} on a folder that holds protected paths is not allowed`;
  }
  return null;
}

// The files a patch names (self-correct SC12): `diff --git`, `---`, `+++`, `***`, `Index:` and rename lines. A name is taken as
// written and up to its first blank, a quoted one also as git reads it (\157 is o). A rename has no a/ in front, so it is
// taken with one too. indented: patch(1) also reads a diff that stands further in.
function patchNames(text, indented) {
  const names = [];
  const add = (word) => {
    const quoted = /^"((?:[^"\\]|\\.)+)"/.exec(word);
    if (quoted) names.push(quoted[1], unquoted(quoted[1]));
    else names.push(word.split("\t")[0].trim(), word.split(/\s/)[0]);
  };
  for (const whole of text.split("\n")) {
    const line = indented ? whole.replace(/^[ \tX]*(- )*/, "") : whole;
    const git = /^diff --git ("(?:[^"\\]|\\.)+"|\S+) ("(?:[^"\\]|\\.)+"|\S+)/.exec(line);
    const moved = /^(?:rename (?:from|to|old|new)|copy to) ("?)(.+)/.exec(line);
    const header = /^(?:(?:---|\+\+\+|\*\*\*)\s|Index:)\s*(\S.*)/.exec(line);
    if (git) [git[1], git[2]].forEach(add);
    if (moved) ["", "a/"].forEach((before) => add(moved[1] + before + moved[2]));
    if (header) add(header[1]);
  }
  return [...new Set(names)].filter((name) => name && name !== "/dev/null");
}
const ESCAPES = { a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13 };
function unquoted(name) {
  const bytes = [...name.matchAll(/\\([0-3][0-7]{2})|\\([\s\S])|([^\\]+)/g)].map(([, octal, letter, plain]) =>
    (octal ? Buffer.from([parseInt(octal, 8)]) : ESCAPES[letter] ? Buffer.from([ESCAPES[letter]]) : Buffer.from(letter ?? plain)));
  return Buffer.concat(bytes).toString("utf8");
}
// A name without its first parts, with // read as two slashes (git) and as one (patch). One with fewer parts keeps its last:
// git and patch may still find that file.
function stripped(name, strip) {
  return [...new Set([name, name.replace(/\/+/g, "/")])].flatMap((written) => {
    const parts = written.split("/");
    if (strip === null) return parts.map((_, n) => parts.slice(n).join("/"));
    return parts.length > strip ? parts.slice(strip).join("/") : parts.at(-1);
  });
}

// The count of -p, or null for any: of -p1N the tools read the 1, and not every version reads such a value alike.
const stripCount = (value) => (/^\d{1,3}$/.test(value) ? Number(value) : null);

const isStdin = (file) => /^(-|\/dev\/(stdin|fd\/0)|\/proc\/self\/fd\/0)$/.test(file);
const patchFile = (word, ctx) => (isStdin(word) ? word : absPath(word, ctx));

// A patch must not write a protected path. folders: where the tool may put its files; strip: how many first parts of a name
// it leaves out (null: any number). A patch that cannot be read, or names no file, cannot be checked: it is blocked where it may
// write this project, also from a folder around it, and passes in another repository or a scratch folder.
function patchWrites(files, { folders, strip, named = false }, ctx, what) {
  // Outside only when both the path as written and the real one are: one of them and ctx.root may go through a link.
  const isOutside = (dir) => relIn(ctx.root, dir) === null && relIn(realish(ctx.root), realish(dir)) === null;
  const unread = (why) => (folders.some((dir) => !isOutside(dir) || otherOf(ctx, dir) || holdsProtected(dir, ctx)) ? why : null);
  const piped = `${what} reads the patch from a pipe, so its files cannot be checked; pass the patch file`;
  if (!files.length) return unread(piped);
  const judged = new Set();
  for (const f of files) {
    let text = "";
    let why = isStdin(f) ? piped : null;
    try {
      if (!why && !statSync(f).isFile()) throw new Error("not a file"); // reading a named pipe would wait for its writer
      if (!why) text = readFileSync(f, "utf8");
    } catch {
      why = `${what}: cannot read the patch ${f} to check the files it writes`;
    }
    const names = patchNames(text, what === "patch");
    if (!names.length && !named) why ??= `${what}: the patch ${f} names no file, so it cannot be checked`;
    const no = why && unread(why);
    if (no) return no;
    for (const name of names) for (const left of stripped(name, strip)) for (const dir of folders) for (const target of [path.resolve(dir, left), path.join(dir, left)]) {
      if (judged.has(target)) continue;
      judged.add(target);
      if (isProtected(target, ctx)) return `${what} writes a protected path (${left}); a person applies it with \`! ${what} …\``;
    }
  }
  return null;
}

function gitTop(ctx) {
  const r = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd: ctx.cwd, encoding: "utf8" });
  if (r.status !== 0) return ctx.cwd;
  // git prints the real path (/private/var/... on macOS); keep it comparable with ctx.root.
  const top = r.stdout.trim();
  const real = (p) => {
    try {
      return realpathSync(p);
    } catch {
      return p;
    }
  };
  const root = real(ctx.root);
  return top === root || top.startsWith(`${root}/`) ? ctx.root + top.slice(root.length) : top;
}

// The options of git apply and git am that take the next word as a value; a long name may be cut short.
const GIT_PATCH_VALUES = ["exclude", "include", "whitespace", "build-fake-ancestor", "patch-format", "resolvemsg"];
function checkGitPatch(sub, rest, ctx) {
  let strip = 1;
  let below = ""; // --directory, also written shorter (--dir); the last one counts
  const files = [];
  const given = []; // the options, without values and what stands after --
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--") {
      files.push(...rest.slice(i + 1).map((file) => patchFile(file, ctx)));
      break;
    }
    const glued = /^-[^-=pC]*p(.*)$/.exec(a); // -p1, -p 1, -vp1
    if (glued) strip = stripCount(glued[1] || rest[++i]);
    else if (/^--d/.test(a) && "--directory".startsWith(a.split("=")[0])) below = a.includes("=") ? a.slice(a.indexOf("=") + 1) : rest[++i] ?? "";
    else if (/^-[^-=pC]*C$/.test(a) || (/^--[a-z]/.test(a) && GIT_PATCH_VALUES.some((name) => name.startsWith(a.slice(2))))) i++;
    else if (!a.startsWith("-") || a === "-") files.push(patchFile(a, ctx));
    else given.push(a);
  }
  if (given.some((a) => /^(--continue|-r|--resolved)$/.test(a))) return null;
  if (sub === "am" && given.some((a) => /^--(abort|quit|skip|show-current-patch)/.test(a))) return null;
  const onlyShows = given.some((a) => /^--(check|stat|numstat|summary)$/.test(a)) && !given.some((a) => /^--(ap|no-[cns])/.test(a)); // --apply, --no-check
  if (sub === "apply" && onlyShows) return null;
  // git am works at the top; git apply puts a patch without `diff --git` lines in the folder it is called from.
  const starts = sub === "am" ? [gitTop(ctx)] : [gitTop(ctx), ctx.cwd, ctx.workTree].filter(Boolean);
  const folders = [...new Set(starts.flatMap((dir) => [path.join(dir, below), path.resolve(dir, below)]))];
  return remembering(() => patchWrites([...files, ...(ctx.inputs ?? [])], { folders, strip }, ctx, `git ${sub}`));
}

// The options of patch(1) that take a value, of its GNU and BSD versions. A value may be glued to the letter, letters may stand
// together (-Nd docs), and a long name may be cut short (--dir docs). suffixed: what is glued to -b is its value, as in BSD.
const PATCH_VALUES = { B: "prefix", D: "ifdef", d: "directory", F: "fuzz", g: "get", i: "input", o: "output", p: "strip", r: "reject-file", V: "version-control", x: "debug", Y: "basename-prefix", z: "suffix" };
const PATCH_NAMES = [...Object.values(PATCH_VALUES), "quoting-style"];
function patchOptions(args, suffixed) {
  const words = [];
  const values = {}; // by long name, in the order given
  let checks = false; // it only says what it would do
  const add = (name, value = "") => (values[name] ??= []).push(value);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--") {
      words.push(...args.slice(i + 1));
      break;
    }
    const long = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(args[i]);
    const name = long && PATCH_NAMES.find((n) => n.startsWith(long[1]));
    const short = /^-([A-Za-z]*?)([BDdFgioprVxYz])([\s\S]*)$/.exec(args[i]);
    if (suffixed && short?.[1].includes("b")) continue;
    if (name) add(name, long[2] ?? args[++i]);
    else if (!long && short) add(PATCH_VALUES[short[2]], short[3] || args[++i]);
    else if (/^(--dry-run|-C|--check)$/.test(args[i])) checks = true;
    else if (!args[i].startsWith("-") || args[i] === "-") words.push(args[i]);
  }
  return { words, values, checks };
}

// patch(1): it goes into each -d first, and looks there for the patch file and the files to write. Without -p any strip level counts.
function checkPatchCmd(args, ctx) {
  const judge = (suffixed) => judgePatch(patchOptions(args, suffixed), ctx);
  return judge(false) ?? (args.some((a) => /^-[A-Za-z]*b./.test(a)) ? judge(true) : null);
}
function judgePatch({ words: [target, file], values, checks }, ctx) {
  if (checks) return null;
  const dir = (values.directory ?? []).reduce((cwd, folder) => enter(folder, { ...ctx, cwd }), ctx.cwd);
  const there = { ...ctx, cwd: dir };
  const hit = [target, ...(values.output ?? []), ...(values["reject-file"] ?? [])].find((f) => isProtected(f, there));
  if (hit) return `patch writes a protected path (${hit})`;
  const files = [...(ctx.inputs ?? []), ...[file, ...(values.input ?? [])].filter(Boolean).map((f) => patchFile(f, there))];
  const strip = values.strip ? stripCount(values.strip.at(-1)) : null;
  return remembering(() => patchWrites(files, { folders: [dir], strip, named: Boolean(target) }, ctx, "patch"));
}

const unescaped = (text) => { try { return decodeURIComponent(text); } catch { return text; } };

// Making a repository, showing it to everyone and deleting it are a person's (github-setup), whatever git.autoPush says:
// the AI would do it without the secret scan and the question of the command. Looking and editing a description stay open.
const PERSON_REPOSITORY = "making a GitHub repository, changing who sees it, giving it away and deleting it are a person's: they run scripts/pmx-config github in a terminal of their own";
const API_SHORT = { X: "method", f: "raw-field", F: "field", H: "header", q: "jq", t: "template", p: "preview" };
const API_VALUES = new Set([...Object.values(API_SHORT), "input", "cache", "hostname"]);
const isUnread = (word) => /[$`]/.test(word); // the shell fills it in later

// The address of a gh api call without its host, query and extra slashes. A part that the shell or xargs fills in later is
// a *: $NAME, $?, ${…}, $(…), `…`, {}, and {branch} and :branch, which gh fills in. The host and the query end where they do in
// the text as written: a %23 or %3F is part of a name. On an Enterprise server the API is below /api.
const FILLED_IN = /\$\{[^}]*\}|`[^`]*`|\$(\w+|[?#@*!$-])|\{(branch)?\}|:branch\b/g;
function apiAddress(word) {
  let known = "";
  for (let i = 0; i < word.length; i++) {
    const end = word.startsWith("$(", i) ? closingParen(word, i + 1) : -1;
    if (end > 0) { known += "*"; i = end; } else known += word[i];
  }
  const written = known.replace(FILLED_IN, "*").replace(/^[^/]*:\/\/[^/]+/, "").replace(/[?#].*$/, "");
  const address = unescaped(written).replace(/\/+/g, "/").replace(/(^|\/)(\.\/)+/g, "$1").replace(/\/\.$/, "");
  return withoutParents(address).replace(/^\/|\/$/g, "").toLowerCase().replace(/^(\*\/)?api\/(v3\/|(?=graphql$))/, "");
}
const LONGEST_ADDRESS = 2000; // a longer word is no address GitHub has; reading it as one would only take time
const isAllUnread = (word) => (word.length > LONGEST_ADDRESS ? isUnread(word) : /^\*+$/.test(apiAddress(word))); // nothing of it is written here
// Can the shell make several words of this one, an option among them? ctx.whole has the words of the command that stay one,
// as quotes tell; any other word is judged by its text (one from another place, or changed on the way).
const LIST = new RegExp(String.raw`${LIST_IN_QUOTES.source}|\$(\*|\{\w+\[\*)`); // $* and ${A[*]} stay one word only in quotes
const isList = (word) => LIST.test(word);
const maySplit = (word, ctx) => ctx.splits?.includes(word) || (!ctx.whole?.includes(word) && (/[$`]|^(-.*)?[*?[]/.test(word) || hasBraceList(word)));
const mayBeOptions = (word, ctx) => maySplit(word, ctx) && (isList(word) || isAllUnread(word) || hasBraceList(word) || /^[*?[]/.test(word));
const withoutParents = (address) => {
  const shorter = address.replace(/\*\/\.\.(?=\/|$)/, "*").replace(/(^|\/)(?!\.\.\/)[^/*]+\/\.\.(?:\/|$)/, "$1");
  return shorter === address ? address : withoutParents(shorter);
};

// Can this address become that one? In address * stands for any text, at the start also for a host; in wanted + is one
// part of a path and # one or more.
function couldBe(address, wanted) {
  if (address.startsWith("*/") && couldBe(address.slice(2), wanted)) return true;
  let ends = new Set([0]); // where in wanted the text read so far may end
  for (const c of address) {
    const next = new Set();
    for (const k of ends) {
      if (c === "*") for (let to = k; to <= wanted.length; to++) next.add(to);
      if (wanted[k] === "#" || (wanted[k] === "+" && c !== "/")) next.add(k).add(k + 1);
      if (wanted[k] === c) next.add(k + 1);
    }
    ends = next;
  }
  return ends.has(wanted.length);
}

// A gh api call as gh reads it: { paths, method, fields: [{ name, value }], hasInput, isOpenEnded, isPlainRead }. The value of a
// flag is the next word or in the same one: -X PUT, -XPUT, -X=PUT, -iXPUT, --method=PUT; in -t= it is the = itself. paths: the
// words that may be the address. isOpenEnded: the call may do more than what is read here, since a word may be an option the
// shell fills in, or since gh takes one address and there are more. isPlainRead: it only reads, and that is certain: every word
// is one this knows, in its ordinary form.
const API_SWITCHES = new Set(["-i", "--include", "--paginate", "--slurp", "--silent", "--verbose"]);
function apiCall(args, ctx) {
  const call = { paths: [], method: "", fields: [], hasInput: false, isOpenEnded: args.some((a) => isList(a) && maySplit(a, ctx)) };
  const words = [];
  let mayWrite = false; // a header may make a write of a call, never a read of a write
  let isOrdinary = !args.some((a) => maySplit(a, ctx));
  const take = (name, value = "", word = value) => {
    if (name === "header") mayWrite ||= /^x-(http-)?method-override\s*:(?!\s*(GET|HEAD)\s*$)/i.test(value);
    if (name === "header") call.isOpenEnded ||= isUnread(value.split(":")[0]);
    if (name === "method") call.method = value.toUpperCase();
    if (name === "input") call.hasInput = true;
    if (name === "field" || name === "raw-field") call.fields.push({ name: value.split("=")[0], value: value.slice(value.indexOf("=") + 1), word });
    call.isOpenEnded ||= maySplit(word, ctx) && mayBeOptions(value, { whole: [] });
    isOrdinary &&= !/^(-|=|$)/.test(value);
  };
  for (let i = 0; i < args.length; i++) {
    const long = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(args[i]);
    const [, letter, glued] = /^-i*([XfFHqtp])([\s\S]*)$/.exec(args[i]) ?? [];
    if (long && API_VALUES.has(long[1])) take(long[1], ...(long[2] === undefined ? [args[++i]] : [long[2], args[i]]));
    else if (letter) take(API_SHORT[letter], ...(glued ? [glued.replace(/^=(?=[\s\S])/, ""), args[i]] : [args[++i]]));
    else if (args[i].startsWith("-")) {
      call.isOpenEnded ||= isUnread(args[i]) || maySplit(args[i], ctx);
      isOrdinary &&= API_SWITCHES.has(args[i]);
    } else words.push(args[i]);
  }
  const note = words.findIndex((word) => word.startsWith("#")); // a comment, when the quotes in it kept it from being skipped
  const isMore = Boolean(ctx.opened) && words.slice(0, note < 0 ? undefined : note).length > 1; // the first reading takes the words in <( … ) for words of gh
  call.isOpenEnded ||= isMore || words.some((word) => mayBeOptions(word, ctx) || word.length > LONGEST_ADDRESS);
  const written = words.slice(0, 5).filter((word) => word.length <= LONGEST_ADDRESS && !isAllUnread(word)); // of more than one, enough to say what it would do
  call.paths = written.length ? written.map(apiAddress) : ["*"];
  call.method ||= call.fields.length || call.hasInput ? "POST" : "GET";
  if (mayWrite || !/^[A-Z]+$/.test(call.method)) call.method = "$METHOD"; // any of them
  call.isPlainRead = ["GET", "HEAD"].includes(call.method) && !call.isOpenEnded && isOrdinary;
  return call;
}

// The text of a GraphQL call: { query, all }. all: with the values of its variables. command: the whole text the AI runs, which
// is both when the query cannot be read here, since a query in a variable may be written out there. A query that the shell
// puts nothing in (ctx.literal) is all there is; @file, @- and --input take it from elsewhere, which may be this command.
function graphqlText(args, { fields, hasInput }, { command = "", literal = [] }) {
  const written = fields.filter(({ name }) => name === "query");
  const queries = written.map(({ value }) => value);
  const isWhole = ({ value, word }) => !value.startsWith("@") && (!isUnread(value) || literal.includes(word));
  const canBeRead = queries.length > 0 && !hasInput && !fields.some(({ name }) => isUnread(name)) && written.every(isWhole);
  const all = (canBeRead ? "" : command) + args.join(" ");
  return { query: canBeRead ? queries.join("\n") : all, all, fields, canBeRead };
}

function changesRepository({ path: at, method, fields, hasInput }) {
  const has = (names) => fields.some(({ name }) => names.includes(name));
  const mayHaveAny = hasInput || fields.some(({ name }) => isUnread(name));
  // Making one. An address that only may be such a place counts when a new repository's name may be in the call.
  if (/^(user\/repos|(orgs|organizations)\/[^/]+\/repos|(repos\/[^/]+|repositories)\/[^/]+\/generate)$/.test(at)) return true;
  const mayMake = ["user/repos", "orgs/+/repos", "organizations/+/repos"].some((x) => couldBe(at, x)) || (at.endsWith("/generate") && ["repos/+/+/generate", "repositories/+/generate"].some((x) => couldBe(at, x)));
  if (mayMake && (method === "POST" || isUnread(method)) && (has(["name"]) || mayHaveAny)) return true;
  // Changing or deleting one.
  if (!["repos/+/+", "repositories/+"].some((x) => couldBe(at, x))) return false;
  if (method === "DELETE" || isUnread(method) || has(["visibility", "private"])) return true;
  const isBelow = ["POST", "PUT"].includes(method) && /^(repos\/)?\*\/[^*/]+$/.test(at); // repos/$REPO/issues, with owner and name in one
  return mayHaveAny && !isBelow;
}

// github-tools-follow-git: what the AI may write on GitHub follows the git settings, whichever tool it uses. Each write is
// one of these kinds, and the tables below say which tool, command, address and GraphQL mutation is which kind.
const pushOff = (ctx) => (gitConfig(ctx.cfg).autoPush ? null : NO_PUSH);
const GITHUB_WRITES = {
  merge: () => "merging on GitHub or with gh pr merge is not allowed (the user merges)",
  protection: () => "changing branch protection on GitHub is not allowed; the user changes it",
  person: () => PERSON_REPOSITORY,
  gist: () => "a gist goes up without the secret scan; the user makes it",
  alias: () => "a gh alias hides the command it stands for from this check; write the command out (the user makes aliases)",
  file: (ctx) => pushOff(ctx) ?? "writing a file or a commit on GitHub itself skips the secret scan of the pre-push hook; commit here and use git push",
  unnamedBranch: (ctx) => pushOff(ctx) ?? "this changes a branch on GitHub that may be main or dev; merge or rename it here and use git push",
  pull: pushOff,
  // names: what the call names the branch; without one GitHub names it after the issue.
  issueBranch: (ctx, { names = [] }) => (names.length ? GITHUB_WRITES.branch(ctx, { refs: names }) : pushOff(ctx)),
  // refs: the branches the call makes, moves or deletes, as far as it can be read.
  branch(ctx, { refs = [], isForced = false }) {
    if (refs.some((ref) => /pmx-auto/i.test(ref))) return OWN_RECORD;
    const direct = pushOff(ctx) ?? refs.map(directPush).find(Boolean);
    if (direct) return direct;
    if (isForced) return "force push is not allowed";
    return refs.length && !refs.some((ref) => /[*$`@{:\\]/.test(ref)) ? null : "the branch this writes on GitHub cannot be read and may be main or dev; write its name out or use git push";
  },
};

const MCP_WRITES = {
  merge_pull_request: "merge", enable_pull_request_auto_merge: "merge", push_files: "file", create_or_update_file: "file", delete_file: "file", create_gist: "gist", update_gist: "gist",
  create_branch: "branch", update_pull_request_branch: "unnamedBranch", create_pull_request: "pull", create_pull_request_with_copilot: "pull", assign_copilot_to_issue: "pull",
};
// Another server may have a tool of the same name (delete_file): it counts when the server is GitHub's or the call names a repository.
function checkMcpGithub(name, input, ctx) {
  const [, server = "", tool = ""] = /^mcp__(.+)__(.+)$/.exec(name) ?? [];
  if (!Object.hasOwn(MCP_WRITES, tool) || !(/github/i.test(server) || (input.owner && input.repo))) return null;
  return GITHUB_WRITES[MCP_WRITES[tool]](ctx, { refs: [input.branch].filter(Boolean) });
}

const GH_WRITES = {
  pr: { merge: "merge", create: "pull", new: "pull", revert: "pull", "update-branch": "unnamedBranch", close: "unnamedBranch" },
  issue: { develop: "issueBranch" },
  repo: { create: "person", new: "person", delete: "person", edit: "person", sync: "unnamedBranch" },
  gist: { create: "gist", new: "gist", edit: "gist" },
  alias: { set: "alias", import: "alias" },
  ...Object.fromEntries(["agent-task", "agent-tasks", "agent", "agents"].map((group) => [group, { create: "pull" }])),
};
const entryOf = (table, key) => (Object.hasOwn(table, key) ? table[key] : undefined);
// The commands of the table that write only with some options. rest: the words after the verb.
const GH_ONLY_WRITES = {
  edit(rest, _, ctx) {
    const operands = rest.filter((w, i) => !w.startsWith("-") && !/^-/.test(rest[i - 1] ?? "")); // it takes one, the repository
    return rest.some((w, i) => /^--visibility(=|$)/.test(w) || (i > 0 && mayBeOptions(w, ctx))) || rest.some((w) => isList(w) && maySplit(w, ctx)) || operands.slice(1).some(isUnread);
  },
  // It deletes the branch only when told to.
  close: (rest, _, ctx) => rest.some((w, i) => /^(-d|--delete-branch(=|$))/.test(w) || (i > 0 && mayBeOptions(w, ctx)) || (isList(w) && maySplit(w, ctx))),
  // Without a repository it only brings the local one up to date.
  sync: (rest, namesRepository) => namesRepository || rest.some((w, i) => !w.startsWith("-") && !/^(-[bs]|--(branch|source))$/.test(rest[i - 1])),
  develop: (rest, _, ctx) => issueBranchNames(rest, ctx).length > 0 || !rest.some((w) => ["--list", "-l"].includes(w)) || rest.some((w) => /^(-l|--list)=/.test(w)),
};
function issueBranchNames(rest, ctx) {
  const named = rest.map((w, i) => [/^(?:-[cl]*n=?|--name(?:=|$))([\s\S]*)$/.exec(w), rest[i + 1]]).filter(([option]) => option);
  return [...named.map(([option, next]) => option[1] || next || "*"), ...rest.filter((w) => isList(w) && maySplit(w, ctx)).map(() => "*")];
}
function checkGhCommand([group = "", verb = ""], words, namesRepository, ctx) {
  const rest = words.slice(words.indexOf(verb) + 1);
  for (const [name, writes] of Object.entries(GH_WRITES)) {
    if (name !== group && !isUnread(group)) continue;
    const isUnsaid = isUnread(verb) || (!verb && maySplit(group, ctx)); // $COMMAND may be all of it
    const verbs = isUnsaid ? Object.keys(writes) : [verb].filter((v) => entryOf(writes, v));
    for (const v of verbs) {
      const isOnlyRead = name !== "gist" && v === verb && entryOf(GH_ONLY_WRITES, v)?.(rest, namesRepository, ctx) === false;
      const why = !isOnlyRead && GITHUB_WRITES[writes[v]](ctx, { names: issueBranchNames(rest, ctx) });
      if (why && (isUnsaid || isUnread(group))) return `${why}. If this is another command, write its name out right after gh, and put double quotes around each variable`;
      const isUnsure = ["edit", "close"].includes(v) && !rest.some((w) => /^(--visibility|-d|--delete-branch)(=|$)/.test(w));
      if (why) return isUnsure ? `${why}. If this does something else, put double quotes around each variable and write a list in braces out` : why;
    }
  }
  return null;
}

const GRAPHQL_WRITES = [
  ["merge", /\b(mergePullRequest|enablePullRequestAutoMerge|enqueuePullRequest|mergeBranch)\b/],
  ["protection", /\b(create|update|delete)(BranchProtectionRule|RepositoryRuleset)\b/],
  ["person", /\b(create|cloneTemplate|delete)Repository\b/],
  ["file", /\bcreateCommitOnBranch\b/],
  ["unnamedBranch", /\b(updateRefs?|deleteRef|updatePullRequestBranch)\b/],
  ["branch", /\bcreateRef\b/],
  ["issueBranch", /\bcreateLinkedBranch\b/],
  ["pull", /\b(createPullRequest|revertPullRequest)\b/],
];
// What a GraphQL text gives as name: "…", or as name: $variable with the value of that field; a name or an input that is not
// written out is a *.
function graphqlNames(text, fields) {
  const valueOf = (variable) => fields.find(({ name }) => name === variable)?.value;
  const names = [...text.matchAll(/\bname[\s,]*:[\s,]*(?:\\?"((?:[^"\\]|\\[^"])*)|\$(\w+))/g)].map(([, written, variable]) => (variable ? valueOf(variable) : written) || "*");
  const isHidden = names.length < (text.match(/\bname(?=[\s,]*[:#])/g) ?? []).length || /\binput\b(?![\s,]*:[\s,]*\{)/.test(text);
  return isHidden ? [...names, "*"] : names;
}
// The name of a mutation, before its (input: …), that the shell fills in.
const FILLED_IN_MUTATION = /(?<![\w${}])[\w{}]*\$[\w${}]*\s*\(\s*input\s*:|[)`]\w*\s*\(\s*input\s*:/;
// The comments and the texts in a GraphQL query, which name no mutation.
const GRAPHQL_TEXTS = /#[^\n\r]*|"""(?:\\"""|[^])*?"""|"(?:\\.|[^"\\\n\r])*"/g;
function checkGraphql({ query, all, fields, canBeRead }, ctx) {
  if (/refs\S*pmx-auto/i.test(unescaped(all))) return OWN_RECORD;
  if (FILLED_IN_MUTATION.test(query)) return "the shell fills in the name of this GraphQL mutation, so what it does cannot be read; write the name out";
  const names = graphqlNames(query, fields);
  const calls = canBeRead ? query.replace(GRAPHQL_TEXTS, (text) => (text[0] === "#" ? "" : '""')) : query;
  for (const [kind, mutation] of GRAPHQL_WRITES) {
    const why = mutation.test(calls) && GITHUB_WRITES[kind](ctx, { refs: names, names });
    if (why) return why;
  }
  return null;
}

// What the AI never does, known by a part of the address alone: wherever the part stands, whatever comes before it and however
// the call is written, only a plain read passes. So an address or an option this file does not know is refused, not let through.
const NEVER_WRITTEN = Object.entries({ merge: "merge", merges: "merge", protection: "protection", rulesets: "protection", transfer: "person" })
  .map(([name, kind]) => ({ name, kind, begins: new RegExp(`^${name}(?![\\w-])`) }));
// Names that a person gives may be the same words. They are left out only where they stand in an address that is all written
// out: the owner and the repository, a workflow file, a label; git/refs and contents are judged by the table below.
const OWNER_PART = /^(repos\/[^/]+\/[^/]+|(repositories|orgs|organizations|enterprises|users)\/[^/]+)(\/|$)(actions\/workflows\/[^/]+)?/;
const GIVEN_NAME_BELOW = /^((issues\/[^/]+\/)?labels|git\/refs|contents)(\/|$)/;
function neverWritten(address) {
  const rest = address.includes("*") ? address : address.replace(OWNER_PART, "");
  if (rest !== address && GIVEN_NAME_BELOW.test(rest)) return undefined;
  const parts = rest.split("/");
  const isNamed = (part, { name, begins }) => begins.test(part) || (/[^*]/.test(part) && part.includes("*") && couldBe(part, name));
  return NEVER_WRITTEN.find((never) => parts.some((part) => isNamed(part, never)))?.kind;
}

// Addresses of gh api that write, the first that fits counts. at: below a repository, or from the start with a /; isDeep:
// all that is below it too; name: the part that must be written out for an address the shell fills in to count, unless a
// field only this write has (tell) is there (not in a POST whose address names something after the unread part, such as
// /reactions, whose field is content too); method: only with this one; open: these calls pass.
const API_WRITES = [
  { kind: "merge", at: "pulls/+/merge", name: "merge", tell: "merge_method" },
  { kind: "merge", at: "merges", name: "merges", tell: "head" },
  { kind: "file", at: "contents", name: "contents", tell: "content", isDeep: true },
  ...["git/blobs", "git/trees", "git/commits", "git/tags"].map((at) => ({ kind: "file", at, name: at, isDeep: true })),
  { kind: "file", at: "code-scanning/alerts/+/autofix/commits", name: "autofix/commits", tell: "target_ref" },
  { kind: "branch", at: "git/refs", name: "git/refs", tell: "sha", isDeep: true },
  { kind: "unnamedBranch", at: "pulls/+/update-branch", name: "update-branch" },
  { kind: "unnamedBranch", at: "merge-upstream", name: "merge-upstream" },
  { kind: "unnamedBranch", at: "branches/#/rename", name: "rename" },
  // Nothing else is written there, so a part that cannot be read is a merge or a protection rule.
  { kind: "merge", at: "pulls/+/+", name: /\/pulls\/[^/]*\/(?!(reviews|requested_reviewers|comments|commits|files)\/)./, method: "PUT" },
  { kind: "protection", at: "branches/#", name: "branches" },
  ...["pulls/+/comments", "pulls/comments"].map((at) => ({ kind: "open", at, name: "comments", isDeep: true })),
  { kind: "pull", at: "pulls", name: "pulls", isDeep: true, isDeleteOpen: true },
  ...["/gists", "/gists/+"].map((at) => ({ kind: "gist", at, name: "gists", isDeleteOpen: true })),
];
function fitsAddress({ at, name, tell, isDeep, isDeleteOpen, method: only }, { path: address, method, fields, hasInput }) {
  if (only && ![only, "$METHOD"].includes(method)) return false;
  if (isDeleteOpen && method === "DELETE" && !fields.length && !hasInput) return false;
  const known = `/${address.replaceAll("*", "/")}/`;
  const isNamed = (name instanceof RegExp ? name.test(known) : known.includes(`/${name}/`)) || (fields.some((field) => field.name === tell) && (method === "POST" ? /^[^*]*\*[*/]*$/ : /\*/).test(address));
  if (!isNamed) return false;
  const wanted = at.startsWith("/") ? [at.slice(1)] : [`repos/+/+/${at}`, `repositories/+/${at}`];
  const parts = address.split("/");
  const starts = isDeep ? parts.map((_, i) => parts.slice(0, i + 1).join("/")) : [address];
  return starts.some((start) => wanted.some((x) => couldBe(start, x)));
}

const OPEN_ENDED = "the shell fills in part of this gh api call, so what it does cannot be read; write its address and its options out, with double quotes around a variable that is one value (with xargs, -I{} for the one part that changes)";
function checkGhApi(args, ctx) {
  const { paths, isOpenEnded, ...call } = apiCall(args, ctx);
  for (const path of paths) {
    const why = checkApiCall({ ...call, path }, args, ctx);
    if (why) return why;
  }
  if (isOpenEnded) return OPEN_ENDED;
  const byText = ctx.isPlain ? null : checkApiText(args, ctx);
  return byText && `${byText}. This command has shell syntax that the check does not read for certain; if it does something else, write the call on its own in plain words and quotes`;
}
// The rule for a call in shell syntax that may be read wrong: by the words in its text, whatever stands where.
function checkApiText(args, ctx) {
  const text = args.join(" ");
  const writes = (methods) => new RegExp(`(^|\\s)(-i*X|--method)[\\s=]*(${methods})|(^|\\s)(-i*f|--(raw-)?field|--input)`, "i").test(text);
  if (/\/merges?(\/|\s|$)|mergePullRequest|enablePullRequestAutoMerge/.test(text)) return GITHUB_WRITES.merge(ctx);
  if (/graphql/.test(text) && /\b(create|cloneTemplate|delete)Repository\b/.test(args.some(isUnread) ? (ctx.command ?? "") + text : text)) return PERSON_REPOSITORY;
  if (!writes("DELETE|PUT|PATCH|POST")) return null;
  if (/refs\S*pmx-auto/i.test(unescaped(text))) return OWN_RECORD;
  if (/\/protection(\/|\s|$)|\/rulesets/.test(text)) return GITHUB_WRITES.protection(ctx);
  return /\/(pulls|git\/refs|git\/commits|contents)(\/|\s|$)/.test(text) && writes("POST|PUT|PATCH") ? pushOff(ctx) : null;
}
// A write whose address is in a variable: is an address the AI never writes to one of the other words of the command? Looked up
// once for a command, however many such writes it has.
let lookedUp = {};
function neverWrittenIn(command) {
  if (lookedUp.command === command) return lookedUp.kind;
  const words = parse(command, { comments: "shell", groups: "all" }).filter((seg) => path.basename(seg.words[0] ?? "") !== "gh").flatMap((seg) => seg.words);
  const addresses = new Set(words.map((word) => word.replace(ASSIGNMENT, "")).filter((word) => /^[^\s]*\/[^\s]*$/.test(word) && word.length <= LONGEST_ADDRESS));
  lookedUp = { command, kind: [...addresses].map((word) => neverWritten(apiAddress(word))).find(Boolean) };
  return lookedUp.kind;
}
function checkApiCall(call, args, ctx) {
  const { path: address, method, fields, hasInput, isPlainRead } = call;
  const never = !isPlainRead && neverWritten(address);
  if (never) return `${GITHUB_WRITES[never](ctx)}${["GET", "HEAD"].includes(method) ? ". To only read it, write one address and its options out, with double quotes around each variable" : ""}`;
  if (address === "graphql" || (couldBe(address, "graphql") && fields.some(({ name }) => name === "query" || isUnread(name)))) {
    const why = checkGraphql(graphqlText(args, call, ctx), ctx);
    if (why || address === "graphql") return why;
  }
  if (["GET", "HEAD"].includes(method)) return null;
  const elsewhere = /^((repos\/[^/]+|repositories)\/[^/]+\/)?[*/]+$/.test(address) && neverWrittenIn(ctx.command ?? "");
  if (elsewhere) return `${GITHUB_WRITES[elsewhere](ctx)}. The address of this write is in a variable, and the command names such an address; write the address out`;
  const { kind } = API_WRITES.find((write) => fitsAddress(write, call)) ?? { kind: "open" };
  const isHidden = hasInput || fields.some(({ name }) => isUnread(name)); // what else it says cannot be read
  const why = kind !== "open" && GITHUB_WRITES[kind](ctx, {
    refs: [/git\/refs\/(.+)$/.exec(address)?.[1], ...fields.filter(({ name }) => name === "ref").map(({ value }) => value), isHidden && "*"].filter(Boolean),
    isForced: fields.some(({ name, value }) => name === "force" && value !== "false"),
  });
  if (why) return address.includes("*") ? `${why}. Part of the address is filled in later: if it is another place, write it out` : why;
  if (changesRepository(call)) return PERSON_REPOSITORY;
  return /["'\\`$]/.test(address) && ctx.opened === "shell" && !ctx.isRaw ? "the address of this gh api call cannot be read; write it out" : null; // GitHub has none with these
}

// The group and the verb of a gh command, read in every way: gh takes the word after a long or a one-letter option before them
// as its value, unless it knows the option has none, and a word the shell fills in may be an option or nothing.
const isWord = (w) => !w.startsWith("-");
const beginsUnread = (w) => /^[$`*?[{]/.test(w);
const mayBeValue = (args, i) => /^(--[^=]*|-[^=])$/.test(args[i - 1] ?? "");
function ghReadings(args) {
  const either = [args.filter(isWord), args.filter((w, i) => isWord(w) && !mayBeValue(args, i))];
  return either.flatMap((read) => [read, read.filter((w) => !beginsUnread(w))]);
}
// Where the word api may be the command: up to the first word that is neither an option nor its value.
function apiPlaces(args) {
  const first = args.findIndex((w, i) => isWord(w) && !mayBeValue(args, i) && !beginsUnread(w));
  const mayBeApi = (w) => isWord(w) && w.length <= LONGEST_ADDRESS && couldBe(apiAddress(w), "api");
  return [...(first < 0 ? args : args.slice(0, first + 1)).keys()].filter((i) => mayBeApi(args[i])).slice(-20);
}
// A gh command whose first word is not written out is a gh api call when the rest looks like one.
function checkMaybeApi(args, ctx) {
  const { paths, ...call } = apiCall(args, ctx);
  const looksLikeOne = (path) => /^(repos|repositories)\/|^graphql$/.test(path) || (!["GET", "HEAD"].includes(call.method) && /\/.*[a-z]/.test(path));
  return paths.filter(looksLikeOne).map((path) => checkApiCall({ ...call, path }, args, ctx)).find(Boolean) ?? null;
}
const LISTED_COMMAND = "the shell writes this gh command out of a list in braces, so what it does cannot be read; write the command out";
function checkGh(written, ctx) {
  const named = (words = []) => (ctx.found ? words.map((a) => a.replaceAll(ctx.found, "{}")) : words); // what find puts there is one name
  const args = named(written);
  ctx = { ...ctx, splits: named(ctx.splits), whole: named(ctx.whole) };
  // The options of gh api may stand before its name, and the value of one may be called api too.
  for (const i of apiPlaces(args)) {
    const check = args[i] === "api" ? checkGhApi : checkMaybeApi;
    const why = check(args.toSpliced(i, 1), ctx);
    if (why) return why;
  }
  const namesRepository = args.some((a) => /^(-R|--repo(=|$))/.test(a));
  // The repository after -R says nothing about the command. After another option -R may be its value.
  const isRepository = (i) => /^(-R|--repo)$/.test(args[i]) && args[i + 1] !== undefined && !maySplit(args[i + 1], ctx) && (i === 0 || (isWord(args[i - 1]) && !beginsUnread(args[i - 1])));
  const command = args.filter((_, i) => !isRepository(i) && !(i > 0 && isRepository(i - 1)));
  for (const reading of ghReadings(command)) {
    if (reading.slice(0, 2).some((w) => hasBraceList(w) && maySplit(w, ctx))) return LISTED_COMMAND;
    const why = checkGhCommand(reading, args, namesRepository, ctx);
    if (why) return why;
  }
  return null;
}

// autonomous-work. The runner alone starts runs and merges; with git.autoMerge on, the AI may not open or drive a
// Claude window, since a window it drives looks like a person to the /pmx-auto hook (stage-1 test T4).
const TMUX_DRIVE = new Set(["send-keys", "send", "new-session", "new", "new-window", "neww", "split-window", "splitw", "respawn-pane", "respawnp", "respawn-window", "respawnw", "paste-buffer", "pasteb", "run-shell", "run"]);
const TERMINALS = new Set(["screen", "osascript", "herdr-core", "herdr-app", "herdr", "cmux", "wezterm", "kitty", "wt", "zellij"]);
// How far the AI may go (ai-level) and what goes on GitHub (github-setup) are a person's answer: the agent neither runs
// that command nor types it into another window, also while git.autoMerge is off, and the setup screen of pmx-init asks
// how far the AI may go too. The commands themselves refuse inside Claude Code; another window is not inside. What only
// names them (less, git diff, a notification) passes.
const OWN_TERMINAL = new Set([...TERMINALS, "tmux", "script", "expect", "unbuffer"]);
const READERS = new Set(["cat", "less", "more", "head", "tail", "grep", "rg", "git", "diff", "vi", "vim", "nano", "code", "ls", "claude", "display"]); // display: a notification of osascript
const PERSON_LEVEL = "how far the AI may go and what goes on GitHub are a person's answer: they run scripts/pmx-config ai (or auto, github), or the setup screen of scripts/pmx-init, in a terminal of their own";
const COMMAND_END = /[;&|!\n`]|\$\(/;
const wordsIn = (text) => text.split(/[\s'",()[\]{}\\]+/).filter(Boolean);

// A quoted argument without the commands in it that only read: the first word of a command is what runs.
const typedPart = (arg) => (/\s/.test(arg.trim()) ? arg.split(COMMAND_END).filter((c) => !READERS.has(wordsIn(c)[0])).join(";") : arg);
// script <file> <command ...> and unbuffer <command ...>, with flags that take no value.
function runsReader(bin, args) {
  if (bin !== "script" && bin !== "unbuffer") return false;
  const first = args.findIndex((a) => !/^-[adefkpqrF]+$/.test(a));
  return first >= 0 && READERS.has(args[first + (bin === "script" ? 1 : 0)]);
}
function opensLevel(command, text) {
  const words = wordsIn(command).filter((w) => w !== "Space");
  if (words.some((w, i) => /(^|\/)pmx-config(\.mjs)?$/.test(w) && /^(ai$|auto$|github$|\$)/.test(words[i + 1] ?? ""))) return true;
  const setup = words.findIndex((w) => /(^|\/)pmx-init$/.test(w) || (/(^|\/)cli\.mjs$/.test(w) && /\blib\/install\b|\binstall\/cli\.mjs/.test(text)));
  if (setup < 0) return false;
  const options = words.slice(setup + 1);
  const comment = options.findIndex((w) => w.startsWith("#"));
  return !options.slice(0, comment < 0 ? undefined : comment).some((w) => ["--answers", "--adopt", "--mode"].includes(w));
}
function typesLevel(bin, args) {
  if (runsReader(bin, args)) return false;
  const isName = (a, i) => bin === "tmux" && /^-[tsn]$/.test(args[i - 1] ?? "") && /^pmx-(init|config)$/.test(a); // a window of that name
  const text = args.filter((a, i) => !isName(a, i)).map((a) => (/^(Enter|KPEnter|C-m)$/.test(a) ? ";" : typedPart(a))).join(" ");
  return text.split(COMMAND_END).some((command) => opensLevel(command, text));
}
function checkAuto(bin, args, ctx) {
  // `bash scripts/pmx-auto run` and `node scripts/lib/auto/main.mjs run` are the same as `scripts/pmx-auto run`.
  // Any folder or form (cd scripts/lib/auto && node main.mjs resume): the script is judged by its resolved path, and
  // the runner itself refuses a resume no person asked for (main.mjs resumeAllowed).
  if (/^(bash|sh|zsh|dash|ksh|node|bun|source|\.)$/.test(bin)) { // also behind options that take a value (bash -o pipefail)
    const at = args.findIndex((a) => /(^|\/)pmx-config(\.mjs)?$/.test(a));
    const why = at >= 0 && checkAuto("pmx-config", args.slice(at + 1), ctx);
    if (why) return why; // otherwise it may be only an argument of another script, judged below
  }
  if (/^(bash|sh|zsh|dash|ksh|node)$/.test(bin) && operands(args).length) {
    const i = args.indexOf(operands(args)[0]);
    const abs = absPath(args[i], ctx).split(path.sep).join("/");
    if (path.basename(abs) === "pmx-auto" || /\/auto\/main\.mjs$/.test(abs)) return checkAuto("pmx-auto", args.slice(i + 1), ctx);
  }
  const ops = operands(args);
  if (bin === "pmx-auto" && ["run", "resume"].includes(ops[0])) return "pmx-auto run and resume are started by the /pmx-auto hook after a person picks [시작]";
  if (bin === "pmx-auto" && ops[0] === "handover" && !ctx.handover) return "pmx-auto handover runs alone and as it is, so the hook can check the person's words: scripts/pmx-auto handover --tasks <file>";
  if (bin === "pmx-config" && /^(ai$|auto$|github$|\$)/.test(ops[0] ?? "")) return PERSON_LEVEL; // $: a name the guard cannot read
  if (OWN_TERMINAL.has(bin) && typesLevel(bin, args)) return PERSON_LEVEL;
  if (bin === "open" && args.some((a) => /\.(command|tool|terminal)\/?$/.test(a))) return "opening a .command file starts a terminal outside Claude Code; a person does that";
  if (!gitConfig(ctx.cfg).autoMerge) return null;
  const drive = "with git.autoMerge on, the AI does not open or drive a Claude window (a person starts /pmx-auto)";
  if (bin === "claude" && !args.some((a) => a === "-p" || a === "--print")) return drive;
  if (bin === "tmux" && args.some((a) => TMUX_DRIVE.has(a))) return drive;
  if (TERMINALS.has(bin)) return drive;
  if (bin === "open" && args.some((a) => a === "-a" || /\.app\/?$/.test(a))) return drive;
  if (bin === "pmx-session" && ops[0] === "open") return drive;
  return null;
}

// subscription-reviewers: the agent cannot give the person's answer about Codex by running the hook itself, or by
// pointing a review (or the start screen) at another answer: a config or state folder it filled in, another run, or
// another repository.
const ANSWER_VARS = /^(XDG_CONFIG_HOME|HOME|PMX_AUTO_HOME|PMX_AUTO_RUN|GIT_DIR|GIT_COMMON_DIR|GIT_WORK_TREE)$/;
const ASSIGNMENT = /^([A-Za-z_][A-Za-z0-9_]*)\+?=/;
const RUNTIMES = new Set(["node", "bun", "deno", "tsx", "ts-node"]);
const LAUNCHERS = new Set([...Object.keys(RUNNERS), "npx", ...RUNTIMES, "bash", "sh", "zsh", "dash", "ksh", "source", "."]);
const setsAnswerVar = (word) => ANSWER_VARS.test(ASSIGNMENT.exec(word)?.[1] ?? "");
const envMovesAnswer = (word) => ANSWER_VARS.test(word.replace(/^(-u|--unset=)/, "")) || /^(-|-[a-zA-Z]*i[a-zA-Z]*|--ignore-environment)$/.test(word); // an argument of env
const firstCommand = (words) => words.findIndex((w) => !ASSIGNMENT.test(w));

// Whether a segment changes one of them for the commands after it: `HOME=x` alone, export, declare, unset.
function movesAnswer({ words }) {
  const at = firstCommand(words);
  if (at < 0) return words.some(setsAnswerVar);
  return ["export", "declare", "typeset", "readonly", "local", "unset"].includes(words[at]) && words.slice(at + 1).some((w) => ANSWER_VARS.test(w.split("=")[0]));
}

// Whether the file at words[at], behind a launcher, is what runs and not what a tool reads (`npx eslint <file>`,
// `node --check <file>`). npx can fetch any runtime (`npx node@22 <file>`), so only a tool known to read passes there,
// named right after npx.
const NPX_READERS = new Set(["eslint", "prettier", "biome"]);
function startsFile(words, first, at) {
  const before = words.slice(first, at).map((w) => path.basename(w));
  if (before.at(-2) === "node" && ["--check", "-c"].includes(before.at(-1))) return false;
  if (before.includes("npx")) {
    const [tool] = words.slice(first + before.indexOf("npx") + 1, at).filter((w) => !["-y", "--yes"].includes(w));
    return !NPX_READERS.has(tool?.replace(/@[\w.^~-]+$/, "")); // a version, never another package (eslint@npm:node)
  }
  return before.some((w) => RUNTIMES.has(w)) || before.every((w) => w.startsWith("-") || ASSIGNMENT.test(w) || /^[\d.]+[smhd]?$/.test(w) || LAUNCHERS.has(w));
}

function checkAnswer(words, ctx) {
  const first = firstCommand(words);
  if (first < 0) return null;
  const isRun = (re) => {
    const at = words.findIndex((w, i) => i >= first && !w.startsWith("-") && [absPath(w, ctx), realish(absPath(w, ctx))].some((p) => re.test(p)));
    return at === first || (at > first && LAUNCHERS.has(path.basename(words[first]))) ? at : -1;
  };
  const hook = isRun(/\/auto\/hook\.mjs$/);
  if (hook >= 0 && startsFile(words, first, hook)) return "Claude Code runs scripts/lib/auto/hook.mjs, not the agent: it records what a person answered";
  let at = isRun(/\/scripts\/(review|cross-review)$|\/review\/main\.mjs$|\/cross-review\.mjs$/);
  if (at < 0) {
    at = isRun(/\/scripts\/pmx-auto$|\/auto\/main\.mjs$/);
    if (at < 0 || !words.slice(at + 1).includes("prepare")) return null;
  }
  const before = words.slice(0, at);
  const env = before.some((w) => path.basename(w) === "env");
  const moved = ctx.answerMoved || before.some((w) => setsAnswerVar(w) || (env && envMovesAnswer(w)));
  return moved ? `${path.basename(words[at])} goes by the person's answer about Codex for this project and run; the agent does not run it with XDG_CONFIG_HOME, HOME, PMX_AUTO_HOME, PMX_AUTO_RUN, GIT_DIR, GIT_COMMON_DIR or GIT_WORK_TREE changed` : null;
}

// Do the words of a deploy tool begin with these ("versions|triggers deploy")? Said as they stand, or null. An option may take
// the next word as its value, and which do is not known for each tool: that word is read both ways, wherever it stands. The word
// after a known switch is no value (npm takes one after --debug), and after run comes the name of a script.
const PACKAGE_MANAGER = /^(npm|pnpm|pn|yarn|bun)$/;
const isSwitch = (option, bin) => /^(--|-D|--(silent|quiet|verbose))$/.test(option) || (option === "--debug" && !PACKAGE_MANAGER.test(bin));
function saidWords(bin, args, wanted) {
  const words = wanted.split(" ").map((choice) => choice.split("|"));
  let read = new Map([[0, ""]]); // how many of the words were said so far, and which
  for (const [i, arg] of args.entries()) {
    if (arg.startsWith("-")) continue;
    const before = args[i - 1] ?? "";
    const mayBeValue = /^-[^=]+$/.test(before) && !isSwitch(before, bin) && !/^run(-script)?$/.test(arg);
    const next = new Map(mayBeValue ? read : []);
    for (const [count, said] of read) {
      if (!words[count].includes(arg)) continue;
      if (count + 1 === words.length) return `${said} ${arg}`.trim();
      next.set(count + 1, `${said} ${arg}`);
    }
    read = next;
  }
  return null;
}

// vercel without a word of its own, or with a folder, deploys. Only options known to take a value take one here: vercel --debug ls lists.
const VERCEL_VALUED = /^(-[AQStTebmn]|--(cwd|local-config|global-config|scope|token|team|target|env|build-env|meta|name|regions))$/;
function deploysFolder(args) {
  const [first] = args.filter((a, i) => !a.startsWith("-") && !VERCEL_VALUED.test(args[i - 1] ?? ""));
  return first === undefined || /^\.|\//.test(first);
}

const onlyBuilds = (args) => args.filter((a) => /dry-?run/i.test(a)).join() === "--dry-run" && args[args.indexOf("--dry-run") + 1] !== "false" && !args.includes("--");

// The commands that deploy or publish: the tool, its words for that (one of each choice) and what else makes it one.
// wrangler: what Cloudflare's docs say goes live at once or makes a preview; deploy --dry-run only builds, when nothing else speaks of it.
const DEPLOY = [
  [/^terraform$/, ["apply|destroy|import"]],
  [/^kubectl$/, ["apply|create|delete|replace|rollout|scale|patch|set|edit"]],
  [/^helm$/, ["install|upgrade|uninstall|rollback|delete"]],
  [/^vercel$/, ["deploy|promote|rollback|redeploy|alias"], (args) => args.includes("--prod") || deploysFolder(args)],
  [/^(netlify|netlify-cli|ntl)$/, ["deploy"]],
  [/^wrangler$/, ["publish|preview|rollback|delete", "versions|triggers|pages deploy|publish|upload", "pages project|deployment delete", "secret put|delete|bulk"], (args) => saidWords("wrangler", args, "deploy") && !onlyBuilds(args)],
  [/^(fly|flyctl)$/, ["deploy"]],
  [/^docker$/, ["push", "image push"]],
  [/^(gcloud|aws|az)$/, [], (args) => operands(args).includes("deploy")],
  [PACKAGE_MANAGER, ["publish"]],
];
function deployBlock(bin, args) {
  for (const [tool, wanted, also] of DEPLOY) {
    if (!tool.test(bin)) continue;
    const said = wanted.map((words) => saidWords(bin, args, words)).find(Boolean);
    if (said || also?.(args)) return `${[bin, said ?? operands(args)[0]].filter(Boolean).join(" ")} is a deploy or publish command (needs a person)`;
  }
  return null;
}

const WRITES_THERE = new Set(["mkdir", "curl", "wget", "npm", "npx", "pnpm", "yarn"]);

// The places find starts from, as written before its expression.
function findStarts(args) {
  const first = args.findIndex((a) => !/^-([HLPEXdsx]+|O\d)$/.test(a));
  return args.slice(first, args.findIndex((a, i) => i >= first && /^[-(!]/.test(a)));
}

function rmTargets(bin, args) {
  if (bin === "find") return args.includes("-delete") ? [...operands(args).slice(0, 1), ...findStarts(args)] : [];
  return operands(args);
}

// xargs -I{} puts what it reads in the place of the {} and adds nothing at the end, unless -n or -L asks for that again.
const onlyReplaces = (options) => options.some((o) => /^(-[0oprtx]*[Ii]|--replace(=|$))/.test(o)) && !options.some((o) => /^(-[0oprtx]*[JLln]|--max-(args|lines))/.test(o));

// The command behind env, sudo, timeout and the like, judged as if it stood alone: their options are read, env -C and
// sudo -D are a cd for it, and the text of env -S is read with the words after it as its arguments.
function checkWrapped([wrapper, ...rest], ctx, depth) {
  const tool = path.basename(wrapper);
  if (tool === "command" && /^-p?[vV]/.test(rest[0] ?? "")) return null; // only says where the command is
  if (ctx.behind >= 10) return TOO_DEEP;
  ctx = { ...ctx, behind: (ctx.behind ?? 0) + 1 };
  const { valued, skip = 0, dir, text, name, joined, exec, file } = RUNNERS[tool];
  let w = rest;
  let read = null; // the text that stands for a name
  const given = []; // the tool's own options, without their values
  let asWords = !joined;
  let left = skip; // the tool's own words before the command, which may have options after them (flock <file> -c '…')
  while (w.length && (w[0].startsWith("-") || ASSIGNMENT.test(w[0]) || left-- > 0)) {
    const written = file && (w[0].startsWith("-") ? file.exec(w[0]) : [w[0], w[0]]);
    if (written && isProtected(written[1] || w[1], ctx)) return `${tool} writes a protected path`;
    // The command may begin here: script -- <command> has no file, and flock a=b.lock <command> has one like an assignment.
    const early = left > 0 && (ASSIGNMENT.test(w[0]) || (file && w[0] === "--")) ? checkSegment(w.slice(1), ctx, depth) : null;
    if (early) return early;
    const split = text?.exec(w[0]);
    if (split && tool === "env") {
      const [line = "", ...args] = split[1] ? [split[1], ...w.slice(1)] : w.slice(1);
      return checkBash(["env", line, ...quote(args)].join(" "), ctx, depth + 1); // env -S may hold options of env
    }
    const own = w.slice(0, valued?.test(w[0]) || (split && !split[1]) ? 2 : 1);
    const no = split ? checkBash(split[1] || (own[1] ?? ""), ctx, depth + 1) : tool === "arch" ? clearsForArch(own) : null;
    if (no) return no;
    const folder = dir?.exec(w[0]);
    if (folder) ctx = { ...ctx, cwd: enter(folder[1] || w[1] || ".", ctx) };
    if (exec?.test(w[0])) asWords = true;
    const stands = name?.exec(w[0]);
    if (stands) read = stands[1] || own[1] || "{}";
    if ((tool === "env" || tool === "arch") && own.some(envMovesAnswer)) ctx = { ...ctx, answerMoved: true };
    given.push(w[0]);
    w = w.slice(own.length);
  }
  if (tool === "xargs" && !onlyReplaces(given)) ctx = { ...ctx, fed: true };
  if (tool === "repeat") while (LEADING.has(w[0])) w = w.slice(1); // repeat 3 do …; done
  if (read) {
    const named = (words) => words.map((a) => a.replaceAll(read, UNKNOWN));
    w = named(w);
    if (onlyReplaces(given)) ctx = { ...ctx, whole: named(ctx.whole) }; // each stays the one word it was
  }
  const no = joined ? checkBash(w.join(" "), ctx, depth + 1) : null;
  if (no || !asWords) return no;
  return envBashBlock(w.join(" ")) ?? checkSegment(w, ctx, depth);
}

// arch -c empties the environment and arch -d takes a name out of it, as env -i and env -u do.
const clearsForArch = ([option, name]) => (option === "-c" ? envBashBlock("env -i") : option === "-d" ? envBashBlock(`env -u ${name}`) : null);

const quote = (args) => args.map((a) => `'${a.replaceAll("'", "'\\''")}'`);
const TOO_DEEP = "a command behind more than ten tools is too deep to check; run it without them";

// The command behind npx, npm exec, pnpm dlx and the like, judged as if it stood alone, wherever their options may end. how:
// what the words before w said (runs: a command comes next; asText: as text for a shell).
function checkPackageRunner(tool, w, ctx, depth, how = { runs: !PACKAGE_RUNNERS[tool].sub, both: 0, places: [] }) {
  const { sub, script, bins, dir, text, shell, place } = PACKAGE_RUNNERS[tool];
  const commandAt = (words, ctx) => {
    const [word = ""] = words;
    if (!how.runs && tool === "yarn" && /^workspaces?$/.test(word)) { // yarn workspace web <words for yarn>, yarn workspaces foreach <…>
      return ctx.behind >= 10 ? TOO_DEEP : checkSegment([tool, ...words.slice(word === "workspaces" && words[1] === "run" ? 1 : 2)], { ...ctx, behind: (ctx.behind ?? 0) + 1 }, depth);
    }
    if (!how.runs && sub.test(word)) return checkPackageRunner(tool, words.slice(1), ctx, depth, { ...how, runs: true, asText: how.asText || word === script });
    if (!how.runs && bins && word === "run") return checkPackageRunner(tool, words.slice(1), ctx, depth, how); // yarn run -T vercel
    if (!word || (!how.runs && !(bins && DEPLOY.some(([re]) => re.test(word))))) return null;
    if (ctx.behind >= 10) return TOO_DEEP;
    const behind = { ...ctx, behind: (ctx.behind ?? 0) + 1 };
    if (how.asText) return checkBash(script ? [word, ...quote(words.slice(1))].join(" ") : words.join(" "), behind, depth + 1);
    const command = [word.replace(VERSION, ""), ...words.slice(1)];
    return envBashBlock(command.join(" ")) ?? checkSegment(command, behind, depth);
  };
  const withPlaces = (words) => {
    const named = words.flatMap((word, i) => (place?.test(word) ? workspaceFolders(place.exec(word)[1] || words[i + 1] || "", ctx) : []));
    return { ...how, places: [...new Set([...how.places, ...named])] };
  };
  // Judged where it is written and in each workspace folder an option names.
  const inEach = (check) => [ctx.cwd, ...how.places].reduce((no, cwd) => no ?? check({ ...ctx, cwd }), null);
  const judge = (words) => inEach((there) => once(there, [tool, words, how, depth], () => commandAt(words, there)));
  while (w[0]?.startsWith("-") || ASSIGNMENT.test(w[0] ?? "")) {
    const [option, next] = w;
    const line = text?.exec(option);
    if (line) {
      how = withPlaces(w.slice(1)); // npm takes its options in any order
      const r = inEach((there) => checkBash(line[1] ? [line[1], ...quote(w.slice(1))].join(" ") : [next ?? "", ...quote(w.slice(2))].join(" "), { ...there, behind: (ctx.behind ?? 0) + 1 }, depth + 1));
      if (r) return r;
    }
    if (shell?.test(option)) how = { ...how, asText: true };
    if (place?.test(option)) how = withPlaces([option, next]);
    const folder = dir?.exec(option);
    const value = next !== undefined && !next.startsWith("-") && !ASSIGNMENT.test(option) && (!SWITCHES.test(option) || /^(true|false)$/.test(next)); // --yes false
    if (value && !folder) {
      how = { ...how, both: how.both + 1 };
      if (how.both > 20) return `${tool} with more than twenty options before the command is too long to check`;
      const r = judge(w.slice(1));
      if (r) return r;
    }
    if (folder) ctx = { ...ctx, cwd: absPath(folder[1] || next || ".", ctx) };
    w = w.slice(value && !folder?.[1] ? 2 : 1);
  }
  return judge(w);
}

// The folder a workspace option names: npm takes one as it is, pnpm also as {web} and with ... for the packages around it. A name
// or a pattern is not looked up.
function workspaceFolders(given, ctx) {
  const word = given.replace(/^\.{3}\^?|\^?\.{3}$|[{}]/g, "");
  return word ? [absPath(word, ctx), absPath(word, { ...ctx, cwd: ctx.root })].filter((dir) => existsSync(dir) && statSync(dir).isDirectory()) : [];
}

const LARGE_DELETE = "outside a temp directory is a large delete (needs a person)";
// Inside a temp directory and not in the project.
function isScratch(word, ctx) {
  const abs = absPath(word, ctx);
  return !/[*?$]/.test(word) && underTmp(abs) && !inside(ctx.root, abs);
}

// The commands find runs on what it finds, each judged as if it stood alone. {} is something in the place find starts from (or
// that place, when it is a protected file); of several places, the one the rules are strictest about. -execdir and -okdir
// run in the folder of what is found. rm there deletes what -delete does.
function checkFound(args, ctx, depth) {
  let place = null;
  for (let i = 0; i < args.length; i++) {
    if (!/^-(exec|ok)(dir)?$/.test(args[i])) continue;
    if (!place) {
      const starts = findStarts(args);
      const found = (starts.length ? starts : ["."]).map((s) => path.join(s, "{}"));
      place = absPath([...found, ...starts].find((p) => isProtected(p, ctx)) ?? found.find((p) => !isScratch(p, ctx)) ?? found[0], ctx);
    }
    const end = args.findIndex((a, k) => k > i && (a === ";" || (a === "+" && args[k - 1] === "{}")));
    const w = args.slice(i + 1, end < 0 ? undefined : end).map((a) => a.replaceAll("{}", () => place));
    if (path.basename(w[0] ?? "") === "rm" && !isScratch(place, ctx)) return `find -exec rm ${LARGE_DELETE}`;
    const r = envBashBlock(w.join(" ")) ?? checkSegment(w, { ...ctx, found: place, cwd: args[i].endsWith("dir") ? path.dirname(place) : ctx.cwd }, depth);
    if (r || end < 0) return r;
    i = end;
  }
  return null;
}

function checkSegment(words, ctx, depth) {
  let w = words.map((x) => expand(x, ctx));
  const answer = checkAnswer(w, ctx);
  if (answer) return answer;
  if (w.some(setsAnswerVar)) ctx = { ...ctx, answerMoved: true }; // for a shell it starts (HOME=x bash -c '…')
  if (w.some((x) => /^GIT_\w+=/.test(x) && namesOther(ctx, x))) return "a git variable names the folder of another session of this run";
  while (w.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0])) w = w.slice(1);
  const runner = path.basename(w[0] ?? "");
  if (ctx.opened && Object.hasOwn(RUNNERS, runner)) {
    const r = checkWrapped(w, ctx, depth);
    if (r || runner !== "script") return r; // script has a rule of its own (checkAuto)
  }
  if (ctx.opened && Object.hasOwn(PACKAGE_RUNNERS, runner)) {
    const r = checkPackageRunner(runner, w.slice(1), ctx, depth);
    if (r || !PACKAGE_RUNNERS[runner].sub) return r; // npm publish goes on as npm's own command
  }
  if (ctx.fed && w.length) { // behind xargs: as written, and with a name xargs reads, which the guard cannot know
    ctx = { ...ctx, fed: false };
    return checkSegment(w, ctx, depth) ?? checkSegment([...w, WORDS_XARGS_ADDS], ctx, depth);
  }
  while (w.length && FIRST_READING.has(path.basename(w[0]))) {
    w = w.slice(1);
    while (w.length && (w[0].startsWith("-") || /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0]))) w = w.slice(1);
  }
  if (!w.length) return null;
  const bin = path.basename(w[0]);
  const args = w.slice(1);

  const auto = checkAuto(bin, args, ctx);
  if (auto) return auto;
  const code = envCodeBlock(bin, args);
  if (code) return code;
  if (/^(bash|sh|zsh|dash|ksh)$/.test(bin)) {
    const ci = args.findIndex((a) => /^-[a-z]*c$/.test(a));
    if (ci >= 0) return checkBash(args[ci + 1] ?? "", ctx, depth + 1);
    return null;
  }
  if (bin === "eval") return checkBash(args.join(" "), ctx, depth + 1);
  if (bin === "git") return checkGit(args, ctx, depth);
  if (bin === "gh") return checkGh(args, ctx);
  if (bin === "patch") return checkPatchCmd(args, ctx);
  const deploy = deployBlock(bin, args);
  if (deploy) return deploy;

  const found = bin === "find" ? checkFound(args, ctx, depth) : null;
  if (found) return found;

  // Large deletes: rm with -r and -f (split or joined), find -delete. Allowed only inside temp directories.
  if (bin === "rm" || bin === "find") {
    const letters = shortLetters(args);
    const recursive = /[rR]/.test(letters) || args.includes("--recursive");
    const force = /f/.test(letters) || args.includes("--force");
    const targets = rmTargets(bin, args);
    if ((bin === "find" && args.includes("-delete")) || (recursive && force)) {
      if (!targets.length || !targets.every((t) => isScratch(t, ctx))) return `${bin === "rm" ? "rm -rf" : "find -delete"} ${LARGE_DELETE}`;
    }
    if (targets.some((t) => isProtected(t, ctx))) return `${bin} deletes a protected path`;
    if ((recursive || bin === "find") && targets.some((t) => holdsProtected(t, ctx))) return `${bin} deletes a folder that holds protected paths`;
    return null;
  }
  // Commands that write where they work or where an option of theirs says.
  if (WRITES_THERE.has(bin) && (otherSession(ctx, realish(ctx.cwd)) || args.some((a) => namesOther(ctx, a)))) return `${bin} changes the folder of another session of this run`;
  // Commands that write their operands.
  if (["tee", "mv", "truncate", "touch", "chmod", "chown", "unlink", "shred", "rmdir"].includes(bin)) {
    if (operands(args).some((a) => isProtected(a, ctx))) return `${bin} writes a protected path`;
    if (["mv", "rmdir"].includes(bin) && operands(args).slice(0, bin === "mv" ? -1 : undefined).some((a) => holdsProtected(a, ctx))) return `${bin} moves or removes a folder that holds protected paths`;
    return null;
  }
  if (bin === "ln" && ctx.grant) {
    // A link out of the worktree would carry the grant to where it points (review of #27).
    const ops = operands(args);
    const dest = ops.length > 1 ? absPath(ops.at(-1), ctx) : ctx.cwd;
    const linkDir = ops.length < 2 || (existsSync(dest) && statSync(dest).isDirectory()) ? dest : path.dirname(dest);
    const soft = args.some((a) => /^-[a-zA-Z]*s/.test(a) || a === "--symbolic");
    for (const t of ops.length > 1 ? ops.slice(0, -1) : ops) {
      const target = soft && !t.startsWith("/") && !t.startsWith("~") ? path.resolve(linkDir, t) : absPath(t, ctx);
      if (!inside(realish(ctx.root), realish(target))) return "ln to a place outside this worktree is not allowed in autonomous work";
    }
  }
  // A hard link shares the file, so writing the link writes the protected file (a symlink is judged where it points).
  // cp -al and pax -rwl link whole folders, so a folder holding protected files counts; rsync links from --link-dest.
  const hard = (bin === "ln" && !args.some((a) => /^-[a-zA-Z]*s/.test(a) || a === "--symbolic")) || bin === "link" || (bin === "cp" && (/l/.test(shortLetters(args)) || args.includes("--link")))
    || (bin === "install" && args.some((a) => /^-[a-zA-Z]*l/.test(a))) || (bin === "pax" && /(?=.*r)(?=.*w)(?=.*l)/.test(shortLetters(args)));
  // A relative --link-dest is read from the destination folder; rsync takes any unambiguous prefix (--link-d).
  const isLinkDest = (a) => a.split("=")[0].length >= 7 && "--link-dest".startsWith(a.split("=")[0]);
  const linkDest = bin === "rsync" ? args.flatMap((a, i) => (!isLinkDest(a) ? [] : a.includes("=") ? [a.slice(a.indexOf("=") + 1)] : [args[i + 1]]))
    .map((d) => (/^[/~$]/.test(d) ? d : path.join(operands(args).at(-1) ?? ".", d))) : [];
  if ((hard ? operands(args) : linkDest).some((a) => holdsProtected(a, ctx))) return `${bin} hard-links a protected path`;
  // cpio -p reads its sources from stdin, which the guard cannot see, so its link mode needs a person.
  if (bin === "cpio" && /p/.test(shortLetters(args)) && (/l/.test(shortLetters(args)) || args.includes("--link"))) return "cpio -pl hard-links files named on stdin, which may be a protected path (needs a person)";
  if (["cp", "install", "ln", "rsync"].includes(bin)) {
    const ti = args.findIndex((a) => a === "-t" || a === "--target-directory");
    const dest = ti >= 0 ? args[ti + 1] : operands(args).at(-1);
    if (dest && isProtected(dest, ctx)) return `${bin} writes a protected path`;
    return null;
  }
  // Archives unpack into the folder after -C/--directory (tar) or -d (unzip), else where the command works.
  if (["tar", "bsdtar", "gtar", "unzip"].includes(bin)) {
    const flag = bin === "unzip" ? ["-d"] : ["-C", "--directory"];
    const i = args.findIndex((a) => flag.includes(a));
    const eq = args.find((a) => a.startsWith("--directory="));
    const unpacks = bin === "unzip" ? !/[lptvzZ]/.test(shortLetters(args)) : /^-?[a-zA-Z]*x/.test(args[0] ?? "") || /x/.test(shortLetters(args)) || args.some((a) => a === "--extract" || a === "--get");
    const dest = i >= 0 ? args[i + 1] : eq?.slice("--directory=".length) ?? (unpacks ? "." : undefined);
    if (dest && isProtected(dest, ctx)) return `${bin} unpacks into a protected path`;
    return null;
  }
  if (bin === "dd") {
    const of = args.find((a) => a.startsWith("of="));
    if (of && isProtected(of.slice(3), ctx)) return "dd writes a protected path";
    return null;
  }
  if (["sed", "perl", "ruby"].includes(bin)) {
    const inPlace = args.some((a) => a === "--in-place" || a.startsWith("--in-place=") || /^-[a-zA-Z]*i/.test(a));
    if (inPlace && operands(args).some((a) => isProtected(a, ctx))) return `${bin} -i writes a protected path`;
    return null;
  }
  return null;
}

// Returns a reason string when the command must be blocked, else null.
// Every command is read three times (docs/adr/0025, 0042, 0043): plainly; opened, where groups are opened and the tools in
// RUNNERS and PACKAGE_RUNNERS are read with their options; and opened with comments skipped as the shell skips them. Any reading blocks, so a mistake
// in a later one never lets through what an earlier one blocks.
export function checkBash(command, ctx, depth = 0) {
  if (depth > 4) return "command nesting is too deep to check";
  const passed = ctx.passed ?? new Set();
  // A text from a word (eval, sh -c) may hold what the shell, xargs or find put there, quotes too; a $( … ) is part of its command.
  const isText = depth > 0 && !ctx.isSub;
  const isFilled = Boolean(ctx.isFilled) || (isText && holdsFilled(command, ctx) && !ctx.literal?.includes(command));
  const isPlain = ctx.isSub ? ctx.isPlain : (depth === 0 || ctx.isPlain) && !isFilled && isPlainText(command);
  ctx = { ...ctx, isSub: false, isFilled, isPlain };
  const read = (opened) => readCommand(command, { ...ctx, passed, opened }, depth);
  return once({ ...ctx, passed }, [command, depth], () => envBashBlock(command) ?? read(false) ?? read(true) ?? read("shell"));
}

const holdsFilled = (text, { found }) => /[$`]/.test(text) || Boolean(found && text.includes(found));

// The readings meet the same commands: each is judged once, or every level of nesting would double the time. A block
// ends the whole call, so what comes up again has passed. All of ctx that a command can change (folder, input, tools before
// it) is part of what was judged; left out are what stays the same for the whole call, and which reading it is.
function once({ passed, root, cfg, transcript, others, run, grant, opened, command, ...state }, what, judge) {
  const key = JSON.stringify([what, state]);
  if (passed.has(key)) return null;
  passed.add(key);
  return judge();
}

function readCommand(command, ctx, depth) {
  const groups = Boolean(ctx.opened);
  const shell = ctx.opened === "shell";
  const segs = parse(command, { comments: shell ? "shell" : depth === 0, groups });
  // Also check the reading where every word-start # is a comment, so no split of quotes across comments hides a command.
  if (depth === 0 && !shell && command.includes("#")) {
    const all = parse(command, { comments: "all", groups });
    segs.push(...all);
    segs.subs.push(...all.subs);
  }
  if (segs.some(movesAnswer)) ctx = { ...ctx, answerMoved: true };
  for (const inner of segs.subs) {
    const isRaw = ctx.isRaw || (!shell && command.includes("`")); // the \ in it is not taken off as a shell does
    const r = checkBash(inner, { ...ctx, isSub: true, isRaw }, depth + 1);
    if (r) return r;
  }
  let local = { ...ctx };
  const outer = []; // a cd inside ( … ) ends with it
  for (const seg of segs) {
    if (seg.scope === "(") outer.push(local);
    if (seg.scope === ")") local = outer.pop() ?? local;
    for (const target of seg.redirs) {
      if (isProtected(target, local)) return `redirect writes a protected path (${target})`;
    }
    const [first, ...rest] = seg.words;
    let go = absPath;
    while (/^-[LPe@qs]+$/.test(rest[0] ?? "")) if (rest.shift().includes("P")) go = enter; // cd -P <folder>; not pushd -n, which stays where it is
    if (rest[0] === "--") rest.shift();
    if ((first === "cd" || first === "pushd") && rest[0] && !rest[0].startsWith("-")) {
      local = { ...local, cwd: go(rest[0], local) };
      continue;
    }
    const wrapped = groups && seg.words.some((w) => WRAPPERS.has(path.basename(w))); // read differently when opened
    // splits: the words the shell may make several of, here or where this text comes from. whole: the others.
    // literal: the words the shell puts nothing in.
    const unsure = ctx.isFilled ? seg.words.filter((w) => holdsFilled(w, ctx)) : [];
    const splits = new Set([...(ctx.splits ?? []), ...unsure, ...(seg.splits ?? []).flatMap((w) => [w, expand(w, local)])]);
    const whole = seg.words.filter((w) => !splits.has(w));
    const literal = seg.words.filter((w) => !unsure.includes(w) && !seg.filled?.includes(w)).flatMap((w) => [w, expand(w, local)]);
    const at = { ...local, splits: [...splits], whole, literal, inputs: seg.inputs.map((file) => absPath(file, local)) }; // the shell opens them, before a tool changes the folder
    const r = (groups ? envBashBlock(seg.words.join(" ")) : null) ?? once(at, [seg.words, depth, wrapped, seg.words.includes("gh") && ctx.opened], () => checkSegment(seg.words, at, depth));
    if (r) return r;
  }
  return null;
}

const PATH_FIELDS = ["file_path", "notebook_path", "relative_path", "path"];
const WRITE_TOOL = /write|edit|replace|insert|create|delete|rename|move|patch|remove/i;

// auto-criteria-guard (T-046): an autonomous session does not change approved acceptance criteria. The runner's check
// (criteria.mjs) judges the file as this write leaves it, so the leader hears it now instead of after a whole round.
// Bash writes pass here; the runner still judges the branch.
const CRITERIA_FILE = /^product\/features\/(.+\/)?acceptance\.json$/;
const parsed = (text) => { try { return JSON.parse(text); } catch { return null; } };
// The file as Edit, MultiEdit or Write leaves it; undefined when that is not known (other tools, a text not found once).
function writeResult(name, ti, abs) {
  if (name === "Write") return typeof ti.content === "string" ? parsed(ti.content) : undefined;
  if (name !== "Edit" && name !== "MultiEdit") return undefined;
  const edits = name === "Edit" ? [ti] : Array.isArray(ti.edits) ? ti.edits : [];
  if (!edits.length) return undefined;
  let text;
  try { text = readFileSync(abs, "utf8"); } catch { return undefined; }
  for (const e of edits) {
    if (typeof e?.old_string !== "string" || typeof e.new_string !== "string" || !e.old_string) return undefined;
    const parts = text.split(e.old_string);
    if (parts.length < 2 || (parts.length > 2 && !e.replace_all)) return undefined;
    text = parts.join(e.new_string);
  }
  return parsed(text);
}
// This task in the run's record: the runner keeps the approved criteria there. Its worktree folder is named by task id.
function autoTask(root) {
  try {
    const run = JSON.parse(readFileSync(path.join(autoHome(), repoKey(root), "run.json"), "utf8"));
    return (run.id === process.env.PMX_AUTO_RUN && run.tasks?.find((t) => t.id === path.basename(realish(root)))) || {};
  } catch {
    return {};
  }
}
function approvedCriteriaWrite(name, ti, paths, ctx) {
  for (const p of paths) {
    const abs = absPath(p, ctx);
    const rel = relIn(realish(ctx.root), realish(abs))?.split(path.sep).join("/");
    if (!rel || !CRITERIA_FILE.test(rel)) continue;
    const why = criteriaWrite(ctx.root, rel, paths.length === 1 ? writeResult(name, ti, abs) : undefined, autoTask(ctx.root));
    if (why) return why;
  }
  return null;
}

export function decide(input, ctx) {
  const name = input.tool_name ?? "";
  const ti = input.tool_input ?? {};
  if (name === "Bash") return checkBash(ti.command ?? "", { ...ctx, command: ti.command, handover: Boolean(handoverCommand(ti.command)) });
  if (/^mcp__.+__create_repository$/.test(name)) return PERSON_REPOSITORY;
  const onGithub = checkMcpGithub(name, ti, ctx);
  if (onGithub) return onGithub;
  // adopt-followup: the agent neither reads nor writes .env files (secrets would reach the transcript); examples stay open.
  const env = envToolBlock(name, ti, ctx, PATH_FIELDS);
  if (env) return `${name} on a .env file (${env}) is not allowed (secrets); a person edits it, the agent uses .env.example`;
  const fileTool = ["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(name) || (name.startsWith("mcp__") && WRITE_TOOL.test(name.split("__").pop()));
  if (!fileTool) return null;
  const paths = [...PATH_FIELDS.map((f) => ti[f]), ...(Array.isArray(ti.paths) ? ti.paths : [])].filter((p) => typeof p === "string");
  // MCP tools take paths relative to the project root, so resolve them there.
  const base = name.startsWith("mcp__") ? { ...ctx, cwd: ctx.root } : ctx;
  if (process.env.PMX_AUTO_RUN) {
    const criteria = approvedCriteriaWrite(name, ti, paths, base);
    if (criteria) return criteria;
  }
  const hit = paths.find((p) => isProtected(p, base));
  if (!hit) return null;
  const blocked = `${name} writes a protected path (${hit})`;
  // protected-approve: a single protected source file edited with Edit/Write/MultiEdit goes to Claude Code's prompt.
  if (paths.length !== 1) return blocked;
  return askOrBlock({
    name, file: hit, root: ctx.root, mode: input.permission_mode, lang: ctx.cfg?.docsLanguage, autoRun: Boolean(process.env.PMX_AUTO_RUN),
    // no cfg: the guard already judged the path protected (adopted narrowing and gitleaks extends included); the row
    // only says ask and ⚠, so an adopted project's protected top-level script is asked about as before T-024.
    classify: (rel) => protectedRow(rel), isAutoHome: (p) => underAutoHome(p), blocked,
  });
}

export function contextFor(input) {
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  let cfg = readConfig(root);
  // A leader session of autonomous work (the runner sets PMX_AUTO_RUN; a Bash command cannot change a hook's
  // environment) commits on its feature branch; pushing, pull requests and merging stay with the runner.
  if (process.env.PMX_AUTO_RUN && gitConfig(cfg).autoMerge) cfg = { ...cfg, git: { ...cfg.git, autoCommit: true, autoPush: false } };
  // An autonomous session: every other checkout of the repository keeps its protected paths. Any session: a pmx-update
  // staging worktree (`<project>-pmx-update-<version>`, written by the update script) keeps them until the person
  // commits (T-018). Other worktrees (pmx-correct's and the judge's scratch copies, parallel task folders) stay open.
  const others = othersOf(root);
  const ctx = { root, cwd: input.cwd || root, cfg, transcript: input.transcript_path, others: process.env.PMX_AUTO_RUN ? others : others.filter(isUpdateStaging) };
  if (process.env.PMX_AUTO_RUN) {
    ctx.run = runFolder(root, process.env.PMX_AUTO_RUN);
    let grant; // looked up once, and only when a protected path comes up
    ctx.grant = () => (grant === undefined ? (grant = autoGrant(root, cfg)) : grant);
  }
  return ctx;
}

const isMain = (() => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

// Fails closed: unreadable input or a guard error blocks the call, so a broken guard is noticed instead of silently allowing.
if (isMain) {
  let reason;
  try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    reason = decide(input, contextFor(input));
    if (!reason && input.tool_name === "Bash" && handoverCommand(input.tool_input?.command)) {
      const root = process.env.CLAUDE_PROJECT_DIR || input.cwd;
      const no = grantHandover(input, process.env, root);
      // Said to the model, which tells the person: the usual ending about protected paths would only confuse.
      if (no) {
        process.stderr.write(`${no}\n`);
        process.exit(2);
      }
      // The person's own words are the permission; nobody may be there to answer a prompt.
      process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "allow", permissionDecisionReason: "a person handed the work over in words" } })}\n`);
      process.exit(0);
    }
  } catch (e) {
    reason = `guard could not check this call (${e.message}); blocked to be safe`;
  }
  if (reason?.ask) {
    // The prompt may not show the reason, so the person also gets it as systemMessage (checked in a real session 2026-12-16).
    process.stdout.write(`${JSON.stringify({ systemMessage: reason.ask, hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: reason.ask } })}\n`);
    process.exit(0);
  }
  if (reason) {
    const where = process.env.PMX_AUTO_RUN ? " An autonomous session writes only in its own folder and in temporary folders." : "";
    process.stderr.write(`agent-flow guard blocked: ${reason}. Protected paths, merges and deploys are changed by a person through review.${where}\n`);
    process.exit(2);
  }
  process.exit(0);
}
