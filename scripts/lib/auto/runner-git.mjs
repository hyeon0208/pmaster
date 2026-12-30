// The git calls of autonomous work's runner, and the names and waiting times that go with them. Its own git commands have
// neither the GitHub login nor the project's hooks; those with origin run in its own repository (origin.mjs).
import { spawnSync } from "node:child_process";
import { personOnly } from "../guard.mjs";
import { apartVars, PATCH } from "../verify/git.mjs";
import { LEFTOVER_MS, runLimited } from "../verify/limited.mjs";
import { sessionEnv } from "./claude.mjs";
import { ORIGIN_MS, originEnv } from "./origin.mjs";
import { changedPaths } from "./ci.mjs";

export const MERGED_INTO = "main"; // whatever the default branch of the repository is
export const POLL_MS = Number(process.env.PMX_AUTO_POLL_MS || 15_000);
export const FETCH_MS = 10 * 60_000; // one fetch of main

export const sh = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, ...opts });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), raw: r.stdout ?? "", err: (r.stderr ?? "").trim(), code: r.status };
};

// No git hooks in the runner's own git commands: with a relative core.hooksPath they come from the branch, which the
// leader may change (auto-guard), and the runner holds the GitHub login. The frozen checks and CI cover what hooks check.
// core.fsmonitor runs a program on status and diff, so it is off too; a changed git config is put back (shared-git.mjs).
const OWN = ["-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false"];

// Without the runner's GitHub login: the person's folders and the leaders' share one .git. What needs the login goes
// through the runner's own repository (origin.mjs). Nobody is there to close an editor, whichever the person has set.
export const git = (cwd, ...args) => sh("git", [...OWN, ...args], { cwd, env: sessionEnv(process.env, { ...apartVars(cwd), GIT_EDITOR: "true" }) });

// How many files of a work folder are not committed.
export const uncommitted = (wt) => git(wt, "status", "--porcelain", "-uall").out.split("\n").filter(Boolean).length;

// The patch of a change. What git cannot show is not judged: this throws with git's reason.
export function patchOf(repo, range, files = []) {
  const r = git(repo, "diff", ...PATCH, range, "--", ...files);
  if (!r.ok) throw new Error(`git diff: ${r.err.split("\n")[0] || "no answer"}`);
  return r.out;
}

// What main..head changes of the files that only a person may change (guard.mjs), also when main has moved on: a change that main
// has too by now is none. A link in the place of a folder that holds such a file counts as that file.
export function personOnlyIn(repo, main, head) {
  const now = changedPaths(git, repo, `${main}..${head}`);
  if (!now) throw new Error(`git diff: no answer for ${main}..${head}`);
  const since = new Set(changedPaths(git, repo, `${main}...${head}`) ?? now); // no common commit: all of it is new
  return now.filter((f) => since.has(f) && (personOnly(f) || personOnly(`${f}/settings.json`)));
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const branchOf = (run, task) => `auto/${run.id}/${task.id}`;

// Its name on origin. After a pull request that was merged early (Runner.noticeEarlyMerge) the next one gets a name of its own:
// GitHub may have deleted the old branch, or a person may have pushed there.
export const originBranch = (run, task) => `${branchOf(run, task)}${task.mergedEarly ? `-pr${task.mergedEarly.length + 1}` : ""}`;

// Git with origin in the runner's own repository (origin.mjs), not waited for in one blocking call: the other tasks and a
// person's stop are seen meanwhile. ok, and what git said.
export async function askGit(cwd, ms, args, shouldStop) {
  const r = await runLimited("git", [...OWN, ...args], { cwd, env: originEnv(cwd), limitSec: ms / 1000, leftoverMs: LEFTOVER_MS, shouldStop });
  return { ok: r.exit === 0, out: r.stdout, err: r.cut ?? r.output.trim() };
}

// Like every runner git command, without the worktree's hooks (CI scans for secrets again). head: the commit whose
// criteria passed, not whatever HEAD is by now, so origin holds only commits that passed (changedCriteria counts on it).
// pushed: the commit that the runner put there last ("": none yet). Origin takes the push only over that one, so what a
// person pushed to the pull request stays, wherever the tracking ref on this computer is.
export function pushBranch(cwd, branch, head = "HEAD", { pushed = "", shouldStop } = {}) {
  return askGit(cwd, FETCH_MS, ["push", "-q", `--force-with-lease=refs/heads/${branch}:${pushed}`, "origin", `${head}:refs/heads/${branch}`], shouldStop);
}

// Git with origin, which may not answer. cwd: the runner's own repository, or the person's before any leader works.
export const withOrigin = (cwd) => (...args) => sh("git", [...OWN, ...args], { cwd, env: originEnv(cwd), timeout: ORIGIN_MS });

export const jsonAt = (cwd, ref, f) => { try { return JSON.parse(git(cwd, "show", `${ref}:${f}`).out); } catch { return null; } };

export function acceptanceAt(cwd, ref) {
  const files = git(cwd, "ls-tree", "-r", "--name-only", ref, "--", "product/features").out.split("\n").filter((f) => f.endsWith("/acceptance.json"));
  return Object.fromEntries(files.map((f) => [f, jsonAt(cwd, ref, f)]));
}

export function autoMergeChanged(cwd, base, head) {
  const read = (ref) => { try { return JSON.parse(git(cwd, "show", `${ref}:workflow.config.json`).out).git?.autoMerge ?? false; } catch { return false; } };
  return read(base) !== read(head);
}
