// /pmx-status and resume (resume-and-list): the task list and the stage of the active task, computed from the records
// (TASKS.md, the feature's progress.md, the red record, verify's evidence, git), never guessed by a model. Read only:
// nothing here writes a file (git runs with --no-optional-locks so it does not even refresh the index).
// Used by scripts/pmx-status, stage-line.mjs (every prompt, /pmx-status, "이어서 해줘") and skills-hook.mjs (session start).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { paths, pidAlive, readJson, stateDir } from "./auto/state.mjs";
import { featureState } from "./task-state.mjs";
import { priorRuns } from "./verify/evidence.mjs";
import { redFile } from "./verify/red.mjs";

const read = (f) => {
  try {
    return readFileSync(f, "utf8");
  } catch {
    return null;
  }
};
const LINE = /^\s*- \[([ xX])\] (?:(T-\d+)\s+)?(.*)$/;
// Text from the records goes into the model's context: one line, no control characters, cut short.
export const clip = (s, n = 120) => {
  const t = String(s ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

function title(rest) {
  const head = rest.split(/\s+->\s+/)[0].replace(/^(\[[^\]]*\]\s*)+/, "");
  return clip(head.split(/:\s/)[0], 40);
}

// The task lines of TASKS.md by section, with title, tags, depends and feature. null without TASKS.md.
export function parseTasks(root) {
  const text = read(path.join(root, "TASKS.md"));
  return text === null ? null : parseTasksText(text);
}

export function parseTasksText(text) {
  const out = { planned: [], inProgress: [], completed: [] };
  const key = { Planned: "planned", "In Progress": "inProgress", Completed: "completed" };
  let section = null;
  let fence = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("```")) fence = !fence;
    if (fence) continue;
    const h = line.match(/^##\s+(.*)/);
    if (h) section = key[h[1].trim()] ?? null;
    const m = section && line.match(LINE);
    if (!m) continue;
    const rest = m[3];
    out[section].push({
      id: m[2] ?? null,
      done: m[1] !== " ",
      title: title(rest),
      tags: [...(rest.match(/^(\[[^\]]*\]\s*)+/)?.[0] ?? "").matchAll(/\[([^\]]*)\]/g)].map((t) => t[1].toLowerCase()),
      depends: (rest.match(/->\s*depends:\s*([^>]*?)\s*(?:->|$)/)?.[1] ?? "").match(/T-\d+/g) ?? [],
      feature: rest.match(/->\s*feature:\s*([a-z0-9][a-z0-9-]*)/)?.[1] ?? null,
    });
  }
  return out;
}

// Raw stdout (porcelain lines start with a space that must stay) or null; gitOut trims it.
const gitRaw = (root, args, encoding = "utf8") => {
  const r = spawnSync("git", ["--no-optional-locks", ...args], { cwd: root, encoding, maxBuffer: 256 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};
const gitOut = (root, args) => gitRaw(root, args)?.trim() ?? null;
function config(root) {
  try {
    return JSON.parse(read(path.join(root, "workflow.config.json")) ?? "{}");
  } catch {
    return {};
  }
}
const baseOf = (cfg) => cfg.git?.mergeInto ?? "main";

// --- stage ---

const LABEL = { plan: "기획", design: "디자인", red: "테스트 먼저", build: "구현", stopped: "멈춤", review: "검토·판정", judge: "검토·판정", land: "반영" };
// Where pmx-run picks the work up again, for the model.
const STEP = {
  plan: "pmx-run section 2 Feature step 1 (pmx-plan): finish what the plan lacks, then the one-page approval",
  design: "pmx-run section 2 Feature step 2 (design-sync): show the design page and get it approved",
  red: "pmx-run section 2 Feature step 3 (pmx-tdd): write the failing tests for the approved criteria and commit them first",
  build: "pmx-run section 2 Feature step 4 and section 3 (pmx-tdd red-green steps): implement until scripts/verify says VERIFIED",
  stopped: "pmx-run section 3: the same-failure limit was hit; write premises and attempts in progress.md and ask a person, do not retry",
  review: "pmx-run section 2 Every type (pmx-review, code stage), then verify again",
  judge: "pmx-run sections 4 and 5: move the task to Completed, docs, then the judge agent (record the judge line)",
  land: "pmx-run sections 6 and 7: self-correct, then scripts/land",
};

const progressOf = (root, slug) => (slug ? read(path.join(root, "product", "features", slug, "progress.md")) ?? "" : "");
const itemsOf = (root, slug) => {
  try {
    return JSON.parse(read(path.join(root, "product", "features", slug, "acceptance.json")) ?? "null")?.items?.length ?? 0;
  } catch {
    return 0;
  }
};
// Record lines count only as dated list lines of their own ("- 2026-12-16 review: code …"): a decision line that
// quotes a format ("… the `review: code` line …") is not a record.
const DATED = String.raw`^[ \t]*-[ \t]*\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2})?[ \t]+`;
const rec = (body, flags = "m") => new RegExp(`${DATED}${body}`, flags);
const APPROVED = rec(String.raw`approved: (?:intent and acceptance|acceptance \(bug)\b`, "gm");
const APPROVAL_LINES = rec(String.raw`(?:approved|approval|reviewers):`, "gm");
const DESIGN_DONE = rec(String.raw`(?:approv(?:al|ed): design\b|design: )`);
const REVIEWED = rec(String.raw`review: code\b`);
const STOP_LINE = rec(String.raw`stop-hook: allowed stop\b`, "gm");

// The lines of this task. pmx-run 1 writes "- <date> task: <id>" when the task starts; its lines run from the last one.
// Older records have no such line: then the stage rules read from the last approval line, and the approvals given to the
// model come only from a progress.md with a single approval (else from that cut, which may drop a reviewers line, so
// the model asks again rather than skips a question).
function region(progress, id) {
  const marks = id ? [...progress.matchAll(rec(`task: ${id}\\b`, "gm"))] : [];
  if (marks.length) return { text: progress.slice(marks.at(-1).index), marked: true, single: false };
  const approvals = [...progress.matchAll(APPROVED)];
  const cut = approvals.at(-1);
  return { text: cut ? progress.slice(cut.index) : progress, marked: false, single: approvals.length <= 1 };
}
const lines = (text, re) => [...text.matchAll(re)].map((m) => {
  const end = text.indexOf("\n", m.index);
  return clip(text.slice(m.index, end < 0 ? undefined : end).replace(/^\s*-\s*/, ""));
});

// The content of the whole repository's working tree (tracked and untracked files, not ignored ones), apart from the
// feature's progress.md (where the judge line itself goes): a hash of every path with its blob id. It is the same
// before and after committing exactly that content, and covers files outside a --root sub-project too.
export function contentKey(root, slug) {
  const top = gitOut(root, ["rev-parse", "--show-toplevel"]);
  if (!top) return null;
  const own = `${gitOut(root, ["rev-parse", "--show-prefix"]) ?? ""}product/features/${slug}/progress.md`;
  const list = gitRaw(top, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
  if (list === null) return null;
  const files = [...new Set(list.split("\0").filter(Boolean))].filter((f) => {
    if (f === own) return false;
    try {
      return statSync(path.join(top, f)).isFile(); // deleted files and submodule folders have no blob here
    } catch {
      return false;
    }
  }).sort();
  const r = spawnSync("git", ["--no-optional-locks", "hash-object", "--stdin-paths"], { cwd: top, input: files.join("\n"), encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) return null;
  const blobs = r.stdout.trim().split("\n");
  const h = createHash("sha256");
  files.forEach((f, n) => h.update(`${f}\0${blobs[n] ?? ""}\n`));
  return h.digest("hex").slice(0, 12);
}
// What pmx-run 5 records after the judge: "content:<12 hex>" (contentKey), whether the judge saw a commit or a working
// tree (git.autoCommit false).
export function judgeKey(root, slug) {
  const key = contentKey(root, slug);
  return key ? `content:${key}` : null;
}
// Uncommitted changes in the whole repository, apart from the feature's progress.md.
function dirty(root, slug) {
  const top = gitOut(root, ["rev-parse", "--show-toplevel"]);
  const own = `${gitOut(root, ["rev-parse", "--show-prefix"]) ?? ""}product/features/${slug}/progress.md`;
  return top ? uncommitted(top).some((f) => f !== own) : true;
}

// The judge line pmx-run 5 writes: "- <date> judge: VERIFIED (content:<key>)". Only the last verdict counts, and only
// VERIFIED on the content that is there now. A line with a commit instead of a content key counts for a clean tree when
// the commit is HEAD, or an ancestor of HEAD with nothing but the feature's progress.md changed since.
const JUDGE = rec(String.raw`judge: (VERIFIED|NOT VERIFIED|INCONCLUSIVE)(?: \((?:content:([0-9a-f]{12})|([0-9a-f]{7,40}))\))?`, "gm");
function judged(root, slug, progress, head) {
  const last = [...progress.matchAll(JUDGE)].at(-1);
  if (!last || last[1] !== "VERIFIED") return false;
  if (last[2]) return contentKey(root, slug) === last[2];
  if (!last[3] || !head || dirty(root, slug)) return false;
  if (head.startsWith(last[3])) return true;
  if (gitOut(root, ["merge-base", "--is-ancestor", last[3], "HEAD"]) === null) return false;
  // Paths of the whole repository (a --root sub-project's own prefix is added), so a change outside it also counts.
  const changed = gitOut(root, ["diff", "--name-only", last[3], "HEAD"]);
  const own = `${gitOut(root, ["rev-parse", "--show-prefix"]) ?? ""}product/features/${slug}/progress.md`;
  return changed !== null && changed.split("\n").filter(Boolean).every((f) => f === own);
}

// The base to compare with: origin/<base> first (the local base branch may be behind it), else the local one.
function baseRef(root) {
  const base = baseOf(config(root));
  return [`origin/${base}`, base].find((r) => gitOut(root, ["rev-parse", "--verify", "--quiet", r]) !== null) ?? null;
}
const ids = (text) => {
  try {
    return (JSON.parse(text ?? "null")?.items ?? []).map((i) => i.id);
  } catch {
    return [];
  }
};

// Red for this task: the criteria new against the base (a bug added to a landed feature has only its new items) have a
// failing run in the red record, or a commit on this branch changed acceptance.json (the criteria-and-failing-test
// commit). No new criteria (a feature already on the base): nothing to make red.
function hasRed(root, slug) {
  const rel = `product/features/${slug}/acceptance.json`;
  const ref = baseRef(root);
  const onBase = new Set(ref ? ids(gitOut(root, ["show", `${ref}:./${rel}`])) : []);
  const fresh = ids(read(path.join(root, rel))).filter((id) => !onBase.has(id));
  if (!fresh.length) return true;
  try {
    const items = JSON.parse(read(redFile(root)) ?? "{}").items ?? {};
    if (fresh.some((id) => `${slug}/${id}` in items)) return true;
  } catch {}
  return !!gitOut(root, ["log", "--format=%H", ref ? `${ref}..HEAD` : "HEAD", "--", rel]);
}

// The stage of one task: { key, label, detail, next (Korean, for the person), step (for the model), approvals }.
export function taskStage(root, task, { completed = false, head = null } = {}) {
  const slug = task.feature;
  const progress = progressOf(root, slug);
  const own = region(progress, task.id);
  const mine = own.text;
  const given = (own.marked ? lines(mine, APPROVAL_LINES) : own.single ? lines(progress, APPROVAL_LINES) : lines(mine, APPROVAL_LINES)).slice(-10);
  // In the plan stage an unmarked record's approvals belong to an earlier task (this one has none yet).
  const done = (key, detail, next) => ({ key, label: LABEL[key], detail, next, step: STEP[key], approvals: key === "plan" && !own.marked ? [] : given });
  if (completed) {
    return slug && judged(root, slug, mine, head)
      ? done("land", "", "반영 (scripts/land)")
      : done("judge", "", "판정 (judge 에이전트) → 반영");
  }
  let kind = "feature";
  if (slug) {
    const fs = featureState(root, slug);
    kind = fs.kind;
    if (fs.missing.length || !existsSync(path.join(root, "product", "features", slug, "acceptance.json")))
      return done("plan", "", "기획 마치고 승인 받기 (pmx-plan)");
    const screen = existsSync(path.join(root, "frontend", "design", slug)) || task.tags.some((t) => t === "frontend" || t === "design");
    const designDone = DESIGN_DONE.test(mine);
    if (kind !== "bug" && config(root).design !== "none" && screen && !designDone) return done("design", "", "디자인 보여 주고 승인 받기 (design-sync)");
    if (!hasRed(root, slug)) return done("red", "", "실패하는 테스트 먼저 쓰고 커밋 (pmx-tdd)");
  }
  // Runs of this branch only: the feature's evidence may still hold a finished task's VERIFIED run.
  const branch = gitOut(root, ["branch", "--show-current"]);
  const last = priorRuns(root, slug ?? "_run").filter((r) => !branch || r.branch === branch).at(-1);
  // The Stop hook's escape line ("YYYY-MM-DD HH:MM stop-hook: allowed stop", UTC) written after the last run.
  const stopAt = [...mine.matchAll(STOP_LINE)].at(-1);
  const stopLine = stopAt ? /\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.exec(stopAt[0])?.[0].replace("T", " ") : null;
  const lastAt = last?.startedAt ? last.startedAt.slice(0, 16).replace("T", " ") : "";
  if (last?.verdict !== "VERIFIED" && ((last?.sameFailure ?? []).length || (last && stopLine && stopLine >= lastAt))) {
    const sig = clip((last?.sameFailure ?? [])[0]?.signature ?? "", 60);
    return done("stopped", sig ? `같은 실패: ${sig}` : "Stop hook이 멈춤을 허락함", "사람에게 물을 것 (전제와 시도를 progress.md에 적고 멈춤)");
  }
  if (last?.verdict !== "VERIFIED") {
    const total = slug ? itemsOf(root, slug) : 0;
    if (!last || !slug || !total) return done("build", last ? "" : "통과 수 모름", "scripts/verify가 VERIFIED가 될 때까지 구현 → 검토 → 판정");
    const passed = (last.acceptance ?? []).filter((a) => a.feature === slug && a.status === "pass").length;
    return done("build", `수용 기준 ${total}개 중 ${passed}개 통과`, `남은 기준 ${total - passed}개 통과 → 검토 → 판정`);
  }
  if (!REVIEWED.test(mine)) return done("review", "verify 통과", "코드 검토 (pmx-review) → 판정");
  return done("judge", "verify 통과, 검토 끝", "완료로 옮기고 판정 (judge 에이전트) → 반영");
}

// The task to report on: the first In Progress task; else (unless light) a Completed task named by the branch whose
// work is not on the base yet (it waits for the judge or for landing).
// The same rule as task-state.mjs: the first In Progress line with a task id.
export function activeTask(root, { light = false, tasks = parseTasks(root) } = {}) {
  if (!tasks) return null;
  const now = tasks.inProgress.find((t) => t.id);
  if (now) return { task: now, completed: false };
  if (light) return null;
  const branch = gitOut(root, ["branch", "--show-current"]);
  const id = branch?.match(/\bT-\d+\b/)?.[0];
  const task = id && tasks.completed.find((t) => t.id === id);
  if (!task) return id ? null : elsewhere(root, tasks);
  // Pull requests are squash-merged, so the branch stays ahead of the base after landing; the base's own TASKS.md
  // listing the task as completed means it landed.
  const ref = baseRef(root);
  if (!ref) return null;
  const landed = gitOut(root, ["show", `${ref}:./TASKS.md`]);
  if (landed !== null && parseTasksText(landed).completed.some((t) => t.id === id)) return null;
  const ahead = Number(gitOut(root, ["rev-list", "--count", `${ref}..HEAD`]) ?? 0);
  const dirty = (gitOut(root, ["status", "--porcelain"]) ?? "") !== "";
  return ahead > 0 || dirty ? { task, completed: true } : null;
}

// Not on a task branch (main after a restart, say): a local task branch whose own TASKS.md has its task In Progress,
// the most recently committed first. Its stage is computed only after switching to it. Left out: a task the current or
// the base's TASKS.md lists as completed, a branch already contained in the base (a leftover of landed or abandoned
// work), and the autonomous runner's `auto/` branches (its worktrees hold them; a person does not resume there).
function elsewhere(root, tasks) {
  const ref = baseRef(root);
  const done = new Set(tasks.completed.map((t) => t.id).filter(Boolean));
  const baseTasks = ref ? gitOut(root, ["show", `${ref}:./TASKS.md`]) : null;
  if (baseTasks !== null) for (const t of parseTasksText(baseTasks).completed) if (t.id) done.add(t.id);
  const branches = (gitOut(root, ["for-each-ref", "--sort=-committerdate", "--format=%(refname:short)", "refs/heads"]) ?? "")
    .split("\n").filter((b) => /\bT-\d+\b/.test(b) && !b.startsWith("auto/") && !done.has(b.match(/\bT-\d+\b/)[0])).slice(0, 30);
  for (const b of branches) {
    const id = b.match(/\bT-\d+\b/)[0];
    if (ref && gitOut(root, ["merge-base", "--is-ancestor", b, ref]) !== null) continue;
    const text = gitOut(root, ["show", `${b}:./TASKS.md`]);
    const task = text !== null && parseTasksText(text).inProgress.find((t) => t.id === id);
    if (task) return { task, completed: false, branch: b };
  }
  return null;
}

export function stageOf(root, active) {
  if (active.branch) {
    return { key: "switch", label: "브랜치 옮기기", detail: `작업 브랜치 ${clip(active.branch, 60)}`, next: `작업 브랜치로 옮기기 (git switch ${clip(active.branch, 60)})`,
      step: `pmx-run Resume rule 2: the task's In Progress line is on branch ${clip(active.branch, 60)}; tell the person and propose git switch ${clip(active.branch, 60)}, then the stage is computed there`, approvals: [] };
  }
  const head = active.completed ? gitOut(root, ["rev-parse", "HEAD"]) : null;
  return taskStage(root, active.task, { completed: active.completed, head });
}

// --- autonomous run ---

const DAY = 24 * 3600 * 1000;
export function autoLine(root, env = process.env) {
  try {
    const file = paths(stateDir(root, env)).run;
    const run = readJson(file);
    if (!run || !pidAlive(run.pid) || Date.now() - statSync(file).mtimeMs > DAY) return null;
    const tasks = run.tasks ?? [];
    const merged = tasks.filter((t) => t.status === "merged").length;
    const now = tasks.find((t) => t.status === "working");
    return `자율 작업 도는 중: 머지 ${merged}/${tasks.length}${now ? `, 지금 ${clip(now.title, 40)}${now.step ? ` (${clip(now.step, 30)})` : ""}` : ""} — /pmx-auto status`;
  } catch {
    return null;
  }
}

// --- text ---

const date = (root, slug) => {
  const all = [...progressOf(root, slug).matchAll(/^\s*-\s*(\d{4})-(\d{2})-(\d{2})\b/gm)].map((m) => `${m[1]}-${m[2]}-${m[3]}`);
  return all.length ? all.sort().at(-1) : null;
};
const name = (t) => `${t.id ? `${t.id} ` : ""}${t.title}`;

// Planned tasks in depends order: repeatedly the first one (file order) whose open depends are already listed.
function ordered(planned, open) {
  const left = [...planned];
  const out = [];
  while (left.length) {
    let i = left.findIndex((t) => t.depends.every((d) => !open.has(d) || out.some((o) => o.id === d)));
    if (i < 0) i = 0; // a cycle: keep file order
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}

const PAD = "          ";
// Terminal width of a label: Hangul and other wide characters take two columns.
const width = (s) => [...s].reduce((n, c) => n + (c.codePointAt(0) >= 0x1100 ? 2 : 1), 0);
function block(label, lines) {
  return lines.map((l, i) => `${i === 0 ? `${label}${" ".repeat(Math.max(1, PAD.length - width(label)))}` : PAD}${l}`);
}

export function summaryLines(active, stage) {
  const head = `${name(active.task)}   단계: ${stage.label}${stage.detail ? ` (${stage.detail})` : ""}`;
  return [head, `다음: ${stage.next}`, `이어서 하려면 "이어서 해줘"`];
}

// Porcelain lines keep their leading space (" M a.js"): the raw output, never trimmed. -z gives plain names.
function uncommitted(root) {
  const out = gitRaw(root, ["status", "--porcelain", "-z", "--untracked-files=all"]) ?? "";
  const names = [];
  const parts = out.split("\0");
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].length < 4) continue;
    names.push(parts[i].slice(3));
    if (/^[RC]/.test(parts[i])) i++; // a rename or copy is followed by its old name
  }
  return names;
}

export function statusText(root, { all = false, env = process.env } = {}) {
  const tasks = parseTasks(root);
  if (!tasks) return "TASKS.md가 없습니다.";
  const out = [];
  const auto = autoLine(root, env);
  if (auto) out.push(auto, "");
  const active = activeTask(root, { tasks });
  if (active) {
    const stage = stageOf(root, active);
    const lines = summaryLines(active, stage);
    if (active.completed) lines[0] += " (완료로 옮김, 아직 반영 전)";
    const files = uncommitted(root);
    if (files.length) lines.push(`커밋 안 한 파일 ${files.length}개: ${files.slice(0, 5).map((f) => clip(f, 60)).join(", ")}${files.length > 5 ? " …" : ""}`);
    out.push(...block("진행 중", lines));
  } else out.push(...block("진행 중", ["없음"]));
  for (const t of tasks.inProgress.slice(1)) out.push(`${PAD}${name(t)} (진행 중 표시가 둘 이상)`);
  out.push("");
  const open = new Set(tasks.planned.filter((t) => !t.done && t.id).map((t) => t.id));
  const doneIds = new Set(tasks.completed.map((t) => t.id).filter(Boolean));
  const next = ordered(tasks.planned.filter((t) => !t.done), open).map((t) => {
    const wait = t.depends.filter((d) => !doneIds.has(d));
    return `${name(t)}${wait.length ? `   (${wait.join(", ")} 뒤)` : ""}`;
  });
  out.push(...block("다음 작업", next.length ? next : ["없음"]));
  out.push("");
  const done = tasks.completed.map((t, i) => ({ t, i, d: t.feature ? date(root, t.feature) : null }))
    .sort((a, b) => (a.d && b.d ? (a.d === b.d ? a.i - b.i : a.d < b.d ? 1 : -1) : a.d ? -1 : b.d ? 1 : a.i - b.i));
  const shown = all ? done : done.slice(0, 5);
  const lines = shown.map(({ t, d }) => `${name(t)}${d ? ` (${d.slice(5)})` : ""}`);
  if (done.length > shown.length) lines.push(`… ${done.length - shown.length}개 더 (/pmx-status all)`);
  out.push(...block("완료", lines.length ? lines : ["없음"]));
  return `${out.join("\n")}\n`;
}

// Session start: the active task in at most 4 lines, or null.
export function sessionSummary(root, env = process.env) {
  if (env.PMX_AUTO_RUN) return null; // an autonomous run's sessions have no person and get their task from the runner
  const active = activeTask(root);
  const auto = autoLine(root, env);
  if (!active) return auto;
  const lines = summaryLines(active, stageOf(root, active));
  lines[0] = `pmaster 진행 중: ${lines[0]}`;
  return [...(auto ? [auto] : []), ...lines].join("\n");
}

// "이어서 해줘": what the model needs to pick the work up where the records say it stopped.
// The whole prompt must be a request to resume ("이어서 해줘", "아까 하던 거 이어서 해줘", "작업 재개해줘", "하던 거 계속해",
// "resume"), so "계속 설명해줘", "continue" or "계속 에러 나는데 왜 그래?" stay ordinary prompts. Never in an autonomous run's
// sessions (its leader is told "Continue the task where you stopped." and has no person to show anything to).
const KO_RESUME = /^(?:아까)?(?:하던)?(?:거|것|작업|일)?(?:다시)?(?:이어서|이어|재개)(?:해|하자|해줘|해주세요|가자|가|진행해|진행해줘|진행|하기|할게|해봐)?$/;
const KO_GO_ON = /^(?:아까)?하던(?:거|것|작업|일)?계속(?:해|하자|해줘|진행해)?$/;
const EN_RESUME = /^(?:please )?(?:resume(?: the (?:task|work))?|pick up where (?:we|you|i) left off)$/i;
export const isResume = (prompt, env = process.env) => {
  if (env.PMX_AUTO_RUN) return false;
  const p = String(prompt ?? "").trim().replace(/[.!?~…]+$/u, "");
  return KO_RESUME.test(p.replace(/\s+/g, "")) || KO_GO_ON.test(p.replace(/\s+/g, "")) || EN_RESUME.test(p.replace(/\s+/g, " "));
};

export function resumeContext(root) {
  const active = activeTask(root);
  if (!active) return "pmaster resume: no task is in progress or waiting to land; nothing to resume. Say so and ask what to do.";
  const stage = stageOf(root, active);
  const cfg = config(root);
  const branch = gitOut(root, ["branch", "--show-current"]) ?? "";
  const files = uncommitted(root);
  const lines = [
    `pmaster resume: ${active.task.id ?? ""} "${active.task.title}"${active.task.feature ? ` (feature ${active.task.feature})` : ""} — stage ${stage.label} (${stage.key})${stage.detail ? `: ${clip(stage.detail)}` : ""}.`,
    `Resume at: ${stage.step}. Follow .claude/skills/pmx-run/SKILL.md "Resume".`,
    stage.approvals.length
      ? `Already recorded in progress.md (do not ask these again): ${stage.approvals.map((a) => `"${a}"`).join("; ")}.`
      : "No approval is recorded yet.",
  ];
  if (active.branch) {
    lines.push(`Branch: on ${branch || "no branch"}; the task's In Progress line is on ${clip(active.branch, 60)}. First tell the person and propose git switch ${clip(active.branch, 60)}; change nothing before that.`);
  } else if (["main", "dev", baseOf(cfg)].includes(branch)) {
    lines.push(`Branch: on ${branch}, not a task branch. First tell the person and propose to switch to the task's feature branch (git switch); do not work on ${branch}.`);
  }
  if (files.length) {
    lines.push(`Uncommitted files (${files.length}): ${files.slice(0, 20).map((f) => clip(f, 80)).join(", ")}${files.length > 20 ? ", …" : ""}. Show this list to the person first and keep them: no git stash, checkout, restore, clean or reset.`);
  }
  return lines.join("\n");
}
