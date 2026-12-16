// The size of a change, for the reviewer count: shared by scripts/review and the autonomous runner so the same change
// gets the same count in both (review-unify-rest).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { neverSent } from "../cross-review.mjs";

const git = (root, ...args) => {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};

// Task records (plans, progress, the task list) are not code: they do not make a change bigger.
export const RECORD = /^(product\/features\/|TASKS\.md$|CHANGELOG\.md$)/;

// Changed files and changed lines of the whole change against the base: with head, the commits base...head; without,
// the working tree (tracked diff plus new files). Renames count as their old and new paths (--no-renames), never
// git's "dir/{a => b}" text; lines use rename detection, so a moved file counts only its edits.
export function changeOf(root, base, head) {
  const range = head ? [`${base}...${head}`] : ["--merge-base", base];
  const changed = [];
  let lines = 0;
  for (const f of (git(root, "diff", ...range, "--name-only", "--no-renames") ?? "").split("\n").filter(Boolean)) {
    if (!RECORD.test(f)) changed.push(f);
  }
  for (const row of (git(root, "diff", ...range, "--numstat", "-M", "-z") ?? "").split("\0").filter(Boolean)) {
    const [a, d, f] = row.split("\t");
    if (f === undefined || (f && RECORD.test(f))) continue; // a rename row's paths follow in the next fields
    lines += (Number(a) || 0) + (Number(d) || 0);
  }
  if (head) return { changed, lines };
  for (const f of (git(root, "ls-files", "--others", "--exclude-standard") ?? "").split("\n").filter(Boolean)) {
    if (RECORD.test(f)) continue;
    changed.push(f);
    if (!neverSent(f)) {
      try {
        lines += readFileSync(path.join(root, f), "utf8").split("\n").length;
      } catch {
        // unreadable: counts as a file only
      }
    }
  }
  return { changed, lines };
}
