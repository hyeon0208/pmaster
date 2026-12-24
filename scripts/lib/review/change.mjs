// The size of a change and whether it is risky, for the reviewer count: shared by scripts/review and the autonomous
// runner so the same change gets the same count in both (review-unify-rest, one-reviewer-default).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { neverSent } from "../cross-review.mjs";
import { clip, rec } from "../task-records.mjs";
import { gitEnv, PATCH, WHOLE } from "../verify/git.mjs";
import { riskyPath } from "./lineup.mjs";

const git = (root, ...args) => {
  const r = spawnSync("git", args, { cwd: root, env: gitEnv(root), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};

// Task records (plans, progress, the task list) are not code: they do not make a change bigger.
export const RECORD = /^(product\/features\/|TASKS\.md$|CHANGELOG\.md$)/;

// "- <date> risky: <why>" in a feature's progress.md: what no path shows, such as a permission check inside
// UserService.kt. Only a line this change adds counts, and it can only add reviewers.
const PROGRESS = "product/features/*/progress.md";
const MARK = rec(String.raw`risky:[ \t]+(\S.*)$`);
const markIn = (text) => text.match(MARK)?.[1];

const textAt = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return ""; // unreadable: counts as a file only
  }
};

// Changed files and changed lines of the whole change against the base: with head, the commits base...head; without,
// the working tree (tracked diff plus new files). Renames count as their old and new paths (--no-renames), never
// git's "dir/{a => b}" text; lines use rename detection, so a moved file counts only its edits. -z: git quotes names
// outside ASCII otherwise. risky: why the change is risky work (the first such path, or the mark), or null. What git could
// not say counts as risky, never as nothing.
export function changeOf(root, base, head) {
  const range = head ? [`${base}...${head}`] : ["--merge-base", base];
  const changed = [];
  let lines = 0;
  const names = git(root, "diff", WHOLE, ...range, "--name-only", "--no-renames", "-z");
  for (const f of (names ?? "").split("\0").filter(Boolean)) {
    if (!RECORD.test(f)) changed.push(f);
  }
  const records = git(root, "diff", ...PATCH, ...range, "-U0", "--", PROGRESS);
  const rows = git(root, "diff", WHOLE, ...range, "--numstat", "-M", "-z");
  if (names !== null && rows === null) lines = Infinity; // files of unknown size: a large change
  const added = (records ?? "").split("\n").filter((l) => /^\+(?!\+\+ )/.test(l)).map((l) => l.slice(1));
  let mark = markIn(added.join("\n"));
  const result = () => {
    const why = [names, records, rows].includes(null) ? "git could not list the changed files" : changed.find(riskyPath) ?? mark;
    return { changed, lines, risky: why ? clip(why) : null };
  };
  for (const row of (rows ?? "").split("\0").filter(Boolean)) {
    const [a, d, f] = row.split("\t");
    if (f === undefined || (f && RECORD.test(f))) continue; // a rename row's paths follow in the next fields
    lines += (Number(a) || 0) + (Number(d) || 0);
  }
  if (head) return result();
  for (const f of (git(root, "ls-files", "--others", "--exclude-standard", "-z") ?? "").split("\0").filter(Boolean)) {
    if (/^product\/features\/[^/]+\/progress\.md$/.test(f)) mark ??= markIn(textAt(path.join(root, f)));
    if (RECORD.test(f)) continue;
    changed.push(f);
    const text = neverSent(f) ? "" : textAt(path.join(root, f));
    if (text) lines += text.split("\n").length;
  }
  return result();
}
