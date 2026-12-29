// The runner's own repository for everything it does with the GitHub login (split-work-run, docs/adr/0027): reading main,
// pushing the tasks' branches and the run's record, and gh. The leaders share one .git with the person's checkout, and git
// reads its settings again for every command, so with a leader at work they may be others from one moment to the next.
// This repository holds the settings as they were when the run began or was resumed, and nothing reads the shared ones.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gitEnv } from "../verify/git.mjs";
import { withoutLogin } from "./copy.mjs";
import { differ, hashOf } from "./shared-git.mjs";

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

// ---------- how a run reached origin when it began (T-164) ----------
// A resume reads the person's settings anew and takes their login to where these lead, so it first compares them.

// What decides where the runner and gh go, and with which login or program, when the repository itself says it: nobody
// changes that by the way. The same settings in the person's home are also changed by other programs, so they are only told.
const REPOSITORY = ["local", "worktree"];
const WAY = /^(credential\.|http\.|url\.|core\.(sshcommand|gitproxy|askpass)$|remote\..+\.(url|pushurl|gh-resolved|uploadpack|receivepack|proxy|proxyauthmethod|vcs)$)/;
const ORIGIN_ADDRESS = /^remote\.origin\.(push)?url$/; // compared as git resolves it
// An address without a login: a new token is no other place.
const plain = (address) => withoutLogin(address).replace(/\?.*$/s, "");

function wayTo(root) {
  const addresses = (...push) => {
    const r = spawnSync("git", ["remote", "get-url", "--all", ...push, "origin"], { cwd: root, env: gitEnv(root), encoding: "utf8" });
    return (r.stdout ?? "").split("\n").filter(Boolean).map(plain);
  };
  const byName = (list) => {
    const all = {};
    for (const { key, value } of list) (all[key] ??= []).push(value ?? null);
    return all;
  };
  const settings = settingsIn(root).filter(({ key }) => !ORIGIN_ADDRESS.test(key) && !key.startsWith("branch."));
  const isWay = ({ scope, key }) => REPOSITORY.includes(scope) && WAY.test(key);
  return { origin: { fetch: addresses(), push: addresses("--push") }, way: byName(settings.filter(isWay)), others: byName(settings.filter((s) => !isWay(s))) };
}

// Only the person can read it: a setting may hold a login.
export const startFile = (runDir) => path.join(runDir, "git-start.json");

// Writes it down for a run that begins, and returns the hash that the run keeps.
export function keepStart(root, runDir) {
  const text = JSON.stringify(wayTo(root));
  writeFileSync(startFile(runDir), text, { mode: 0o600 });
  return hashOf(text);
}

// What is not as it was then. moved: the addresses and settings that a login would go by. others: the names of all other
// settings. null when the file is missing or was changed.
export function gitSince(root, runDir, hash) {
  const text = existsSync(startFile(runDir)) ? readFileSync(startFile(runDir), "utf8") : "";
  if (hashOf(text) !== hash) return null;
  const [was, now] = [JSON.parse(text), wayTo(root)];
  const addresses = differ(was.origin, now.origin).map((k) => `origin (${was.origin[k].join(", ")} → ${now.origin[k].join(", ")})`);
  return { moved: [...new Set(addresses), ...differ(was.way, now.way).map(plain)], others: differ(was.others, now.others) };
}
