// The morning report (intent 6): one GitHub issue made at the start and edited after every task, a copy in
// <project>/.pmaster/auto/<date>/report.md, and a short summary for the Claude window. Plain words, problems first:
// failed -> not verified -> passed. Unfixed security details of a public repository stay in the local copy only.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { secretProblem } from "../cross-review.mjs";
import { failedText, logFolder } from "./check-logs.mjs";
import { originEnv } from "./origin.mjs";
import { PUT_BACK } from "./shared-git.mjs";
import { textOf } from "./text.mjs";

const ISSUE_LIMIT = 60_000;
const OTHERS_SHOWN = 20;
const NAMES_SHOWN = 600; // characters, of one task's failed checks
const gh = (cwd, args, input) => {
  const r = spawnSync("gh", args, { cwd, env: originEnv(cwd), input, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
};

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
export const titleOf = (f) => textFor(f)(f.title);
const placeOf = (f) => (f.file ? ` (${textFor(f)(`${f.file}${f.line ? `:${f.line}` : ""}`)})` : "");

const isSecurity = (f) => f.perspective === "security";
// The critical findings that a pull request merged early (T-216) may have brought to main. Closed ones too while the task is not
// merged: their fix may not be on main. Of a finding, onMain: true, "later" (found only after that merge, so main may have it too)
// or false (Runner.tellOnMain); one without it counts.
export const toldOnMain = (t) => (t.mergedEarly ? (t.findings ?? []).filter((f) => f.severity === "critical" && (t.status === "merged" ? !f.closed : f.onMain !== false)) : []);

// task fields used: id, title, why, status, pr, prUrl, mergeCommit, heldReason, files[{file, note, from, to}],
// decisions[{what, why}], findings[{severity, title, fixedIn?, kept?}], unverified[string], checks, attempts[string],
// blocks[{tool, path, reason}] (refused tool calls), leaderBlocked (the leader's BLOCKED: reason), localBranch and
// uncommitted (where a blocked task's work is), unkept (a resume found the hold only in run.json), detail and toldSecurity (the leader was given security details),
// failedChecks (frozen checks that did not pass: check-logs.mjs), codexReplaced (why Claude took the subscribed Codex's seat)
// mergedEarly[{pr, url, head, mergeCommit}] (its pull requests that somebody merged before the runner did), emptyPr{pr, closed} (a later one with nothing left).
// Of the run: others[{sha, title}] (commits on main that it did not merge), mainNotRun{commit of main: names of checks}.
export function buildReport(run, { repo, now = new Date().toISOString(), publicRepo = false, final = null } = {}) {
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
  // One of which somebody merged a part early counts as open too while a security finding of it is on main.
  const localOnly = (t) => publicRepo && Boolean((t.status !== "merged" && (t.detail || t.toldSecurity)) || toldOnMain(t).some(isSecurity));
  const prLink = (pr) => `[#${pr}](${url(`pull/${pr}`)})`;
  const place = (f) => (publicRepo && isSecurity(f) ? w.securityLocal : `${titleOf(f)}${placeOf(f)}`);
  // Test names a leader wrote may tell a security problem it was given.
  const told = publicRepo && [...tasks, { detail: final?.secret?.length }].some((t) => t.detail || t.toldSecurity);
  const names = (c) => (told ? w.securityLocal : failedText(c, { limit: NAMES_SHOWN, words: w.more }));
  const checkLine = (c, said) => w.failedCheck(c.head.slice(0, 7), c.verify, c.audit, said, logFolder(c), c.passedLater);
  // Names only for the newest: with those of all six, one task could push the rest of the report out of the issue.
  const checkLines = (t) => (t.failedChecks ?? []).map((c, i, all) => checkLine(c, i === all.length - 1 ? names(c) : ""));
  const L = [];
  L.push(`# ${title}`, "");
  L.push(`${w.counts(merged.length, failCount, unverified.length)}        ${duration(run.startedAt, run.endedAt ?? now, run.lang)} (${hm(run.startedAt)}~${run.endedAt ? hm(run.endedAt) : w.going})`, "");
  L.push(w.state(run.status === "done" ? (held.length || skipped.length ? w.unfinishedHeld(held.length + skipped.length) : final?.failed ? w.unfinishedFinal : w.complete) : run.status === "running" ? w.going : run.status === "stopped" ? w.stopped(run.stopReason) : w.failed(run.error ?? "")), "");
  L.push(w.table, "|---|---|---|---|---|");
  const rest = tasks.filter((t) => !["held", "skipped"].includes(t.status));
  const order = [...held, ...skipped, ...rest.filter((t) => t.unverified?.length), ...rest.filter((t) => !t.unverified?.length)];
  for (const t of order) {
    const pr = t.pr ? `[#${t.pr}](${url(`pull/${t.pr}`)})` : "";
    const code = t.pr ? `[${w.filesChanged(t.files?.length ?? "?")}](${url(`pull/${t.pr}/files`)})` : "";
    const what = t.status === "merged" ? (localOnly(t) ? t.title : t.summary ?? t.title) : t.status === "held" ? w.held : t.status === "skipped" ? w.skipped : w.notYet;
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
  // The pull request that is not one of those merged early.
  const laterPr = (t) => (t.mergedEarly?.some((m) => m.pr === t.pr) ? null : t.pr);
  if (final?.failed) problems.push([w.finalFailed, [`${w.happened}${final.failed}`, ...(final.failedCheck ? [`${w.failedChecks}${checkLine(final.failedCheck, names(final.failedCheck))}`] : []), `${w.effect}${w.finalEffect}`, `${w.next}${w.finalNext}`]]);
  for (const t of held) {
    const rows = [`${w.happened}${t.heldReason}`, `${w.effect}${w[t.mergedEarly ? "heldPart" : "heldEffect"](laterPr(t) && prLink(t.pr))}`];
    if (t.blocks?.length) rows.push(`${w.blocked}${t.blocks.map((b) => cell(`${b.tool}${b.path ? ` ${b.path}` : ""}: ${b.reason}`)).join(" / ")}`);
    if (t.leaderBlocked) rows.push(`${w.leader}${localOnly(t) ? w.securityLocal : cell(t.leaderBlocked)}`);
    if (t.localBranch) rows.push(`${w.work}${w.onBranch(t.localBranch)}`);
    if (t.uncommitted) rows.push(`${w.work}${w.uncommitted(t.uncommitted)}`);
    if (t.attempts?.length) rows.push(`${w.tried}${t.attempts.map((a, i) => `${"①②③④⑤⑥⑦⑧⑨"[i] ?? i + 1} ${a}`).join(" ")}`);
    rows.push(...checkLines(t).map((l) => `${w.failedChecks}${l}`));
    const open = (t.findings ?? []).filter((f) => f.severity === "critical" && !f.closed);
    for (const f of open) rows.push(`${w.code}${place(f)}`);
    if (t.unkept) rows.push(`${w.unkept}${w.unkeptWhat}`);
    rows.push(`${w.next}${w.again(t.id)}`);
    problems.push([w.notMerged(`${t.id} ${t.title}`), rows]);
  }
  for (const t of finished ? tasks.filter((x) => ["working", "todo"].includes(x.status) && x.failedChecks?.length && !x.failedChecks.at(-1).passedLater) : []) {
    problems.push([w.cutOff(`${t.id} ${t.title}`), [...checkLines(t).map((l) => `${w.failedChecks}${l}`), `${w.effect}${w.cutOffEffect}`, `${w.next}${w.cutOffNext}`]]);
  }
  for (const t of skipped) problems.push([w.skippedHead(`${t.id} ${t.title}`), [`${w.happened}${t.heldReason ?? w.dependsHeld}`]]);
  if (run.unread) problems.push([w.unread, [`${w.happened}${w.unreadWhat}`, `${w.effect}${w.unreadEffect}`, `${w.next}${w.unreadNext}`]]);
  if (run.restored?.length) problems.push([w.restored, [`${w.happened}${w.restoredWhat(run.restored.map((x) => cell(w.restoredNames[x] ?? x)).join(", "))}`, `${w.effect}${w.restoredEffect}`]]);
  // Keyed by task id; the final check's own key is empty.
  for (const [id, folders] of Object.entries(run.installCuts ?? {})) {
    const t = tasks.find((x) => x.id === id);
    problems.push([w.installCut(t ? `${t.id} ${t.title}` : w.final.replace(/^#+ /, "")), [`${w.happened}${w.installCutWhat(cell(folders.join(", ")))}`, `${w.effect}${w.installCutEffect}`, `${w.next}${w.installCutNext}`]]);
  }
  if (run.gitPutBack) {
    const changed = Object.entries(run.gitPutBack).map(([name, { times, tasks: at }]) => `${cell(name)} (${w.times(times)}: ${at.join(", ")})`);
    problems.push([w.putBack, [`${w.happened}${w.putBackWhat(changed.join("; "))}`, `${w.effect}${w.putBackEffect}`, `${w.next}${w.putBackNext(`runs/${run.id}/${PUT_BACK}`)}`]]);
  }
  if (run.others?.length) {
    const named = run.others.slice(0, OTHERS_SHOWN).map((c) => `${c.sha.slice(0, 7)} ${asCode(c.title)}`);
    // A merge whose answer never came may be among them.
    const unknown = tasks.filter((t) => t.status === "working" && t.mergeStarted && t.pr).map((t) => `#${t.pr}`);
    problems.push([w.others, [`${w.happened}${w.othersWhat(named.join(", "), run.others.length - named.length)}`, ...(unknown.length ? [w.othersUnknown(unknown.join(", "))] : []), `${w.effect}${w.othersEffect}`, `${w.next}${w.othersNext}`]]);
  }
  for (const t of tasks.filter((x) => x.mergedEarly)) {
    const merges = t.mergedEarly.map((m) => `${prLink(m.pr)} (${String(m.mergeCommit ?? "").slice(0, 7)})`).join(", ");
    const later = laterPr(t);
    const nothingLater = t.status === "merged" || (t.status === "held" && !t.localBranch && !t.uncommitted);
    const empty = t.emptyPr && w.earlyEmpty(prLink(t.emptyPr.pr), t.emptyPr.closed);
    const rest = empty || (later ? w[t.status === "merged" ? "earlyLater" : "earlyOpen"](prLink(later)) : nothingLater ? w.earlyNone : w.earlyLeft);
    problems.push([w.early(`${t.id} ${t.title}`), [`${w.happened}${w.earlyWhat(merges)}`, `${w.effect}${rest}`, ...toldOnMain(t).map((f) => `${f.onMain === "later" ? w.earlyMaybe : w.earlyFound}${place(f)}`), `${w.next}${w.earlyNext}`]]);
  }
  const notRun = Object.entries(run.mainNotRun ?? {});
  if (notRun.length) {
    const names = [...new Set(notRun.flatMap(([, list]) => list))];
    problems.push([w.notRun, [`${w.happened}${w.notRunWhat(names.join(", "), notRun.map(([sha]) => sha.slice(0, 7)).join(", "))}`, `${w.effect}${w.notRunEffect}`, `${w.next}${w.notRunNext}`]]);
  }
  for (const t of tasks.filter((x) => x.lostFiles)) problems.push([w.folderAgain(`${t.id} ${t.title}`), [`${w.happened}${w.folderAgainWhat(t.lostFiles)}`, `${w.effect}${w.folderAgainEffect}`]]);
  for (const { t, u } of unverified) problems.push([w.notChecked(`${t.id} ${t.title}`), [u]]);
  if (!publicRepo) for (const x of final?.secret ?? []) problems.push([w.finalSecret, [x]]);
  if (!problems.length) L.push(w.noProblems(Boolean(final)), "");
  for (const [h, rows] of problems) L.push(`### ${h}`, ...rows.map((r) => `- ${r}`), "");
  const minors = merged.flatMap((t) => (t.findings ?? []).filter((f) => f.severity !== "critical" && !f.fixedIn).map((f) => ({ t, f })));
  if (minors.length) {
    L.push(w.minors, "");
    for (const { t, f } of minors) L.push(`- ${t.id}: ${publicRepo && f.perspective === "security" ? w.minorSecurity : `${cell(f.title)}${f.file ? ` (${f.file})` : ""}`}`);
    L.push("");
  }
  const decisions = tasks.flatMap((t) => (t.decisions ?? []).map((d) => ({ t, d })));
  if (decisions.length) {
    L.push(w.decisions, "", w.decisionsNote, "");
    for (const { t, d } of decisions) L.push(`- ${t.id}: ${cell(d.what)}${d.why ? w.because(cell(d.why)) : ""}`);
    L.push("");
  }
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
    if (t.decisions?.length) L.push(`${w.decided}${t.decisions.map((d) => `${cell(d.what)}${d.why ? w.because(cell(d.why)) : ""}`).join("; ")}`);
    const crit = (t.findings ?? []).filter((f) => f.severity === "critical");
    const partOnMain = t.mergedEarly && t.status !== "merged"; // a fix on its branch is not on main
    if (crit.length) L.push(`${w.fixed}${crit.map((f) => `${w.critical} ${publicRepo && isSecurity(f) && (!f.closed || partOnMain) ? w.securityFinding : `${titleOf(f)}${placeOf(f)}`}${f.fixedIn ? ` → [${w.fixCommit}](${url(`commit/${f.fixedIn}`)})` : f.closed ? w.closed : w.open}`).join("; ")}`);
    L.push(w.checks(t.checks?.verify ?? "?", t.checks?.audit ?? "?", t.ci?.state ?? "?", t.round ?? 0, t.reviewers));
    if (t.codexReplaced) L.push(w.codexReplaced(cell(t.codexReplaced)));
    if (t.status === "merged") L.push(...checkLines(t).map((l) => `${w.failedBefore}${l}`));
    if (t.status === "merged") L.push(w.tryIt(cell(t.title)), w.revert);
    L.push("", "</details>", "");
  }
  L.push(w.final, "");
  if (!final) L.push(finished ? w.noFinal : w.notYet);
  else L.push(w.finalLine(final.verify === "VERIFIED" ? "✓" : "✗", final.verify, { success: "✓", "not run": "?" }[final.ci] ?? "✗", final.failed ? "✗" : "✓", final.reviewers, final.criticals));
  if (run.startMain) L.push("", `[${w.compare}](${url(`compare/${run.startMain}...main`)})`);
  return { title, body: L.join("\n") };
}

// Writes the local copy and creates or edits the issue. Returns the issue URL (or null) and any problem.
export function publish(root, run, opts) {
  const w = textOf(run.lang).report;
  const local = buildReport(run, { ...opts, publicRepo: false });
  const dir = path.join(root, ".pmaster", "auto", dateOf(run.startedAt));
  mkdirSync(dir, { recursive: true });
  // intent 6: .pmaster/auto/<date>/report.md (a second run on the same day gets report-<id>.md beside it).
  const name = existsSync(path.join(dir, "report.md")) && !readFileSync(path.join(dir, "report.md"), "utf8").includes(run.id) ? `report-${run.id}.md` : "report.md";
  writeFileSync(path.join(dir, name), `${local.body}\n\n<!-- run ${run.id} -->\n`);
  if (run.unread) return { url: run.issue }; // which issue is the run's comes from a run.json nobody could check
  const shared = buildReport(run, opts);
  let body = shared.body.length > ISSUE_LIMIT ? `${shared.body.slice(0, ISSUE_LIMIT)}\n\n${w.cut}` : shared.body;
  const secret = secretProblem(body, {});
  if (secret) body = `# ${shared.title}\n\n${w.secret(secret)}`;
  const file = path.join(dir, `issue-${run.id}.md`);
  writeFileSync(file, body);
  if (!run.issueNumber) {
    const r = gh(opts.origin ?? root, ["issue", "create", "--title", shared.title, "--body-file", file]);
    if (!r.ok) return { url: null, problem: r.err };
    run.issue = r.out.split("\n").pop();
    run.issueNumber = Number(run.issue.match(/\/issues\/(\d+)/)?.[1]);
    return { url: run.issue };
  }
  const r = gh(opts.origin ?? root, ["issue", "edit", String(run.issueNumber), "--title", shared.title, "--body-file", file]);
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
    w.summary(run.id, run.status === "done" ? (n("held") + n("skipped") || run.final?.failed ? w.unfinished : w.complete) : run.status),
    w.summaryCounts(n("merged"), n("held"), n("skipped"), run.endedAt && duration(run.startedAt, run.endedAt, run.lang ?? lang)),
    ...(whyEnded(run) ? [whyEnded(run)] : []),
    run.issue ? w.link(run.issue) : w.noLink,
  ].join("\n");
}
