// The size of a change and whether it is risky, for the reviewer count: shared by scripts/review and the autonomous
// runner so the same change gets the same count in both (review-unify-rest, one-reviewer-default).
import { readFileSync } from "node:fs";
import path from "node:path";
import { listedApps, readConfig } from "../apps.mjs";
import { neverSent } from "../cross-review.mjs";
import { clip, rec } from "../task-records.mjs";
import { PATCH, WHOLE } from "../verify/git.mjs";
import { riskyPath } from "./lineup.mjs";
import { gitWith, inOwnIndex, keptOut, pathspec } from "./patch.mjs";

const git = (root, ...args) => gitWith("", root, ...args);

// Task records (plans, progress, the task list) are not code: they do not make a change bigger.
export const RECORD = /^(product\/features\/|TASKS\.md$|CHANGELOG\.md$)/;

// "- <date> risky: <why>" in a feature's progress.md: what no path shows, such as a permission check inside
// UserService.kt. Only a line this change adds counts, and it can only add reviewers.
const PROGRESS = "product/features/*/progress.md";
const MARK = rec(String.raw`risky:[ \t]+(\S.*)$`);
const markIn = (text) => text.match(MARK)?.[1];

// The project's list of apps, in the same tree as the change. Empty without one.
function appsAt(root, head) {
  if (!head) return listedApps(readConfig(root));
  try {
    return listedApps(JSON.parse(git(root, "show", `${head}:workflow.config.json`) ?? "{}"));
  } catch {
    return [];
  }
}

const textAt = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return ""; // unreadable: counts as a file only
  }
};

// The changed lines of files that git counts none of, since it takes them for binary ones: read as text. head: for a commit
// in the runner's own copy, but for those that the attributes there keep out of diffs. null when git cannot say.
function linesUnseen(root, range, files, head) {
  if (!files.length) return 0;
  const said = head ? gitWith(files.join("\0"), root, "check-attr", "-z", "--stdin", "diff") : "";
  if (said === null) return null;
  const kept = new Set([...said.matchAll(/([^\0]*)\0diff\0unset\0/g)].map(([, f]) => f));
  const seen = files.filter((f) => !kept.has(f));
  if (!seen.length) return 0;
  const patch = git(root, "diff", ...PATCH, "--text", "-U0", ...range, "--", ...pathspec(seen));
  if (patch === null) return null;
  const hunks = [...patch.matchAll(/(?<=\n)@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@/g)];
  return hunks.reduce((n, [, removed = 1, added = 1]) => n + Number(removed) + Number(added), 0);
}

// Changed files and changed lines of the whole change against the base: with head, the commits base...head; without,
// the working tree (tracked diff plus new files). Renames count as their old and new paths (--no-renames), never
// git's "dir/{a => b}" text; lines use rename detection, so a moved file counts only its edits. -z: git quotes names
// outside ASCII otherwise. risky: why the change is risky work (the first such path, or the mark), or null. What git could
// not say counts as risky, never as nothing. apps: the project's list, which says what is a screen and what a server.
export function changeOf(root, base, head) {
  if (head) return measured(root, base, head);
  return inOwnIndex(root, () => measured(root, base)) ?? { changed: [], lines: Infinity, apps: appsAt(root), risky: UNLISTED };
}

const UNLISTED = "git could not list the changed files";
function measured(root, base, head) {
  const range = head ? [`${base}...${head}`] : ["--merge-base", base];
  const changed = [];
  const apps = appsAt(root, head);
  let lines = 0;
  const names = git(root, "diff", WHOLE, ...range, "--name-only", "--no-renames", "-z");
  for (const f of (names ?? "").split("\0").filter(Boolean)) {
    if (!RECORD.test(f)) changed.push(f);
  }
  const records = git(root, "diff", ...PATCH, ...range, "-U0", "--", PROGRESS);
  const rows = git(root, "diff", ...PATCH, ...range, "--numstat", "-M", "-z");
  if (names !== null && rows === null) lines = Infinity; // files of unknown size: a large change
  const added = (records ?? "").split("\n").filter((l) => /^\+(?!\+\+ )/.test(l)).map((l) => l.slice(1));
  let mark = markIn(added.join("\n"));
  const result = () => {
    const why = [names, records, rows].includes(null) ? UNLISTED : changed.find(riskyPath) ?? mark;
    return { changed, lines, apps, risky: why ? clip(why) : null };
  };
  const fields = (rows ?? "").split("\0");
  const unseen = [];
  // A person's folder: what the base keeps out of diffs counts no lines, not what this computer or the change itself does.
  const kept = head ? new Set() : keptOut(root, base, changed);
  while (fields.length > 1) {
    const [a, d, ...name] = fields.shift().split("\t");
    const f = name.join("\t");
    const paths = f ? [f] : fields.splice(0, 2); // a rename row's paths follow in the next fields
    if ((f && RECORD.test(f)) || paths.some((p) => kept.has(p))) continue;
    if (a === "-") unseen.push(...paths);
    else lines += Number(a) + Number(d);
  }
  lines += linesUnseen(root, range, unseen, head) ?? Infinity;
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
