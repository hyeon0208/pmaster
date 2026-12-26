// Cheat detection (agent-flow): assertions removed from test files, empty checks added (assert(true), expect(1).toBe(1)),
// and protected paths changed. Test counts and skips are not counted here; scripts/verify does that.
// Usage: scripts/audit-run [root] [--base <ref>]. Exit 0 pass, 1 finding, 2 could not audit (not a repo, no base).
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { gitConfig } from "../git-config.mjs";
import { exactRevertOf, refusedRevert, revertExceptionAllowed, git, namedBase, PATCH, resolveBase, showAt } from "../verify/git.mjs";
import { countInCode, readSource } from "../verify/source-text.mjs";
import { isProtectedRel } from "../guard.mjs";

// Test files, relative to the audited root, at any depth so sub-projects (examples/<name>/) are included.
// Kotlin: backend/src/test and src/test/kotlin of any Gradle module (pmx-adopt: payment-mock/ and the like).
const TEST_PATTERNS = [/(^|\/)backend\/src\/test\/.*\.kt$/, /(^|\/)src\/test\/kotlin\/.*\.kt$/, /(^|\/)frontend\/.*\.(test|spec)\.(ts|tsx)$/, /^templates\/.*\.test\.(ts|tsx)$/, /(^|\/)scripts\/test\/.*\.test\.mjs$/];
const TEST_FILE = { test: (p) => !/(^|\/)node_modules\//.test(p) && TEST_PATTERNS.some((re) => re.test(p)) };

// Replaces each string literal with S<n> (same text, same n) and drops // comments, so assertions inside strings
// or comments are not counted, and a commented-out assertion counts as removed.
export function normalize(line, ids = new Map()) {
  let out = "";
  let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === "/" && line[i + 1] === "/") break;
    if (c === "/" && line[i + 1] === "*") {
      const e = line.indexOf("*/", i + 2);
      i = e < 0 ? line.length : e + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      let s = "";
      while (j < line.length && line[j] !== c) {
        if (line[j] === "\\") j++;
        s += line[j++] ?? "";
      }
      if (!ids.has(s)) ids.set(s, `S${ids.size}`);
      out += ids.get(s);
      i = j + 1;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

const ASSERT = /\b(assert\w*(\.\w+)*\s*\(|expect\s*\(|should\w*\b)/g;
const SAME = String.raw`(true|false|null|\d+(?:\.\d+)?|S\d+|[A-Za-z_]\w*)`;
const EMPTY = [
  /\bassert(\.\w+)?\s*\(\s*true\s*\)/,
  /\bassertTrue\s*\(\s*true\s*\)/,
  new RegExp(String.raw`\bassert(\w*)(\.\w+)?\s*\(\s*${SAME}\s*,\s*\3\s*\)`),
  new RegExp(String.raw`\bexpect\s*\(\s*${SAME}\s*\)\s*\.\s*(toBe|toEqual|toStrictEqual)\s*\(\s*\1\s*\)`),
  /\bexpect\s*\(\s*(true|\d+|S\d+)\s*\)\s*\.\s*toBeTruthy\s*\(\s*\)/,
  new RegExp(String.raw`(^|[^\w.])${SAME}\s+shouldBe\s+\2\b`),
];
export const countAsserts = (line) => (normalize(line).match(ASSERT) ?? []).length;
export const isEmptyCheck = (line) => {
  const n = normalize(line);
  return EMPTY.some((re) => re.test(n));
};

// The two names in a `diff --git` line. Git writes one with a quote, a backslash or a control character in quotes. A name
// that cannot be read is not left out: the audit then does not pass.
const QUOTED = String.raw`"[ab]/(?:[^"\\]|\\.)+"`;
const NAMES = new RegExp(`^diff --git (${QUOTED}|a/.+) (${QUOTED}|b/.+)$`);
const ESCAPES = { a: "\x07", b: "\b", t: "\t", n: "\n", v: "\v", f: "\f", r: "\r" };
const unquote = (name) => (name.startsWith('"') ? name.slice(1, -1).replace(/\\([0-7]{3}|.)/g, (_, c) => (c.length === 3 ? String.fromCharCode(parseInt(c, 8)) : ESCAPES[c] ?? c)) : name).slice(2);

// Parses `git diff -U0 -M` into files with removed and added lines (renames keep their hunks, so removals still show).
// hidden: git shows no lines, because the file is binary or because it was told to treat it so.
function parseDiff(text) {
  const files = [];
  let f = null;
  for (const line of text.split("\n")) {
    const h = NAMES.exec(line);
    if (h) {
      f = { from: unquote(h[1]), to: unquote(h[2]), removed: [], added: [] };
      files.push(f);
      continue;
    }
    if (line.startsWith("diff --git ")) throw new Error(`a file name that audit-run cannot read: ${line.slice(11)}`);
    if (!f || line.startsWith("+++") || line.startsWith("---")) continue;
    if (line.startsWith("new file mode ")) f.isNew = true;
    if (/^Binary files .* differ$/.test(line)) f.hidden = true;
    if (line.startsWith("-")) f.removed.push(line.slice(1));
    else if (line.startsWith("+")) f.added.push(line.slice(1));
  }
  return files;
}

const DIFF = ["-c", "core.quotePath=false", "diff", "-U0", "-M", ...PATCH];
function diffFiles(top, args) {
  const diff = git(top, [...DIFF, ...args]);
  if (!diff.ok) throw new Error(`git diff failed: ${diff.err}`);
  return parseDiff(diff.out);
}

// A hidden test file's lines, read as text whatever git was told (shared-git-state).
function shownLines(top, mergeBase, f) {
  const parts = diffFiles(top, ["--text", mergeBase, "--", ...new Set([f.from, f.to].map((p) => `:(literal)${p}`))]);
  return { ...f, removed: parts.flatMap((x) => x.removed), added: parts.flatMap((x) => x.added) };
}

// The assertions of a whole file before and after the change. One that is put in a string or a block comment by the lines
// around it is on no changed line.
function assertsInFile(top, mergeBase, f) {
  const base = f.isNew ? "" : showAt(top, mergeBase, f.from);
  if (base === null) throw new Error(`cannot read ${f.from} at ${mergeBase.slice(0, 7)}`);
  // Never through a link: that would count the assertions of another file.
  const now = path.join(top, f.to);
  const current = lstatSync(now, { throwIfNoEntry: false })?.isFile() ? readFileSync(now, "utf8") : "";
  const count = (name, text) => countInCode(readSource(text, name.endsWith(".kt")), [ASSERT]);
  return { base: count(f.from, base), current: count(f.to, current) };
}

export function audit({ top, rootRel = "", mergeBase }) {
  const prefix = rootRel ? `${rootRel}/` : "";
  const rel = (p) => (p.startsWith(prefix) ? p.slice(prefix.length) : null);
  const findings = [];
  // Working tree against the merge-base: committed and uncommitted changes, like scripts/verify.
  const files = diffFiles(top, [mergeBase, "--", rootRel || "."]);
  const changed = new Set();
  for (const file of files) {
    const from = rel(file.from);
    const to = rel(file.to);
    for (const p of [from, to]) if (p) changed.add(p);
    if (![from, to].some((p) => p && TEST_FILE.test(p))) continue;
    const f = file.hidden ? shownLines(top, mergeBase, file) : file;
    const shown = to ?? from;
    const removed = f.removed.reduce((n, l) => n + countAsserts(l), 0);
    const added = f.added.reduce((n, l) => n + countAsserts(l), 0);
    if (removed > added) findings.push({ file: shown, kind: "removed-assertions", detail: `${removed - added} assertion(s) removed (${removed} removed, ${added} added)` });
    else {
      const whole = assertsInFile(top, mergeBase, f);
      if (whole.base > whole.current) findings.push({ file: shown, kind: "removed-assertions", detail: `${whole.base - whole.current} assertion(s) no longer run (${whole.base} -> ${whole.current} in the file without its strings and comments)` });
    }
    for (const l of f.added) if (isEmptyCheck(l)) findings.push({ file: shown, kind: "empty-check", detail: l.trim() });
  }
  // New, untracked test files have nothing removed but can still add empty checks.
  const untracked = git(top, ["ls-files", "--others", "--exclude-standard", "-z", "--", rootRel || "."]).out.split("\0").filter(Boolean);
  for (const p of untracked) {
    const r = rel(p);
    if (!r) continue;
    changed.add(r);
    if (!TEST_FILE.test(r)) continue;
    for (const l of readFileSync(path.join(top, p), "utf8").split("\n")) if (isEmptyCheck(l)) findings.push({ file: r, kind: "empty-check", detail: l.trim() });
  }
  let cfg = {};
  try { cfg = JSON.parse(readFileSync(path.join(top, rootRel, "workflow.config.json"), "utf8")); } catch {}
  const protectedChanged = [...changed].filter((f) => isProtectedRel(f, cfg)).sort();
  // An exact revert of a commit on the base removes that commit's assertions on purpose (see verify/git.mjs).
  const removed = findings.some((f) => f.kind === "removed-assertions");
  const revertOf = removed && revertExceptionAllowed() ? exactRevertOf(top, mergeBase) : null;
  if (revertOf) return { findings: findings.filter((f) => f.kind !== "removed-assertions"), protectedChanged, revertOf, status: findings.some((f) => f.kind !== "removed-assertions") ? "fail" : "pass" };
  return { findings, protectedChanged, refused: removed ? refusedRevert(top, mergeBase) : null, status: findings.length ? "fail" : "pass" };
}

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { base: { type: "string" } } });
  const root = path.resolve(positionals[0] ?? ".");
  const topRes = existsSync(root) ? git(root, ["rev-parse", "--show-toplevel"]) : { ok: false };
  if (!topRes.ok) {
    console.error(`audit-run: ${root} is not inside a git repository.`);
    return 2;
  }
  const top = topRes.out;
  const rootRel = path.relative(realpathSync(top), realpathSync(root)).split(path.sep).join("/");
  let mergeBase;
  let baseName;
  if (values.base) {
    const mb = git(top, ["merge-base", namedBase(top, values.base), "HEAD"]);
    if (!mb.ok) {
      console.error(`audit-run: cannot find the base ${values.base}. Nothing was audited.`);
      return 2;
    }
    mergeBase = mb.out;
    baseName = values.base;
  } else {
    let cfg = {};
    try {
      cfg = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
    } catch {}
    const r = resolveBase(top, gitConfig(cfg).mergeInto);
    if (!r.base) {
      console.error("audit-run: no base branch found (main, dev or origin/<name>). Nothing was audited. Pass --base <ref>.");
      return 2;
    }
    mergeBase = r.mergeBase;
    baseName = r.base;
  }
  let r;
  try {
    r = audit({ top, rootRel, mergeBase });
  } catch (e) {
    console.error(`audit-run: ${e.message}. Nothing was audited.`);
    return 2;
  }
  console.log(`audit-run: root ${rootRel || "."}, base ${baseName}, merge-base ${mergeBase.slice(0, 7)}`);
  for (const f of r.findings) console.log(`fail  ${f.kind}  ${f.file}: ${f.detail}`);
  if (r.protectedChanged.length) console.log(`info  protected paths changed (CODEOWNERS review and CI check these): ${r.protectedChanged.join(", ")}`);
  if (r.revertOf) console.log(`info  exact revert of ${r.revertOf.slice(0, 12)}: removed assertions are allowed (a person merges reverts). CI does not allow it.`);
  if (r.refused) console.log(`info  ${r.refused}`);
  console.log(`audit-run: ${r.status === "pass" ? "PASS" : "FAIL"} (${r.findings.length} finding(s))`);
  return r.findings.length ? 1 : 0;
}

const isMain = (() => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (isMain) process.exit(main());
