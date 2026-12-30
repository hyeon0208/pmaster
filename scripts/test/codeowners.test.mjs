import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CODEOWNERS, codeownersText, isProtectedRel } from "../lib/guard.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");

// gitignore-style match, enough for the globs in CODEOWNERS.
function matches(glob, file) {
  const dir = glob.endsWith("/");
  let g = dir ? glob.slice(0, -1) : glob;
  const anchored = g.startsWith("/") || g.slice(0, -1).includes("/");
  g = g.replace(/^\//, "");
  const re = g.split("/").map((p) => (p === "**" ? "(?:.+/)?" : p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*") + "/")).join("");
  const body = re.replace(/\(\?:\.\+\/\)\?\//g, "(?:.+/)?").replace(/\/$/, "");
  const full = new RegExp(`^${anchored ? "" : "(?:.+/)?"}${body}${dir ? "/" : "(?:/|$)"}`);
  return full.test(file);
}

test("pmaster .github/CODEOWNERS is the generated list", () => {
  const owner = /@(\S+)/.exec(readFileSync(path.join(repo, ".github/CODEOWNERS"), "utf8"))[1];
  const lines = (text) => text.trim().split("\n");
  const missing = lines(codeownersText(owner)).filter((l) => !lines(readFileSync(path.join(repo, ".github/CODEOWNERS"), "utf8")).includes(l));
  // T-253: only a person changes .github/. New and connected projects get both lines from the installer.
  assert.deepEqual(missing.filter((l) => ![`/.codex/ @${owner}`, `/.agents/skills/pmx-*/ @${owner}`].includes(l)), []);
  assert.deepEqual(lines(readFileSync(path.join(repo, ".github/CODEOWNERS"), "utf8")), lines(codeownersText(owner)).filter((l) => !missing.includes(l)));
});

test("every tracked protected path has a CODEOWNERS line", () => {
  const samples = [
    ".claude/settings.json", ".githooks/pre-push", ".github/workflows/ci.yml", "scripts/verify", "scripts/lib/guard.mjs",
    "workflow.config.json", "workflow.schema.json", "frontend/eslint.config.js", "frontend/eslint.rules.js",
    "templates/frontend/nextjs/eslint.config.mjs", "frontend/eslint-rules.test.ts", "frontend/eslint-fixtures/todo/bad.ts",
    "backend/src/test/kotlin/com/example/app/architecture/ArchitectureRules.kt",
    "backend/src/test/fixtures/architecture/x/good/A.kt", "product/features/x/acceptance.json", ".codex/hooks.json", ".agents/skills/pmx-run/SKILL.md",
  ];
  for (const f of samples) {
    if (f.endsWith("acceptance.json")) assert.ok(!isProtectedRel(f), "acceptance.json is reviewed, not guarded");
    else assert.ok(isProtectedRel(f), `${f} should be protected`);
    assert.ok(CODEOWNERS.some((l) => matches(l.glob, f)), `${f} has no CODEOWNERS line`);
  }
  assert.ok(!CODEOWNERS.some((l) => matches(l.glob, "backend/src/main/kotlin/App.kt")));
});

test("lines for folders a project does not have are left out", () => {
  const text = codeownersText("me", (d) => d !== "backend");
  assert.match(text, /^eslint\.config\.\* @me$/m);
  assert.doesNotMatch(text, /architecture/);
  assert.doesNotMatch(text, /hyeon0208/);
});

test("adopted-codeowners: per-file lines for pmaster's scripts when adopted, the guard's list and CODEOWNERS agree", async () => {
  const { PMASTER_SCRIPTS } = await import("../lib/guard.mjs");
  const text = codeownersText("someone", () => true, { adopted: true }).split("\n");
  assert.ok(!text.includes("/scripts/ @someone"));
  assert.ok(text.includes("/scripts/lib/ @someone"));
  for (const s of PMASTER_SCRIPTS) assert.ok(text.includes(`/scripts/${s} @someone`), s);
  assert.ok(codeownersText("someone").split("\n").includes("/scripts/ @someone"), "pmaster and new projects keep the folder line");
});

// T-024: the ⚠ line in the permission prompt says "this change can turn a check off". Every file a check runs must
// carry it: the hooks in .claude/settings.json and .codex/hooks.json, the git hooks, scripts/verify, audit-run, land and scripts/check-*, and
// every file they load (static and dynamic imports, and .mjs paths they run). A new check file without ⚠ fails here.
const git = (args) => spawnSync("git", args, { cwd: repo, encoding: "utf8" }).stdout.trim().split("\n").filter(Boolean);
const tracked = new Set(git(["ls-files"]));

// Walks the files on disk, not git's index, so a module a check starts importing counts before it is committed.
// Follows static and dynamic imports, .mjs paths, and extensionless scripts a check runs as path.join(<scripts>, "name").
function checkFiles(root) {
  const isFile = (rel) => { try { return statSync(path.join(root, rel)).isFile(); } catch { return false; } };
  const read = (rel) => readFileSync(path.join(root, rel), "utf8");
  const top = (dir) => { try { return readdirSync(path.join(root, dir)).map((n) => `${dir}/${n}`).filter(isFile); } catch { return []; } };
  const entries = new Set(["scripts/verify", "scripts/audit-run", "scripts/land", ...top("scripts").filter((f) => /^scripts\/check-[^/]+$/.test(f))].filter(isFile));
  for (const f of [".claude/settings.json", ".codex/hooks.json", ...top(".githooks")].filter(isFile)) {
    for (const [m] of read(f).matchAll(/scripts\/[\w./-]*\w/g)) if (isFile(m)) entries.add(m);
  }
  const seen = new Set();
  const walk = (rel) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    const src = read(rel);
    const dir = path.posix.dirname(rel);
    const refs = [
      ...[...src.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)].map((m) => path.posix.join(dir, m[1])),
      ...[...src.matchAll(/(?:scripts\/)?lib\/[\w./-]+\.m?js/g)].map(([m]) => (m.startsWith("lib/") ? `scripts/${m}` : m)),
      // a bare file name joined to a folder, as in path.join(here, "hook.mjs")
      ...[...src.matchAll(/["'`]([\w./-]+\.m?js)["'`]/g)].flatMap((m) => [path.posix.join(dir, m[1]), path.posix.join("scripts/lib", m[1])]),
      // a top-level script run by name: path.join(SCRIPTS, "worktree-deps"), path.join(frozen, "scripts", "verify")
      ...[...src.matchAll(/path\.join\(([^()]*(?:SCRIPTS|["']scripts["'])[^()]*)\)/g)].flatMap((m) => [...m[1].matchAll(/["']([\w.-]+)["']\s*$/g)].map((n) => `scripts/${n[1]}`)),
    ];
    for (const r of refs.map((r) => path.posix.normalize(r))) if (isFile(r) && (r.startsWith("scripts/") || r.startsWith(".claude/"))) walk(r);
  };
  [...entries].forEach(walk);
  return [...seen].sort();
}

// Asks the guard as Claude Code does for an Edit in an attended default-mode session (protected-approve).
function promptFor(rel) {
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("PMX_AUTO_") && !k.startsWith("CLAUDE_CODE_"))), CLAUDE_CODE_ENTRYPOINT: "cli", CLAUDE_CODE_SESSION_ATTENDED: "1", CLAUDE_PROJECT_DIR: repo };
  const file = path.join(repo, rel);
  const input = { session_id: "s1", hook_event_name: "PreToolUse", cwd: repo, permission_mode: "default", tool_name: "Edit", tool_input: { file_path: file, old_string: "a", new_string: "b" } };
  const r = spawnSync(process.execPath, [path.join(repo, "scripts/lib/guard.mjs")], { input: JSON.stringify(input), env, encoding: "utf8" });
  return JSON.parse(r.stdout || "{}").hookSpecificOutput ?? {};
}

test("core-closure: every file the hooks, git hooks and checks load gets the ⚠ line", () => {
  const files = checkFiles(repo);
  assert.ok(files.includes("scripts/lib/guard.mjs") && files.includes("scripts/lib/verify/main.mjs") && files.includes("scripts/lib/env-files.mjs"), "the walk reaches the guard, verify and what they import");
  const missing = files.filter((rel) => {
    const out = promptFor(rel);
    assert.equal(out.permissionDecision, "ask", `${rel} should be asked`);
    return !out.permissionDecisionReason.includes("⚠");
  });
  assert.deepEqual(missing, [], "files a check loads but whose prompt has no ⚠");
});

test("every tracked protected file has a CODEOWNERS line (git ls-files)", async () => {
  const { isProtectedRel } = await import("../lib/guard.mjs");
  const files = [...tracked].filter((f) => isProtectedRel(f));
  assert.ok(files.length > 50, "the walk sees the repository's protected files");
  assert.deepEqual(files.filter((f) => !CODEOWNERS.some((l) => matches(l.glob, f))), []);
});

test("every row of the protected-path table matches a known path, and outside git state it has a CODEOWNERS line", async () => {
  const { PROTECTED_PATHS } = await import("../lib/protected-paths.mjs");
  // Paths git does not track (ask: false rows) and sub-project samples for rows this repository has no file for.
  const known = [...tracked, ".git", ".git/config", ".pmaster/state/red.json", ".pmaster/evidence/f/20261216-000000/result.json", ".gitleaks.toml", ".gitleaksignore",
    "frontend/eslint.config.js", "backend/src/test/kotlin/com/example/app/architecture/ArchitectureRules.kt", "backend/src/test/fixtures/architecture/x/good/A.kt"];
  for (const row of PROTECTED_PATHS) {
    const hits = known.filter((f) => row.re.test(f.toLowerCase()));
    assert.ok(hits.length, `no known path matches ${row.re}: add a sample`);
    if (row.ask !== false) assert.ok(hits.every((f) => CODEOWNERS.some((l) => matches(l.glob, f))), `${row.re} has a path with no CODEOWNERS line`);
  }
});

test("core-closure-wrappers: a top-level script that runs a ⚠ module, and the gitleaks config the secret scan reads, get ⚠", () => {
  const warns = (rel) => (promptFor(rel).permissionDecisionReason ?? "").includes("⚠");
  const wrappers = readdirSync(path.join(repo, "scripts")).map((n) => `scripts/${n}`).filter((f) => statSync(path.join(repo, f)).isFile())
    .filter((f) => [...readFileSync(path.join(repo, f), "utf8").matchAll(/lib\/[\w./-]+\.m?js/g)].some(([m]) => warns(`scripts/${m}`)));
  assert.ok(wrappers.includes("scripts/verify") && wrappers.includes("scripts/prove-check") && wrappers.includes("scripts/mistakes"), "the wrappers of verify, prove-check and mistakes are found");
  assert.deepEqual([...wrappers, ".gitleaks.toml", ".gitleaksignore"].filter((f) => !warns(f)), [], "check wrappers and configs whose prompt has no ⚠");
});

test("core-closure-untracked: the walk follows a module on disk that git does not track yet", () => {
  const root = tempDir("pmx-closure-");
  mkdirSync(path.join(root, "scripts/lib"), { recursive: true });
  mkdirSync(path.join(root, ".claude"), { recursive: true });
  writeFileSync(path.join(root, ".claude/settings.json"), JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ command: "node scripts/lib/guard.mjs" }] }] } }));
  writeFileSync(path.join(root, "scripts/lib/guard.mjs"), 'import { x } from "./new-check.mjs";\n');
  writeFileSync(path.join(root, "scripts/lib/new-check.mjs"), "export const x = 1;\n");
  assert.deepEqual(checkFiles(root), ["scripts/lib/guard.mjs", "scripts/lib/new-check.mjs"]);
});
