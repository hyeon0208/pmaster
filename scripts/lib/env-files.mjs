#!/usr/bin/env node
// .env files (adopt-followup): which paths are .env files, which ones the project commits on purpose
// (workflow.config.json committedEnvFiles), and the gitleaks config that lets only those through.
// CLI, used by .githooks/pre-commit and scripts/check-secrets:
//   env-files.mjs committed <root>         prints the listed files, one per line
//   env-files.mjs gitleaks-config <root>   prints a gitleaks config, or nothing when no file is listed
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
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
const extendsCache = new Map();
export function gitleaksExtends(root) {
  if (!extendsCache.has(root)) extendsCache.set(root, readExtends(root));
  return extendsCache.get(root);
}
function readExtends(root) {
  const out = new Set();
  let todo = [".gitleaks.toml"];
  for (let depth = 0; depth < 5 && todo.length; depth++) {
    const next = [];
    for (const rel of todo) {
      let text;
      try { text = readFileSync(path.join(root, rel), "utf8"); } catch { continue; }
      const ext = /^\s*\[extend\]\s*$([\s\S]*?)(?=^\s*\[|(?![\s\S]))/m.exec(text);
      const m = ext && /^\s*path\s*=\s*(?:"([^"]*)"|'([^']*)')/m.exec(ext[1]);
      const target = m && (m[1] ?? m[2]);
      if (!target) continue;
      for (const abs of path.isAbsolute(target) ? [target] : [path.resolve(root, target), path.resolve(root, path.dirname(rel), target)]) {
        const r = path.relative(root, abs);
        if (r && !r.startsWith("..") && !path.isAbsolute(r) && !out.has(r)) { out.add(r); next.push(r); }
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
const namesEnv = (s) => isGlob(s) ? /env/i.test(s) && ENV_SAMPLES.some((f) => globMatches(s, f)) : isEnvFile(s);

// .env files a search of dir would see: tracked or untracked and not ignored (ripgrep skips ignored files).
function visibleEnvFiles(dir) {
  const r = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z", "--", ":(glob)**/.env", ":(glob)**/.env.*"], { cwd: dir, encoding: "utf8" });
  if (r.status === 0) return r.stdout.split("\0").filter((f) => f && isEnvFile(f));
  const f = spawnSync("find", [".", "-name", "node_modules", "-prune", "-o", "-name", ".env*", "-print"], { cwd: dir, encoding: "utf8" });
  return (f.stdout ?? "").split("\n").map((l) => l.replace(/^\.\//, "")).filter((l) => l && isEnvFile(l));
}

const realOf = (abs) => { try { return realpathSync(abs); } catch { return abs; } };
const PATH_KEY = /path|file|glob|include|dir|target/i;

// Why a tool call reaches a .env file, or null. ctx: { root, cwd }. Read, Grep, Edit, Write and MCP path arguments.
export function envToolBlock(name, ti, ctx, pathFields) {
  const mcp = name.startsWith("mcp__");
  const base = mcp ? ctx.root : ctx.cwd;
  const values = [...pathFields.map((f) => ti[f]), ...(Array.isArray(ti.paths) ? ti.paths : []), name === "Grep" && ti.glob];
  if (mcp) for (const [k, v] of Object.entries(ti)) if (PATH_KEY.test(k)) values.push(...(Array.isArray(v) ? v : [v]));
  for (const p of values) {
    if (typeof p !== "string" || !p) continue;
    if (namesEnv(p)) return p;
    if (!isGlob(p) && isEnvFile(realOf(path.resolve(base, p)))) return `${p} (a link to a .env file)`;
  }
  if (name !== "Grep") return null;
  const dir = path.resolve(base, typeof ti.path === "string" && ti.path ? ti.path : ".");
  let isDir = false;
  try { isDir = statSync(dir).isDirectory(); } catch { return null; }
  if (!isDir) return null;
  const seen = visibleEnvFiles(dir);
  if (!seen.length) return null;
  if (typeof ti.glob !== "string" || !ti.glob) return `${seen[0]} (searched by a folder search; give a glob that leaves .env files out, such as *.ts)`;
  const hit = seen.find((f) => globMatches(ti.glob, f));
  return hit ? `${hit} (matched by glob ${ti.glob})` : null;
}

// A Bash command that would let the agent pass for a person (pre-commit reads CLAUDECODE) or link to a .env file.
export function envBashBlock(command) {
  const clears = [/\bCLAUDECODE=/, /\bunset\b[^;&|\n]*\bCLAUDECODE\b/, /(^|\s)-u\s*CLAUDECODE\b/, /--unset[=\s]+CLAUDECODE\b/,
    /\benv(\s+-[^\s;&|]+)*\s+(-[a-zA-Z]*i[a-zA-Z]*|--ignore-environment|-)(\s|$)/, /\bexec(\s+-[^\s;&|]+)*\s+-[a-zA-Z]*c/];
  if (clears.some((re) => re.test(command))) return "removing or clearing CLAUDECODE is not allowed (the pre-commit hook tells the agent's commits apart by it)";
  for (const seg of command.split(/[;&|\n()]+/)) {
    const words = seg.trim().split(/\s+/).map((w) => w.replace(/^['"]|['"]$/g, ""));
    while (["sudo", "command", "builtin", "nohup", "time"].includes(words[0])) words.shift();
    if (words[0] === "ln" && words.slice(1).some((w) => !w.startsWith("-") && isEnvFile(w))) return "linking to a .env file is not allowed (secrets)";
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
