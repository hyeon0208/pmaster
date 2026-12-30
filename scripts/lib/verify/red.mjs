// Red check: a new acceptance item must have failed before its code existed (criterion and tests before the code).
// - Committed item: rerun it at the commit that first added it; it must fail there.
// - Uncommitted item (git.autoCommit false, git-modes): verify records its first real failure in .pmaster/state/red.json
//   with the sha256 of the changed test files. When it passes, that record must exist with the same verify command and
//   the same test files. When the tests changed since, the item is rerun with only the criteria and tests (as the judge
//   does): it must fail there, and the record moves to the new tests.
// - The judge does not read the author's record: --red-from-tests puts only the criteria and test files on HEAD and
//   reruns the item there (checkRedFromTests).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { updateJson } from "../state-file.mjs";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { filesAt, git, showAt, toTop } from "./git.mjs";
import { parse } from "./acceptance.mjs";
import { isToolError, LIMIT_SEC, removeTemp, sh, tail, timeoutReason } from "./run.mjs";
import { isTestFile } from "./test-count.mjs";

// The test the command names did not exist yet: that is a missing test, not a red result.
const NO_TESTS = [/No tests found for given includes/, /No test files found/, /could not find test files?/i, /no tests? (were )?found/i];

const ids = (text) => {
  const { doc } = parse(text ?? "");
  return new Set(Array.isArray(doc?.items) ? doc.items.map((i) => i?.id) : []);
};

// Items in the working tree that the merge-base did not have.
export function newItems({ top, rootRel, mergeBase, sets }) {
  const out = [];
  for (const set of sets) {
    const before = ids(showAt(top, mergeBase, toTop(rootRel, set.rel)));
    for (const item of set.items) if (!before.has(item.id)) out.push({ feature: set.feature, rel: set.rel, item });
  }
  return out;
}

// Existing criteria that were weakened since the merge-base: a changed verify command, a removed item, or a removed
// acceptance.json. Changing or dropping an approved criterion is a human decision (agent-flow AF6).
export function weakenedCriteria({ top, rootRel, mergeBase, sets }) {
  const out = [];
  const prefix = rootRel ? `${rootRel}/` : "";
  const current = new Map(sets.map((s) => [s.rel, s]));
  const baseFiles = filesAt(top, mergeBase, `${prefix}product/features`)
    .filter((f) => /\/acceptance\.json$/.test(f))
    .map((f) => f.slice(prefix.length));
  for (const rel of baseFiles) {
    const { doc } = parse(showAt(top, mergeBase, toTop(rootRel, rel)) ?? "");
    const before = Array.isArray(doc?.items) ? doc.items.filter((i) => i && typeof i.id === "string") : [];
    const feature = rel.split("/").at(-2);
    const set = current.get(rel);
    const now = new Map((set?.items ?? []).map((i) => [i.id, i.verify]));
    for (const item of before) {
      if (!now.has(item.id)) out.push({ feature, id: item.id, kind: "removed", was: item.verify });
      else if (now.get(item.id) !== item.verify) out.push({ feature, id: item.id, kind: "changed", was: item.verify, now: now.get(item.id) });
    }
  }
  return out;
}

function introducingCommit(top, mergeBase, file, id) {
  const commits = git(top, ["rev-list", "--reverse", `${mergeBase}..HEAD`, "--", file]).out.split("\n").filter(Boolean);
  return commits.find((c) => ids(showAt(top, c, file)).has(id)) ?? null;
}

// Copy-on-write where the disk can (APFS, then GNU cp). "/." copies what a linked node_modules leads to.
const COPY = ["-cR", "-R --reflink=auto", "-R"].map((how) => `{ rm -rf "$DST"; cp ${how} "$SRC/." "$DST"; }`).join(" || ");

// Folders of the checkout, relative to it, that have a node_modules in the project now and none of their own.
function packageFolders(root, wtRoot, rel = ".") {
  const here = path.join(rel, "node_modules");
  // lstat: a node_modules link that is in git is there, also when it leads nowhere.
  const own = existsSync(path.join(root, here)) && !lstatSync(path.join(wtRoot, here), { throwIfNoEntry: false }) ? [rel] : [];
  const inside = readdirSync(path.join(wtRoot, rel), { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "node_modules" && e.name !== ".git");
  return [...own, ...inside.flatMap((e) => packageFolders(root, wtRoot, path.join(rel, e.name)))];
}

const isIn = (dir, file) => file === dir || file.startsWith(dir + path.sep);

// All links below a folder. A link to a folder is not followed (readdirSync with recursive does): it may lead into the project.
const linksIn = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const file = path.join(dir, e.name);
  return e.isDirectory() ? linksIn(file) : e.isSymbolicLink() ? [file] : [];
});

// Where the links in a copied node_modules lead that leave the installed ones: { from: its folder, to: the installed
// target, own: in the checkout it leads to the same place, a package of the project (npm workspaces, file:) }.
function linksOut({ project, root, wtRoot }, folders, rel) {
  const copy = path.join(wtRoot, rel, "node_modules");
  const at = (folder) => path.join(realpathSync(root), folder, "node_modules");
  const installed = realpathSync(path.join(root, rel, "node_modules"));
  const moved = installed !== at(rel); // a node_modules that is a link itself: from its copy, links lead elsewhere
  const homes = moved ? [installed] : folders.map(at);
  return linksIn(copy).flatMap((link) => {
    const text = readlinkSync(link);
    const to = path.resolve(installed, path.relative(copy, path.dirname(link)), text);
    if (!path.isAbsolute(text) && homes.some((home) => isIn(home, to))) return [];
    const own = !path.isAbsolute(text) && !moved && isIn(project, to) && (!existsSync(to) || realpathSync(to) === to);
    return [{ from: path.join(realpathSync(root), rel), to, own }];
  });
}

// These stay where they are. No package needs the first ones. It may need the others: secrets, databases of this computer,
// and build output with the name of a test report.
const UNNEEDED = /^(node_modules|\.git|\.pmaster|\.next|\.turbo|\.cache|\.DS_Store|.*\.(log|tsbuildinfo))$/;
const HELD_BACK = new RegExp(`^(${[
  "coverage", "\\.env.*", "\\.(npmrc|yarnrc\\.yml|netrc|pgpass|pypirc|git-credentials|htpasswd|ssh|aws|azure|docker|kube|gnupg|vercel|firebase)", "id_(rsa|dsa|ecdsa|ed25519)",
  ".*\\.(pem|key|p12|pfx|p8|ppk|jks|keystore|kdbx|tfvars|tfstate(\\.backup)?)", ".*\\.(db|db3|sqlite|sqlite3)(-\\w+)?",
].join("|")})$`, "i");
// So does what has such a name or lies in a folder with one, unless it is code: dist/credentials/index.js is build output, and
// so is its package.json. The folders of a package that a bundler put there (node_modules/@acme/credentials) do not count.
const SECRET = /secret|credential|service[-_]?account|adminsdk|^(certs?|certificates?)$/i;
const CODE = /(^package\.json|\.([cm]?[jt]sx?|map|css))$/i;
function isHeldBack(parts) {
  if (parts.some((name) => HELD_BACK.test(name))) return true;
  const file = parts.at(-1);
  const bundled = parts.indexOf("node_modules");
  const folders = parts.slice(0, bundled < 0 ? -1 : bundled);
  return !CODE.test(file) && [...folders, file].some((name) => SECRET.test(name));
}

// Build output lies in a folder where git has no file but one that keeps the folder, or beside the source of the same name.
// Any other file of a package that git does not have was put there by hand or by a program: settings, keys, a database.
const PLACEHOLDER = /^\.(gitkeep|keep|gitignore)$/;
const COMPILED = /(\.d\.[cm]?ts|\.[cm]?jsx?)(\.map)?$/;
const withoutEnding = (file) => file.replace(/(\.d)?\.[cm]?[jt]sx?(\.map)?$/, "");
function outputOf(tracked) {
  const folders = new Set(); // with a file of git in them or below
  for (const f of tracked) {
    if (PLACEHOLDER.test(path.basename(f))) continue;
    for (let dir = path.dirname(f); !folders.has(dir); dir = path.dirname(dir)) folders.add(dir);
  }
  const sources = new Set(tracked.filter((f) => /\.([cm]?ts|[jt]sx)$/.test(f)).map(withoutEnding));
  return (f) => !folders.has(path.dirname(f)) || (COMPILED.test(f) && sources.has(withoutEnding(f)));
}

// The packages of the project that the copies lead to are there as the commit has them, without the build output that git
// does not have. It is brought for those that did not change since the commit, nor anything they lead to: any other may
// already hold the code that the criterion waits for. So may what is brought, when it is made from files elsewhere
// (runInWorktree looks again). Returns { whole: no file that a package may need is missing, brought: some output was,
// behind: some output of a package was not, kept: the packages with files that stayed because of what they are or because
// verify may not read them }, or { failed } as bringNodeModules does.
async function bringBuildOutput({ top, project, wt, commit, onStart }, links) {
  const list = (args, to) => { // null: git cannot tell
    const r = git(top, ["--literal-pathspecs", "ls-files", "-z", ...args, "--", path.relative(project, to) || "."]);
    return r.ok ? r.out.split("\0").filter(Boolean) : null;
  };
  const own = [...new Set(links.filter((l) => l.own && existsSync(l.to)).map((l) => l.to))];
  const same = (paths) => git(top, ["diff", "--quiet", commit, "--", ...paths]).ok;
  const config = same([":(top,glob)tsconfig*.json"]); // of the whole project: another one builds something else
  const changed = new Set(own.filter((to) => !config || !same([`:(top,literal)${path.relative(project, to)}`]) || list(["--others", "--exclude-standard"], to)?.length !== 0));
  for (let size = -1; size !== changed.size; ) {
    size = changed.size;
    for (const l of links) if (changed.has(l.to)) changed.add(l.from);
  }
  // The packages can read any other file of the project, too: .env, a client that a tool wrote.
  const others = own.length ? list(["--others", "--directory", "--no-empty-directory"], project)?.filter((f) => !UNNEEDED.test(path.basename(f)) && !own.some((to) => isIn(to, path.join(project, f)))) : [];
  let whole = true;
  const kept = [];
  const copies = [];
  for (const to of own) {
    const rel = path.relative(project, to);
    const parts = (f) => path.relative(rel, f).split(path.sep);
    // A bundler can write packages into the build output. A node_modules of a folder with a package.json has its copy.
    const inOutput = (name, i, all) => name === "node_modules" && i > 0 && !existsSync(path.join(wt, rel, ...all.slice(0, i + 1)));
    const needed = list(["--others"], to)?.filter((f) => !parts(f).some((name, i, all) => UNNEEDED.test(name) && !inOutput(name, i, all)));
    const tracked = list([], to);
    const isOutput = tracked && outputOf(tracked);
    const files = isOutput && needed?.filter((f) => isOutput(f) && !isHeldBack(parts(f)));
    const submodule = /^160000 /m.test(git(top, ["--literal-pathspecs", "ls-files", "-s", "--", rel || "."]).out); // empty in a new checkout
    const noPackages = existsSync(path.join(to, "node_modules")) && !existsSync(path.join(wt, rel, "node_modules"));
    if (needed && files && needed.length !== files.length) kept.push(rel || ".");
    if (needed?.length !== files?.length || submodule || noPackages) whole = false;
    // Not brought either: a repository in it ("name/"), and a package that holds the folder that links to it (the project).
    const stays = !files || changed.has(to) || files.some((f) => f.endsWith("/")) || links.some((l) => l.to === to && isIn(to, l.from));
    if (stays) whole &&= files?.length === 0;
    else if (files.length) copies.push({ rel, files });
  }
  const copied = await copyOutput({ top, wt, onStart }, copies);
  if (copied.failed) return copied;
  if (copied.unread.length) whole = false;
  return { whole: whole && others?.length === 0, brought: copies.length > 0, behind: !whole, kept: [...new Set([...kept, ...copied.unread])] };
}

const COPY_FILES = path.join(import.meta.dirname, "copy-files.mjs");

// Copies the files of all packages in one go, with the limit of a node_modules. unread: the packages with a
// file that verify may not read.
async function copyOutput({ top, wt, onStart }, copies) {
  if (!copies.length) return { unread: [] };
  const names = copies.toSorted((a, b) => b.files.length - a.files.length).map((c) => c.rel);
  const what = `the build output of ${names.slice(0, 3).join(", ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""}`;
  onStart?.("red-copy-build-output", `copy ${what}`);
  const LIST = path.join(path.dirname(wt), "build-output"); // beside the checkout
  writeFileSync(LIST, [...new Set(copies.flatMap((c) => c.files))].join("\0")); // a package inside another one: git lists its files for both
  const r = await sh('exec "$NODE" "$COPY_FILES"', wt, 600, { NODE: process.execPath, COPY_FILES, LIST, FROM: top, TO: wt });
  if (r.timedOut || (r.status !== 0 && r.status !== 20)) return { failed: { what, check: "Check the free disk space.", r } };
  const left = new Set(r.status === 20 ? readFileSync(LIST, "utf8").split("\0") : []);
  return { unread: copies.filter((c) => c.files.some((f) => left.has(f))).map((c) => c.rel) };
}

// node_modules folders are not in git, so the old commit gets the current ones, and its tests can run.
// - copy: where Next.js is installed (it refuses packages linked from outside the project) or a folder two or more
//   levels deep has packages, every folder gets a copy. No link in it is changed and none leads to the project, so what a
//   criterion writes stays in the checkout, and it does not see code that is newer than the commit.
// - Otherwise the project and the folders right under it get a link, and deeper ones nothing.
// Returns { whole: nothing the project has is missing, brought: build output came along, behind: some stayed behind,
// folders: those with a node_modules, kept: see bringBuildOutput }, or { failed: { what, check, r } } when a copy did not
// work. With output false no build output comes along.
async function bringNodeModules({ top, rootRel, root, wt, wtRoot, commit, copy, output = true, onStart }) {
  const folders = packageFolders(root, wtRoot);
  const near = folders.filter((rel) => !rel.includes(path.sep));
  if (!copy || (near.length === folders.length && !folders.some((rel) => existsSync(path.join(root, rel, "node_modules", "next"))))) {
    for (const rel of near) symlinkSync(path.join(root, rel, "node_modules"), path.join(wtRoot, rel, "node_modules"), "dir");
    return { whole: true };
  }
  for (const rel of folders) {
    onStart?.("red-copy-node_modules", `copy ${path.join(rel, "node_modules")}`);
    const r = await sh(COPY, wtRoot, 600, { SRC: path.join(root, rel, "node_modules"), DST: path.join(wtRoot, rel, "node_modules") });
    if (r.status !== 0 || r.timedOut) return { failed: { what: `node_modules of ${rel}`, check: "Check the free disk space and that npm ci works there.", r } };
  }
  const project = realpathSync(top);
  const links = folders.flatMap((rel) => linksOut({ project, root, wtRoot }, folders, rel));
  if (!output) return { whole: false };
  let built;
  try {
    built = await bringBuildOutput({ top, project, wt, commit, onStart }, links);
  } catch (e) {
    return { failed: { what: "the build output of the project's packages", check: "Check the free disk space.", r: { output: e.message } } };
  }
  if (built.failed) return built;
  // One install for several folders, through a node_modules that is a link itself, is not one any more in the copies.
  const apart = new Set(folders.map((rel) => realpathSync(path.join(root, rel, "node_modules")))).size === folders.length;
  // npm puts packages of a workspace above the project when that is a folder of the repository.
  const above = rootRel.split("/").some((_, i, parts) => rootRel && existsSync(path.join(top, ...parts.slice(0, i), "node_modules")));
  return { whole: built.whole && apart && !above && links.every((l) => l.own), brought: built.brought, behind: built.behind, folders, kept: built.kept };
}

// Vite, about a package without its build output. Where none stayed behind, its code is not written yet: red.
const NO_OUTPUT = /Failed to resolve entry for package "/;

// What a run at a commit or in a test-only copy means for the red check.
function judgeRun(r, where, behind = false) {
  // First: a hang says neither that the item passed nor that it failed there.
  if (r.timedOut) return { status: "inconclusive", timedOut: r.timedOut, reason: `${timeoutReason(r.timedOut)}. At ${where}; a hang is not a red result: a test for a hang needs its own shorter limit, so that it fails.` };
  if (r.status === 0) return { status: "fail", reason: `already passed at ${where}. Write the criterion and a failing test before the implementation.` };
  if (NO_TESTS.some((re) => re.test(r.output))) return { status: "fail", reason: `its test did not exist yet at ${where}. Write the criterion together with a failing test, then the implementation.` };
  if (isToolError(r.status, r.output) || (behind && NO_OUTPUT.test(r.output))) return { status: "inconclusive", reason: `could not run at ${where} (tool problem, not a red result). Run scripts/doctor.` };
  return { status: "pass" };
}

// What Next.js says when its packages are linked from outside the project: it did not start, so a pass says nothing (16.4, then
// 15.5 to 16.2).
const NEXT_REFUSED = /Could not find the Next\.js package|points out of the filesystem root/;

// Vite, Rollup, esbuild and webpack, about a package that is not installed there. They say the same about code that is not
// written yet, by a name that stands for a folder ("~/cart"): only a name that is installed in the project is a package.
const NO_PACKAGE = /(?:Failed to resolve import|Could not resolve|Can't resolve) ["']((?:@[^/"']+\/)?[^./"'][^/"']*)/g;

// Runs each item of a group at a commit, with copies of the packages where links do not do (bringNodeModules). The copies
// can be wrong in two ways. What they may have wrong runs in a second checkout with links, too:
// - Something is missing beside them, and the item fails: it already passed when it passes with links, and is red when it
//   fails there and could not run with the copies.
// - The build output that came along holds the new code, and the item passes: it is red when it fails with the copies
//   alone and with links, there not for a missing package. One run is not enough: with links a deep folder has no packages.
//   When Next.js refuses the links, the copies alone decide in the same way, but not when a file is missing there: that
//   may be the build output itself.
async function runInWorktree(run, results) {
  const { whole, brought, folders = [], kept = [], rows } = await runOnce({ ...run, copy: true });
  const installed = (name) => folders.some((rel) => existsSync(path.join(run.root, rel, "node_modules", name)));
  const lacks = (r) => [...r.output.matchAll(NO_PACKAGE)].some(([, name]) => installed(name));
  const find = (list, n) => list.find((r) => r.feature === n.feature && r.id === (n.item?.id ?? n.id));
  const again = async (some, how) => (some.length ? (await runOnce({ ...run, ...how, group: run.group.filter((n) => find(some, n)) })).rows : []);
  const failed = whole ? [] : rows.filter((r) => r.exitCode !== 0 && !r.timedOut);
  const alone = await again(brought ? rows.filter((r) => r.exitCode === 0) : [], { copy: true, output: false });
  const linked = await again([...failed, ...alone.filter((r) => r.exitCode !== 0 && !r.timedOut)], { copy: false });
  const deep = folders.some((rel) => rel.includes(path.sep));
  for (const first of rows) {
    const bare = find(alone, first);
    const second = find(linked, first);
    if (!bare && !second) {
      results.push(first);
      continue;
    }
    const refused = NEXT_REFUSED.test(second?.output);
    const passed = second?.exitCode === 0 && !refused;
    let verdict = first;
    if (passed || (first.status === "inconclusive" && second?.status === "pass")) verdict = second;
    else if (first.exitCode === 0 && second) {
      const last = refused ? bare : second;
      const noFile = refused && /ENOENT|Cannot find module/.test(last.output);
      if (last.status === "pass" && !lacks(last) && !noFile) verdict = last;
    }
    const part = (r, what) => (r ? `== ${what}${r === verdict ? " (the verdict)" : ""}\n${r.output ?? r.reason}\n` : "");
    // Red, but nothing tells whether that is for a file that stayed: links give a deep folder no packages, and Next.js refuses them.
    const unsure = verdict.status === "pass" && kept.length && (deep || refused) ? { kept } : {};
    results.push({ ...verdict, ...unsure, output: part(first, "with a copy of node_modules") + part(bare, "with a copy of node_modules, without build output") + part(second, "with node_modules linked") });
  }
}

// One detached worktree of commit; prepare(wtRoot) may add files first. Returns a result row for each item.
async function runOnce({ top, rootRel, root, commit, group, where, prepare, onStart, copy, output }) {
  const undecided = (row) => ({ whole: true, rows: group.map((n) => ({ feature: n.feature, id: n.item.id, commit, status: "inconclusive", ...row })) });
  const temp = mkdtempSync(path.join(tmpdir(), "pmx-red-")); // only this user can look into it
  const wt = path.join(temp, path.basename(temp));
  const added = git(top, ["worktree", "add", "--detach", "-q", wt, commit]);
  if (!added.ok) {
    removeTemp(temp);
    return undecided({ reason: `could not check out ${commit.slice(0, 7)} for the red check: ${added.err}` });
  }
  // Also when verify is stopped here (process.exit in main.mjs runs no finally).
  const remove = () => {
    git(top, ["worktree", "remove", "--force", wt]);
    if (existsSync(wt)) spawnSync("chmod", ["-R", "u+w", wt]); // a read-only folder in a copied node_modules keeps git from removing it
    removeTemp(temp);
  };
  process.once("exit", remove);
  try {
    const wtRoot = path.join(wt, rootRel);
    prepare?.(wtRoot);
    const { whole, brought, behind, folders, kept, failed } = await bringNodeModules({ top, rootRel, root, wt, wtRoot, commit, copy, output, onStart });
    if (failed) {
      const { what, check, r } = failed;
      const why = r.timedOut ? timeoutReason(r.timedOut) : `${tail(r.output, 3).replaceAll("\n", " | ")}. ${check}`;
      return undecided({ timedOut: r.timedOut, reason: `could not copy ${what} for the red check: ${why}`, output: r.output });
    }
    const rows = [];
    for (const n of group) {
      // The current command runs there, so a command cannot be swapped after the red run.
      onStart?.(`red-${n.feature}-${n.item.id}`, n.item.verify);
      const r = await sh(n.item.verify, wtRoot, LIMIT_SEC);
      rows.push({ feature: n.feature, id: n.item.id, commit, ...judgeRun(r, where, behind), exitCode: r.status, output: r.output });
    }
    return { whole, brought, folders, kept, rows };
  } finally {
    process.off("exit", remove);
    remove();
  }
}

// Files that belong with the tests, not the implementation: test files, test folders and their resources or fixtures,
// spec files and test runner configs. The red record hashes them, land puts them in the first (red) commit with the
// criteria, and --red-from-tests copies them. One definition, so the three agree.
const TEST_SIDE = [
  /(^|\/)(test|tests|__tests__|spec|specs|e2e|fixtures|testdata|test-fixtures)\//,
  /(^|\/)src\/[A-Za-z]*[Tt]est[A-Za-z]*\//, // src/test, src/integrationTest, src/testFixtures
  /\.(test|spec)\.[cm]?[jt]sx?$/,
  /(^|\/)(vitest|jest|playwright)\.config\.[cm]?[jt]s$/,
];
export const isCriteria = (f) => /(^|\/)product\/features\/[^/]+\/acceptance\.json$/.test(f);
export const isTestSide = (f) => isTestFile(f) || TEST_SIDE.some((re) => re.test(f));

export const redFile = (root) => path.join(root, ".pmaster", "state", "red.json");
const readRecords = (root) => {
  try {
    return JSON.parse(readFileSync(redFile(root), "utf8")).items ?? {};
  } catch {
    return {};
  }
};
const sha = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
// Changed test-side files (relative to root) that exist now, with their sha256.
function testHashes(root, changed) {
  return Object.fromEntries(changed.filter((f) => isTestSide(f) && existsSync(path.join(root, f))).sort().map((f) => [f, sha(path.join(root, f))]));
}
const differing = (tests, root) => Object.entries(tests).filter(([f, h]) => !existsSync(path.join(root, f)) || sha(path.join(root, f)) !== h).map(([f]) => f);

// Uncommitted items: judge from this run's acceptance results and the record; write the record on a real failure.
async function checkRecorded({ top, rootRel, root, items, runs, changed, onStart }, results) {
  const records = readRecords(root);
  const wrote = new Set(); // keys this run recorded; only these are merged into the file (parallel runs keep theirs)
  const rerun = []; // passed, but its tests are not the ones seen failing
  for (const n of items) {
    const key = `${n.feature}/${n.item.id}`;
    const run = runs.get(key);
    const rec = records[key];
    const base = { feature: n.feature, id: n.item.id, commit: null };
    if (!run) continue;
    if (run.status === "fail") {
      const verdict = judgeRun({ status: run.exitCode ?? 1, output: run.output ?? "" }, "this run");
      if (verdict.status !== "pass") {
        results.push({ ...base, ...verdict, writing: true, reason: `${verdict.reason.replace(/^its test did not exist yet at this run\. /, "its test does not exist yet, so this failure is not recorded as red. ")}` });
        continue;
      }
      // First real failure, or a failure with different tests: record it. A failure with the recorded tests keeps the
      // record (the tests are red; what fails now is the implementation).
      const same = rec && rec.verify === n.item.verify && differing(rec.tests, root).length === 0 && Object.keys(testHashes(root, changed)).every((f) => f in rec.tests);
      if (!same) {
        records[key] = { verify: n.item.verify, exitCode: run.exitCode, at: new Date().toISOString(), tests: testHashes(root, changed) };
        wrote.add(key);
      }
      results.push({ ...base, status: "pass", recorded: !same, reason: same ? "red recorded earlier with these tests" : "failing run recorded (red)" });
      continue;
    }
    if (run.status !== "pass" && run.status !== "flaky") continue;
    if (!rec) {
      results.push({ ...base, status: "fail", reason: "passed without a failing run first. Uncommitted criteria need their test to fail in a verify run before the implementation (write the test, run scripts/verify, then implement)." });
    } else if (rec.verify !== n.item.verify) {
      results.push({ ...base, status: "fail", reason: `its verify command changed after the failing run ("${rec.verify}"). Make it fail again with the current command before the implementation.` });
    } else {
      // Recorded tests that changed since, and test files the failing run did not have (added later).
      const now = Object.keys(testHashes(root, changed));
      const unseen = [...differing(rec.tests, root), ...now.filter((f) => !(f in rec.tests))];
      if (unseen.length) rerun.push({ n, base, key, unseen });
      else results.push({ ...base, status: "pass", reason: `failed at ${rec.at} with the same tests` });
    }
  }
  const reruns = await checkRedFromTests({ top, rootRel, root, items: rerun.map((x) => x.n), changed, onStart });
  for (const { n, base, key, unseen } of rerun) {
    const r = reruns.find((x) => x.feature === n.feature && x.id === n.item.id);
    const why = `test files changed after the failing run: ${unseen.join(", ")}`;
    if (r.status === "pass") {
      records[key] = { verify: n.item.verify, exitCode: r.exitCode, at: new Date().toISOString(), tests: testHashes(root, changed) };
      wrote.add(key);
      results.push({ ...base, status: "pass", reason: `${why}; they fail without the implementation`, kept: r.kept });
    } else results.push({ ...base, status: r.status, timedOut: r.timedOut, reason: `${why}; rerun without the implementation: ${r.reason}`, output: r.output });
  }
  if (wrote.size) {
    updateJson(redFile(root), (cur) => ({ items: { ...(cur?.items ?? {}), ...Object.fromEntries([...wrote].map((k) => [k, records[k]])) } }));
  }
}

// Judge (plan D1): uncommitted items rerun on HEAD with only the changed criteria and test files copied in.
export async function checkRedFromTests({ top, rootRel, root, items, changed, onStart }) {
  const results = [];
  if (!items.length) return results;
  const files = changed.filter((f) => (isTestSide(f) || isCriteria(f)) && existsSync(path.join(root, f)));
  const prepare = (wtRoot) => {
    for (const f of files) {
      mkdirSync(path.dirname(path.join(wtRoot, f)), { recursive: true });
      copyFileSync(path.join(root, f), path.join(wtRoot, f));
    }
  };
  await runInWorktree({ top, rootRel, root, onStart, commit: git(top, ["rev-parse", "HEAD"]).out, group: items, where: "HEAD with only the criteria and test files", prepare }, results);
  return results;
}

// runs: Map "feature/id" -> this run's acceptance result; changed: paths relative to root; onStart(name, command).
export async function checkRed({ top, rootRel, root, mergeBase, items, runs = new Map(), changed = [], fromTests = false, onStart }) {
  const results = [];
  const byCommit = new Map();
  const uncommitted = [];
  for (const n of items) {
    const commit = introducingCommit(top, mergeBase, toTop(rootRel, n.rel), n.item.id);
    if (!commit) {
      uncommitted.push(n);
      continue;
    }
    if (!byCommit.has(commit)) byCommit.set(commit, []);
    byCommit.get(commit).push(n);
  }
  if (fromTests) results.push(...(await checkRedFromTests({ top, rootRel, root, items: uncommitted, changed, onStart })));
  else await checkRecorded({ top, rootRel, root, items: uncommitted, runs, changed, onStart }, results);
  for (const [commit, group] of byCommit) await runInWorktree({ top, rootRel, root, onStart, commit, group, where: `${commit.slice(0, 7)}, the commit that added it` }, results);
  return results;
}
