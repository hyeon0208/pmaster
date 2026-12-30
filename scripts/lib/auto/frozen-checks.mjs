// The frozen checks of autonomous work: the check tools fixed at the start of the run, run on one commit.
import { existsSync, lstatSync, readFileSync, readlinkSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { apartVars, exactRevertOf } from "../verify/git.mjs";
import { runLimited } from "../verify/limited.mjs";
import { mainCheckout } from "../mistakes.mjs";
import { sessionEnv } from "./claude.mjs";
import { dropFolder, folderOf, nameSuffix, personOf } from "./copy.mjs";
import { keepCheck } from "./check-logs.mjs";
import { readJson } from "./state.mjs";
import { git } from "./runner-git.mjs";

// The folders whose dependency install scripts/worktree-deps cut at its time limit, and what a leader is told of them.
// Only the folders: npm's own output may hold a registry's address or login.
export const cutInstalls = (out) => [...out.matchAll(/^worktree-deps: (.+) install cut at the \d+s limit, /gm)].map(([, folder]) => folder);

export const cutNote = (folders) => (folders.length ? `The dependency install was cut at its time limit in: ${folders.join(", ")}. npm did not end; that is a problem of the environment. Do not change code or lockfiles for it.` : "");

// The package.json of the commit checked out in dir, null when it has none. A link counts only when it leads by a relative
// path straight to a plain file of the commit: anything else is not in what gets merged. Throws when it cannot be used.
function packageOf(dir) {
  const file = path.join(dir, "package.json");
  const found = lstatSync(file, { throwIfNoEntry: false });
  if (!found) return null;
  const to = found.isSymbolicLink() ? readlinkSync(file) : "package.json";
  const own = path.join(realpathSync(dir), to);
  if (path.isAbsolute(to) || path.normalize(to).startsWith("..") || realpathSync(file) !== own || !lstatSync(own).isFile()) throw new Error("not a plain file of the commit");
  const pkg = JSON.parse(readFileSync(own, "utf8"));
  if (pkg === null || typeof pkg !== "object" || Array.isArray(pkg)) throw new Error("not a JSON object");
  return pkg;
}

// Puts the frozen commands into the package.json in dir, as a new file: the commit may have a link there. false when they
// cannot go in, and the checks would run without them. Why is not told: a JSON error quotes the file.
function putCommands(dir, commands) {
  let pkg;
  try {
    pkg = packageOf(dir);
  } catch {
    return false;
  }
  if (!pkg) return !Object.keys(commands).length;
  // Frozen commands win; scripts the PR adds stay, so its new checks still run.
  const merged = { ...(pkg.scripts ?? {}), ...commands };
  const file = path.join(dir, "package.json");
  // A link never stays, also with nothing to merge: a check that writes the file would write where it leads.
  if (lstatSync(file).isFile() && JSON.stringify(pkg.scripts ?? {}) === JSON.stringify(merged)) return true;
  rmSync(file);
  writeFileSync(file, `${JSON.stringify({ ...pkg, scripts: merged }, null, 2)}\n`);
  return true;
}

const NO_COMMANDS = "not run (package.json is missing or cannot be used)";

// Frozen checks on one commit of the repository root (the runner's copy), in a folder with a .git of its own whose check
// commands are the frozen ones (stage-1 T11). keepIn: the folder that gets the logs of checks that did not pass, before
// this one goes; `kept` says what failed. checkout: the person's. person: what the folder takes over from them (personOf).
// problem: no folder. Other tasks go on meanwhile.
// shouldStop: cuts the checks; the caller asks it too, since what is returned then says nothing about the commit.
export async function frozenChecks(root, frozen, sha, dir, baseRef, { verifyBase = baseRef, keepIn, checkout = root, person = personOf(checkout), shouldStop = () => false } = {}) {
  try {
    folderOf(dir, { copy: root, sha, person });
  } catch (e) {
    dropFolder(dir);
    return { verify: `could not check out ${sha}`, audit: "not run", problem: e.message };
  }
  try {
    // Facts about the commit itself, read in this clean checkout before the frozen commands go in.
    const base = git(root, "merge-base", baseRef, sha).out;
    const revertOf = exactRevertOf(dir, base);
    if (!putCommands(dir, readJson(path.join(frozen, "package-scripts.json"), {}))) {
      const refused = { verify: "NOT VERIFIED", audit: NO_COMMANDS };
      const report = "No check ran: the root package.json of this commit cannot take the check commands fixed at the start of the run. It has to be there, as a plain file (or a relative link straight to one in the repository) that holds a JSON object. If the task removes it on purpose, do not put one back: stop with BLOCKED: and say so, a person merges that.";
      const kept = keepIn ? keepCheck({ dir, to: keepIn, head: sha, ...refused, out: { verify: report, audit: NO_COMMANDS } }) : null;
      return { ...refused, report, kept, revertOf };
    }
    // A new file with the frozen content: the frozen copy is read-only, and the commit may have a link here.
    const settings = path.join(dir, "workflow.config.json");
    if (existsSync(path.join(frozen, "workflow.config.json"))) {
      rmSync(settings, { recursive: true, force: true });
      writeFileSync(settings, readFileSync(path.join(frozen, "workflow.config.json")));
    }
    if (git(dir, "status", "--porcelain").out) git(dir, "-c", "user.name=pmx-auto", "-c", "user.email=pmx-auto@localhost", "commit", "-qam", "pmx-auto: frozen check commands");
    // The checks run the branch's own code (tests the leader wrote), so they get no GitHub login, like the leader.
    const name = { PMX_NAME_SUFFIX: nameSuffix(dir) };
    const env = sessionEnv(process.env, name);
    const apart = sessionEnv(process.env, { ...name, ...apartVars(dir) }); // an install may need the person's settings, a check may not go by them
    // The audit first: it reads the files here, and an install or a test of the branch could change them.
    const run = (name, args, vars) => (shouldStop() ? { output: "", stdout: "" } : runLimited("bash", [path.join(frozen, "scripts", name), ...args], { cwd: dir, env: vars, shouldStop }));
    const a = await run("audit-run", [dir, "--base", baseRef], apart);
    const installCut = cutInstalls((await run("worktree-deps", ["--main", mainCheckout(checkout), dir], env)).stdout);
    const v = await run("verify", ["--all", "--base", verifyBase, "--root", dir], apart);
    const verdict = v.output.match(/^verify: (VERIFIED|NOT VERIFIED|INCONCLUSIVE)/m)?.[1] ?? `exit ${v.exit}`;
    const audit = a.exit === 0 ? "PASS" : `FAIL (exit ${a.exit})`;
    const passed = verdict === "VERIFIED" && audit === "PASS";
    const said = { verify: v.output.trim(), audit: a.output.trim() };
    const kept = passed || !keepIn || shouldStop() ? null : keepCheck({ dir, to: keepIn, head: sha, verify: verdict, audit, out: said });
    return { verify: verdict, audit, report: [`${said.verify}\n${said.audit}`.slice(-4000), cutNote(installCut)].filter(Boolean).join("\n"), installCut, kept, revertOf, testsRemoved: /fewer tests than the merge-base/.test(v.stdout) };
  } finally {
    dropFolder(dir);
  }
}
