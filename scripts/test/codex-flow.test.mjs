// codex-basic-flow (T-069): the plan, build, verify and review flow in Codex CLI, with the checks of Claude Code.
// The commands of .codex/hooks.json run here as Codex runs them (a shell in the session's folder, the call on stdin, ended at
// the timeout), with a conversation record written the way codex-cli 0.163.0 writes it. No real codex, claude, login or network: fakes sit
// first on PATH and every home is a temp folder.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PassThrough } from "node:stream";
import test from "node:test";
import { contextFor, decide } from "../lib/guard.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
// Nothing of this machine's session, home or login reaches the code under test.
for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|CLAUDE|CODEX|XDG_CONFIG_HOME|CROSS_REVIEW|ANTHROPIC)/.test(k)) delete process.env[k];
process.env.HOME = tempDir("codex-user-");
process.env.XDG_CONFIG_HOME = path.join(process.env.HOME, "config");
process.env.CODEX_HOME = path.join(process.env.HOME, ".codex");
for (const [k, v] of [["GIT_AUTHOR_NAME", "t"], ["GIT_AUTHOR_EMAIL", "t@t"], ["GIT_COMMITTER_NAME", "t"], ["GIT_COMMITTER_EMAIL", "t@t"]]) process.env[k] = v;

const SESSION = "0199-session";
const IN_CODEX = { CODEX_THREAD_ID: SESSION, CODEX_SESSION_ID: SESSION };
const read = (dir, f) => readFileSync(path.join(dir, f), "utf8");
function put(dir, file, text, mode) {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
  if (mode) chmodSync(path.join(dir, file), mode);
}
function git(dir, ...args) {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}

const TASKS = (task) => `# Tasks\n\n## Planned\n\n## In Progress\n\n${task}\n\n## Completed\n`;
const ONE_TASK = "- [ ] T-001 [scripts] orders -> feature: orders -> verify: `x` -> commit: `feat: orders`";
const APPROVED = "- 2026-12-30 task: T-001 (feature)\n- 2026-12-30 approved: intent and acceptance (3 items) by kim\n";
const RULES = `---\ndescription: 주문 규칙\npaths:\n  - src/orders/**\n---\n\n# 주문\n\n${Array.from({ length: 40 }, (_, i) => `규칙 ${i + 1}: 주문은 ${i + 1}번 확인한다.`).join("\n")}\n`;
const RULES_PAGE = "docs/wiki/architecture/orders.md";
const criteria = (verify) => JSON.stringify({ feature: "orders", items: [1, 2, 3].map((n) => ({ id: `orders-${n}`, description: "d", steps: ["s"], verify })) });

// A project with pmaster's scripts and Codex files, on a feature branch.
function project(files = {}) {
  const dir = path.join(tempDir("codex-project-"), "shop");
  mkdirSync(dir);
  for (const f of [".codex", ".agents", ".claude", ".githooks", "AGENTS.md"]) if (existsSync(path.join(repo, f))) cpSync(path.join(repo, f), path.join(dir, f), { recursive: true });
  cpSync(path.join(repo, "scripts"), path.join(dir, "scripts"), { recursive: true, filter: (f) => !/\/scripts\/(test|check-private\.mjs)(\/|$)/.test(f) });
  const all = {
    "workflow.config.json": JSON.stringify({ docsLanguage: "ko", git: { mode: "fast", mergeInto: "main", needPR: false, autoCommit: true, autoPush: false } }),
    ".gitignore": ".pmaster/\nnode_modules/\n",
    "package.json": JSON.stringify({ private: true, scripts: {} }),
    "TASKS.md": TASKS(""),
    "src/app.js": "export const a = 1;\n",
    ...files,
  };
  for (const [f, t] of Object.entries(all)) put(dir, f, t);
  git(dir, "init", "-q", "-b", "main");
  for (const [k, v] of [["maintenance.auto", "false"], ["commit.gpgsign", "false"]]) git(dir, "config", k, v);
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "init");
  git(dir, "switch", "-qc", "feat/orders");
  return dir;
}
const withFeature = (progress = APPROVED, verify = "true", more = {}) => project({
  "TASKS.md": TASKS(ONE_TASK),
  "product/features/orders/intent.md": "# orders\n\n## AI가 혼자 정한 것\n<!-- pmx:ai-assumptions -->\n없음\n\n## 되돌리기 어려운 결정\n<!-- pmx:hard-decisions -->\n없음\n",
  "product/features/orders/acceptance.json": criteria(verify),
  "product/features/orders/progress.md": `# orders\n\n${progress}`,
  ...more,
});
// Its docs index is on, and src/orders/ needs the orders page.
const withRules = () => project({ [RULES_PAGE]: RULES, "docs/wiki/README.md": "# Wiki\n", "docs/wiki/index.md": "<!-- pmaster:docs-index -->\n", "src/orders/list.js": "export const list = [];\n" });

// One Codex session: its conversation record, and the hooks of the project's .codex/hooks.json. scripts: the model calls its
// tools from JavaScript in one `exec` tool, as the models Codex offers now do (tool_mode code_mode_only); else by themselves.
let sessions = 0;
function codex(dir, { cwd = dir, scripts = true } = {}) {
  const transcript = path.join(process.env.CODEX_HOME, "sessions", "2026", "12", "30", `rollout-${++sessions}.jsonl`);
  mkdirSync(path.dirname(transcript), { recursive: true });
  const log = (type, payload) => appendFileSync(transcript, `${JSON.stringify({ timestamp: "2026-12-30T00:00:00Z", type, payload })}\n`);
  log("session_meta", { id: SESSION, cwd });
  let n = 0;
  const base = { session_id: SESSION, turn_id: "t1", transcript_path: transcript, cwd, model: "m", permission_mode: "default" };

  function run(event, input) {
    const groups = JSON.parse(read(dir, ".codex/hooks.json")).hooks[event] ?? [];
    const results = groups.filter((g) => !g.matcher || new RegExp(`^(?:${g.matcher})$`).test(input.tool_name ?? ""))
      .flatMap((g) => g.hooks).map((h) => spawnSync("sh", ["-c", h.command], { cwd, encoding: "utf8", timeout: h.timeout * 1000, input: JSON.stringify({ ...base, hook_event_name: event, ...input }) }));
    assert.ok(results.length, `a hook for ${event} ${input.tool_name ?? ""}`);
    // As Codex reads it: 2 blocks, 0 passes, anything else is a hook that failed or took too long (the call runs).
    for (const r of results) assert.ok([0, 2].includes(r.status), `${event} exit ${r.status} ${r.error?.code ?? ""}: ${r.stderr}`);
    const said = results.filter((r) => r.status === 0 && r.stdout.trim().startsWith("{")).map((r) => JSON.parse(r.stdout));
    return { blocked: results.some((r) => r.status === 2), why: results.filter((r) => r.status === 2).map((r) => r.stderr).join("\n"), out: results.map((r) => r.stdout).join("\n"), said };
  }
  const event = (item) => log("event_msg", { type: "item_completed", item });
  const answer = (id, output, type) => log("response_item", { type, call_id: id, output });
  // A call as the record has it before it runs. In a script the hook hears an id that the record does not have yet.
  function called(top, script, recorded = true) {
    const id = `call_${++n}`;
    if (!scripts) {
      if (recorded) log("response_item", { ...top, call_id: id });
      return { id, heard: id, ends: (text) => answer(id, text, `${top.type}_output`) };
    }
    if (recorded) log("response_item", { type: "custom_tool_call", name: "exec", call_id: id, input: script });
    const ends = (...texts) => answer(id, ["Script completed\nWall time 0.1 seconds\nOutput:\n", ...texts].map((text) => ({ type: "input_text", text })), "custom_tool_call_output");
    return { id, heard: `exec-${n}`, ends };
  }
  function shellCall(command, { workdir, tty, recorded, script, ...more } = {}) {
    const given = JSON.stringify({ cmd: command, ...(workdir ? { workdir } : {}), ...(tty ? { tty } : {}), ...more });
    const call = called({ type: "function_call", name: "exec_command", arguments: given }, script ?? `const r = await tools.exec_command(${given}); text(r.output);`, recorded);
    return { ...call, input: { tool_name: "Bash", tool_use_id: call.heard, tool_input: { command } } };
  }
  function patchCall(patch) {
    const call = called({ type: "custom_tool_call", status: "completed", name: "apply_patch", input: patch }, `text(await tools.apply_patch(${JSON.stringify(patch)}));`);
    return { ...call, input: { tool_name: "apply_patch", tool_use_id: call.heard, tool_input: { command: patch } } };
  }
  function judged(call) {
    const r = run("PreToolUse", call.input);
    call.ends(r.blocked ? `Command blocked by PreToolUse hook: ${r.why}` : "");
    return r;
  }
  return {
    transcript, run, shellCall, log,
    tool: (tool_name, tool_input) => run("PreToolUse", { tool_name, tool_use_id: `call_${++n}`, tool_input }),
    shell: (command, options) => judged(shellCall(command, options)),
    patch: (...lines) => judged(patchCall(["*** Begin Patch", ...lines, "*** End Patch"].join("\n"))),
    // The command really runs, and the record gets what Codex shows the model. shown: how the script passes it on.
    reads(command, { script, shown = (out) => out } = {}) {
      const call = shellCall(command, { script });
      const r = spawnSync("bash", ["-c", command], { cwd, encoding: "utf8" });
      event({ type: "CommandExecution", id: call.heard, cwd: `file://${cwd}`, status: "completed", aggregated_output: r.stdout, exit_code: r.status });
      call.ends(scripts ? shown(r.stdout) : `Chunk ID: 1\nWall time: 0.1 seconds\nProcess exited with code ${r.status}\nOriginal token count: 9\nOutput:\n${r.stdout}`);
    },
    // A patch that Codex applied: the record, the file, and the hook after it.
    applies(file, change, ...hunk) {
      const call = patchCall(["*** Begin Patch", `*** Update File: ${file}`, ...hunk, "*** End Patch"].join("\n"));
      writeFileSync(path.join(dir, file), change(read(dir, file)));
      event({ type: "FileChange", id: call.heard, status: "completed", changes: { [path.join(dir, file)]: { type: "update", unified_diff: `${hunk.map((l) => (l === "@@" ? "@@ -1 +1 @@" : l)).join("\n")}\n`, move_path: null } } });
      call.ends("Exit code: 0\nWall time: 0 seconds\nOutput:\nSuccess. Updated the following files:\n");
      return run("PostToolUse", { ...call.input, tool_response: "Success" });
    },
    compacts: () => log("compacted", { message: "", replacement_history: [] }),
  };
}
// A test for both ways in which a model calls its tools.
function inBothForms(name, body) {
  test(name, () => body((dir, options) => codex(dir, options)));
  test(`${name} (a model that calls its tools itself)`, () => body((dir, options) => codex(dir, { ...options, scripts: false })));
}
const passes = (r, what) => assert.equal(r.blocked, false, `${what}: ${r.why}`);
const blocks = (r, why, what = String(why)) => { assert.equal(r.blocked, true, `${what} passed`); assert.match(r.why, why); };
const ADD = (file) => [`*** Add File: ${file}`, "+x"];
const EDIT = (file) => [`*** Update File: ${file}`, "@@", "-a", "+b"];

test("codex-edits-guarded: a patch that touches a protected file is blocked, whatever else it changes", () => {
  const dir = project();
  const s = codex(dir);
  for (const patch of [
    ADD("scripts/lib/new.mjs"), EDIT("scripts/lib/guard.mjs"), EDIT(path.join(dir, "workflow.config.json")), ["*** Delete File: .claude/settings.json"],
    [...ADD("src/one.js"), ...EDIT("src/app.js"), ...EDIT(".githooks/pre-push")],
    ["*** Update File: src/app.js", "*** Move to: scripts/lib/app.mjs", "@@", "-a", "+b"],
    ["*** Update File: scripts/lib/guard.mjs", "*** Move to: src/guard.mjs", "@@", "-a", "+b"],
  ]) blocks(s.patch(...patch), /protected path/, patch.join(" | "));
  for (const command of ["echo x > scripts/lib/guard.mjs", "rm .claude/settings.json", "git push origin main", "bash -lc 'cp a scripts/verify'"]) blocks(s.shell(command), /guard blocked/, command);
  passes(s.patch(...ADD("src/one.js"), ...EDIT("src/app.js")), "an ordinary patch");
  for (const command of ["ls -la", "node --test", "echo x > src/new.js", "cat scripts/lib/guard.mjs"]) passes(s.shell(command), command);
});

test("codex-edits-guarded: Codex's own settings, pmaster's skills for it, its records and the trust in hooks stay as they are", () => {
  const s = codex(project());
  for (const f of [".codex/hooks.json", ".codex/config.toml", "sub/.codex/config.toml", ".agents/skills/pmx-run/SKILL.md"]) {
    blocks(s.patch(...ADD(f)), /protected path/, f);
    blocks(s.shell(`echo x > ${f}`), /protected path/, f);
  }
  blocks(s.shell("rm -r .agents"), /protected path/);
  blocks(s.shell("mv .codex old"), /protected path/);
  passes(s.patch(...ADD(".agents/skills/mine/SKILL.md")), "a skill of the project's own");
  for (const command of [`echo x >> ${s.transcript}`, `echo x >> ${process.env.CODEX_HOME}/config.toml`, "codex exec --dangerously-bypass-hook-trust hi", "codex -c features.hooks=false exec hi", "codex exec --disable hooks hi", "codex features disable hooks", "codex exec --ignore-user-config hi", "CODEX_HOME=/tmp/x codex exec hi", "export CODEX_HOME=/tmp/x; codex exec hi", "codex exec -p other hi", "codex exec -C /tmp --add-dir . hi"]) blocks(s.shell(command), /guard blocked/, command);
  for (const command of ["codex --version", "codex exec 'explain the hooks'"]) passes(s.shell(command), command);
  assert.equal(decide({ tool_name: "Bash", tool_input: { command: "codex exec --profile work hi" } }, contextFor({ cwd: repo })), null, "a person's own profile, from Claude Code");
});

test("codex-edits-guarded: an edit a person has to allow is not made, and the reason says how to ask", () => {
  const dir = project();
  // Also in a terminal where Claude Code left its marks: the prompt it stands for is not there in Codex.
  Object.assign(process.env, { CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1" });
  try {
    const r = codex(dir).patch(...EDIT("scripts/lib/guard.mjs"));
    blocks(r, /git apply/);
    assert.match(r.why, /person/);
    assert.doesNotMatch(r.out, /permissionDecision/);
  } finally {
    delete process.env.CLAUDE_CODE_ENTRYPOINT;
    delete process.env.CLAUDE_CODE_SESSION_ATTENDED;
  }
});

inBothForms("codex-edits-guarded: a shell command is judged in the folder it runs in", (codex) => {
  const dir = project();
  const s = codex(dir);
  blocks(s.shell("echo x > guard.mjs", { workdir: "scripts/lib" }), /protected path/);
  blocks(s.shell("echo x > guard.mjs", { workdir: path.join(dir, "scripts/lib") }), /protected path/);
  passes(s.shell("echo x > guard.mjs", { workdir: "src" }), "the same name elsewhere");
  blocks(s.shell("ls", { recorded: false }), /folder/);
  const sub = codex(dir, { cwd: path.join(dir, "scripts") });
  blocks(sub.shell("echo x > lib/guard.mjs"), /protected path/, "a session opened in a sub-folder");
  blocks(sub.patch(...EDIT("lib/guard.mjs")), /protected path/, "a patch from a sub-folder");
});

inBothForms("codex-edits-guarded: ways around the hook are closed: a patch or a program in the shell, an open shell, .env files", (codex) => {
  const dir = project();
  const s = codex(dir);
  put(dir, ".env", "KEY=1\n");
  symlinkSync(".env", path.join(dir, "settings"));
  blocks(s.shell("apply_patch <<'P'\n*** Begin Patch\n*** Add File: a\n+x\n*** End Patch\nP"), /apply_patch/);
  blocks(s.shell("bash -c 'cd src && apply_patch < ../p'"), /apply_patch/);
  blocks(s.shell("bash", { tty: true }), /tty/);
  blocks(s.shell("import os", { shell: "/usr/bin/python3" }), /shell/);
  for (const command of ["cat .env", "cat ./.env.local", "cat .env*", "cat < .env", "source .env", "echo K=2 >> .env", "cp .env x", "bash -c 'cat .env'", "cat settings", "grep -r KEY .", "git show HEAD:.env", "git show :.env", "git diff HEAD:.env HEAD:apps/.env", "git grep --no-index KEY",
    "find . -name .env -exec cat {} \\;", "find . -name '.env*' | xargs cat", "find . -type f -exec grep KEY {} +", "ls .env | xargs -n 1 cat", "cat $(find . -name .env)", "find . -name .env | while read -r f; do cat \"$f\"; done", "echo $(<.env)", "ls -a | xargs cat", "git hash-object -w .env", "git archive HEAD .env", "fd -H env -x cat", "sed --expression=p .env", "jq -R . .env", "cat {.env,x}"]) blocks(s.shell(command), /\.env/, command);
  blocks(s.patch(...ADD(".env")), /\.env/);
  for (const command of ["cat .env.example", "echo .env >> .gitignore", "git check-ignore .env", "ls -a .env", "grep -rn KEY src", "find . -name '*.js' -exec grep -n a {} +", "find . -type f ! -name '.env*' | xargs grep -n a", "find . -name .env", "find src -type f | xargs wc -l", "git show HEAD:src/app.js", "git grep KEY",
    "test -f .env && find src -name '*.js' | xargs cat", "ls -a | grep env", "ls | xargs wc -l", "fd -H -e js -x wc -l", "fd orders src", "git rm --cached .env"]) passes(s.shell(command), command);
  for (const command of ["ls -l | awk '{print $5}'", "awk '{print $1, $2}' src/app.js", "jq '{name, version}' package.json", "jq '.*' package.json", "jq .env package.json", "sed -n '/.env/p' src/app.js", `curl -s localhost:3000/orders -d '{"name": "kim", "n": 1}'`,
    "gh pr list --json number --jq '.[] | {a: .b}'", "docker inspect -f '{{ .State.Status }}' x", "git log --grep='.*'", "gh api graphql -f query='{ viewer { login } }'"]) passes(s.shell(command), command);
  assert.match(s.shell("cat src/app.js .env.local").why, /"\.env\.local"/, "the reason names the word");
});

test("codex-edits-guarded: a script that calls a command is read for its folder, and one that hides it is blocked", () => {
  const dir = project();
  const s = codex(dir);
  const WRITE = "echo x > guard.mjs";
  const cmd = JSON.stringify(WRITE);
  const both = `await Promise.all([tools.exec_command({cmd: ${cmd}, workdir: "scripts/lib"}), tools.exec_command({cmd: "ls", workdir: "src"})]);`;
  blocks(s.shell(WRITE, { script: both }), /protected path/, "one of several calls");
  passes(s.shell("ls", { script: both }), "the other call of the same script");
  passes(s.shell("ls src", { script: 'const list = (d) => tools.exec_command({ cmd: `ls ${d}`, yield_time_ms: 1000 });\nfor (const d of ["src"]) text((await list(d)).output); // each' }), "a command the script puts together");
  blocks(s.shell(WRITE, { script: 'const run = (cmd) => tools.exec_command({ cmd, workdir: "scripts/lib" }); await run("echo x > " + "guard.mjs");' }), /protected path/, "a command put together, in a named folder");
  for (const script of [
    `const w = "scripts/lib"; await tools.exec_command({cmd: ${cmd}, workdir: w});`,
    `await tools.exec_command({cmd: ${cmd}, ...load("where")});`,
    `const o = {cmd: ${cmd}, workdir: "scripts/lib"}; await tools.exec_command(o);`,
    `const run = tools.exec_command; await run({cmd: ${cmd}, workdir: "scripts/lib"});`,
    `await tools["exec_command"]({cmd: ${cmd}, workdir: "scripts/lib"});`,
    `await tools.exec_command({cmd: ${cmd}, tty: Boolean(1)});`,
    `await tools.exec_command({cmd: ${cmd}`,
  ]) blocks(s.shell(WRITE, { script }), /written out as plain values/, script);
  // Ordinary JavaScript around a plain call says nothing about its folder.
  const plain = `const r = await tools.exec_command({cmd: ${cmd}, workdir: "src"});`;
  for (const around of ["text(`${(Date.now() - t) / 1000}s ${r.output}`);", "text(String((r.output.length) / 2));", "if (r) /['\"]/.test(r.output);", "const half = Math.round(a) / b; // '", "for (const x of [1]) { text(x / 2) }"]) passes(s.shell(WRITE, { script: `const t = Date.now(); ${plain} ${around}` }), around);
  passes(s.shell(WRITE, { script: `await tools?.exec_command?.({cmd: ${cmd}, workdir: "src"});` }), "an optional call");
  blocks(s.shell(WRITE, { script: `await tools?.exec_command?.({cmd: ${cmd}, workdir: "scripts/lib"});` }), /protected path/, "an optional call elsewhere");
  blocks(s.shell(WRITE, { script: `${plain} if (r) { t() } /x/.test(r);` }), /no \/ right after a }/, "what cannot be told apart is named");
  for (const made of ["eval(x)", "Function(x)()", "globalThis[x]", "(() => {}).constructor(x)()"]) blocks(s.shell(WRITE, { script: `${plain} ${made};` }), /written out as plain values/, made);
  // A script that still runs in the background may make the call too; one that ended may not.
  const old = codex(dir);
  const waits = old.shellCall(WRITE, { workdir: "scripts/lib" });
  const here = old.shellCall(WRITE, { workdir: "src" });
  old.log("response_item", { type: "custom_tool_call_output", call_id: waits.id, output: [{ type: "input_text", text: "Script running with cell ID 7\nWall time 1 seconds\nOutput:\n" }] });
  blocks(old.run("PreToolUse", here.input), /protected path/, "while the other script runs");
  old.log("response_item", { type: "function_call", name: "wait", call_id: "w1", arguments: JSON.stringify({ cell_id: "7" }) });
  old.log("response_item", { type: "function_call_output", call_id: "w1", output: [{ type: "input_text", text: "Script completed\nWall time 1 seconds\nOutput:\n" }] });
  passes(old.run("PreToolUse", here.input), "after it ended");
});

test("codex-edits-guarded: a script that was interrupted or left running does not close the shell for the rest of the session", () => {
  const HARD = "if (a) { b() } /x/.test(c); await tools.wait_agent({ n });";
  const says = (s, type, id, output) => s.log("response_item", { type, call_id: id, output });
  const waits = (s, id, cell, more = {}) => s.log("response_item", { type: "function_call", name: "wait", call_id: id, arguments: JSON.stringify({ cell_id: cell, ...more }) });
  const left = () => { const s = codex(project()); return { s, id: s.shellCall("x", { script: HARD }).id }; };

  const stopped = left();
  says(stopped.s, "custom_tool_call_output", stopped.id, "aborted by user after 3.2s");
  passes(stopped.s.shell("ls"), "interrupted");
  const killed = left();
  blocks(killed.s.shell("ls"), /cannot be read/, "it may make this call");
  killed.s.log("event_msg", { type: "task_started", turn_id: "t2" });
  passes(killed.s.shell("ls"), "a turn that ended without a word of it");

  const { s, id } = left();
  says(s, "custom_tool_call_output", id, [{ type: "input_text", text: "Script running with cell ID 4\nWall time 1 seconds\nOutput:\n" }]);
  s.log("event_msg", { type: "task_started", turn_id: "t2" });
  blocks(s.shell("ls"), /cell 4 .*terminate: true/, "it still runs, and the reason says how to end it");
  const again = left();
  says(again.s, "custom_tool_call_output", again.id, "Script running with cell ID 1\nWall time 1 seconds\nOutput:\n");
  again.s.log("event_msg", { type: "task_started", turn_id: "t2" });
  says(again.s, "custom_tool_call_output", again.s.shellCall("x", { workdir: "src" }).id, "Script running with cell ID 1\nWall time 1 seconds\nOutput:\n");
  passes(again.s.shell("ls"), "a session opened again gives the same number to another script");
  waits(s, "w1", "4");
  says(s, "function_call_output", "w1", "aborted by user after 1.0s");
  blocks(s.shell("ls"), /cell 4/, "only the wait was interrupted");
  waits(s, "w2", "4", { terminate: true });
  says(s, "function_call_output", "w2", "Script terminated\nWall time 0.0 seconds\nOutput:\n");
  passes(s.shell("ls"), "ended");
});

test("codex-edits-guarded: a file is not hidden in a patch by a blank that only Codex skips", () => {
  const s = codex(project());
  blocks(s.patch(...ADD("src/ok.js"), "\u0085*** Add File: scripts/lib/new.mjs", "+x"), /protected path/);
  blocks(s.patch(...ADD("src/ok.js"), "\u200b*** Add File: scripts/lib/new.mjs", "+x"), /patch could not be read/);
  passes(s.patch(...ADD("src/ok.js"), "+*** Add File: scripts/lib/new.mjs"), "the same words as text of the file");
});

test("codex-edits-guarded: what cannot be judged is blocked, and so is every call when the hook itself fails", () => {
  const dir = project();
  const s = codex(dir);
  blocks(s.tool("apply_patch", { command: "nothing of a patch" }), /patch/);
  blocks(s.tool("apply_patch", {}), /patch/);
  blocks(s.tool("Bash", {}), /guard|command/);
  blocks(s.tool("Write", { file_path: "a" }), /know/);
  const groups = JSON.parse(read(dir, ".codex/hooks.json")).hooks.PreToolUse;
  const bad = groups.flatMap((g) => g.hooks).map((h) => spawnSync("sh", ["-c", h.command], { cwd: dir, encoding: "utf8", input: "{" }));
  assert.ok(bad.some((r) => r.status === 2), "input that is not JSON");
  put(dir, "scripts/lib/codex/hook.mjs", "throw new Error('broken');\n");
  assert.equal(s.shell("ls").blocked, true, "a hook that crashes");
  rmSync(path.join(dir, "scripts/lib/codex/hook.mjs"));
  assert.equal(s.shell("ls").blocked, true, "a hook that is gone");
  for (const h of groups.flatMap((g) => g.hooks)) assert.ok(h.timeout >= 60, "Codex runs the command when a hook takes too long");
});

test("codex-edits-guarded: checks that do not finish block the call before Codex's time is up", () => {
  const dir = project();
  const hooks = JSON.parse(read(dir, ".codex/hooks.json"));
  for (const h of hooks.hooks.PreToolUse.flatMap((g) => g.hooks)) h.timeout = 16; // 4 seconds are left for a busy machine
  put(dir, ".codex/hooks.json", JSON.stringify(hooks));
  // It never ends, and neither does a program it started that holds its output.
  put(dir, "scripts/lib/codex/events.mjs", "import { spawn } from 'node:child_process';\nspawn('sleep', ['60'], { stdio: 'inherit' });\nfor (;;);\n");
  blocks(codex(dir).shell("ls"), /did not finish in 12 seconds/);
});

test("codex-edits-guarded: MCP tools go through the guard", () => {
  const s = codex(project());
  blocks(s.tool("mcp__files__write_file", { path: "scripts/lib/guard.mjs", content: "x" }), /protected path/);
  blocks(s.tool("mcp__files__read_file", { path: ".env" }), /\.env/);
  passes(s.tool("mcp__files__write_file", { path: "src/app.js", content: "x" }), "an ordinary file");
});

test("codex-plan-first: code stays closed until the plan is approved, for a patch and for the shell", () => {
  const s = codex(withFeature("- 2026-12-30 task: T-001 (feature)\n"));
  blocks(s.patch(...ADD("src/orders.js")), /not approved/);
  blocks(s.patch(...ADD("product/notes.md"), ...ADD("src/orders.js")), /not approved/);
  blocks(s.shell("echo x > src/orders.js"), /not approved/);
  blocks(s.shell("echo x > orders.js", { workdir: "src" }), /not approved/);
  passes(s.shell("echo x > notes.md", { workdir: "product" }), "a plan file");
  const approved = codex(withFeature());
  approved.reads("cat product/features/orders/intent.md; cat product/features/orders/acceptance.json; cat product/features/orders/progress.md");
  passes(approved.patch(...ADD("src/orders.js")), "after the approval");
  passes(approved.shell("echo x > src/orders.js"), "after the approval, in the shell");
});

inBothForms("codex-docs-read: code that needs a doc is closed until the whole doc was read", (codex) => {
  const dir = withRules();
  const patch = (s) => s.patch(...ADD("src/orders/new.js"));
  const s = codex(dir);
  blocks(patch(s), /orders\.md.*not read/);
  blocks(s.shell("echo x > src/orders/new.js"), /orders\.md/);
  assert.doesNotMatch(patch(s).why, /Read tool/, "Codex has no Read tool");
  s.reads(`sed -n '1,20p' ${RULES_PAGE}`);
  blocks(patch(s), /only lines 1-20/);
  s.reads(`sed -n '21,$p' ${RULES_PAGE}`);
  passes(patch(s), "read in two parts");
  for (const command of [`cat ${RULES_PAGE}`, `cat src/app.js ${RULES_PAGE} src/app.js`, `cat -n ${RULES_PAGE}`, `nl -ba ${RULES_PAGE}`, "cd docs/wiki/architecture && cat orders.md"]) {
    const one = codex(dir);
    one.reads(command);
    passes(patch(one), command);
  }
  const names = codex(dir);
  names.reads(`ls ${RULES_PAGE}; wc -l ${RULES_PAGE}; grep -c 규칙 ${RULES_PAGE}`);
  blocks(patch(names), /orders\.md/, "naming the doc is not reading it");
});

inBothForms("codex-docs-read: a doc that changed after it was read is read again, the agent's own change is not", (codex) => {
  const change = { added: (t) => t.replace("규칙 9:", "규칙 8-1: 새 규칙\n규칙 9:"), changed: (t) => t.replace("규칙 20: ", "규칙 20: 이제는 "), removed: (t) => t.replace(/규칙 20:.*\n/, "") };
  for (const [what, by] of Object.entries(change)) {
    const dir = withRules();
    const s = codex(dir);
    s.reads(`cat ${RULES_PAGE}`);
    writeFileSync(path.join(dir, RULES_PAGE), by(RULES));
    blocks(s.patch(...ADD("src/orders/new.js")), /orders\.md/, `a line ${what} by someone else`);
    s.reads(`cat ${RULES_PAGE}`);
    passes(s.patch(...ADD("src/orders/new.js")), `read again, a line ${what}`);
  }
  const dir = withRules();
  const s = codex(dir);
  s.reads(`cat ${RULES_PAGE}`);
  const line = (n) => `규칙 ${n}: 주문은 ${n}번 확인한다.`;
  s.applies(RULES_PAGE, (t) => t.replace(line(9), "규칙 9: 내가 고침").replace(`${line(20)}\n`, ""), "@@", ` ${line(8)}`, `-${line(9)}`, "+규칙 9: 내가 고침", ` ${line(10)}`, "@@", ` ${line(19)}`, `-${line(20)}`, ` ${line(21)}`);
  passes(s.patch(...ADD("src/orders/new.js")), "its own change");
});

inBothForms("codex-docs-read: after the conversation is compacted the doc is read again", (codex) => {
  const s = codex(withRules());
  s.reads(`cat ${RULES_PAGE}`);
  s.compacts();
  blocks(s.patch(...ADD("src/orders/new.js")), /not read/);
  s.reads(`cat ${RULES_PAGE}`);
  passes(s.patch(...ADD("src/orders/new.js")), "read after it");
});

test("codex-docs-read: a doc counts as read when the script showed it, in whatever form", () => {
  const dir = withRules();
  const patch = (s) => s.patch(...ADD("src/orders/new.js"));
  const scripted = (options) => { const one = codex(dir); one.reads(`cat ${RULES_PAGE}`, options); return patch(one); };
  passes(scripted({ shown: (out) => JSON.stringify({ chunk_id: "1", exit_code: 0, output: out }) }), "the whole result as JSON");
  passes(scripted({ script: `const [a] = await Promise.all([tools.exec_command({cmd: "cat ${RULES_PAGE}"})]); text("the rules:\\n" + a.output);`, shown: (out) => `the rules:\n${out}` }), "with words before it");
  blocks(scripted({ shown: () => "exit 0" }), /not read/, "a script that keeps the output to itself");
});

test("codex-docs-read: what a script in the background shows later counts too", () => {
  const s = codex(withRules());
  const call = s.shellCall(`cat ${RULES_PAGE}`);
  const says = (type, id, ...texts) => s.log("response_item", { type, call_id: id, output: texts.map((text) => ({ type: "input_text", text })) });
  const HEAD = "\nWall time 1 seconds\nOutput:\n";
  const lines = RULES.split("\n");
  says("custom_tool_call_output", call.id, `Script running with cell ID 3${HEAD}`, lines.slice(0, 20).join("\n"));
  s.log("response_item", { type: "function_call", name: "wait", call_id: "w1", arguments: JSON.stringify({ cell_id: "3" }) });
  says("function_call_output", "w1", `Script completed${HEAD}`, lines.slice(20).join("\n"));
  passes(s.patch(...ADD("src/orders/new.js")), "both parts");
});

test("codex-docs-read: a record that cannot be read blocks nothing here, and both the AI and the person hear it", () => {
  const dir = withRules();
  const s = codex(dir);
  const r = s.run("PreToolUse", { tool_name: "apply_patch", tool_use_id: "x", transcript_path: path.join(dir, "none.jsonl"), tool_input: { command: ["*** Begin Patch", ...ADD("src/orders/new.js"), "*** End Patch"].join("\n") } });
  passes(r, "no record");
  assert.ok(r.said.some((o) => /orders\.md/.test(o.systemMessage) && /orders\.md/.test(o.hookSpecificOutput?.additionalContext)), JSON.stringify(r.said));
  blocks(s.run("PreToolUse", { tool_name: "apply_patch", tool_use_id: "x", transcript_path: null, tool_input: { command: ["*** Begin Patch", ...ADD("scripts/lib/x.mjs"), "*** End Patch"].join("\n") } }), /protected path/, "the guard does not need the record");
});

test("codex-docs-read: a changed wiki page rebuilds the index, and the session starts with the list of docs", () => {
  const dir = withRules();
  const s = codex(dir);
  s.applies(RULES_PAGE, (t) => t.replace("description: 주문 규칙", "description: 주문과 환불 규칙"), "@@", "-description: 주문 규칙", "+description: 주문과 환불 규칙");
  assert.match(read(dir, "docs/wiki/index.md"), /주문과 환불 규칙/);
  const start = s.run("SessionStart", { source: "startup" }).out;
  assert.match(start, /orders\.md/);
  assert.doesNotMatch(start, /Read tool/);
});

test("codex-stage-and-stop: every prompt gets the stage, also from a sub-folder, and $pmx-status answers without the model", () => {
  const dir = withFeature();
  for (const cwd of [dir, path.join(dir, "src")]) {
    const s = codex(dir, { cwd });
    assert.match(s.run("UserPromptSubmit", { prompt: "go on" }).out, /pmaster stage: T-001/);
    const list = s.run("UserPromptSubmit", { prompt: "$pmx-status" }).said.find((o) => o.decision === "block");
    assert.match(list?.reason ?? "", /T-001/);
  }
  assert.doesNotMatch(codex(dir).run("UserPromptSubmit", { prompt: "what is $pmx-status" }).out, /"decision"/);
});

test("codex-stage-and-stop: a task whose verify fails cannot end, and the reason says what failed", () => {
  const s = codex(withFeature(APPROVED, "echo orders are broken; exit 1"));
  const answer = s.run("Stop", { stop_hook_active: false, last_assistant_message: "done" }).said.find((o) => o.decision === "block");
  assert.match(answer?.reason ?? "", /scripts\/verify: /);
  assert.match(answer.reason, /orders-1/);
  assert.equal(codex(project()).run("Stop", { stop_hook_active: false }).out.trim(), "", "without a task the turn may end");
});

test("codex-stage-and-stop: where pmaster's hooks did not run, verify and land refuse and say how to turn them on", () => {
  const dir = withFeature();
  const runs = (script, env) => spawnSync(path.join(dir, "scripts", script), [], { cwd: dir, encoding: "utf8", env: { ...process.env, ...env } });
  for (const script of ["verify", "land"]) {
    const r = runs(script, IN_CODEX);
    assert.notEqual(r.status, 0, script);
    assert.match(r.stdout + r.stderr, /\/hooks/, script);
  }
  assert.doesNotMatch(runs("verify", {}).stdout, /\/hooks/, "outside Codex nothing is asked");
  assert.doesNotMatch(runs("verify", { ...IN_CODEX, CLAUDECODE: "1" }).stderr, /\/hooks/, "a Claude Code session started from a Codex shell has hooks of its own");
  const off = (what) => assert.match(runs("verify", IN_CODEX).stderr, /\/hooks/, what);
  const s = codex(dir);
  s.run("SessionStart", { source: "startup" });
  s.run("UserPromptSubmit", { prompt: "go on" });
  off("Codex trusts each hook by itself: the others say nothing about the check before a call");
  s.shell("scripts/verify");
  const after = runs("verify", IN_CODEX);
  assert.doesNotMatch(after.stdout + after.stderr, /\/hooks/);
  assert.match(runs("verify", { CODEX_THREAD_ID: "another", CODEX_SESSION_ID: "another" }).stderr, /\/hooks/, "another session's hooks say nothing about this one");
  const [name] = readdirSync(path.join(dir, ".git/pmaster/codex"));
  const trace = JSON.parse(read(dir, `.git/pmaster/codex/${name}`));
  put(dir, `.git/pmaster/codex/${name}`, JSON.stringify({ ...trace, at: trace.at - 2 * 60 * 60 * 1000 }));
  off("an old trace, as after a session was opened again");
  s.shell("scripts/verify");
  put(dir, ".codex/hooks.json", "{}");
  off("the hooks changed since");
});

const frontMatter = (text) => /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
const described = (text) => /^description: (.*)$/m.exec(frontMatter(text))?.[1];
test("codex-finds-the-flow: Codex finds pmx-run and the judge, which read the files Claude Code uses", () => {
  const [forCodex, own] = [".agents", ".claude"].map((d) => read(repo, `${d}/skills/pmx-run/SKILL.md`));
  assert.equal(described(forCodex), described(own));
  assert.match(forCodex, /\.claude\/skills\/pmx-run\/SKILL\.md/);
  assert.ok(forCodex.length < own.length / 4, "no copy of the procedure");
  const judge = read(repo, ".codex/agents/judge.toml");
  assert.match(judge, /^name = "judge"$/m);
  assert.match(judge, /\.claude\/agents\/judge\.md/);
});

test("codex-finds-the-flow: pmx-run and AGENTS.md say what is different in Codex", () => {
  assert.match(read(repo, ".claude/skills/pmx-run/SKILL.md"), /codex\.md/);
  const guide = read(repo, ".claude/skills/pmx-run/codex.md");
  for (const word of ["AskUserQuestion", "Agent tool", "spawn_agent", "Read tool", "require_escalated", "git commit", "scripts/review", "apply_patch"]) assert.ok(guide.includes(word), word);
  const rules = read(repo, "AGENTS.md");
  assert.match(rules, /Codex[\s\S]{0,400}pmaster stage:[\s\S]{0,400}\/hooks/);
  assert.ok(Buffer.byteLength(rules) < 32 * 1024, "Codex cuts AGENTS.md at 32 KiB");
});

test("codex-is-not-a-person: the commands that take a person's answer refuse inside Codex", () => {
  const dir = project();
  const runs = (args, env) => spawnSync(path.join(repo, "scripts", args[0]), args.slice(1), { cwd: dir, encoding: "utf8", env: { ...process.env, ...env } });
  for (const what of [["ai"], ["auto", "on"], ["github"], ["reviewer"]]) {
    const r = runs(["pmx-config", ...what], IN_CODEX);
    assert.equal(r.status, 2, what.join(" "));
    assert.match(r.stderr, /only a person/, what.join(" "));
  }
  assert.match(runs(["pmx-config", "reviewer"], { CLAUDECODE: "1" }).stderr, /only a person/);
  assert.match(runs(["pmx-config", "reviewer"], {}).stderr, /in a terminal/, "without a terminal nobody answers");
  for (const env of [IN_CODEX, { CLAUDECODE: "1" }]) assert.match(runs(["pmx-update", "--yes", "000000000000"], env).stderr, /applying \(--yes\) is refused/);
  const s = codex(dir);
  for (const command of ["scripts/pmx-config reviewer", "tmux send-keys 'scripts/pmx-config reviewer' Enter", "node -e 'import(\"./scripts/lib/review/claude-reviewer.mjs\").then((m) => m.saveClaudeAnswer(\".\", \"yes\", {}))'"]) blocks(s.shell(command), /person/, command);
});

test("codex-is-not-a-person: a .env file that may be committed is committed by a person, not in Codex", () => {
  const dir = project({ "workflow.config.json": JSON.stringify({ committedEnvFiles: [".env.prod"] }) });
  const bin = tempDir("codex-bin-");
  put(bin, "gitleaks", "#!/bin/sh\ncat > /dev/null\nexit 0\n", 0o755);
  put(dir, ".env.prod", "PUBLIC=1\n");
  git(dir, "add", ".env.prod");
  const commit = (env) => spawnSync(path.join(dir, ".githooks/pre-commit"), { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, ...env } });
  assert.equal(commit({}).status, 0, commit({}).stderr);
  assert.equal(commit(IN_CODEX).status, 1);
  assert.match(commit(IN_CODEX).stderr, /\.env\.prod/);
});

test("codex-is-not-a-person: a command that takes away the mark of an AI session is blocked", () => {
  const s = codex(project());
  for (const command of ["unset CODEX_THREAD_ID", "env -u CODEX_THREAD_ID git commit", "CODEX_THREAD_ID= git commit", "CODEX_THREAD''_ID= git commit", "export -n CODEX_THREAD_ID", "env -i git commit", "node -e 'delete process.env.CODEX_THREAD_ID'"]) blocks(s.shell(command), /CODEX_THREAD_ID/, command);
  passes(s.shell("echo $CODEX_THREAD_ID"), "reading it");
});

// A PATH folder with a gitleaks stub (finds only TOPSECRET) and a claude that records each call.
const SUBSCRIPTION = `echo '{"loggedIn":true,"authMethod":"claude.ai"}'`;
const OPINION = `echo '{"type":"result","subtype":"success","is_error":false,"result":"claude says: missing error case"}'`;
function tools({ login = SUBSCRIPTION, answer = OPINION, installed = true, scanner = true } = {}) {
  const bin = tempDir("codex-tools-");
  const log = path.join(bin, "log");
  mkdirSync(log);
  if (scanner) put(bin, "gitleaks", "#!/bin/sh\nif grep -q TOPSECRET; then exit 3; fi\nexit 0\n", 0o755);
  symlinkSync(process.execPath, path.join(bin, "node"));
  if (installed) put(bin, "claude", `#!/bin/sh\nif [ "$1" = auth ]; then\n${login}\nexit\nfi\nprintf '%s\\n' "$@" > "${log}/args"\nenv > "${log}/env"\npwd > "${log}/folder"\nls -A > "${log}/files"\ncat > "${log}/prompt"\n${answer}\n`, 0o755);
  const of = (name) => (existsSync(path.join(log, name)) ? read(log, name) : null);
  return { path: `${bin}:/usr/bin:/bin`, of, called: () => readdirSync(log).length > 0 };
}
const changed = (files = {}) => { const dir = withFeature(); for (const [f, t] of Object.entries({ "src/app.js": "export const a = 2;\n", ...files })) put(dir, f, t); return dir; };
const review = (dir, fake, { env = IN_CODEX, args = ["code", "orders", "--reviewers", "3"] } = {}) => {
  const r = spawnSync(path.join(repo, "scripts", "review"), args, { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: fake.path, ANTHROPIC_API_KEY: "sk-ant-secret", ...env } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const seatsOf = (text) => [...text.matchAll(/^\| ([a-z]+-\d+) \| [^|]+ \| [^|]+ \| ([^|]+?) \| ([^|]*?) \|$/gm)].map(([, id, by, note]) => ({ id, by, note }));
async function answers(dir, typed, env = process.env) {
  const { reviewerSetup } = await import("../lib/pmx-config.mjs");
  const [input, output] = [new PassThrough(), new PassThrough()];
  let shown = "";
  output.on("data", (d) => { shown += d; });
  input.end(`${typed}\n`);
  await reviewerSetup(dir, { input, output, env });
  return shown;
}

test("claude-asked-in-codex: without an answer nothing goes to Claude, and the command that answers is told once", () => {
  const dir = changed();
  const fake = tools();
  const first = review(dir, fake);
  assert.equal(fake.called(), false);
  assert.deepEqual([...new Set(seatsOf(first).map((s) => s.by))], ["Codex sub-agent"]);
  assert.match(first, /scripts\/pmx-config reviewer/);
  assert.match(first, /spawn_agent/);
  assert.doesNotMatch(first, /Agent tool|Claude sub-agent/);
  assert.doesNotMatch(review(dir, fake), /pmx-config reviewer/, "no second time");
  const inClaude = review(changed(), fake, { env: { CLAUDECODE: "1" } });
  assert.deepEqual([...new Set(seatsOf(inClaude).map((s) => s.by))], ["Claude sub-agent"]);
  assert.doesNotMatch(inClaude, /pmx-config reviewer/);
});

test("claude-asked-in-codex: the person sees what is sent, where, and what it uses, before answering; Enter is no", async () => {
  const dir = changed();
  const shown = await answers(dir, "");
  const question = shown.slice(0, shown.lastIndexOf("(y/N)"));
  for (const word of [/Anthropic/, /기획 글|바뀐 코드/, /사용량/]) assert.match(question, word);
  const fake = tools();
  review(dir, fake);
  assert.equal(fake.called(), false);
});

test("claude-asked-in-codex: yes gives Claude one seat, no takes it away, and the answers about Codex and Claude live side by side", async () => {
  const { saveAnswer, savedAnswer } = await import("../lib/review/subscription.mjs");
  const dir = changed();
  saveAnswer(dir, "no");
  await answers(dir, "y");
  assert.equal(savedAnswer(dir)?.codex, "no");
  const fake = tools();
  const seats = seatsOf(review(dir, fake));
  assert.equal(seats.filter((s) => /^Claude/.test(s.by)).length, 1);
  assert.match(seats.find((s) => s.id === "bugs-1").by, /Codex sub-agent/, "who looks for problems runs the code");
  saveAnswer(dir, "yes");
  assert.equal(seatsOf(review(dir, fake)).filter((s) => /^Claude/.test(s.by)).length, 1, "an answer about Codex leaves this one");
  await answers(dir, "n");
  assert.equal(savedAnswer(dir)?.codex, "yes");
  assert.equal(seatsOf(review(dir, tools())).filter((s) => /^Claude/.test(s.by)).length, 0);
});

test("claude-asked-in-codex: autonomous work sends nothing to Claude, and no caller makes up a person's answer", async () => {
  const { claudeAnswer, saveClaudeAnswer } = await import("../lib/review/claude-reviewer.mjs");
  const dir = changed();
  Object.assign(process.env, IN_CODEX);
  try {
    assert.throws(() => saveClaudeAnswer(dir, "yes", { HOME: process.env.HOME, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME }), /only a person/);
  } finally {
    for (const k of Object.keys(IN_CODEX)) delete process.env[k];
  }
  assert.equal(claudeAnswer(dir), null);
  await answers(dir, "y");
  const fake = tools();
  review(dir, fake, { env: { ...IN_CODEX, PMX_AUTO_RUN: "20261230-000000" } });
  assert.equal(fake.called(), false);
  review(dir, fake);
  assert.equal(fake.called(), true, "the same review outside autonomous work");
});

test("claude-asked-in-codex: a project's config cannot turn Claude on, whatever the person answered", async () => {
  const entry = { name: "Claude subscription", provider: "claude", subscription: true };
  const dir = changed({ "workflow.config.json": JSON.stringify({ crossReview: { enabled: true, reviewers: [entry] } }) });
  for (const typed of [null, "n", "y"]) {
    if (typed) await answers(dir, typed);
    const fake = tools();
    const r = spawnSync(path.join(repo, "scripts", "cross-review"), ["code", "orders"], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: fake.path } });
    assert.equal(fake.called(), false, `answer ${typed}: ${r.stdout}`);
    assert.match(r.stdout + r.stderr, /unknown provider/);
  }
});

test("claude-asked-in-codex: Claude answers without tools, in an empty folder and without an API key", async () => {
  const dir = changed();
  await answers(dir, "y");
  const fake = tools();
  const text = review(dir, fake);
  assert.match(text, /claude says: missing error case/);
  assert.deepEqual(fake.of("args").split("\n").slice(0, -1), ["-p", "--output-format", "json", "--tools", "", "--disallowedTools", "mcp__*", "--strict-mcp-config", "--setting-sources", "project", "--no-session-persistence", "--disable-slash-commands"]);
  assert.equal(fake.of("files"), "");
  assert.ok(!fake.of("folder").includes("shop"));
  assert.doesNotMatch(fake.of("env"), /ANTHROPIC|sk-ant|CODEX_THREAD_ID/);
  assert.match(fake.of("prompt"), /export const a = 2/);
});

test("claude-asked-in-codex: Codex takes the seat when Claude cannot, and the record says why", async () => {
  const dir = changed();
  await answers(dir, "y");
  for (const [fake, why] of [
    [tools({ login: `echo '{"loggedIn":true,"authMethod":"api_key"}'` }), /API/],
    [tools({ login: `echo '{"loggedIn":false,"authMethod":"none"}'; exit 1` }), /not logged in/],
    [tools({ installed: false }), /not installed/],
    [tools({ answer: "echo limit reached >&2; exit 1" }), /exit 1/],
    [tools({ answer: `echo '{"type":"result","is_error":true,"result":"usage limit"}'` }), /usage limit/],
    [tools({ answer: "echo hello" }), /answer/],
  ]) {
    const seats = seatsOf(review(dir, fake));
    assert.deepEqual([...new Set(seats.map((s) => s.by))], ["Codex sub-agent"], String(why));
    assert.match(seats.map((s) => s.note).join(), why);
    if (/API|logged/.test(String(why))) assert.equal(fake.called(), false, "not called");
  }
  assert.match(read(dir, "product/features/orders/cross-review.md"), /replaced Claude/);
});

test("claude-asked-in-codex: with a secret in the change, or no way to look for one, nothing is sent", async () => {
  const dir = changed({ "src/key.js": "const k = 'TOPSECRET';\n" });
  await answers(dir, "y");
  for (const fake of [tools(), tools({ scanner: false })]) {
    assert.match(review(dir, fake), /not sent/);
    assert.equal(fake.called(), false);
  }
});

const FOR_CODEX = [".codex/hooks.json", ".codex/agents/judge.toml", ".agents/skills/pmx-run/SKILL.md", ".claude/skills/pmx-run/codex.md", "scripts/lib/codex/hook.mjs"];
test("codex-in-projects: a new project and a connected one get Codex's files, as pmaster's own", async () => {
  const { adoptProject, initProject, record } = await import("./pmx-update-helpers.mjs");
  for (const dir of [initProject(), adoptProject()]) {
    for (const f of FOR_CODEX) {
      assert.ok(existsSync(path.join(dir, f)), f);
      assert.ok(record(dir).files[f], `${f} is in the record`);
      assert.equal(git(dir, "ls-files", f), f, `${f} is in git`);
    }
  }
});

test("codex-in-projects: an update adds them, and leaves a project's own hooks for Codex alone and says what that means", async () => {
  const { commitAll, commitTag, initProject, sourceWith, tmp, update } = await import("./pmx-update-helpers.mjs");
  const old = sourceWith("v1.3.0", (d) => { for (const f of [".codex", ".agents"]) rmSync(path.join(d, f), { recursive: true }); });
  const next = path.join(tmp(), "pmaster");
  spawnSync("git", ["clone", "-q", old, next]);
  for (const f of [".codex", ".agents"]) cpSync(path.join(repo, f), path.join(next, f), { recursive: true });
  commitTag(next, "v1.4.0");
  const args = ["--source", next, "--to", "v1.4.0"];
  const plain = initProject({ src: old, tag: "v1.3.0" });
  assert.ok(!existsSync(path.join(plain, ".codex")));
  const p = update(plain, args);
  assert.equal(p.status, 0, p.stderr);
  for (const f of FOR_CODEX.slice(0, 3)) assert.match(p.stdout, new RegExp(`^\\s*add ${f.replaceAll(".", "\\.")}$`, "m"));

  put(plain, ".codex/hooks.json", '{"hooks":{}}\n');
  commitAll(plain);
  const q = update(plain, args);
  assert.doesNotMatch(q.stdout, /^\s*(add|replace) \.codex\/hooks\.json$/m);
  assert.match(q.stdout, /\.codex\/hooks\.json.*Codex/, "says that pmaster's checks do not run in Codex");
});

test("codex-in-projects: connecting a project that has its own hooks for Codex changes nothing and says so", async () => {
  const { at, env, source, tmp } = await import("./pmx-update-helpers.mjs");
  const dir = path.join(tmp(), "shop");
  put(dir, ".codex/hooks.json", '{"hooks":{}}\n');
  put(dir, "README.md", "# shop\n");
  git(dir, "init", "-q", "-b", "main");
  git(dir, "remote", "add", "origin", "https://github.com/someone/shop.git");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "base");
  const r = spawnSync(path.join(at(source(), "v1.1.0"), "scripts", "pmx-init"), ["--adopt", dir, "--yes"], { encoding: "utf8", env });
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /\.codex\/hooks\.json/);
  assert.equal(read(dir, ".codex/hooks.json"), '{"hooks":{}}\n');
});
