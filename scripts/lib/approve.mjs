// protected-approve, hook side: a protected-path patch is asked with a plain summary and [적용][자세히 보기][거절]
// (product/features/protected-approve, docs/topics/protected-approval.md). Not a hook of its own: the PostToolUse
// (AskUserQuestion) hook scripts/lib/auto/hook.mjs hands the answer to onApproveAnswer. The guard side, which allows
// `git apply .pmaster/state/approved/<sha256>.patch` once, is scripts/lib/approve-apply.mjs. The record and the copy live
// in .pmaster/state, which the guard keeps the agent from writing.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { APPLY_COMMAND, APPROVED_DIR, firstLine, real, sha256, updateApprovals } from "./approve-apply.mjs";
import { writeAtomic } from "./state-file.mjs";
import { activeState } from "./task-state.mjs";

export const APPROVE_QUESTION = "안전장치 변경";
export const LABELS = { apply: "적용", detail: "자세히 보기", reject: "거절" };
// The option descriptions the person reads under each button: empty or exactly these, so the AI cannot relabel them.
export const OPTION_TEXT = { 적용: "이 패치를 이 세션에서 한 번 적용", "자세히 보기": "패치 원문 보기", 거절: "적용하지 않음" };
export const PATCH_DIR = ".pmaster/patches";
const DETAIL_LINES = 400;
// Files that decide how approval works: changing them must say so in plain words ("승인 방식").
const APPROVAL_FILES = /(^|\/)(scripts\/lib\/(approve|approve-apply|guard|auto\/hook)\.mjs|\.claude\/settings(\.local)?\.json)$/i;

const git = (root, args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
const count = (text, word) => text.split(word).length - 1;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// The file named as a whole path: not inside a longer path or name (examples/scripts/lib/x.mjs.bak is not scripts/lib/x.mjs).
const names = (q, f) => new RegExp(`(^|[\\s(\\[\`'"])${escape(f)}($|[\\s)\\]\`'",:;])`, "m").test(q);

// Files the patch writes, as git reads it (both sides of a rename; a binary entry has "-" counts).
function writtenFiles(root, file) {
  const r = git(root, ["apply", "--numstat", "-z", file]);
  if (r.status !== 0) return { error: firstLine(r.stderr) || "git apply --numstat failed" };
  const files = [];
  let binary = false;
  const tokens = r.stdout.split("\0");
  for (let i = 0; i < tokens.length; i++) {
    const m = tokens[i].match(/^(\S+)\t(\S+)\t([\s\S]*)$/);
    if (!m) continue;
    if (m[1] === "-" || m[2] === "-") binary = true;
    if (m[3]) files.push(m[3]);
    else files.push(tokens[++i], tokens[++i]);
  }
  return { files: [...new Set(files.filter(Boolean))], binary };
}

// Paths named in the patch's own headers, read before git does (git may refuse some of them with its own message).
function headerFiles(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const d = line.match(/^diff --git a\/(\S+) b\/(\S+)/);
    if (d) out.push(d[1], d[2]);
    const h = line.match(/^(?:---|\+\+\+) [ab]\/(\S+)/);
    if (h) out.push(h[1]);
  }
  return [...new Set(out)];
}

// What a person cannot judge from a summary, or what would reach the approval store or git itself.
function unsafe(text, files, binary) {
  if (binary || /^(GIT binary patch|Binary files )/m.test(text)) return "이진 파일을 바꾸는 패치는 버튼으로 승인하지 않습니다";
  if (/^(new|deleted) file mode 120000|^index \S+ 120000/m.test(text)) return "링크를 만들거나 바꾸는 패치는 버튼으로 승인하지 않습니다";
  if (/^(old|new) mode /m.test(text)) return "파일 권한을 바꾸는 패치는 버튼으로 승인하지 않습니다";
  if (/^(rename|copy) (from|to) /m.test(text)) return "이름을 바꾸거나 복사하는 패치는 버튼으로 승인하지 않습니다";
  const bad = files.find((f) => path.isAbsolute(f) || f.split("/").includes("..") || /^\.git(\/|$)/i.test(f) || /(^|\/)\.pmaster\/state(\/|$)/i.test(f));
  if (bad) return `이 경로를 쓰는 패치는 버튼으로 승인하지 않습니다 (${bad})`;
  return null;
}

function optionsProblem(question) {
  const opts = Array.isArray(question.options) ? question.options : [];
  const labels = opts.map((o) => o?.label);
  if (opts.length !== 3 || Object.values(LABELS).some((l) => !labels.includes(l))) return `선택지는 정확히 ${Object.values(LABELS).map((l) => `[${l}]`).join(" ")} 셋이어야 합니다`;
  const off = opts.find((o) => o.description && o.description !== OPTION_TEXT[o.label]);
  if (off) return `[${off.label}]의 설명은 비우거나 "${OPTION_TEXT[off.label]}"이어야 합니다`;
  return null;
}

function questionProblem(q, files) {
  const missing = files.filter((f) => !names(q, f));
  if (missing.length) return `패치가 바꾸는 파일이 질문에 경로 그대로 없습니다 (${missing.join(", ")})`;
  if (count(q, "하는 일") < files.length || count(q, "약해지나") < files.length) return `파일마다 "하는 일"과 "약해지나"를 적어야 합니다 (파일 ${files.length}개)`;
  if (files.some((f) => APPROVAL_FILES.test(f)) && !q.includes("승인 방식")) return "승인 장치 파일을 바꾸면 \"승인 방식\"이 바뀐다는 것을 쉬운 말로 적어야 합니다";
  return null;
}

function recordProgress(root, line) {
  try {
    const slug = activeState(root)?.task?.feature;
    if (!slug) return;
    const file = path.join(root, "product", "features", slug, "progress.md");
    if (!existsSync(file)) return;
    const text = readFileSync(file, "utf8");
    appendFileSync(file, `${text && !text.endsWith("\n") ? "\n" : ""}${line}\n`);
  } catch {}
}

// PostToolUse(AskUserQuestion). null when the question is not an approval question; otherwise { context } for the model
// and, for what the person must see without the model in between, { system } (the hook's systemMessage).
export function onApproveAnswer(input, { person, root }) {
  if (input.tool_name !== "AskUserQuestion") return null;
  const qs = input.tool_input?.questions ?? [];
  const asked = qs.filter((q) => String(q?.question ?? "").startsWith(APPROVE_QUESTION));
  if (!asked.length) return null;
  const refuse = (why) => ({ context: `안전장치 변경을 기록하지 않았습니다: ${why}. 패치를 적용하지 마세요. 고친 뒤 다시 묻거나, 사람이 \`! git apply <패치>\`로 직접 적용하게 하세요.`, system: `안전장치 변경이 기록되지 않았습니다: ${why}` });
  try {
    if (qs.length !== 1 || asked[0].multiSelect) return refuse("승인 질문은 한 번에 하나, 하나만 고르는 질문이어야 합니다");
    const q = asked[0].question;
    // Looked up like the /pmx-auto [시작] answer (auto/hook.mjs): the key that starts with the question's head.
    const answers = input.tool_response?.answers ?? {};
    const key = Object.keys(answers).find((k) => k.startsWith(APPROVE_QUESTION));
    const ans = key === undefined ? undefined : answers[key];
    if (ans === LABELS.reject) return { context: "사람이 [거절]했습니다. 패치를 적용하지 않았습니다. 이유를 묻거나 다른 방법을 찾으세요." };
    if (ans !== LABELS.apply && ans !== LABELS.detail) return { context: `답이 [적용]·[자세히 보기]·[거절] 중 하나가 아니어서(${JSON.stringify(ans ?? "")}) 아무것도 기록하지 않았고 패치를 적용하지 않았습니다.` };
    const opts = optionsProblem(asked[0]);
    if (opts) return refuse(opts);

    const rels = [...new Set(q.match(/\.pmaster\/patches\/[\w.-]+\.patch/g) ?? [])];
    if (rels.length !== 1) return refuse(`질문에 패치 경로(${PATCH_DIR}/<이름>.patch)가 하나만 있어야 합니다`);
    const hash = q.match(/sha256[:\s]*([0-9a-f]{16,64})\b/i)?.[1]?.toLowerCase();
    if (!hash) return refuse("질문에 패치의 sha256 앞 16자가 없습니다");
    const rel = rels[0];
    const file = path.join(root, rel);
    const dir = real(path.join(root, PATCH_DIR));
    if (!dir || path.dirname(real(file) ?? "") !== dir) return refuse(`패치 파일 ${rel}을 읽을 수 없습니다`);
    const buf = readFileSync(file);
    const sha = sha256(buf);
    if (!sha.startsWith(hash)) return refuse("패치 파일의 해시가 질문에 적힌 해시와 다릅니다(질문 뒤에 바뀜)");
    const text = buf.toString("utf8");
    const session = input.session_id;

    if (ans === LABELS.detail) {
      // Remembered per session: the next [적용] in this session, for any path, must be the patch shown last.
      if (session) updateApprovals(root, (data) => {
        data.shown = data.shown.filter((s) => s.session !== session);
        data.shown.push({ session, patch: rel, sha, at: new Date().toISOString() });
      });
      const stat = git(root, ["apply", "--stat", file]).stdout.trimEnd();
      const lines = text.replace(/\n$/, "").split("\n");
      const cut = lines.length > DETAIL_LINES ? `\n… ${lines.length - DETAIL_LINES}줄 생략, 전체: ${rel}` : "";
      const body = `${rel} (sha256 ${sha.slice(0, 16)})\n${stat}\n\n${lines.slice(0, DETAIL_LINES).join("\n")}${cut}`;
      return {
        system: `[자세히 보기] hook이 직접 읽은 패치 원문입니다:\n${body}`,
        context: `사람이 [자세히 보기]를 골랐습니다. 사람에게는 hook이 원문을 직접 보여 주었습니다. 아래는 hook이 ${rel}에서 직접 읽은 내용입니다. 고치거나 줄이지 말고 그대로 코드 블록으로 보여 준 뒤, 같은 질문(같은 패치·해시)을 다시 하세요. 이 세션의 다음 [적용]은 이 패치에만 기록됩니다.\n\n${body}`,
      };
    }

    if (!person) return refuse("사람이 직접 쓰는 창이 아닙니다(화면 없는 세션과 자율 작업 세션에서는 승인하지 않음)");
    if (!session) return refuse("세션을 알 수 없습니다");
    const pre = unsafe(text, headerFiles(text), false);
    if (pre) return refuse(pre);
    const read = writtenFiles(root, file);
    if (read.error) return refuse(`git이 패치를 읽지 못합니다 (${read.error})`);
    const bad = unsafe(text, read.files, read.binary) ?? (read.files.length ? null : "패치가 바꾸는 파일이 없습니다");
    if (bad) return refuse(bad);
    const problem = questionProblem(q, read.files);
    if (problem) return refuse(problem);
    const check = git(root, ["apply", "--check", file]);
    if (check.status !== 0) return refuse(`패치가 지금 작업 트리에 맞지 않습니다 (${firstLine(check.stderr)})`);

    const executables = [...text.matchAll(/^diff --git a\/\S+ b\/(\S+)\nnew file mode 100755$/gm)].map((x) => x[1]);
    const recorded = updateApprovals(root, (data) => {
      const shown = data.shown.find((s) => s.session === session);
      if (shown && shown.sha !== sha) return { write: false, value: false };
      data.shown = data.shown.filter((s) => s.session !== session);
      data.approvals.push({ sha, patch: rel, files: read.files, executables, session, at: new Date().toISOString(), used: false });
      return { value: true };
    });
    if (!recorded) return refuse("이 세션에서 [자세히 보기]로 마지막에 보여 준 패치가 아닙니다");
    writeAtomic(path.join(root, APPROVED_DIR, `${sha}.patch`), buf);
    const date = new Date().toLocaleDateString("sv-SE");
    const summary = q.split("\n").slice(1).map((l) => l.trim().replace(/\s+/g, " ")).filter(Boolean).join(" / ");
    const clipped = summary.length > 600 ? `${summary.slice(0, 600)}…` : summary;
    recordProgress(root, `- ${date} protected patch: approved ${rel} (sha256 ${sha.slice(0, 16)}) ${read.files.join(", ")} by person (적용 answer; applied only after Claude Code's own prompt) — summary: ${clipped}`);
    return {
      system: `[적용] 기록: ${rel} (sha256 ${sha.slice(0, 16)}). git이 읽은 바뀌는 파일: ${read.files.join(", ")}.${executables.length ? ` 새 실행 파일: ${executables.join(", ")}.` : ""} 적용할 때 Claude Code가 한 번 더 묻습니다. 이 세션에서 한 번만 적용됩니다.`,
      context: `사람이 [적용]을 골랐습니다. 프로젝트 맨 위 폴더에서 이 명령 하나만 그대로(앞뒤에 아무것도 붙이지 말고) 실행하세요: ${APPLY_COMMAND(sha)}\nClaude Code가 사람에게 한 번 더 묻고, 이 세션에서 한 번만 허락됩니다.`,
    };
  } catch (e) {
    return refuse(`확인 중 오류 (${e.message})`);
  }
}
