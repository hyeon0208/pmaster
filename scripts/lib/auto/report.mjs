// The morning report (intent 6): one GitHub issue made at the start and edited after every task, a copy in
// <project>/.pmaster/auto/<date>/report.md, and a short summary for the Claude window. Plain words, problems first:
// failed -> not verified -> passed. Unfixed security details of a public repository stay in the local copy only.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { secretProblem } from "../cross-review.mjs";

const ISSUE_LIMIT = 60_000;
const gh = (cwd, args, input) => {
  const r = spawnSync("gh", args, { cwd, input, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
};

const pad = (n) => String(n).padStart(2, "0");
const hm = (iso) => (iso ? `${pad(new Date(iso).getHours())}:${pad(new Date(iso).getMinutes())}` : "?");
const dateOf = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export function duration(fromIso, toIso) {
  const m = Math.max(0, Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60_000));
  return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`;
}

const STATUS = { merged: "✓", held: "✗", working: "…", todo: "·", skipped: "–" };
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

// task fields used: id, title, why, status, pr, prUrl, mergeCommit, heldReason, files[{file, note, from, to}],
// decisions[{what, why}], findings[{severity, title, fixedIn?, kept?}], unverified[string], checks, attempts[string],
// blocks[{tool, path, reason}] (refused tool calls), leaderBlocked (the leader's BLOCKED: reason)
export function buildReport(run, { repo, now = new Date().toISOString(), publicRepo = false, final = null } = {}) {
  const url = (p) => `https://github.com/${repo}/${p}`;
  const tasks = run.tasks ?? [];
  const merged = tasks.filter((t) => t.status === "merged");
  const held = tasks.filter((t) => t.status === "held");
  const skipped = tasks.filter((t) => t.status === "skipped");
  const unverified = tasks.flatMap((t) => (t.unverified ?? []).map((u) => ({ t, u })));
  const finished = ["done", "stopped", "failed"].includes(run.status);
  const failCount = held.length + skipped.length + (final?.failed ? 1 : 0);
  const title = `자율 작업 보고서 ${dateOf(run.startedAt)}: ${merged.length}개 완료${failCount ? `, ${failCount}개 실패` : ""}${finished ? "" : " (진행 중)"}`;
  const L = [];
  L.push(`# ${title}`, "");
  L.push(`완료 ${merged.length} · 실패 ${failCount} · 확인 못 함 ${unverified.length}        ${duration(run.startedAt, run.endedAt ?? now)} (${hm(run.startedAt)}~${run.endedAt ? hm(run.endedAt) : "진행 중"})`, "");
  L.push(`상태: ${run.status === "done" ? (held.length || skipped.length ? `미완성: ${held.length + skipped.length}개 보류` : final?.failed ? "미완성: 최종 점검 실패" : "완성") : run.status === "running" ? "진행 중" : run.status === "stopped" ? `멈춤${run.stopReason ? ` (${run.stopReason})` : ""}` : `실패 (${run.error ?? ""})`}`, "");
  L.push("| 상태 | 작업 | 무엇이 생겼나 | PR | 코드 |", "|---|---|---|---|---|");
  const rest = tasks.filter((t) => !["held", "skipped"].includes(t.status));
  const order = [...held, ...skipped, ...rest.filter((t) => t.unverified?.length), ...rest.filter((t) => !t.unverified?.length)];
  for (const t of order) {
    const pr = t.pr ? `[#${t.pr}](${url(`pull/${t.pr}`)})` : "";
    const code = t.pr ? `[변경 ${t.files?.length ?? "?"}개 파일](${url(`pull/${t.pr}/files`)})` : "";
    const what = t.status === "merged" ? t.summary ?? t.title : t.status === "held" ? "완성 못 함" : t.status === "skipped" ? "앞 작업이 보류돼 건너뜀" : "아직";
    L.push(`| ${STATUS[t.status] ?? t.status} | ${cell(`${t.id} ${t.title}`)} | ${cell(what)} | ${pr} | ${code} |`);
  }
  L.push("", "## 문제", "");
  const problems = [];
  if (final?.failed) problems.push(["✗ 최종 점검 실패", [`무슨 일     ${final.failed}`, `지금 영향   작업들은 main에 머지돼 있습니다. 함께 검사했을 때 통과하지 못했습니다`, `다음 할 일  main에서 scripts/verify --all 을 돌려 실패한 검사를 확인하세요`]]);
  for (const t of held) {
    const rows = [`무슨 일     ${t.heldReason}`, `지금 영향   없음. main에 넣지 않았습니다${t.pr ? ` (초안 PR [#${t.pr}](${url(`pull/${t.pr}`)}))` : ""}`];
    if (t.blocks?.length) rows.push(`막힌 것     ${t.blocks.map((b) => cell(`${b.tool}${b.path ? ` ${b.path}` : ""}: ${b.reason}`)).join(" / ")}`);
    if (t.leaderBlocked) rows.push(`리더 설명   ${cell(t.leaderBlocked)}`);
    if (t.attempts?.length) rows.push(`해 본 것    ${t.attempts.map((a, i) => `${"①②③④⑤⑥⑦⑧⑨"[i] ?? i + 1} ${a}`).join(" ")}`);
    const open = (t.findings ?? []).filter((f) => f.severity === "critical" && !f.closed);
    for (const f of open) rows.push(`문제 코드   ${publicRepo && f.perspective === "security" ? "보안 문제: 자세한 내용은 내 컴퓨터 보고서에" : `${cell(f.title)}${f.file ? ` (${f.file}${f.line ? `:${f.line}` : ""})` : ""}`}`);
    rows.push(`다음 할 일  "/pmx-auto ${t.id} 다시"`);
    problems.push([`✗ ${t.id} ${t.title}: 머지하지 않음`, rows]);
  }
  for (const t of skipped) problems.push([`✗ ${t.id} ${t.title}: 건너뜀`, [`무슨 일     ${t.heldReason ?? "앞 작업이 보류됨"}`]]);
  for (const { t, u } of unverified) problems.push([`! 확인 못 함: ${t.id} ${t.title}`, [u]]);
  if (!publicRepo) for (const x of final?.secret ?? []) problems.push(["✗ 최종 점검 보안 문제 (내 컴퓨터에만)", [x]]);
  if (!problems.length) L.push(`문제 없음. 확인한 것: 작업마다 고정 검사기(verify, audit-run), CI, 검토자 ${run.tasks.length ? "3명 이상" : ""}${final ? ", 최종 점검" : ""}.`, "");
  for (const [h, rows] of problems) L.push(`### ${h}`, ...rows.map((r) => `- ${r}`), "");
  const minors = merged.flatMap((t) => (t.findings ?? []).filter((f) => f.severity !== "critical" && !f.fixedIn).map((f) => ({ t, f })));
  if (minors.length) {
    L.push("### 다음에 할 일 (머지를 막지 않은 지적)", "");
    for (const { t, f } of minors) L.push(`- ${t.id}: ${publicRepo && f.perspective === "security" ? "보안 관련 지적 (내 컴퓨터 보고서에)" : `${cell(f.title)}${f.file ? ` (${f.file})` : ""}`}`);
    L.push("");
  }
  const decisions = tasks.flatMap((t) => (t.decisions ?? []).map((d) => ({ t, d })));
  if (decisions.length) {
    L.push("## AI가 정한 것", "", "사람에게 묻지 않고 검토자 의견을 들어 정했습니다. 원하던 것과 다르면 이것부터 보세요.", "");
    for (const { t, d } of decisions) L.push(`- ${t.id}: ${cell(d.what)}${d.why ? ` (이유: ${cell(d.why)})` : ""}`);
    L.push("");
  }
  L.push("## 작업별 내역", "");
  for (const t of tasks.filter((x) => x.pr || x.status === "merged")) {
    L.push(`<details><summary>${STATUS[t.status] ?? ""} ${cell(t.id)} ${cell(t.title)}${t.pr ? ` (#${t.pr})` : ""}</summary>`, "");
    if (t.why) L.push(`- **왜:** ${t.why}`);
    if (t.summary) L.push(`- **달라진 것:** ${t.summary}`);
    if (t.files?.length) {
      L.push("- **바뀐 코드:**", "", "  | 파일 | 바뀐 줄 | 링크 |", "  |---|---|---|");
      const ref = t.mergeCommit ?? t.shas?.at(-1);
      for (const f of t.files.slice(0, 40)) L.push(`  | ${cell(f.file)} | +${f.added ?? 0} −${f.removed ?? 0} | ${ref ? `[보기](${url(`blob/${ref}/${f.file}`)}${f.from ? `#L${f.from}-L${f.to}` : ""})` : ""} |`);
      if (t.files.length > 40) L.push(`  | 외 ${t.files.length - 40}개 | | [전체](${url(`pull/${t.pr}/files`)}) |`);
      L.push("");
    }
    if (t.decisions?.length) L.push(`- **AI가 정한 것:** ${t.decisions.map((d) => `${cell(d.what)}${d.why ? ` (이유: ${cell(d.why)})` : ""}`).join("; ")}`);
    const crit = (t.findings ?? []).filter((f) => f.severity === "critical");
    if (crit.length) L.push(`- **검토에서 고침:** ${crit.map((f) => `[치명적] ${publicRepo && f.perspective === "security" && !f.closed ? "보안 문제 (내 컴퓨터 보고서에)" : cell(f.title)}${f.fixedIn ? ` → [고친 커밋](${url(`commit/${f.fixedIn}`)})` : f.closed ? " → 닫힘" : " → 열림"}`).join("; ")}`);
    L.push(`- **검사:** 고정 verify ${t.checks?.verify ?? "?"}, audit ${t.checks?.audit ?? "?"}, CI ${t.ci?.state ?? "?"}, 검토 ${t.round ?? 0}회차${t.reviewers ? ` (검토자 ${t.reviewers}명)` : ""}`);
    if (t.status === "merged") L.push(`- **직접 확인:** main을 받아 앱을 실행하고 "${cell(t.title)}"를 써 보세요`, `- **되돌리기:** PR 화면의 Revert 버튼 (정확히 거꾸로 되돌리는 PR은 사람이 합칠 수 있습니다)`);
    L.push("", "</details>", "");
  }
  L.push("## 최종 점검", "");
  if (!final) L.push(finished ? "하지 않음 (작업이 끝나기 전에 멈춤)" : "아직");
  else L.push(`${final.verify === "VERIFIED" ? "✓" : "✗"} 전체 검사 (${final.verify}) · ${final.ci === "success" ? "✓" : "✗"} CI · ${final.failed ? "✗" : "✓"} 함께 동작 확인 (검토자 ${final.reviewers}명, 치명적 문제 ${final.criticals}건)`);
  if (run.startMain) L.push("", `[전체 코드 변경 한 번에 보기](${url(`compare/${run.startMain}...main`)})`);
  return { title, body: L.join("\n") };
}

// Writes the local copy and creates or edits the issue. Returns the issue URL (or null) and any problem.
export function publish(root, run, opts) {
  const local = buildReport(run, { ...opts, publicRepo: false });
  const dir = path.join(root, ".pmaster", "auto", dateOf(run.startedAt));
  mkdirSync(dir, { recursive: true });
  // intent 6: .pmaster/auto/<date>/report.md (a second run on the same day gets report-<id>.md beside it).
  const name = existsSync(path.join(dir, "report.md")) && !readFileSync(path.join(dir, "report.md"), "utf8").includes(run.id) ? `report-${run.id}.md` : "report.md";
  writeFileSync(path.join(dir, name), `${local.body}\n\n<!-- run ${run.id} -->\n`);
  const shared = buildReport(run, opts);
  let body = shared.body.length > ISSUE_LIMIT ? `${shared.body.slice(0, ISSUE_LIMIT)}\n\n(길어서 잘랐습니다. 전체는 내 컴퓨터 보고서에)` : shared.body;
  const secret = secretProblem(body, {});
  if (secret) body = `# ${shared.title}\n\n보고서에 비밀값으로 보이는 것이 있어 올리지 않았습니다 (${secret}). 내 컴퓨터 보고서를 보세요.`;
  const file = path.join(dir, `issue-${run.id}.md`);
  writeFileSync(file, body);
  if (!run.issueNumber) {
    const r = gh(root, ["issue", "create", "--title", shared.title, "--body-file", file]);
    if (!r.ok) return { url: null, problem: r.err };
    run.issue = r.out.split("\n").pop();
    run.issueNumber = Number(run.issue.match(/\/issues\/(\d+)/)?.[1]);
    return { url: run.issue };
  }
  const r = gh(root, ["issue", "edit", String(run.issueNumber), "--title", shared.title, "--body-file", file]);
  return { url: run.issue, problem: r.ok ? null : r.err };
}

// Short summary for the Claude window (shown by the hook at the next prompt or session start).
export function summary(run) {
  const tasks = run.tasks ?? [];
  const n = (s) => tasks.filter((t) => t.status === s).length;
  return [
    `자율 작업 ${run.id}: ${run.status === "done" ? (n("held") + n("skipped") || run.final?.failed ? "미완성" : "완성") : run.status}`,
    `완료 ${n("merged")} · 보류 ${n("held")} · 건너뜀 ${n("skipped")}${run.endedAt ? ` · ${duration(run.startedAt, run.endedAt)}` : ""}`,
    run.issue ? `보고서: ${run.issue}` : "보고서를 GitHub에 올리지 못했습니다. 내 컴퓨터의 .pmaster/auto/ 에 있습니다.",
  ].join("\n");
}
