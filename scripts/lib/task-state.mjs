// The planning state of the task in progress (skill-chain): which feature it is and what its plan still lacks.
// Read by plan-gate.mjs (blocks code before approval) and stage-line.mjs (one line per prompt).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { designGap, isDesignWaiting } from "./design-canvas.mjs";
import { allOf, APPROVED, APPROVED_BUG, APPROVED_FEATURE, APPROVED_PLAN } from "./task-records.mjs";
import { progressText } from "./records.mjs";
import { tasksHere } from "./tasks-here.mjs";

const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : null);
export const MARKERS = ["<!-- pmx:ai-assumptions -->", "<!-- pmx:hard-decisions -->"];

// What the feature's plan lacks before code may change, as short reasons. Empty = approved. task: the id of the task this is
// asked for, whose drafts on the design canvas count (null: it has no number, so no drafts). Without it, every task's.
export function featureState(root, slug, task) {
  const dir = path.join(root, "product", "features", slug);
  const progress = progressText(root, slug) ?? "";
  let kind = "feature";
  try { kind = JSON.parse(read(path.join(dir, "acceptance.json")) ?? "{}").kind ?? "feature"; } catch {}
  // The last approval line decides: a bug fix on a feature planned earlier adds "approved: acceptance (bug, …)"
  // and needs no new intent sections; a feature plan needs "approved: intent and acceptance".
  const last = allOf(APPROVED, progress).at(-1)?.[0] ?? "";
  const bug = kind === "bug" || /acceptance \(bug$/.test(last);
  const missing = [];
  if (!bug) {
    const intent = read(path.join(dir, "intent.md"));
    if (intent === null) missing.push(`product/features/${slug}/intent.md`);
    else for (const m of MARKERS) if (!intent.includes(m)) missing.push(`the intent.md section marked ${m}`);
  }
  if (!(bug ? APPROVED_BUG : APPROVED_FEATURE).test(progress))
    missing.push(`the approval line in product/features/${slug}/progress.md ("- <date> approved: ${bug ? "acceptance (bug, <n> items)" : "intent and acceptance (<n> items)"} by <person>")`);
  if (existsSync(path.join(dir, "implementation.md")) && !APPROVED_PLAN.test(progress))
    missing.push(`the approval line for implementation.md ("- <date> approved: implementation plan by <person>")`);
  // waiting: a person has not approved yet (not only a section missing from a plan approved in an older format), or
  // the drafts that are shown have no approval (design-sync). design: what still keeps the screens from being built
  // (designGap), or null. Not in missing: the plan gate closes only the screen code for it.
  const designWaiting = isDesignWaiting(root, slug, progress, task);
  return { slug, kind: bug ? "bug" : kind, missing, design: designGap(root, slug, progress, task, { isBug: bug }), waiting: designWaiting || missing.some((m) => m.startsWith("the approval line")) };
}

// The first In Progress task of this branch, with its feature state when it names a feature. null when nothing is in progress.
export function activeState(root) {
  const task = tasksHere(root).tasks[0];
  if (!task) return null;
  return { task, feature: task.feature ? featureState(root, task.feature, task.id ?? null) : null };
}
