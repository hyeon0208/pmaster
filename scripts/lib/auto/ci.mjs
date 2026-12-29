// What the runner asks GitHub's checks, and when it lets CI judge a pull request instead of running the frozen checks
// itself (auto-fast). gh(cwd, ...args) and git(cwd, ...args) are the runner's own.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { BASE_CHECKS, judgedByCi, REQUIRED_CHECKS } from "../git-config.mjs";
import { RECORD } from "../review/change.mjs";
import { WHOLE } from "../verify/git.mjs";
import { isTestFile } from "../verify/test-count.mjs";
import { failedInEvidence, namedChecks } from "./check-logs.mjs";

// CI state from GitHub's check runs and statuses. needed: check names that must have run and passed; "missing" when all
// others passed without one of them. "failing": one failed and others still go on.
export function ciState(checkRuns, statuses = [], needed = []) {
  const all = [...checkRuns.map((c) => ({ done: c.status === "completed", good: ["success", "skipped", "neutral"].includes(c.conclusion) })), ...statuses.map((s) => ({ done: s.state !== "pending", good: s.state === "success" }))];
  if (!all.length) return "none";
  if (all.some((x) => !x.done)) return all.some((x) => x.done && !x.good) ? "failing" : "pending";
  if (!all.every((x) => x.good)) return "failure";
  return needed.every((name) => checkRuns.some((c) => c.name === name && c.conclusion === "success")) ? "success" : "missing";
}

const rows = (r) => r.out.split("\n").filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const askCheckRuns = (gh, root, repo, sha) => gh(root, "api", "--paginate", `repos/${repo}/commits/${sha}/check-runs?per_page=100`, "--jq", ".check_runs[] | tojson");
const askStatuses = (gh, root, repo, sha) => gh(root, "api", "--paginate", `repos/${repo}/commits/${sha}/status?per_page=100`, "--jq", ".statuses[] | tojson");

// The state right now, without waiting. A question GitHub did not answer is no answer ("unknown", asked again), never
// "no checks" or a pass.
// later(time): the check ended too late to count; it was still going then.
export function readCi(gh, root, repo, sha, needed = [], later = () => false) {
  const runs = askCheckRuns(gh, root, repo, sha);
  if (!runs.ok) return "unknown"; // the second question may take as long as the first
  const statuses = askStatuses(gh, root, repo, sha);
  const then = (list, ended, going) => rows(list).map((c) => (later(c[ended]) ? { ...c, ...going } : c));
  return statuses.ok ? ciState(then(runs, "completed_at", { status: "in_progress", conclusion: null }), then(statuses, "updated_at", { state: "pending" }), needed) : "unknown";
}

// Which of these checks did not run and pass on that commit.
export function notRun(gh, root, repo, sha, names) {
  const runs = rows(askCheckRuns(gh, root, repo, sha));
  return names.filter((name) => !runs.some((c) => c.name === name && c.conclusion === "success"));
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

const failedOf = (runs) => rows(runs).filter((c) => c.status === "completed" && !["success", "skipped", "neutral"].includes(c.conclusion));

// What the jobs that run scripts/verify upload (.github/workflows/ci.yml).
const EVIDENCE = { [REQUIRED_CHECKS[0]]: "verify-evidence", [BASE_CHECKS]: "verify-evidence-base" };
const MAX_EVIDENCE = 50 * 1024 * 1024; // bytes, as uploaded

// The failed checks in one artifact of a CI run, and why they, or some of them, could not be read. cut: GitHub did not answer.
function readEvidence(gh, root, repo, run, name, dir) {
  if (!run) return { failed: [], problem: `no CI run to take ${name} from` };
  const asked = gh(root, "api", `repos/${repo}/actions/runs/${run}/artifacts?name=${name}`, "--jq", ".artifacts[] | tojson");
  const artifact = rows(asked).find((a) => a.name === name && !a.expired);
  if (!artifact) return { failed: [], problem: asked.err || `CI run ${run} has no ${name}`, cut: asked.cut };
  if (!(artifact.size_in_bytes <= MAX_EVIDENCE)) return { failed: [], problem: `${name} is too large (${artifact.size_in_bytes} bytes)` };
  const to = path.join(dir, `${run}-${name}`);
  mkdirSync(to, { recursive: true });
  const got = gh(root, "run", "download", String(run), "--repo", repo, "-n", name, "-D", to);
  if (!got.ok) return { failed: [], problem: got.err || `${name} could not be downloaded`, cut: got.cut };
  const { failed, whole } = failedInEvidence(to);
  return { failed, problem: whole ? null : `${name} has no result.json, or one that cannot be read` };
}

// One entry for each check, with the tests of all.
function mergedChecks(failed) {
  const byName = new Map();
  for (const { name, status, tests } of failed) {
    if (!byName.has(name)) byName.set(name, { name, status, tests: new Set() });
    for (const t of tests) byName.get(name).tests.add(t);
  }
  return [...byName.values()].map((f) => ({ ...f, tests: [...f.tests] }));
}

// What failed in the CI of a commit: { head, runs: [{ run, failed, more }], open, unread, problem }. For the report only,
// never for a verdict: code of the branch wrote the evidence. A GitHub check or commit status whose evidence names nothing
// is told by its own name. runs: by the CI run to link to (0: none of this repository). open: CI had not ended. unread: names
// could not be fetched, and problem says why. No runs: GitHub did not say what failed.
export function ciFailure(gh, root, repo, sha) {
  const at = `https://github.com/${repo}/actions/runs/`;
  const runOf = (url) => (url?.startsWith(at) ? Number.parseInt(url.slice(at.length), 10) || 0 : 0);
  const checks = askCheckRuns(gh, root, repo, sha);
  const statuses = checks.cut ? { ok: true, out: "" } : askStatuses(gh, root, repo, sha);
  const bad = [
    ...failedOf(checks).map((c) => ({ name: c.name, status: c.conclusion, run: runOf(c.details_url), evidence: EVIDENCE[c.name] })),
    ...rows(statuses).filter((s) => !["success", "pending"].includes(s.state)).map((s) => ({ name: s.context, status: s.state, run: runOf(s.target_url) })),
  ];
  const unanswered = [checks, statuses].find((r) => !r.ok);
  let problem = unanswered ? unanswered.err || "GitHub did not say what failed" : null;
  let silent = Boolean(unanswered?.cut); // a GitHub that does not answer is not asked again: each time takes a minute
  const byRun = new Map(bad.map(({ run }) => [run, { found: [], others: [] }]));
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-ci-"));
  try {
    for (const { name, status, run, evidence } of bad) {
      const read = evidence && !silent ? readEvidence(gh, root, repo, run, evidence, dir) : { failed: [] };
      problem ??= read.problem ?? null;
      silent ||= Boolean(read.cut);
      const of = byRun.get(run);
      of.found = of.found.concat(read.failed);
      if (!read.failed.length || read.problem) of.others.push({ name, status });
    }
    const runs = [...byRun].map(([run, { found, others }]) => ({ run, ...namedChecks([...mergedChecks(found), ...others], dir) }));
    const open = rows(checks).some((c) => c.status !== "completed") || rows(statuses).some((s) => s.state === "pending");
    return { head: sha, runs, open, unread: Boolean(problem), problem };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The end of the failing jobs' logs: a leader has no GitHub login to read them with.
export function failedLogs(gh, root, repo, sha, max = 6000) {
  const bad = failedOf(askCheckRuns(gh, root, repo, sha));
  const each = Math.floor(max / Math.max(1, bad.length));
  return bad.map((c) => {
    const job = /\/job\/(\d+)/.exec(c.details_url ?? "")?.[1];
    const log = job ? jobLog(gh, root, repo, job) : "";
    return `### ${c.name}: ${c.conclusion}\n${log.slice(-each) || "(GitHub gave no log.)"}`;
  }).join("\n\n");
}

// A failed job's log up to its last error line. gh gives the failed step's only once the whole run has ended; the log of
// the whole job is there as soon as the job has ended. That one, and gh's when it cannot tell which step failed, go on
// with the steps that clean up.
function jobLog(gh, root, repo, job) {
  let log = gh(root, "run", "view", "--repo", repo, "--job", job, "--log-failed").out;
  if (!log) {
    const whole = gh(root, "api", `repos/${repo}/actions/jobs/${job}/logs`);
    log = whole.ok ? whole.out : ""; // what it printed otherwise is GitHub's error, not a log
  }
  return /^[\s\S]*##\[error\].*/.exec(log)?.[0] ?? log;
}

// The files a range changes, a moved file as its old and new path. -z: git quotes names outside ASCII otherwise, and no
// rule about paths would match them. null when git cannot say.
export function changedPaths(git, wt, range) {
  const r = git(wt, "diff", WHOLE, "--name-only", "--no-renames", "-z", range);
  return r.ok ? r.out.split("\0").filter(Boolean) : null;
}

// Files that decide what CI runs. A change to one is checked by the frozen tools too, since CI would run the changed one.
const DECIDES_CI = /^(\.github\/|package\.json$|workflow\.config\.json$)/;

// The texts of the workflows at a commit, by path.
const workflowsAt = (git, wt, ref) => new Map(git(wt, "ls-tree", "--name-only", "-z", ref, ".github/workflows/").out.split("\0").filter((f) => /\.ya?ml$/.test(f)).map((f) => [f, git(wt, "show", `${ref}:${f}`).out]));

// The checks of pmaster's CI that the workflows at this commit have. Main's CI is read by these names: with any check
// that passed taken for "CI passed", the secret scan alone would say so while the tests still run.
export function checksAt(git, wt, ref) {
  const names = [...workflowsAt(git, wt, ref).values()].flatMap((text) => [...text.matchAll(/^\s*name:\s*(["']?)(.+?)\1\s*$/gm)].map((m) => m[2]));
  return REQUIRED_CHECKS.filter((name) => names.includes(name));
}

// What gh or git said, in one line.
export const firstLine = ({ out, err }) => (err || out).split("\n")[0].replace(/^gh: /, "") || "no answer";

// The account that gh uses: { login, scopes }, or { isLoggedOut } or { said } (what GitHub answered) when it is not known.
// scopes: null for a token that does not tell them. gh auth status would answer for every account and host it knows.
// ask: the gh of the caller, (folder, ...args) => { ok, out, err }. A gh that is not installed says nothing at all.
export function accountOf(ask, root) {
  const user = ask(root, "api", "user", "-i", "--jq", ".login");
  if (!user.ok && (/HTTP 401|gh auth login|ENOENT/.test(user.err) || !(user.err || user.out))) return { isLoggedOut: true };
  if (!user.ok) return { said: firstLine(user) };
  const scopes = /^x-oauth-scopes:(.*)$/im.exec(user.out)?.[1].trim();
  return { login: user.out.split("\n").at(-1), scopes: scopes ? scopes.split(",").map((x) => x.trim()) : null };
}

// What GitHub's rules ask of a branch: { pr, checks, contexts, approvals, onlyBlocks, read, why, said }. contexts: the names
// of the required checks. approvals: how many a person has to give. onlyBlocks: the one rule blocks force pushes and deletion and asks nothing else (protectionBody(false)).
// read: both places that hold rules answered. why: how come something is not asked: "none" (no rule), "partial" (a rule
// without it), "plan" (a private repository of this plan cannot have one) or "unread" (nobody knows; said: what GitHub said).
export function branchRules(gh, root, repo, branch) {
  const rules = gh(root, "api", `repos/${repo}/rules/branches/${branch}`);
  // Classic branch protection (what scripts/pmx-config github sets) is not in the rules API.
  const classic = gh(root, "api", `repos/${repo}/branches/${branch}/protection`);
  const parsed = (r) => {
    try {
      return r.ok ? JSON.parse(r.out) : null;
    } catch {
      return null; // an answer that is no JSON is not known, and must not end a run
    }
  };
  const answer = (r) => {
    const text = `${r.out} ${r.err}`;
    if (parsed(r)) return "read";
    if (/Branch not protected/.test(text)) return "none";
    return /403/.test(text) && /Upgrade to GitHub/.test(text) ? "plan" : "unread";
  };
  const answers = [rules, classic].map(answer);
  const list = parsed(rules) ?? [];
  const old = parsed(classic) ?? {};
  const pull = list.filter((x) => x.type === "pull_request");
  const asked = old.required_status_checks;
  const contexts = [...list.filter((x) => x.type === "required_status_checks").flatMap((x) => x.parameters?.required_status_checks ?? []), ...(asked?.checks ?? [])].map((x) => x.context).concat(asked?.contexts ?? []);
  const unread = answers.indexOf("unread");
  return {
    pr: Boolean(pull.length || old.required_pull_request_reviews),
    checks: contexts.length > 0,
    contexts,
    approvals: Math.max(0, old.required_pull_request_reviews?.required_approving_review_count ?? 0, ...pull.map((x) => x.parameters?.required_approving_review_count ?? 0)),
    onlyBlocks: Boolean(parsed(classic)) && !list.length && Object.entries(old).every(([key, x]) => key === "url" || x?.enabled === false),
    read: unread < 0,
    why: unread >= 0 ? "unread" : answers.includes("plan") ? "plan" : parsed(classic) || list.length ? "partial" : "none",
    said: unread < 0 ? "" : ([rules, classic][unread].err || [rules, classic][unread].out).split("\n")[0].replace(/^gh: /, "").slice(0, 200) || "no answer",
  };
}

// Does CI alone check this change? Only where main's own workflow has the job that runs the base branch's scripts, and
// the change does not touch what decides CI. cfg: the frozen workflow.config.json.
export function ciChecksAlone({ git, wt, main, cfg, changed }) {
  if (!changed || changed.some((f) => DECIDES_CI.test(f))) return false;
  const files = workflowsAt(git, wt, main);
  return judgedByCi(cfg, [...files.keys()], (f) => files.get(f));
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
