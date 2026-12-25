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
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { filesAt, git, showAt, toTop } from "./git.mjs";
import { parse } from "./acceptance.mjs";
import { isToolError, removeTemp, sh, tail, timeoutReason } from "./run.mjs";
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

// Links in the copied node_modules of a folder that lead out of the installed ones, to a package of the project (npm
// workspaces, file:) or elsewhere: { link, to: where the installed one leads }.
function linksOut({ root, wtRoot }, folders, rel) {
  const copy = path.join(wtRoot, rel, "node_modules");
  const at = (folder) => path.join(realpathSync(root), folder, "node_modules");
  const installed = realpathSync(path.join(root, rel, "node_modules"));
  const homes = installed === at(rel) ? folders.map(at) : [installed]; // from a linked node_modules the others are not where its links say
  return readdirSync(copy, { recursive: true, withFileTypes: true }).filter((e) => e.isSymbolicLink()).flatMap((e) => {
    const link = path.join(e.parentPath, e.name);
    const text = readlinkSync(link);
    const to = path.resolve(installed, path.relative(copy, e.parentPath), text);
    const stays = !path.isAbsolute(text) && homes.some((home) => to.startsWith(home + path.sep));
    return stays ? [] : [{ link, to }];
  });
}

// node_modules folders are not in git; every folder of the old commit gets the current one, so its tests can run.
// Nothing else comes from the project: a build output there may already hold the code that the criterion waits for.
// - copyAll, where Next.js is installed: a copy of each one, since Next.js refuses packages linked from outside.
// - Otherwise links for the project and the folders right under it. Deeper ones are copies, so that what a criterion
//   writes there does not reach the installed packages; their links out lead to where the installed ones lead.
// Returns { partial: the copies of all are not the same as the install }, or { failed: { folder, r } }.
async function bringNodeModules({ root, wtRoot, copyAll, onStart }) {
  const folders = packageFolders(root, wtRoot);
  const all = copyAll && folders.some((rel) => existsSync(path.join(root, rel, "node_modules", "next")));
  // One install may serve several folders, through a node_modules that is a link itself: copies of it are not one any more.
  const installed = new Map(folders.map((rel) => [rel, realpathSync(path.join(root, rel, "node_modules"))]));
  const near = folders.filter((rel) => !rel.includes(path.sep));
  const linked = all ? [] : folders.filter((rel) => near.some((n) => installed.get(n) === installed.get(rel)));
  const copied = folders.filter((rel) => !linked.includes(rel));
  for (const rel of folders) {
    const src = path.join(root, rel, "node_modules");
    const dst = path.join(wtRoot, rel, "node_modules");
    if (linked.includes(rel)) {
      symlinkSync(src, dst, "dir");
      continue;
    }
    onStart?.("red-copy-node_modules", `copy ${path.join(rel, "node_modules")}`);
    const r = await sh(COPY, wtRoot, 600, { SRC: src, DST: dst });
    if (r.status !== 0 || r.timedOut) return { failed: { folder: rel, r } };
  }
  const out = copied.flatMap((rel) => linksOut({ root, wtRoot }, folders, rel));
  if (all) return { partial: out.length > 0 || new Set(installed.values()).size < folders.length };
  for (const { link, to } of out) {
    chmodSync(path.dirname(link), 0o755); // a package may have read-only folders
    rmSync(link);
    symlinkSync(to, link);
  }
  return { partial: false };
}

// What a run at a commit or in a test-only copy means for the red check.
function judgeRun(r, where) {
  // First: a hang says neither that the item passed nor that it failed there.
  if (r.timedOut) return { status: "inconclusive", timedOut: r.timedOut, reason: `${timeoutReason(r.timedOut)}. At ${where}; a hang is not a red result: a test for a hang needs its own shorter limit, so that it fails.` };
  if (r.status === 0) return { status: "fail", reason: `already passed at ${where}. Write the criterion and a failing test before the implementation.` };
  if (NO_TESTS.some((re) => re.test(r.output))) return { status: "fail", reason: `its test did not exist yet at ${where}. Write the criterion together with a failing test, then the implementation.` };
  if (isToolError(r.status, r.output)) return { status: "inconclusive", reason: `could not run at ${where} (tool problem, not a red result). Run scripts/doctor.` };
  return { status: "pass" };
}

// What Next.js says when its packages are linked from outside the project: it did not start, so a pass says nothing.
const NEXT_REFUSED = /Could not find the Next\.js package|(points out of|leaves) the filesystem root/;

// Runs each item of a group at a commit, where Next.js is installed with a copy of all packages. When that copy is not
// the whole install, it lacks the build output of the packages of the project, so an item that fails there is not red
// yet: it runs again in a checkout of its own with the installed packages linked, and that run is the verdict.
async function runInWorktree(run, results) {
  const { partial, rows } = await runOnce({ ...run, copyAll: true });
  const failed = partial ? rows.filter((r) => r.exitCode !== 0 && !r.timedOut) : [];
  const group = run.group.filter((n) => failed.some((r) => r.feature === n.feature && r.id === n.item.id));
  const again = group.length ? (await runOnce({ ...run, group, copyAll: false })).rows : [];
  for (const first of rows) {
    const second = again.find((r) => r.feature === first.feature && r.id === first.id);
    if (!second) {
      results.push(first);
      continue;
    }
    const verdict = second.exitCode === 0 && NEXT_REFUSED.test(second.output) ? first : second;
    const part = (r, what) => `== ${what}${r === verdict ? " (the verdict)" : ""}\n${r.output ?? r.reason}\n`;
    results.push({ ...verdict, output: part(first, "with a copy of node_modules") + part(second, "with node_modules linked") });
  }
}

// One detached worktree of commit; prepare(wtRoot) may add files first. Returns a result row for each item.
async function runOnce({ top, rootRel, root, commit, group, where, prepare, onStart, copyAll }) {
  const undecided = (row) => ({ partial: false, rows: group.map((n) => ({ feature: n.feature, id: n.item.id, commit, status: "inconclusive", ...row })) });
  const wt = mkdtempSync(path.join(tmpdir(), "pmx-red-"));
  rmSync(wt, { recursive: true });
  const added = git(top, ["worktree", "add", "--detach", "-q", wt, commit]);
  if (!added.ok) return undecided({ reason: `could not check out ${commit.slice(0, 7)} for the red check: ${added.err}` });
  // Also when verify is stopped here (process.exit in main.mjs runs no finally).
  const remove = () => {
    git(top, ["worktree", "remove", "--force", wt]);
    if (!existsSync(wt)) return;
    spawnSync("chmod", ["-R", "u+w", wt]); // a read-only folder in a copied node_modules keeps git from removing it
    removeTemp(wt);
  };
  process.once("exit", remove);
  try {
    const wtRoot = path.join(wt, rootRel);
    prepare?.(wtRoot);
    const { partial, failed } = await bringNodeModules({ root, wtRoot, copyAll, onStart });
    if (failed) {
      const { folder, r } = failed;
      const why = r.timedOut ? timeoutReason(r.timedOut) : `${tail(r.output, 3).replaceAll("\n", " | ")}. Check the free disk space and that npm ci works there.`;
      return undecided({ timedOut: r.timedOut, reason: `could not copy node_modules of ${folder} for the red check: ${why}`, output: r.output });
    }
    const rows = [];
    for (const n of group) {
      // The current command runs there, so a command cannot be swapped after the red run.
      onStart?.(`red-${n.feature}-${n.item.id}`, n.item.verify);
      const r = await sh(n.item.verify, wtRoot, 600);
      rows.push({ feature: n.feature, id: n.item.id, commit, ...judgeRun(r, where), exitCode: r.status, output: r.output });
    }
    return { partial, rows };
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
      results.push({ ...base, status: "pass", reason: `${why}; they fail without the implementation` });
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
