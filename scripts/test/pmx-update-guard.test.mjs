import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { test } from "node:test";
import { GUARD, commitAll, env, git, tmp, write } from "./pmx-update-helpers.mjs";

// pmx-update-followups (T-035): ways around CLAUDECODE, and git in the update's staging worktree.

function guard(root, command, cwd = root) {
  const input = { session_id: "s1", hook_event_name: "PreToolUse", cwd, tool_name: "Bash", tool_input: { command }, permission_mode: "default" };
  const r = spawnSync(process.execPath, [GUARD], { input: JSON.stringify(input), env: { ...env, CLAUDE_PROJECT_DIR: root }, encoding: "utf8" });
  return { blocked: r.status === 2, text: r.stderr };
}

test("guard-gaps: CLAUDECODE removed through a variable or inline code, and git that drops or moves the staging worktree's changes", () => {
  const root = path.join(tmp(), "shop");
  write(root, "workflow.config.json", JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: false, autoCommit: true, autoPush: false } }));
  write(root, "scripts/verify", "#!/bin/sh\n");
  write(root, "src/a.js", "1\n");
  git(root, "init", "-q", "-b", "main");
  commitAll(root, "init");
  const wt = `${root}-pmx-update-v1.2.0`, dev = `${root}-pmx-update-fix`;
  git(root, "worktree", "add", "-q", "-b", "chore/pmx-update-v1.2.0", wt);
  git(root, "worktree", "add", "-q", "-b", "feat/pmx-update-fix", dev);
  const name = path.basename(wt);

  const blocked = [
    "env -u ${K}CODE git commit -m x", "K=CLAUDECODE; env -u $K git commit -m x", 'env --unset="$X" git commit -m x', "env -u `echo X` git commit -m x",
    "export -n $X; git commit -m x", "declare +x $X; git commit -m x",
    `node -e 'delete process.env.CLAUDECODE; require("child_process").execSync("scripts/pmx-update --yes x")'`,
    `node --eval "process.env.CLAUDECODE = ''; run()"`, `node -e "delete process.env['CLAUDECODE']"`,
    `python3 -c "import os; os.environ.pop('CLAUDECODE'); os.system('git commit')"`, `python3 -c "import os; del os.environ['CLAUDECODE']"`, `python -c "import os; os.unsetenv('CLAUDECODE')"`,
    `perl -e 'delete $ENV{CLAUDECODE}; system("git commit")'`, `ruby -e 'ENV.delete("CLAUDECODE"); system("git commit")'`, `ruby -e 'ENV["CLAUDECODE"] = nil'`,
    `bash -c "node -e 'delete process.env.CLAUDECODE'"`,
    ...["stash", "stash push -m x", "stash pop", "checkout -- .", "checkout main", "switch main", "restore .", "restore --staged scripts", "reset --hard", "reset", "clean -fd", "rebase main", "read-tree HEAD",
      "rm src/a.js", "diff --output=/tmp/x", "fetch origin main:main", "fetch origin +main"].map((c) => `git -C ${wt} ${c}`),
    `cd ${wt} && git stash`, `cd ../${name} && git reset --hard`, `git -C ../${name} checkout -- .`, `git -C ${wt}/scripts checkout -- .`,
    `git worktree remove --force ${wt}`, `git worktree remove -f ../${name}`, `git worktree move ${wt} /tmp/elsewhere`,
  ];
  for (const cmd of blocked) assert.ok(guard(root, cmd).blocked, `blocked: ${cmd}`);

  const open = [
    "node -e 'console.log(process.env.CLAUDECODE)'", `node -e 'if (process.env.CLAUDECODE === "1") console.log("agent")'`, `python3 -c "import os; print(os.environ.get('CLAUDECODE'))"`,
    "echo 'delete process.env.CLAUDECODE'", "grep -rn 'delete process.env.CLAUDECODE' scripts", `git commit -m "guard: node -e 'delete process.env.CLAUDECODE' is blocked"`,
    "export PATH=$HOME/bin:$PATH", 'export "$k=$v"', "export $(grep -v '^#' .env.example | xargs)", "env FOO=$X node a.js", "env NODE_ENV=test npm test", "node -e 'delete process.env.FOO'",
    ...["status", "status --short", "diff", "diff --cached --stat", "log --oneline -5", "show HEAD", "stash list", "ls-files", "rev-parse HEAD", "branch --show-current", "add -A", "commit -m x", "fetch origin"].map((c) => `git -C ${wt} ${c}`),
    `cd ${wt} && git status && git diff`,
    "git checkout -b feat/x", "git stash list", "git stash", "git reset", "git restore src/a.js", "git worktree list", `git worktree remove ${wt}`,
    `git -C ${dev} checkout -b feat/y`, `git -C ${dev} stash`,
  ];
  for (const cmd of open) { const g = guard(root, cmd); assert.ok(!g.blocked, `not blocked: ${cmd} (${g.text})`); }
  assert.match(guard(root, `git -C ${wt} stash`).text, /a person/, "the refusal says who runs it");
});
