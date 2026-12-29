// What a run was when its runner last saved it, kept so that a resume does not have to believe run.json (resume-record,
// T-081): a leader could change that file, the frozen copy and the stored reviews past the guard, and a cut-off runner
// is not there to write its own values back. Each save goes to runs/<id>/sealed/<hash>.json on this computer, and only
// that hash to origin, as the message of a commit without files at refs/pmx-auto/<id> (no branch, no tag). A resume uses
// the file that matches origin's hash; from run.json it takes only what holds a task back (keepHolds, docs/adr/0020).
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { same } from "./gate.mjs";

export const RUN_ID = /^\d{8}-\d{6}$/;
const SPACE = "refs/pmx-auto/";
export const recordRef = (id) => `${SPACE}${id}`;
export const sealedDir = (runDir) => path.join(runDir, "sealed");

const hashOf = (text) => createHash("sha256").update(text).digest("hex");
const problemOf = (r) => (r.ok ? null : r.err.split("\n")[0] || "no answer");

// Values that say how far a step is, not what the run is: a save that changes only these is not sent again.
const PASSING = new Set(["step", "activeMs", "waitedMs", "cost", "mainAt"]);
export const lasting = (state) => JSON.stringify(state, (k, v) => (PASSING.has(k) ? undefined : v));

// state: { run, reviews } from the runner's memory. git(...args): the runner's git in the project, with a time limit.
// Returns null, or why origin did not take the hash. The earlier files go only once it did, so whenever the computer goes
// off, the file that origin names is here. The random value keeps the hash from confirming a guess of what is in the file.
export function keepState(git, runDir, id, state) {
  const text = JSON.stringify({ salt: randomBytes(16).toString("hex"), ...state });
  const hash = hashOf(text);
  const dir = sealedDir(runDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, `${hash}.json`), text, { flush: true });
  const tree = git("mktree");
  const commit = tree.ok ? git("-c", "user.name=pmx-auto", "-c", "user.email=pmx-auto@localhost", "commit-tree", tree.out, "-m", hash) : tree;
  // Over whatever is there: this runner's value is the right one, also after a push whose answer was lost.
  const push = commit.ok ? git("push", "-q", "origin", `+${commit.out}:${recordRef(id)}`) : commit;
  if (!push.ok) return problemOf(push);
  for (const f of readdirSync(dir)) if (f !== `${hash}.json`) rmSync(path.join(dir, f), { recursive: true, force: true });
  return null;
}

// The state whose hash the record's commit on origin holds, or null when that file is missing or was changed.
export function keptState(git, runDir, commit) {
  const hash = git("log", "-1", "--format=%B", commit).out;
  const file = path.join(sealedDir(runDir), `${hash}.json`);
  if (!/^[0-9a-f]{64}$/.test(hash) || !existsSync(file)) return null;
  const text = readFileSync(file);
  return hashOf(text) === hash ? JSON.parse(text) : null;
}

// Removes records from origin: this run's (it is done), or with others the ones earlier runs of this computer left (a new
// run starts). A run this computer does not know belongs to another one. What cannot be removed now goes the next time.
// Both return null, or why origin did not do it.
export const dropRecord = (git, id) => problemOf(git("push", "-q", "origin", `:${recordRef(id)}`));
export function dropEarlier(git, runsDir, id) {
  const here = new Set(readdirSync(runsDir));
  const list = git("ls-remote", "origin", `${SPACE}*`);
  const ids = list.out.split("\n").map((l) => l.split(`\t${SPACE}`)[1]).filter((x) => x && x !== id && here.has(x));
  return problemOf(ids.length ? git("push", "-q", "origin", ...ids.map((x) => `:${recordRef(x)}`)) : list);
}

// A task this run does not work on again.
export const ends = (t) => t.status === "merged" || (t.status === "held" && Boolean(t.retried || t.noRetry));

// Holds that run.json has and the kept state does not: decided while origin did not take the state, or after a leader
// changed git settings (nothing is pushed then). They count, because a hold only keeps a task from being merged:
// forgetting one would do a task again whose leader said BLOCKED (auto-blocked-hold). Nobody can tell who wrote them, so
// the report says so (unkept). Taken are only a hold's own values, and from a task that is over also what the report
// tells about it, which a second try would work with, all in the shape the runner writes: the report is made from them,
// and it also says what was changed. A task that run.json does not hold goes on as it was kept, and a held one that the
// kept list does not have is never tried.
const str = (x) => (typeof x === "string" ? x : "");
const flag = (x) => x === true;
const int = (x) => (Number.isInteger(x) ? x : 0);
const list = (of) => (x) => (Array.isArray(x) ? x.map(of) : []);
const shaped = (shape) => (x) => Object.fromEntries(Object.entries(shape).map(([k, of]) => [k, of(x?.[k])]));
const HOLD = { status: str, heldReason: str, noRetry: flag, retried: flag, leaderBlocked: str, localBranch: str, uncommitted: int, blocks: list(shaped({ tool: str, path: str, reason: str })), attempts: list(str) };
const sha = (x) => (/^[0-9a-f]{40,64}$/.test(str(x)) ? x : ""); // part of a link
const checks = list(shaped({ name: str, status: str, tests: list(str), more: int }));
const REPORTED = {
  pr: int,
  findings: list(shaped({ id: str, severity: str, title: str, file: str, line: int, perspective: str, closed: flag })),
  failedChecks: list(shaped({ head: str, verify: str, audit: str, dir: str, more: int, passedLater: flag, failed: checks })),
  ciFailures: list(shaped({ head: sha, open: flag, unread: flag, passedLater: flag, runs: list(shaped({ run: int, more: int, failed: checks })) })),
};
const TASK = { title: str, why: str, detail: str, toldSecurity: flag, added: flag, fixesMain: flag };
const pick = (t, shape) => Object.fromEntries(Object.entries(shape).map(([k, of]) => [k, t[k] == null ? t[k] : of(t[k])]));
const holdOf = (t) => pick(t, HOLD);
export function keepHolds(run, found) {
  for (const f of [].concat(found.tasks ?? [])) {
    const t = run.tasks.find((x) => x.id === f?.id);
    // Marks that also only hold back: no public words of its leader, no new criteria files.
    if (t) for (const k of ["toldSecurity", "criteriaClosed"]) if (f[k]) t[k] = true;
    if (f?.status !== "held") continue;
    const hold = holdOf(f);
    if (t && (ends(t) || same(holdOf(t), hold))) continue;
    if (!t) {
      if (str(f.id)) run.tasks.push({ id: f.id, ...pick(f, TASK), shas: [], ...hold, ...pick(f, REPORTED), noRetry: true, unkept: true });
      continue;
    }
    Object.assign(t, hold, { retried: t.retried || hold.retried, unkept: true });
    if (ends(t)) for (const [k, v] of Object.entries(pick(f, REPORTED))) t[k] = v ?? t[k];
  }
}

// What was changed since, for the report: names of values, tasks and "reviews". run.json and the reviews are written
// before the state is kept, so after a cut-off they may be ahead of it. Named is only what that cannot explain: a value the
// runner sets once, or something that is gone.
export function changedSince({ run, reviews }, found, foundReviews) {
  const names = ["words", "reviewers", "startMain", "frozenHash"].filter((k) => run[k] !== undefined && !same(run[k], found[k]));
  const text = (t) => [t.title, t.why, t.detail, t.depends, t.dependsWhy, t.from];
  const tasks = run.tasks.filter((t) => {
    const f = [].concat(found.tasks ?? []).find((x) => x?.id === t.id);
    return !f || !same(text(t), text(f)) || (t.shas ?? []).some((sha) => ![].concat(f.shas ?? []).includes(sha));
  });
  const lost = Object.entries(reviews).some(([file, review]) => !same(review, foundReviews[file]));
  return [...names, ...tasks.map((t) => t.id), ...(lost ? ["reviews"] : [])];
}
