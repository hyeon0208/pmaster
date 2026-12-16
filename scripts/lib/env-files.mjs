#!/usr/bin/env node
// .env files (adopt-followup): which paths are .env files, which ones the project commits on purpose
// (workflow.config.json committedEnvFiles), and the gitleaks config that lets only those through.
// CLI, used by .githooks/pre-commit and scripts/check-secrets:
//   env-files.mjs committed <root>         prints the listed files, one per line
//   env-files.mjs gitleaks-config <root>   prints a gitleaks config, or nothing when no file is listed
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ENV_FILE = /(^|\/)\.env(\.[^/]*)?$/i;
export const isEnvFile = (p) => ENV_FILE.test(p) && !/\.example$/i.test(p);

export function committedEnvFiles(root) {
  try {
    const list = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8")).committedEnvFiles;
    return Array.isArray(list) ? list.filter((f) => typeof f === "string" && isEnvFile(f) && !f.split("/").includes("..")) : [];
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
  const base = existsSync(own) ? readFileSync(own, "utf8") : "[extend]\nuseDefault = true\n";
  const paths = files.map((f) => `'''^${reEscape(f)}$'''`).join(", ");
  return `${base.replace(/\n*$/, "\n")}\n[[allowlists]]\ndescription = "committedEnvFiles in workflow.config.json"\npaths = [${paths}]\n`;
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
