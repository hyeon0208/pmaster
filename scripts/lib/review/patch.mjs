// How a change becomes the text that reviewers get, and what they are told is not in it: shared by scripts/review,
// scripts/cross-review and the autonomous runner (local-review-real, shared-git-state).
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, lstatSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { gitEnv, PATCH, setApart } from "../verify/git.mjs";

// What git answers, null when it fails.
const run = (input, cwd, env, args) => {
  const r = spawnSync("git", args, { cwd, env, input, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};
// No fsmonitor: its answer decides which files git looks at. No hooks. Names always from the top.
const PINNED = ["core.fsmonitor=false", "core.hooksPath=/dev/null", "core.quotePath=false", "diff.relative=false"].flatMap((s) => ["-c", s]);
export const gitWith = (input, root, ...args) => run(input, root, gitEnv(root), [...PINNED, ...args]);
export const pathspec = (files) => files.map((f) => `:(top,literal)${f}`); // git lists changed files from the top

// The top folder of the repository that a folder is in, by where its .git is: the settings can name another one. null: none.
export function topOf(dir) {
  if (!existsSync(dir)) return null;
  for (let d = realpathSync(dir); ; d = path.dirname(d)) {
    if (existsSync(path.join(d, ".git"))) return d;
    if (d === path.dirname(d)) return run("", dir, gitEnv(dir), ["rev-parse", "--show-toplevel"])?.replace(/\n$/, "") || null;
  }
}

// What keeps git from looking at a file, or from adding it, when it reads a person's folder.
const LOOK = ["core.ignoreStat=false", "core.sparseCheckout=false", "core.splitIndex=false", "core.safecrlf=false", "diff.ignoreSubmodules=none"].flatMap((s) => ["-c", s]);
const PARTIAL = "^(extensions\\.partialclone|remote\\..*\\.promisor)$";

// What work() returns for a person's folder as it is now, with what is not committed (local-review-real). What git shows in
// that folder depends on its settings and on what its .git keeps to itself, so git only makes a tree of the files there, as
// a commit of all of them would have it, and everything else is asked in an empty repository that borrows the objects. The
// rules for what stays out of diffs are those of the base. The person's repository and index are not changed.
// work gets repo: that repository, base (its merge base with HEAD), head and tree: what to compare there, fresh: the files
// that git does not know yet, seen from root, and prefix: root as seen from the top. null when git cannot do it.
export function inSnapshot(root, base, work) {
  const top = topOf(root);
  if (!top) return null;
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-snapshot-"));
  const repo = path.join(dir, "git");
  const person = (more, cwd, input, ...args) => run(input, cwd, { ...gitEnv(root), GIT_WORK_TREE: top, ...more }, [...PINNED, ...LOOK, ...args]);
  const ask = (...args) => person({}, top, "", ...args);
  try {
    const [from, head, objects, format] = [["merge-base", base, "HEAD"], ["rev-parse", "HEAD^{commit}"], ["rev-parse", "--path-format=absolute", "--git-path", "objects"], ["rev-parse", "--show-object-format"]].map((args) => ask(...args)?.trim());
    const listed = ask("ls-files", "-s", "-v", "-z");
    const fresh = person({}, root, "", "ls-files", "--others", "--exclude-standard", "-z");
    setApart(dir, "/dev/null");
    if (!from || !head || !objects || [listed, fresh].includes(null) || run("", dir, gitEnv(dir), ["init", "-q", "--bare", "--template=", `--object-format=${format}`, repo]) === null) return null;
    appendFileSync(path.join(repo, "config"), `[core]\n\tattributesFile = /dev/null\n[attr]\n\ttree = ${from}\n`);
    writeFileSync(path.join(repo, "objects", "info", "alternates"), `${objects}\n`);

    const own = { GIT_INDEX_FILE: path.join(dir, "index"), GIT_OBJECT_DIRECTORY: path.join(repo, "objects") };
    const index = (some, ...args) => !some.length || person(own, top, some.map((x) => `${x}\0`).join(""), "update-index", "-z", ...args) !== null;
    const files = listed.split("\0").filter(Boolean).map((l) => ({ mark: l[0], entry: l.slice(2), name: l.slice(l.indexOf("\t") + 1) }));
    const there = (f) => Boolean(lstatSync(path.join(top, f.name), { throwIfNoEntry: false }));
    // Files that a sparse checkout left out are not deleted ones. Any other mark in the person's index does not count.
    const sparse = run("", top, gitEnv(top), ["config", "--type=bool", "core.sparseCheckout"])?.trim() === "true";
    const left = files.filter((f) => sparse && /s/i.test(f.mark) && !there(f));
    const inner = files.filter((f) => f.entry.startsWith("160000 ") && there(f)); // add can leave out a submodule
    if (!index(files.filter((f) => !left.includes(f)).map((f) => f.entry), "--index-info")) return null;
    person(own, top, "", "update-index", "-q", "--refresh"); // only so that add writes no file that is as it was
    if (person(own, top, "", "add", "-u") === null || !index(left.map((f) => f.entry), "--index-info") || !index(inner.map((f) => f.name), "--stdin")) return null;
    const tree = person(own, top, "", "write-tree", "--missing-ok")?.trim();
    if (!tree) return null;
    // A clone made without all files gets the missing ones only in the person's repository, with their login.
    if (ask("config", "--get-regexp", PARTIAL) && person(own, top, "", "diff", ...PATCH, "--text", "-M", from, tree) === null) return null;
    return work({ repo, base: from, head, tree, fresh: fresh.split("\0").filter(Boolean), prefix: path.relative(top, realpathSync(root)) });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The parts of a patch, one for each file, and the name of the file.
const partsOf = (patch) => patch.split(/(?<=\n)(?=diff --git )/).filter(Boolean);
const nameOf = (part) => part.split("\n", 1)[0].replace(/^diff --git /, "").replace(/^a\/(.+) b\/\1$/, "$1");
const isBinary = (part) => part.split("\n").some((l) => l.startsWith("Binary files ") && l.endsWith(" differ"));

// The patch of these files of a snapshot. A file with a NUL byte is a binary one, as a new file with one is (readText).
export function patchOf({ repo, base, tree }, files) {
  const diff = (...options) => (files.length ? gitWith("", repo, "diff", ...PATCH, ...options, base, tree, "--", ...pathspec(files)) : "");
  const moved = diff("-M");
  // A moved file has no content there when only its old name is kept out of diffs.
  const patch = moved && partsOf(moved).some((p) => isBinary(p) && /^rename to /m.test(p)) ? diff("--no-renames") : moved;
  const noText = (p) => `${p.split("\n", 1)[0]}\nBinary files a/${nameOf(p)} and b/${nameOf(p)} differ\n`;
  return patch && partsOf(patch).map((p) => (p.includes("\0") ? noText(p) : p)).join("");
}

// The command that a Claude reviewer looks at the change with, in the person's folder and with their settings.
export const plainDiff = (base) => ["diff", "--merge-base", base, "--no-relative", ...PATCH];
// The files of which that command shows something else there than the snapshot has, or no content. Compared by the changed
// lines, with the settings pinned that only choose between forms of the same change.
export function notShown(root, { repo, base, tree }) {
  const form = ["--no-renames", "-U0", "--diff-algorithm=myers"];
  const byFile = (patch) => {
    const files = new Map();
    for (const p of partsOf(patch ?? "")) files.set(nameOf(p), (files.get(nameOf(p)) ?? "") + p.split("\n").filter((l) => !/^(index |@@ )/.test(l)).join("\n"));
    return files;
  };
  const there = byFile(run("", root, gitEnv(root), ["-c", "core.quotePath=false", ...plainDiff(base), ...form]));
  const real = byFile(gitWith("", repo, "diff", ...PATCH, ...form, base, tree));
  return [...new Set([...real.keys(), ...there.keys()])].filter((f) => there.get(f) !== real.get(f) || isBinary(real.get(f)));
}

// A file that git does not know yet, as a part of a patch.
export const newFile = (f, text) => `diff --git a/${f} b/${f}\n--- new file ${f}\n${text.replace(/\n$/, "").split("\n").map((l) => `+${l}\n`).join("")}`;

// A patch for the secret scan: as it is, and the text after and before the change without the marks of a patch (also git's
// own line for a file that has no end of line at its end), which can keep a secret from being seen.
export function toScan(patch) {
  const side = (other) => patch.split("\n").filter((l) => !l.startsWith(other) && !l.startsWith("\\")).map((l) => l.replace(/^[-+ ]/, "")).join("\n");
  return [patch, side("-"), side("+")].join("\n").replaceAll("\0", "");
}

// A patch as the reviewers are given it. diff: every file's part, the longest ones cut to one length when all of it is too
// long for a prompt. missing: the changed files that are cut, or that git shows as binary ones. Without NUL bytes, which say
// nothing to a reader.
const CHARS = 400_000;
export function givenOf(patch) {
  const parts = partsOf(patch.replaceAll("\0", ""));
  let room = Number(process.env.PMX_AUTO_DIFF_CHARS || CHARS);
  let most = Infinity;
  for (const [i, size] of parts.map((p) => p.length).sort((a, b) => a - b).entries()) {
    const share = Math.floor(room / (parts.length - i));
    if (size > share) {
      most = share;
      break;
    }
    room -= size;
  }
  return {
    diff: parts.map((p) => (p.length <= most ? p : `${p.slice(0, most)}\n(the rest of this file is not shown)\n`)).join(""),
    missing: parts.filter((p) => p.length > most || isBinary(p)).map(nameOf),
  };
}
export const missingText = (files, canRun) => (files.length ? [`These changed files are not in the diff below, or only in part (${canRun ? "look at them yourself, with git diff --text or by opening them" : "do not call them reviewed"}): ${JSON.stringify(files)}`] : []);
