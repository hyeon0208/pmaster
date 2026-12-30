// `scripts/pmx-auto watch [--follow]`: the run's progress in plain words, one line per step, for the window that
// started it (user decision 2026-12-14: the person sees the run as it goes; the work itself stays in the runner so
// closing the window does not stop it). The skill streams `--follow` with the Monitor tool, which ends after 30 minutes
// at most, so it also runs `--wait` in the background: silent until the run ends, then the summary (auto-finish-notice).
import path from "node:path";
import { summary } from "./report.mjs";
import { waitingText } from "./queue.mjs";
import { paths, pendingStart, readJson, readLines, runAlive } from "./state.mjs";
import { textOf } from "./text.mjs";

const hm = (iso) => new Date(iso).toTimeString().slice(0, 5);
const short = (sha) => String(sha ?? "").slice(0, 7);

export function formatEvent(e, titles = {}, lang = undefined) {
  const w = textOf(lang).watch;
  // The findings of who answered ("0 critical" from nobody reads as passed), and why the others (kinds) did not.
  const found = (ok, critical, other) => (ok ? w.found(critical, other) : "");
  const lost = (kinds, next) => (kinds.some(Boolean) ? w.unanswered(kinds.length, [...new Set(kinds.filter(Boolean).map((k) => w.noAnswer[k]))].join(", "), next) : "");
  const t = e.task ? `${e.task}${titles[e.task] ? ` ${titles[e.task]}` : ""}` : "";
  const at = e.at ? `${hm(e.at)} ` : "";
  const line = (s) => `${at}${s}`;
  switch (e.event) {
    case "start": return line(w.start(e.tasks));
    case "resume": return line(w.resume(e.tasks));
    case "step": {
      const words = { leader: w.leader, checks: w.checks, push: w.push, ci: w.ci, "merge turn": w.mergeTurn, merge: w.merge };
      return line(`${t}: ${words[e.step] ?? (String(e.step).startsWith("review round") ? w.round(e.step.replace("review round ", "")) : e.step)}`);
    }
    case "leader-tool": return line(`${t}: ${e.tool === "Bash" ? w.ran : e.tool === "Edit" || e.tool === "Write" ? w.edited : e.tool} ${e.what}`);
    case "deps-cut": return line(`${t && `${t}: `}${w.depsCut(e.folders.join(", "))}`);
    case "checks": return line(`${t}: ${w.checksFailed(e.verify, e.audit)}`);
    case "pr": return line(`${t}: PR #${e.pr} ${e.url}`);
    case "ci": return line(`${t}: ${w.ciFailed(e.state)}`);
    case "reviews": {
      const ok = e.answers.filter((a) => a.ok);
      const crit = e.answers.reduce((n, a) => n + a.critical, 0); // one of an answer that does not count holds the merge back too
      const next = e.retrying ? w.reviewAgain : e.again ? w.noMerge : null;
      return line(`${t}: ${w.reviews(e.round, ok.length, e.answers.length, e.again)}${found(ok.length || crit, crit, ok.reduce((n, a) => n + a.other, 0))}${lost(e.answers.filter((a) => !a.ok).map((a) => a.noAnswer), next)}`);
    }
    case "gate": return line(`${t}: ${e.reasons.length ? w.gateMissed(e.reasons.slice(0, 2).join("; ")) : w.gatePassed}`);
    case "merged": return line(`${t}: ${w.merged(e.pr, short(e.head))}`);
    case "merged-early": return line(`${t}: ${w.mergedEarly(e.pr, short(e.head))}`);
    case "merge-refused": return line(`${t}: ${w.mergeRefused(e.err)}`);
    case "main-ci": return line(w.mainCi(e.state));
    case "held": return line(`${t}: ${w.held(e.reason)}`);
    case "task-added": return line(w.taskAdded(e.id));
    case "rest": return line(`${t}: ${w.rest[e.trouble](hm(e.until))}`);
    case "limit-wait": return line(`${t}: ${w.limit(hm(e.until))}`);
    case "final-check": return line(`${w.final(e.verify, e.reviewers, e.audit)}${found(e.reviewers || e.criticals, e.criticals)}${lost(e.noAnswer ?? [])}`);
    case "stop": return line(w.stop(e.reason));
    case "error": return line(w.error(e.message));
    default: return null; // report problems, cleanup and denials stay in the log
  }
}

export function lines(dir, run, from = 0, lang = undefined) {
  const log = path.join(paths(dir).runDir(run.id), "log.jsonl");
  const titles = Object.fromEntries((run.tasks ?? []).map((t) => [t.id, t.title]));
  const all = readLines(log);
  return { next: all.length, out: all.slice(from).map((e) => formatEvent(e, titles, run.lang ?? lang)).filter(Boolean) };
}

// Prints the lines so far, then (follow) new ones every 3 s until the run ends; the last line says how it ended.
// wait: no lines, only the summary at the end.
// lang: the project's setting, for a run without a language of its own.
// It stays with the run it began with: the work that waited behind it may take over run.json before this looks again.
export async function watch(dir, { follow = false, wait = false, lang = undefined, write = (s) => console.log(s), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let run = readJson(paths(dir).run);
  if (!run && !pendingStart(dir, run)) return write(textOf(lang).hook.noRun), 1;
  let seen = 0;
  let own = null; // the run's id, known once its runner has taken run.json
  const show = () => {
    if (wait) return;
    const r = lines(dir, run, seen, lang);
    seen = r.next;
    for (const l of r.out) write(l);
  };
  for (;;) {
    const now = readJson(paths(dir).run) ?? run;
    if (own && now.id !== own) {
      run = readJson(path.join(paths(dir).runDir(own), "run.json")) ?? run;
      show(); // what it still wrote after the last look
      break;
    }
    run = now;
    const start = own ? null : pendingStart(dir, run);
    if (!start) own = run.id;
    if (start?.failed) return write(`— ${textOf(lang).notify.startFailed}${start.error ? `: ${start.error}` : ""}`), 1;
    if (!start) show();
    if (!(follow || wait) || !(start || runAlive(dir, run))) break;
    await sleep(3000);
  }
  if (!run || (run.status === "running" && runAlive(dir, run))) return 0;
  const t = textOf(run.lang ?? lang);
  if (run.status === "running") write(`— ${t.hook.status(run.id, t.hook.cutOff, false)}`);
  else write(wait ? summary(run, lang) : t.watch.end(run.status, run.issue));
  const now = readJson(paths(dir).run);
  const more = [now?.id !== run.id || pendingStart(dir, now)?.failed === false ? t.watch.next : "", waitingText(dir, run.lang ?? lang)].filter(Boolean);
  if (more.length) write(more.join("\n"));
  return 0;
}
