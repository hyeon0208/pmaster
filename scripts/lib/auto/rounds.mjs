// One task of autonomous work, from its work folder to the verdict that it may be merged (T-131): the leader, main, the
// checks, the push, the reviewers and the gate, round after round. runner: the Runner of main.mjs, whose methods call these. They
// call each other through it too, so that a method that is replaced there is replaced here.
import { existsSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { isProtectedRel } from "../guard.mjs";
import { enabled as crossEnabled, loadKeys, readConfig as readCrossConfig, reviewerProblems } from "../cross-review.mjs";
import { apartVars, exactRevertOf, ORIGIN_MAIN } from "../verify/git.mjs";
import { LEFTOVER_MS, runLimited } from "../verify/limited.mjs";
import { distinctBlocks, sessionEnv } from "./claude.mjs";
import { dropFolder, folderOf } from "./copy.mjs";
import { hashDir } from "./freeze.mjs";
import { criteriaReasons, gateReasons, MAIN_OK, openCriticals, reviewersOn, safetyFiles } from "./gate.mjs";
import { carriedCriteria, criteriaFacts } from "./criteria.mjs";
import { gh } from "./origin.mjs";
import { ownState } from "./shared-git.mjs";
import { disputeLine, givenOf, noteCodex, openElsewhere, outsideChange, reviewCommit, reviewFile, roundModels, roundPlan } from "./review.mjs";
import { KEEP_MESSAGE, RECORD_FILES, resolveRecords } from "./record-conflict.mjs";
import { textOf } from "./text.mjs";
import { BASE_CHECKS, changedPaths, ciChecksAlone, ciFailure, failedLogs, lightChange, readCi, watched } from "./ci.mjs";
import { addCheck, checkNote, failedText, KEEP_CHECKS } from "./check-logs.mjs";
import { readJson, readLines, setStop } from "./state.mjs";
import { cutNote, frozenChecks } from "./frozen-checks.mjs";
import { KEEP_CRITERIA, finish, lostNote, leaderPrompt, fixPrompt, blindSeats, criteriaPrompt } from "./prompts.mjs";
import { POLL_MS, git, uncommitted, patchOf, personOnlyIn, sleep, branchOf, originBranch, pushBranch, jsonAt, acceptanceAt, autoMergeChanged } from "./runner-git.mjs";
import { CI_ASKED, MERGED_EARLY } from "./merge.mjs";
import { putBack, started } from "./transitions.mjs";

export const TASK_HOURS = 4;
const SCAN_MS = 10 * 60_000; // the secret scan of a branch

async function waitCi(root, repo, sha, { needed = [], shouldStop = () => false } = {}) {
  for (const watch = { at: Date.now() }; ; await sleep(POLL_MS)) {
    if (shouldStop()) return "stopped";
    const state = watched(watch, readCi(gh, root, repo, sha, needed));
    if (state !== "pending") return state;
  }
}

// The merge gate's facts for one review round, from what the runner collected; the reviewer count is the round's plan
// (roundPlan: the approved range, the whole change, never fewer than an earlier round).
export function roundFacts({ approval, run, task, plan, head, checks, reviews, safety, stopped, frozenHashOk, acceptanceApproved, acceptanceNow, headContainsMain, autoMergeChanged, reviewedAt = head }) {
  return {
    approval, run, autoMerge: run.autoMerge, stopped, inScope: run.tasks.includes(task), mainCi: run.mainCi, alreadyMerged: run.merged.some((m) => m.pr === task.pr),
    frozenHashOk, acceptanceApproved, acceptanceNow, ciAlone: checks.ciAlone, frozenVerify: checks.verify, frozenAudit: checks.audit, verifiedSha: head, head, headContainsMain,
    ci: task.ci, fixesMain: task.fixesMain === true, reviews, reviewedAt, need: plan.need, light: plan.light === true, safetyChanged: safety, testsRemoved: checks.testsRemoved, removalConfirmed: false, autoMergeChanged, revertOf: checks.revertOf,
  };
}

export async function task(runner, task) {
  try {
    await runner.rounds(task);
    await runner.settleEarly(task);
  } finally {
    runner.turns.give(task);
    runner.dropCopy(task.id);
  }
}

// Waits for the task's turn to be merged. The time is no working time (waitedMs).
export async function turn(runner, task) {
  if (!runner.turns.waits(task)) return runner.turns.take(task);
  const at = Date.now();
  task.step = "merge turn"; // a person sees that nobody works on it now
  runner.log({ task: task.id, event: "step", step: task.step });
  runner.save();
  await runner.turns.take(task);
  task.waitedMs = (task.waitedMs ?? 0) + (Date.now() - at);
  runner.log({ task: task.id, event: "merge-turn", waitedMs: Date.now() - at });
}

// Brings a branch onto main. conflict: it stays as it was, files says where, why is git's word. lost: the files where the
// merge commits it had (before) changed something themselves, which the rebased branch does not have. command: the same rebase
// for the leader. What main has already, squashed perhaps, stays out: the commits up to the one that was merged early
// (noticeEarlyMerge), or those of a task that this one was built on (from.on). What conflicts only in the records of the work
// is resolved by a rule (record-conflict.mjs) and is no conflict then.
export function rebase(runner, task, wt, main) {
  const names = (r) => r.out.split("\0").filter(Boolean);
  const before = git(wt, "rev-parse", "HEAD").out;
  const { on } = task.from ?? {};
  const isIn = (sha, ref) => git(wt, "merge-base", "--is-ancestor", sha, ref).ok;
  const early = task.mergedEarly?.at(-1);
  const merged = early?.mergeCommit && !isIn(early.mergeCommit, before) && runner.newestOnMain(task, before);
  const since = merged ? merged : on && isIn(on, before) && !isIn(on, main) ? on : null;
  const own = `${since ?? main}..${before}`;
  const merges = git(wt, "rev-list", "--merges", own).out;
  const notCommitted = git(wt, "status", "--porcelain", "-uno").out;
  // One that the leader left standing: HEAD is a commit on the way then, not the branch, and git begins no other.
  const isStanding = ["rebase-merge", "rebase-apply"].some((dir) => existsSync(path.resolve(wt, git(wt, "rev-parse", "--git-path", dir).out)));
  const rb = git(wt, ...KEEP_MESSAGE, "rebase", "-q", ...(since ? ["--onto", main, since] : [main]));
  const inConflict = () => names(git(wt, "diff", "--name-only", "--diff-filter=U", "-z"));
  let files = rb.ok ? [] : inConflict();
  const resolve = () => {
    if (isStanding) return { problem: "an earlier rebase was not finished" };
    if (notCommitted) return { problem: "files are not committed" }; // putting the branch back would lose them
    if (merges) return { problem: "the branch has a merge commit" };
    return resolveRecords(git, wt, { base: since ?? git(wt, "merge-base", main, before).out, main, branch: before });
  };
  const records = rb.ok ? null : resolve();
  const conflict = Boolean(records?.problem);
  if (conflict) {
    files = [...new Set([...files, ...inConflict()])].sort();
    // Only the runner's own rebase that came to its end is taken back by hand: abort knows better where the branch was.
    if (records.over) git(wt, "reset", "-q", "--hard", before);
    if (!records.over) git(wt, "rebase", "--abort");
    runner.log({ task: task.id, event: "rebase-conflict", main, files, why: records.problem });
  }
  if (records && !conflict) {
    const { files: done, ids } = records;
    runner.log({ task: task.id, event: "records-resolved", main, before, head: git(wt, "rev-parse", "HEAD").out, files: done, tasks: ids });
    const had = task.recordsResolved ?? { files: [], tasks: [] };
    task.recordsResolved = { files: [...new Set([...had.files, ...done])].sort(), tasks: [...new Set([...had.tasks, ...ids])] };
    files = [];
  }
  // What a merge would have given is what the branch has to have now. Git before 2.38 cannot tell (no tree).
  const tree = merges && rb.ok ? git(wt, "merge-tree", "--write-tree", ...(since ? [`--merge-base=${since}`] : []), main, before).out.split("\n")[0] : "";
  const inMerges = () => [...new Set(names(git(wt, "log", "--merges", "-c", "--format=", "--name-only", "-z", own)))];
  const lost = !merges ? [] : /^[0-9a-f]{40,}$/.test(tree) ? names(git(wt, "diff", "--name-only", "-z", tree, "HEAD")) : inMerges();
  // The ref on this computer is not brought up to date in every clone: then only the commit itself will do.
  const onto = git(wt, "rev-parse", ORIGIN_MAIN).out === main ? ORIGIN_MAIN : main;
  return { conflict, why: rb.err.split("\n")[0], files, before, lost, command: since ? `git rebase --onto ${onto} ${since}` : `git rebase ${onto}` };
}

// Why the commits main..head of a task may not leave this computer, or null. Once pushed they cannot be taken back: everybody who
// reads the repository sees each of them, not only what the change comes to in the end. The runner's git runs no hooks, and
// those of a leader's folder are the project's own, which the leader may change. Files that only a person may change are looked at
// where the task goes on from a person's branch: the guard, which keeps a leader from them, never saw its commits.
export async function notToPush(runner, task, main, head) {
  const w = textOf(runner.run.lang).runner;
  const repo = runner.copyDir(task.id);
  const files = task.from ? personOnlyIn(repo, main, head) : [];
  if (files.length) return w.personOnly(files.slice(0, 10).join(", "));
  // The rules of main (.gitleaks.toml, .gitleaksignore) with the frozen script, and no comment in the commits themselves: a
  // change cannot let its own secret through.
  const dir = runner.workDir("scan", task.id);
  try {
    folderOf(dir, { copy: repo, sha: main, person: runner.person });
    rmSync(path.join(dir, "scripts"), { recursive: true, force: true });
    symlinkSync(path.join(runner.run.frozenDir, "scripts"), path.join(dir, "scripts"));
    const r = await runLimited("bash", [path.join(dir, "scripts", "check-secrets"), "--ignore-allow-comments", "range", `${main}..${head}`], { cwd: dir, env: sessionEnv(process.env, apartVars(dir)), limitSec: SCAN_MS / 1000, leftoverMs: LEFTOVER_MS, shouldStop: () => runner.stopped() });
    if (r.exit === 0) return null;
    runner.log({ task: task.id, event: "secret-scan", head, exit: r.exit, cut: r.cut, output: r.output.slice(-2000) }); // without the secret itself (--redact)
    const secret = /^Secret found\./m.test(r.output);
    if (task.from) return secret ? w.secretScan : w.scanFailed;
    return secret ? w.leaderSecret : w.leaderScanFailed;
  } finally {
    dropFolder(dir);
  }
}

// A task that goes on from a person's branch: its folder has that branch's commits already. The approved criteria are those
// the branch had when it was handed over, read apart from the shared .git like everything a merge is judged by. A conflict
// with main is for its leader. Also done again when the runner was cut off in between. Returns why it could not be done.
export async function carry(runner, task, wt, main) {
  const problem = runner.copy(task.id, { main, head: task.from.sha }) ?? (await runner.notToPush(task, main, task.from.sha));
  if (problem || runner.stopped()) return problem;
  task.acceptanceApproved = { ...carriedCriteria(runner.copyDir(task.id), main, task.from.sha), ...task.acceptanceApproved };
  runner.dropCopy(task.id);
  git(wt, "rebase", "--abort");
  const onMain = git(wt, "merge-base", "--is-ancestor", main, "HEAD").ok;
  task.carried = onMain ? { conflict: false, files: [], lost: [] } : runner.rebase(task, wt, main);
  runner.log({ task: task.id, event: "carried", from: task.from, conflict: task.carried.conflict, lost: task.carried.lost });
  runner.save();
  return null;
}

export async function rounds(runner, task) {
  const run = runner.run;
  const branch = branchOf(run, task);
  const wt = runner.workDir("wt", task.id);
  runner.change(() => started(task));
  const begin = await runner.mainToBeginAt();
  if (runner.stopped()) return runner.save();
  if (begin.problem) return runner.hold(task, begin.problem, task.pr);
  let lastMain = begin.main; // as origin last named it
  if (!existsSync(wt)) {
    const add = git(runner.root, "worktree", "add", "-b", branch, wt, task.from?.sha ?? lastMain);
    if (!add.ok) return runner.hold(task, `worktree: ${runner.told(task, add.err)}`);
  } else if (task.gitOwn && ownState(wt) !== task.gitOwn) {
    const problem = runner.folderAgain(task, wt, branch);
    if (problem) return runner.hold(task, problem);
  }
  if (task.from && !task.carried) {
    const problem = await runner.carry(task, wt, lastMain);
    if (runner.stopped()) return runner.save();
    if (problem) return runner.hold(task, problem);
  }
  // Also after a resume: a stop may have cut the first one.
  const install = () => runner.shared.installing(() => runner.installDeps(wt, task), () => {
    task.hooksPutBack = true;
    runner.log({ task: task.id, event: "hooks-put-back" });
  });
  const installCut = await runner.beside(task, install);
  const failures = new Map();
  // Counts a failure that may come back, and keeps what was tried for the report. Returns how often this one came.
  const failed = (sig) => {
    failures.set(sig, (failures.get(sig) ?? 0) + 1);
    task.attempts = [...new Set([...(task.attempts ?? []), sig.slice(0, 120)])].slice(-6);
    return failures.get(sig);
  };
  // Does CI alone check this change? Read again each round from what the branch changes; the leader is told the same.
  const cfg = readJson(path.join(run.frozenDir, "workflow.config.json"), {});
  const ciAlone = (cwd) => ciChecksAlone({ git, wt: cwd, main: lastMain, cfg, changed: changedPaths(git, cwd, `${lastMain}...HEAD`) });
  let ci = ciAlone(wt);
  // Where the commits of each round are judged. The leader's folder is only for the leader, the rebase and the push.
  let repo;
  // waiting: what CI and the reviewers said when the task was put back until main is fixed.
  let conflict = false; // the prompt only asks to resolve a conflict with main
  // { sha, patch }: the reviewed commit that could be merged but for main having moved. For the next round only, not once a
  // leader worked on it (what it did to the records nobody checked), and never in a record: after a resume all is reviewed again.
  let passed = null;
  let prompt = task.sessionId ? task.waiting ?? "Continue the task where you stopped." : leaderPrompt(task, run, branch, { ci });
  prompt = [prompt, cutNote(installCut)].filter(Boolean).join("\n\n");
  runner.noticeEarlyMerge(task); // while it was held or waited
  if (task.mergedEarly?.at(-1).base) return runner.holdElsewhere(task);
  if (!task.waiting) prompt = runner.nothingLeft(task, wt) ? null : [prompt, runner.earlyNote(task)].filter(Boolean).join("\n\n");
  task.waiting = null;
  // Never a round number twice: reviews are stored under it, and those of a second try, or of a round that a cut-off
  // kept out of the state, would replace earlier ones with their open findings.
  task.round = Math.max(task.round ?? 0, ...Object.values(runner.answers).filter((x) => task.shas.includes(x.sha)).map((x) => Number(x.round) || 0));
  // Working time only: time the runner was not running (computer off) and usage-limit waits are left out.
  let mark = Date.now();
  let waitedSeen = task.waitedMs ?? 0;
  const tick = () => {
    task.activeMs = (task.activeMs ?? 0) + (Date.now() - mark) - ((task.waitedMs ?? 0) - waitedSeen);
    mark = Date.now();
    waitedSeen = task.waitedMs ?? 0;
  };
  for (;;) {
    tick();
    if (runner.stopped()) return runner.save();
    if (task.activeMs > TASK_HOURS * 3600_000) return runner.hold(task, `over ${TASK_HOURS} hours of work`, task.pr, { noRetry: true });
    // The task is worked on again: a try to merge it that was cut off is over. Kept, a later merge by a person would pass for
    // the runner's own (reconcile), with what was found or half fixed since.
    task.mergeStarted = null;
    if (prompt) {
      passed = null;
      // One with a conflict was put back by another's merge, not by its own fault: it keeps its turn, for a while.
      if (!conflict) runner.turns.give(task);
      const late = conflict && setTimeout(() => runner.turns.give(task), runner.turnMs);
      conflict = false;
      task.step = "leader";
      runner.log({ task: task.id, event: "step", step: task.step });
      runner.save();
      const r = await runner.leader(task, wt, prompt, { ci }).finally(() => clearTimeout(late));
      const blocked = (task.leaderBlocked ?? null) !== null;
      const left = [r.configChanged && textOf(run.lang).runner.gitConfigChanged, r.marksChanged && textOf(run.lang).runner.gitMarksChanged].filter(Boolean);
      if (left.length) return runner.hold(task, left.join(" / "), task.pr, { noRetry: blocked });
      const said = String(r.text ?? "").match(/^SUMMARY:\s*(.+)$/m)?.[1];
      if (said) task.summary = said.trim();
      // Held before a stop is looked at, or resume would go on with it. Nothing is pushed: the commits stay local.
      if (blocked) {
        if (git(wt, "rev-parse", "HEAD").out !== git(wt, "merge-base", lastMain, "HEAD").out) task.localBranch = branch;
        task.uncommitted = uncommitted(wt);
        return runner.hold(task, textOf(run.lang).runner.leaderBlocked, task.pr, { noRetry: true });
      }
      if (runner.stopped()) return runner.save();
      if (r.folderChanged) {
        const problem = runner.folderAgain(task, wt, branch);
        if (problem) return runner.hold(task, problem, task.pr);
        await runner.beside(task, install);
        if (runner.stopped()) return runner.save();
      }
      if (r.problem) return runner.hold(task, r.problem, task.pr);
      if (!r.ok) {
        const sig = `leader: ${runner.told(task, String(r.error))}`;
        if (failed(sig) >= 3) return runner.hold(task, sig, task.pr);
        prompt = "Continue the task where you stopped.";
        continue;
      }
    }
    prompt = null;
    runner.noticeEarlyMerge(task);
    const earlyMerge = task.mergedEarly?.at(-1);
    if (earlyMerge?.base) return runner.holdElsewhere(task);
    // Rebase onto main first: reviews and checks are only valid for the commit that will be merged.
    // Read once: the checks run code the leader wrote, which could move the ref between them and the review.
    const { main, problem: unread } = await runner.fetchMain();
    if (runner.stopped()) return runner.save();
    if (unread) return runner.unsealed(task, unread);
    lastMain = main;
    if (earlyMerge) runner.watchEarly(task, main);
    if (!git(wt, "merge-base", "--is-ancestor", main, "HEAD").ok) {
      const rb = runner.rebase(task, wt, main);
      if (rb.conflict) {
        const { files } = rb;
        const sig = `rebase onto main ${main.slice(0, 12)} failed`;
        if (failed(sig) >= 3) return runner.hold(task, textOf(run.lang).runner.rebaseHeld(main.slice(0, 12), files.slice(0, 10).join(", ") || runner.publicWords(rb.why)), task.pr);
        prompt = `origin/main moved and rebasing this branch onto it conflicts. Run \`${rb.command}\`, resolve the conflicts keeping both changes' intent, finish the rebase. ${lostNote(rb)} ${finish(ci)} Last line: DONE or BLOCKED: <reason>.\n\n${[KEEP_CRITERIA, runner.earlyNote(task)].filter(Boolean).join("\n\n")}`;
        conflict = true;
        continue;
      }
      if (rb.lost.length) {
        prompt = `origin/main moved and this branch was rebased onto it. ${lostNote(rb)} ${finish(ci)} Last line: DONE or BLOCKED: <reason>.\n\n${KEEP_CRITERIA}`;
        continue;
      }
    }
    const head = git(wt, "rev-parse", "HEAD").out;
    if (head === main && earlyMerge && !earlyMerge.foreign) {
      task.uncommitted = uncommitted(wt);
      if (!task.uncommitted || failures.has("not committed")) return runner.finishMerged(task, earlyMerge);
      failures.set("not committed", 1);
      prompt = `Pull request #${earlyMerge.pr} of this task is on main and this branch has no commit after it, but ${task.uncommitted} file(s) in this folder are not committed. Commit what belongs to the task and remove the rest: the folder is deleted when the task ends. Last line: DONE or BLOCKED: <reason>.\n\n${KEEP_CRITERIA}`;
      continue;
    }
    if (head === main) {
      const sig = "no commits";
      if (failed(sig) >= 3) return runner.hold(task, "the leader made no commits");
      prompt = [`There are no commits on this branch yet. Do the task and commit it. Last line: DONE or BLOCKED: <reason>.`, KEEP_CRITERIA, runner.earlyNote(task)].filter(Boolean).join("\n\n");
      continue;
    }
    if (!task.shas.includes(head)) task.shas.push(head);
    const copied = (now = main) => {
      const why = runner.copy(task.id, { main: now, head });
      repo = runner.copyDir(task.id);
      return why;
    };
    let problem = copied() ?? (await runner.notToPush(task, main, head));
    if (runner.stopped()) return runner.save();
    if (problem) return runner.hold(task, problem, task.pr);
    // The merge gate's criteria check first: it only reads git, and finding it out after the steps below
    // cost a whole extra round (20 to 35 minutes).
    const early = criteriaFacts(repo, git(repo, "merge-base", main, head).out, head, task);
    const unmet = criteriaReasons(early.approved, early.now);
    if (unmet.length) {
      const sig = `criteria: ${unmet[0]}`;
      const times = failed(sig);
      runner.log({ task: task.id, event: "gate", step: "criteria", head, reasons: unmet });
      if (times >= 3) return runner.hold(task, `the same problem 3 times: ${unmet[0]}${early.files.length ? ` (${early.files.join(", ")})` : ""}`, task.pr);
      runner.save();
      prompt = criteriaPrompt(head, unmet, early, ci);
      continue;
    }
    // Where CI runs main's own scripts on the pull request, the same checks are not run here a second time.
    ci = ciAlone(repo);
    let checks = { ciAlone: true, verify: "by CI", audit: "by CI", revertOf: ci ? exactRevertOf(repo, main, { committed: true }) : null };
    if (!ci) {
      task.step = "checks";
      runner.log({ task: task.id, event: "step", step: task.step });
      runner.save();
      checks = await runner.beside(task, () => frozenChecks(repo, run.frozenDir, head, runner.workDir("judge", task.id), main, { keepIn: runner.checksDir(), checkout: runner.root, person: runner.person, shouldStop: () => runner.stopped() }));
      if (runner.stopped()) return runner.save();
      runner.installCut(checks.installCut ?? [], task);
      problem = checks.problem ? runner.notCopied(task.id, checks.problem) : copied(); // again: the checks ran the leader's code
      if (problem) return runner.hold(task, problem, task.pr);
    }
    if (!ci && (checks.verify !== "VERIFIED" || checks.audit !== "PASS")) {
      const sig = `checks: ${checks.verify} / ${checks.audit}`;
      const times = failed(sig);
      if (checks.kept) task.failedChecks = addCheck(task.failedChecks, checks.kept, runner.checksDir(), run.final?.failedCheck?.dir);
      runner.log({ task: task.id, event: "checks", head, verify: checks.verify, audit: checks.audit, ...runner.keptLog(checks.kept) });
      if (times >= 3) return runner.hold(task, sig, task.pr);
      prompt = `The frozen checks (the ones fixed at the start of the run) failed on ${head.slice(0, 12)}:\n${checks.report}\n${checks.kept ? `${checkNote(checks.kept)}\n` : ""}Fix it and commit. Last line: DONE or BLOCKED: <reason>.\n\n${KEEP_CRITERIA}`;
      continue;
    }
    if (!ci && task.failedChecks?.length) task.failedChecks.at(-1).passedLater = true;
    // What the reviewers are given, read before the push: what git cannot show is not pushed either.
    const range = `${main}...${head}`;
    const changed = changedPaths(git, repo, range);
    if (!changed) return runner.hold(task, "git could not list the changed files", task.pr);
    let given, patch;
    try {
      patch = patchOf(repo, range, RECORD_FILES.map((f) => `:(exclude)${f}`));
      given = { ...givenOf(patchOf(repo, range)), ...outsideChange({ patchOf: (files) => patchOf(repo, range, files), changed }) };
    } catch (e) {
      return runner.hold(task, runner.notShown(e.message), task.pr);
    }
    // Push and open or update the pull request; CI runs on the head.
    task.step = checks.ciAlone ? "ci" : "push";
    runner.log({ task: task.id, event: "step", step: task.step });
    const saved = await runner.saved();
    if (runner.stopped()) return runner.save();
    if (!saved) return runner.unsealed(task);
    const push = await pushBranch(runner.origin, originBranch(run, task), head, { pushed: task.pushed, shouldStop: () => runner.stopped() });
    if (push.ok) task.pushed = head;
    if (runner.stopped()) return runner.save();
    if (!push.ok && runner.noticeEarlyMerge(task)) continue; // merged since it was asked, and its branch deleted
    if (!push.ok) return runner.hold(task, `push failed: ${runner.publicWords(push.err)}`, task.pr);
    const prProblem = await runner.pullRequest(task, wt, originBranch(run, task));
    if (prProblem && runner.stopped()) return runner.save(); // a resume finds it, if it was opened
    if (prProblem) return runner.hold(task, prProblem);
    runner.save();
    // Review exactly this commit, while its CI runs. CI is waited for only where it is the judge: what the frozen tools
    // passed has to have no failure there, as far as CI got (docs/adr/0033).
    // An open critical finding ends that wait: this commit is not merged, whatever CI says of it (T-229).
    let critical = false;
    const ciEnds = (needed) => waitCi(runner.origin, run.repo, head, { needed, shouldStop: () => runner.stopped() || critical });
    let ciEnded = null; // how it ended, once it has
    const ciEnd = checks.ciAlone ? ciEnds([BASE_CHECKS]).then((state) => (ciEnded = state)) : null;
    const ciNow = () => runner.ciOn(head, checks.ciAlone ? [BASE_CHECKS] : run.mainChecks);
    task.round += 1;
    const headCfg = jsonAt(repo, head, "workflow.config.json") ?? {};
    const safety = safetyFiles(changed, (f) => isProtectedRel(f, headCfg));
    // The count inside the approved range, by the size of the whole change against main, measured as scripts/review
    // measures it (review-unify-rest); no valid range stops the run before any reviewer starts.
    const cross = readCrossConfig(run.frozenDir);
    const listed = crossEnabled(cross) ? cross.crossReview.reviewers ?? [] : [];
    const wrong = listed.filter((r) => reviewerProblems(r).length).map((r) => `${r?.name ?? r?.provider}: ${reviewerProblems(r).join("; ")}`);
    if (wrong.length) runner.log({ task: task.id, event: "models-not-used", why: wrong });
    const external = roundModels(run, task, listed, runner.runDir, listed.length ? loadKeys(runner.root, listed) : {});
    const plan = roundPlan({ wt: repo, head, base: main, run, task, external, light: lightChange({ git, wt: repo, main, head, safety }) });
    if (plan.stop) {
      setStop(runner.dir, plan.stop);
      runner.log({ task: task.id, event: "stop", reason: plan.stop });
      return runner.save();
    }
    // After a rebase that left the change as it was, letter for letter but for the records of the work, the answers on the commit
    // before it count (docs/adr/0071). Not for risky work, and not when more reviewers are needed now than answered then.
    const before = passed?.patch === patch && !plan.change.risky && reviewersOn(runner.reviews[task.id] ?? [], passed.sha) >= plan.need ? passed.sha : null;
    passed = null;
    const reviewedAt = before ?? head;
    if (before) {
      plan.seats = [];
      (task.reviewedAt ??= {})[head] = before;
      runner.log({ task: task.id, event: "review-kept", head, reviewed: before });
    } else delete task.reviewedAt?.[head];
    // What the reviewers are asked about and what the gate judges: the same, or a finding could stay open that nobody is
    // asked about. Reviewer counts and closings come from the results that this process judged; every other stored answer (an
    // earlier process's, or of a round that ended with the task held) only keeps criticals open, its still-open too.
    const reviewsNow = () => {
      const stored = Object.values(runner.answers).filter((x) => task.shas.includes(x.sha)).map((x) => ({ ...x, ok: false }));
      return [...stored, ...(runner.reviews[task.id] ?? [])];
    };
    const decisions = readLines(path.join(runner.runDir, "decisions.jsonl")).filter((d) => d.task === task.id);
    const ctx = {
      ...given,
      runDir: runner.runDir, runId: run.id, root: runner.root, tools: run.frozenDir, sha: head, round: task.round, settings: path.join(run.frozenDir, "settings.json"),
      words: run.words, acceptance: task.acceptanceApproved ?? acceptanceAt(repo, head),
      open: openCriticals(reviewsNow(), head), decisions: decisions.map(disputeLine).join("\n"),
      checkout: runner.root, worktreeAt: (sha, seat) => runner.reviewFolder(runner.workDir("review", sha.slice(0, 12), seat), { name: task.id, sha, main, ctx, task }),
      shouldStop: () => runner.stopped(), ...runner.claudeFor(task.id),
    };
    if (plan.seats.length) {
      task.step = `review round ${task.round}`;
      runner.log({ task: task.id, event: "step", step: task.step });
      runner.save();
    }
    const review = async (seats) => {
      ctx.waitedMs = 0;
      const answers = await runner.beside(task, () => reviewCommit(ctx, seats));
      task.waitedMs = (task.waitedMs ?? 0) + ctx.waitedMs;
      return answers;
    };
    let results = await review(plan.seats);
    noteCodex(run, task, results, runner.runDir);
    // A failed seat is replaced by a Claude reviewer once; fewer than needed means no merge this round.
    const failedSeats = results.filter((x) => !x.ok);
    const retrying = failedSeats.length > 0 && !ctx.problem && !runner.stopped();
    const told = (list, more) => runner.log({ task: task.id, event: "reviews", head, round: task.round, need: plan.need, risky: plan.change.risky, ...more, answers: list.map((x) => ({ reviewer: x.reviewer, ok: x.ok, noAnswer: x.noAnswer, critical: (x.findings ?? []).filter((f) => f.severity === "critical").length, other: (x.findings ?? []).filter((f) => f.severity !== "critical").length })) });
    if (plan.seats.length) told(results, { retrying });
    task.checks = { verify: checks.verify, audit: checks.audit };
    if (retrying) {
      const again = await review(failedSeats.map((x, i) => ({ id: `${x.perspective}-retry-${task.round}-${i + 1}`, seat: x.seat, perspective: x.perspective, perspectives: x.perspectives, persona: x.persona, kind: "claude" })));
      told(again, { again: true });
      results = results.concat(again);
    }
    for (const x of results) runner.answers[reviewFile(x)] = x;
    const blind = blindSeats(results);
    if (blind.size) task.blocks = distinctBlocks([...(task.blocks ?? []), ...[...blind.values()].flat()]);
    runner.save();
    dropFolder(runner.workDir("review", head.slice(0, 12)));
    if (ctx.problem && !runner.stopped()) return runner.hold(task, ctx.problem, task.pr);
    runner.reviews[task.id] = (runner.reviews[task.id] ?? []).concat(results);
    const reviews = reviewsNow();
    critical = openCriticals(reviews, reviewedAt).length > 0;
    const known = ["success", "failure"].includes(ciEnded); // anything else may have changed since, as a check that came late
    let ciState = ciEnd && !critical ? await ciEnd : known ? ciEnded : ciNow();
    if (ciState === "stopped") return runner.save();
    const ciOpen = () => checks.ciAlone && critical && !["success", "failure"].includes(ciState);
    const ciBad = () => (checks.ciAlone ? ciState !== "success" && !ciOpen() : ciState === "failure");
    if (ciState !== "success") runner.log({ task: task.id, event: ciBad() ? "ci" : "ci-open", head, state: ciState });
    runner.noteCi(task, head, ciState);
    // For the leader: these keep it from being merged on any main.
    const toFix = () => ciState === "failure" || critical;
    // The gate, with the frozen tools' facts. One task at a time from its turn until its merge is known. One that has to go
    // round again because another was merged keeps its turn, or small tasks could put off a large one for good. One with
    // something to fix does not line up: its leader hears of it at once.
    if (!toFix()) await runner.turn(task);
    if (runner.stopped()) return runner.save();
    // { now, facts, reasons }, or null when the task cannot go on now.
    const judge = async () => {
      const now = await runner.fetchMain();
      if (runner.stopped()) return runner.save(), null;
      const unread = now.problem ?? copied(now.main);
      if (unread) return runner.hold(task, unread, task.pr), null;
      if (!checks.ciAlone) {
        ciState = ciNow(); // it may have failed since
        runner.noteCi(task, head, ciState);
      }
      task.ci = { sha: head, state: ciState };
      const base = git(repo, "merge-base", now.main, head).out;
      const criteria = criteriaFacts(repo, base, head, task);
      if (ciState === "success") task.criteriaClosed = true; // a bug split off a CI failure may still bring its criteria
      runner.readMain();
      const facts = roundFacts({
        approval: runner.approval, run, task, plan, head, checks, reviews, safety, stopped: runner.stopped(), frozenHashOk: hashDir(run.frozenDir) === run.frozenHash,
        acceptanceApproved: criteria.approved, acceptanceNow: criteria.now,
        headContainsMain: git(repo, "merge-base", "--is-ancestor", now.main, head).ok, autoMergeChanged: autoMergeChanged(repo, base, head), reviewedAt,
      });
      if (runner.openFix() && !task.fixesMain) facts.mainCi = "failure";
      const reasons = gateReasons(facts);
      runner.log({ task: task.id, event: "gate", head, round: task.round, reasons });
      return { now, facts, reasons };
    };
    let judged = await judge();
    if (!judged) return;
    task.reviewers = reviewersOn(runner.reviews[task.id], reviewedAt);
    const openNow = openCriticals(reviews, reviewedAt);
    runner.recordFindings(task, openNow);
    if (!judged.reasons.length) {
      const end = await runner.merge(task, head, { ciOpen: ciState !== "success" });
      if (end === MERGED_EARLY) continue;
      if (end !== CI_ASKED) return;
      // GitHub's own rule asks for CI: wait for its end, and judge again what may have changed meanwhile.
      task.step = "ci";
      runner.log({ task: task.id, event: "step", step: task.step });
      ciState = await ciEnds(run.mainChecks);
      if (ciState === "stopped") return runner.save();
      runner.noteCi(task, head, ciState);
      judged = await judge();
      if (!judged) return;
      if (!judged.reasons.length) {
        if ((await runner.merge(task, head)) === MERGED_EARLY) continue;
        return;
      }
    }
    const { now, facts } = judged;
    // What to fix: a CI that has not ended is nothing to fix, and no part of the same problem coming back.
    const reasons = ciOpen() ? gateReasons({ ...facts, ci: { sha: head, state: "success" } }) : judged.reasons;
    if (!facts.headContainsMain) runner.log({ task: task.id, event: "main-moved", head, main: now.main });
    // main is at this commit or after it: somebody merged it, and the next look at GitHub says so.
    const onMain = git(repo, "merge-base", "--is-ancestor", head, now.main).ok;
    if ((!facts.headContainsMain || onMain) && !toFix()) { // during the review: rebase, check and review again
      if (plan.need && task.reviewers >= plan.need) passed = { sha: reviewedAt, patch };
      runner.turns.goAgain(task);
      if (runner.openFix()) runner.turns.giveWay();
      continue;
    }
    // main's CI failed meanwhile: this task waits, with its pull request, until the task that fixes main is merged.
    const findings = results.flatMap((x) => x.findings ?? []);
    const say = () => fixPrompt(task.round, head, reasons, findings, { earlier: openElsewhere(openNow, results), blind, ci, ciOpen: ciOpen(), ciState: ciBad() ? ciState : "success", logs: !ciBad() ? "" : failedLogs(gh, runner.origin, run.repo, head) || gh(runner.origin, "pr", "checks", String(task.pr)).out.slice(-3000) });
    if (!facts.stopped && facts.frozenHashOk && facts.mainCi === "failure" && !task.fixesMain) {
      const waiting = reasons.length > 1 ? say() : null; // more than main's failure
      return runner.change(() => putBack(task, waiting));
    }
    if (facts.stopped || !facts.frozenHashOk || (!MAIN_OK.includes(facts.mainCi) && !task.fixesMain)) {
      setStop(runner.dir, reasons.join("; "));
      return runner.save();
    }
    const sig = !ciBad() ? `gate: ${reasons.join(" | ").replace(/[0-9a-f]{7,}|\d+/g, "#")}` : `ci: ${ciState}`;
    task.attempts = [...new Set([...(task.attempts ?? []), sig.slice(0, 120)])].slice(-6);
    // What is counted, with the reason to hold for. Where CI judges, each open finding is a problem of its own: sig has no
    // numbers, so another finding of the same reviewer looks the same in it. Its title stays out of the reason, which a
    // public report shows.
    // Blocked reviewers may say so as a finding, in other words each time, so they are counted for themselves.
    const problems = new Map([
      ...(blind.size ? [["reviewers blocked", "the same problem 3 times: the tool calls of the reviewers were all refused"]] : []),
      ...(checks.ciAlone ? openNow : []).map((f) => [`finding: ${f.title} (${f.file ?? ""})`, `the same problem 3 times: 1 open critical finding(s): ${f.id}`]),
    ]);
    if (ciBad()) problems.set(sig, `CI ${ciState} on ${head.slice(0, 12)}`);
    if (!problems.size) problems.set(sig, `the same problem 3 times: ${reasons[0]}`);
    for (const p of problems.keys()) failures.set(p, (failures.get(p) ?? 0) + 1);
    const again = [...problems.keys()].find((p) => failures.get(p) >= 3);
    if (again) return runner.hold(task, problems.get(again), task.pr);
    // The leader fixes (new commit) or disputes (decision); either way the next round reviews the head again.
    prompt = say();
  }
}

// Keeps what failed in the CI of this commit, for the report only: one record of a commit, made again while the one there
// is from before CI had ended or GitHub had not said what failed.
export function noteCi(runner, task, head, state) {
  const last = task.ciFailures?.at(-1);
  if (state === "success" && last) last.passedLater = true;
  const again = last?.head === head;
  if (!["failure", "failing"].includes(state) || (again && last.runs.length && !last.open)) return;
  try {
    const { problem, ...failure } = ciFailure(gh, runner.origin, runner.run.repo, head);
    runner.log({ task: task.id, event: "ci-failed", head, open: failure.open, runs: failure.runs.map((r) => ({ run: r.run, failed: failedText(r) })), problem });
    if (again && !failure.runs.length) return; // no better than the one there
    task.ciFailures = [...(task.ciFailures ?? []).slice(0, again ? -1 : undefined), failure].slice(-KEEP_CHECKS);
  } catch (e) {
    runner.log({ task: task.id, event: "ci-failed", head, problem: e.message }); // no reason to end the run
  }
}
