// How a change becomes the text that reviewers get, and what they are told is not in it: shared by scripts/review,
// scripts/cross-review and the autonomous runner (local-review-real, shared-git-state).
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { gitEnv, PATCH, REAL_COMMITS } from "../verify/git.mjs";

// What git answers, null when it fails. No fsmonitor: its answer decides which files git looks at. Names always from the top.
export const gitWith = (input, root, ...args) => {
  const r = spawnSync("git", ["-c", "core.fsmonitor=false", "-c", "core.quotePath=false", "-c", "diff.relative=false", ...args], { cwd: root, env: gitEnv(root), input, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};
const git = (root, ...args) => gitWith("", root, ...args);
export const pathspec = (files) => files.map((f) => `:(top,literal)${f}`); // git lists changed files from the top

// What work(marked) returns, when the git it runs in a person's folder looks at every file there. A repository can have marks
// that keep git from looking at a file (marked: those files), and they are in its index: so git gets an index of the same
// files without them. Only a file that a sparse checkout left out keeps its mark. null when no such index can be made.
export function inOwnIndex(root, work) {
  const top = git(root, "rev-parse", "--show-toplevel")?.replace(/\n$/, "");
  const listed = top && git(top, "ls-files", "-s", "-v", "-z");
  if (typeof listed !== "string") return null;
  const files = listed.split("\0").filter(Boolean).map((l) => ({ mark: l[0], entry: l.slice(2), name: l.slice(l.indexOf("\t") + 1) }));
  const sparse = git(top, "config", "--type=bool", "core.sparseCheckout")?.trim() === "true";
  const left = new Set(files.filter(({ mark, name }) => sparse && /s/i.test(mark) && !existsSync(path.join(top, name))).map((f) => f.name));
  const marked = files.filter((f) => /[a-zS]/.test(f.mark) && !left.has(f.name)).map((f) => f.name);
  const before = process.env.GIT_INDEX_FILE;
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-index-"));
  process.env.GIT_INDEX_FILE = path.join(dir, "index");
  try {
    if (gitWith(files.map((f) => `${f.entry}\0`).join(""), top, "update-index", "-z", "--index-info") === null) return null;
    if (left.size && gitWith([...left].map((f) => `${f}\0`).join(""), top, "update-index", "--skip-worktree", "-z", "--stdin") === null) return null;
    git(top, "update-index", "-q", "--refresh"); // only so that git reads each file once
    return work(marked);
  } finally {
    if (before === undefined) delete process.env.GIT_INDEX_FILE;
    else process.env.GIT_INDEX_FILE = before;
    rmSync(dir, { recursive: true, force: true });
  }
}

// Git shows every file as text, also one that holds bytes git takes for a binary file's, but for these kinds, where it looks
// for itself.
export const NO_TEXT = [
  "png jpg jpeg gif webp avif heic tif tiff bmp ico icns psd woff woff2 ttf otf eot mp3 mp4 m4a mov webm ogg wav",
  "pdf doc docx xls xlsx ppt pptx zip gz tgz bz2 xz zst 7z jar war aar apk ipa class pyc wasm o a so dylib dll exe",
  "bin dat db sqlite lockb keystore jks p12 pfx der gpg kdbx",
].join(" ").split(" ");
const isBinary = (f) => NO_TEXT.includes(path.extname(f).slice(1).toLowerCase());

// The files that a commit's .gitattributes keep out of diffs, whatever the working folder and this computer say of them:
// asked in an empty repository that only borrows the objects. A git older than 2.40 cannot say; then none.
export function keptOut(root, commit, files) {
  const objects = git(root, "rev-parse", "--path-format=absolute", "--git-path", "objects")?.trim();
  if (!files.length || !objects) return new Set();
  const dir = mkdtempSync(path.join(os.tmpdir(), "pmx-attributes-"));
  try {
    const none = Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"));
    const env = { ...Object.fromEntries(none), ...REAL_COMMITS, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_ATTR_NOSYSTEM: "1" };
    const own = (more, ...args) => spawnSync("git", ["-c", "core.attributesFile=/dev/null", ...args], { cwd: dir, input: files.join("\0"), encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: { ...env, ...more } });
    own({}, "init", "-q", "--bare", "--template=", `--object-format=${git(root, "rev-parse", "--show-object-format")?.trim()}`, dir);
    const said = own({ GIT_DIR: dir, GIT_OBJECT_DIRECTORY: objects }, "check-attr", "-z", "--stdin", `--source=${commit}`, "diff");
    return new Set(said.status === 0 ? [...said.stdout.matchAll(/([^\0]*)\0diff\0unset\0/g)].map(([, f]) => f) : []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The patch of these files of the working folder against a commit, the same whatever this computer's git is set to.
// kept: those the commit keeps out of diffs, which are not in it. hidden: those a plain git diff shows no content of here.
// null when git cannot show the change.
export function patchOfFolder(root, base, files) {
  if (!files.length) return { patch: "", kept: [], hidden: [] };
  const diff = (options, some) => (some.length ? git(root, "diff", ...PATCH, ...options, "--merge-base", base, "--", ...pathspec(some)) : "");
  const rows = diff(["--numstat", "--no-renames", "-z"], files);
  if (rows === null) return null;
  const hidden = rows.split("\0").filter((row) => row.startsWith("-\t-\t")).map((row) => row.slice(4));
  const out = keptOut(root, base, files);
  const asText = hidden.filter((f) => !out.has(f) && !isBinary(f));
  const parts = [diff([], files.filter((f) => !out.has(f) && !asText.includes(f))), diff(["--text"], asText)];
  return parts.includes(null) ? null : { patch: parts.join(""), kept: files.filter((f) => out.has(f)), hidden };
}

// A file that git does not know yet, as a part of a patch.
export const newFile = (f, text) => `diff --git a/${f} b/${f}\n--- new file ${f}\n${text.replace(/\n$/, "").split("\n").map((l) => `+${l}\n`).join("")}`;

// A patch for the secret scan: as it is, and the text after and before the change without the marks of a patch, which can
// keep a secret from being seen.
export function toScan(patch) {
  const side = (other) => patch.split("\n").filter((l) => !l.startsWith(other)).map((l) => l.replace(/^[-+ ]/, "")).join("\n");
  return [patch, side("-"), side("+")].join("\n").replaceAll("\0", "");
}

// A patch as the reviewers are given it. diff: every file's part, the longest ones cut to one length when all of it is too
// long for a prompt. missing: the changed files that are cut, or that git shows as binary ones. Without NUL bytes, which say
// nothing to a reader.
const CHARS = 400_000;
export function givenOf(patch) {
  const parts = patch.replaceAll("\0", "").split(/(?<=\n)(?=diff --git )/);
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
  const lines = (p) => p.split("\n");
  const binary = (l) => l.startsWith("Binary files ") && l.endsWith(" differ");
  const whole = (p) => p.length <= most && !lines(p).some(binary);
  const name = (p) => lines(p)[0].replace(/^diff --git /, "").replace(/^a\/(.+) b\/\1$/, "$1");
  return {
    diff: parts.map((p) => (p.length <= most ? p : `${p.slice(0, most)}\n(the rest of this file is not shown)\n`)).join(""),
    missing: parts.filter((p) => !whole(p)).map(name),
  };
}
export const missingText = (files, canRun) => (files.length ? [`These changed files are not in the diff below, or only in part (${canRun ? "look at them yourself, with git diff --text or by opening them" : "do not call them reviewed"}): ${JSON.stringify(files)}`] : []);
