// The runner's own repository for everything it does with the GitHub login (split-work-run, docs/adr/0027): reading main,
// pushing the tasks' branches and the run's record, and gh. The leaders share one .git with the person's checkout, and git
// reads its settings again for every command, so with a leader at work they may be others from one moment to the next.
// This repository holds the settings as they were when the run began or was resumed, and nothing reads the shared ones.
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gitEnv } from "../verify/git.mjs";

// Which file git takes there for the person's settings, by folder. The person's GIT_ variables stay (GIT_SSH_COMMAND).
const settings = new Map();
export const originEnv = (dir) => (settings.has(dir) ? { ...process.env, GIT_CONFIG_GLOBAL: settings.get(dir), GIT_CONFIG_NOSYSTEM: "1" } : gitEnv(dir));

// Not taken over: what says how the person's repository lies on the disk, what the runner turns off in every git of its
// own (OWN in main.mjs), and the lines that only name other files, whose settings are in the list themselves.
const NOT_KEPT = /^(include(if)?\.|extensions\.|core\.(bare|worktree|repositoryformatversion|hookspath|fsmonitor)$)/;
// Git does not go by these when a repository's own config has them, and here every setting comes from the home file.
const NOT_FROM_REPOSITORY = /^(safe\.|uploadpack\.packobjectshook$)/;

// How long one question to origin or to GitHub may take: they may take the connection and never answer, and the runner sees
// no stop of a person while it waits.
export const ORIGIN_MS = Number(process.env.PMX_AUTO_ORIGIN_MS || 60_000);

// gh with the runner's login. cut: no answer in time. What it printed until then is dropped, since half an answer is none,
// and it is killed the hard way: a gh that hangs may not listen to anything else.
export function gh(cwd, ...args) {
  const r = spawnSync("gh", args, { cwd, env: originEnv(cwd), encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: ORIGIN_MS, killSignal: "SIGKILL" });
  if (r.error?.code === "ETIMEDOUT") return { ok: false, cut: true, out: "", err: `gh ${args.slice(0, 2).join(" ")}: no answer after ${ORIGIN_MS / 1000}s`, code: null };
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim(), code: r.status };
}

const escaped = (text) => text.replace(/[\\"]/g, "\\$&");
// One setting as git config writes it. value: undefined for a key without "=", which means true.
function line(key, value) {
  const [first, last] = [key.indexOf("."), key.lastIndexOf(".")];
  const section = first === last ? key.slice(0, first) : `${key.slice(0, first)} "${escaped(key.slice(first + 1, last))}"`;
  return `[${section}]\n\t${key.slice(last + 1)}${value === undefined ? "" : ` = "${escaped(value).replace(/\n/g, "\\n")}"`}\n`;
}

// Every setting that git goes by in a folder, in git's order, also the ones that only count there (includeIf).
function settingsIn(root) {
  const r = spawnSync("git", ["config", "--list", "-z", "--show-scope", "--includes"], { cwd: root, env: gitEnv(root), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git config: ${(r.stderr ?? "").trim()}`);
  const parts = r.stdout.split("\0");
  const all = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const [key, ...value] = parts[i + 1].split("\n");
    all.push({ scope: parts[i], key, value: value.length ? value.join("\n") : undefined });
  }
  return all.filter(({ scope, key }) => scope !== "command" && !NOT_KEPT.test(key) && !(["local", "worktree"].includes(scope) && NOT_FROM_REPOSITORY.test(key)));
}

function git(cwd, ...args) {
  const r = spawnSync("git", args, { cwd, env: originEnv(cwd), encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args[0]}: ${(r.stderr || r.error?.message || "").trim()}`);
  return r.stdout.trim();
}

// Makes it in dir, new each time, with the objects of the person's repository (root) at hand. The settings may hold a
// login, so only the person can open the folder. Not a bare one: gh looks for a checkout.
export function originRepo(dir, root) {
  dropOrigin(dir);
  const kept = settingsIn(root).map(({ key, value }) => line(key, value)).join("");
  mkdirSync(dir, { recursive: true });
  chmodSync(dir, 0o700);
  git(path.dirname(dir), "init", "-q", "--template=", `--object-format=${git(root, "rev-parse", "--show-object-format")}`, dir);
  const file = path.join(dir, ".git", "person.gitconfig");
  writeFileSync(file, kept, { mode: 0o600 });
  mkdirSync(path.join(dir, ".git", "objects", "info"), { recursive: true });
  writeFileSync(path.join(dir, ".git", "objects", "info", "alternates"), `${git(root, "rev-parse", "--path-format=absolute", "--git-path", "objects")}\n`);
  settings.set(dir, file);
  git(dir, "config", "maintenance.auto", "false"); // git leaves no program of its own behind there
  return dir;
}

export function dropOrigin(dir) {
  settings.delete(dir);
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
