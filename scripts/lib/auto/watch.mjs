// `scripts/pmx-auto watch [--follow]`: the run's progress in plain words, one line per step, for the window that
// started it (user decision 2026-12-14: the person sees the run as it goes; the work itself stays in the runner so
// closing the window does not stop it). The skill streams `--follow` with the Monitor tool.
import path from "node:path";
import { paths, pidAlive, readJson, readLines } from "./state.mjs";

const hm = (iso) => new Date(iso).toTimeString().slice(0, 5);
const short = (sha) => String(sha ?? "").slice(0, 7);

export function formatEvent(e, titles = {}) {
  const t = e.task ? `${e.task}${titles[e.task] ? ` ${titles[e.task]}` : ""}` : "";
  const at = e.at ? `${hm(e.at)} ` : "";
  const line = (s) => `${at}${s}`;
  switch (e.event) {
    case "start": return line(`자율 작업 시작: 작업 ${e.tasks}개`);
    case "resume": return line(`자율 작업 이어서: 작업 ${e.tasks}개`);
    case "step": {
      const words = { leader: "리더가 기획·구현 중", checks: "고정 검사기로 확인 중", ci: "PR에 올리고 CI 기다리는 중", merge: "머지하는 중" };
      return line(`${t}: ${words[e.step] ?? (String(e.step).startsWith("review round") ? `검토자 검토 중 (${e.step.replace("review round ", "")}회차)` : e.step)}`);
    }
    case "leader-tool": return line(`${t}: ${e.tool === "Bash" ? "실행" : e.tool === "Edit" || e.tool === "Write" ? "수정" : e.tool} ${e.what}`);
    case "checks": return line(`${t}: 고정 검사 실패 (verify ${e.verify}, audit ${e.audit}) → 리더가 고침`);
    case "pr": return line(`${t}: PR #${e.pr} ${e.url}`);
    case "ci": return line(`${t}: CI ${e.state} → 리더가 원인을 고침`);
    case "reviews": {
      const ok = e.answers.filter((a) => a.ok);
      const crit = ok.reduce((n, a) => n + a.critical, 0);
      return line(`${t}: 검토 ${e.round}회차 ${ok.length}/${e.answers.length}명 답함, 치명적 ${crit}건, 그 밖 ${ok.reduce((n, a) => n + a.other, 0)}건`);
    }
    case "gate": return line(`${t}: ${e.reasons.length ? `머지 조건 미달 → ${e.reasons.slice(0, 2).join("; ")}` : "머지 조건 모두 통과"}`);
    case "merged": return line(`${t}: ✓ 머지 (PR #${e.pr}, ${short(e.head)})`);
    case "merge-refused": return line(`${t}: 머지 거부 (${e.err})`);
    case "main-ci": return line(`main CI ${e.state === "success" ? "✓ 통과" : `✗ ${e.state}`}`);
    case "held": return line(`${t}: ✗ 보류 (${e.reason})`);
    case "task-added": return line(`작업 추가: ${e.id}`);
    case "limit-wait": return line(`${t}: 사용 한도. ${hm(e.until)}까지 기다렸다 이어 갑니다`);
    case "final-check": return line(`최종 점검: 전체 검사 ${e.verify}, 검토자 ${e.reviewers}명, 치명적 ${e.criticals}건`);
    case "stop": return line(`■ 멈춤: ${e.reason}`);
    case "error": return line(`✗ 오류: ${e.message}`);
    default: return null; // report problems, cleanup and denials stay in the log
  }
}

export function lines(dir, run, from = 0) {
  const log = path.join(paths(dir).runDir(run.id), "log.jsonl");
  const titles = Object.fromEntries((run.tasks ?? []).map((t) => [t.id, t.title]));
  const all = readLines(log);
  return { next: all.length, out: all.slice(from).map((e) => formatEvent(e, titles)).filter(Boolean) };
}

const running = (dir) => {
  const run = readJson(paths(dir).run);
  return run && run.status === "running" && pidAlive(run.pid);
};

// Prints the lines so far, then (follow) new ones every 3 s until the run ends; the last line says how it ended.
export async function watch(dir, { follow = false, write = (s) => console.log(s), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let run = readJson(paths(dir).run);
  if (!run) return write("자율 작업 기록이 없습니다."), 1;
  let seen = 0;
  for (;;) {
    run = readJson(paths(dir).run) ?? run;
    const r = lines(dir, run, seen);
    seen = r.next;
    for (const l of r.out) write(l);
    if (!follow || !running(dir)) break;
    await sleep(3000);
  }
  run = readJson(paths(dir).run) ?? run;
  if (!running(dir)) write(`— 끝: ${run.status}${run.issue ? ` · 보고서 ${run.issue}` : ""}`);
  return 0;
}
