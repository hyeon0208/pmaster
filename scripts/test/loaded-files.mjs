// Records what scripts really load while they run (protected-table, T-030): every module Node loads, in child processes
// too, and every script run through `#!/usr/bin/env bash`. It sees paths built at run time, which the source walk in
// codeowners.test.mjs cannot; it does not see branches the run did not take, so the walk stays.
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fakeBin } from "./verify-helpers.mjs";

// The real path: an entry .mjs called through a link (macOS /var) does nothing and exits 0 (T-056).
export const tmp = () => realpathSync(mkdtempSync(path.join(tmpdir(), "pmx-loaded-")));

// Copies the repository's files, those git does not track yet included and ignored ones (.env) not. Its own .git is not
// copied (recorder makes a new one). The task list and the features' criteria stay out and the package.json commands do
// nothing, so scripts/verify in the copy does not start the tests that called this.
export function copyRepo(repo) {
  const dir = tmp();
  const files = spawnSync("git", ["ls-files", "-z", "-co", "--exclude-standard"], { cwd: repo, encoding: "utf8" }).stdout.split("\0");
  for (const f of files.filter((f) => f && !/^(TASKS\.md$|product\/features\/)/.test(f) && existsSync(path.join(repo, f)))) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    cpSync(path.join(repo, f), path.join(dir, f));
  }
  const nothing = 'node -e "process.exit(0)"';
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ private: true, scripts: { "test:scripts": nothing, "check:config": nothing, "check:docs": nothing } }));
  return dir;
}

// Makes dir a git repository of its own (branch feat, no remote) and returns run(command, input): runs a shell command
// there and gives { status, output, files }, files being those under dir it loaded or ran, relative to dir.
// gh, claude and gitleaks are stubs, HOME and the autonomous-work records are temporary.
export function recorder(dir) {
  const home = tmp();
  const log = path.join(home, "loaded.log");
  const hook = path.join(home, "record.mjs");
  writeFileSync(hook, `import { appendFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
registerHooks({
  load(url, context, next) {
    if (url.startsWith("file:")) appendFileSync(${JSON.stringify(log)}, fileURLToPath(url) + "\\n");
    return next(url, context);
  },
});
`);
  const bash = spawnSync("sh", ["-c", "command -v bash"], { encoding: "utf8" }).stdout.trim();
  const PATH = fakeBin({ gh: "exit 1", claude: "exit 1" });
  const shim = path.join(PATH.split(":")[0], "bash");
  writeFileSync(shim, `#!/bin/sh\nif [ -f "$1" ]; then printf '%s/%s\\n' "$(cd "$(dirname "$1")" && pwd -P)" "$(basename "$1")" >> '${log}'; fi\nexec '${bash}' "$@"\n`);
  chmodSync(shim, 0o755);
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(PMX_|CLAUDE|GIT_|GITHUB_|NODE_)/.test(k))),
    PATH, HOME: home, PMX_AUTO_HOME: path.join(home, "auto"), CLAUDE_PROJECT_DIR: dir, CI: "", GIT_CONFIG_GLOBAL: "/dev/null",
  };
  const exec = (command, extra, input) => spawnSync("sh", ["-c", command], { cwd: dir, env: { ...env, ...extra }, input, encoding: "utf8", timeout: 120_000 });
  const made = exec("git init -q -b main && git config user.email t@t && git config user.name t && git add -A && git commit -qm init && git switch -qc feat");
  if (made.status !== 0) throw new Error(`no repository in the copy: ${made.stderr}`);
  return (command, input = "") => {
    writeFileSync(log, "");
    const r = exec(command, { NODE_OPTIONS: `--import=${hook}` }, input);
    const files = new Set(readFileSync(log, "utf8").split("\n").filter((f) => f.startsWith(`${dir}/`)).map((f) => path.relative(dir, f)));
    return { status: r.status, output: r.stdout + r.stderr, files: [...files].sort() };
  };
}
