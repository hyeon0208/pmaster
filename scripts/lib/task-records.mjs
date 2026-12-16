// TASKS.md and progress.md records, read in one place: verify (tasks.mjs), /pmx-status (status.mjs), pmx-session
// (session.mjs) and the plan gate (task-state.mjs) all parse the same task lines and record lines with this module.
import { readFileSync } from "node:fs";
import path from "node:path";

const LINE = /^\s*- \[([ xX])\] (?:(T-\d+)\b\s*)?(.*)$/;

// Text from the records goes into the model's context: one line, no control characters, cut short.
export const clip = (s, n = 120) => {
  const t = String(s ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

// The value of "-> <key>: <value>" up to the next "->" or the line end.
export const field = (line, key) => line.match(new RegExp(`->\\s*${key}:\\s*(.*?)\\s*(?:->|$)`))?.[1] ?? "";
const norm = (f) => f.replace(/`/g, "").trim().replace(/^\.\//, "").replace(/\/+$/, "");

function title(rest) {
  const head = rest.split(/\s+->\s+/)[0].replace(/^(\[[^\]]*\]\s*)+/, "");
  return clip(head.split(/:\s/)[0], 40);
}

// Every task line outside code blocks (the format example lives in one), in file order, with the "## " section it is in.
// id is null for a line without a task number.
export function parseTaskLines(text) {
  const out = [];
  let section = "";
  let fence = false;
  for (const raw of text.split("\n")) {
    if (raw.startsWith("```")) fence = !fence;
    if (fence) continue;
    const h = raw.match(/^##\s+(.*)/);
    if (h) section = h[1].trim();
    const m = raw.match(LINE);
    if (!m) continue;
    const rest = m[3];
    out.push({
      id: m[2] ?? null,
      section,
      checked: m[1] !== " ",
      line: raw.replace(/^\s*- \[[ xX]\]\s*/, ""),
      title: title(rest),
      tags: [...(rest.match(/^(\[[^\]]*\]\s*)+/)?.[0] ?? "").matchAll(/\[([^\]]*)\]/g)].map((t) => t[1].toLowerCase()),
      areas: [...raw.matchAll(/\[(frontend|backend|design|infra|docs)\]/g)].map((x) => x[1]),
      verify: field(raw, "verify"),
      depends: field(raw, "depends").match(/T-\d+/g) ?? [],
      files: field(raw, "files").split(",").map(norm).filter(Boolean),
      feature: field(raw, "feature").match(/^[a-z0-9][a-z0-9-]*/)?.[0] ?? null,
    });
  }
  return out;
}

export const readTaskLines = (root) => parseTaskLines(readFileSync(path.join(root, "TASKS.md"), "utf8"));

// Tasks in depends order: repeatedly the first one (given order) whose open depends are already listed.
export function dependsOrder(tasks, open) {
  const left = [...tasks];
  const out = [];
  while (left.length) {
    let i = left.findIndex((t) => t.depends.every((d) => !open.has(d) || out.some((o) => o.id === d)));
    if (i < 0) i = 0; // a cycle: keep file order
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}

// progress.md record lines count only as dated list lines of their own ("- 2026-12-16 review: code …"): a decision
// line that quotes a format ("… the `review: code` line …") is not a record.
const DATED = String.raw`^[ \t]*-[ \t]*\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2})?[ \t]+`;
export const rec = (body, flags = "m") => new RegExp(`${DATED}${body}`, flags);
// Not global: a shared /g regex keeps lastIndex between .test() calls. matchAll callers add "g" (see allOf).
export const APPROVED = rec(String.raw`approved: (?:intent and acceptance|acceptance \(bug)\b`);
export const allOf = (re, text) => [...text.matchAll(new RegExp(re.source, `${re.flags.replace("g", "")}g`))];
export const APPROVED_FEATURE = rec(String.raw`approved: intent and acceptance\b`);
export const APPROVED_BUG = rec(String.raw`approved: acceptance \(bug\b`);
export const APPROVED_PLAN = rec(String.raw`approved: implementation plan\b`);
export const DESIGN_APPROVED = rec(String.raw`approv(?:al|ed): design\b`);
// Approved, or skipped with a reason ("design: <why>").
export const DESIGN_DONE = rec(String.raw`(?:approv(?:al|ed): design\b|design: )`);
