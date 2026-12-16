import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { CODEOWNERS, PROTECTED, codeownersText } from "../lib/guard.mjs";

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
  assert.equal(readFileSync(path.join(repo, ".github/CODEOWNERS"), "utf8"), codeownersText(owner));
});

test("every tracked protected path has a CODEOWNERS line", () => {
  const samples = [
    ".claude/settings.json", ".githooks/pre-push", ".github/workflows/ci.yml", "scripts/verify", "scripts/lib/guard.mjs",
    "workflow.config.json", "workflow.schema.json", "frontend/eslint.config.js", "frontend/eslint.rules.js",
    "templates/frontend/nextjs/eslint.config.mjs", "frontend/eslint-rules.test.ts", "frontend/eslint-fixtures/todo/bad.ts",
    "backend/src/test/kotlin/com/example/app/architecture/ArchitectureRules.kt",
    "backend/src/test/fixtures/architecture/x/good/A.kt", "product/features/x/acceptance.json",
  ];
  for (const f of samples) {
    if (f.endsWith("acceptance.json")) assert.ok(!PROTECTED.some((re) => re.test(f)), "acceptance.json is reviewed, not guarded");
    else assert.ok(PROTECTED.some((re) => re.test(f)), `${f} should be protected`);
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
