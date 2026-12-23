// Records what scripts really load while they run (protected-table, T-030): every module Node loads, in child processes
// too, and every script run through `#!/usr/bin/env bash`. It sees paths built at run time, which the source walk in
// codeowners.test.mjs cannot; it does not see branches the run did not take, so the walk stays.
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";
import { fakeBin, write } from "./verify-helpers.mjs";

// Removed when the test process ends. The real path: an entry .mjs called through a link (macOS /var) does nothing and
// exits 0 (T-056).
export const tmp = () => tempDir("pmx-loaded-");

// Copies the repository's files, those git does not track yet included and ignored ones (.env) not. Its own .git is not
// copied (recorder makes a new one). The task list and the features' criteria are replaced by one small task in progress and
// the package.json commands do nothing, so scripts/verify and the Stop hook have work to do in the copy but do not start
// the tests that called this. No pull requests in its settings: where CI judges, the Stop hook does not run verify.
export function copyRepo(repo) {
  const dir = tmp();
  const nothing = 'node -e "process.exit(0)"';
  const files = spawnSync("git", ["ls-files", "-z", "-co", "--exclude-standard"], { cwd: repo, encoding: "utf8" }).stdout.split("\0");
  const isFile = (f) => lstatSync(path.join(repo, f), { throwIfNoEntry: false })?.isFile(); // git lists a repository inside this one as a folder
  for (const f of files.filter((f) => f && !/^(TASKS\.md$|product\/features\/)/.test(f) && isFile(f))) {
    const to = path.join(dir, f);
    cpSync(path.join(repo, f), to, { recursive: true });
    // cpSync keeps the mode, and in the checkout autonomous work judges workflow.config.json is read-only (T-112).
    chmodSync(to, (lstatSync(to).mode & 0o777) | 0o200);
  }
  const config = JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8"));
  write(dir, "workflow.config.json", JSON.stringify({ ...config, git: { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false } }));
  write(dir, "TASKS.md", "# Tasks\n\n## Planned\n\n## In Progress\n\n- [ ] T-001 [scripts] demo -> feature: demo -> verify: x -> commit: fix: demo\n\n## Completed\n");
  write(dir, "product/features/demo/intent.md", "# demo\n");
  write(dir, "product/features/demo/acceptance.json", JSON.stringify({ feature: "demo", kind: "bug", items: [{ id: "demo", description: "demo", steps: ["run"], verify: nothing }] }));
  write(dir, "product/features/demo/progress.md", "- 2026-12-22 task: T-001\n- 2026-12-22 approved: acceptance (bug, 1 items) by kim\n");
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
  const PATH = fakeBin({ gh: "exit 1", claude: "exit 1", gitleaks: 'case "$1" in stdin) cat > /dev/null;; esac; echo "gitleaks stub $1"' });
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
