// .pmaster/state/last-verified.json: what scripts/verify found VERIFIED in its newest finished run. The Stop hook does
// not run verify again for it (a verify may take longer than Claude Code waits for a hook).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { gitConfig } from "../git-config.mjs";
import { writeAtomic } from "../state-file.mjs";
import { git, gitEnv, resolveBase, whyNoBase } from "./git.mjs";

const fileOf = (root) => path.join(root, ".pmaster", "state", "last-verified.json");
// Which verify judged: in autonomous work only the frozen copy's own result counts for its Stop hook.
const VERIFY_FOLDER = import.meta.dirname;
const PROGRESS = /(^|\/)product\/features\/[^/]+\/progress\.md$/;

const hashOf = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

// One path as git would see it change: its content, whether it can be run, where a link points, and for a submodule or
// a repository inside the project its commit and its own files.
function entry(file) {
  const s = lstatSync(file, { throwIfNoEntry: false });
  if (!s) return "gone";
  if (s.isSymbolicLink()) return `link ${readlinkSync(file)} ${statSync(file, { throwIfNoEntry: false })?.isFile() ? hashOf(file) : ""}`;
  if (!s.isDirectory()) return `file ${s.mode & 0o111 ? "x" : "-"} ${hashOf(file)}`;
  if (existsSync(path.join(file, ".git"))) return `repository ${git(file, ["rev-parse", "HEAD"]).out} ${treeHash(file)}`;
  if (readdirSync(file).length) throw new Error(`git does not list the files in ${file}`);
  return "empty folder"; // a submodule that was not fetched
}

function treeHash(dir, skip) {
  // Not git() of git.mjs: it trims, and a file name may start with a space.
  const r = spawnSync("git", ["-c", "core.hooksPath=/dev/null", "-c", "core.fsmonitor=false", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: dir, env: gitEnv(dir), encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0 || r.stdout.includes("\uFFFD")) throw new Error(`cannot list the files in ${dir}`);
  const h = createHash("sha256");
  for (const f of [...new Set(r.stdout.split("\0").filter(Boolean))].sort()) if (!skip?.test(f)) h.update(`${f}\0${entry(path.join(dir, f))}\0`);
  return h.digest("hex");
}

// The whole repository's files as they are now, committed or not, without ignored ones and any feature's progress.md
// (verify and the hook write there). null when a file cannot be read.
export function contentNow(root) {
  try {
    return treeHash(git(root, ["rev-parse", "--show-toplevel"]).out, PROGRESS);
  } catch {
    return null;
  }
}

// contentBefore: contentNow when verify started. Files that changed while it ran were not all checked. Returns why the
// result will not count at the next stop, or null.
export function saveVerifiedContent(root, { commit, at, relRoot, mergeBase, contentBefore }) {
  const now = contentNow(root);
  const content = now === contentBefore ? now : null;
  writeAtomic(fileOf(root), `${JSON.stringify({ commit, at, root: relRoot, mergeBase, verifyFolder: VERIFY_FOLDER, content })}\n`);
  if (content) return null;
  return now === null || contentBefore === null
    ? "a file of the project could not be read"
    : "files changed while verify ran (if a check wrote them, add them to .gitignore)";
}

// The newest verdict counts: a run that is not VERIFIED takes back an earlier pass of the same content.
export const forgetVerifiedContent = (root) => rmSync(fileOf(root), { force: true });

// Whether this copy's verify found exactly what is there now VERIFIED: the same commit too, since the secret scan and
// the red check judge commits, and the base it would compare with now.
export function alreadyVerified(root) {
  let last, config = {};
  try {
    last = JSON.parse(readFileSync(fileOf(root), "utf8"));
  } catch {
    return false;
  }
  if (!last?.content || last.verifyFolder !== VERIFY_FOLDER) return false;
  try {
    config = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
  } catch {} // defaults, as verify does
  const { base, mergeBase, head } = resolveBase(root, gitConfig(config).mergeInto);
  if (!base && whyNoBase(root)) return false; // a run with --base HEAD passes there without a look at what was committed
  return head === last.commit && mergeBase === last.mergeBase && contentNow(root) === last.content;
}
