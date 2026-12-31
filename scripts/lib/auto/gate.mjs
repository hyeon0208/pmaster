// The merge gate (intent 3, "머지 조건"). A pure function over facts the runner collected; any reason blocks the merge.
// The author's word is never a fact here: reviews are the files the runner stored, checks are runs of the frozen tools.
// Safety files (intent 3-5): protected paths, package.json commands, build and test settings, CI. isProtectedRel comes
// from the frozen guard. They no longer raise the reviewer count (review-unify, the person's decision of 2026-12-15:
// the approved range decides it and a security perspective is always assigned); the runner still records them.
export function safetyFiles(changed, isProtectedRel) {
  const build = /(^|\/)(package\.json|build\.gradle\.kts|settings\.gradle\.kts|vite\.config\.[cm]?[jt]s|vitest\.config\.[cm]?[jt]s|playwright\.config\.[cm]?[jt]s|tsconfig[^/]*\.json)$/;
  return changed.filter((f) => isProtectedRel(f) || build.test(f));
}

// Critical findings still open on the head commit (intent 3, "리더"). A critical raised in any round stays open until, in a
// later round on the head, at least one Claude reviewer (it can run the code; reviewers never wrote it) says fixed or
// not-a-problem with a reason. It then stays closed on that commit: the reviewers of later rounds are not asked about it
// again. A still-open of the same or a later round opens it again, also in an answer that does not count (it can only
// hold a merge back) or on another commit (else a closing would come back when the leader goes back to an old commit).
// The leader's own decision cannot close it.
export function openCriticals(reviews, head) {
  const raised = new Map();
  for (const r of reviews) {
    for (const f of r.findings ?? []) if (f.severity === "critical" && !raised.has(f.id)) raised.set(f.id, { ...f, reviewer: r.reviewer, round: r.round ?? 0 });
  }
  const closes = (r, c) => r.sha === head && r.ok && r.kind === "claude" && ["fixed", "not-a-problem"].includes(c.verdict) && String(c.reason ?? "").trim();
  const holds = (r, c) => c.verdict === "still-open";
  const lastRound = (id, says) => Math.max(-1, ...reviews.filter((r) => (r.resolved ?? []).some((c) => c?.id === id && says(r, c))).map((r) => r.round ?? 0));
  return [...raised.values()].filter((f) => lastRound(f.id, closes) <= Math.max(f.round, lastRound(f.id, holds)));
}

// How many reviewers answered on the head commit: seats, not names. A seat answers under another name when Claude takes it
// over or it is reviewed again, and in a later round on the same commit under its own.
export const reviewersOn = (reviews, head) => new Set(reviews.filter((x) => x.sha === head && x.ok).map((x) => x.seat)).size;

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const itemsOf = (x) => (Array.isArray(x) ? x : x?.items ?? []);
// At least one acceptance file of the task with at least one item (intent 3-2: criteria fixed at plan approval).
export const hasCriteria = (byFile) => Object.entries(byFile ?? {}).some(([f, v]) => !f.endsWith("#main") && itemsOf(v).length > 0);
// Also asked right after the leader finishes, before the frozen checks, CI and review (auto-criteria-first).
export function criteriaReasons(approved, now) {
  if (!hasCriteria(approved)) return ["the task has no acceptance criteria fixed at plan approval"];
  return same(approved, now) ? [] : ["acceptance criteria changed after plan approval"];
}

// What CI may be on a commit that the frozen tools checked: anything but failed. They ran the same checks here, so nobody
// waits for CI to do it again (the person's decision of 2026-12-25, docs/adr/0033).
const CI_OPEN = ["success", "pending", "none", "missing", "unknown", "timeout"];

// What main's CI may be while tasks go on and are merged: passed, still going (the head commit was checked with the latest
// main in it), or run without the named checks (the report says so).
export const MAIN_OK = ["success", "pending", "not run"];

// facts: see the runner's roundFacts. Returns a list of reasons; empty means merge.
export function gateReasons(f) {
  const r = [];
  // 1. started by a person, not stopped, in scope, main healthy
  if (!f.approval?.by || f.approval.by !== "person") r.push("no start approval from a person (the start answer in /pmx-auto)");
  if (f.approval && f.run && f.approval.runId !== f.run.id) r.push("the start approval belongs to another run");
  if (!f.autoMerge) r.push("git.autoMerge is false at the start");
  if (f.stopped) r.push("a person stopped autonomous work");
  if (!f.inScope) r.push("this task is not in the approved scope");
  // A failure of main's CI lets only its fix in.
  if (!MAIN_OK.includes(f.mainCi) && !(f.fixesMain && f.mainCi === "failure")) r.push(`main CI after the last merge is ${f.mainCi ?? "unknown"}`);
  if (f.alreadyMerged) r.push("this pull request was already merged by this run");
  if (!f.frozenHashOk) r.push("the frozen judging tools changed since the start");
  // 2. acceptance criteria unchanged since the plan was approved, all passing with the frozen tools
  r.push(...criteriaReasons(f.acceptanceApproved, f.acceptanceNow));
  // ciAlone: CI ran main's own scripts on the head commit (the check "Verify (base checks)" is part of f.ci then).
  if (!f.ciAlone && f.frozenVerify !== "VERIFIED") r.push(`frozen scripts/verify: ${f.frozenVerify ?? "not run"}`);
  if (!f.ciAlone && f.frozenAudit !== "PASS") r.push(`frozen scripts/audit-run: ${f.frozenAudit ?? "not run"}`);
  if (f.verifiedSha !== f.head) r.push("the frozen checks did not run on the head commit");
  // 3. CI on the head commit, which contains the latest main
  if (!f.headContainsMain) r.push("the head commit does not contain the latest main (rebase, then check and review again)");
  const checkedHere = !f.ciAlone && f.frozenVerify === "VERIFIED" && f.frozenAudit === "PASS";
  if (f.ci?.sha !== f.head || !(checkedHere ? CI_OPEN : ["success"]).includes(f.ci?.state)) r.push(`CI on the head commit: ${f.ci?.sha === f.head ? f.ci?.state : "not run on this commit"}`);
  // 4. reviewed at exactly that commit, or at the one that it was before a rebase that left its change as it was (reviewedAt,
  // told by the runner), no open critical
  const at = f.reviewedAt ?? f.head;
  const reviewers = reviewersOn(f.reviews ?? [], at);
  // need: the count the runner picked inside the range the person approved at the start (review-unify); fail closed.
  // light: a change too small for a reviewer, measured by the runner (ci.mjs lightChange) before any review of the task.
  if (f.light && f.need === 0) { /* CI alone */ } else if (!Number.isInteger(f.need) || f.need < 1 || f.need > 5) r.push(`no reviewer count from the approved range (got ${f.need})`);
  else if (reviewers < f.need) r.push(`${reviewers} reviewer(s) on the head commit, ${f.need} needed`);
  const open = openCriticals(f.reviews ?? [], at);
  if (open.length) r.push(`${open.length} open critical finding(s): ${open.map((x) => x.id).join(", ")}`);
  // 5. nothing loosened to pass
  if (f.autoMergeChanged) r.push("the change edits git.autoMerge (the AI cannot change it)");
  if (f.revertOf) r.push("autonomous work does not merge reverts (a person merges them)");
  if (f.testsRemoved && !f.removalConfirmed) r.push("tests or criteria were removed without every reviewer confirming the list");
  return r;
}
