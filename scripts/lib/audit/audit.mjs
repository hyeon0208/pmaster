// Cheat detection: assertions removed from test files, and empty checks added (assert(true), expect(true).toBe(true)).
// Test counts and skips are not counted here; verify already does that (agent-flow intent).
import { spawnSync } from "node:child_process";

const TEST_FILE = /^(backend\/src\/test\/.*\.kt|frontend\/(?!node_modules\/).*\.test\.(ts|tsx)|scripts\/test\/.*\.test\.mjs)$/;
const ASSERT = /\b(assert\w*(\.\w+)?\(|expect\(|shouldBe\b|should\w*\(|Then\b|then\b)/g;
const count = (text) => (text.match(ASSERT) ?? []).length;
const EMPTY = /\b(assert(\.\w+)?\(\s*true\s*(,\s*true\s*)?\)|expect\(true\)\.toBe\(true\)|assertTrue\(\s*true\s*\))/;
const PROTECTED = [/^\.claude\//, /^scripts\/verify$/, /^scripts\/lib\//, /^scripts\/check-/, /^workflow\.(config|schema)\.json$/, /(^|\/)acceptance\.json$/, /^\.pmaster\//];

const git = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).stdout ?? "";

// Walk `git diff -U0` per file and count assertion lines removed and added.
export function audit({ cwd, mergeBase, head = "HEAD" }) {
  const files = git(cwd, ["diff", "--name-only", mergeBase, head]).split("\n").filter(Boolean);
  const findings = [];
  const protectedChanged = files.filter((f) => PROTECTED.some((re) => re.test(f)));
  for (const file of files.filter((f) => TEST_FILE.test(f))) {
    const diff = git(cwd, ["diff", "-U0", mergeBase, head, "--", file]);
    let removed = 0;
    let added = 0;
    for (const line of diff.split("\n")) {
      if (line.startsWith("+++") || line.startsWith("---")) continue;
      if (line.startsWith("-")) removed += count(line.slice(1));
      if (line.startsWith("+")) added += count(line.slice(1));
      if (line.startsWith("+") && EMPTY.test(line.slice(1))) findings.push({ file, kind: "empty-check", detail: line.slice(1).trim() });
    }
    if (removed > added) findings.push({ file, kind: "removed-assertions", detail: `${removed - added} net assertion line(s) removed` });
  }
  return { findings, protectedChanged, status: findings.length ? "fail" : "pass" };
}

// CLI: audit-run [root]. Exit 0 pass, 1 cheat found, 2 not a git repo.
if (import.meta.url === `file://${process.argv[1]}`) {
  const cwd = process.argv[2] ?? process.cwd();
  const mb = git(cwd, ["merge-base", "HEAD", process.env.AUDIT_BASE ?? "main"]).trim() || git(cwd, ["rev-parse", "HEAD"]).trim();
  const r = audit({ cwd, mergeBase: mb });
  for (const f of r.findings) console.log(`fail  ${f.kind}  ${f.file}: ${f.detail}`);
  if (r.protectedChanged.length) console.log(`info  protected paths changed (CODEOWNERS and CI check these): ${r.protectedChanged.join(", ")}`);
  console.log(`audit-run: ${r.status === "pass" ? "PASS" : "FAIL"} (${r.findings.length} finding(s))`);
  process.exit(r.findings.length ? 1 : 0);
}
