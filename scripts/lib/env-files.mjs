#!/usr/bin/env node
// .env files (adopt-followup): which paths are .env files, which ones the project commits on purpose
// (workflow.config.json committedEnvFiles), and the gitleaks config that lets only those through.
// CLI, used by .githooks/pre-commit and scripts/check-secrets:
//   env-files.mjs committed <root>         prints the listed files, one per line
//   env-files.mjs gitleaks-config <root>   prints a gitleaks config, or nothing when no file is listed
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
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
  const base = (existsSync(own) ? readFileSync(own, "utf8") : "[extend]\nuseDefault = true\n").replace(/^[ \t]*\[allowlist\][ \t]*$/m, "[[allowlists]]");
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
// A glob reaches a .env file when it could match one. ripgrep's -g also overrides ignore rules, so ignored .env files
// count, and a negated glob alone (!*.ts) searches everything else.
const globReachesEnv = (glob) => globParts(glob).some((g) => g.startsWith("!") ? globParts(glob).every((x) => x.startsWith("!")) : ENV_SAMPLES.some((f) => globMatches(g, f)));

// .env files a search of dir would see: tracked or untracked and not ignored (ripgrep skips ignored files). Outside a
// git repository only the folder itself is looked at (a recursive walk of a home folder would stall the hook).
function visibleEnvFiles(dir) {
  const r = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z", "--", ":(glob)**/.env", ":(glob)**/.env.*"], { cwd: dir, encoding: "utf8" });
  if (r.status === 0) return r.stdout.split("\0").filter((f) => f && isEnvFile(f));
  try { return readdirSync(dir).filter((f) => isEnvFile(f)); } catch { return []; }
}

const realOf = (abs) => { try { return realpathSync(abs); } catch { return abs; } };
const PATH_KEY = /path|file|dir|target/i;
const GLOB_KEY = /glob|include|pattern_path/i;
const EXCLUDE_KEY = /exclude|ignore/i;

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
  const globs = name === "Grep" ? [ti.glob] : [];
  if (mcp) for (const [k, v] of entries(ti)) {
    if (EXCLUDE_KEY.test(k)) continue;
    if (GLOB_KEY.test(k)) globs.push(v);
    else if (PATH_KEY.test(k)) literal.push(v);
  }
  for (const p of literal) {
    if (typeof p !== "string" || !p) continue;
    if (isEnvFile(p) || (isGlob(p) && globReachesEnv(p))) return p;
    if (isEnvFile(realOf(path.resolve(base, p)))) return `${p} (a link to a .env file)`;
  }
  for (const g of globs) if (typeof g === "string" && g && globReachesEnv(g)) return `${g} (a glob that can match a .env file)`;
  // A folder search: Grep, or an MCP tool that searches (its name says so) over a folder.
  const search = name === "Grep" || (mcp && /search|grep|find|pattern/i.test(name.split("__").pop()));
  if (!search) return null;
  if (name === "Grep" && typeof ti.type === "string" && ti.type) return null;
  if (globs.some((g) => typeof g === "string" && g)) return null;
  const dirs = literal.filter((p) => typeof p === "string" && p);
  for (const d of dirs.length ? dirs : ["."]) {
    const dir = path.resolve(base, d);
    try { if (!statSync(dir).isDirectory()) continue; } catch { continue; }
    const seen = visibleEnvFiles(dir);
    if (seen.length) return `${seen[0]} (searched by a folder search; give a glob or type that leaves .env files out, such as *.ts)`;
  }
  return null;
}

// A Bash command that would let the agent pass for a person (pre-commit reads CLAUDECODE) or link to a .env file.
// Quotes are dropped first so CLAUDE""CODE reads as CLAUDECODE. A slip guard: a script file or another language
// that edits its own environment is not seen.
const ENV_CMDS = new Set(["env", "unset", "export", "declare", "typeset", "readonly", "local"]);
export function envBashBlock(command) {
  const flat = command.replace(/["']/g, "");
  for (const seg of flat.split(/[;&|\n()]+/)) {
    const words = seg.trim().split(/\s+/).filter(Boolean);
    while (/^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0] ?? "") && !words[0].startsWith("CLAUDECODE=")) words.shift();
    while (["sudo", "command", "builtin", "nohup", "time"].includes(words[0])) words.shift();
    const cmd = path.basename(words[0] ?? "");
    if (words[0]?.startsWith("CLAUDECODE=")) return "setting CLAUDECODE is not allowed (the pre-commit hook tells the agent's commits apart by it)";
    if (ENV_CMDS.has(cmd) && words.some((w) => /CLAUDECODE/.test(w))) return "removing or clearing CLAUDECODE is not allowed (the pre-commit hook tells the agent's commits apart by it)";
    if (cmd === "env" && words.slice(1).some((w) => w === "-" || /^-[a-zA-Z]*i[a-zA-Z]*$/.test(w) || w === "--ignore-environment")) return "env -i clears CLAUDECODE, which the pre-commit hook needs";
    if (cmd === "exec" && words.slice(1).some((w) => /^-[a-zA-Z]*c[a-zA-Z]*$/.test(w))) return "exec -c clears CLAUDECODE, which the pre-commit hook needs";
    if ((cmd === "ln" || cmd === "link") && words.slice(1).some((w) => !w.startsWith("-") && (isEnvFile(w) || (isGlob(w) && globReachesEnv(w))))) return "linking to a .env file is not allowed (secrets)";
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
  const [cmd, root = "."] = process.argv.slice(2);
  if (cmd === "committed") for (const f of committedEnvFiles(root)) console.log(f);
  else if (cmd === "gitleaks-config") process.stdout.write(gitleaksConfig(root));
  else {
    console.error("usage: env-files.mjs committed|gitleaks-config <root>");
    process.exit(2);
  }
}
