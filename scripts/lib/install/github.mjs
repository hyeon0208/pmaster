// The commands for the first push and branch protection, matching pmaster's own protection (P16). pmx-init prints them for
// a person who makes the repository by hand; scripts/pmx-config github does all of it.
import { needsPullRequest, protectionBody, REQUIRED_CHECKS } from "../git-config.mjs";
import { gitBlock } from "./answers.mjs";

export { REQUIRED_CHECKS };

// Returns { steps: [{ args, input? }], warnings: [] }. args[0] is the program.
export function githubPlan(repo, a) {
  const g = gitBlock(a);
  const branches = g.mergeInto === "dev" ? ["main", "dev"] : ["main"];
  const steps = [{ args: ["git", "remote", "add", "origin", `https://github.com/${repo}.git`] }];
  for (const b of branches) steps.push({ args: ["git", "push", "-u", "origin", b] });
  const warnings = [];
  for (const b of branches) {
    // Force pushes and deletes stay blocked on every branch (git-modes D2).
    const pr = needsPullRequest(g, b);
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
