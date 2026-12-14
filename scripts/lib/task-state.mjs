// The planning state of the task in progress (skill-chain): which feature it is and what its plan still lacks.
// Read by plan-gate.mjs (blocks code before approval) and stage-line.mjs (one line per prompt).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { inProgress, readTasks } from "./verify/tasks.mjs";

const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : null);
export const MARKERS = ["<!-- pmx:ai-assumptions -->", "<!-- pmx:hard-decisions -->"];

// What the feature's plan lacks before code may change, as short reasons. Empty = approved.
export function featureState(root, slug) {
  const dir = path.join(root, "product", "features", slug);
  const progress = read(path.join(dir, "progress.md")) ?? "";
  let kind = "feature";
  try { kind = JSON.parse(read(path.join(dir, "acceptance.json")) ?? "{}").kind ?? "feature"; } catch {}
  // The last approval line decides: a bug fix on a feature planned earlier adds "approved: acceptance (bug, …)"
  // and needs no new intent sections; a feature plan needs "approved: intent and acceptance".
  const approvals = progress.match(/approved: (intent and acceptance|acceptance \(bug)\b/g) ?? [];
  const bug = kind === "bug" || approvals.at(-1) === "approved: acceptance (bug";
  const missing = [];
  if (!bug) {
    const intent = read(path.join(dir, "intent.md"));
    if (intent === null) missing.push(`product/features/${slug}/intent.md`);
    else for (const m of MARKERS) if (!intent.includes(m)) missing.push(`the intent.md section marked ${m}`);
  }
  if (!(bug ? /approved: acceptance \(bug\b/ : /approved: intent and acceptance\b/).test(progress))
    missing.push(`the approval line in product/features/${slug}/progress.md ("- <date> approved: ${bug ? "acceptance (bug, <n> items)" : "intent and acceptance (<n> items)"} by <person>")`);
  if (existsSync(path.join(dir, "implementation.md")) && !/approved: implementation plan\b/.test(progress))
    missing.push(`the approval line for implementation.md ("- <date> approved: implementation plan by <person>")`);
  // waiting: a person has not approved yet (not only a section missing from a plan approved in an older format), or
  // a design page is shown with no "approval: design" line (design-sync). Not in missing: the plan gate must let the
  // agent keep editing the design page.
  const designWaiting = existsSync(path.join(root, "frontend", "design", slug)) && !/approv(al|ed): design\b/.test(progress);
  return { slug, kind: bug ? "bug" : kind, missing, waiting: designWaiting || missing.some((m) => m.startsWith("the approval line")) };
}

// The first In Progress task, with its feature state when it names a feature. null when nothing is in progress.
export function activeState(root) {
  const task = inProgress(readTasks(root))[0];
  if (!task) return null;
  return { task, feature: task.feature ? featureState(root, task.feature) : null };
}
