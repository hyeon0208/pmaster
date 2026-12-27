// .pmaster/state/last-verified.json: what scripts/verify last found VERIFIED. The Stop hook does not run verify again
// for the same content (a verify may take longer than Claude Code waits for a hook).
import { readFileSync } from "node:fs";
import path from "node:path";
import { gitConfig } from "../git-config.mjs";
import { writeAtomic } from "../state-file.mjs";
import { contentKey } from "../status.mjs";
import { resolveBase } from "./git.mjs";

const fileOf = (root) => path.join(root, ".pmaster", "state", "last-verified.json");
// Which verify judged: in autonomous work only the frozen copy's own result counts for its Stop hook.
const BY = import.meta.dirname;

// The hash of the whole repository's content, without any feature's progress.md. null when git cannot tell.
export const contentNow = (root) => contentKey(root, null, { every: true });

// contentBefore: contentNow when verify started. Files that changed while it ran were not all checked, so no content
// is recorded then. Returns whether it was.
export function recordVerified(root, { commit, at, relRoot, mergeBase, contentBefore }) {
  const same = contentBefore !== null && contentNow(root) === contentBefore;
  writeAtomic(fileOf(root), `${JSON.stringify({ commit, at, root: relRoot, mergeBase, by: BY, content: same ? contentBefore : null })}\n`);
  return same;
}

// Whether this copy's verify found exactly what is there now VERIFIED, against the base it would compare with now.
export function alreadyVerified(root) {
  let last, config = {};
  try {
    last = JSON.parse(readFileSync(fileOf(root), "utf8"));
  } catch {
    return false;
  }
  if (!last?.content || last.by !== BY) return false;
  try {
    config = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
  } catch {} // defaults, as verify does
  return resolveBase(root, gitConfig(config).mergeInto).mergeBase === last.mergeBase && contentNow(root) === last.content;
}
