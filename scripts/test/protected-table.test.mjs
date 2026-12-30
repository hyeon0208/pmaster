// protected-table (T-030): the protected-path table is the one source of the CODEOWNERS lines, nothing exports its bare
// patterns, and the files the checks really load, recorded while they run, all carry the ⚠ line.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as guard from "../lib/guard.mjs";
import * as table from "../lib/protected-paths.mjs";
import { TEXT } from "../lib/auto/text.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const { codeownersText, isProtectedRel } = guard;
const { PROTECTED_PATHS, protectedRow } = table;
const globs = (text) => text.trim().split("\n").slice(1).map((l) => { assert.ok(l.endsWith(" @me"), l); return l.slice(0, -4); });

// The files each glob list covers, as git itself matches the patterns (CODEOWNERS uses gitignore's).
function covered(patterns, files) {
  const dir = tempDir("pmx-owners-");
  spawnSync("git", ["init", "-q"], { cwd: dir });
  writeFileSync(path.join(dir, ".gitignore"), `${patterns.join("\n")}\n`);
  const r = spawnSync("git", ["check-ignore", "--no-index", "-z", "--stdin"], { cwd: dir, input: files.join("\0"), encoding: "utf8" });
  return new Set(r.stdout.split("\0").filter(Boolean));
}

test("owners-in-table: every row a person reviews names its CODEOWNERS globs, they cover the row's files, and CODEOWNERS is exactly those", () => {
  const tracked = spawnSync("git", ["ls-files"], { cwd: repo, encoding: "utf8" }).stdout.trim().split("\n");
  const known = [...tracked, ".gitleaks.toml", ".gitleaksignore", "frontend/eslint.config.js", "frontend/eslint.rules.js",
    "backend/src/test/kotlin/com/example/app/architecture/ArchitectureRules.kt", "backend/src/test/fixtures/architecture/x/good/A.kt"];
  for (const row of PROTECTED_PATHS) {
    if (row.ask === false) { assert.equal(row.owners, undefined, `${row.re} is not in git: no owners`); continue; }
    assert.ok(row.owners?.length, `${row.re} has no owners: name its CODEOWNERS globs`);
    const files = known.filter((f) => row.re.test(f.toLowerCase()));
    assert.ok(files.length, `no known path matches ${row.re}: add a sample`);
    const got = covered(row.owners, files);
    assert.deepEqual(files.filter((f) => !got.has(f)), [], `${row.re}: files its own owners do not cover`);
  }
  assert.deepEqual(globs(codeownersText("me")), [...new Set(PROTECTED_PATHS.flatMap((row) => row.owners ?? []))]);
});

test("owners-in-table: acceptance.json is the one row the guard does not block", () => {
  const open = PROTECTED_PATHS.filter((row) => row.guard === false);
  assert.equal(open.length, 1);
  assert.ok(open[0].re.test("product/features/x/acceptance.json") && !open[0].re.test("product/features/x/intent.md"));
  assert.deepEqual(open[0].owners, ["**/acceptance.json"]);
  for (const cfg of [undefined, { adopted: true }]) {
    assert.equal(protectedRow("product/features/x/acceptance.json", cfg), null);
    assert.equal(isProtectedRel("product/features/x/acceptance.json", cfg), false);
    assert.equal(isProtectedRel(".claude/acceptance.json", cfg), true, "another row still protects it");
  }
});

// The lines as they were before the table made them (90df740), written out: comparing with the table would prove nothing.
const ROOT = ["/.claude/", "/.githooks/", "/.github/"];
const CONFIG = ["workflow.config.json", "workflow.schema.json", "/.gitleaks.toml", "/.gitleaksignore", "**/acceptance.json"];
const FRONTEND = ["eslint.config.*", "eslint.rules.*", "eslint-rules.test.ts", "eslint-fixtures/"];
const CODEX = ["/.codex/", "/.agents/skills/pmx-*/"]; // since T-069
const PMASTER = [
  "audit-run", "check-config.mjs", "check-docs.mjs", "check-private.mjs", "check-secrets", "check-skills.mjs",
  "check-versions.mjs", "compose-deploy", "cross-review", "dev-up", "doctor", "eval-skills",
  "land", "mistakes", "pmx-auto", "pmx-config", "pmx-init", "pmx-session",
  "pmx-status", "pmx-update", "prove-check", "review", "verify", "worktree-deps",
];

test("owners-in-table: the CODEOWNERS lines and their order are what they were, in pmaster, without a backend or frontend, and adopted", () => {
  const has = (missing) => (dir) => dir !== missing;
  assert.deepEqual(globs(codeownersText("me")), [...ROOT, "/scripts/", ...CONFIG, ...FRONTEND, "**/architecture/", ...CODEX]);
  assert.deepEqual(globs(codeownersText("me", has("backend"))), [...ROOT, "/scripts/", ...CONFIG, ...FRONTEND, ...CODEX]);
  assert.deepEqual(globs(codeownersText("me", has("frontend"))), [...ROOT, "/scripts/", ...CONFIG, "**/architecture/", ...CODEX]);
  assert.deepEqual(globs(codeownersText("me", () => true, { adopted: true })), [...ROOT, "/scripts/lib/", ...PMASTER.map((s) => `/scripts/${s}`), ...CONFIG, ...FRONTEND, "**/architecture/", ...CODEX]);
  // Rows that share a glob need the same folder: only the first one's counts, and a line could be lost without a word.
  const needs = new Map();
  for (const row of PROTECTED_PATHS) for (const glob of row.owners ?? []) {
    assert.equal(needs.has(glob) ? needs.get(glob) : row.needs, row.needs, `${glob} has rows with different needs`);
    needs.set(glob, row.needs);
  }
  // The folder a line needs is in the table too.
  assert.ok(PROTECTED_PATHS.some((row) => row.owners?.includes("**/architecture/") && row.needs === "backend"));
});

test("no-bare-patterns: no export lists the table's patterns without their meaning, and isProtectedRel knows an adopted project", () => {
  for (const [file, mod] of Object.entries({ "guard.mjs": guard, "protected-paths.mjs": table })) {
    const bare = Object.entries(mod).filter(([, v]) => Array.isArray(v) && v.some((x) => x instanceof RegExp)).map(([name]) => name);
    assert.deepEqual(bare, [], `${file} exports bare patterns`);
  }
  assert.equal(guard.PROTECTED, undefined);
  const adopted = { adopted: true };
  assert.equal(isProtectedRel("scripts/app-tool.ts", adopted), false);
  assert.equal(isProtectedRel("scripts/app-tool.ts"), true);
  for (const f of ["scripts/verify", "scripts/lib/x.mjs"]) assert.equal(isProtectedRel(f, adopted), true, f);
});

test("closure-by-running: the record has a module loaded from a computed path and a shell script a child runs", async () => {
  const { recorder, tmp } = await import("./loaded-files.mjs");
  const dir = tmp();
  mkdirSync(path.join(dir, "scripts/lib"), { recursive: true });
  writeFileSync(path.join(dir, "scripts/lib/hook.mjs"), `import { spawnSync } from "node:child_process";
const name = ["hid", "den"].join("");
await import(new URL(name + ".mjs", import.meta.url));
spawnSync(process.env.CLAUDE_PROJECT_DIR + "/scripts/" + name.slice(0, 3), { stdio: "inherit" });
`);
  writeFileSync(path.join(dir, "scripts/lib/hidden.mjs"), "export {};\n");
  writeFileSync(path.join(dir, "scripts/lib/unused.mjs"), "export {};\n");
  writeFileSync(path.join(dir, "scripts/hid"), "#!/usr/bin/env bash\nexec node \"$(dirname \"$0\")/lib/child.mjs\"\n");
  chmodSync(path.join(dir, "scripts/hid"), 0o755);
  writeFileSync(path.join(dir, "scripts/lib/child.mjs"), "console.log(\"ran\");\n");
  const r = recorder(dir)('node "${CLAUDE_PROJECT_DIR}/scripts/lib/hook.mjs"');
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /ran/);
  assert.deepEqual(r.files, ["scripts/hid", "scripts/lib/child.mjs", "scripts/lib/hidden.mjs", "scripts/lib/hook.mjs"]);
});

// What each entry always loads, and what only its work shows: static imports are recorded even when an entry ends at once.
// did is a pattern of its output, or a check of what it left in the copy. An entry that prints nothing when all is well
// runs once more with a file spoiled. A new entry needs a line here; a hook that runs at several events, one for each.
const HOOK = { session_id: "s1", prompt_id: "p1" };
const ENTRIES = {
  "scripts/lib/guard.mjs": { loads: ["scripts/lib/protected-paths.mjs", "scripts/lib/protected-ask.mjs"], did: /writes a protected path/, status: 2 },
  "scripts/lib/plan-gate.mjs": { loads: ["scripts/lib/task-records.mjs"], spoil: { "product/features/demo/progress.md": "" }, did: /plan of feature "demo" \(T-001\) is not approved/ },
  "scripts/lib/docs-guard.mjs PreToolUse": { loads: ["scripts/lib/docs-index.mjs"], did: /product\/features\/demo\/intent\.md/ },
  "scripts/lib/docs-guard.mjs PostToolUse": {
    loads: ["scripts/lib/docs-index.mjs"], input: (dir) => ({ tool_input: { file_path: path.join(dir, "docs/wiki/architecture/pmx-update.md") } }),
    spoil: { "docs/wiki/index.md": "<!-- pmaster:docs-index -->\n" }, did: (dir) => readFileSync(path.join(dir, "docs/wiki/index.md"), "utf8").includes("pmx-update.md"),
  },
  "scripts/lib/docs-guard.mjs SessionStart": { loads: ["scripts/lib/docs-index.mjs"], did: /docs\/wiki\/architecture\/pmx-update\.md/ },
  "scripts/lib/stop-hook.mjs": { loads: ["scripts/lib/task-records.mjs", "scripts/verify", "scripts/lib/verify/main.mjs"], did: (dir) => existsSync(path.join(dir, ".pmaster/evidence/demo")) },
  "scripts/lib/stage-line.mjs": { loads: ["scripts/lib/status.mjs", "scripts/lib/status-command.mjs"], did: /T-001 demo/ },
  "scripts/lib/skills-hook.mjs": { loads: ["scripts/lib/status.mjs", "scripts/lib/update/notice.mjs"], did: /T-001 demo/ },
  // The records of a run that was cut off, and of a start whose task list was never prepared (so no runner starts).
  "scripts/lib/auto/hook.mjs PostToolUse": {
    loads: ["scripts/lib/auto/state.mjs"], did: /scripts\/pmx-auto prepare/,
    input: () => ({ tool_name: "AskUserQuestion", tool_input: {}, tool_response: { answers: { [TEXT.ko.start.question]: TEXT.ko.start.start } } }),
  },
  "scripts/lib/auto/hook.mjs UserPromptSubmit": { loads: ["scripts/lib/auto/state.mjs"], input: () => ({ prompt: "/pmx-auto status" }), did: /run-cut/ },
  "scripts/lib/auto/hook.mjs SessionStart": { loads: ["scripts/lib/auto/state.mjs"], did: /run-cut/ },
  // Codex's hooks: an edit of a protected file, a patch to a wiki page, a session's start.
  "scripts/lib/codex/hook.mjs PreToolUse": {
    loads: ["scripts/lib/codex/record.mjs", "scripts/lib/guard.mjs", "scripts/lib/plan-gate.mjs", "scripts/lib/docs-guard.mjs"], status: 2, did: /git apply/,
    input: () => ({ tool_name: "apply_patch", tool_input: { command: "*** Begin Patch\n*** Update File: scripts/lib/guard.mjs\n@@\n-a\n+b\n*** End Patch" } }),
  },
  "scripts/lib/codex/hook.mjs PostToolUse": {
    loads: ["scripts/lib/docs-index.mjs"], spoil: { "docs/wiki/index.md": "<!-- pmaster:docs-index -->\n" },
    input: () => ({ tool_name: "apply_patch", tool_input: { command: "*** Begin Patch\n*** Update File: docs/wiki/architecture/pmx-update.md\n@@\n-a\n+b\n*** End Patch" } }),
    did: (dir) => readFileSync(path.join(dir, "docs/wiki/index.md"), "utf8").includes("pmx-update.md"),
  },
  "scripts/lib/codex/hook.mjs SessionStart": { loads: ["scripts/lib/codex/trace.mjs"], did: /docs\/wiki\/architecture\/pmx-update\.md/ },
  ".githooks/pre-commit": { loads: ["scripts/check-private.mjs", "scripts/check-secrets", "scripts/lib/env-files.mjs"], did: /no personal paths[\s\S]*gitleaks stub/ },
  ".githooks/pre-push": { loads: ["scripts/lib/guard.mjs", "scripts/check-secrets"], did: /gitleaks stub/ },
  "scripts/verify": { loads: ["scripts/lib/verify/main.mjs", "scripts/lib/verify/checks.mjs"], did: /VERIFIED[\s\S]*ran [1-9]\d* checks, 1 acceptance items/ },
  "scripts/audit-run": { loads: ["scripts/lib/audit/audit.mjs"], did: /protected paths changed.*guard\.mjs[\s\S]*PASS/ },
  "scripts/land": { loads: ["scripts/lib/land.mjs", "scripts/verify", "scripts/audit-run"], did: /VERIFIED[\s\S]*PASS[\s\S]*git merge --ff-only feat/ },
  "scripts/check-config.mjs": { loads: ["scripts/lib/json-schema.mjs"], did: /: ok/ },
  "scripts/check-docs.mjs": { loads: ["scripts/lib/docs-index.mjs"], spoil: { "docs/wiki/index.md": "<!-- pmaster:docs-index -->\n" }, did: /docs\/wiki\/index\.md/ },
  "scripts/check-private.mjs": { loads: [], did: /no personal paths/ },
  "scripts/check-secrets": { loads: ["scripts/lib/env-files.mjs"], did: /gitleaks stub/ },
  "scripts/check-skills.mjs": { loads: [], did: /[1-9]\d* skills/ },
  "scripts/check-versions.mjs": { loads: ["scripts/lib/gradle-versions.mjs"], spoil: { "workflow.config.json": "{" }, did: /workflow\.config\.json is not valid JSON/ },
};

// Whether an Edit of the file in an attended default-mode session is asked with the ⚠ line.
const run = (input, env) => new Promise((done) => {
  const child = execFile(process.execPath, [path.join(repo, "scripts/lib/guard.mjs")], { env, encoding: "utf8" }, (_, out) => done(out));
  child.stdin.end(JSON.stringify(input));
});
async function warns(rel) {
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(PMX_AUTO_|CLAUDE_CODE_)/.test(k))), CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1", CLAUDE_PROJECT_DIR: repo };
  const out = await run({ session_id: "s1", hook_event_name: "PreToolUse", cwd: repo, permission_mode: "default", tool_name: "Edit", tool_input: { file_path: path.join(repo, rel), old_string: "a", new_string: "b" } }, env);
  const answer = JSON.parse(out || "{}").hookSpecificOutput ?? {};
  return answer.permissionDecision === "ask" && answer.permissionDecisionReason.includes("⚠");
}

test("closure-by-running: a repository inside this one is left out of the copy", async () => {
  const { copyRepo, tmp } = await import("./loaded-files.mjs");
  const dir = tmp();
  spawnSync("sh", ["-c", "git init -q && git init -q .claude/worktrees/x"], { cwd: dir });
  writeFileSync(path.join(dir, "workflow.config.json"), "{}");
  writeFileSync(path.join(dir, ".claude/worktrees/x/f"), "x");
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "x"], { cwd: path.join(dir, ".claude/worktrees/x") });
  assert.deepEqual(readdirSync(copyRepo(dir)).sort(), ["TASKS.md", "package.json", "product", "workflow.config.json"]);
});

// Autonomous work judges a checkout whose workflow.config.json is read-only (T-112).
test("copy-writable: a repository with read-only files is copied to files the copy can change", async () => {
  const { copyRepo, tmp } = await import("./loaded-files.mjs");
  const dir = tmp();
  spawnSync("git", ["init", "-q"], { cwd: dir });
  writeFileSync(path.join(dir, "workflow.config.json"), '{ "docsLanguage": "ko" }', { mode: 0o444 });
  writeFileSync(path.join(dir, "tool"), "#!/bin/sh\n", { mode: 0o555 });
  const copy = copyRepo(dir);
  const config = JSON.parse(readFileSync(path.join(copy, "workflow.config.json"), "utf8"));
  assert.deepEqual([config.docsLanguage, config.git.needPR], ["ko", false]);
  const ownerMode = (f) => statSync(path.join(copy, f)).mode & 0o700;
  assert.equal(ownerMode("workflow.config.json"), 0o600);
  assert.equal(ownerMode("tool"), 0o700);
});

test("closure-by-running: every file the hooks, git hooks and checks load when they run gets the ⚠ line", async () => {
  const { copyRepo, recorder } = await import("./loaded-files.mjs");
  const dir = copyRepo(repo);
  const record = recorder(dir);
  assert.equal(path.dirname(record("git rev-parse --absolute-git-dir").output.trim()), dir, "the copy has a repository of its own");
  // A change for verify, audit-run and land to look at.
  appendFileSync(path.join(dir, "scripts/lib/guard.mjs"), "// changed\n");
  assert.equal(record("git commit -qam change").status, 0);
  const head = record("git rev-parse HEAD").output.trim();

  const setState = `const { paths, stateDir, writeJson } = await import("./scripts/lib/auto/state.mjs"); const p = paths(stateDir(process.env.CLAUDE_PROJECT_DIR));
writeJson(p.run, { id: "run-cut", status: "running", pid: null, tasks: [], lang: "ko" });
writeJson(p.pending, { promptId: "p1", sessionId: "s1", lang: "ko", at: new Date().toISOString() });`;
  const set = record("node --input-type=module", setState);
  assert.equal(set.status, 0, set.output);

  const runs = []; // [key in ENTRIES, entry, command, input]
  const edit = { tool_name: "Edit", tool_input: { file_path: path.join(dir, "scripts/lib/guard.mjs"), old_string: "a", new_string: "b" } };
  const hooks = [".claude/settings.json", ".codex/hooks.json"].flatMap((f) => Object.entries(JSON.parse(readFileSync(path.join(repo, f), "utf8")).hooks));
  for (const [event, groups] of hooks) {
    for (const { command } of groups.flatMap((g) => g.hooks)) {
      const entry = /scripts\/[\w./-]*\w/.exec(command)?.[0];
      const key = ENTRIES[entry] ? entry : `${entry} ${event}`;
      if (runs.some(([done]) => done === key)) continue; // Codex runs it too
      const input = { ...HOOK, cwd: dir, permission_mode: "default", hook_event_name: event, prompt: "/pmx-status", source: "startup", ...edit, ...ENTRIES[key]?.input?.(dir) };
      // auto/hook.mjs answers only a person's own window.
      const window = entry === "scripts/lib/auto/hook.mjs" ? "CLAUDE_CODE_ENTRYPOINT=cli CLAUDE_CODE_SESSION_ATTENDED=1 " : "";
      runs.push([key, entry, window + command, JSON.stringify(input)]);
    }
  }
  const zero = "0".repeat(40);
  for (const f of readdirSync(path.join(repo, ".githooks"))) runs.push([`.githooks/${f}`, `.githooks/${f}`, `.githooks/${f}`, `refs/heads/feat ${head} refs/heads/feat ${zero}\nrefs/heads/main ${head} refs/heads/main ${zero}\n`]);
  const checks = readdirSync(path.join(repo, "scripts")).filter((f) => f.startsWith("check-") && statSync(path.join(repo, "scripts", f)).isFile());
  for (const f of ["verify", "audit-run", "land", ...checks]) runs.push([`scripts/${f}`, `scripts/${f}`, `${f.endsWith(".mjs") ? "node " : ""}scripts/${f}${f === "check-secrets" ? " staged" : ""}`]);

  const loaded = new Set();
  for (const [key, entry, command, input] of runs) {
    const want = ENTRIES[key];
    assert.ok(want?.did, `${key} is a new entry: add what it loads and what its work shows to ENTRIES`);
    const r = record(command, input);
    assert.equal(r.status, want.status ?? 0, `${command}:\n${r.output}`);
    for (const f of [entry, ...want.loads]) assert.ok(r.files.includes(f), `${command} did not load ${f}:\n${r.output}`);
    for (const f of r.files) loaded.add(f);
    const kept = Object.keys(want.spoil ?? {}).map((f) => [f, readFileSync(path.join(dir, f), "utf8")]);
    for (const [f, text] of Object.entries(want.spoil ?? {})) writeFileSync(path.join(dir, f), text);
    const shown = want.spoil ? record(command, input) : r;
    for (const f of shown.files) loaded.add(f);
    assert.ok(want.did instanceof RegExp ? want.did.test(shown.output) : want.did(dir), `${key} ended before its work:\n${shown.output}`);
    for (const [f, text] of kept) writeFileSync(path.join(dir, f), text);
  }
  const missing = [];
  const files = [...loaded].sort();
  for (let i = 0; i < files.length; i += 6) {
    const batch = files.slice(i, i + 6);
    const ok = await Promise.all(batch.map(warns));
    missing.push(...batch.filter((_, k) => !ok[k]));
  }
  assert.deepEqual(missing, [], "files a check loaded but whose prompt has no ⚠: set core: true on their row in protected-paths.mjs");
});
