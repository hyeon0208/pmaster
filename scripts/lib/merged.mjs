// Whether the work of a task that waits for its merge is on the base branch (local-tasks). Only what git or GitHub says
// counts; without an answer the task keeps waiting, with the reason.
import { spawnSync } from "node:child_process";
import { field } from "./task-records.mjs";

const GH_MS = 3_000; // hooks ask too, so a slow GitHub is cut
const git = (root, ...args) => {
  const r = spawnSync("git", ["--no-optional-locks", ...args], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
};
export const branchTip = (root, branch) => git(root, "rev-parse", "--verify", "--quiet", "refs/heads/" + branch + "^{commit}");
// needPR: where work goes in by pull requests only what origin has counts; anybody can move the local branch.
const basesOf = (root, mergeInto, needPR = false) => [...(needPR && git(root, "remote", "get-url", "origin") !== null ? [] : ["refs/heads/"]), "refs/remotes/origin/"].map((p) => p + mergeInto).filter((r) => git(root, "rev-parse", "--verify", "--quiet", r) !== null);
export const onBase = (root, sha, { mergeInto, needPR }) => basesOf(root, mergeInto, needPR).some((r) => git(root, "merge-base", "--is-ancestor", sha, r) !== null);

// Whether the branch has a commit that was made there since the task started (from), as its reflog tells. A branch that only
// follows the base or another task's branch, by a rebase or a reset too, has no work of its own that could be merged.
export function madeHere(root, branch, from) {
  const moves = (git(root, "log", "-g", "--format=%H %gs", "refs/heads/" + branch, "--") ?? "").split("\n").filter(Boolean);
  const start = moves.findIndex((m) => m.startsWith(from + " "));
  const at = new Map(); // commit the branch was at -> whether it had work then
  let made = false;
  for (const move of (start < 0 ? moves : moves.slice(0, start)).reverse()) {
    const [tip, what] = [move.slice(0, 40), move.slice(41)];
    if (/^(commit|cherry-pick|am|revert)\b/.test(what)) made = true;
    else if (/^(rebase|pull|merge)\b/.test(what)) made &&= !what.endsWith(" onto " + tip); // a rebase that left none of its commits
    else made = at.get(tip) ?? false; // a reset: back to what it had there
    at.set(tip, made);
  }
  return made;
}

const KEYS = "number,state,mergeCommit,headRefName,headRefOid,baseRefName,isCrossRepository";
function gh(root, args) {
  const r = spawnSync("gh", args, { cwd: root, encoding: "utf8", timeout: GH_MS, killSignal: "SIGKILL" });
  try {
    return r.status === 0 ? JSON.parse(r.stdout) : null;
  } catch {
    return null;
  }
}

// The commit to keep for a task that waits: the tip of its branch when that is not on the base yet, else what is written.
export function headNow(root, line, g) {
  const tip = branchTip(root, field(line, "branch"));
  return tip && !onBase(root, tip, g) && madeHere(root, field(line, "branch"), field(line, "from")) ? tip : field(line, "head") || "none";
}

// { merged: <commit on the base> } or { why }, and head: the commit the answer is about.
export function mergedState(root, line, g) {
  const { mergeInto, needPR } = g;
  const branch = field(line, "branch");
  const tip = branchTip(root, branch);
  const head = headNow(root, line, g);
  if (tip && onBase(root, tip, g) && madeHere(root, branch, field(line, "from"))) return { merged: tip, head: tip };
  if (head === "none") return { head, why: "nothing was committed on " + branch + " since the task started, so nothing is merged. If its work is merged, a person types: ! scripts/pmx-task done <task> \"<why>\"" };
  if (onBase(root, head, g)) return { merged: head, head };
  const wait = (why) => ({ head, why: "not merged into " + mergeInto + " yet: " + why });
  if (!needPR && git(root, "remote", "get-url", "origin") === null) return wait("its commit " + head.slice(0, 8) + " is not there");
  const number = /^\d+$/.exec(field(line, "pr"))?.[0];
  const answer = number ? gh(root, ["pr", "view", number, "--json", KEYS]) : gh(root, ["pr", "list", "--state", "all", "--head", branch, "--limit", "20", "--json", KEYS]);
  if (!answer) return wait("GitHub did not answer (gh)");
  const prs = [answer].flat().filter((p) => !p.isCrossRepository);
  if (!prs.length) return wait("GitHub has no pull request of " + branch);
  const holds = (p) => p.headRefOid === head || git(root, "merge-base", "--is-ancestor", head, p.headRefOid) !== null;
  const done = prs.find((p) => p.state === "MERGED" && p.baseRefName === mergeInto && holds(p));
  if (done) return { merged: done.mergeCommit?.oid ?? done.headRefOid, head, pr: done.number };
  const p = prs[0];
  if (p.state === "MERGED" && p.baseRefName !== mergeInto) return wait("#" + p.number + " was merged into " + p.baseRefName);
  if (p.state === "MERGED") return wait("#" + p.number + " was merged without the last commit " + head.slice(0, 8));
  return wait("#" + p.number + " is " + (p.state === "CLOSED" ? "closed without a merge" : "open"));
}

// The commit on the base that took this merge back, or null.
export function takenBack(root, sha, mergeInto) {
  if (!/^[0-9a-f]{40}$/.test(sha ?? "")) return null;
  const refs = basesOf(root, mergeInto);
  return refs.length ? git(root, "log", "-1", "--format=%h", "--fixed-strings", "--grep=This reverts commit " + sha, ...refs, "--") || null : null;
}
