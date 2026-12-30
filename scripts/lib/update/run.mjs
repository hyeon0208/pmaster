// scripts/pmx-update (T-018): fetch the pmaster release and let ITS update engine (scripts/lib/install/update.mjs)
// do the work, so the new version's file layout and setting renames are the ones applied. This file only finds the
// project, refuses during autonomous work, clones the source into a temp folder, picks the tag, checks its signature
// (signature.mjs) and runs the engine.
// Source: --source <https URL | local path> on the command line, else the record's (https only), else the official one.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pidAlive, stateDir } from "../auto/state.mjs";
import { isAgentSession } from "../git-config.mjs";
import { OFFICIAL_SOURCE, gitEnv, readRecord, recordedSource, releases, transport } from "./notice.mjs";
import { checkTag } from "./signature.mjs";

const USAGE = "usage: scripts/pmx-update [--project <path>] [--source <https URL|path>] [--to <tag>] [--base <tag>] [--choose <path>=new|keep|merge]... [--diff <path>] [--yes <digest>] [--accept-weaker]";
// Thrown, so the temp clone is removed on the way out.
const fail = (msg, code = 2) => { throw Object.assign(new Error(msg), { exitCode: code }); };

// A run of autonomous work for this repository that is going now (a person's own terminal has no PMX_AUTO_RUN).
export function liveRun(root, env = process.env) {
  if (env.PMX_AUTO_RUN) return `this is an autonomous session (PMX_AUTO_RUN=${env.PMX_AUTO_RUN})`;
  try {
    const dir = stateDir(root, env);
    const run = JSON.parse(readFileSync(path.join(dir, "run.json"), "utf8"));
    if (run.status !== "running" || existsSync(path.join(dir, "stop"))) return null;
    if (!pidAlive(run.pid)) return null;
    return `autonomous work (run ${run.id}) is running for this repository; stop it or let it finish first`;
  } catch {
    return null;
  }
}

export function main(argv = process.argv.slice(2)) {
  const pass = [];
  let project, source, to;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--project" && argv[i + 1]) project = argv[++i];
    else if (k === "--source" && argv[i + 1]) source = argv[++i];
    else if (k === "--to" && argv[i + 1]) to = argv[++i];
    else if (["--base", "--choose", "--yes", "--diff"].includes(k) && argv[i + 1]) pass.push(k, argv[++i]);
    else if (k === "--accept-weaker") pass.push(k);
    else fail(USAGE);
  }
  // T-018: an update is applied by a person, not by the agent. Claude Code sets CLAUDECODE for the agent's commands, Codex CODEX_THREAD_ID
  // (and the guard keeps the agent from clearing it), so the script itself refuses --yes there; the preview stays open.
  if (pass.includes("--yes") && isAgentSession()) fail(`applying (--yes) is refused inside Claude Code and Codex (CLAUDECODE or CODEX_THREAD_ID is set): a person runs this command in their own terminal, outside of them; nothing changed.`);
  const root = path.resolve(project ?? path.join(import.meta.dirname, "..", "..", ".."));
  if (!existsSync(path.join(root, "pmx-init.answers.json"))) fail(`${root} is not a project connected with pmx-init (no pmx-init.answers.json). In a pmaster clone, pass --project <path>.`);
  const live = liveRun(root);
  if (live) fail(`refused, nothing changed: ${live}.`);

  const record = readRecord(root);
  if (source && !path.isAbsolute(source) && !/^https:\/\//.test(source)) source = path.resolve(source);
  // The record is a committed file anyone can change: a source other than the official one is used only when the
  // person names it on the command line, so a changed record cannot make this run fetch and execute other code.
  const recorded = record?.source === undefined ? OFFICIAL_SOURCE : recordedSource(record.source);
  if (!source && recorded !== OFFICIAL_SOURCE) fail(recorded ? `the record names the source ${recorded}, not the official repository; to use it, pass --source ${recorded}` : "the record's source is not an https URL; pass --source to choose one");
  const given = source;
  source ??= OFFICIAL_SOURCE;
  const opts = transport(source);
  if (!opts) fail(`--source must be an https URL or a local path, got ${source}`);

  const tmp = mkdtempSync(path.join(os.tmpdir(), "pmx-update-src-"));
  const src = path.join(tmp, "pmaster");
  try {
    const clone = spawnSync("git", [...opts, "clone", "--quiet", "--no-checkout", source, src], { encoding: "utf8", env: gitEnv(), timeout: 300000 });
    if (clone.status !== 0) fail(`could not fetch ${source}: ${(clone.stderr || "").trim().split("\n").at(-1)}`, 1);
    const tags = releases(spawnSync("git", ["tag", "-l", "v*"], { cwd: src, encoding: "utf8" }).stdout.split("\n").filter(Boolean));
    if (!tags.length) fail(`${source} has no release tags (v1.0.0 or later)`, 1);
    to ??= tags.at(-1);
    if (!tags.includes(to)) fail(`${to} is not a release of ${source} (releases: ${tags.join(", ")})`);
    // T-035: before any code of the release runs. The checked tag's commit is taken, not the name (a branch may share it).
    const signed = checkTag(src, to);
    if (signed.status === "bad") fail(`the signature of ${to} does not match a release key of this project (scripts/lib/update/allowed_signers): ${signed.why}. Nothing was run or changed. If pmaster changed its key or this is another repository's release, a person checks that and runs scripts/pmx-update --project ${root} from a fresh clone of it.`);
    const co = spawnSync("git", ["-c", "advice.detachedHead=false", "checkout", "--quiet", signed.commit], { cwd: src, encoding: "utf8" });
    if (co.status !== 0) fail(`could not check out ${to}: ${co.stderr.trim()}`, 1);
    const engine = path.join(src, "scripts", "lib", "install", "update.mjs");
    if (!existsSync(engine)) fail(`${to} has no pmx-update engine (scripts/lib/install/update.mjs); pick a newer release.`, 1);
    // Shown without any user name or token in the URL (pass credentials through git's credential helper instead).
    const shown = recordedSource(source) ?? source;
    console.log(`pmx-update: source ${shown}${shown === OFFICIAL_SOURCE ? "" : " (not the official pmaster repository)"}`);
    console.log(signed.status === "good" ? `signature: good (${to} is signed by a registered release key)` : "signature: not checked (no release key is registered in scripts/lib/update/allowed_signers)");
    // The command the preview's Apply line repeats: this wrapper, and --project/--source when they were given.
    const again = [project ? path.join(import.meta.dirname, "..", "..", "pmx-update") : "scripts/pmx-update", ...(project ? ["--project", root] : []), ...(given ? ["--source", recordedSource(given) ?? given] : [])];
    const r = spawnSync(process.execPath, [engine, "--project", root, "--src", src, "--source", source, "--to", to, "--again", JSON.stringify(again), ...pass], { stdio: "inherit" });
    return r.status ?? 1;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  try {
    process.exit(main());
  } catch (e) {
    if (e.exitCode === undefined) throw e;
    console.error(`pmx-update: ${e.message}`);
    process.exit(e.exitCode);
  }
}