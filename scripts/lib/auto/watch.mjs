// `scripts/pmx-auto watch [--follow]`: the run's progress in plain words, one line per step, for the window that
// started it (user decision 2026-12-14: the person sees the run as it goes; the work itself stays in the runner so
// closing the window does not stop it). The skill streams `--follow` with the Monitor tool.
import path from "node:path";
import { paths, pidAlive, readJson, readLines } from "./state.mjs";
import { textOf } from "./text.mjs";

const hm = (iso) => new Date(iso).toTimeString().slice(0, 5);
const short = (sha) => String(sha ?? "").slice(0, 7);

export function formatEvent(e, titles = {}, lang = undefined) {
  const w = textOf(lang).watch;
  const t = e.task ? `${e.task}${titles[e.task] ? ` ${titles[e.task]}` : ""}` : "";
  const at = e.at ? `${hm(e.at)} ` : "";
  const line = (s) => `${at}${s}`;
  switch (e.event) {
    case "start": return line(w.start(e.tasks));
    case "resume": return line(w.resume(e.tasks));
    case "step": {
      const words = { leader: w.leader, checks: w.checks, ci: w.ci, merge: w.merge };
      return line(`${t}: ${words[e.step] ?? (String(e.step).startsWith("review round") ? w.round(e.step.replace("review round ", "")) : e.step)}`);
    }
    case "leader-tool": return line(`${t}: ${e.tool === "Bash" ? w.ran : e.tool === "Edit" || e.tool === "Write" ? w.edited : e.tool} ${e.what}`);
    case "checks": return line(`${t}: ${w.checksFailed(e.verify, e.audit)}`);
    case "pr": return line(`${t}: PR #${e.pr} ${e.url}`);
    case "ci": return line(`${t}: ${w.ciFailed(e.state)}`);
    case "reviews": {
      const ok = e.answers.filter((a) => a.ok);
      const crit = ok.reduce((n, a) => n + a.critical, 0);
      return line(`${t}: ${w.reviews(e.round, ok.length, e.answers.length, crit, ok.reduce((n, a) => n + a.other, 0))}`);
    }
    case "gate": return line(`${t}: ${e.reasons.length ? w.gateMissed(e.reasons.slice(0, 2).join("; ")) : w.gatePassed}`);
    case "merged": return line(`${t}: ${w.merged(e.pr, short(e.head))}`);
    case "merge-refused": return line(`${t}: ${w.mergeRefused(e.err)}`);
    case "main-ci": return line(w.mainCi(e.state));
    case "held": return line(`${t}: ${w.held(e.reason)}`);
    case "task-added": return line(w.taskAdded(e.id));
    case "limit-wait": return line(`${t}: ${w.limit(hm(e.until))}`);
    case "final-check": return line(w.final(e.verify, e.reviewers, e.criticals));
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

const running = (dir) => {
  const run = readJson(paths(dir).run);
  return run && run.status === "running" && pidAlive(run.pid);
};

// Prints the lines so far, then (follow) new ones every 3 s until the run ends; the last line says how it ended.
// lang: the project's setting, for a run without a language of its own.
export async function watch(dir, { follow = false, lang = undefined, write = (s) => console.log(s), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let run = readJson(paths(dir).run);
  if (!run) return write(textOf(lang).hook.noRun), 1;
  let seen = 0;
  for (;;) {
    run = readJson(paths(dir).run) ?? run;
    const r = lines(dir, run, seen, lang);
    seen = r.next;
    for (const l of r.out) write(l);
    if (!follow || !running(dir)) break;
    await sleep(3000);
  }
  run = readJson(paths(dir).run) ?? run;
  if (!running(dir)) write(textOf(run.lang ?? lang).watch.end(run.status, run.issue));
  return 0;
}
