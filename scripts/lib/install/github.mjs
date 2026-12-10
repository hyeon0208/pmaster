// pmx-init --github: first push and branch protection, matching pmaster's own protection (P16).
// Without --github, or without a logged-in gh, the same commands are printed for a person to run.
import { spawnSync } from "node:child_process";
import { gitBlock } from "./answers.mjs";

export const REQUIRED_CHECKS = ["Verify (scripts/verify)", "Scan secrets"];

export function protectionBody(withPullRequest) {
  return {
    required_status_checks: withPullRequest ? { strict: false, contexts: REQUIRED_CHECKS } : null,
    enforce_admins: withPullRequest,
    required_pull_request_reviews: withPullRequest ? { required_approving_review_count: 0 } : null,
    restrictions: null,
    allow_force_pushes: false,
    allow_deletions: false,
  };
}

// Returns { steps: [{ args, input? }], warnings: [] }. args[0] is the program.
export function githubPlan(repo, a) {
  const g = gitBlock(a);
  const branches = g.mergeInto === "dev" ? ["main", "dev"] : ["main"];
  const steps = [{ args: ["git", "remote", "add", "origin", `https://github.com/${repo}.git`] }];
  for (const b of branches) steps.push({ args: ["git", "push", "-u", "origin", b] });
  const warnings = [];
  for (const b of branches) {
    // needPR false: a person merges into mergeInto locally and pushes it, so that branch cannot require pull requests.
    // Force pushes and deletes stay blocked on every branch (git-modes D2).
    const pr = !(b === g.mergeInto && !g.needPR);
    if (!pr) warnings.push(`needPR is false: ${b} only blocks force pushes and deletes; CI runs after ${b} moves, not before.`);
    steps.push({ args: ["gh", "api", "-X", "PUT", `repos/${repo}/branches/${b}/protection`, "--input", "-"], input: JSON.stringify(protectionBody(pr)) });
  }
  return { steps, warnings };
}

const quote = (s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`);

// Printed form for a person. The hooks are already on then, and pre-push blocks pushes to main and dev,
// so the first push skips them once (CI scans the whole history for secrets on that push).
export function printable(plan) {
  return plan.steps.map(({ args, input }) => {
    let cmd = args.map(quote).join(" ");
    if (args[0] === "git" && args[1] === "push") cmd = cmd.replace("git push", "git push --no-verify");
    return input ? `${cmd} <<'JSON'\n${input}\nJSON` : cmd;
  }).join("\n");
}

export function ghReady(run = spawnSync) {
  const r = run("gh", ["auth", "status"], { encoding: "utf8" });
  return !r.error && r.status === 0;
}

// Runs the plan in the project folder. run is injectable for tests. Returns null, or the index of the failing step.
export function runPlan(plan, cwd, run = spawnSync) {
  for (const [i, { args, input }] of plan.steps.entries()) {
    const r = run(args[0], args.slice(1), { cwd, input, encoding: "utf8", stdio: ["pipe", "inherit", "inherit"] });
    if (r.error || r.status !== 0) return i;
  }
  return null;
}
