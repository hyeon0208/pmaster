// Temporary git repositories with fake projects for scripts/verify tests. No Gradle or npm install needed.
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.join(import.meta.dirname, "..", "..");

export function sh(cwd, cmd, env = {}) {
  return spawnSync("bash", ["-c", cmd], { cwd, encoding: "utf8", env: { ...process.env, ...env } });
}

export function write(dir, file, text) {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
}

// Stub tools on PATH (gitleaks passes, java exists) so results do not depend on this machine.
// Real node, npm and git stay reachable; terraform is never on this PATH.
export function fakeBin(stubs = {}) {
  const bin = mkdtempSync(path.join(tmpdir(), "pmx-verify-bin-"));
  for (const [name, body] of Object.entries({ gitleaks: "exit 0", java: "exit 0", ...stubs })) {
    writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`);
    chmodSync(path.join(bin, name), 0o755);
  }
  const nodeDir = path.dirname(process.execPath);
  return `${bin}:${nodeDir}:/usr/bin:/bin`;
}

const ok = 'node -e "process.exit(0)"';

// A repo on branch main with one commit, then switched to branch feat. Root package.json has passing scripts.
export function tempProject(files = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-verify-"));
  cpSync(path.join(repoRoot, "scripts"), path.join(dir, "scripts"), { recursive: true, filter: (p) => !p.includes(`${path.sep}test${path.sep}`) });
  write(dir, ".gitignore", ".pmaster/\nnode_modules/\n");
  write(dir, "package.json", JSON.stringify({ private: true, scripts: { "test:scripts": ok, "check:config": ok, "check:docs": ok } }));
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  sh(dir, "git init -q -b main && git config user.email t@t && git config user.name t && git add -A && git commit -qm init && git switch -qc feat");
  return dir;
}

export function commit(dir, files, message = "change") {
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  sh(dir, `git add -A && git commit -qm "${message}"`);
}

export function verify(dir, args = "", env = {}) {
  return sh(dir, `scripts/verify ${args}`, { PATH: fakeBin(), CI: "", GITHUB_ACTIONS: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "", ...env });
}

export function lastResult(dir, root = ".") {
  const base = path.join(dir, root, ".pmaster", "evidence");
  const feature = readdirSync(base)[0];
  const runs = readdirSync(path.join(base, feature)).sort();
  return JSON.parse(readFileSync(path.join(base, feature, runs.at(-1), "result.json"), "utf8"));
}

export const acceptance = (feature, items) => JSON.stringify({ feature, items }, null, 2);
export const item = (id, verify) => ({ id, description: `${id} works`, steps: [`run ${id}`], verify });
