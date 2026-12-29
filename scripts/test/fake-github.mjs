// A GitHub on this computer for github-setup: gh answers from state.json in $FAKE, and git reaches the bare repositories
// in $FAKE/repos through a fake ssh. Every gh call is kept in calls.jsonl.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir } from "./temp-dir.mjs";

const GH = `#!/usr/bin/env node
const { appendFileSync, mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { execFileSync, spawnSync } = require("node:child_process");
const dir = process.env.FAKE;
const args = process.argv.slice(2);
appendFileSync(dir + "/calls.jsonl", JSON.stringify(args) + "\\n");
const s = JSON.parse(readFileSync(dir + "/state.json", "utf8"));
const save = () => writeFileSync(dir + "/state.json", JSON.stringify(s));
const say = (x) => { console.log(typeof x === "string" ? x : JSON.stringify(x)); process.exit(0); };
const no = (message, status) => { if (status) console.log(JSON.stringify({ message, status: String(status) })); console.error("gh: " + message + (status ? " (HTTP " + status + ")" : "")); process.exit(1); };
const nameOf = (text) => /([\\w.-]+\\/[\\w.-]+?)(\\.git)?$/.exec(text)[1];
const line = args.join(" ");
if (line === "api user -i --jq .login") {
  if (s.loggedOut) no("Requires authentication", 401);
  if (s.silent) no(s.silent, 502);
  say("HTTP/2.0 200 OK\\n" + (s.scopes ? "X-Oauth-Scopes: " + s.scopes.replaceAll("'", "") + "\\r\\n" : "") + "\\r\\n" + s.login);
}
if (line === "auth status") { if (s.otherAccount) no("The token in keyring is invalid."); if (s.loggedOut) no("You are not logged into any GitHub hosts."); say("  - Token scopes: " + s.scopes); }
if (line === "api user --jq .login") say(s.login);
if (args[0] === "repo" && args[1] === "view") {
  const asked = args[2].startsWith("--") ? spawnSync("git", ["remote", "get-url", "origin"], { encoding: "utf8" }).stdout.trim() : args[2];
  if (!asked) no("no git remotes found");
  const name = Object.keys(s.repos).find((n) => n.toLowerCase() === nameOf(asked).toLowerCase());
  if (!name) no("GraphQL: Could not resolve to a Repository with the name '" + nameOf(asked) + "'.");
  const heads = execFileSync("git", ["--git-dir", dir + "/repos/" + name + ".git", "for-each-ref", "--format=%(refname:short)", "refs/heads"], { encoding: "utf8" }).trim();
  say({ nameWithOwner: name, visibility: s.repos[name].visibility, url: "https://github.com/" + name, defaultBranchRef: { name: heads ? "main" : "" } });
}
if (args[0] === "repo" && args[1] === "create") {
  const name = args[2];
  if (s.repos[name]) no("GraphQL: Name already exists on this account (createRepository)");
  s.repos[name] = { visibility: args.includes("--public") ? "PUBLIC" : "PRIVATE", rules: {}, rulesets: {} };
  save();
  mkdirSync(dir + "/repos/" + name.split("/")[0], { recursive: true });
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", dir + "/repos/" + name + ".git"]);
  if (s.cutAfterCreate) no("connection reset");
  execFileSync("git", ["remote", "add", args[args.indexOf("--remote") + 1], "git@github.com:" + name + ".git"]);
  say("https://github.com/" + name);
}
if (args[0] === "api") {
  const url = args.find((a) => a.startsWith("repos/"));
  const repo = s.repos[url.split("/").slice(1, 3).join("/")];
  const branch = /branches\\/([^/]+)/.exec(url)?.[1];
  const noPlan = () => no("Upgrade to GitHub Pro or make this repository public to enable this feature.", 403);
  if (/deployments|environments/.test(url)) say("0");
  if (s.unread) no(s.unread, 502);
  if (args.includes("PUT")) {
    if (s.noPlan) noPlan();
    if (s.refused) no(s.refused, 403);
    const b = JSON.parse(readFileSync(0, "utf8"));
    (s.puts ??= []).push({ url, body: b });
    repo.rules[branch] = { url, enforce_admins: { url, enabled: b.enforce_admins }, required_linear_history: { enabled: false }, allow_force_pushes: { enabled: b.allow_force_pushes }, allow_deletions: { enabled: b.allow_deletions },
      ...(b.required_status_checks ? { required_status_checks: { url, ...b.required_status_checks } } : {}), ...(b.required_pull_request_reviews ? { required_pull_request_reviews: { url, ...b.required_pull_request_reviews } } : {}) };
    save();
    say(repo.rules[branch]);
  }
  if (s.noPlan && s.noPlan !== "only when it is set") noPlan();
  if (/\\/rules\\/branches\\//.test(url)) say(repo.rulesets[/rules\\/branches\\/(.+)$/.exec(url)[1]] ?? []);
  if (repo.rules[branch]) say(repo.rules[branch]);
  no("Branch not protected", 404);
}
no("fake gh: unknown command " + line);
`;

// git runs: ssh [options] git@host "git-receive-pack 'o/r.git'". "hub" is a name for github.com in the person's ssh config.
const SSH = `#!/bin/bash
if [ "$1" = "-G" ]; then
  case "\${@: -1}" in github.com|hub) echo "hostname github.com" ;; *) echo "hostname \${@: -1}" ;; esac
  exit 0
fi
command="\${@: -1}"
if [ -f "$FAKE/no-key" ]; then echo "git@github.com: Permission denied (publickey)." >&2; exit 255; fi
if [ -f "$FAKE/push-fails" ] && [[ "$command" == git-receive-pack* ]]; then echo "ERROR: the connection was cut" >&2; exit 1; fi
cd "$FAKE/repos" && eval "\${command/git-/git }"
`;

// Puts gh and ssh first on PATH.
export function fakePrograms() {
  const bin = tempDir("fake-github-bin-");
  for (const [name, text] of [["gh", GH], ["ssh", SSH]]) {
    writeFileSync(path.join(bin, name), text);
    chmodSync(path.join(bin, name), 0o755);
  }
  return bin;
}

// A new, empty GitHub; the calls after this go to it. state: login, scopes (null: a token that has none), repos, and what
// goes wrong (loggedOut, otherAccount: the login of an account that is not in use has expired; silent: what GitHub says in place of the account; noPlan, refused, unread, cutAfterCreate).
export function fakeGithub(state = {}) {
  const dir = tempDir("fake-github-");
  const file = path.join(dir, "state.json");
  const write = (s) => writeFileSync(file, JSON.stringify(s));
  const read = () => JSON.parse(readFileSync(file, "utf8"));
  mkdirSync(path.join(dir, "repos"));
  write({ login: "octo", scopes: "'gist', 'repo', 'workflow'", repos: {}, ...state });
  process.env.FAKE = dir;
  const bare = (name) => path.join(dir, "repos", `${name}.git`);
  return {
    read,
    change: (more) => write({ ...read(), ...more }),
    calls: () => (existsSync(path.join(dir, "calls.jsonl")) ? readFileSync(path.join(dir, "calls.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)) : []),
    puts: () => read().puts ?? [],
    pushFails: path.join(dir, "push-fails"),
    noKey: path.join(dir, "no-key"),
    // GitHub refuses this branch in a push.
    refuseBranch(name, branch) {
      const hook = path.join(bare(name), "hooks", "update");
      writeFileSync(hook, `#!/bin/sh\n[ "$1" != refs/heads/${branch} ]\n`);
      chmodSync(hook, 0o755);
    },
    addRepo(name, more = {}) {
      mkdirSync(path.dirname(bare(name)), { recursive: true });
      spawnSync("git", ["init", "-q", "--bare", "-b", "main", bare(name)]);
      const s = read();
      s.repos[name] = { visibility: "PRIVATE", rules: {}, rulesets: {}, ...more };
      write(s);
    },
    head: (name, branch) => spawnSync("git", ["--git-dir", bare(name), "rev-parse", "-q", "--verify", `refs/heads/${branch}`], { encoding: "utf8" }).stdout.trim(),
  };
}
