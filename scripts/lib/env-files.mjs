#!/usr/bin/env node
// .env files (adopt-followup): which paths are .env files, which ones the project commits on purpose
// (workflow.config.json committedEnvFiles), and the gitleaks config that lets only those through.
// CLI, used by .githooks/pre-commit and scripts/check-secrets:
//   env-files.mjs committed <root>         prints the listed files, one per line
//   env-files.mjs gitleaks-config <root>   prints a gitleaks config, or nothing when no file is listed
//   env-files.mjs uncommitted-rules <root> [<commit>]   prints the scan's rules that differ from the commit (or the index)
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ENV_FILE = /(^|\/)\.env(\.[^/]*)?$/i;
export const isEnvFile = (p) => ENV_FILE.test(p) && !/\.example$/i.test(p);

export function committedEnvFiles(root) {
  try {
    const list = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")).committedEnvFiles;
    return Array.isArray(list) ? list.filter((f) => typeof f === "string" && isEnvFile(f) && f === path.posix.normalize(f) && !f.startsWith("/") && !f.startsWith("./")) : [];
  } catch {
    return [];
  }
}

const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The project's own .gitleaks.toml with the allowlist appended at the same level, else the default rules. gitleaks
// reads one config; wrapping the project's in one more [extend] drops the default rules when it extends another file.
export function gitleaksConfig(root) {
  const files = committedEnvFiles(root);
  if (!files.length) return "";
  const own = path.join(root, ".gitleaks.toml");
  // The old single [allowlist] table cannot sit beside [[allowlists]]; it is the same as one entry of the new form.
  const base = (existsSync(own) ? readFileSync(own, "utf8") : "[extend]\nuseDefault = true\n").replace(/^[ \t]*\[allowlist\][ \t]*(#.*)?$/m, "[[allowlists]]");
  const paths = files.map((f) => `'''^${reEscape(f)}$'''`).join(", ");
  return `${base.replace(/\n*$/, "\n")}\n[[allowlists]]\ndescription = "committedEnvFiles in workflow.config.json"\npaths = [${paths}]\n`;
}

// Files a .gitleaks.toml extends ([extend] path), and what those extend: changing them changes the scan, so they are
// protected like .gitleaks.toml. A relative path is taken from the project root (scripts/check-secrets runs there) and
// from the extending file's folder, whichever gitleaks uses. Paths relative to the root.
export function gitleaksExtends(root) {
  const out = new Set();
  let todo = [".gitleaks.toml"];
  for (let depth = 0; depth < 5 && todo.length; depth++) {
    const next = [];
    for (const rel of todo) {
      let text;
      try { text = readFileSync(path.resolve(root, rel), "utf8"); } catch { continue; }
      const ext = /^\s*\[extend\]\s*$([\s\S]*?)(?=^\s*\[|(?![\s\S]))/m.exec(text);
      const m = ext && /^\s*path\s*=\s*(?:"([^"]*)"|'([^']*)')/m.exec(ext[1]);
      const target = m && (m[1] ?? m[2]);
      if (!target) continue;
      for (const abs of path.isAbsolute(target) ? [target] : [path.resolve(root, target), path.resolve(root, path.dirname(path.resolve(root, rel)), target)]) {
        const r = path.relative(root, abs);
        const key = r && !r.startsWith("..") && !path.isAbsolute(r) ? r : abs; // outside the project: its absolute path
        if (!out.has(key)) { out.add(key); next.push(key); }
      }
    }
    todo = next;
  }
  return [...out];
}

// What decides the scan here and is not the same in the commit ("": in the index), one text each. The contents are compared,
// not git status, which leaves out ignored files. A file that is on neither side is no difference.
export function uncommittedRules(root, commit = "") {
  const run = (input, ...args) => {
    const r = spawnSync("git", args, { cwd: root, input, encoding: "utf8" });
    return r.status === 0 ? r.stdout.trim() : "";
  };
  const git = (...args) => run("", ...args);
  // A link is in a commit as the path it holds; what it leads to is a file of its own.
  const linkOf = (f) => {
    const file = path.resolve(root, f);
    return existsSync(file) && lstatSync(file).isSymbolicLink() ? readlinkSync(file) : null;
  };
  const withTargets = (f) => (linkOf(f) === null ? [f] : [f, ...withTargets(path.relative(root, path.resolve(root, path.dirname(f), linkOf(f))))]);
  const here = (f) => {
    if (!existsSync(path.resolve(root, f))) return "";
    const link = linkOf(f);
    return (link === null ? git("hash-object", "--", f) : run(link, "hash-object", "--stdin")) || "unreadable";
  };
  const there = (f) => (path.isAbsolute(f) ? "" : git("rev-parse", "-q", "--verify", `${commit}:./${f}`));
  const listed = (text) => { try { return JSON.stringify(JSON.parse(text).committedEnvFiles ?? []); } catch { return "[]"; } };
  const config = path.join(root, "workflow.config.json");
  const sameList = listed(existsSync(config) ? readFileSync(config, "utf8") : "") === listed(git("show", `${commit}:./workflow.config.json`));
  return [
    ...[".gitleaks.toml", ".gitleaksignore", ...gitleaksExtends(root)].flatMap(withTargets).filter((f) => here(f) !== there(f)),
    ...(sameList ? [] : ["committedEnvFiles in workflow.config.json"]),
  ];
}

// A ripgrep-style glob as a regex: * and ? stay inside one path part (and match a leading dot), ** spans parts,
// {a,b} is a choice. A glob without / is matched against the file name.
function globRegex(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === "*" && glob[i + 1] === "*") { re += ".*"; i++; if (glob[i + 1] === "/") i++; }
    else if (ch === "*") re += "[^/]*";
    else if (ch === "?") re += "[^/]";
    else if (ch === "{") re += "(?:";
    else if (ch === "}") re += ")";
    else if (ch === "," && re.lastIndexOf("(?:") > re.lastIndexOf(")")) re += "|";
    else if (ch === "[") { const j = glob.indexOf("]", i); if (j > i) { re += glob.slice(i, j + 1).replace(/^\[!/, "[^"); i = j; } else re += "\\["; }
    else re += reEscape(ch);
  }
  return new RegExp(`^${re}$`, "i");
}
const globMatches = (glob, rel) => {
  if (glob.startsWith("!")) return false;
  try { return globRegex(glob).test(glob.includes("/") ? rel : path.posix.basename(rel)); } catch { return true; }
};
const ENV_SAMPLES = [".env", ".env.local", ".env.prod", ".env.production", "a/.env", "a/.env.prod"];
const isGlob = (s) => /[*?{[]/.test(s);
// A Grep or MCP glob field may hold several globs (split on spaces and on commas outside braces).
const globParts = (s) => s.split(/\s+/).flatMap((p) => p.split(/,(?![^{]*\})/)).filter(Boolean);
// A glob reaches a .env file when it could match a common .env name or one of the .env files really there (ripgrep's
// -g overrides ignore rules, so ignored ones count). A negated glob alone (!*.ts) searches everything else.
const globReachesEnv = (glob, files = []) => {
  const parts = globParts(glob);
  return parts.some((g) => g.startsWith("!") ? parts.every((x) => x.startsWith("!")) : [...ENV_SAMPLES, ...files].some((f) => globMatches(g, f)));
};

// .env files under dir (paths relative to it): all of them, ignored ones too, and the ones a plain search sees
// (tracked or untracked and not ignored; ripgrep skips ignored files). Outside a git repository only the folder
// itself is looked at (a recursive walk of a home folder would stall the hook).
function envFilesUnder(dir) {
  const spec = ["--", ":(glob)**/.env", ":(glob)**/.env.*"];
  const all = spawnSync("git", ["ls-files", "-co", "-z", ...spec], { cwd: dir, encoding: "utf8" });
  if (all.status === 0) {
    const vis = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z", ...spec], { cwd: dir, encoding: "utf8" });
    const pick = (r) => r.stdout.split("\0").filter((f) => f && isEnvFile(f));
    return { all: pick(all), visible: pick(vis) };
  }
  let names = [];
  try { names = readdirSync(dir).filter((f) => isEnvFile(f)); } catch { /* not a folder */ }
  return { all: names, visible: names };
}

const realOf = (abs) => { try { return realpathSync(abs); } catch { return abs; } };
// Text an MCP tool writes or searches for is not a path (a "* item" bullet is not a glob).
const TEXT_KEY = /text|content|body|str|code|message|query|snippet|prompt|replacement|pattern$/i;
const GLOB_KEY = /glob|include|mask/i;
const PATH_KEY = /path|file|dir|target|uri|source|src|dest/i;
const EXCLUDE_KEY = /exclude|ignore/i;
const fromUri = (v) => v.startsWith("file://") ? decodeURIComponent(v.slice("file://".length)) : v;

// Every string under an MCP argument object with the key it sits under (nested objects and arrays too).
function* entries(v, key = "", depth = 0) {
  if (depth > 4) return;
  if (typeof v === "string") yield [key, v];
  else if (Array.isArray(v)) for (const x of v) yield* entries(x, key, depth + 1);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) yield* entries(x, k, depth + 1);
}

// Why a tool call reaches a .env file, or null. ctx: { root, cwd }. Read, Grep, Edit, Write and MCP path arguments.
export function envToolBlock(name, ti, ctx, pathFields) {
  const mcp = name.startsWith("mcp__");
  const base = mcp ? ctx.root : ctx.cwd;
  const literal = [...pathFields.map((f) => ti[f]), ...(Array.isArray(ti.paths) ? ti.paths : [])];
  const globs = name === "Grep" && typeof ti.glob === "string" && ti.glob ? [ti.glob] : [];
  if (mcp) for (const [k, v] of entries(ti)) {
    if (!v || EXCLUDE_KEY.test(k)) continue;
    if (GLOB_KEY.test(k)) globs.push(v);
    else if (TEXT_KEY.test(k)) continue;
    else if (PATH_KEY.test(k)) literal.push(fromUri(v));
  }
  for (const p of literal) {
    if (typeof p !== "string" || !p) continue;
    if (isEnvFile(p) || (isGlob(p) && globReachesEnv(p))) return p;
    if (isEnvFile(realOf(path.resolve(base, p)))) return `${p} (a link to a .env file)`;
  }
  for (const g of globs) if (globReachesEnv(g)) return `${g} (a glob that can match a .env file)`;
  // A folder search of file contents: Grep, or an MCP tool whose name says it greps or searches (find_file and
  // find_symbol list names or code symbols, not .env contents).
  const search = name === "Grep" || (mcp && /search|grep/i.test(name.split("__").pop()));
  if (!search) return null;
  const dirs = literal.filter((p) => typeof p === "string" && p && !isGlob(p));
  for (const d of dirs.length ? dirs : ["."]) {
    const dir = path.resolve(base, d);
    try { if (!statSync(dir).isDirectory()) continue; } catch { continue; }
    const { all, visible } = envFilesUnder(dir);
    if (globs.length) {
      const g = globs.find((x) => globReachesEnv(x, all));
      if (g) return `${g} (a glob that matches a .env file here)`;
      continue;
    }
    if (name === "Grep" && typeof ti.type === "string" && ti.type) continue;
    if (visible.length) return `${visible[0]} (searched by a folder search; give a glob or type that leaves .env files out, such as *.ts)`;
  }
  return null;
}

// Whether a shell command reads or writes a .env file, by the names in it (codex-basic-flow: Codex has no file tools, so its
// shell is judged as those are). Commands that only say or list names pass, and so does handing the file to a program
// (--env-file). feeds: what the command prints are names that another command opens, so naming one is reading it. A slip
// guard: a name made up while it runs is not seen.
export const NAMES_ONLY = new Set(["echo", "printf", "ls", "test", "[", "[[", "basename", "dirname"]);
const PRINTS_NAMES = new Set(["echo", "printf", "ls", "basename", "dirname", "git"]);
const GIT_NAMES = new Set(["check-ignore", "check-attr", "status", "ls-files", "add", "commit"]); // guard.mjs judges what is committed
const HAS_PATTERN = /^((e|f|r|z)?grep|rg|jq|yq|sed|[gm]?awk)$/; // its first operand is a pattern or a program, not a file
const DOT_GLOB = /(^|\/)[.{][^/]*$/; // a shell's * does not match a leading dot
export function envShellBlock(bin, args, cwd, feeds = false) {
  if (bin === "find") return envFound(args, cwd, feeds);
  if (/^fd(find)?$/.test(bin)) return envFdFound(args, cwd, feeds);
  const command = bin === "git" ? gitCommand(args) : null;
  const names = NAMES_ONLY.has(bin) || (bin === "git" && (!command || GIT_NAMES.has(command) || (command === "rm" && args.includes("--cached"))));
  if (names && !(feeds && PRINTS_NAMES.has(bin))) return null;
  if (command === "grep") return envGitGrep(args.slice(args.indexOf("grep") + 1), cwd);
  const pattern = HAS_PATTERN.test(bin) ? patternAt(args) : -1;
  const isFile = (w) => isEnvFile(w) || isEnvFile(realOf(path.resolve(cwd, w)));
  const hit = args.find((a, i) => i !== pattern && !/^--(env-file|exclude)/.test(a) && args[i - 1] !== "--env-file"
    && (wordReachesEnv(a.replace(/^--(i?glob|include)=/, "")) || [a, a.replace(/^[\w-]+=/, ""), ...(command ? [a.slice(a.lastIndexOf(":") + 1)] : [])].some((w) => w && isFile(w.replace(/^@/, "")))));
  if (hit) return hit;
  if (bin === "ls") return envListed(args, cwd);
  return /grep$|^rg$/.test(bin) ? envSearched(bin, args, args.filter((a, i) => i !== pattern && !a.startsWith("-")), cwd) : null;
}
const gitCommand = (args) => args.find((a, i) => !a.startsWith("-") && !/^(-[Cc]|--(git-dir|work-tree|namespace))$/.test(args[i - 1] ?? ""));
// One word of a shell command as a glob. Blanks and commas are part of it ('{print $1}', '{"a": 1}'), and one that is no
// glob stands for itself.
function wordReachesEnv(word) {
  if (!isGlob(word) || !DOT_GLOB.test(word)) return false;
  try {
    const re = globRegex(word);
    return ENV_SAMPLES.some((f) => re.test(word.includes("/") ? f : path.posix.basename(f)));
  } catch {
    return false;
  }
}
// ls -a hands over the hidden names in its folders too.
function envListed(args, cwd) {
  if (!args.some((a) => /^-[a-zA-Z]*[aAf]|^--(almost-)?all$/.test(a))) return null;
  const folders = args.filter((a) => !a.startsWith("-"));
  for (const folder of folders.length ? folders : ["."]) {
    try {
      const found = readdirSync(path.resolve(cwd, folder)).find(isEnvFile);
      if (found) return path.join(folder, found);
    } catch {} // no such folder: no names
  }
  return null;
}
// Where a search, or a tool with a program, has it as a word of its own, or -1.
const patternAt = (args) => (args.some((a) => /^(-[a-zA-Z]*e|--regexp|--expression|-[a-zA-Z]*f|--(from-)?file)/.test(a)) ? -1 : args.findIndex((a) => !a.startsWith("-")));
// git grep looks in the files git has, with --untracked also in new ones, with --no-index in all, unless paths say where.
function envGitGrep(args, cwd) {
  const pattern = patternAt(args);
  const rest = args.filter((a, i) => i !== pattern && !a.startsWith("-"));
  const left = rest.filter((a) => /^:(!|\^|\(exclude\))/.test(a)).map((a) => a.replace(/^:(!|\^|\(exclude\))/, ""));
  const named = rest.filter((a) => !a.startsWith(":"));
  const hit = named.find((a) => isEnvFile(a.slice(a.lastIndexOf(":") + 1)));
  if (hit) return hit;
  const paths = named.filter((a) => isGlob(a) || existsSync(path.resolve(cwd, a))); // the others are commits
  if (paths.some((a) => isGlob(a) && globReachesEnv(a))) return paths.find((a) => isGlob(a) && globReachesEnv(a));
  const folders = paths.length ? paths.filter((a) => !isGlob(a)) : ["."];
  const how = args.includes("--no-index") ? ["-co"] : args.includes("--untracked") ? ["-co", "--exclude-standard"] : ["-c"];
  const listed = spawnSync("git", ["ls-files", "-z", ...how, "--", ...(folders.length ? folders : [":(exclude)*"])], { cwd, encoding: "utf8" });
  return (listed.stdout ?? "").split("\0").find((f) => f && isEnvFile(f) && !left.some((g) => globMatches(g, f))) ?? null;
}
// find that opens, writes or deletes what it finds: the .env files its names can match, or without names those in the folders.
function envFound(args, cwd, feeds) {
  const runs = args.some((a, i) => (/^-(exec|ok)(dir)?$/.test(a) && !NAMES_ONLY.has(path.posix.basename(args[i + 1] ?? ""))) || a === "-delete");
  if ((!runs && !feeds) || args.some((a, i) => a === "-type" && args[i + 1] === "d")) return null;
  const from = args.findIndex((a) => !/^-[HLP]$/.test(a));
  const to = args.findIndex((a, i) => i >= from && /^[-(!]/.test(a));
  const starts = args.slice(Math.max(from, 0), to < 0 ? undefined : to);
  const tests = args.flatMap((a, i) => (/^-i?(name|path|wholename)$/.test(a) && args[i + 2] !== "-prune" ? [{ glob: args[i + 1] ?? "", not: /^(!|-not)$/.test(args[i - 1] ?? "") }] : []));
  const matches = (glob, f) => globMatches(glob.includes("/") ? glob.replaceAll("*", "**") : glob, glob.includes("/") ? `./${f}` : f);
  const files = (starts.length ? starts : ["."]).flatMap((s) => (isEnvFile(s) ? [s] : envFilesUnder(path.resolve(cwd, s)).all));
  const wanted = tests.filter((t) => !t.not);
  const there = [...(wanted.length ? ENV_SAMPLES : []), ...files].filter((f) => !tests.some((t) => t.not && matches(t.glob, f)));
  return there.find((f) => !wanted.length || wanted.some((t) => matches(t.glob, f))) ?? null;
}
// fd that opens hidden files, unless it is told which kind of file (-e js).
function envFdFound(args, cwd, feeds) {
  const has = (re) => args.some((a) => re.test(a));
  if ((!feeds && !has(/^(-[a-zA-Z]*[xX]|--exec(-batch)?)$/)) || !has(/^(-[a-zA-Z]*[Hu][a-zA-Z]*|--hidden|--unrestricted)$/) || has(/^(-e|--extension)/)) return null;
  return envFilesUnder(cwd).all[0] ?? null;
}
// A search of whole folders that opens the .env files in them; rg leaves out hidden files unless told not to.
function envSearched(bin, args, operands, cwd) {
  const letters = args.filter((a) => /^-[a-zA-Z.]+$/.test(a)).join("");
  const whole = bin === "rg" ? /[.]|u.*u/.test(letters) || args.some((a) => /^--(hidden|unrestricted)$/.test(a)) : bin === "rgrep" || /[rR]/.test(letters) || args.some((a) => /^--(dereference-)?recursive$/.test(a));
  const narrowed = args.some((a) => (/^--include=/.test(a) && !globReachesEnv(a.slice(10))) || (/^--exclude=/.test(a) && globReachesEnv(a.slice(10))));
  if (!whole || narrowed) return null;
  for (const o of operands.length ? operands : ["."]) {
    try {
      const [found] = statSync(path.resolve(cwd, o)).isDirectory() ? envFilesUnder(path.resolve(cwd, o)).all : [];
      if (found) return path.join(o, found);
    } catch {} // no such folder: nothing to read
  }
  return null;
}

// A Bash command that would let the agent pass for a person (pre-commit reads CLAUDECODE, and in Codex CODEX_THREAD_ID) or link to a .env file.
// Quotes and backslashes are dropped first so CLAUDE""CODE and CLAUDE\CODE read as CLAUDECODE. A slip guard: a script
// file or another language that edits its own environment is not seen.
const MARK = "(?:CLAUDECODE|CODEX_THREAD_ID)";
const IS_MARK = new RegExp(MARK);
const SETS_MARK = new RegExp(`^${MARK}=`);
const MARKS = "CLAUDECODE or CODEX_THREAD_ID";
const SAY = "the pre-commit hook and the commands only a person runs tell the agent apart by them";
// env's own options and assignments, up to the command it runs (`env A=1 sort -u "$f"`: -u there is sort's).
function envOwn(args) {
  const own = [];
  for (let i = 0; i < args.length && /^-|^[A-Za-z_][A-Za-z0-9_]*=/.test(args[i]); i++) {
    own.push(args[i]);
    if (/^(-[a-zA-Z]*[uCPS]|--unset|--chdir|--split-string)$/.test(args[i]) && i + 1 < args.length) own.push(args[++i]);
  }
  return own;
}
// A name the shell makes up (a variable, a substitution) may be one of them.
const unsetsMadeUp = (own) => own.some((w, i) => /[$`]/.test(w) && (/^(-[a-zA-Z]*u|--unset)$/.test(own[i - 1] ?? "") || /^(--unset=|-[a-zA-Z]*u)/.test(w)));
// Inline code (node -e, python -c, perl -e, ruby -e) that removes one of them or gives it a value; reading it is fine.
// T-035: only code that names it. A joined string, a script file or a spawn with an empty environment is not seen.
const REMOVES = [`\\b(delete|del)\\b[^;\\n]*${MARK}`, `\\b(pop|unsetenv|delenv|delete|putenv)\\s*\\(\\s*["']${MARK}`, `${MARK}["']?\\s*[\\]}]?\\s*=(?![=~>])`, `${MARK}["']?\\s*:\\s*(''|""|undefined|null)`].map((re) => new RegExp(re));
export function inlineCode(bin, args) {
  if (!/^(node|nodejs|bun|deno|python[\d.]*|perl|ruby)$/.test(bin)) return [];
  return args.flatMap((a, i) => (/^(-[a-zA-Z]*[ecpE]|--eval|--print)$/.test(a) ? [args[i + 1] ?? ""] : /^(--eval=|-[ceE]\S)/.test(a) ? [a] : []));
}
export function envCodeBlock(bin, args) {
  return inlineCode(bin, args).some((c) => REMOVES.some((re) => re.test(c))) ? `${bin} code that removes ${MARKS} is not allowed (${SAY})` : null;
}
export function envBashBlock(command) {
  const flat = command.replace(/["'\\]/g, "");
  for (const seg of flat.split(/[;&|\n()]+/)) {
    const words = seg.trim().split(/\s+/).filter(Boolean);
    if (words.some((w) => SETS_MARK.test(w)) && !/^(grep|rg|ag|git)$/.test(path.basename(words[0] ?? ""))) return `setting ${MARKS} is not allowed (${SAY})`;
    while (/^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0] ?? "")) words.shift();
    while (["sudo", "command", "builtin", "nohup", "time", "eval"].includes(words[0])) words.shift();
    const cmd = path.basename(words[0] ?? "");
    const args = words.slice(1);
    const names = args.some((w) => IS_MARK.test(w));
    if (cmd === "unset" && (names || args.some((w) => w.includes("$")))) return `unsetting ${MARKS} is not allowed (${SAY})`;
    if (cmd === "env" && (names || unsetsMadeUp(envOwn(args)) || args.some((w) => w === "-" || /^-[a-zA-Z]*i[a-zA-Z]*$/.test(w) || w === "--ignore-environment"))) return `env that removes ${MARKS} is not allowed (${SAY})`;
    if (["export", "declare", "typeset", "local", "readonly"].includes(cmd) && (names || args.some((w) => /[$`]/.test(w) && !w.includes("="))) && (cmd === "local" && names || args.some((w) => /^(-[a-zA-Z]*n|\+[a-zA-Z]*x)/.test(w)))) return `removing ${MARKS} from the environment is not allowed (${SAY})`;
    if (cmd === "exec" && args.some((w) => /^-[a-zA-Z]*c[a-zA-Z]*$/.test(w))) return `exec -c clears ${MARKS} (${SAY})`;
    if ((cmd === "ln" || cmd === "link") && args.some((w) => !w.startsWith("-") && (isEnvFile(w) || (isGlob(w) && globReachesEnv(w))))) return "linking to a .env file is not allowed (secrets)";
  }
  return null;
}

const isMain = (() => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  const [cmd, root = ".", commit] = process.argv.slice(2);
  if (cmd === "committed") for (const f of committedEnvFiles(root)) console.log(f);
  else if (cmd === "gitleaks-config") process.stdout.write(gitleaksConfig(root));
  else if (cmd === "uncommitted-rules") for (const rule of uncommittedRules(root, commit)) console.log(rule);
  else {
    console.error("usage: env-files.mjs committed|gitleaks-config <root> | uncommitted-rules <root> [<commit>]");
    process.exit(2);
  }
}
