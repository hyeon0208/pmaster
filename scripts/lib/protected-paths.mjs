// The one table of protected paths (T-024). The guard blocks writes to them, the permission prompt (protected-ask.mjs)
// asks about edits to them, its ⚠ line marks the checks themselves, and the CODEOWNERS lines (guard.mjs) are its owners.
import { realpathSync } from "node:fs";
import path from "node:path";
import { EVIDENCE_PROTECTED } from "./verify/evidence.mjs";

// pmaster's own top-level scripts. In a project connected with pmx-init --adopt (`"adopted": true` in workflow.config.json)
// only these and scripts/lib/ are protected, so the app's own scripts/ files stay the agent's (adopt-root-package).
// Elsewhere every top-level file of scripts/ is protected. A test keeps this list equal to pmaster's tracked scripts.
export const PMASTER_SCRIPTS = [
  "audit-run",
  "check-config.mjs",
  "check-docs.mjs",
  "check-private.mjs",
  "check-secrets",
  "check-skills.mjs",
  "check-versions.mjs",
  "compose-deploy",
  "cross-review",
  "dev-up",
  "doctor",
  "eval-skills",
  "land",
  "mistakes",
  "pmx-auto",
  "pmx-config",
  "pmx-init",
  "pmx-session",
  "pmx-status",
  "pmx-update",
  "prove-check",
  "review",
  "verify",
  "worktree-deps",
];
export const SCRIPTS_TOP = /^scripts\/[^/]+$/;

// Paths relative to the project root, matched in lower case (APFS is case-insensitive by default). Patterns with (^|\/)
// also match inside sub-projects such as examples/example-domain/. A path is protected when any row matches.
// - ask: false — never put to the permission prompt: git internals and check state (a person reviews source, not state).
// - core: true — the checks themselves: changing one can turn a check off, so the prompt shows ⚠. A test requires it
//   for every file the hooks, git hooks and check scripts load (scripts/test/codeowners.test.mjs
//   follows the source, protected-table.test.mjs runs them and records what they load).
// - top: true — a top-level scripts/ file: in an adopted project the row applies only to PMASTER_SCRIPTS.
// - owners: the row's CODEOWNERS globs, on every row but ask: false (not in git). A glob may be on several rows; the line
//   is written once, where it first comes. needs: the part (frontend, backend) a project must have to get the line; the installer knows its folder.
// - guard: false — acceptance.json only: a person reviews it, but the guard does not block it.
// Ask protectedRow or the guard's isProtectedRel whether a path is protected, never `re`: they know top, adopted and guard.
// Rows may overlap: asked when no matching row says ask: false, ⚠ when any matching row says core: true.
export const PROTECTED_PATHS = [
  { re: /(^|\/)\.claude(\/|$)/, owners: ["/.claude/"] },
  { re: /(^|\/)\.claude\/settings(\.local)?\.json$/, core: true, owners: ["/.claude/"] },
  { re: /^\.claude\/agents(\/|$)/, core: true, owners: ["/.claude/"] },
  { re: /(^|\/)\.githooks(\/|$)/, core: true, owners: ["/.githooks/"] },
  { re: /^\.github(\/|$)/, core: true, owners: ["/.github/"] },
  { re: /^\.git$/, ask: false }, // a worktree's pointer to its git dir: rewriting it swaps the config git reads
  { re: /^\.git\/(config|hooks(\/|$)|info(\/|$))/, ask: false },
  { re: SCRIPTS_TOP, top: true, owners: ["/scripts/"] }, // every top-level script; in an adopted project only PMASTER_SCRIPTS
  { re: /^scripts\/(verify|audit-run|land)$/, top: true, core: true, owners: ["/scripts/"] },
  // run a ⚠ module (pmx-init --mode runs git-config.mjs, doctor and dev-up run apps.mjs), or run before verify in the same worktree (worktree-deps)
  { re: /^scripts\/(prove-check|mistakes|pmx-auto|cross-review|pmx-init|worktree-deps|pmx-update|doctor|dev-up)$/, top: true, core: true, owners: ["/scripts/"] },
  { re: /^scripts\/check-[^/]+$/, top: true, core: true, owners: ["/scripts/"] },
  { re: /^scripts\/lib(\/|$)/, owners: ["/scripts/"] },
  { re: /^scripts\/lib\/(verify|audit|auto|codex)(\/|$)/, core: true, owners: ["/scripts/"] },
  // pmx-update: notice.mjs is loaded by the session-start hook; run.mjs fetches and runs install/update.mjs, which rewrites the checks
  { re: /^scripts\/lib\/(update|install)(\/|$)/, core: true, owners: ["/scripts/"] },
  { re: /^scripts\/lib\/(guard|protected-paths|protected-ask|env-files|land|pr-body|stop-hook|git-config|docs-guard|plan-gate|prove-check|mistakes)\.mjs$/, core: true, owners: ["/scripts/"] },
  // loaded by the hooks and checks above (the session-start, prompt and status line hooks, verify, review lineup)
  { re: /^scripts\/lib\/(apps|design-canvas|active-record|skills-hook|stage-line|status|status-command|task-records|task-state|state-file|docs-index|transcript-lines|cross-review|gradle-versions|json-schema)\.mjs$/, core: true, owners: ["/scripts/"] },
  { re: /^scripts\/lib\/review\/(lineup|change|patch|subscription|claude-reviewer)\.mjs$/, core: true, owners: ["/scripts/"] },
  { re: /(^|\/)workflow\.(config|schema)\.json$/, core: true, owners: ["workflow.config.json", "workflow.schema.json"] },
  { re: /^\.gitleaks(\.toml|ignore)$/, core: true, owners: ["/.gitleaks.toml", "/.gitleaksignore"] }, // gitleaks rules and ignored findings: widening them turns the secret scan off
  // Not blocked (AF15): the agent writes new criteria; verify fails on changed or removed approved items, a person reviews the rest.
  { re: /(^|\/)acceptance\.json$/, guard: false, owners: ["**/acceptance.json"] },
  { re: /(^|\/)\.pmaster\/state(\/|$)/, ask: false },
  { re: EVIDENCE_PROTECTED, ask: false },
  { re: /(^|\/)eslint\.(config|rules)\.[cm]?[jt]s$/, owners: ["eslint.config.*", "eslint.rules.*"], needs: "frontend" },
  { re: /(^|\/)eslint\.config\.[cm]?js$/, core: true, owners: ["eslint.config.*"], needs: "frontend" },
  { re: /(^|\/)eslint-rules\.test\.ts$/, owners: ["eslint-rules.test.ts"], needs: "frontend" },
  { re: /(^|\/)eslint-fixtures(\/|$)/, owners: ["eslint-fixtures/"], needs: "frontend" },
  { re: /(^|\/)src\/test\/kotlin\/(.+\/)?architecture(\/|$)/, owners: ["**/architecture/"], needs: "backend" },
  { re: /(^|\/)src\/test\/fixtures\/architecture(\/|$)/, owners: ["**/architecture/"], needs: "backend" },
  // What sets up a Codex session: its hooks and settings, in any folder (Codex reads those of every folder from the project
  // down to where it was opened), and pmaster's skills for it.
  { re: /(^|\/)\.codex(\/|$)/, core: true, owners: ["/.codex/"] },
  { re: /^\.agents\/skills\/pmx-[^/]+(\/|$)/, owners: ["/.agents/skills/pmx-*/"] },
];

// Close to APFS's case folding: macOS reads ſ (U+017F) as s, ß as ss and ﬁ as fi, so ſcripts/ is scripts/.
// NFKC maps ſ and ligatures; lower, upper, lower maps ß and ẞ to ss. Extra matches only block more.
export const fold = (rel) => rel.split(path.sep).join("/").normalize("NFKC").toLowerCase().toUpperCase().toLowerCase();

// Returns null for a path that is not protected, otherwise { ask, core } from the matching rows.
// cfg: the project's workflow.config.json; only `adopted: true` narrows scripts/ (a missing or unread config does not).
export function protectedRow(rel, cfg) {
  const r = fold(rel);
  if (r === "" || r === ".." || r.startsWith("../")) return null;
  const adopted = cfg?.adopted === true;
  const rows = PROTECTED_PATHS.filter((row) => row.guard !== false && row.re.test(r) && !(row.top && adopted && !PMASTER_SCRIPTS.includes(r.slice("scripts/".length))));
  if (!rows.length) return null;
  return { ask: rows.every((row) => row.ask !== false), core: rows.some((row) => row.core === true) };
}

// realpath of the nearest folder that exists, so /var and /private/var (macOS) compare equal for new files too.
// native: the on-disk spelling, so /USERS or a ſ in the root is the project, and a case-only difference shows.
export const realish = (p) => {
  for (let dir = p, rest = ""; ; rest = path.join(path.basename(dir), rest), dir = path.dirname(dir)) {
    try {
      return path.join(realpathSync.native(dir), rest);
    } catch {
      if (dir === path.dirname(dir)) return p;
    }
  }
};
