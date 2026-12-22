// protected-table (T-030): the protected-path table is the one source of the CODEOWNERS lines, nothing exports its bare
// patterns, and the files the checks really load, recorded while they run, all carry the ⚠ line.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as guard from "../lib/guard.mjs";
import * as table from "../lib/protected-paths.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const { codeownersText, isProtectedRel } = guard;
const { PROTECTED_PATHS, protectedRow } = table;
const globs = (text) => text.trim().split("\n").slice(1).map((l) => { assert.ok(l.endsWith(" @me"), l); return l.slice(0, -4); });

// The files each glob list covers, as git itself matches the patterns (CODEOWNERS uses gitignore's).
function covered(patterns, files) {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-owners-"));
  try {
    spawnSync("git", ["init", "-q"], { cwd: dir });
    writeFileSync(path.join(dir, ".gitignore"), `${patterns.join("\n")}\n`);
    const r = spawnSync("git", ["check-ignore", "--no-index", "-z", "--stdin"], { cwd: dir, input: files.join("\0"), encoding: "utf8" });
    return new Set(r.stdout.split("\0").filter(Boolean));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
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
const PMASTER = [
  "audit-run", "check-config.mjs", "check-docs.mjs", "check-private.mjs", "check-secrets", "check-skills.mjs",
  "check-versions.mjs", "compose-deploy", "cross-review", "dev-up", "doctor", "eval-skills",
  "land", "mistakes", "pmx-auto", "pmx-config", "pmx-init", "pmx-session",
  "pmx-status", "pmx-update", "prove-check", "review", "verify", "worktree-deps",
];

test("owners-in-table: the CODEOWNERS lines and their order are what they were, in pmaster, without a backend or frontend, and adopted", () => {
  const has = (missing) => (dir) => dir !== missing;
  assert.deepEqual(globs(codeownersText("me")), [...ROOT, "/scripts/", ...CONFIG, ...FRONTEND, "**/architecture/"]);
  assert.deepEqual(globs(codeownersText("me", has("backend"))), [...ROOT, "/scripts/", ...CONFIG, ...FRONTEND]);
  assert.deepEqual(globs(codeownersText("me", has("frontend"))), [...ROOT, "/scripts/", ...CONFIG, "**/architecture/"]);
  assert.deepEqual(globs(codeownersText("me", () => true, { adopted: true })), [...ROOT, "/scripts/lib/", ...PMASTER.map((s) => `/scripts/${s}`), ...CONFIG, ...FRONTEND, "**/architecture/"]);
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

// What each entry always loads. Static imports are recorded even when an entry ends at once, so DID has what only its work
// shows. A new entry needs a line here.
const LOADS = {
  "scripts/lib/guard.mjs": ["scripts/lib/protected-paths.mjs", "scripts/lib/protected-ask.mjs"],
  "scripts/lib/plan-gate.mjs": ["scripts/lib/task-records.mjs"],
  "scripts/lib/docs-guard.mjs": ["scripts/lib/docs-index.mjs"],
  "scripts/lib/stop-hook.mjs": ["scripts/lib/task-records.mjs", "scripts/verify", "scripts/lib/verify/main.mjs"],
  "scripts/lib/stage-line.mjs": ["scripts/lib/status.mjs", "scripts/lib/status-command.mjs"],
  "scripts/lib/skills-hook.mjs": ["scripts/lib/status.mjs", "scripts/lib/update/notice.mjs"],
  "scripts/lib/auto/hook.mjs": ["scripts/lib/auto/state.mjs"],
  ".githooks/pre-commit": ["scripts/check-private.mjs", "scripts/check-secrets", "scripts/lib/env-files.mjs"],
  ".githooks/pre-push": ["scripts/lib/guard.mjs", "scripts/check-secrets"],
  "scripts/verify": ["scripts/lib/verify/main.mjs", "scripts/lib/verify/checks.mjs"],
  "scripts/audit-run": ["scripts/lib/audit/audit.mjs"],
  "scripts/land": ["scripts/lib/land.mjs", "scripts/verify", "scripts/audit-run"],
  "scripts/check-config.mjs": ["scripts/lib/json-schema.mjs"],
  "scripts/check-docs.mjs": ["scripts/lib/docs-index.mjs"],
  "scripts/check-private.mjs": [],
  "scripts/check-secrets": ["scripts/lib/env-files.mjs"],
  "scripts/check-skills.mjs": [],
  "scripts/check-versions.mjs": ["scripts/lib/gradle-versions.mjs"],
};

const DID = {
  "scripts/lib/guard.mjs": /writes a protected path/,
  "scripts/lib/stage-line.mjs": /T-001 demo/,
  "scripts/lib/skills-hook.mjs": /T-001 demo/,
  ".githooks/pre-commit": /no personal paths/,
  "scripts/verify": /VERIFIED[\s\S]*ran [1-9]\d* checks, 1 acceptance items/,
  "scripts/audit-run": /protected paths changed.*guard\.mjs[\s\S]*PASS/,
  "scripts/land": /VERIFIED[\s\S]*PASS[\s\S]*git merge --ff-only feat/,
  "scripts/check-config.mjs": /: ok/,
  "scripts/check-private.mjs": /no personal paths/,
  "scripts/check-skills.mjs": /[1-9]\d* skills/,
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

test("closure-by-running: every file the hooks, git hooks and checks load when they run gets the ⚠ line", async () => {
  const { copyRepo, recorder } = await import("./loaded-files.mjs");
  const dir = copyRepo(repo);
  const record = recorder(dir);
  assert.equal(path.dirname(record("git rev-parse --absolute-git-dir").output.trim()), dir, "the copy has a repository of its own");
  // A change for verify, audit-run and land to look at.
  appendFileSync(path.join(dir, "scripts/lib/guard.mjs"), "// changed\n");
  assert.equal(record("git commit -qam change").status, 0);
  const head = record("git rev-parse HEAD").output.trim();

  const runs = []; // [entry, command, input]
  const edit = { tool_name: "Edit", tool_input: { file_path: path.join(dir, "scripts/lib/guard.mjs"), old_string: "a", new_string: "b" } };
  for (const [event, groups] of Object.entries(JSON.parse(readFileSync(path.join(repo, ".claude/settings.json"), "utf8")).hooks)) {
    for (const { command } of groups.flatMap((g) => g.hooks)) {
      const entry = /scripts\/[\w./-]*\w/.exec(command)?.[0];
      runs.push([entry, command, JSON.stringify({ session_id: "s1", cwd: dir, permission_mode: "default", hook_event_name: event, prompt: "/pmx-status", source: "startup", ...edit })]);
    }
  }
  const zero = "0".repeat(40);
  for (const f of readdirSync(path.join(repo, ".githooks"))) runs.push([`.githooks/${f}`, `.githooks/${f}`, `refs/heads/feat ${head} refs/heads/feat ${zero}\nrefs/heads/main ${head} refs/heads/main ${zero}\n`]);
  const checks = readdirSync(path.join(repo, "scripts")).filter((f) => f.startsWith("check-") && statSync(path.join(repo, "scripts", f)).isFile());
  for (const f of ["verify", "audit-run", "land", ...checks]) runs.push([`scripts/${f}`, `${f.endsWith(".mjs") ? "node " : ""}scripts/${f}${f === "check-secrets" ? " staged" : ""}`]);

  const loaded = new Set();
  for (const [entry, command, input] of runs) {
    assert.ok(LOADS[entry], `${entry ?? command} is a new entry: add what it always loads to LOADS`);
    const r = record(command, input);
    for (const f of [entry, ...LOADS[entry]]) assert.ok(r.files.includes(f), `${command} did not load ${f}:\n${r.output}`);
    if (DID[entry]) assert.match(r.output, DID[entry], `${command} ended before its work`);
    for (const f of r.files) loaded.add(f);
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
