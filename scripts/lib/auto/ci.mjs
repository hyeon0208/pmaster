// What the runner asks GitHub's checks, and when it lets CI judge a pull request instead of running the frozen checks
// itself (auto-fast). gh(cwd, ...args) and git(cwd, ...args) are the runner's own.
import { BASE_CHECKS, judgedByCi } from "../git-config.mjs";
import { RECORD } from "../review/change.mjs";
import { WHOLE } from "../verify/git.mjs";
import { isTestFile } from "../verify/test-count.mjs";

// CI state from GitHub's check runs and statuses. needed: check names that must have run and passed; "missing" when all
// others passed without one of them.
export function ciState(checkRuns, statuses = [], needed = []) {
  const all = [...checkRuns.map((c) => ({ done: c.status === "completed", good: ["success", "skipped", "neutral"].includes(c.conclusion) })), ...statuses.map((s) => ({ done: s.state !== "pending", good: s.state === "success" }))];
  if (!all.length) return "none";
  if (all.some((x) => !x.done)) return "pending";
  if (!all.every((x) => x.good)) return "failure";
  return needed.every((name) => checkRuns.some((c) => c.name === name && c.conclusion === "success")) ? "success" : "missing";
}

const rows = (r) => r.out.split("\n").filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const askCheckRuns = (gh, root, repo, sha) => gh(root, "api", "--paginate", `repos/${repo}/commits/${sha}/check-runs?per_page=100`, "--jq", ".check_runs[] | tojson");

// The state right now, without waiting. A question GitHub did not answer is no answer ("unknown", asked again), never
// "no checks" or a pass.
export function readCi(gh, root, repo, sha, needed = []) {
  const runs = askCheckRuns(gh, root, repo, sha);
  const statuses = gh(root, "api", "--paginate", `repos/${repo}/commits/${sha}/status?per_page=100`, "--jq", ".statuses[] | tojson");
  return runs.ok && statuses.ok ? ciState(rows(runs), rows(statuses), needed) : "unknown";
}

export const CI_TIMEOUT_MS = 90 * 60_000;
export const CI_GRACE_MS = 3 * 60_000; // checks take a moment to show up
// What a state read elapsed ms after the push means: checks not there yet, or still going, are "pending" for a while.
export function settled(state, elapsed) {
  if (state === "success" || state === "failure") return state;
  if (state === "none" || state === "missing") return elapsed > CI_GRACE_MS ? state : "pending";
  return elapsed > CI_TIMEOUT_MS ? "timeout" : "pending";
}

// One read of a commit that is watched since watch.at. GitHub not answering has a limit of its own, from its first missed
// answer: a read that fails late must not turn a CI that passed long ago into a timeout.
export function watched(watch, state, now = Date.now()) {
  if (state !== "unknown") {
    watch.unknownAt = null;
    return settled(state, now - watch.at);
  }
  watch.unknownAt ??= now;
  return now - watch.unknownAt > CI_TIMEOUT_MS ? "timeout" : "pending";
}

// The end of the failing jobs' logs: a leader has no GitHub login to read them with.
export function failedLogs(gh, root, repo, sha, max = 6000) {
  const bad = rows(askCheckRuns(gh, root, repo, sha)).filter((c) => c.status === "completed" && !["success", "skipped", "neutral"].includes(c.conclusion));
  const each = Math.floor(max / Math.max(1, bad.length));
  return bad.map((c) => {
    const job = /\/job\/(\d+)/.exec(c.details_url ?? "")?.[1];
    const log = job ? gh(root, "run", "view", "--repo", repo, "--job", job, "--log-failed").out : "";
    return `### ${c.name}: ${c.conclusion}\n${log.slice(-each)}`;
  }).join("\n\n");
}

// The files a range changes, a moved file as its old and new path. -z: git quotes names outside ASCII otherwise, and no
// rule about paths would match them. null when git cannot say.
export function changedPaths(git, wt, range) {
  const r = git(wt, "diff", WHOLE, "--name-only", "--no-renames", "-z", range);
  return r.ok ? r.out.split("\0").filter(Boolean) : null;
}

// Files that decide what CI runs. A change to one is checked by the frozen tools too, since CI would run the changed one.
const DECIDES_CI = /^(\.github\/|package\.json$|workflow\.config\.json$)/;

// Does CI alone check this change? Only where main's own workflow has the job that runs the base branch's scripts, and
// the change does not touch what decides CI. cfg: the frozen workflow.config.json.
export function ciChecksAlone({ git, wt, main, cfg, changed }) {
  if (!changed || changed.some((f) => DECIDES_CI.test(f))) return false;
  const files = git(wt, "ls-tree", "--name-only", "-z", main, ".github/workflows/").out.split("\0");
  return judgedByCi(cfg, files, (f) => git(wt, "show", `${main}:${f}`).out);
}
export { BASE_CHECKS };

// A change so small that CI alone is enough and no reviewer reads it (the person's decision of 2026-12-22): at most 10
// changed lines of ordinary code, outside tests, documents and task records. Only kinds of files named here count as
// ordinary code: a safety file (protected paths, build and test settings), a dependency, server, database or agent
// instruction file gets its reviewer whatever its size, and so does code whose path speaks of login, permissions, money
// or secrets. Tests may be longer, but not without end: code can call into a test file.
const DOC = /^(docs\/.*\.md|README(\.\w+)?\.md)$/;
const CODE = /\.([cm]?[jt]sx?|vue|svelte|kt|java|py|css|scss|html)$/;
const CAREFUL = /(^|\/)(migrations?|infra)\/|\.config\.[cm]?[jt]s$|auth|log-?in|sign-?in|security|permission|role|password|secret|token|session|crypt|pay|billing|refund|order/i;
export const LIGHT_LINES = 10;
export const LIGHT_TEST_LINES = 150;
export function lightChange({ git, wt, main, head, safety }) {
  if (safety.length) return false;
  const r = git(wt, "diff", WHOLE, "--numstat", "--no-renames", "-z", `${main}...${head}`);
  if (!r.ok) return false;
  let lines = 0;
  let testLines = 0;
  for (const row of r.out.split("\0").filter(Boolean)) {
    const [a, d, f] = row.split("\t");
    if (!f) return false;
    if (RECORD.test(f) || DOC.test(f)) continue;
    if (a === "-") return false; // binary
    const n = Number(a) + Number(d);
    if (isTestFile(f)) testLines += n;
    else if (!CODE.test(f) || CAREFUL.test(f)) return false;
    else lines += n;
  }
  return lines <= LIGHT_LINES && testLines <= LIGHT_TEST_LINES;
}
