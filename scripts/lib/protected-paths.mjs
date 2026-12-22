// The one table of protected paths (T-024). The guard blocks writes to them, the permission prompt (protected-ask.mjs)
// asks about edits to them, and its ⚠ line marks the checks themselves; CODEOWNERS (guard.mjs) is tested against it.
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
//   for every file the hooks, git hooks and check scripts load (scripts/test/codeowners.test.mjs).
// - top: true — a top-level scripts/ file: in an adopted project the row applies only to PMASTER_SCRIPTS.
// Rows may overlap: asked when no matching row says ask: false, ⚠ when any matching row says core: true.
export const PROTECTED_PATHS = [
  { re: /(^|\/)\.claude(\/|$)/ },
  { re: /(^|\/)\.claude\/settings(\.local)?\.json$/, core: true },
  { re: /^\.claude\/agents(\/|$)/, core: true },
  { re: /(^|\/)\.githooks(\/|$)/, core: true },
  { re: /^\.github(\/|$)/, core: true },
  { re: /^\.git$/, ask: false }, // a worktree's pointer to its git dir: rewriting it swaps the config git reads
  { re: /^\.git\/(config|hooks(\/|$)|info(\/|$))/, ask: false },
  { re: SCRIPTS_TOP, top: true }, // every top-level script; in an adopted project only PMASTER_SCRIPTS
  { re: /^scripts\/(verify|audit-run|land)$/, top: true, core: true },
  // run a ⚠ module (pmx-init --mode runs git-config.mjs), or run before verify in the same worktree (worktree-deps)
  { re: /^scripts\/(prove-check|mistakes|pmx-auto|cross-review|pmx-init|worktree-deps|pmx-update)$/, top: true, core: true },
  { re: /^scripts\/check-[^/]+$/, top: true, core: true },
  { re: /^scripts\/lib(\/|$)/ },
  { re: /^scripts\/lib\/(verify|audit|auto)(\/|$)/, core: true },
  // pmx-update: notice.mjs is loaded by the session-start hook; run.mjs fetches and runs install/update.mjs, which rewrites the checks
  { re: /^scripts\/lib\/(update|install)(\/|$)/, core: true },
  { re: /^scripts\/lib\/(guard|protected-paths|protected-ask|env-files|land|pr-body|stop-hook|git-config|docs-guard|plan-gate|prove-check|mistakes)\.mjs$/, core: true },
  // loaded by the hooks and checks above (the session-start, prompt and status line hooks, verify, review lineup)
  { re: /^scripts\/lib\/(active-record|skills-hook|stage-line|status|status-command|task-records|task-state|state-file|docs-index|cross-review|gradle-versions|json-schema)\.mjs$/, core: true },
  { re: /^scripts\/lib\/review\/(lineup|change)\.mjs$/, core: true },
  { re: /(^|\/)workflow\.(config|schema)\.json$/, core: true },
  { re: /^\.gitleaks(\.toml|ignore)$/, core: true }, // gitleaks rules and ignored findings: widening them turns the secret scan off
  // acceptance.json is not here (AF15): the agent writes new criteria; verify fails on changed or removed approved items, CODEOWNERS reviews the rest.
  { re: /(^|\/)\.pmaster\/state(\/|$)/, ask: false },
  { re: EVIDENCE_PROTECTED, ask: false },
  { re: /(^|\/)eslint\.(config|rules)\.[cm]?[jt]s$/ },
  { re: /(^|\/)eslint\.config\.[cm]?js$/, core: true },
  { re: /(^|\/)eslint-rules\.test\.ts$/ },
  { re: /(^|\/)eslint-fixtures(\/|$)/ },
  { re: /(^|\/)src\/test\/kotlin\/(.+\/)?architecture(\/|$)/ },
  { re: /(^|\/)src\/test\/fixtures\/architecture(\/|$)/ },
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
  const rows = PROTECTED_PATHS.filter((row) => row.re.test(r) && !(row.top && adopted && !PMASTER_SCRIPTS.includes(r.slice("scripts/".length))));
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
