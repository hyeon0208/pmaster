// The repositories that autonomous work judges a commit in (shared-git-state, docs/adr/0023). The leaders' folders share
// one .git with the person's checkout, and what lies in it decides what git shows of a commit, while a push sends the
// commit itself. So the runner reads the commits it judges from a copy with a .git of its own (copyOf), and the frozen
// checks and the reviewers work in folders with theirs (folderOf). Both throw when they cannot be made: nothing is ever
// judged from the shared .git instead. Nor from the settings of this computer or of its person: see setApart (git.mjs).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { gitEnv, ORIGIN_MAIN, REAL_COMMITS, setApart } from "../verify/git.mjs";
import { sessionEnv } from "./claude.mjs";

// As the runner runs git: no hooks, no fsmonitor (runner-git.mjs). Protocol 2 whatever the person's settings say: the older ones
// do not serve every commit that is asked for by its number.
function run(cwd, env, ...args) {
  const r = spawnSync("git", ["-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false", "-c", "protocol.version=2", ...args], { cwd, env, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args[0]}: ${(r.stderr || r.error?.message || "").trim().split("\n").slice(-3).join(" ")}`);
  return r.stdout.trim();
}
const git = (cwd, ...args) => run(cwd, gitEnv(cwd), ...args);

// The git that serves a fetch from a folder on this computer does not get these variables, so they are in its command: a
// grafts file there would leave commits out.
const SERVE = `${Object.entries(REAL_COMMITS).map(([k, v]) => `${k}=${v}`).join(" ")} git-upload-pack`;
// Git opens the folder it fetches from as env says: one that another user owns only by the person's own settings.
const fetch = (dir, env, from, ...refs) => run(dir, env, "fetch", "-q", "--update-head-ok", "--upload-pack", SERVE, from, ...refs);

// A new, empty repository in dir for commits of the repository `from`, with its object format and not git's default.
// No template: it could bring hooks and an info folder. The attributes file in the person's home is not a setting, so it
// is turned off by one. home: the file git takes there for the settings in the person's home; the folder may not exist yet.
function repository(dir, from, { home = "/dev/null", ...settings } = {}) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(path.dirname(dir), { recursive: true });
  setApart(dir, home);
  run(path.dirname(dir), gitEnv(dir), "init", "-q", "--template=", `--object-format=${git(from, "rev-parse", "--show-object-format")}`, dir);
  for (const [k, v] of Object.entries({ "core.attributesFile": "/dev/null", "maintenance.auto": "false", ...settings })) git(dir, "config", k, v);
}

// What git answers to the person in a folder of theirs, "" when it has no answer.
const answer = (cwd, ...args) => (spawnSync("git", args, { cwd, encoding: "utf8" }).stdout ?? "").trim();

// The files of a .git/hooks folder, but for git's samples: { name, text, mode }. A link counts as the file it leads to.
function hooksIn(folder) {
  if (!folder || !existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true }).filter((name) => !name.endsWith(".sample")).flatMap((name) => {
    try {
      const file = path.join(folder, name);
      return statSync(file).isFile() ? [{ name, text: readFileSync(file), mode: statSync(file).mode & 0o777 }] : [];
    } catch {
      return []; // a link that leads nowhere
    }
  });
}

// What the folders of the checks and the reviewers take over from the person: the settings that a project's tests may need
// and that change nothing of what git shows (home: those for every folder, own: who the person is in this project), and
// from their checkout (from) origin's address and the project's git hooks: its core.hooksPath, or else the hooks in its .git.
// The runner reads this once, before a leader works (Runner.origin), and never again: the leaders share that .git, and what
// one of them changes there, if only for a moment, must not reach the folder that another's commit is judged in.
const KEPT = "^(user\\.(name|email)|init\\.defaultbranch|safe\\.directory)$";
export function personOf(from) {
  const home = answer(os.tmpdir(), "config", "-z", "--get-regexp", KEPT).split("\0").filter(Boolean).map((e) => e.split("\n")).map(([k, ...v]) => [k, v.join("\n")]);
  if (!from) return { home, own: [], hooks: [] };
  const setting = (k) => answer(from, "config", k);
  const hooksPath = setting("core.hooksPath");
  return {
    home, hooksPath, origin: setting("remote.origin.url"),
    own: ["user.name", "user.email"].map((k) => [k, setting(k)]).filter(([, v]) => v),
    hooks: hooksPath ? [] : hooksIn(answer(from, "rev-parse", "--path-format=absolute", "--git-path", "hooks")),
  };
}

// home: the file that git takes there for the settings in the person's home.
function keepSettings(dir, home, person) {
  writeFileSync(home, "");
  for (const [k, v] of person.home) git(dir, "config", "--file", home, "--add", k, v);
  for (const [k, v] of person.own) git(dir, "config", k, v);
}

// The hooks refuse there what they refuse in the person's checkout.
function keepHooks(dir, { hooksPath, hooks }) {
  if (hooksPath) git(dir, "config", "core.hooksPath", hooksPath);
  for (const { name, text, mode } of hooks) {
    const file = path.join(dir, ".git", "hooks", name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text, { mode });
  }
}

const RULES = "refs/pmx/attributes";
// Git shows every file as text, also one that holds bytes git takes for a binary file's, but for these kinds, where it looks
// for itself. The weakest rule: what RULES says of a file goes first.
const NO_TEXT = [
  "png jpg jpeg gif webp avif heic tif tiff bmp ico icns psd woff woff2 ttf otf eot mp3 mp4 m4a mov webm ogg wav",
  "pdf doc docx xls xlsx ppt pptx zip gz tgz bz2 xz zst 7z jar war aar apk ipa class pyc wasm o a so dylib dll exe",
  "bin dat db sqlite lockb keystore jks p12 pfx der gpg kdbx",
].join(" ").split(" ");
function showText(dir) {
  const file = path.join(dir, ".git", "as-text");
  writeFileSync(file, `* diff\n${NO_TEXT.map((x) => `*.[${[...x].map((c) => `${c}${c.toUpperCase()}`).join("][")}] !diff\n`).join("")}`);
  git(dir, "config", "core.attributesFile", file);
}

// The commits main (as origin's main), head (as HEAD) and attributes, with their history and tags, from the repository
// `from`. attributes: the commit whose rules say which files stay out of diffs, the main that the run began with: never the
// branch, nor what the run merged since. There are no files, so git reads them there only (attr.tree); a git older than
// 2.43 shows every file.
export function copyOf(dir, { from, main, head, attributes = main }) {
  repository(dir, from, { "attr.tree": RULES });
  showText(dir);
  const refs = [[ORIGIN_MAIN, main], ["refs/pmx/head", head], [RULES, attributes]];
  fetch(dir, sessionEnv(process.env), from, ...refs.map(([ref, sha]) => `+${sha}:${ref}`));
  // From a repository with cut history git leaves a commit out and still ends well.
  for (const [ref, sha] of refs) if (git(dir, "for-each-ref", "--format=%(objectname)", ref) !== sha) throw new Error(`git fetch did not bring ${sha}`);
  git(dir, "update-ref", "--no-deref", "HEAD", head);
}

// A checkout of sha with a .git of its own: the refs of the copy, the objects borrowed from the copy.
// main: what origin's main is there, whatever a session that is already at work made of the copy's.
// person: what it takes over from the person (personOf).
// attributes: git shows files there as in the copy, not by the rules that sha commits (a reviewer's).
// Whoever starts a session or a check there gives it apartVars(dir).
export function folderOf(dir, { copy, sha, main, person = personOf(), attributes = false }) {
  const home = path.join(dir, ".git", "home.gitconfig"); // each folder has its own: what a check sets there stays there
  repository(dir, copy, { home });
  keepSettings(dir, home, person);
  writeFileSync(path.join(dir, ".git", "objects", "info", "alternates"), `${git(copy, "rev-parse", "--path-format=absolute", "--git-path", "objects")}\n`);
  if (person.origin) git(dir, "remote", "add", "origin", person.origin);
  fetch(dir, gitEnv(dir), copy, "+refs/*:refs/*");
  if (main) git(dir, "update-ref", ORIGIN_MAIN, main);
  git(dir, "checkout", "-q", "--detach", sha);
  if (attributes) {
    git(dir, "config", "attr.tree", RULES);
    showText(dir);
  }
  keepHooks(dir, person);
}

// A process that a check left behind may still write there: what stays goes with the run's folders later.
export function dropFolder(dir) {
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  } catch {}
}

// Why commits of this repository cannot be judged apart from its .git, found by trying; null when they can.
export function copyProblem(root) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-copy-"));
  try {
    const head = git(root, "rev-parse", "HEAD");
    copyOf(path.join(dir, "copy"), { from: root, main: head, head });
    folderOf(path.join(dir, "folder"), { copy: path.join(dir, "copy"), sha: head });
    return null;
  } catch (e) {
    return e.message;
  } finally {
    dropFolder(dir);
  }
}

// scripts/dev-up names its containers and picks its ports by this (PMX_NAME_SUFFIX, hex): a folder with a .git of its own
// looks like the person's main checkout to it.
export const nameSuffix = (dir) => createHash("sha256").update(dir).digest("hex").slice(0, 8);

const real = (dir) => { try { return realpathSync(dir); } catch { return dir; } };
const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Git's words for the log on this computer: without the login in an address.
const LOGIN = /(\w:\/\/)[^\s/']+@/g;
export const withoutLogin = (text) => text.replace(LOGIN, "$1");

// Known folders by each of their names, the longest first. The root of the disk is in every path, so it is not one of them.
const namesOf = (folders) => [...new Set(folders.flatMap((f) => [f, real(f)]))].filter((f) => path.dirname(f) !== f).sort((a, b) => b.length - a.length);

// Git's words for a hold reason or the report, which may become a public issue: without the folders of this computer
// (`folders` are known ones, whose names may hold spaces) and without the login in an address.
export function publicWords(text, folders = []) {
  return withoutFolders(text, folders)
    .replace(/'(?:file:\/\/|[A-Za-z]:[\\/]|\/)[^']*'/g, "'…'")
    .replace(/file:\/\/\S+/g, "…")
    .replace(LOGIN, "$1")
    .replace(/(?<![\w.:/])(?:[A-Za-z]:[\\/]|\/)[^\s'":]+/g, "…");
}

// Where a path that is on this computer may end in a text, and how far one goes that is not there (any more): names hold
// spaces, so up to a quote, a bracket, the end of the clause, a link, a command or the " / " between two parts of a report.
// Rather a word too many than half a name.
const ENDS = /^(?:[.!?]?(?:\s|$)|['"`:|)\]<,;*])/;
const GONE = /^(?:(?!\s+(?:https?:\/\/|\/[a-z]|\/\s))(?![,;)\]]+(?:[\s.:'"`|<]|$))[^\n'"`:|<])*/i;
const LONGEST_PATH = 1024;
// How much of rest belongs to the path that starts there. file: the path on this computer for a part of rest.
function pathLength(rest, file) {
  for (let n = Math.min(rest.length, LONGEST_PATH); n > 0; n--) if (ENDS.test(rest.slice(n, n + 2)) && existsSync(file(rest.slice(0, n)))) return n;
  return GONE.exec(rest)[0].length;
}

// A text for a public issue without the known folders of this computer and what lies in them, also as "~/…" and "$HOME/…"
// and as Claude Code names its folder of a project (-Users-me-work). Links and commands stay, which publicWords would take
// too, and so do the folders of pmaster and Claude Code in the home, since the report says where the logs are, but not the
// name of the person's folder in them (repoKey).
export function withoutFolders(text, folders = []) {
  const home = os.homedir();
  const known = namesOf([...folders, home]);
  const parts = (f) => f.split(path.sep).filter(Boolean).length;
  // A folder right below the root has a name that also ends other paths (/root).
  const starts = known.map((f) => (parts(f) > 1 ? literal(f) : `(?<![\\w.])${literal(f)}`)).join("|");
  const slugs = known.filter((f) => parts(f) > 1).map((f) => literal(f.replace(/[^A-Za-z0-9]/g, "-"))).join("|");
  const found = new RegExp(`(?<link>https://github\\.com/[^\\s'"\`|)\\]<,;]*)|(?<folder>${starts})|(?<tilde>(?:(?<!\\w)~|\\$HOME|\\$\\{HOME\\})/(?!\\.(?:pmaster|claude)/))`, "gi");
  let [out, done] = ["", 0];
  for (let m = found.exec(text); m; m = found.exec(text)) {
    if (m.groups.link) continue;
    const after = found.lastIndex;
    const line = text.slice(after).split("\n", 1)[0];
    const quote = /['"`]/.exec(text[m.index - 1] ?? "")?.[0];
    const start = m.groups.tilde ? `${home}/` : m[0];
    const length = quote && line.includes(quote) ? line.indexOf(quote) : !line || ENDS.test(line) ? 0 : pathLength(line, (part) => start + part);
    out += `${text.slice(done, m.index)}…`;
    done = found.lastIndex = after + length;
  }
  return (out + text.slice(done))
    .replace(new RegExp(`(?:${slugs || "(?!)"})[^\\s'"\`:|)\\]<,;]*`, "g"), "…")
    .replace(/(\.pmaster\/auto(?:-work)?\/)[\w.-]+-[0-9a-f]{10}(?!\w)/g, "$1…");
}
