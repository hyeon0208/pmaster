// The morning report (intent 6): one GitHub issue made at the start and edited after every task, a copy in
// <project>/.pmaster/auto/<date>/report.md, and a short summary for the Claude window. Plain words, by how much they
// matter: what the person has to do, what the AI decided, the final check, the problems (failed first), then the details.
// Unfixed security details of a public repository stay in the local copy only.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { secretProblem } from "../cross-review.mjs";
import { failedText, logFolder } from "./check-logs.mjs";
import { withoutFolders, withoutLogin } from "./copy.mjs";
import { gh } from "./origin.mjs";
import { PUT_BACK } from "./shared-git.mjs";
import { textOf } from "./text.mjs";

const ISSUE_LIMIT = 60_000;
const OTHERS_SHOWN = 20;
// How long an issue that GitHub did not answer about may still come. GitHub ends a request after 10 seconds itself (its REST
// docs, "Timeouts"), and what is left is the way there and the list, so this is far more than it takes.
const ISSUE_MS = 10 * 60_000;
const TODOS_SHOWN = 5; // lines
const NAMES_SHOWN = 600; // characters, of one task's failed checks

const pad = (n) => String(n).padStart(2, "0");
const hm = (iso) => (iso ? `${pad(new Date(iso).getHours())}:${pad(new Date(iso).getMinutes())}` : "?");
const dateOf = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export function duration(fromIso, toIso, lang) {
  const m = Math.max(0, Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60_000));
  return textOf(lang).report.duration(Math.floor(m / 60), m % 60);
}

const STATUS = { merged: "✓", held: "✗", working: "…", todo: "·", skipped: "–" };
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
// Somebody's text: as code it calls nobody on GitHub and makes no link.
const asCode = (s) => `\`${cell(String(s ?? "").replaceAll("`", "'").slice(0, 120))}\``;
// A finding's title and place. Nobody can tell who wrote one that a resume found beside the kept reviews (review.mjs
// unkeptReviews).
const textFor = (f) => (f.id?.startsWith("unkept-") ? asCode : cell);
export const finalName = (w) => w.final.replace(/^#+ /, "");
export const titleOf = (f) => textFor(f)(f.title);
const placeOf = (f) => (f.file ? ` (${textFor(f)(`${f.file}${f.line ? `:${f.line}` : ""}`)})` : "");

// task fields used: id, title, why, status, pr, prUrl, mergeCommit, heldReason, files[{file, note, from, to}],
// decisions[{what, why}], findings[{severity, title, fixedIn?, kept?}], unverified[string], checks, attempts[string],
// blocks[{tool, path, reason}] (refused tool calls), leaderBlocked (the leader's BLOCKED: reason), localBranch and
// uncommitted (where a blocked task's work is), unkept (a resume found the hold only in run.json), detail and toldSecurity (the leader was given security details),
// failedChecks (frozen checks that did not pass: check-logs.mjs), ciFailures (what failed in its CI: ci.mjs ciFailure), codexReplaced (why Claude took the subscribed Codex's seat)
// mergedEarly[{pr, sha, byThen{ci, reviewers}}] (its pull requests that somebody merged before the runner did,
// Runner.noteMergedEarly; ci: its state when the merge was noticed; base: the branch, when it was not main; foreign: not the runner's commits; at: the merged commit,
// when it is another one with the change of sha), openOnMain,
// leftPr (a later pull request whose fix was taken back). localBranch: null when there is none, not set when nobody looked yet.
// Of the run: others[{sha, title}] (commits on main that it did not merge), mergedAfterFinal[pr] (merged early, not in the final check), mainNotRun{commit of main: names of checks}.
const openOnes = (t) => (t.findings ?? []).filter((f) => f.severity === "critical" && !f.closed);
// The critical findings that are open on main: only a pull request that was merged early can bring them there. findings has
// the state on the task's newest commit, where they may be closed already.
export const openOnMain = (t) => (t.status === "merged" ? openOnes(t) : t.openOnMain ?? []);
// CI failed on the commit that was merged early, and nothing of the task went to main after it.
const failedOnMain = (t) => {
  const last = t.mergedEarly?.at(-1);
  return t.status === "merged" && last?.ci === "failure" && last.pr === t.pr;
};
// Everything there was to do is done, checked and settled.
export const isComplete = (run) => (run.tasks ?? []).every((t) => t.status === "merged" && !openOnMain(t).length && !failedOnMain(t)) && !run.final?.failed && !run.mergedAfterFinal?.length;
// A security problem may be told in public only when its fix is on main. Before that the task is not merged, whatever was closed.
const secret = (t, f) => f.perspective === "security" && (t.status !== "merged" || !f.closed);

// The task was merged and a security finding may still be open on main. Nobody records whether one that is not critical was
// fixed, and it does not stop a merge.
const mayBeOpen = (t) => (t.findings ?? []).some((f) => f.perspective === "security" && (f.severity === "critical" ? !f.closed : !f.fixedIn));

// What the run cost by its Claude sessions, in one line (Runner.noteCost), or none when no amount is known. A public issue has no
// amounts: that cannot be taken back, and nobody decided it (T-264).
function costLine(run, w, publicRepo) {
  const all = Object.values(run.cost ?? {});
  const of = (id) => all.filter((c) => c.of === id).reduce((sum, c) => sum + c.usd, 0);
  const total = all.reduce((sum, c) => sum + c.usd, 0);
  if (!total) return null;
  if (publicRepo) return w.costLocal;
  const usd = (n) => `$${n.toFixed(2)}`;
  const parts = [...(run.tasks ?? []).map((t) => [t.id, of(t.id)]), [finalName(w), of("final")]].filter(([, n]) => n);
  return w.cost(usd(total), parts.map(([name, n]) => `${cell(name)} ${usd(n)}`).join(" · "), all.filter((c) => c.unsure).length);
}

// noNames: without the names of failed checks and tests. undo: the end of the body, which says how to undo a merge ("": nothing was).
export function buildReport(run, { repo, now = new Date().toISOString(), publicRepo = false, final = null, noNames = false } = {}) {
  const w = textOf(run.lang).report;
  const url = (p) => `https://github.com/${repo}/${p}`;
  const tasks = run.tasks ?? [];
  const merged = tasks.filter((t) => t.status === "merged");
  const held = tasks.filter((t) => t.status === "held");
  const skipped = tasks.filter((t) => t.status === "skipped");
  const unverified = tasks.flatMap((t) => (t.unverified ?? []).map((u) => ({ t, u })));
  const finished = ["done", "stopped", "failed"].includes(run.status);
  const failCount = held.length + skipped.length + (final?.failed ? 1 : 0);
  const title = w.title(dateOf(run.startedAt), merged.length, failCount, !finished);
  // The leader of a task that is not merged may repeat the security details it was given: its words stay in the local copy.
  // So may one whose security finding may still be open on main.
  const localOnly = (t) => publicRepo && (t.status !== "merged" || mayBeOpen(t)) && Boolean(t.detail || t.toldSecurity);
  // Test names a leader wrote may tell a security problem it was given.
  const told = publicRepo && [...tasks, { detail: final?.secret?.length }].some((t) => t.detail || t.toldSecurity);
  const hidden = told ? w.securityLocal : noNames ? w.namesLocal : "";
  const names = (c, limit = NAMES_SHOWN) => hidden || failedText(c, { limit, words: w.more });
  const checkLine = (c, named) => w.failedCheck(c.head.slice(0, 7), c.verify, c.audit, named ? names(c) : "", logFolder(c), c.passedLater);
  // Names only for the newest: with those of all six, one task could push the rest of the report out of the issue.
  const ciLink = (c, run) => `[CI](${url(run ? `actions/runs/${run}` : c.head ? `commit/${c.head}/checks` : "actions")})`;
  // What failed in each CI run stands before the link of that run.
  const ciLine = (c, named) => {
    const runs = c.runs.length ? c.runs : [{ run: 0, failed: [] }];
    const said = runs.map((r) => [named && names(r, Math.floor(NAMES_SHOWN / runs.length)), ciLink(c, r.run)].filter(Boolean).join(" · "));
    return w.failedCi(c.head.slice(0, 7), said.join("; "), c);
  };
  const newestNamed = (all, line) => (all ?? []).map((c, i) => line(c, i === all.length - 1));
  const checkLines = (t) => [...newestNamed(t.failedChecks, checkLine), ...newestNamed(t.ciFailures, ciLine)];
  const prLink = (pr) => `[#${pr}](${url(`pull/${pr}`)})`;
  const openLines = (found) => found.map((f) => `${w.code}${publicRepo && f.perspective === "security" ? w.securityLocal : `${titleOf(f)}${placeOf(f)}`}`);
  const nothingAfter = (t) => t.status === "merged" || (t.status === "held" && t.localBranch === null && !t.pr);
  // Where what was fixed after an early merge is.
  const fixedLater = (t) => {
    if (t.status === "merged") return t.mergedEarly.some((e) => e.pr === t.pr) ? w.earlyNothing : w.earlyFixed(prLink(t.pr));
    const last = t.mergedEarly.at(-1);
    const rest = [last.base && w.earlyNotMain(prLink(last.pr)), t.pr && w.earlyWaits(prLink(t.pr)), t.localBranch && w.onBranch(t.localBranch)].filter(Boolean);
    return rest.join(" / ") || (nothingAfter(t) ? w.earlyNothing : w.earlyGoing);
  };
  const minors = merged.flatMap((t) => (t.findings ?? []).filter((f) => f.severity !== "critical" && !f.fixedIn).map((f) => ({ t, f })));
  const fold = (head, lines) => L.push(`<details><summary>${head}</summary>`, "", ...lines.map((l) => `- ${l}`), "", "</details>", "");
  // What only the person can do, by how much it matters: [rank, text, what to do when there is no room for it]. yours: what is a problem only when the person did not do it.
  const todos = [];
  const yours = [];
  const L = [];
  L.push(`# ${title}`, "");
  L.push(`${w.counts(merged.length, failCount, unverified.length, minors.length)}        ${duration(run.startedAt, run.endedAt ?? now, run.lang)} (${hm(run.startedAt)}~${run.endedAt ? hm(run.endedAt) : w.going})`, "");
  const cost = costLine(run, w, publicRepo);
  if (cost) L.push(cost, "");
  L.push(w.state(run.status === "done" ? (held.length || skipped.length ? w.unfinishedHeld(held.length + skipped.length) : final?.failed ? w.unfinishedFinal : tasks.some((t) => openOnMain(t).length) ? w.unfinishedOpen : tasks.some(failedOnMain) ? w.unfinishedCi : run.mergedAfterFinal?.length ? w.unfinishedAfterFinal : w.complete) : run.status === "running" ? w.going : run.status === "stopped" ? w.stopped(run.stopReason) : w.failed(run.error ?? "")), "");
  const top = L.splice(0); // the to-dos come next, and are known when the problems are
  L.push(w.table, "|---|---|---|---|---|");
  const rest = tasks.filter((t) => !["held", "skipped"].includes(t.status));
  const order = [...held, ...skipped, ...rest.filter((t) => t.unverified?.length), ...rest.filter((t) => !t.unverified?.length)];
  for (const t of order) {
    const pr = t.pr ? `[#${t.pr}](${url(`pull/${t.pr}`)})` : "";
    const several = t.mergedEarly?.some((e) => e.pr !== t.pr); // files has those of every pull request of the task
    const code = t.pr ? `[${w.filesChanged(several ? "?" : t.files?.length ?? "?")}](${url(`pull/${t.pr}/files`)})` : "";
    const what = t.status === "merged" ? (!localOnly(t) && t.summary) || t.title : t.status === "held" ? w.held : t.status === "skipped" ? w.skipped : w.notYet;
    L.push(`| ${STATUS[t.status] ?? t.status} | ${cell(`${t.id} ${t.title}`)} | ${cell(what)} | ${pr} | ${code} |`);
  }
  // Work handed over in words had no start screen: what was picked and left out, with the reasons, is checked here.
  if (run.saidAt) {
    L.push("", w.handed, "", ...(publicRepo ? [] : [`> ${cell(run.words)}`, ""]));
    for (const t of tasks.filter((x) => !x.added)) L.push(`- ${cell(`${t.id} ${t.title}`)}: ${cell(t.why)}${t.from && !publicRepo ? cell(textOf(run.lang).start.from(t.from.branch)) : ""}`);
    for (const t of run.leftOut ?? []) L.push(`- ${w.leftOut} ${cell(`${t.id ?? ""} ${t.title}`.trim())}: ${cell(t.why)}`);
  }
  L.push("", w.problems, "");
  const problems = [];
  const auditFailed = final?.audit && final.audit !== "PASS";
  if (finished && final?.failed) todos.push([0, `${finalName(w)}: ${[!final.onlyAudit && w.finalNext, auditFailed && w.auditNext(run.startMain)].filter(Boolean).join(" / ")}`]);
  if (["stopped", "failed"].includes(run.status)) todos.push([1, `${w.stoppedRun}: ${run.unread ? w.unreadNext : textOf(run.lang).runner.claudeLost[run.claudeLost] ?? w.cutOffNext}`]);
  if (final?.failed) problems.push([w.finalFailed, [`${w.happened}${final.failed}`, ...(final.failedCheck ? [`${w.failedChecks}${checkLine(final.failedCheck, true)}`] : []), `${w.effect}${w.finalEffect}`, ...(final.onlyAudit ? [] : [`${w.next}${w.finalNext}`]), ...(auditFailed ? [`${w.next}${w.auditNext(run.startMain)}`] : [])]]);
  for (const t of tasks.filter((x) => x.mergedEarly)) {
    const open = openOnMain(t);
    const rows = t.mergedEarly.map((e) => `${w.happened}${w.earlyWhat(prLink(e.pr), String(e.sha ?? "?").slice(0, 7), e.base)}${e.foreign ? w.earlyForeign : w.earlyChecks(e.byThen?.ci ?? w.earlyUnknown, e.byThen?.reviewers ?? 0)}${e.at ? w.earlySame(e.at.slice(0, 7)) : ""}`);
    const afterFinal = t.mergedEarly.some((e) => run.mergedAfterFinal?.includes(e.pr));
    if (afterFinal) rows.push(`${w.effect}${w.earlyAfterFinal}`);
    const todo = open.length ? w.earlyOpen : failedOnMain(t) ? w.earlyCiFailed : afterFinal ? w.earlyCheck : t.mergedEarly.at(-1).base ? w.earlyElsewhere : !nothingAfter(t) ? w.earlyRest : t.status !== "merged" && t.mergedEarly.at(-1).foreign ? w.earlyIsItThere : w.earlyNext;
    rows.push(...openLines(open), `${w.effect}${fixedLater(t)}`);
    if (t.leftPr) rows.push(`${w.work}${w.earlyLeft(prLink(t.leftPr))}`);
    if (t.status === "merged" && t.uncommitted) rows.push(`${w.work}${w.uncommitted(t.uncommitted)}`);
    rows.push(`${w.next}${todo}`);
    // What is left of a task that is not done has a line of its own.
    if (todo === w.earlyNext) yours.push(w.early(t.id));
    else if (todo !== w.earlyRest) todos.push([0, `${cell(`${t.id} ${t.title}`)}: ${todo}`]);
    problems.push([w.early(`${t.id} ${t.title}`), rows]);
  }
  for (const t of held) {
    const draft = t.pr && prLink(t.pr);
    const onMain = t.mergedEarly?.filter((e) => !e.base).map((e) => prLink(e.pr)).join(", ");
    const rows = [`${w.happened}${t.heldReason}`, `${w.effect}${onMain ? w.heldRest(onMain, draft || t.localBranch, draft) : w.heldEffect(draft)}`];
    if (t.blocks?.length) rows.push(`${w.blocked}${t.blocks.map((b) => cell(`${b.tool}${b.path ? ` ${b.path}` : ""}: ${b.reason}`)).join(" / ")}`);
    if (t.localBranch) rows.push(`${w.work}${w.onBranch(t.localBranch)}`);
    if (t.uncommitted) rows.push(`${w.work}${w.uncommitted(t.uncommitted)}`);
    if (t.attempts?.length) rows.push(`${w.tried}${t.attempts.map((a, i) => `${"①②③④⑤⑥⑦⑧⑨"[i] ?? i + 1} ${a}`).join(" ")}`);
    rows.push(...checkLines(t).map((l) => `${w.failedChecks}${l}`));
    const above = t.mergedEarly ? openOnMain(t).map((f) => f.id) : []; // told with the early merge
    rows.push(...openLines(openOnes(t).filter((f) => !above.includes(f.id))));
    if (t.unkept) rows.push(`${w.unkept}${w.unkeptWhat}`);
    const name = cell(`${t.id} ${t.title}`);
    const blocked = (t.leaderBlocked ?? null) !== null;
    rows.push(`${w.next}${blocked ? w.blockedNext(w.again(t.id)) : w.again(t.id)}`);
    // Until the run ends the runner does a held task once more by itself (main.mjs). The leader's reason is told once: in the
    // to-do, or here when there is no room for that one.
    const why = (localOnly(t) ? w.securityLocal : cell(t.leaderBlocked)) || w.noReason;
    if (blocked) todos.push([2, w.blockedTodo(name, why), () => rows.splice(2, 0, `${w.leader}${why}`)]);
    else if (finished || t.noRetry || t.retried) todos.push([2, w.heldTodo(name, cell(t.heldReason), w.again(t.id))]);
    problems.push([w.notMerged(`${t.id} ${t.title}`), rows]);
  }
  const unfinished = finished ? tasks.filter((t) => ["working", "todo"].includes(t.status)) : [];
  const failing = (t) => [t.failedChecks, t.ciFailures].some((all) => all?.length && !all.at(-1).passedLater);
  const begun = (t) => t.status === "working" || Boolean(t.pr || t.shas?.length) || failing(t);
  for (const t of unfinished.filter(begun)) {
    const maybeIn = t.mergedEarly?.findLast((e) => !e.base)?.pr ?? (t.mergeStarted && t.pr); // somebody merged it, or GitHub did not say
    const rows = failing(t) ? checkLines(t).map((l) => `${w.failedChecks}${l}`) : [];
    if (t.pr) rows.push(`${w.work}${prLink(t.pr)}`);
    rows.push(`${w.effect}${maybeIn ? w.maybeIn(prLink(maybeIn)) : w.cutOffEffect}`, `${w.next}${w.cutOffNext}`);
    problems.push([(failing(t) ? w.cutOff : w.unfinishedTask)(`${t.id} ${t.title}`), rows]);
  }
  const notBegun = unfinished.filter((t) => !begun(t));
  if (notBegun.length) problems.push([w.notBegun(notBegun.length), [`${w.happened}${notBegun.map((t) => cell(`${t.id} ${t.title}`)).join(", ")}`, `${w.next}${w.cutOffNext}`]]);
  for (const t of skipped) problems.push([w.skippedHead(`${t.id} ${t.title}`), [`${w.happened}${t.heldReason ?? w.dependsHeld}`]]);
  if (run.unread) problems.push([w.unread, [`${w.happened}${w.unreadWhat}`, `${w.effect}${w.unreadEffect}`, `${w.next}${w.unreadNext}`]]);
  if (run.restored?.length) problems.push([w.restored, [`${w.happened}${w.restoredWhat(run.restored.map((x) => cell(w.restoredNames[x] ?? x)).join(", "))}`, `${w.effect}${w.restoredEffect}`]]);
  // Keyed by task id; the final check's own key is empty.
  for (const [id, folders] of Object.entries(run.installCuts ?? {})) {
    const t = tasks.find((x) => x.id === id);
    const name = t ? `${t.id} ${t.title}` : finalName(w);
    todos.push([3, `${cell(name)}: ${w.installCutNext}`]);
    problems.push([w.installCut(name), [`${w.happened}${w.installCutWhat(cell(folders.join(", ")))}`, `${w.effect}${w.installCutEffect}`, `${w.next}${w.installCutNext}`]]);
  }
  if (run.gitPutBack) {
    const changed = Object.entries(run.gitPutBack).map(([name, { times, tasks: at }]) => `${cell(name)} (${w.times(times)}: ${at.map((id) => (id === "final" ? finalName(w) : id)).join(", ")})`);
    yours.push(w.putBack);
    problems.push([w.putBack, [`${w.happened}${w.putBackWhat(changed.join("; "))}`, `${w.effect}${w.putBackEffect}`, `${w.next}${w.putBackNext(`runs/${run.id}/${PUT_BACK}`)}`]]);
  }
  if (run.gitOutside?.length) {
    yours.push(w.gitOutside);
    problems.push([w.gitOutside, [`${w.happened}${w.gitOutsideWhat(run.gitOutside.map(cell).join(", "))}`, `${w.effect}${w.gitOutsideEffect}`, `${w.next}${w.gitOutsideNext}`]]);
  }
  if (run.others?.length) {
    const named = run.others.slice(0, OTHERS_SHOWN).map((c) => `${c.sha.slice(0, 7)} ${asCode(c.title)}`);
    // A merge whose answer never came may be among them.
    const unknown = tasks.filter((t) => t.status === "working" && t.mergeStarted && t.pr).map((t) => `#${t.pr}`);
    yours.unshift(w.others);
    problems.push([w.others, [`${w.happened}${w.othersWhat(named.join(", "), run.others.length - named.length)}`, ...(unknown.length ? [w.othersUnknown(unknown.join(", "))] : []), `${w.effect}${w.othersEffect}`, `${w.next}${w.othersNext}`]]);
  }
  const notRun = Object.entries(run.mainNotRun ?? {});
  if (notRun.length) {
    const names = [...new Set(notRun.flatMap(([, list]) => list))];
    todos.push([3, w.notRunNext]);
    problems.push([w.notRun, [`${w.happened}${w.notRunWhat(names.join(", "), notRun.map(([sha]) => sha.slice(0, 7)).join(", "))}`, `${w.effect}${w.notRunEffect}`, `${w.next}${w.notRunNext}`]]);
  }
  for (const t of tasks.filter((x) => x.lostFiles)) problems.push([w.folderAgain(`${t.id} ${t.title}`), [`${w.happened}${w.folderAgainWhat(t.lostFiles)}`, `${w.effect}${w.folderAgainEffect}`]]);
  if (!publicRepo) for (const x of final?.secret ?? []) problems.push([w.finalSecret, [x]]);
  if (yours.length) todos.push([4, w.isItYours(yours.map((h) => h.replace(/^! /, "")).join(", "))]);
  const shown = todos.sort(([a], [b]) => a - b);
  const noRoom = shown.length > TODOS_SHOWN ? shown.splice(TODOS_SHOWN - 1) : [];
  for (const [, , tellHere] of noRoom) tellHere?.();
  if (!problems.length && !unverified.length) L.push(w.noProblems(Boolean(final)), "");
  for (const [h, rows] of problems) L.push(`### ${h}`, ...rows.map((r) => `- ${r}`), "");
  if (unverified.length) fold(w.notChecked(unverified.length), unverified.map(({ t, u }) => `${t.id}: ${localOnly(t) ? w.securityLocal : cell(u)}`));
  L.push(w.details, "");
  for (const t of tasks.filter((x) => x.pr || x.status === "merged")) {
    L.push(`<details><summary>${STATUS[t.status] ?? ""} ${cell(t.id)} ${cell(t.title)}${t.pr ? ` (#${t.pr})` : ""}</summary>`, "");
    if (t.why) L.push(`${w.why}${t.why}`);
    if (t.summary && !localOnly(t)) L.push(`${w.changed}${t.summary}`);
    if (t.files?.length) {
      L.push(w.files, "", w.filesTable, "  |---|---|---|");
      const ref = t.mergeCommit ?? t.shas?.at(-1);
      for (const f of t.files.slice(0, 40)) L.push(`  | ${cell(f.file)} | +${f.added ?? 0} −${f.removed ?? 0} | ${ref ? `[${w.see}](${url(`blob/${ref}/${f.file}`)}${f.from ? `#L${f.from}-L${f.to}` : ""})` : ""} |`);
      if (t.files.length > 40) L.push(`  | ${w.moreFiles(t.files.length - 40)} | | [${w.all}](${url(`pull/${t.pr}/files`)}) |`);
      L.push("");
    }
    if (t.decisions?.length && !localOnly(t)) L.push(`${w.decided}${t.decisions.map((d) => `${cell(d.what)}${d.why ? w.because(cell(d.why)) : ""}`).join("; ")}`);
    const onMain = openOnMain(t).map((f) => f.id);
    const crit = (t.findings ?? []).filter((f) => f.severity === "critical").map((f) => ({ ...f, closed: f.closed && !onMain.includes(f.id) }));
    if (crit.length) L.push(`${w.fixed}${crit.map((f) => `${w.critical} ${publicRepo && secret(t, f) ? w.securityFinding : `${titleOf(f)}${placeOf(f)}`}${f.fixedIn ? ` → [${w.fixCommit}](${url(`commit/${f.fixedIn}`)})` : f.closed ? w.closed : w.open}`).join("; ")}`);
    L.push(w.checks(t.checks?.verify ?? "?", t.checks?.audit ?? "?", t.ci?.state ?? "?", t.round ?? 0, t.reviewers));
    if (t.codexReplaced) L.push(w.codexReplaced(cell(t.codexReplaced)));
    if (t.hooksPutBack) L.push(w.hooksPutBack);
    if (t.recordsResolved) L.push(w.recordsResolved(t.recordsResolved.files, t.recordsResolved.tasks));
    const reviewed = t.reviewedAt?.[t.shas?.at(-1)];
    if (reviewed) L.push(w.reviewKept(reviewed.slice(0, 12)));
    if (t.status === "merged") L.push(...checkLines(t).map((l) => `${w.failedBefore}${l}`));
    const prs = [...new Set([t.pr, ...(t.mergedEarly ?? []).filter((e) => !e.base && !e.foreign).map((e) => e.pr).reverse()])]; // each brought a part of it
    if (t.status === "merged") L.push(w.tryIt(cell(t.title)));
    if (t.status === "merged" && prs.length > 1) L.push(w.revert(prs.map(prLink).join(", ")));
    L.push("", "</details>", "");
  }
  if (minors.length) fold(w.minors(minors.length), minors.map(({ t, f }) => `${t.id}: ${publicRepo && f.perspective === "security" ? w.minorSecurity : `${cell(f.title)}${f.file ? ` (${f.file})` : ""}`}`));
  // An issue that is too long loses its end (fitted), so what a person must see stands first.
  top.push(w.todo, "", ...(shown.length ? shown.map(([, text]) => `- ${text}`) : [w.noTodo]), ...(noRoom.length ? [`- ${w.moreTodo(noRoom.length)}`] : []), "");
  const decisions = tasks.filter((t) => !localOnly(t)).flatMap((t) => (t.decisions ?? []).map((d) => ({ t, d })));
  const elsewhere = tasks.filter((t) => t.decisions?.length && localOnly(t));
  if (decisions.length || elsewhere.length) {
    top.push(w.decisions, "", w.decisionsNote, "");
    for (const { t, d } of decisions) top.push(`- ${t.id}: ${cell(d.what)}${d.why ? w.because(cell(d.why)) : ""}`);
    for (const t of elsewhere) top.push(`- ${t.id}: ${w.decisionsLocal(t.decisions.length)}`);
    top.push("");
  }
  top.push(w.final, "");
  if (!final) top.push(finished ? w.noFinal : w.notYet);
  else top.push(w.finalLine(final.verify === "VERIFIED" ? "✓" : "✗", final.verify, { success: "✓", "not run": "?" }[final.ci] ?? "✗", final.failed && !final.onlyAudit ? "✗" : "✓", final.reviewers, final.criticals) + (final.audit ? ` · ${auditFailed ? "✗" : "✓"} audit-run (${final.audit})` : ""));
  if (run.startMain) top.push("", `[${w.compare}](${url(`compare/${run.startMain}...main`)})`);
  top.push("");
  const inMain = tasks.some((t) => t.status === "merged" || t.mergedEarly?.some((e) => !e.base));
  const undo = inMain ? `\n\n${w.undo}\n\n${w.undoHow}` : "";
  return { title, body: `${[...top, ...L].join("\n")}${undo}`, undo };
}

// Newest first: more than one login opens in the time a run takes.
const ISSUES_READ = 300;
// The run's issue, when GitHub made it without answering: the one of this login with the run's mark. problem: GitHub did
// not say, so no other one may be made.
function madeAlready(cwd, mark) {
  const r = gh(cwd, "issue", "list", "--author", "@me", "--state", "all", "--limit", String(ISSUES_READ), "--json", "number,url,body");
  return r.ok ? { made: JSON.parse(r.out || "[]").find((i) => i.body.includes(mark)) } : { problem: r.err };
}

// A body that fits in an issue. The end that says how to undo a merge stays, outside a task's folded details.
function fitted({ body, undo }, w) {
  if (body.length <= ISSUE_LIMIT) return body;
  const part = body.slice(0, ISSUE_LIMIT - undo.length);
  const kept = part.slice(0, part.lastIndexOf("\n"));
  const fold = kept.lastIndexOf("<details>") > kept.lastIndexOf("</details>") ? "\n\n</details>" : "";
  return `${kept}${fold}\n\n${w.cut}${undo}`;
}

// Writes the local copy and creates or edits the issue. Returns the issue URL (or null) and any problem.
// folders: those of this computer, which a public issue does not name.
export function publish(root, run, opts) {
  const w = textOf(run.lang).report;
  const local = buildReport(run, { ...opts, publicRepo: false });
  const dir = path.join(root, ".pmaster", "auto", dateOf(run.startedAt));
  mkdirSync(dir, { recursive: true });
  // intent 6: .pmaster/auto/<date>/report.md (a second run on the same day gets report-<id>.md beside it).
  const name = existsSync(path.join(dir, "report.md")) && !readFileSync(path.join(dir, "report.md"), "utf8").includes(run.id) ? `report-${run.id}.md` : "report.md";
  writeFileSync(path.join(dir, name), `${local.body}\n\n<!-- run ${run.id} -->\n`);
  if (run.unread) return { url: run.issue }; // which issue is the run's comes from a run.json nobody could check
  const clean = (text) => (opts.publicRepo ? withoutFolders(withoutLogin(text), opts.folders) : text);
  const shared = (noNames) => {
    const report = buildReport(run, { ...opts, noNames });
    return { title: clean(report.title), body: fitted({ ...report, body: clean(report.body) }, w) };
  };
  let { title, body } = shared(false);
  // The name of one test may look like a secret: better an issue without such names than none.
  if (secretProblem(body, {})) ({ title, body } = shared(true));
  const secret = secretProblem(body, {});
  if (secret) body = `# ${title}\n\n${w.secret(secret)}`;
  const mark = `<!-- pmx-auto ${run.id} -->`;
  body = `${body}\n\n${mark}`;
  const file = path.join(dir, `issue-${run.id}.md`);
  writeFileSync(file, body);
  const at = opts.origin ?? root;
  if (!run.issueNumber && run.issueAsked) {
    const { made, problem } = madeAlready(at, mark);
    if (made) Object.assign(run, { issue: made.url, issueNumber: made.number });
    // Not there yet is not never: another one now could be the second. The next report looks again.
    else if (problem || Date.now() - run.issueAsked < ISSUE_MS) return { url: null, problem: problem ?? "gh issue create had no answer, and the issue is not there yet" };
  }
  if (!run.issueNumber) {
    const r = gh(at, "issue", "create", "--title", title, "--body-file", file);
    if (r.cut) run.issueAsked = Date.now();
    if (!r.ok) return { url: null, problem: r.err };
    run.issue = r.out.split("\n").pop();
    run.issueNumber = Number(run.issue.match(/\/issues\/(\d+)/)?.[1]);
    return { url: run.issue };
  }
  const r = gh(at, "issue", "edit", String(run.issueNumber), "--title", title, "--body-file", file);
  return { url: run.issue, problem: r.ok ? null : r.err };
}

// Why a run stopped or failed, in the runner's words; nothing for one that finished.
export const whyEnded = (run) => (run.status === "stopped" ? run.stopReason : run.status === "failed" ? run.error : null);

// Short summary for the Claude window (shown by the hook at the next prompt or session start).
// lang: the project's setting, for a run without a language of its own.
export function summary(run, lang) {
  const w = textOf(run.lang ?? lang).report;
  const tasks = run.tasks ?? [];
  const n = (s) => tasks.filter((t) => t.status === s).length;
  return [
    w.summary(run.id, run.status === "done" ? (isComplete(run) ? w.complete : w.unfinished) : run.status),
    w.summaryCounts(n("merged"), n("held"), n("skipped"), run.endedAt && duration(run.startedAt, run.endedAt, run.lang ?? lang)),
    ...(whyEnded(run) ? [whyEnded(run)] : []),
    run.issue ? w.link(run.issue) : w.noLink,
  ].join("\n");
}
