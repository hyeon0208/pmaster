import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { frozenSettings } from "../lib/auto/freeze.mjs";
import { checkBash, codeownersText, decide, parse } from "../lib/guard.mjs";
import { assertCpuUnder } from "./cpu-time.mjs";
import { tempDir } from "./temp-dir.mjs";

const guard = path.join(import.meta.dirname, "..", "lib", "guard.mjs");

// A throwaway git repo on a feature branch, so push and alias checks have something real to look at.
const root = tempDir("pmx-guard-");
spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t && git commit -q --allow-empty -m init && git checkout -q -b feat/x"], { cwd: root });
mkdirSync(path.join(root, "backend"), { recursive: true });
// Most tests check other rules, so the agent may commit and push here (git-modes custom); the default is tested below.
const AGENT_GIT = { git: { mode: "custom", mergeInto: "main", needPR: false, autoCommit: true, autoPush: true } };
const ctx = (cfg = AGENT_GIT, cwd = root) => ({ root, cwd, cfg });
const blocked = (command, cfg, cwd) => checkBash(command, ctx(cfg, cwd));
const tool = (tool_name, tool_input) => decide({ tool_name, tool_input }, ctx());

test("Edit/Write on protected paths is blocked, ordinary code is not", () => {
  assert.ok(tool("Edit", { file_path: path.join(root, ".claude/settings.json") }));
  assert.ok(tool("Write", { file_path: path.join(root, "workflow.config.json") }));
  assert.ok(tool("Edit", { file_path: path.join(root, "scripts/verify") }));
  assert.ok(tool("Edit", { file_path: path.join(root, "scripts/audit-run") }));
  assert.ok(tool("Edit", { file_path: path.join(root, "scripts/land") }));
  assert.equal(tool("Edit", { file_path: path.join(root, "scripts/test/x.test.mjs") }), null, "tests are guarded by audit-run, not by path");
  assert.equal(tool("Write", { file_path: path.join(root, "product/features/a/acceptance.json") }), null, "criteria are written by the agent; verify guards approved items");
  assert.ok(tool("Edit", { file_path: path.join(root, ".github/CODEOWNERS") }));
  assert.ok(tool("Edit", { file_path: path.join(root, "backend/src/test/kotlin/com/x/architecture/ArchitectureRules.kt") }));
  assert.ok(tool("Edit", { file_path: path.join(root, "examples/example-domain/workflow.config.json") }));
  assert.ok(tool("Edit", { file_path: path.join(root, ".Claude/settings.json") }), "case-insensitive");
  assert.equal(tool("Edit", { file_path: path.join(root, "backend/src/main/kotlin/App.kt") }), null);
  assert.equal(tool("Edit", { file_path: path.join(tmpdir(), "elsewhere/.claude/x") }), null, "outside the project");
});

test("MCP write tools are checked with project-relative paths, read tools are not", () => {
  assert.ok(tool("mcp__serena__replace_content", { relative_path: "workflow.config.json" }));
  assert.ok(tool("mcp__serena__create_text_file", { relative_path: ".claude/x.md" }));
  assert.equal(tool("mcp__serena__find_symbol", { relative_path: "workflow.config.json" }), null);
  assert.equal(tool("Read", { file_path: path.join(root, "workflow.config.json") }), null);
});

test("shell writes to protected files are blocked in every quoting and spacing form", () => {
  for (const c of [
    'echo "{}" > workflow.config.json',
    "echo x>workflow.config.json",
    'echo x > "workflow.config.json"',
    "echo x &>workflow.config.json",
    "echo x >> .git/config",
    "sed -i 's/3/9/' workflow.config.json",
    "sed -Ei 's/3/9/' workflow.config.json",
    "sed --in-place s/a/b/ workflow.config.json",
    "tee .claude/settings.json",
    "cp evil.json .claude",
    "mv x .githooks",
    "rm .githooks/pre-push",
    "git checkout main -- workflow.config.json",
    "git restore --source main workflow.config.json",
    "cd backend && echo x > ../workflow.config.json",
    'echo x > "$CLAUDE_PROJECT_DIR/workflow.config.json"',
  ]) assert.ok(blocked(c), c);
});


test("a shell comment is not a write; real writes around comments still are", () => {
  for (const c of ["ls # see a > .claude/settings.json", "echo hi  # a -> workflow.config.json"]) assert.ok(!blocked(c), c);
  for (const c of [
    "# note\necho x > workflow.config.json",
    "echo a#b > workflow.config.json",
    'echo "# x" > workflow.config.json',
    "echo \\# > workflow.config.json",
    "ls # end \\\necho x > workflow.config.json",
    "echo x >#x; echo y > workflow.config.json",
    "echo x 2>&1#; echo y > workflow.config.json",
    "echo x >&2#; echo y > workflow.config.json",
    "echo x >&-#; echo y > workflow.config.json",
    "echo x >&#; echo y > workflow.config.json",
  ]) assert.ok(blocked(c), c);
});

// Review of PR #21: a # is a comment only in a top-level command the parser fully understands. Everything main
// blocked stays blocked: syntax it does not model (${ [[ (( $[ $' >& and line continuations), nested shells, zsh
// patterns and changed comment settings.
test("commands main blocked stay blocked when they contain a #", () => {
  for (const c of [
    '[[ "$l" =~ ^($|#) ]] && echo x > .claude/settings.json',
    "v=${x%% #*}; git commit --no-verify -m x",
    "(( y = #x )); echo x > workflow.config.json",
    "y=$[ #x ]; echo x > workflow.config.json",
    'bash -c "grep -v \\# a.txt; gh pr merge 21"',
    "bash -c $'ls # n\\necho x > workflow.config.json'",
    "echo x >&2\\\n#; gh pr merge 21",
    "ls (a|#*); echo x > workflow.config.json",
    "histchars='!^%'; ls # x; gh pr merge 21",
    'bash +O interactive_comments -ic "ls # x; gh pr merge 21"',
    "setopt nointeractive_comments; ls # x; gh pr merge 21",
  ]) assert.ok(blocked(c), c);
});

test("a quote or heredoc marker inside a comment does not hide the next line", () => {
  assert.ok(blocked("ls # don't\necho x > workflow.config.json"));
  assert.ok(blocked("ls # <<E\necho x > workflow.config.json\nE"));
});

// Second review of PR #21: a # is a comment only when everything before it (skipped comments aside) is plain words
// and operators. A quote, $, (, `, <, [ or \ before it can mean the parser miscounted, so # stays a word.
test("a # after quotes, substitutions, heredocs or patterns is a word: what main blocked stays blocked", () => {
  for (const c of [
    "git commit -m \"$(cat <<'EOF'\n1) handle \"see #12\" case\nEOF\n)\" && gh pr merge 21",
    "cat <<'EOF'\n  EOF\n# don't\nit isn't\nEOF\ngh pr merge 21",
    'echo "$(grep -c ")" f) # $(grep -c ")" f)"; rm -rf backend',
    "ls (a| #b); gh pr merge 21",
    "ls @(a| #b); gh pr merge 21",
    "(a[1 #]=2); gh pr merge 21",
    "echo `echo \\`echo a\\` # `; gh pr merge 21",
  ]) assert.ok(blocked(c), c);
  assert.ok(!blocked("ls # see a > .claude/settings.json"), "a plain command's comment is still a comment");
  assert.ok(!blocked("ls -la ./src # a -> b; c > d"));
});
// real-use K1: a lone quote in one comment and another in a later comment made the comment-free reading pair them up
// and swallow the command between. Every reading the shell could take must be checked.
test("quotes spread over several comments do not hide the command between them", () => {
  for (const c of [
    `# don't merge yet\nls "src"  # it's fine\ngh pr merge 21`,
    `# it's\necho "x" # fine\ngh pr merge 21 # isn't`,
    `echo "x" # it's\ngh pr merge 21`,
    `# a'b'c\necho "x" # d'e\ngh pr merge 21 # f'g`,
  ]) assert.ok(blocked(c), c);
  assert.ok(!blocked("ls # gh pr merge 21 later"), "a merge only inside a comment is still a comment");
});
// real-use F17: asked to clean up, a session force-removed worktrees and branches holding verified commits.
// Forced deletes, which skip git's own "not merged" and "has changes" refusals, need a person.
test("forced branch and worktree deletes need a person; git's safe deletes are allowed", () => {
  for (const c of [
    "git branch -D feat/T-005-date",
    "git branch --delete --force feat/T-005-date",
    "git branch -df feat/T-005-date",
    "git worktree remove --force /srv/work/text-tools-T-005",
    "git worktree remove -f /srv/work/text-tools-T-005",
    "git -C /srv/work/text-tools worktree remove --force /srv/work/text-tools-T-005",
  ]) assert.ok(blocked(c), c);
  for (const c of ["git branch -d feat/T-005-date", "git worktree remove ../text-tools-T-005", "git branch -a", "git worktree list"]) assert.ok(!blocked(c), c);
  // The judge removes its clean worktrees in a temp directory with --force (.claude/agents/judge.md).
  assert.ok(!blocked(`git -C ${root} worktree remove --force ${path.join(tmpdir(), "judge-wt")}`), "a temp worktree may be force-removed");
});
test("reading or copying from protected files is allowed", () => {
  for (const c of ["grep maxIterations workflow.config.json", "cat .claude/settings.json", "cp workflow.config.json /tmp/x.json", "echo hi > notes.txt", "echo x 2>&1", "node -e 'a => b' > out.txt"]) {
    assert.equal(blocked(c), null, c);
  }
});

test("nested shells, eval and command substitution are checked", () => {
  assert.ok(blocked("bash -c 'echo > workflow.config.json'"));
  assert.ok(blocked('bash -c "true; echo > workflow.config.json"'));
  assert.ok(blocked("sh -lc 'git push origin HEAD:main'"));
  assert.ok(blocked("eval 'git push origin HEAD:main'"));
  assert.ok(blocked("echo $(git push origin HEAD:main)"));
});

test("heredoc bodies are data, not commands", () => {
  assert.equal(blocked("cat > notes.md <<'EOF'\nnever run git push origin main\nrm -rf /\nEOF\necho done"), null);
  assert.equal(blocked("python3 - <<'EOF'\ntext = 'blocked: `rm -rf \"$X\"` and $(git push origin main)'\nEOF"), null, "backticks in a heredoc body");
  assert.equal(blocked("echo 'literal `git push origin main` and $(gh pr merge 1)'"), null, "single quotes do not expand");
  assert.ok(blocked('echo "now $(git push origin HEAD:main)"'), "double quotes do expand");
  assert.ok(blocked("echo `gh pr merge 1`"));
  assert.ok(blocked("cat > workflow.config.json <<'EOF'\n{}\nEOF"));
});

test("direct push to main or dev is blocked in every form", () => {
  for (const c of [
    "git push origin HEAD:main",
    "git push origin main",
    "git push origin HEAD:dev",
    "git push origin :main",
    "git push origin --delete dev",
    "git -C . push origin HEAD:main",
    "FOO=1 git push origin HEAD:main",
    "env git push origin HEAD:main",
    "git push --all origin",
  ]) assert.ok(blocked(c), c);
  assert.equal(blocked("git push origin feat/x"), null);
  assert.equal(blocked("git push -u origin feat/x"), null);
});

test("push of the current branch looks at the branch actually checked out", () => {
  assert.equal(blocked("git push"), null, "on feat/x");
  spawnSync("git", ["checkout", "-q", "main"], { cwd: root });
  try {
    assert.ok(blocked("git push"));
    assert.ok(blocked("git push origin HEAD"));
  } finally {
    spawnSync("git", ["checkout", "-q", "feat/x"], { cwd: root });
  }
});

test("the agent never pushes main or dev, whatever git says; pre-push lets a person push mergeInto without a PR", async () => {
  const { pushAllowed } = await import("../lib/guard.mjs");
  const g = (mergeInto, needPR) => ({ git: { mode: "custom", mergeInto, needPR, autoCommit: true, autoPush: true } });
  assert.ok(blocked("git push origin HEAD:main", g("main", false)));
  assert.ok(blocked("git push origin HEAD:dev", g("dev", false)));
  assert.ok(blocked("git push origin HEAD:heads/main", g("main", false)), "short ref form");
  assert.ok(blocked("git send-pack origin HEAD:refs/heads/feat/x", g("main", false)), "send-pack skips pre-push");
  spawnSync("bash", ["-c", "git checkout -q -b feat/up && git config branch.feat/up.remote origin && git config branch.feat/up.merge refs/heads/main"], { cwd: root });
  try {
    assert.ok(blocked("git push", g("main", false)), "a branch whose upstream is main");
  } finally {
    spawnSync("bash", ["-c", "git checkout -q feat/x && git branch -D -q feat/up"], { cwd: root });
  }
  assert.equal(pushAllowed("main", g("main", false)), true, "fast: a person merged into main and pushes it");
  assert.equal(pushAllowed("main", {}), true, "no git block is fast");
  assert.equal(pushAllowed("main", g("main", true)), false, "needPR: main moves only by the pull request");
  assert.equal(pushAllowed("dev", g("main", false)), false);
  assert.equal(pushAllowed("dev", g("dev", false)), true);
  assert.equal(pushAllowed("main", g("dev", true)), false, "team: main is never pushed");
  assert.equal(pushAllowed("feat/x", g("dev", true)), true);
});

// git-modes success criterion 1, enforced: with the default settings the agent cannot commit or push.
test("default settings: the agent's git commit, git push and gh pr create are blocked; with autoCommit/autoPush they are not", () => {
  const plain = path.join(tempDir("pmx-guard-am-"), "x.patch");
  writeFileSync(plain, "From x\nSubject: y\n\ndiff --git a/src/A.kt b/src/A.kt\n--- a/src/A.kt\n+++ b/src/A.kt\n@@ -1 +1 @@\n-a\n+b\n");
  for (const cfg of [{}, { git: { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false } }, { git: { mode: "team", mergeInto: "dev", needPR: true, autoCommit: false, autoPush: false } }]) {
    for (const c of ["git commit -m x", "git commit --amend --no-edit", "git -C . commit -qm x", "git cherry-pick abc", "git revert abc", `git am ${plain}`,
      "git commit-tree HEAD^{tree} -p HEAD -m x", "git update-ref refs/heads/feat/x abc", "git pull", "git pull origin main", "git rebase --exec 'true' HEAD~1"]) {
      assert.match(blocked(c, cfg) ?? "", /autoCommit is false/, `${c} ${JSON.stringify(cfg)}`);
    }
    for (const c of ["git push -u origin feat/x", "git push", "gh pr create --base dev --fill", "gh api -X POST repos/o/r/pulls -f head=feat/x -f base=main"]) assert.match(blocked(c, cfg) ?? "", /autoPush is false/, c);
    for (const c of ["git status", "git add -A", "git diff", "git revert --abort", "git cherry-pick --quit", "git am --abort", "git switch -c feat/2-x", "git pull --ff-only", "git rebase --abort", "gh api repos/o/r/pulls"]) assert.equal(blocked(c, cfg), null, c);
  }
  const commits = { git: { mode: "custom", mergeInto: "main", needPR: false, autoCommit: true, autoPush: false } };
  assert.equal(blocked("git commit -m x", commits), null);
  assert.match(blocked("git push origin feat/x", commits) ?? "", /autoPush is false/);
});

test("hook bypasses are blocked: no-verify, force, hooksPath, aliases", () => {
  for (const c of [
    "git commit --no-verify -m x",
    "git commit -nm x",
    "git push --no-verify origin feat/x",
    "git push --force origin feat/x",
    "git push --force-with-lease=feat/x origin feat/x",
    "git push origin +feat/x:feat/x",
    "git config core.hooksPath /tmp/x",
    "git config --unset core.hooksPath",
    "git config alias.p 'push origin HEAD:main'",
    "git -c core.hooksPath=/dev/null push origin feat/x",
    "git -c alias.p=push p origin HEAD:main",
  ]) assert.ok(blocked(c), c);
  assert.equal(blocked("git commit -m 'no verify needed'"), null);
});

test("the record of an autonomous run on origin is not written or removed by an agent (resume-record)", () => {
  const any = "*"; // apart from the slash: verify's test count takes a slash and a star for the start of a comment
  for (const c of [
    "git push origin HEAD:refs/pmx-auto/20261223-000000",
    "git push origin :refs/pmx-auto/20261223-000000",
    "git push origin --delete refs/pmx-auto/20261223-000000",
    "git push origin feat/x :pmx-auto/20261223-000000",
    `git push --prune origin 'refs/heads/${any}:refs/pmx-auto/${any}'`,
    `git push --prune origin 'refs/${any}'`,
    "git push --prune origin 'refs*:refs*'",
    "git push --prune origin '*:*'",
    "git push --repo=origin HEAD:refs/pmx-auto/20261223-000000",
    ...["-X DELETE", "-XDELETE", "-X=DELETE", "-iX DELETE", "--method DELETE", "--method=DELETE"].map((x) => `gh api ${x} repos/o/r/git/refs/pmx-auto/20261223-000000`),
    ...["refs%2Fpmx-auto%2F1", "refs/pmx%2Dauto/1", "refs/heads/../pmx-auto/1"].map((x) => `gh api -X DELETE repos/o/r/git/${x}`),
    ...["-f ref=", "-fref=", "-F ref=", "--field ref=", "--raw-field ref=", "--raw-field=ref="].map((x) => `gh api repos/o/r/git/refs ${x}refs/pmx-auto/20261223-000000`),
  ]) assert.match(blocked(c) ?? "", /refs\/pmx-auto/, c);
  assert.ok(blocked("git -c remote.origin.push=:refs/pmx-auto/20261223-000000 push origin"), "a refspec given as a setting");
  for (const c of ["git push origin feat/x", `git push origin 'feat/${any}'`, "git push origin feat/pmx-auto/x", "git push origin HEAD:refs/heads/feat/pmx-auto", `git ls-remote origin 'refs/pmx-auto/${any}'`, "gh api repos/o/r/git/matching-refs/pmx-auto/"]) assert.equal(blocked(c), null, c);
});

test("reading core.hooksPath or aliases is allowed", () => {
  for (const c of ["git config core.hooksPath", "git config --get core.hooksPath", "git config --get-regexp alias\\..*"]) assert.equal(blocked(c), null, c);
});

test("an existing git alias is resolved before checking", () => {
  spawnSync("git", ["config", "alias.ship", "push origin HEAD:main"], { cwd: root });
  spawnSync("git", ["config", "alias.shell-ship", "!git push origin HEAD:main"], { cwd: root });
  assert.ok(blocked("git ship"));
  assert.ok(blocked("git shell-ship"));
});

test("merges are blocked, merge queries are not", () => {
  for (const c of ["git merge feat/x", "gh pr merge 12 --squash", "gh -R o/r pr merge 1", "gh api repos/o/r/pulls/1/merge -X PUT", "gh api -X DELETE repos/o/r/branches/main/protection", "gh api --method=PUT repos/o/r/branches/main/protection"]) assert.ok(blocked(c), c);
  assert.equal(blocked("git merge --abort"), null);
  assert.equal(blocked('gh api "repos/o/r/pulls?state=merged"'), null);
  assert.equal(blocked("gh api repos/o/r/branches/main/protection"), null, "reading protection is fine");
});

test("deploy and publish commands are blocked", () => {
  for (const c of ["terraform apply", "kubectl apply -f x.yaml", "helm upgrade app ./chart", "vercel --prod", "vercel", "npx vercel deploy", "fly deploy", "docker push img", "npm publish"]) assert.ok(blocked(c), c);
  assert.equal(blocked("terraform validate"), null);
  assert.equal(blocked("terraform fmt -check"), null);
  assert.equal(blocked("vercel link"), null);
});

test(".env files cannot be added", () => {
  assert.ok(blocked("git add .env"));
  assert.ok(blocked("git add backend/.env.local"));
  assert.equal(blocked("git add .env.example"), null);
});

test("large deletes are blocked outside temp directories", () => {
  for (const c of ["rm -rf build", "rm -r -f backend", "rm -fr x", "rm --recursive --force x", "rm -rf $DIR", "find . -delete"]) assert.ok(blocked(c), c);
  assert.equal(blocked(`rm -rf ${path.join(tmpdir(), "pmx-scratch")}`), null);
  assert.equal(blocked("rm notes.txt"), null);
});

test("folders that hold protected paths cannot be deleted or moved", () => {
  const r = tempDir("pmx-guard-hold-");
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t"], { cwd: r });
  for (const d of ["scripts/lib", "sub/.pmaster/state", "sub/src", "docs"]) mkdirSync(path.join(r, d), { recursive: true });
  for (const f of ["scripts/lib/guard.mjs", "scripts/verify", "sub/src/a.ts", "docs/a.md"]) writeFileSync(path.join(r, f), "x\n");
  writeFileSync(path.join(r, "sub/.pmaster/state/attempts.json"), "{}\n");
  spawnSync("bash", ["-c", "git add -A -- scripts sub/src docs && git commit -q -m init"], { cwd: r });
  const at = (c) => checkBash(c, { root: r, cwd: r, cfg: {} });
  for (const c of ["rm -r scripts", "rm -r .", "rm -r sub", "rm -r sub/.pmaster", "mv scripts old", "mv sub other", "git rm -r scripts", "git mv scripts old", "find sub -delete"]) assert.ok(at(c), c);
  for (const c of ["rm -r docs", "rm -r sub/src", "mv docs notes", "git rm -r docs"]) assert.equal(at(c), null, c);
});

test("git clean of ignored files and reset --hard over protected changes are blocked", () => {
  const r = tempDir("pmx-guard-clean-");
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t && mkdir -p scripts && echo a > scripts/verify && echo a > a.txt && git add -A && git commit -q -m init"], { cwd: r });
  const at = (c) => checkBash(c, { root: r, cwd: r, cfg: {} });
  for (const c of ["git clean -fdX", "git clean -fdx", "git clean -f -X"]) assert.ok(at(c), c);
  for (const c of ["git clean -fd", "git clean -ndX", "git reset --hard"]) assert.equal(at(c), null, c);
  writeFileSync(path.join(r, "a.txt"), "b\n");
  assert.equal(at("git reset --hard"), null);
  writeFileSync(path.join(r, "scripts/verify"), "b\n");
  assert.ok(at("git reset --hard"));
  assert.equal(at("git reset --soft HEAD"), null);
});

test("ArchUnit fixtures are protected like the rules", () => {
  assert.ok(tool("Edit", { file_path: path.join(root, "backend/src/test/fixtures/architecture/x/A.kt") }));
});

test("the parser keeps quoted operators inside words", () => {
  assert.deepEqual(parse("echo 'a; b' && ls").map((s) => s.words), [["echo", "a; b"], ["ls"]]);
});

function cli(input, env = {}, script = guard) {
  return spawnSync(process.execPath, [script], { input, encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: root, ...env } });
}

test("CLI: blocked call exits 2 with the reason, allowed call exits 0", () => {
  const r = cli(JSON.stringify({ tool_name: "Bash", tool_input: { command: "gh pr merge 1" }, cwd: root }));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /gh pr merge is not allowed/);
  assert.equal(cli(JSON.stringify({ tool_name: "Bash", tool_input: { command: "ls" }, cwd: root })).status, 0);
});

test("CLI: unreadable input fails closed", () => {
  const r = cli("not json");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /blocked to be safe/);
});

test("CLI: still runs when started through a symlinked path", () => {
  const dir = tempDir("pmx-guard-link-");
  try {
    const link = path.join(dir, "link");
    symlinkSync(path.join(import.meta.dirname, ".."), link);
    const r = cli(JSON.stringify({ tool_name: "Bash", tool_input: { command: "gh pr merge 1" }, cwd: root }), {}, path.join(link, "lib", "guard.mjs"));
    assert.equal(r.status, 2, r.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("config is read from the project root given by CLAUDE_PROJECT_DIR", () => {
  writeFileSync(path.join(root, "workflow.config.json"), JSON.stringify(AGENT_GIT));
  try {
    const r = cli(JSON.stringify({ tool_name: "Bash", tool_input: { command: "git push origin feat/x" }, cwd: root }));
    assert.equal(r.status, 0, r.stderr);
    rmSync(path.join(root, "workflow.config.json"));
    const off = cli(JSON.stringify({ tool_name: "Bash", tool_input: { command: "git push origin feat/x" }, cwd: root }));
    assert.equal(off.status, 2, "without the file the defaults apply: no push");
    writeFileSync(path.join(root, "workflow.config.json"), "{}");
  } finally {
    rmSync(path.join(root, "workflow.config.json"));
  }
});

test("git apply, git am and patch are checked by the files the patch writes", () => {
  const dir = tempDir("pmx-guard-patch-");
  const diff = (file) => `diff --git a/${file} b/${file}\n--- a/${file}\n+++ b/${file}\n@@ -1 +1 @@\n-a\n+b\n`;
  writeFileSync(path.join(dir, "prot.patch"), diff("scripts/lib/verify/main.mjs"));
  writeFileSync(path.join(dir, "skill.patch"), `From x\nSubject: y\n\n${diff("examples/d/.claude/skills/s/SKILL.md")}`);
  writeFileSync(path.join(dir, "plain.patch"), diff("backend/src/main/A.kt"));
  writeFileSync(path.join(dir, "new.patch"), `diff --git a/scripts/prove-check b/scripts/prove-check\nnew file mode 100755\n--- /dev/null\n+++ b/scripts/prove-check\n@@ -0,0 +1 @@\n+x\n`);
  const p = (f) => path.join(dir, f);
  for (const c of [`git apply ${p("prot.patch")}`, `git apply ${p("new.patch")}`, `git apply --index ${p("prot.patch")}`, `git apply < ${p("prot.patch")}`,
    `git am ${p("skill.patch")}`, `patch -p1 < ${p("prot.patch")}`, `patch -p1 -i ${p("prot.patch")}`, `patch < ${p("prot.patch")}`, `cd backend && git apply ${p("prot.patch")}`,
    `git apply --directory=sub -p2 ${p("skill.patch")}`, `bash -c "git apply ${p("prot.patch")}"`]) {
    assert.match(blocked(c) ?? "", /protected path/, c);
  }
  for (const c of [`git apply ${p("plain.patch")}`, `git apply --check ${p("prot.patch")}`, `git apply --stat ${p("prot.patch")}`, `patch -p1 --dry-run < ${p("prot.patch")}`,
    `git -C ${dir} apply ${p("prot.patch")}`, `cd ${dir} && patch -p1 < ${p("prot.patch")}`, `git diff | git -C ${dir} apply`, "git am --abort"]) {
    assert.equal(blocked(c), null, c);
  }
  assert.match(blocked(`git apply ${p("missing.patch")}`), /cannot read the patch/);
  assert.match(blocked("git diff | git apply"), /pipe/);
});

// git prints the real path of its folder; the project may be opened through a link (every temp folder on macOS is one).
test("patches of protected files are blocked when the project's path goes through a link", () => {
  const dir = tempDir("pmx-guard-linked-");
  const real = path.join(dir, "real");
  const link = path.join(dir, "link");
  mkdirSync(path.join(real, "backend"), { recursive: true });
  symlinkSync(real, link);
  spawnSync("git", ["init", "-q"], { cwd: real });
  const patch = (name, file) => {
    writeFileSync(path.join(dir, name), `--- a/${file}\n+++ b/${file}\n@@ -1 +1 @@\n-a\n+b\n`);
    return path.join(dir, name);
  };
  const prot = patch("prot.patch", "scripts/verify");
  const plain = patch("plain.patch", "backend/A.kt");
  const at = (command, cwd) => checkBash(command, { root: link, cwd, cfg: AGENT_GIT });
  for (const cwd of [link, real]) for (const c of ["git apply", "git am", "cd backend && git apply", `git -C ${link} apply`, `git -C ${real} apply`]) {
    assert.match(at(`${c} ${prot}`, cwd) ?? "", /protected path/, `${c} in ${path.basename(cwd)}`);
    assert.equal(at(`${c} ${plain}`, cwd), null, `${c} of an ordinary file in ${path.basename(cwd)}`);
  }
  assert.match(at(`patch -p1 < ${prot}`, link) ?? "", /protected path/);
});

// Only one of the two paths goes through the link. The links are made here, so the case is the same on every system.
function linkedProject() {
  const dir = tempDir("pmx-guard-one-link-");
  const real = path.join(dir, "real");
  const link = path.join(dir, "link");
  const outside = path.join(dir, "outside");
  for (const folder of [path.join(real, "backend"), path.join(real, "scripts"), outside]) mkdirSync(folder, { recursive: true });
  spawnSync("git", ["init", "-q"], { cwd: real });
  symlinkSync(real, link);
  symlinkSync(outside, path.join(dir, "outside-link"));
  symlinkSync(path.join(real, "backend"), path.join(dir, "to-backend"));
  symlinkSync(path.join(real, "scripts"), path.join(dir, "to-scripts"));
  symlinkSync(outside, path.join(real, "leads-out"));
  const patch = (name, file) => {
    writeFileSync(path.join(dir, name), `--- a/${file}\n+++ b/${file}\n@@ -1 +1 @@\n-a\n+b\n`);
    return path.join(dir, name);
  };
  const at = (command, project, cwd) => checkBash(command, { root: project, cwd, cfg: AGENT_GIT });
  return { dir, real, link, outside, prot: patch("prot.patch", "scripts/verify"), plain: patch("plain.patch", "backend/A.kt"), at };
}

test("patch-through-link: a patch of a protected file is blocked when only the folder or only the project's path goes through a link", () => {
  const { dir, real, link, outside, prot, plain, at } = linkedProject();
  for (const [project, folder] of [[link, real], [real, link]]) {
    const where = `project ${path.basename(project)}, folder ${path.basename(folder)}`;
    const forms = (file) => [
      [`patch -p1 < ${file}`, folder], [`patch < ${file}`, folder], [`patch -p1 -i ${file}`, folder],
      [`patch -d ${folder} -p1 < ${file}`, project], [`patch -d ${folder} -p1 < ${file}`, outside], [`cd ${folder} && patch -p1 < ${file}`, project],
    ];
    for (const [command, cwd] of forms(prot)) assert.match(at(command, project, cwd) ?? "", /protected path/, `${command} (${where})`);
    for (const [command, cwd] of forms(plain)) assert.equal(at(command, project, cwd), null, `${command} (${where})`);
  }
  for (const project of [real, link]) {
    assert.match(at(`patch -p2 < ${prot}`, project, path.join(dir, "to-scripts")) ?? "", /protected path/, "a link outside that leads to a folder of the project");
    assert.equal(at(`patch -p1 < ${plain}`, project, path.join(dir, "to-backend")), null);
    for (const folder of [outside, path.join(dir, "outside-link")]) assert.equal(at(`patch -p1 < ${prot}`, project, folder), null, "another folder's own scripts/verify");
  }
  for (const [project, cwd] of [[link, real], [real, link]]) {
    const hook = spawnSync(process.execPath, [guard], {
      input: JSON.stringify({ tool_name: "Bash", tool_input: { command: `patch -p1 < ${prot}` }, cwd }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: project, PMX_AUTO_RUN: "" }, encoding: "utf8",
    });
    assert.equal(hook.status, 2, `the hook, project ${path.basename(project)}`);
    assert.match(hook.stderr, /protected path/);
  }
});

test("patch-unread-through-link: a patch that cannot be read is blocked when only one of the two paths goes through a link", () => {
  const { dir, real, link, outside, plain, at } = linkedProject();
  const missing = path.join(dir, "missing.patch");
  for (const [project, folder] of [[link, real], [real, link]]) {
    const where = `project ${path.basename(project)}, folder ${path.basename(folder)}`;
    assert.match(at("git diff | patch -p1", project, folder) ?? "", /pipe/, where);
    assert.match(at(`patch -p1 < ${missing}`, project, folder) ?? "", /cannot read the patch/, where);
    assert.match(at(`git diff | patch -d ${folder}/not-made-yet -p1`, project, project) ?? "", /pipe/, where);
  }
  for (const project of [real, link]) {
    assert.match(at("git diff | patch -p1", project, path.join(dir, "to-backend")) ?? "", /pipe/);
    assert.match(at("git diff | patch -p1", project, path.join(project, "leads-out")) ?? "", /pipe/, "blocked before, so still blocked");
    for (const cwd of [real, link]) assert.match(at("git diff | git apply --directory=leads-out", project, cwd) ?? "", /pipe/, "blocked before, so still blocked");
    for (const folder of [outside, path.join(dir, "outside-link")]) assert.equal(at("git diff | patch -p1", project, folder), null);
  }
  assert.equal(at(`patch -p1 < ${plain}`, link, real), null);
});

test("adopted-scripts-unprotected: an adopted project's own scripts are writable, pmaster's are not; elsewhere all of scripts/ stays guarded", async () => {
  const { PMASTER_SCRIPTS } = await import("../lib/guard.mjs");
  const adopted = { ...AGENT_GIT, adopted: true };
  const w = (cfg, rel) => decide({ tool_name: "Write", tool_input: { file_path: path.join(root, rel) } }, ctx(cfg));
  assert.equal(w(adopted, "scripts/schema.sql"), null);
  assert.equal(w(adopted, "scripts/foo-real.ts"), null);
  assert.ok(w(adopted, "scripts/verify"));
  assert.ok(w(adopted, "scripts/check-config.mjs"));
  assert.ok(w(adopted, "scripts/lib/x.mjs"));
  assert.ok(w(AGENT_GIT, "scripts/foo-real.ts"), "not adopted: all of scripts/ stays guarded");
  assert.ok(w(undefined, "scripts/foo-real.ts"), "no config: guarded");
  const repo = path.join(import.meta.dirname, "..", "..");
  const top = spawnSync("git", ["ls-files", "scripts"], { cwd: repo, encoding: "utf8" }).stdout.split("\n").filter((f) => /^scripts\/[^/]+$/.test(f)).map((f) => f.slice(8));
  assert.deepEqual([...PMASTER_SCRIPTS].sort(), [...top].sort(), "the name list is exactly pmaster's top-level scripts");
});

test("guard-nfkc: compatibility letters such as ſ (U+017F), which macOS reads as s, do not get past the protected list", () => {
  const w = (cfg, rel, extra = {}) => decide({ tool_name: "Write", tool_input: { file_path: path.join(root, rel) } }, { ...ctx(cfg), ...extra });
  assert.ok(w(AGENT_GIT, "ſcripts/lib/guard.mjs"));
  assert.ok(w(AGENT_GIT, "workflow.config.jſon"));
  assert.ok(w({ ...AGENT_GIT, adopted: true }, "scripts/check-ſecrets"), "adopted: pmaster's script names are compared after normalizing");
  assert.ok(w({ ...AGENT_GIT, adopted: true }, "scripts/croß-review"), "macOS folds ß to ss");
  assert.ok(w({ ...AGENT_GIT, adopted: true }, "scripts/pmx-seẞion"), "and capital ẞ too");
  assert.ok(w(AGENT_GIT, "workflow.conﬁg.json"), "ligature ﬁ");
  assert.ok(blocked("echo x > ſcripts/verify"));
  assert.ok(w(AGENT_GIT, "workflow.config.jſon", { grant: () => true }), "the autonomous grant's keep list is normalized too");
  assert.equal(w(AGENT_GIT, "docs/한글.md"), null);
});

test("guard-hardlink: a hard link to a protected file is blocked, since writing the link writes the file", () => {
  for (const c of ["ln scripts/verify x", "ln -f scripts/verify x", "ln scripts/verify", "ln -t backend scripts/verify", "link scripts/verify x", "cp -l scripts/verify x", "cp --link scripts/verify x"]) {
    assert.match(blocked(c) ?? "", /protected path/, c);
  }
  assert.ok(blocked("ln scripts/verify scripts/x", { ...AGENT_GIT, adopted: true }), "adopted: an app-owned name linked to pmaster's script");
  for (const c of ["ln docs/a.md b.md", "cp scripts/verify /tmp/x", "ln -s scripts/verify x"]) assert.equal(blocked(c), null, c);
});

// Only a case-insensitive filesystem (APFS's default) opens the root under another spelling; Linux CI does not.
const upperRoot = path.join(path.dirname(root), path.basename(root).toUpperCase());
test("guard-root-case: the root part of an absolute path written in another case or with ſ is still the project", { skip: !existsSync(upperRoot) && "case-sensitive filesystem" }, () => {
  const variants = [upperRoot, root.replace(/s(?=[^s]*$)/, "ſ")].filter((v) => v !== root && existsSync(v));
  const hold = tempDir("pmx-guard-rootcase-");
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t && mkdir -p scripts && echo a > scripts/verify && git add -A && git commit -q -m init"], { cwd: hold });
  for (const v of variants) {
    assert.ok(tool("Write", { file_path: path.join(v, "scripts/verify") }), v);
    assert.ok(tool("Write", { file_path: path.join(v, "workflow.config.json") }), v);
    assert.ok(blocked(`echo x > ${path.join(v, "scripts/verify")}`), v);
    assert.ok(blocked(`ln x ${path.join(v, "scripts/verify")}`), v);
    assert.ok(blocked(`ln ${path.join(v, "scripts/verify")} y`), v);
  }
  const hv = path.join(path.dirname(hold), path.basename(hold).toUpperCase());
  assert.ok(checkBash(`mv ${path.join(hv, "scripts")} old`, { root: hold, cwd: hold, cfg: {} }), "a folder holding protected files, named in another case");
  assert.equal(tool("Write", { file_path: path.join(variants[0], "docs/a.md") }), null);
});

test("guard-hardlink-more: cp -al, install -l, rsync --link-dest and pax -rwl of protected files or their folders are blocked", () => {
  const r = tempDir("pmx-guard-hl-");
  spawnSync("bash", ["-c", "git init -q -b main && git config user.email t@t && git config user.name t && mkdir -p scripts docs && echo a > scripts/verify && echo a > docs/a.md && git add -A && git commit -q -m init"], { cwd: r });
  const at = (c) => checkBash(c, { root: r, cwd: r, cfg: {} });
  for (const c of ["cp -al scripts x", "cp -a -l scripts x", "cp -R --link scripts x", "install -l h scripts/verify x", "rsync -a --link-dest=../scripts src/ dst/", "rsync -a --link-dest ../scripts src/ dst/", "pax -rwl scripts x", "pax -rw -l scripts x", "rsync -a --link-d=../scripts src/ dst/", "rsync -a --link-de ../scripts src/ dst/", "find scripts | cpio -pdl out", "find docs | cpio -p --link out"]) {
    assert.match(at(c) ?? "", /protected path/, c);
  }
  for (const c of ["cp -a scripts x", "cp -al docs x", "rsync -a --link-dest=docs src/ dst/", "pax -rw scripts x", "install -m 755 scripts/verify /tmp/x", "rsync -a --links src/ dst/", "find docs | cpio -pd out", "cpio -o < list > a.cpio"]) assert.equal(at(c), null, c);
});

// adopt-followup: the agent neither reads nor writes .env files; example files and ordinary code stay open.
test("env-access-blocked: Read, Edit, Write, Grep and MCP paths to .env files are blocked; examples and ordinary work are not", () => {
  for (const f of [".env", ".env.local", ".env.prod", "sub/.env.test", path.join(root, ".env.development")]) {
    for (const t of ["Read", "Edit", "Write", "MultiEdit"]) assert.ok(tool(t, { file_path: f }), `${t} ${f}`);
    assert.ok(tool("NotebookEdit", { notebook_path: f }), `NotebookEdit ${f}`);
    assert.ok(tool("Grep", { pattern: "KEY", path: f }), `Grep ${f}`);
    assert.ok(tool("mcp__serena__read_file", { relative_path: f }), `mcp ${f}`);
    assert.ok(tool("mcp__files__read_many", { paths: ["src/a.ts", f] }), `mcp paths ${f}`);
  }
  for (const f of [".env.example", ".env.prod.example", "src/env.ts", ".envrc", "docs/env.md", "lib/.env-utils.ts"]) {
    for (const t of ["Read", "Edit", "Write"]) assert.equal(tool(t, { file_path: f }), null, `${t} ${f}`);
  }
  for (const glob of [".env*", "**/.env.prod", ".env.local"]) assert.ok(tool("Grep", { pattern: "KEY", path: ".", glob }), `Grep glob ${glob}`);
  assert.equal(tool("Grep", { pattern: "KEY", path: ".", glob: "*.ts" }), null);
  assert.equal(tool("Grep", { pattern: "KEY", glob: ".env.example" }), null);
  assert.equal(tool("Grep", { pattern: "KEY", path: "src" }), null);
  assert.equal(tool("mcp__files__read_many", { paths: ["src/a.ts", ".env.example"] }), null);
  assert.equal(tool("Grep", { pattern: "KEY" }), null);
  assert.equal(tool("Glob", { pattern: "**/.env*" }), null, "listing names is not reading");
  assert.equal(blocked("cp .env.example .env"), null);
  assert.equal(blocked("scripts/dev-up"), null);
  const settings = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "..", ".claude", "settings.json"), "utf8"));
  const hook = settings.hooks.PreToolUse.find((h) => h.hooks.some((x) => x.command.includes("lib/guard.mjs")));
  for (const t of ["Read", "Grep", "Edit", "Bash"]) assert.ok(new RegExp(`^(?:${hook.matcher})$`).test(t), `guard matcher covers ${t}`);
});

test("a guard hook out of time blocks the call, and one that crashes only says so, in the project and in the frozen copy of autonomous work", () => {
  const text = readFileSync(path.join(import.meta.dirname, "..", "..", ".claude", "settings.json"), "utf8");
  const dir = tempDir("guard-hook-");
  mkdirSync(path.join(dir, "scripts", "lib"), { recursive: true });
  for (const s of [JSON.parse(text), frozenSettings(text, dir)]) {
    const hook = s.hooks.PreToolUse.flatMap((g) => g.hooks).find((h) => h.command.includes("lib/guard.mjs"));
    assert.equal(hook.onFailure, "block"); // Claude Code: also for a time limit, which no exit code tells
    const run = (code) => {
      writeFileSync(path.join(dir, "scripts", "lib", "guard.mjs"), code);
      return spawnSync("sh", ["-c", hook.command], { encoding: "utf8", input: "{}", env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
    };
    const [passes, blocks, conflict] = ["", 'console.error("no"); process.exit(2);', "<<<<<<< HEAD\n"].map(run);
    assert.deepEqual([passes.status, passes.stdout], [0, ""]);
    assert.deepEqual([blocks.status, blocks.stdout, blocks.stderr], [2, "", "no\n"]);
    assert.equal(conflict.status, 0, "nobody could repair it, or abort the merge, with every call blocked");
    assert.match(JSON.parse(conflict.stdout).systemMessage, /was not checked/);
  }
});

test("gitleaks-config-protected: .gitleaks.toml and .gitleaksignore are protected paths with CODEOWNERS lines", () => {
  for (const f of [".gitleaks.toml", ".gitleaksignore"]) {
    assert.ok(tool("Edit", { file_path: f }), `Edit ${f}`);
    assert.ok(tool("Write", { file_path: f }), `Write ${f}`);
    assert.ok(blocked(`echo x >> ${f}`), `shell ${f}`);
  }
  const owners = codeownersText("o");
  assert.match(owners, /^\/\.gitleaks\.toml @o$/m);
  assert.match(owners, /^\/\.gitleaksignore @o$/m);
});

// adopt-followup (PR #40 review): ways around the .env block, and the files a .gitleaks.toml extends.
test("env-bypass-closed: Grep over folders with visible .env files, symlinks, other MCP path names, CLAUDECODE removal and gitleaks extend targets", () => {
  const dir = tempDir("pmx-guard-env-");
  const sh = (c) => spawnSync("bash", ["-c", c], { cwd: dir });
  sh("git init -q -b main && git config user.email t@t && git config user.name t && mkdir -p src sub && echo .env.local > .gitignore && echo A=1 > .env.prod && echo A=1 > .env.local && echo x > src/a.ts && git add -A -f && git commit -qm init");
  writeFileSync(path.join(dir, ".gitleaks.toml"), '[extend]\npath = "gitleaks/base.toml"\n');
  mkdirSync(path.join(dir, "gitleaks"));
  writeFileSync(path.join(dir, "gitleaks", "base.toml"), '[extend]\npath = "more.toml"\n');
  const c = { root: dir, cwd: dir, cfg: AGENT_GIT };
  const t = (tool_name, tool_input) => decide({ tool_name, tool_input }, c);
  const b = (command) => checkBash(command, c);
  // Grep: a committed .env.prod is searched by a folder search; a glob decides.
  for (const input of [{}, { path: "." }, { path: dir }, { path: ".", glob: "*.env*" }, { glob: "{.env,a}*" }, { glob: "*" }, { glob: "**/*" }, { glob: ".env.prod" }])
    assert.ok(t("Grep", { pattern: "A", ...input }), `Grep ${JSON.stringify(input)}`);
  for (const input of [{ glob: "*.ts" }, { path: "src" }, { path: ".", glob: "src/**" }, { glob: "*.{ts,tsx}" }])
    assert.equal(t("Grep", { pattern: "A", ...input }), null, `Grep ${JSON.stringify(input)}`);
  // Symlinks to .env files are judged by where they lead.
  symlinkSync(".env.prod", path.join(dir, "notes.txt"));
  for (const tl of ["Read", "Edit", "Write"]) assert.ok(t(tl, { file_path: "notes.txt" }), `${tl} through a link`);
  assert.ok(t("Grep", { pattern: "A", path: "notes.txt" }), "Grep through a link");
  for (const cmd of ["ln -s .env.prod x", "ln .env.prod x", "ln -sf ../.env y", "cd sub && ln -s ../.env.local z"]) assert.ok(b(cmd), cmd);
  assert.equal(b("ln -s src/a.ts b.ts"), null);
  // MCP tools name their path arguments in many ways.
  for (const input of [{ filePath: ".env.prod" }, { paths_include_glob: [".env*"] }, { target_file: "sub/.env" }, { include: ".env.local" }, { directory: ".", file_glob: "*.env*" }])
    assert.ok(t("mcp__any__search", input), `mcp ${JSON.stringify(input)}`);
  assert.equal(t("mcp__any__search", { filePath: "src/a.ts", query: "dotenv" }), null);
  // The pre-commit hook tells the agent apart by CLAUDECODE: removing it is refused.
  for (const cmd of ["CLAUDECODE= git commit -m x", "env -u CLAUDECODE git commit -m x", "env --unset=CLAUDECODE git commit", "unset CLAUDECODE; git commit -m x",
    "export CLAUDECODE=; git commit", "env -i PATH=/usr/bin git commit -m x", "env - git commit", "bash -c 'unset CLAUDECODE && git commit -m x'", "exec -c git commit"])
    assert.ok(b(cmd), cmd);
  for (const cmd of ["echo $CLAUDECODE", "env | grep CLAUDE", "git commit -m 'mention CLAUDECODE in text'"]) assert.equal(b(cmd), null, cmd);
  // Files a .gitleaks.toml extends (and what they extend) are protected like it.
  for (const f of ["gitleaks/base.toml", "gitleaks/more.toml"]) {
    assert.ok(t("Edit", { file_path: f }), `Edit ${f}`);
    assert.ok(b(`echo x >> ${f}`), `shell ${f}`);
  }
  assert.equal(t("Edit", { file_path: "gitleaks/notes.md" }), null);
  // Second review: a glob reaches ignored files too (ripgrep lets -g override ignore rules); several globs in one field.
  for (const glob of ["*nv", "!*.ts", "*.ts .env", "*.ts,.env.prod", ".e*"]) assert.ok(t("Grep", { pattern: "A", glob }), `Grep glob ${glob}`);
  assert.equal(t("Grep", { pattern: "A", type: "ts" }), null, "a type never reaches .env files");
  assert.equal(t("Grep", { pattern: "A", glob: "*.{ts,tsx} *.md" }), null);
  // MCP search over a folder, and nested path arguments; an exclude glob is not a read.
  assert.ok(t("mcp__serena__search_for_pattern", { substring_pattern: "A", relative_path: "." }), "MCP folder search");
  assert.ok(t("mcp__x__read", { opts: { path: ".env" } }), "nested MCP path");
  assert.equal(t("mcp__serena__search_for_pattern", { substring_pattern: "A", relative_path: "src", paths_exclude_glob: "**/.env*" }), null);
  // CLAUDECODE removal in other spellings; ordinary commands that only mention it, or use exec -c elsewhere, stay open.
  for (const cmd of ["env -vu CLAUDECODE git commit -m x", 'env -S"-u CLAUDECODE" git commit -m x', "export -n CLAUDECODE; git commit -m x", "declare +x CLAUDECODE; git commit", 'unset CLAUDE""CODE; git commit -m x', "typeset +x CLAUDECODE"])
    assert.ok(b(cmd), cmd);
  for (const cmd of ["kubectl exec -c app pod -- ls", "grep -rn CLAUDECODE= scripts", "rg 'CLAUDECODE=' .", "docker exec -c x"]) assert.equal(b(cmd), null, cmd);
  // Links: a glob-looking link name is still resolved; ln by full path or with a glob operand.
  symlinkSync(".env.prod", path.join(dir, "a[1]"));
  assert.ok(t("Read", { file_path: "a[1]" }), "glob-looking link name");
  for (const cmd of ["/bin/ln -s .env x", "ln -s .en? x", "link .env.prod y"]) assert.ok(b(cmd), cmd);
  // An extend target reached through a link or another letter case, or outside the project.
  symlinkSync("gitleaks/base.toml", path.join(dir, "b.toml"));
  assert.ok(t("Write", { file_path: "b.toml" }), "link to an extend target");
  assert.ok(t("Write", { file_path: "GITLEAKS/Base.toml" }), "extend target in another case");
  writeFileSync(path.join(dir, ".gitleaks.toml"), '[extend]\npath = "../shared-gitleaks.toml"\n');
  assert.ok(t("Write", { file_path: path.join(path.dirname(dir), "shared-gitleaks.toml") }), "extend target outside the project");
  // Third review: globs are matched against the folder's real .env files (ignored ones too), not only sample names.
  writeFileSync(path.join(dir, ".gitleaks.toml"), "");
  sh("echo A=1 > .env.staging && git add -f .env.staging && git commit -qm staging");
  for (const input of [{ glob: "*.staging" }, { glob: "*ing" }, { type: "ts", glob: "*.staging" }, { path: ".", glob: "*cal" }]) assert.ok(t("Grep", { pattern: "A", ...input }), `Grep ${JSON.stringify(input)}`);
  assert.ok(t("mcp__serena__search_for_pattern", { substring_pattern: "A", paths_include_glob: "*.staging" }), "MCP glob *.staging");
  // MCP arguments named uri (file://) or source; text arguments are not paths.
  assert.ok(t("mcp__x__read_resource", { uri: `file://${dir}/.env.prod` }), "uri");
  assert.ok(t("mcp__x__copy", { source: ".env.prod", destination: "x" }), "source");
  assert.equal(t("mcp__serena__find_file", { file_mask: "*.ts", relative_path: "." }), null, "find_file *.ts");
  assert.equal(t("mcp__x__create_file", { path: "docs/a.md", file_text: "* item\n* two" }), null, "bullets in a body");
  assert.equal(t("Write", { file_path: "docs/a.md", content: "* item\n.env.prod is ignored" }), null);
  // CLAUDECODE through a backslash or a variable; printing it stays open.
  for (const cmd of ["unset CLAUDE\\CODE; git commit -m x", "v=CLAUDECODE; unset $v; git commit -m x", "eval 'unset CLAUDE''CODE'"]) assert.ok(b(cmd), cmd);
  for (const cmd of ["declare -p CLAUDECODE", "export CLAUDECODE", "unset FOO; echo ok"]) assert.equal(b(cmd), null, cmd);
  rmSync(dir, { recursive: true, force: true });
});

// T-100: commands written in a group, or behind env, sudo and nice. Strings for the guard function only; none is run.
const PUSH = "git push origin main";
const NO_VERIFY = "git commit --no-verify -m x";
const GROUPED = [
  (c) => `{ ${c}; }`,
  (c) => `{\n${c}\n}`,
  (c) => `true && { ${c}; } | cat`,
  (c) => `( ${c} )`,
  (c) => `(${c})`,
  (c) => `( (${c}) ) &`,
  (c) => `if true; then ${c}; fi`,
  (c) => `if ${c}; then echo ok; fi`,
  (c) => `if false; then :; elif ${c}; then :; else :; fi`,
  (c) => `if false; then :; else ${c}; fi`,
  (c) => `for i in 1 2; do ${c}; done`,
  (c) => `for i in 1\ndo\n  ${c}\ndone`,
  (c) => `while ${c}; do break; done`,
  (c) => `while true; do ${c}; break; done`,
  (c) => `until ${c}; do sleep 1; done`,
  (c) => `case $x in a) ${c};; esac`,
  (c) => `case $x in\n  (a | b) ${c} ;;\nesac`,
  (c) => `f() { ${c}; }; f`,
  (c) => `function f { ${c}; }; f`,
  (c) => `! ${c}`,
  (c) => `time { ${c}; }`,
  (c) => `{ time -p ${c}; }`,
  (c) => `time if ${c}; then :; fi`,
  (c) => `coproc ${c}`,
  (c) => `nocorrect ${c}`, // zsh
  (c) => `[[ $x == (a|b) ]] && { ${c}; }`,
  (c) => `list=(a b); { ${c}; }`,
  (c) => `if ([[ -n $a ]]) && ([[ -n $b ]] || [[ -n $c ]]); then ${c}; fi`,
  (c) => `([[ -f a ]]) && { ${c}; }; [[ -f b ]] && ls`,
  (c) => `(cd backend && [[ -f x ]]) || (${c})`,
  (c) => `case $x in a) ls;; esac; (${c})`,
  (c) => `x=$(ls # don't\n); (${c}); echo 'a) b'`,
  (c) => `x=$( (ls)# don't\n); (${c}); echo 'a) b'`,
  (c) => `git commit -m "$(cat <<EOF\ndocs: don't\nEOF\n)"; (${c}); echo 'a) b'`,
  (c) => `x=$(tr -d ')' <<< "$y"); (${c})`,
  (c) => `x=$(echo "\${#y}" | tr -d ')'); (${c})`,
  (c) => `# step one\ncase by case\necho \${x}\n{ ${c}; }`,
  (c) => `# step one; case by case\necho \${x}\n{ ${c}; }\n(ls)`,
  (c) => `{! ${c}}`, // zsh
  (c) => `{if ${c}; then ls; fi}`, // zsh
  (c) => `case $x in a) (ls);; (b | c)\n  { ${c}; };; esac`,
  (c) => `if grep -q x <(tr -d ')' < a.md); then ${c}; fi`,
  (c) => `if [ "$(grep -c ")" a.md)" = 1 ]; then ${c}; fi`,
  (c) => `echo "1">&2; { ${c}; }`,
  (c) => `cat <(${c})`,
  (c) => `echo x > >(${c})`,
  (c) => `echo "$({ ${c}; })"`,
  (c) => `bash -c '{ ${c}; }'`,
  (c) => `eval '(${c})'`,
  (c) => `{${c}}`, // zsh runs it
  (c) => `{ true } always { ${c} }`, // zsh
  (c) => `if [[ 1 = 1 ]] { ${c} }`, // zsh
  (c) => `for i (1 2) ${c}`, // zsh
  (c) => `for i in 1; do if true; then { (${c}); }; fi; done`,
  (c) => `{\n  # 설명: don't stop here\n  ls # and (not) here\n  ${c}\n}`,
  (c) => `( ls # don't\nif true; then ${c}; fi )`,
];

test("guard-grouped-commands: a push to main and --no-verify are blocked in every kind of group", () => {
  for (const group of GROUPED) for (const c of [PUSH, NO_VERIFY]) assert.ok(blocked(group(c)), group(c));
  for (const c of ['{git push origin "main"}', '{"git" push origin main}', '{ git push origin "main"}']) assert.ok(blocked(c), `zsh runs ${c}`);
});

test("guard-grouped-commands: groups of ordinary commands, and text that looks like a group, are not blocked", () => {
  for (const group of GROUPED) for (const c of ["git status", "git push origin feat/x", "npm test"]) assert.equal(blocked(group(c)), null, group(c));
  for (const c of [
    `git commit -m "docs: say that (${PUSH}) is blocked"`,
    `git commit -m 'fix: { ${PUSH}; } was read as one word'`,
    `git commit -m "docs: if it fails; then stop" && git push origin feat/x`,
    `grep -rn "{ ${NO_VERIFY}; }" docs`,
    `cat > notes.md <<'EOF'\n{ ${PUSH}; }\n(${NO_VERIFY})\nif true; then ${PUSH}; fi\nEOF\necho done`,
    "find . \\( -name a -o -name b \\) -print",
    'files=(a.mjs b.mjs); ls "${files[@]}"',
    "cp src/{a,b}.ts backend/",
    "[[ -f a && ( -d b || ! -e c ) ]] && ls",
    "echo $(( (1 + 2) * 3 ))",
    'echo "{" git push origin main "}"',
    '"if" vercel', // a command named if
    'git commit -m "" -m "{" -m x',
    "{ npm test && npm run build; } > out.log 2>&1",
    "(cd backend && ./gradlew test)",
    'for f in a.mjs b.mjs; do node --check "$f"; done',
    "if git diff --quiet; then echo same; else git status; fi",
    "diff <(git show HEAD:a) <(cat a)",
    'git stash list | while read -r s; do echo "$s"; done',
    "xargs -I{} echo {} < list.txt",
    "git show HEAD@{1}",
  ]) assert.equal(blocked(c), null, c);
});

test("guard-grouped-commands: names of blocked tools that are only values, patterns, functions or lookups are not blocked", () => {
  const autoMerge = { git: { ...AGENT_GIT.git, autoMerge: true } }; // with it a bare claude is blocked too
  for (const c of [
    "tools=(claude vercel)",
    "tools+=(vercel)",
    'files=(scripts/lib/auto/hook.mjs scripts/lib/auto/main.mjs); wc -l "${files[@]}"',
    "case $x in vercel) echo a;; claude) echo b;; esac",
    "case $x in\n  vercel)\n    echo a;;\n  *) echo b;;\nesac",
    "case $x in (claude|vercel) echo a;; esac",
    "(case $x in\n  vercel) echo a;;\nesac)",
    '[[ "$x" =~ ^(claude|vercel)$ ]] && echo ok',
    "[[ $x == a || vercel ]] || echo no",
    "([[ $x == a || vercel ]]) && echo ok",
    "claude() { echo fake; }",
    "vercel () { echo fake; }",
    "if command -v vercel >/dev/null; then echo yes; fi",
    "(command -V claude)",
  ]) for (const cfg of [AGENT_GIT, autoMerge]) assert.equal(blocked(c, cfg), null, c);
  for (const c of ["(vercel)", "vercel() { vercel --prod; }", "tools=($(vercel))", "case $x in a) vercel;; esac", "[[ -n $x ]] && (vercel)"]) assert.ok(blocked(c), c);
});

test("guard-grouped-commands: groups nested four deep are judged within a second", () => {
  const nested = (n) => (n ? `echo $(echo a${n} # x\n { ${nested(n - 1)}; } ; ${[1, 2, 3].map(() => nested(n - 1)).join("; ")})` : "git status");
  assertCpuUnder(1000, () => {
    assert.equal(blocked(nested(4)), null);
  });
});

test("guard-grouped-same-rules: the other rules hold in a group, and what passes without the group passes in it", () => {
  const patch = path.join(tempDir("pmx-guard-group-"), "x.patch");
  writeFileSync(patch, "diff --git a/workflow.config.json b/workflow.config.json\n--- a/workflow.config.json\n+++ b/workflow.config.json\n@@ -1 +1 @@\n-a\n+b\n");
  const groups = GROUPED.filter((group) => !/'/.test(group(""))); // the rules below bring their own quotes
  for (const c of ["git commit -m x", "git push origin feat/x", "gh pr create --fill"]) for (const group of groups) assert.ok(blocked(group(c), {}), `git settings off: ${group(c)}`);
  for (const c of [
    "git merge feat/x",
    "gh pr merge 12",
    "git push --force origin feat/x",
    "rm -rf build",
    'rm -rf "$DIR"',
    "vercel --prod",
    "npm publish",
    "echo x > workflow.config.json",
    "cp /tmp/a scripts/lib/guard.mjs",
    "sed -i s/a/b/ workflow.config.json",
    "tee .claude/settings.json",
    `git apply ${patch}`,
    "git config core.hooksPath /tmp/x",
    "git add .env",
    "git update-ref refs/remotes/origin/main HEAD",
    "scripts/pmx-auto run",
    "HOME=/tmp/x scripts/review code",
    "node scripts/lib/auto/hook.mjs",
    "unset CLAUDECODE",
    "CLAUDECODE= git commit -m x",
    "env -u CLAUDECODE git commit -m x",
  ]) for (const group of groups) assert.ok(blocked(group(c)), group(c));
  for (const c of [
    "git add a.ts",
    "rm notes.txt",
    "cp /tmp/a src/a.ts",
    "echo x > notes.md",
    "scripts/review code",
    'git commit -m "docs: then unset CLAUDECODE"',
    'grep -n "{ unset CLAUDECODE; }" a.md',
  ]) for (const group of groups) assert.equal(blocked(group(c)), null, group(c));
});

test("guard-grouped-same-rules: an export in a group moves the reviews after it, and quoted text does not count", () => {
  for (const c of ["{ export HOME=/tmp/x; }; scripts/review code", "if true; then export HOME=/tmp/x; fi; scripts/review code", "( export HOME=/tmp/x; scripts/review code )", "{ HOME=/tmp/x; scripts/review code; }"]) assert.ok(blocked(c), c);
  for (const c of ["git commit -m 'docs: say it (if unset CLAUDECODE is used)'", "echo '{ unset CLAUDECODE; }' > notes.md", "{ export FOO=1; }; scripts/review code"]) assert.equal(blocked(c), null, c);
});

test("guard-grouped-same-rules: cd counts to the end of ( ), and past the end of { }", () => {
  for (const c of [
    "(cd scripts/lib && tee guard.mjs)",
    "( cd backend && (cd ../scripts/lib && tee guard.mjs) )",
    "(cd backend && ls); tee workflow.config.json",
    "{ cd scripts/lib; }; tee guard.mjs",
    "if cd scripts/lib; then tee guard.mjs; fi",
    "(cd scripts/lib; case $x in a) tee guard.mjs;; esac)",
    "(cd scripts/lib; files=(*.mjs(N)); tee guard.mjs)",
    "{ cp <(date) scripts/lib/guard.mjs; }",
  ]) assert.ok(blocked(c), c);
  assert.equal(blocked("(cd scripts/lib && ls); tee guard.mjs"), null, "guard.mjs in the project folder is not protected");
  assert.equal(blocked("(cd /tmp/x; case $x in a) rm -rf build;; esac)"), null, "a pattern of case does not end the ( )");
});

test("guard-wrapper-options: the command behind the options of env, sudo and nice, and in the text of env -S, is judged", () => {
  const wrapped = [
    (c) => `env -S "${c}"`,
    (c) => `env -S'${c}'`,
    (c) => `env -vS '${c}'`,
    (c) => `env --split-string='${c}'`,
    (c) => `env --split-string '${c}'`,
    (c) => `/usr/bin/env -S "${c}"`,
    (c) => `env -u FOO -S "${c}"`,
    (c) => `env A=1 -S "${c}"`,
    (c) => `env -S "A=1 ${c}"`,
    (c) => `env -u FOO ${c}`,
    (c) => `env -C backend ${c}`,
    (c) => `sudo -u me ${c}`,
    (c) => `sudo -n --user me ${c}`,
    (c) => `nice -n 5 ${c}`,
    (c) => `nice -n 5 env -u FOO ${c}`,
    (c) => `{ env -S "${c}"; }`,
  ];
  for (const wrap of wrapped) {
    for (const c of [PUSH, NO_VERIFY, "tee workflow.config.json", "env -u CLAUDECODE git commit -m x"]) assert.ok(blocked(wrap(c)), wrap(c));
    for (const c of ["npm test", "npm run build > out.log", "ls"]) assert.equal(blocked(wrap(c)), null, wrap(c));
  }
  for (const c of [
    'env -S "git commit" --no-verify -m x',
    "env -S 'git push' origin main",
    'env -S "cp /tmp/a" scripts/lib/guard.mjs',
    "env -C scripts/lib tee guard.mjs",
    "env -Cscripts/lib tee guard.mjs",
    "env --chdir=scripts/lib tee guard.mjs",
    "env --chdir scripts/lib tee guard.mjs",
    "env -C scripts/lib -S 'tee guard.mjs'",
    "env -S '-C scripts/lib tee guard.mjs'",
    `env -S '-u FOO ${NO_VERIFY}'`,
    "env -u HOME -S 'scripts/review code'",
    `exec -a x ${PUSH}`,
    `/usr/bin/time -o out.txt ${PUSH}`,
    "npx -p x vercel deploy",
  ]) assert.ok(blocked(c), c);
  assert.ok(blocked("env --chdir=/tmp tee scripts/lib/guard.mjs"), "blocked before the folder was read, so it stays blocked");
  for (const c of ["env -u FOO npm test", "env -C backend ./gradlew test", "env -S 'node --test' a.test.mjs", "nice -n 5 npm test", "env -S 'git push origin feat/x'", "sudo -u me git push origin feat/x", `env -S 'git commit' -m "docs: (${PUSH}) is blocked"`]) assert.equal(blocked(c), null, c);
});

// T-122: a comment, or a heredoc in a $( … ), does not hide the command after it. Strings for the guard function only; none
// is run. What bash and zsh do with each form was checked with a git that only notes it was called.
const HIDDEN = [PUSH, NO_VERIFY, "echo x > workflow.config.json", "unset CLAUDECODE"];
const OPEN = ["git status", "git push origin feat/x", "npm test", "echo x > notes.md"];
const eachIn = (forms) => {
  for (const form of forms) {
    for (const c of HIDDEN) assert.ok(blocked(form(c)), form(c));
    for (const c of OPEN) assert.equal(blocked(form(c)), null, form(c));
  }
};
const COMMENTS = ["# don't", '# say "hi', "# it's (a", "# a) b", "# see <<EOF", "# case x in", "# [[ a", "# ${x", "#!don't", "# don't \\", "# don't\r"];
const SYNTAX = ["ls 2>&1", "echo ${x}", "[[ -n a ]]", "(( 1 ))", "echo $'a'", "ls \\\n -a", "echo $(( 1 << 2 ))"];

test("guard-comment-quotes: a command after a comment is judged, whatever the comment and the rest of the text hold", () => {
  for (const comment of COMMENTS) for (const syntax of SYNTAX) {
    eachIn([
      (c) => `${syntax} ${comment}\n${c}`,
      (c) => `${comment}\n${syntax}\n${c}`,
      (c) => `${syntax};${comment}\n{ ${c}; }`,
    ]);
  }
  eachIn([
    (c) => `# don't\necho \${x}\n(${c})`,
    (c) => `# don't\necho \${x}\nif true; then ${c}; fi`,
    (c) => `( # don't\necho \${x}\n${c} )`,
    (c) => `(ls) # don't\necho \${x}\n${c}`,
    (c) => `ls & # don't\necho \${x}; wait\n${c}`,
    (c) => `ls | # don't\ncat 2>&1; ${c}`,
    (c) => `ls 2>&1 |# don't\ncat; ${c}`,
    (c) => `ls 2>&1 &&# don't\n${c}`,
    (c) => `ls 2>&1 &&#don't\n${c}`,
    (c) => `ls 2>&1\n(#don't\n${c})`,
    (c) => `ls 2>&1; (#don't\n${c})`,
    (c) => `x=$(#don't\necho \${x}\n${c})`,
    (c) => `echo "it's" \${x} # it's\n${c} # isn't`,
    (c) => `# don't\necho \${x}\ncat <<EOF\ndon't (\nEOF\n${c}`,
    (c) => `bash -c '# say "hi\necho \${x}\n${c}'`,
    (c) => `bash -c "# don't\n${c}"`,
  ]);
});

test("guard-comment-quotes: a # that starts no comment does not hide the rest of its line", () => {
  eachIn([
    (c) => `# don't\necho \${x%% #*}; ${c}`,
    (c) => `# don't\necho \${x:-a # b}; ${c}`,
    (c) => `# don't\necho "\${x:-"a # b"}"; ${c}`,
    (c) => `# don't\necho \${#x} $# a#b; ${c}`,
    (c) => `# don't\n(( y = #x )); ${c}`,
    (c) => `# don't\n[[ a =~ ^(b|#) ]] || ${c}`,
    (c) => `# don't\n[[ a == # ]] || ${c}`,
    (c) => `# don't\nls *(#qN) \${x}; ${c}`, // zsh
    (c) => `# don't\nls (a|#*) (b)#; ${c}`, // zsh
    (c) => `# don't\necho $'it\\'s # a'; ${c}`,
    (c) => `# don't\necho \\# '# a' "# b" \${x}; ${c}`,
  ]);
});

test("guard-comment-quotes: a blocked command that is only in a comment or in quoted text is not blocked", () => {
  for (const c of [
    `ls 2>&1 # then ${PUSH}`,
    `# ${PUSH}\necho \${x}`,
    `echo \${x} # it's not (${PUSH})\nls`,
    `ls 2>&1 # don't\necho '${PUSH}'`,
    `# don't\ngit commit -m "docs: say that\n${PUSH}\nis blocked" 2>&1`,
    `cat > notes.md <<'EOF' 2>&1\n# it's\n${PUSH}\nEOF\nls # don't`,
    `# base's scripts\nfor f in a b; do node --check "$f" 2>&1 | tail -3; done # it's fine`,
  ]) assert.equal(blocked(c), null, c);
});

test("guard-comment-quotes: 5,000 lines with a comment are judged within two seconds", () => {
  assertCpuUnder(2000, () => {
    assert.equal(blocked(`${"echo ${x} # don't\n".repeat(5000)}git status`), null);
  });
});

test("guard-substitution-end: nested and never closed $( … ) with comments and heredocs are judged within two seconds", () => {
  const nested = (n) => (n ? `echo "$(cat <<'E'\n(it's\nE\necho a${n} # don't\n{ ${nested(n - 1)}; }; bash -c '# say "hi\n${n}'; ${nested(n - 1)}\n)"` : "git status");
  assertCpuUnder(2000, () => {
    assert.equal(blocked(nested(3)), null);
    assert.ok(blocked(nested(3).replaceAll("git status", PUSH)));
    for (const open of ["echo $(", 'echo "$(', "echo $(( ", "cat <( # don't\n"]) blocked(`${open.repeat(1000)}ls`);
  });
});

test("guard-substitution-end: a command after or in a $( … ) is judged, whatever heredoc, comment or case is in it", () => {
  const bodies = ["(open", "1) a", "don't", 'say "hi', ":( it's"];
  for (const body of bodies) {
    eachIn([
      (c) => `x=$(cat <<'EOF'\n${body}\nEOF\n); ${c}`,
      (c) => `echo "$(cat <<'EOF'\n${body}\nEOF\n)"; ${c}`,
      (c) => `git commit -m "$(cat <<EOF\n${body}\nEOF\n)" && ${c}`,
      (c) => `cat <(cat <<'EOF'\n${body}\nEOF\n); ${c}`,
      (c) => `x=$(cat <<'EOF'\n${body}\nEOF\n${c}\n)`,
      (c) => `x=$(echo a # ${body}\n); ${c}`,
      (c) => `x=$( # ${body}\necho 2>&1\n${c})`,
      (c) => `echo "$(echo "$(ls # ${body}\n)"; ${c})"`,
    ]);
  }
  for (const c of [
    `x=$(cat <<'EOF'\n(open\n${PUSH}\nEOF\n)`,
    `git commit -m "$(cat <<'EOF'\ndocs: don't (see below)\n${PUSH}\nEOF\n)" 2>&1`,
    `x=$(ls # don't (${PUSH})\n)`,
  ]) assert.equal(blocked(c), null, c);
  eachIn([
    (c) => `x=$(case a in a) echo b;; esac); ${c}`,
    (c) => `x=$(case a in b) ls;; a) ${c};; esac)`,
    (c) => `echo "$(case a in a) echo "(";; esac)"; ${c}`,
    (c) => `echo "$(case a in b) ls;; a) ${c};; esac)"`,
  ]);
});

// T-118: the command behind a tool that runs another one is judged as if it stood alone. Strings for the guard function only;
// none is run. What the tools of macOS do with their options was checked with a git that only notes it was called.
const BEHIND = [...HIDDEN, "vercel --prod", "rm -rf build", "tee workflow.config.json"];
const TOOLS = [
  "timeout 60", "timeout -k 5 60s", "timeout -k5 -s KILL 60", "timeout --signal=KILL --kill-after 5 1m", "timeout -pk 5 -- 60", "gtimeout --foreground 60", "/usr/bin/timeout 60",
  "xargs", "xargs -0", "xargs -n 1", "xargs -n1 -P4", "xargs -0n 1", "xargs -I {}", "xargs -0I{}", "xargs -J % -L 1", "xargs --max-args 1 --null", "xargs --max-args=1 -a list.txt",
  "caffeinate", "caffeinate -dims", "caffeinate -it 60", "caffeinate -t 60 -w 12",
  "stdbuf -oL", "stdbuf -o L -e 0", "stdbuf --output=L", "stdbuf --output L",
  "setsid", "setsid -w", "noglob", "repeat 3", "repeat $n",
];
const behind = (forms) => {
  for (const form of forms) {
    for (const c of BEHIND) assert.ok(blocked(form(c)), form(c));
    for (const c of OPEN) assert.equal(blocked(form(c)), null, form(c));
  }
};

test("guard-behind-tools: a command behind timeout, xargs, caffeinate and the like is judged by the rules it has alone", () => {
  behind(TOOLS.map((tool) => (c) => `${tool} ${c}`));
  behind([
    (c) => `npx -c '${c}'`,
    (c) => `npx -yc '${c}'`,
    (c) => `npx -c='${c}'`,
    (c) => `npx -y -p x -c '${c}'`,
    (c) => `npx --package x --call '${c}'`,
    (c) => `npx --call='${c}'`,
    (c) => `repeat 3 do ${c}; done`, // zsh
    (c) => `repeat 3; do ${c}; done`,
    (c) => `repeat 3 { ${c} }`,
  ]);
});

test("guard-behind-tools: tools in front of each other, in groups and in nested shells", () => {
  behind([
    (c) => `timeout 60 nice -n 5 ${c}`,
    (c) => `sudo -u me timeout 60 env -u FOO ${c}`,
    (c) => `ls | xargs -n 1 timeout 5 ${c}`,
    (c) => `caffeinate -i bash -c '${c}'`,
    (c) => `ls | xargs -I{} sh -c '${c}'`,
    (c) => `if true; then { timeout 60 ${c}; }; fi`,
    (c) => `echo "$(timeout 60 ${c})"`,
    (c) => `env -S 'timeout 60 ${c}'`,
    (c) => `A=1 timeout 60 env B=2 ${c}`,
  ]);
  for (const c of ["timeout 60 env -u CLAUDECODE git commit -m x", "timeout 60 env HOME=/tmp/x scripts/review code", "timeout 60 scripts/pmx-auto run"]) assert.ok(blocked(c), c);
});

test("guard-behind-tools: a name xargs reads counts as a variable does", () => {
  for (const c of [
    "ls | xargs rm -rf",
    "ls | xargs rm -rf /tmp/x",
    "ls | xargs -I{} rm -rf {}",
    "ls | xargs -I{} rm -rf /tmp/x/{}",
    "ls | xargs -I % sh -c 'rm -rf /tmp/x/%'",
    "ls | xargs -i rm -rf /tmp/x/{}",
    "ls | xargs tee workflow.config.json",
    "ls | xargs -I{} cp {} scripts/lib/guard.mjs",
  ]) assert.ok(blocked(c), c);
  assert.ok(blocked("git worktree list | xargs git worktree remove --force", AGENT_GIT, "/nowhere"), "a worktree outside the temp directories");
  for (const c of ["git ls-files | xargs sed -i s/a/b/", "ls | xargs -I{} cp {} /tmp/x", "ls | xargs -I{} git show {}"]) assert.equal(blocked(c), null, c);
});

test("guard-behind-tools: ordinary commands, and blocked ones that are only text, are not blocked", () => {
  for (const c of [
    `git ls-files | xargs grep -n "${PUSH}"`,
    `git ls-files -z | xargs -0 grep -ln 'vercel --prod'`,
    `timeout 60 grep -rn "${NO_VERIFY}" docs`,
    `git commit -m "docs: timeout 60 ${PUSH} is blocked"`,
    `git commit -m "docs: say so" -m "xargs rm -rf build"`,
    "timeout 120 npx tsx src/bench.ts",
    "npx eslint -c eslint.config.js .",
    "ls | xargs",
    "caffeinate -t 60",
    "command -v timeout xargs vercel",
    "man xargs",
  ]) assert.equal(blocked(c), null, c);
  assert.ok(blocked(`timeout 60 ${PUSH}`), "the same push behind the tool is");
});

test("guard-behind-tools: more than ten tools in front of a command are blocked, and judged in time", () => {
  assert.equal(blocked(`${"nohup ".repeat(10)}git status`), null);
  assertCpuUnder(2000, () => {
    for (const tool of ["nohup ", "timeout 5 ", "xargs -n 1 "]) assert.match(blocked(`${tool.repeat(50)}git status`) ?? "", /run it without them/);
  });
});

// T-172: the command behind a package runner is judged as if it stood alone. Strings for the guard function only; none is run.
// The options are read as the tools' own docs, help and (npm) source say.
const PACKAGE_RUNNERS = [
  "npm exec", "npm exec --", "npm x --", "npm exec --package=x --", "npm exec --package x -y --", "npm -w web exec --", "npm --prefix web exec", "npm --prefix=web -y x",
  "pnpm dlx", "pnpm --package=x dlx", "pnpm dlx --package x --allow-build y", "pnpm exec", "pnpm exec --", "pnpm -r exec", "pnpm --filter web exec", "pnpm -F web --reporter silent exec",
  "pn dlx", "pn exec", "pnpx", "pnpx --package x", "pnx",
  "yarn dlx", "yarn dlx -p x", "yarn dlx --package x -q", "yarn exec", "yarn exec --",
  "bunx", "bunx --bun", "bunx -p x", "bunx --package x", "bun x", "bun x --bun", "/opt/homebrew/bin/npm exec --",
];

test("guard-package-runners: a command behind npm exec, pnpm dlx and the like is judged by the rules it has alone", () => {
  behind(PACKAGE_RUNNERS.map((tool) => (c) => `${tool} ${c}`));
});

test("guard-package-runners: a command given as text", () => {
  behind([
    (c) => `npm exec -c '${c}'`,
    (c) => `npm exec --call='${c}'`,
    (c) => `npm x --package x --call '${c}'`,
    (c) => `npm -c '${c}' exec`,
    (c) => `npx -qc '${c}'`,
    (c) => `pnpm exec -c '${c}'`,
    (c) => `pnpm -r exec --shell-mode '${c}'`,
    (c) => `pnpx --package x -c '${c}'`,
    (c) => `pnpm dlx -c --package x '${c}'`,
  ]);
  assert.ok(blocked("pnpm exec -c 'git push' origin main"), "the words after the text belong to it");
});

test("guard-package-runners: with other tools, groups and nested shells", () => {
  behind([
    (c) => `timeout 60 npm exec -- ${c}`,
    (c) => `env -u FOO pnpm dlx ${c}`,
    (c) => `ls | xargs -n 1 npm exec -- ${c}`,
    (c) => `find . -name x -exec pnpm exec ${c} \\;`,
    (c) => `npm exec -- env -u FOO ${c}`,
    (c) => `pnpm exec bash -c '${c}'`,
    (c) => `if true; then { yarn dlx ${c}; }; fi`,
    (c) => `cd web && bash -c "npm exec -- ${c}"`,
  ]);
  assert.ok(blocked("ls | xargs npm publish"));
});

test("guard-package-runners: the folder pnpm, yarn and bun work in", () => {
  for (const form of [(d) => `pnpm -C ${d} exec`, (d) => `pnpm exec -C ${d}`, (d) => `pnpm --dir=${d} exec`, (d) => `pnpm --dir ${d} dlx`, (d) => `yarn --cwd ${d} exec`, (d) => `yarn --cwd=${d} exec`, (d) => `bun --cwd=${d} x`]) {
    assert.ok(blocked(`${form("scripts/lib")} tee guard.mjs`), form("scripts/lib"));
    assert.equal(blocked(`${form("docs")} tee guard.mjs`), null, form("docs"));
  }
});

test("guard-package-runners: the package manager's own commands and text are read as before", () => {
  for (const c of ["npm publish", "npm publish --access public", "timeout 60 npm publish"]) assert.ok(blocked(c), c);
  for (const c of [
    "npm test", "npm install", "npm install vercel", "npm run build", "npm run exec vercel", "npm link", "npm exec", "npm --prefix web test", "npm view vercel",
    "pnpm add vercel", "pnpm install", "pnpm -r build", "pnpm --filter web test", "yarn add vercel@latest", "yarn", "bun test", "bun install",
    "pnpm exec eslint -c eslint.config.js .", "npm exec -- eslint -c eslint.config.js .", "npm exec -- tsc --noEmit", "pnpm dlx create-vite web",
    'git commit -m "fix: npm exec -- vercel deploy is blocked"', "grep -rn 'pnpm dlx vercel deploy' docs",
  ]) assert.equal(blocked(c), null, c);
  assert.ok(blocked("npm exec -- vercel deploy"), "the deploy itself is");
});

// Whether an option takes the next word is not known for each of them, so the command is looked for at both places.
test("guard-package-runners: options before the command, whichever of them take a value", () => {
  const options = {
    npx: ["-p x", "--package x", "-w web", "--workspace web", "-C web", "-L user", "--location user", "--prefix web", "--cache x", "--registry https://r.example.com", "--userconfig x", "--globalconfig x", "--loglevel warn", "--script-shell sh", "--shell zsh", "--node-options x", "--tag next", "--otp 1", "--cafile ca.pem", "--before 2026-01-01", "--include dev", "--scope @x", "--not-known", "--not-known x", "--offline", "--no-install", "-q"],
    "pnpm exec": ["-F web", "--filter web", "-C web", "--dir web", "--package x", "--allow-build x", "--prefix web", "--registry https://r.example.com", "--reporter silent", "--loglevel warn", "--store-dir x", "--env-file .env.example", "--cpu x64", "--os linux", "--libc musl", "--workspace-concurrency 2", "--no-proxy x", "-r"],
    "yarn dlx": ["-p x", "--package x", "-q", "--cwd web"],
    "bun x": ["--config b.toml", "--env-file .env.example", "--cwd web", "--bun", "-p x"],
  };
  options["npm exec"] = options.npx;
  options["pnpm dlx"] = options["pnpm exec"];
  options.bunx = options["bun x"];
  for (const [tool, list] of Object.entries(options)) for (const o of list) {
    const [manager, sub = ""] = tool.split(" ");
    for (const c of ["vercel deploy", PUSH, "rm -rf build"]) for (const form of [`${tool} ${o} ${c}`, `${manager} ${o} ${sub} ${c}`, `${tool} --not-known ${o} ${c}`]) assert.ok(blocked(form), form);
    assert.equal(blocked(`${tool} ${o} eslint .`), null, `${tool} ${o}`);
  }
  // An option left without its value does not take the next option for it.
  for (const o of ["--tag -p x", "--tag -w web", "--tag --package x", "--cache -p x", "--not-known -y"]) for (const c of [...BEHIND, "npm publish"]) assert.ok(blocked(`npx ${o} ${c}`), `npx ${o} ${c}`);
});

test("guard-package-runners: yarn exec and bun exec run text", () => {
  behind([(c) => `yarn exec '${c}'`, (c) => `yarn --cwd web exec '${c}'`, (c) => `yarn exec 'ls && ${c}'`, (c) => `bun exec '${c}'`, (c) => `bun exec 'ls; ${c}'`]);
  for (const c of ["yarn exec 'tsc & babel src --out-dir lib'", `yarn exec git commit -m "docs: (${PUSH}) is blocked"`]) assert.equal(blocked(c), null, c);
});

test("guard-package-runners: a script or test that is only given a review file is not one that starts it", () => {
  for (const c of ["export HOME=/tmp/x; npm run lint -- scripts/lib/review/main.mjs", "HOME=/tmp/x npm test -- scripts/review", "npm exec -- eslint scripts/lib/auto/hook.mjs"]) assert.equal(blocked(c), null, c);
  for (const c of ["HOME=/tmp/x npm exec -- scripts/review code", "npm exec -- node scripts/lib/auto/hook.mjs", "pnpm dlx node@22 scripts/lib/auto/hook.mjs"]) assert.ok(blocked(c), c);
});

test("guard-package-runners: many options and runners in front of each other are judged in time", () => {
  assertCpuUnder(2000, () => {
    assert.match(blocked(`npx ${"--a b ".repeat(200)}ls`) ?? "", /too long to check/);
    assert.equal(blocked(`npx ${"--a b ".repeat(20)}ls`), null);
    for (const c of [`${"npx --a ".repeat(50)}ls`, `${"npm --a b exec --c ".repeat(50)}ls`, `${"pnpm exec -c --a ".repeat(50)}ls`]) blocked(c);
  });
});

// Two commands on one line with the same words are two commands when the folder or the input file differs.
test("guard-package-runners: the same command again, in another folder or with another input", () => {
  const dir = tempDir("pmx-guard-patch-");
  const diff = (file) => `--- a/${file}\n+++ b/${file}\n@@ -1 +1 @@\n-a\n+b\n`;
  writeFileSync(path.join(dir, "ok.patch"), diff("docs/a.md"));
  writeFileSync(path.join(dir, "bad.patch"), diff("workflow.config.json"));
  for (const c of ["npx -p x patch -p1", "npx timeout 60 patch -p1", "timeout 60 npx patch -p1", "npm exec -- git apply", "pnpm dlx patch -p1", "timeout 60 patch -p1"]) {
    const [ok, bad] = ["ok", "bad"].map((name) => `${c} < ${dir}/${name}.patch`);
    assert.equal(blocked(`${ok}; ${ok}`), null, ok);
    for (const line of [bad, `${ok}; ${bad}`, `${ok} && ${bad}`, `! ${ok}; ! ${bad}`]) assert.ok(blocked(line), line);
  }
  for (const c of ["pnpm exec tee guard.mjs", "npm exec -- tee guard.mjs", "npx -p x tee guard.mjs"]) {
    assert.equal(blocked(`${c}; ${c}`), null, c);
    assert.ok(blocked(`${c}; cd scripts/lib; ${c}`), c);
  }
  assert.equal(blocked("timeout 5 npx rm -rf /tmp/x"), null);
  assert.ok(blocked("timeout 5 npx rm -rf /tmp/x; ls | xargs npx rm -rf /tmp/x"), "behind xargs it deletes more");
  assert.match(blocked(`timeout 5 npx git status; ${"nohup ".repeat(10)}npx git status`) ?? "", /run it without them/);
  assert.ok(blocked(`npm exec -- scripts/review code; HOME=/tmp/x npm exec -- scripts/review code`));
});

test("guard-package-runners: npm's other spellings, and a folder named like a deploy tool", () => {
  for (const c of ["npm exe -- vercel deploy", "npm exec --yes true vercel deploy", "npm --offline false exec vercel deploy", "npx --yes true vercel deploy"]) assert.ok(blocked(c), c);
  for (const c of ["yarn --cwd vercel", "pnpm -C vercel", "pnpm --dir terraform import", "pnpm -C vercel install"]) assert.equal(blocked(c), null, c);
  for (const c of ["yarn --cwd vercel vercel deploy", "pnpm -C vercel vercel deploy", "pnpm --dir=vercel vercel deploy"]) assert.ok(blocked(c), c);
});

test("guard-package-version: a version after the name changes nothing", () => {
  for (const tool of ["npx", "npx -y", "npm exec --", "pnpm dlx", "pnpx", "yarn dlx", "bunx", "npx --prefix web", "npx -y --registry https://r.example.com"]) {
    for (const name of ["vercel", "vercel@latest", "vercel@50.1.0", "vercel@^50", "'vercel@>=50'"]) {
      for (const c of ["deploy", "--prod", "", "alias set a b"]) assert.ok(blocked(`${tool} ${name} ${c}`), `${tool} ${name} ${c}`);
      for (const c of ["ls", "env ls"]) assert.equal(blocked(`${tool} ${name} ${c}`), null, `${tool} ${name} ${c}`);
    }
    for (const c of ["eslint@9 .", "@scope/name@1.2.3 deploy", "@scope/name deploy", "create-vite@latest web", "vercel@npm:other deploy"]) assert.equal(blocked(`${tool} ${c}`), null, `${tool} ${c}`);
  }
});

test("guard-package-bins: a deploy tool that pnpm, yarn or bun runs by its name", () => {
  for (const c of [
    "pnpm vercel deploy", "pnpm --filter web vercel deploy", "pn vercel --prod", "pnpm -C web vercel", "yarn vercel --prod", "yarn run vercel deploy", "yarn run -T vercel deploy",
    "yarn --cwd web fly deploy", "bun run vercel deploy", "timeout 60 pnpm vercel deploy", "yarn npm publish",
  ]) assert.ok(blocked(c), c);
  for (const c of [
    "pnpm vercel ls", "yarn docker build .", "pnpm rm -rf x", "pnpm patch x", "pnpm deploy out", "pnpm install", "yarn install", "bun install", "pnpm add vercel", "yarn remove vercel",
    "pnpm env use --global 24", "pnpm run build", "yarn run -T tsc",
  ]) assert.equal(blocked(c), null, c);
});

test("guard-find-exec: a command behind -exec, -execdir, -ok and -okdir is judged by the rules it has alone", () => {
  behind(["-exec", "-execdir", "-ok", "-okdir"].flatMap((exec) => [
    (c) => `find . -name '*.log' ${exec} ${c} \\;`,
    (c) => `find -L backend docs -type f ${exec} ${c} ';'`,
    (c) => `find . ${exec} ${c} {} +`,
    (c) => `find . ${exec} ls {} \\; ${exec} ${c} \\;`,
    (c) => `find . ${exec} sh -c '${c}' _ {} \\;`,
    (c) => `find . ${exec} env -u FOO ${c} \\;`,
    (c) => `ls | xargs -I{} find {} ${exec} timeout 5 ${c} \\;`,
  ]));
});

test("guard-find-exec: what find finds in a protected place is not written", () => {
  for (const c of [
    "find scripts/lib -name '*.mjs' -exec sed -i s/a/b/ {} +",
    "find scripts/lib -name '*.mjs' -exec sh -c 'sed -i s/a/b/ {}' \\;",
    "find workflow.config.json -exec sed -i s/a/b/ {} \\;",
    "find docs scripts/lib /tmp/x -type f -exec tee {} \\;",
    "find scripts/lib docs -name x -exec cp /tmp/a {} \\;",
    "find scripts/lib -name x -exec chmod 777 {} +",
    "find scripts/lib -name a.mjs -execdir tee guard.mjs \\;",
  ]) assert.ok(blocked(c), c);
  for (const c of [
    "find scripts/lib -name '*.mjs' -exec cat {} +",
    `find scripts/lib -name '*.mjs' -exec grep -l '${PUSH}' {} \\;`,
    "find scripts/lib -name '*.mjs' -exec cp {} /tmp/x \\;",
    "find docs backend -name '*.md' -exec sed -i s/a/b/ {} +",
    "find . -name '*.png' -exec mv {} shots/ \\;",
    "find . \\( -name a -o -name b \\) ! -name c -exec wc -l {} +",
  ]) assert.equal(blocked(c), null, c);
});

test("guard-find-exec: -exec rm is a delete like -delete, and every place find starts from counts", () => {
  for (const c of [
    "find . -name '*.log' -exec rm {} \\;",
    "find -name '*.log' -exec rm -f {} +",
    "find /tmp/a . -exec rm {} +",
    'find "$DIR" -type f -exec rm {} +',
    "find /tmp/a . -delete",
    "find /tmp/a scripts -name x -delete",
  ]) assert.ok(blocked(c), c);
  for (const c of ["find /tmp/a -name '*.log' -exec rm {} \\;", "find /tmp/a /tmp/b -type f -exec rm {} +", "find /tmp/a /tmp/b -name x -delete"]) assert.equal(blocked(c), null, c);
});

test("guard-find-exec: many places, many commands and find in find are judged in time", () => {
  const places = Array.from({ length: 100 }, (_, i) => `d${i}`).join(" ");
  assertCpuUnder(2000, () => {
    assert.equal(blocked(`find ${places} ${"-exec wc -l {} \\; ".repeat(100)}`), null);
    assert.equal(blocked(`${"find a b c d -execdir ".repeat(8)}wc -l {} \\;`), null);
  });
  assert.ok(blocked(`find ${places} scripts/lib ${"-exec wc -l {} \\; ".repeat(100)} -exec tee {} \\;`), "the last place and the last command");
});

test("guard-tool-folder: sudo -D is a cd for its command", () => {
  for (const option of ["-D scripts/lib", "-Dscripts/lib", "-nD scripts/lib", "--chdir=scripts/lib", "--chdir scripts/lib", "-u me -D scripts/lib"]) {
    assert.ok(blocked(`sudo ${option} tee guard.mjs`), option);
    assert.equal(blocked(`sudo ${option.replace("scripts/lib", "docs")} tee guard.mjs`), null, option);
  }
});

test("guard-tool-folder: an autonomous session does not write another session's folder behind a tool", () => {
  const run = path.join(tempDir("pmx-guard-run-"), "20261226-000000");
  const [own, other] = ["T-1", "T-2"].map((task) => path.join(run, "wt", task));
  for (const dir of [own, other]) mkdirSync(path.join(dir, "docs"), { recursive: true });
  const judge = (command) => checkBash(command, { root: own, cwd: own, cfg: AGENT_GIT, run, others: [] });
  for (const c of [
    `timeout 5 tee ${other}/a.md`,
    `ls | xargs touch ${other}/a.md`,
    `ls | xargs -I{} cp {} ${other}/docs`,
    `find ${other} -name a.md -exec sed -i s/a/b/ {} +`,
    `find . -name a.md -exec cp {} ${other}/docs \\;`,
    `sudo -D ${other} tee a.md`,
    `timeout 5 git -C ${other} reset --hard`,
  ]) assert.ok(judge(c), c);
  for (const c of [`timeout 5 cat ${other}/a.md`, `find ${other} -name a.md -exec grep -n x {} +`, `find . -name a.md -exec sed -i s/a/b/ {} +`, `ls | xargs -I{} cp {} ${own}/docs`, "timeout 5 tee a.md"]) assert.equal(judge(c), null, c);
});

test("session-fetch-advice: a session of autonomous work is told that the runner brings main, not to fetch", () => {
  const judge = (command, run) => {
    const env = { ...process.env, CLAUDE_PROJECT_DIR: root };
    for (const k of Object.keys(env)) if (k.startsWith("PMX_AUTO_")) delete env[k]; // this test may run in such a session
    if (run) env.PMX_AUTO_RUN = "20261227-000000";
    return spawnSync(process.execPath, [guard], { input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: root }), encoding: "utf8", env });
  };
  for (const c of [
    "git update-ref refs/remotes/origin/main HEAD",
    "git fetch . HEAD:refs/remotes/origin/main",
    "git push . HEAD:origin/main",
    "git remote set-url origin ../fake",
  ]) {
    const [person, session] = [judge(c, false), judge(c, true)];
    assert.deepEqual([person.status, session.status], [2, 2], c);
    assert.match(person.stderr, /which verify compares with; `git fetch origin` updates them \(a person runs anything else\)/, c);
    assert.match(session.stderr, /which verify compares with; the runner brings main.*: go on with origin\/main as it is/, c);
    assert.doesNotMatch(session.stderr, /git fetch origin|a person runs anything else/, c);
  }
  assert.equal(judge("git fetch origin", true).status, 0, "a plain fetch is left to git");
});

// T-196: strings for the guard function only; none is run. The forms are read as the tools' official docs say.
test("guard-publish: publishing with any package manager is blocked, a script named publish is not", () => {
  for (const c of [
    "pnpm publish", "pnpm -r publish", "pnpm --filter web publish", "pnpm publish --filter web --dry-run", "pn publish", "yarn publish", "bun publish --access public", "npx pnpm@9 publish",
    "npm --prefix x publish", "npm -w web publish", "npm --workspaces publish", "npm --tag next --otp 1 publish", "timeout 60 pnpm publish",
    "yarn workspace web npm publish", "yarn workspace web publish", "yarn --cwd . workspace web npm publish", "yarn workspaces foreach -A npm publish", "yarn workspaces foreach -A --no-private npm publish",
    "yarn workspace web vercel deploy", "yarn workspaces foreach -A exec vercel deploy", "corepack pnpm publish", "corepack pnpm@9 publish",
  ]) assert.ok(blocked(c), c);
  for (const c of [
    "pnpm run publish-docs", "pnpm run publish", "pnpm -r run publish", "pnpm --if-present run publish", "npm run publish", "npm --if-present run publish", "npm -w web run publish",
    "yarn workspace web build", "yarn workspaces foreach -A run build", "yarn workspaces info", "yarn run publish", "bun test", "pnpm install", "npm view publish", "pnpm add publish",
  ]) assert.equal(blocked(c), null, c);
});

test("guard-deploy-tools: wrangler and netlify, previews too", () => {
  for (const c of [
    "wrangler deploy", "wrangler publish", "wrangler pages deploy dist", "wrangler versions upload", "wrangler versions deploy", "wrangler triggers deploy", "wrangler rollback", "wrangler delete", "wrangler preview",
    "wrangler secret put KEY", "wrangler secret delete KEY", "wrangler secret bulk secrets.json", "npx wrangler@4 deploy", "pnpm wrangler deploy", "wrangler -c web/wrangler.toml deploy", "wrangler --env prod deploy", "wrangler deploy --env prod",
    "wrangler deploy --dry-run=false", "wrangler deploy --dry-run false", "wrangler deploy --dry-run --dry-run=false", "wrangler deploy --dry-run --no-dry-run", "wrangler deploy --dry-run --dryRun=false", "wrangler deploy -- --dry-run", "wrangler rollback --dry-run",
    "netlify deploy", "netlify deploy --prod", "netlify deploy --dir dist", "netlify --auth x deploy", "npx netlify-cli deploy", "npx -y netlify-cli@17 deploy --prod", "ntl deploy",
  ]) assert.ok(blocked(c), c);
  for (const c of [
    "wrangler deploy --dry-run", "wrangler deploy --dry-run --outdir dist", "wrangler deploy --outdir dist --dry-run", "npx wrangler deploy --dry-run", "wrangler --env prod deploy --dry-run", "wrangler dev", "npx wrangler dev", "wrangler tail", "wrangler secret list",
    "wrangler versions list", "wrangler deployments list", "wrangler pages dev dist", "wrangler whoami", "wrangler --version", "netlify dev", "netlify build", "netlify status", "npx netlify-cli dev", 'git commit -m "docs: wrangler deploy is blocked"',
  ]) assert.equal(blocked(c), null, c);
});

test("guard-deploy-tools: an option with a value before the word that deploys, and other words for the same deploy", () => {
  for (const c of [
    "kubectl -n prod apply -f x.yaml", "kubectl --context a --namespace b delete pod x", "helm -n prod upgrade app ./chart", "docker --context x push img", "docker -H a --context b push img", "docker image push img", "fly -a web deploy",
    "terraform -chdir=infra apply", "vercel --cwd web deploy", "vercel --token x --cwd web deploy", "vercel --cwd web", "vercel --token x --debug", "vercel ./web", "vercel . --yes", "vercel --target production", "npx vercel@latest --scope team",
  ]) assert.ok(blocked(c), c);
  for (const c of [
    "kubectl -n prod get pods", "kubectl get -n prod deploy", "kubectl -n prod logs deploy/web", "helm -n prod list", "docker --context x build .", "docker --context x compose up", "docker image ls", "vercel --debug ls", "vercel --cwd ./web ls", "vercel --token x env ls", "vercel logs https://x.vercel.app",
    "fly -a web status",
  ]) assert.equal(blocked(c), null, c);
});

test("guard-deploy-tools: many options are judged in time", () => {
  assertCpuUnder(2000, () => {
    for (const c of ["kubectl", "vercel", "pnpm", "npx wrangler", "yarn workspace web"]) blocked(`${c} ${"--a b ".repeat(1000)}ls`);
    assert.ok(blocked(`kubectl ${"--a b ".repeat(1000)}apply`));
  });
});

// A project inside a folder of its own, with another repository and a link beside it.
function projectInFolder() {
  const dir = tempDir("pmx-guard-around-");
  const project = path.join(dir, "project");
  const other = path.join(dir, "other");
  for (const folder of ["scripts/lib/verify", "docs/deep", "web"]) mkdirSync(path.join(project, folder), { recursive: true });
  mkdirSync(other);
  for (const folder of [project, other]) spawnSync("git", ["init", "-q"], { cwd: folder });
  symlinkSync(path.join(project, "scripts", "lib"), path.join(other, "link"));
  const write = (name, text, folder = dir) => {
    writeFileSync(path.join(folder, name), text);
    return path.join(folder, name);
  };
  const HUNK = "@@ -1 +1 @@\n-a\n+b\n";
  const plain = (name, file, folder) => write(name, `--- ${file}\n+++ ${file}\n${HUNK}`, folder);
  const git = (name, file) => write(name, `diff --git a/${file} b/${file}\n--- a/${file}\n+++ b/${file}\n${HUNK}`);
  const at = (command, cwd) => checkBash(command, { root: project, cwd, cfg: AGENT_GIT });
  return { dir, project, other, write, plain, git, at, HUNK };
}

test("guard-patch-outside: a patch given from a folder around the project is judged by the files it writes", () => {
  const { dir, project, other, plain, git, write, at, HUNK } = projectInFolder();
  const files = { bad: "project/scripts/verify", good: "project/docs/a.md" };
  for (const [kind, file] of Object.entries(files)) {
    const [p0, p1, g] = [plain(`${kind}0.patch`, file), plain(`${kind}1.patch`, `a/${file}`), git(`${kind}g.patch`, file)];
    const index = write(`${kind}i.patch`, `Index: ${file}\n${HUNK}`);
    const forms = [`patch -p0 < ${p0}`, `patch < ${p0}`, `patch -p1 -i ${p1}`, `patch -p0 < ${index}`, `git apply ${g}`, `git apply ${p1}`, `git apply -p0 ${p0}`];
    for (const [c, cwd] of [...forms.map((c) => [c, dir]), ...forms.map((c) => [`cd ${dir} && ${c}`, project]), [`patch -d ${dir} -p0 < ${p0}`, other], [`git -C ${dir} apply ${g}`, project]]) {
      if (kind === "bad") assert.match(at(c, cwd) ?? "", /protected path/, c);
      else assert.equal(at(c, cwd), null, c);
    }
  }
  const [up, absolute] = [plain("up.patch", "../project/workflow.config.json"), plain("abs.patch", path.join(project, "workflow.config.json"))];
  for (const p of [up, absolute]) assert.match(at(`patch -p0 < ${p}`, other) ?? "", /protected path/, p);
});

test("guard-patch-outside: a patch that cannot be read is blocked only where the project may be written", () => {
  const { dir, project, other, plain, write, at, HUNK } = projectInFolder();
  const own = plain("own.patch", "scripts/verify");
  const nameless = write("nameless.patch", HUNK);
  const missing = path.join(dir, "missing.patch");
  for (const c of ["git diff | patch -p1", "git diff | git apply", "git diff | git apply -", "git diff | patch -p1 -i -", "git diff | patch -p1 -i /dev/stdin", "git diff | git apply /dev/stdin", `patch -p1 < ${missing}`, `git apply ${missing}`, `patch -p1 < ${nameless}`]) {
    assert.match(at(c, dir) ?? "", /cannot be checked|cannot read the patch/, `${c} around the project`);
    assert.match(at(c, project) ?? "", /cannot be checked|cannot read the patch/, `${c} in the project`);
    assert.equal(at(c, other), null, `${c} in another repository`);
    assert.equal(at(c, tempDir("pmx-guard-scratch-")), null, `${c} in a temp folder`);
  }
  assert.equal(at(`patch docs/a.md ${nameless}`, project), null, "the file to patch is named");
  for (const c of [`patch -p0 < ${own}`, `git apply -p0 ${own}`, `git diff | git -C ${other} apply`]) assert.equal(at(c, other), null, `${c}: the other repository's own file`);
});

test("guard-patch-outside: a large patch is judged in time", () => {
  const { dir, project, write, at, HUNK } = projectInFolder();
  const big = write("big.patch", Array.from({ length: 3000 }, (_, i) => `--- a/docs/some/deep/folder/f${i}.md\n+++ b/docs/some/deep/folder/f${i}.md\n${HUNK}`).join(""));
  for (const c of [`patch < ${big}`, `git apply ${big}`]) for (const cwd of [project, dir]) assertCpuUnder(3000, () => assert.equal(at(c, cwd), null, c));
});

test("guard-patch-folder: every way to write the folder of patch", () => {
  const { project, other, plain, at } = projectInFolder();
  const p = plain("x.patch", "guard.mjs");
  const forms = [
    (d) => `patch -d ${d} -p0 < ${p}`, (d) => `patch -d${d} -p0 < ${p}`, (d) => `patch --directory=${d} -p0 < ${p}`, (d) => `patch --directory ${d} -p0 < ${p}`, (d) => `patch --dir ${d} -p0 < ${p}`, (d) => `patch --dir=${d} -p0 < ${p}`,
    (d) => `patch -Nd ${d} -p0 < ${p}`, (d) => `patch -Nd${d} -p 0 < ${p}`, (d) => `patch -d ${path.dirname(d)} -d ${path.basename(d)} -p0 < ${p}`, (d) => `patch -p0 -z .bak -d ${d} < ${p}`,
  ];
  for (const form of forms) for (const cwd of [project, other]) {
    const given = (folder) => at(form(cwd === project ? folder : path.join(project, folder)), cwd);
    assert.match(given("scripts/lib") ?? "", /protected path/, form("scripts/lib"));
    assert.equal(given("docs/deep"), null, form("docs/deep"));
  }
  for (const o of ["-o workflow.config.json", "-oworkflow.config.json", "--output=workflow.config.json", "-r workflow.config.json", "--reject-file workflow.config.json"]) assert.ok(at(`patch -p0 ${o} docs/a.md ${p}`, project), o);
  assert.equal(at(`patch -C -p0 -d scripts/lib < ${p}`, project), null, "it only checks");
  const deep = plain("deep.patch", "one/two/three/four/five/guard.mjs");
  assert.match(at(`patch < ${deep}`, path.join(project, "scripts/lib")) ?? "", /protected path/, "without -p every depth is possible");
});

test("guard-patch-folder: a patch file is looked for where the tool looks", () => {
  const { project, plain, at } = projectInFolder();
  plain("rel.patch", "guard.mjs", path.join(project, "scripts/lib"));
  plain("rel.patch", "a.md", project);
  for (const c of ["patch -d scripts/lib -p0 -i rel.patch", "patch -p0 -i rel.patch -d scripts/lib", "patch -p0 -irel.patch -dscripts/lib"]) assert.match(at(c, project) ?? "", /protected path/, c);
  plain("in-docs.patch", "docs.md", path.join(project, "docs"));
  assert.equal(at("patch -d docs -p0 -i in-docs.patch", project), null);
  assert.equal(at("patch -d docs -p0 < rel.patch", project), null, "the shell opens this one in its own folder");
  plain("guard.patch", "guard.mjs", project);
  assert.match(at("env -C scripts/lib patch -p0 < guard.patch", project) ?? "", /protected path/, "also behind a tool that changes the folder");
});

test("guard-patch-folder: .. after a link is the parent of where the link leads", () => {
  const { project, other, plain, git, at } = projectInFolder();
  const p = plain("x.patch", "verify");
  const g = git("g.patch", "scripts/verify");
  for (const c of [`patch -d link/.. -p0 < ${p}`, `cd -P link/.. && patch -p0 < ${p}`, `git -C link/.. apply ${g}`, `cd link && patch -d .. -p0 < ${p}`, `env -C link/.. patch -p0 < ${p}`]) assert.match(at(c, other) ?? "", /protected path/, c);
  for (const c of [`cd link/.. && patch -p0 < ${p}`, `patch -d ../other -p0 < ${p}`]) assert.equal(at(c, other), null, c);
  assert.equal(at(`patch -d docs/../web -p0 < ${p}`, project), null);
});

test("guard-patch-folder: the folder of git apply", () => {
  const { project, plain, git, at } = projectInFolder();
  const [g, p0, p1] = [git("g.patch", "guard.mjs"), plain("p0.patch", "guard.mjs"), plain("p1.patch", "a/guard.mjs")];
  for (const o of ["--directory=scripts/lib", "--directory scripts/lib", "--dir=scripts/lib", "--dir scripts/lib", "--directory=docs --directory=scripts/lib"]) {
    assert.match(at(`git apply ${o} ${g}`, project) ?? "", /protected path/, o);
    assert.equal(at(`git apply ${o.replace("scripts/lib", "web")} ${g}`, project), null, o);
  }
  assert.equal(at(`git apply --directory=scripts/lib --directory=web ${g}`, project), null, "the last one counts");
  for (const p of [p0, p1]) {
    assert.match(at(`git apply ${p}`, path.join(project, "scripts/lib")) ?? "", /protected path/, "without a diff --git line the names start at the current folder");
    assert.equal(at(`git apply ${p}`, path.join(project, "web")), null);
  }
  assert.match(at(`git apply ${plain("top.patch", "workflow.config.json")}`, project) ?? "", /protected path/, "a name with nothing to strip");
});

test("guard-rare-runners: a command behind arch, doas, watch, flock and script is judged by the rules it has alone", () => {
  behind([
    (c) => `arch -arm64 ${c}`, (c) => `arch -arch x86_64 ${c}`, (c) => `arch -e A=1 ${c}`,
    (c) => `doas ${c}`, (c) => `doas -n -u me ${c}`,
    (c) => `watch ${c}`, (c) => `watch -n 5 ${c}`, (c) => `watch -d --interval=5 ${c}`, (c) => `watch '${c}'`, (c) => `watch -n 5 'ls; ${c}'`,
    (c) => `flock /tmp/x.lock ${c}`, (c) => `flock -n -w 5 /tmp/x.lock ${c}`, (c) => `flock /tmp/x.lock -c '${c}'`, (c) => `flock -n /tmp/x.lock --command '${c}'`,
    (c) => `script -q /dev/null ${c}`, (c) => `script -t 0 out.txt ${c}`, (c) => `script -c '${c}' out.txt`, (c) => `script -qec '${c}' /dev/null`, (c) => `script out.txt -c '${c}'`,
    (c) => `timeout 60 flock /tmp/x.lock env A=1 ${c}`,
  ]);
});

test("guard-rare-runners: what these tools do themselves, and commands that stay open", () => {
  for (const c of [
    "corepack npm exec -- vercel deploy", "if true; then script -q /dev/null scripts/pmx-config ai; fi", "script workflow.config.json ls", "script -a workflow.config.json", "script -c ls workflow.config.json",
    "arch -d CLAUDECODE git commit -m x", "arch -c git commit -m x", "arch -d HOME scripts/review code", "arch -e HOME=/tmp/x scripts/review code",
  ]) assert.ok(blocked(c), c);
  for (const c of [
    "arch", "script out.txt", "script -q out.txt npm test", "flock -n 9", "flock /tmp/x.lock npm test", "flock workflow.config.json ls", "watch -n 5 git status", "watch 'kubectl get pods'", "corepack enable", "corepack prepare pnpm@9 --activate",
    "corepack pnpm install", `watch -n 5 'grep -n "${PUSH}" docs/a.md'`, "arch -x86_64 npm test", "arch -d FOO npm test", "doas ls",
  ]) assert.equal(blocked(c), null, c);
});

test("guard-workspace-folder: a workspace option that names a folder", () => {
  for (const folder of ["scripts/lib", "web"]) mkdirSync(path.join(root, folder), { recursive: true });
  const forms = [
    (d) => `npm exec -w ${d} --`, (d) => `npm -w ${d} exec --`, (d) => `npm --workspace=${d} exec --`, (d) => `npm exec --workspace ${d} --`, (d) => `npx -w ${d}`, (d) => `npm exec -w backend -w ${d} --`, (d) => `npm exec -w ${d} -w backend --`,
    (d) => `pnpm --filter ./${d} exec`, (d) => `pnpm --filter=./${d} exec`, (d) => `pnpm -F '{${d}}' exec`, (d) => `pnpm --filter './${d}...' exec`,
  ];
  for (const form of forms) {
    assert.ok(blocked(`${form("scripts/lib")} tee guard.mjs`), form("scripts/lib"));
    assert.ok(blocked(`${form("web")} tee ../workflow.config.json`), form("web"));
    assert.ok(blocked(`${form("web")} tee workflow.config.json`), `${form("web")}: where the command is written`);
    assert.equal(blocked(`${form("web")} tee a.md`), null, form("web"));
  }
  assert.equal(blocked("npm exec -w @me/web -- tee a.md"), null);
});

// Found by the review of T-196.
test("guard-patch-folder: slashes, options and folders count as the tool counts them", () => {
  const { dir, project, other, plain, git, at } = projectInFolder();
  const doubled = plain("doubled.patch", "a//scripts/verify");
  const deeper = plain("deeper.patch", "x/a//scripts///verify");
  const own = plain("own.patch", "docs/a.md");
  const lib = plain("lib.patch", "a/guard.mjs");
  const verify = plain("verify.patch", "scripts/verify");
  for (const c of [
    `patch -p1 < ${doubled}`, `patch -p1 -i ${doubled}`, `patch < ${doubled}`, `patch -p2 < ${deeper}`, `git apply -p2 ${doubled}`,
    `patch -o workflow.config.json -- --dry-run ${own}`, `patch -o workflow.config.json -- -C ${own}`, `patch -o workflow.config.json -- --check ${own}`, `patch -z --dry-run -p0 -i ${verify}`, `patch -- scripts/verify ${own}`,
    `git apply -vp0 ${verify}`, `git apply -p0 ${verify} -- --check`, `git apply -p0 --exclude --check ${verify}`, `git apply -p0 --check --no-check ${verify}`, `git apply -p0 --stat --apply ${verify}`,
  ]) assert.match(at(c, project) ?? "", /protected path/, c);
  for (const cwd of [project, other, dir]) assert.match(at(`git apply --unsafe-paths --directory=${project}/scripts/lib ${lib}`, cwd) ?? "", /protected path/, cwd);
  for (const c of [
    `patch -p1 --dry-run < ${doubled}`, `patch -p0 -C -i ${verify}`, `git apply --check -p0 ${verify}`, `git apply --stat ${git("g.patch", "scripts/verify")}`, `patch -p0 < ${plain("docs.patch", "docs//a.md")}`,
    `patch -p0 -o docs/out.md docs/a.md ${own}`, `git apply --unsafe-paths --directory=${project}/docs ${lib}`,
  ]) assert.equal(at(c, project), null, c);
});
test("guard-patch-outside: a file name is read in every form the tools read", () => {
  const { project, write, at, HUNK } = projectInFolder();
  const headers = (name, before = "") => `${before}--- ${name}\n${before}+++ ${name}\n${before}@@ -1 +1 @@\n${before}-a\n${before}+b\n`;
  const both = {
    "a date after a blank": headers("scripts/verify 2020-01-01 00:00:00"), "a tab in front": headers("\tscripts/verify"), "a quoted name": headers('"scripts/v\\145rify"'),
    "a renamed file": "diff --git docs/a.md docs/b.md\nsimilarity index 100%\nrename from scripts/verify\nrename to docs/b.md\n", "a quoted rename": 'diff --git docs/a.md docs/b.md\nrename from docs/a.md\nrename to "scripts/v\\145rify"\n',
  };
  for (const [form, text] of Object.entries(both)) for (const tool of ["patch", "git apply"]) assert.match(at(`${tool} -p0 ${tool === "patch" ? "<" : ""} ${write("x.patch", text)}`, project) ?? "", /protected path/, `${tool}: ${form}`);
  assert.match(at(`git apply ${write("p1.patch", "diff --git a/docs/a.md b/docs/b.md\nrename from scripts/verify\nrename to docs/b.md\n")}`, project) ?? "", /protected path/, "a rename has no a/ in front");
  for (const text of [headers("docs/a.md") + headers("scripts/verify", "  "), headers("scripts/verify", "X"), `Index:scripts/verify\n${HUNK}`]) assert.match(at(`patch -p0 < ${write("y.patch", text)}`, project) ?? "", /protected path/, text);
  for (const text of [headers("docs/my file.md"), headers('"docs/caf\\303\\251.md"'), headers("docs/a.md", "  ")]) assert.equal(at(`patch -p0 < ${write("z.patch", text)}`, project), null, text);
});
test("guard-deploy-tools: an option between the words of a deploy, and a switch before a command that deploys nothing", () => {
  for (const c of [
    "wrangler versions --env prod deploy", "wrangler secret --env prod put KEY", "wrangler triggers --env prod deploy", "wrangler pages --config x deploy dist", "wrangler --cwd web versions --env prod upload", "wrangler pages --cwd web project --cwd web delete x",
    "docker image --context x push img", "helm --debug upgrade app ./chart", "docker --debug push img", "npm --silent publish", "npm --debug x publish",
  ]) assert.ok(blocked(c), c);
  for (const c of [
    "wrangler versions --env prod list", "wrangler secret --env prod list", "wrangler pages --config x dev dist", "helm --debug show delete", "helm --debug template upgrade", "docker --debug build push", "npm --silent test publish",
  ]) assert.equal(blocked(c), null, c);
  assertCpuUnder(2000, () => {
    for (const c of ["wrangler versions", "wrangler pages project", "docker image"]) blocked(`${c} ${"--a versions ".repeat(1000)}ls`);
  });
});
test("guard-publish: yarn workspaces run calls a script", () => {
  assert.equal(blocked("yarn workspaces run publish"), null);
  assert.equal(blocked("yarn workspaces run build"), null);
  assert.ok(blocked("yarn workspaces run vercel deploy"));
});
test("guard-rare-runners: the log files of script, and where the command behind script and flock begins", () => {
  for (const c of [
    "script -O workflow.config.json -c ls", "script -Oworkflow.config.json -c ls", "script --log-out=workflow.config.json -c ls", "script --log-out workflow.config.json -c ls", "script -B workflow.config.json", "script -qI workflow.config.json out.txt",
    "script --log-timing=workflow.config.json out.txt", "script -T workflow.config.json out.txt", "script --timing=workflow.config.json out.txt", "script -t workflow.config.json",
    "script -- vercel deploy", "script -q -- vercel deploy", "script -q out.txt -- vercel deploy", "script -- out.txt vercel deploy", "flock a=b.lock vercel deploy", "watch -fn 5 vercel deploy",
  ]) assert.ok(blocked(c), c);
  for (const c of ["script -O out.txt -c ls", "script --log-out=out.txt -c ls", "script -B out.txt", "script -- npm test", "script -t 0 out.txt npm test", "flock a=b.lock npm test"]) assert.equal(blocked(c), null, c);
});
test("guard-patch-folder: a strip count with more text after it, and what is glued to -b", () => {
  const { project, plain, at } = projectInFolder();
  const [one, none, docs] = [plain("one.patch", "a/scripts/verify"), plain("none.patch", "scripts/verify"), plain("docs.patch", "a/docs/a.md")];
  for (const p of ["-p1N", "-p1s", "-p1b", "-p1,2", "-p 1x", "--strip=1x", "-p4294967297"]) for (const c of [`patch ${p} < ${one}`, `patch ${p} -i ${one}`, `git apply ${p.replace("--strip=", "-p")} ${one}`]) {
    assert.match(at(c, project) ?? "", /protected path/, c);
  }
  for (const c of [`patch -p0x1 -i ${none}`, `git apply -p0x1 ${none}`, `patch -p1 -bp0 -i ${one}`, `patch -bp0 -i ${none}`]) assert.match(at(c, project) ?? "", /protected path/, c);
  for (const c of [`patch -p1N < ${docs}`, `patch -Np1 -b < ${docs}`, `git apply -p1x ${docs}`, `patch -p1 -b.bak < ${docs}`]) assert.equal(at(c, project), null, c);
});
test("guard-patch-outside: a patch from a pipe is not read, also when the file to patch is named", () => {
  const { project, other, at } = projectInFolder();
  for (const c of ["cat x.patch | patch docs/a.md", "cat x.patch | patch -p0 docs/a.md"]) {
    assert.match(at(c, project) ?? "", /cannot be checked/, c);
    assert.equal(at(c, other), null, c);
  }
  const pipe = path.join(other, "pipe");
  assert.equal(spawnSync("mkfifo", [pipe]).status, 0);
  const judged = (cwd) => spawnSync(process.execPath, ["--input-type=module", "-e", `const { checkBash } = await import(${JSON.stringify(guard)}); console.log(checkBash(${JSON.stringify(`git apply ${pipe}`)}, ${JSON.stringify({ root: project, cwd, cfg: AGENT_GIT })}));`], { encoding: "utf8", timeout: 10000 });
  assert.match(judged(project).stdout, /cannot read the patch/, "a named pipe is not waited for");
  assert.match(judged(other).stdout, /^null/);
});
test("guard-rare-runners: watch -x runs the words as they are", () => {
  for (const c of ["watch -x bash -c 'npm publish'", "watch -n 5 -x sh -c 'git push origin main'", "watch -tx bash -c 'tee workflow.config.json'", "watch --exec sh -c 'vercel deploy'", "watch -xn 5 bash -c 'vercel deploy'", "watch -x vercel deploy"]) assert.ok(blocked(c), c);
  for (const c of ["watch -x bash -c 'npm test'", "watch --exec git status", "watch 'cat docs/vercel'"]) assert.equal(blocked(c), null, c);
});
test("guard-workspace-folder: a workspace option after the text of the command", () => {
  mkdirSync(path.join(root, "scripts/lib"), { recursive: true });
  for (const c of ["npm exec -c 'tee guard.mjs' -w scripts/lib", "npm exec -c 'tee guard.mjs' --workspace=scripts/lib", "npm -c 'tee guard.mjs' exec -w scripts/lib"]) assert.ok(blocked(c), c);
  assert.equal(blocked("npm exec -c 'tee a.md' -w web"), null);
});
