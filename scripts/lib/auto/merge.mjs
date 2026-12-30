// The merge of one task of autonomous work, and what is recorded of it (T-131). runner: the Runner of main.mjs, whose
// methods call these. They call each other through it too, so that a method that is replaced there is replaced here.
import { ORIGIN_MAIN } from "../verify/git.mjs";
import { withoutLogin } from "./copy.mjs";
import { hashDir } from "./freeze.mjs";
import { gh, ORIGIN_MS } from "./origin.mjs";
import { TEXT } from "./text.mjs";
import { setStop } from "./state.mjs";
import { MERGED_INTO, POLL_MS, git, sleep } from "./runner-git.mjs";

export const CI_ASKED = "GitHub asks for CI first"; // what Runner.merge returns then
export const MERGED_EARLY = "merged at another commit"; // and when somebody merged the pull request before the runner did

// What GitHub is asked about a pull request that may be merged: was it merged into main at the commit the runner means?
export const PR_STATE = "state,mergeCommit,mergedAt,headRefOid,baseRefName";

export const elsewhere = (view) => Boolean(view.baseRefName) && view.baseRefName !== MERGED_INTO;
export const isMergedAt = (view, head) => (view.headRefOid ?? head) === head && !elsewhere(view);

// What a merged task changed, for the report: files with line ranges, decisions and things not verified, read from
// the squash commit (progress.md lines `- <date> decision: … (by <author>)` and the not-checked marker, of any language:
// 확인 못 함 anywhere in a line; the other two only at its start, since `NOT VERIFIED` verdicts and prose are common there).
// The author counts only at the end of a line, so a person's decision that quotes it is not taken for the AI's.
const BY_AUTHOR = new RegExp(`\\s*[(（]by (?:${Object.values(TEXT).map((t) => t.runner.author).join("|")})[)）][\\s.。]*$`, "i");

const DECISION = /^-\s*(?:\d{4}-\d\d-\d\d\s+)?decision\s*[:：]\s*(.+?)(?:(?:\s+—\s+|\s*——\s*)(.+))?$/;
const NOT_CHECKED = /확인 못 함|^-\s*(?:\d{4}-\d\d-\d\d\s+)?(?:not checked|未确认)\s*[:：]/i;

export function taskFacts(root, commit, since = `${commit}^`) {
  if (!commit) return {};
  const files = git(root, "diff", "--numstat", since, commit).out.split("\n").filter(Boolean).map((l) => {
    const [added, removed, file] = l.split("\t");
    const hunk = git(root, "diff", "-U0", since, commit, "--", file).out.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/m);
    const from = hunk ? Number(hunk[1]) : null;
    return { file, added: Number(added) || 0, removed: Number(removed) || 0, from, to: from ? from + Math.max(0, Number(hunk[2] ?? 1) - 1) : null };
  });
  const added = git(root, "diff", "-U0", since, commit, "--", "*progress.md").out.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1));
  const decisions = added.filter((l) => BY_AUTHOR.test(l)).map((l) => l.replace(BY_AUTHOR, "").match(DECISION)).filter(Boolean).map((m) => ({ what: m[1], why: m[2] ?? "" }));
  const unverified = added.filter((l) => NOT_CHECKED.test(l)).map((l) => l.replace(/^-\s*/, "").replace(BY_AUTHOR, "").trim());
  return { files, decisions, unverified };
}

// Where the commits of a pull request that was merged early begin on main. Read from before its merge: main has them now.
export const forkedAt = (root, { mergeCommit, sha }) => (mergeCommit ? git(root, "merge-base", `${mergeCommit}^`, sha).out : "");

// The facts of a task whose pull requests were merged, the first one first: those that somebody merged early, read from the
// runner's own commits (GitHub's rebase makes several of them), then the commit that the runner merged itself, if any.
export function allFacts(root, early, own) {
  const each = early.filter((e) => !e.base && !e.foreign && forkedAt(root, e)).map((e) => taskFacts(root, e.sha, forkedAt(root, e)));
  if (own) each.push(taskFacts(root, own));
  const files = each.flatMap((f) => f.files ?? []).reverse();
  return { files: files.filter((f, i) => files.findIndex((x) => x.file === f.file) === i).reverse(), decisions: each.flatMap((f) => f.decisions ?? []), unverified: each.flatMap((f) => f.unverified ?? []) };
}

// ciOpen: its CI has not passed yet. When GitHub refuses the merge then, CI_ASKED is returned and nothing is held.
export async function merge(runner, task, head, { ciOpen = false } = {}) {
  const run = runner.run;
  if (runner.stopped()) return runner.save();
  task.step = "merge";
  runner.log({ task: task.id, event: "step", step: task.step });
  task.mergeStarted = head;
  // Both are asked again after it: origin may have taken minutes to answer.
  const saved = await runner.saved();
  if (runner.stopped()) return runner.save();
  if (!saved) return runner.unsealed(task);
  const found = runner.shared.look();
  runner.gitChanged(found);
  if (found.names.length) return runner.save();
  if (hashDir(run.frozenDir) !== run.frozenHash) {
    setStop(runner.dir, "frozen tools changed");
    return runner.save();
  }
  gh(runner.origin, "pr", "ready", String(task.pr)); // a held task's PR was turned into a draft; a retry undoes that
  if (runner.stopped()) { // that took a while, and nothing was merged yet
    task.mergeStarted = null;
    return runner.save();
  }
  const m = gh(runner.origin, "pr", "merge", String(task.pr), "--squash", "--match-head-commit", head);
  let view = {};
  // Still open after a merge that GitHub took, or did not answer to: that may be from before the merge.
  for (let i = 0; i < 5 && (!view.state || ((m.ok || m.cut) && view.state === "OPEN")); i++) {
    if (i) await sleep(POLL_MS);
    if (i && runner.stopped()) return runner.save(); // it may be merged yet: mergeStarted stays, so a resume looks (reconcile)
    view = JSON.parse(gh(runner.origin, "pr", "view", String(task.pr), "--json", PR_STATE).out || "{}");
  }
  if (!view.state) {
    // Unknown: not marked held, so resume's reconcile (mergeStarted) records it if GitHub merged it.
    setStop(runner.dir, `could not read pull request #${task.pr} after merging`);
    return runner.save();
  }
  if (view.state !== "MERGED") {
    runner.log({ task: task.id, event: m.cut ? "merge-unanswered" : "merge-refused", err: withoutLogin(m.err) });
    task.mergeStarted = null; // it is known: not merged
    if (ciOpen) return CI_ASKED;
    return runner.hold(task, `${m.cut ? "merge not confirmed" : "merge refused"}: ${runner.publicWords(m.err)}`, task.pr);
  }
  // Not this commit: without the look the fixes after it would stay on the branch, reported as merged.
  if (!isMergedAt(view, head)) {
    runner.noteMergedEarly(task, view);
    runner.turns.goAgain(task);
    return MERGED_EARLY;
  }
  await runner.finishMerged(task, { pr: task.pr, url: task.prUrl, mergeCommit: view.mergeCommit?.oid, sha: head });
}

// All of the task is on main, with this pull request the last: merged by the runner, or early by somebody else.
export async function finishMerged(runner, task, { pr, url, mergeCommit, sha }) {
  const run = runner.run;
  await runner.bringMain(ORIGIN_MS); // for the facts below; a stop does not leave them out of the report
  const own = !task.mergedEarly?.some((e) => e.pr === pr);
  Object.assign(task, allFacts(runner.root, task.mergedEarly ?? [], own && mergeCommit));
  // Its last pull request was the early one. What a later one was told and nobody closed there may be about main too.
  if (!own) runner.recordFindings(task, runner.openOnEarly(task, task.shas.length));
  if (!own && task.pr) { // its fix was taken back: nobody should merge it by mistake
    gh(runner.origin, "pr", "ready", String(task.pr), "--undo");
    task.leftPr = task.pr;
  }
  Object.assign(task, { status: "merged", pr, prUrl: url, mergeCommit }); // together with run.merged: another task may save the run while main is brought
  if (own) run.merged.push({ pr, sha, mergeCommit, task: task.id });
  if (task.fixesMain) run.mainFixed = true;
  runner.log({ task: task.id, event: "merged", pr, head: sha });
  runner.save();
  if (own) runner.watchMain(task.mergeCommit ?? git(runner.root, "rev-parse", ORIGIN_MAIN).out);
  git(runner.root, "worktree", "remove", "--force", runner.workDir("wt", task.id));
  runner.save();
}

// On resume, a task whose merge started may already be merged: record it instead of merging twice (intent 5).
// tip(task): the commit its branch is at. With newer ones on it, a merge at the old commit is not all of the task: it is an early
// one (noticeEarlyMerge), and those go out in a new pull request.
export function reconcile(root, run, tip = () => null) {
  for (const t of run.tasks) {
    if (t.status !== "working" || !t.pr || !t.mergeStarted) continue;
    if ((tip(t) || t.mergeStarted) !== t.mergeStarted) continue;
    const view = JSON.parse(gh(root, "pr", "view", String(t.pr), "--json", PR_STATE).out || "{}");
    if (view.state === "MERGED" && isMergedAt(view, t.mergeStarted) && !run.merged.some((m) => m.pr === t.pr)) {
      t.status = "merged";
      t.mergeCommit = view.mergeCommit?.oid;
      if (t.fixesMain) run.mainFixed = true; // as merge() does: a main that still fails now stops the run
      run.merged.push({ pr: t.pr, sha: t.mergeStarted, mergeCommit: t.mergeCommit, task: t.id });
    }
  }
  return run;
}
