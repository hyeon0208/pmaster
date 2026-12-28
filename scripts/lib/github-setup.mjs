// scripts/pmx-config github [owner/name] (docs/adr/0056): what is left of putting a project on GitHub. Makes the
// repository, uploads main (and dev, where work is collected there) after a secret scan and sets the protection rule of
// pmx-init; a project that is on GitHub gets only the rule. Only a person runs it: what went up cannot be taken back.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { branchRules, checksAt } from "./auto/ci.mjs";
import { committedEnvFiles, isEnvFile } from "./env-files.mjs";
import { gitConfig, needsPullRequest, protectionBody, requirePerson, withGitBlock } from "./git-config.mjs";

const HOST = "github.com";
const REPOSITORY = /^[\w.-]+\/[\w.-]+$/;
const EMAILS_SHOWN = 5;

// The end of the command, with what the person reads.
class Stop extends Error {}

function run(command, args, options) {
  const r = spawnSync(command, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr || r.error?.message || "").trim() };
}
const gh = (cwd, ...args) => run("gh", args, { cwd, env: { ...process.env, GH_HOST: HOST, GH_PROMPT_DISABLED: "1" } });
const git = (cwd, ...args) => run("git", args, { cwd });
// With gh's login over https, and never a question for a password.
const HELPER = `credential.https://${HOST}.helper`;
const gitThere = (cwd, ...args) => run("git", ["-c", `${HELPER}=`, "-c", `${HELPER}=!gh auth git-credential`, ...args], { cwd, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });

const indented = (text) => text.split("\n").map((l) => `  ${l}`).join("\n");
const firstLine = ({ out, err }) => (err || out).split("\n")[0].replace(/^gh: /, "") || "no answer";
const isSameName = (a, b) => a.toLowerCase() === b.toLowerCase();

// What stopped the command, with "nothing was changed" only while that is so.
const stopped = ({ t, hasDone }, why) => new Stop(hasDone ? why : `${why} ${t.nothingChanged}`);

// ---------- where origin is ----------

// An address without the login that may be in it.
const withoutLogin = (url) => url.replace(/\/\/[^/]*@/, "//").replace(/\?.*$/, "");

// owner/name of an address on github.com, null for any other. ssh knows github.com by other names too (its config).
function repositoryAt(url) {
  const web = /^https:\/\/(?:[^/]*@)?([^/:]+)(?::443)?\/(.+?)(?:\.git)?\/?$/i.exec(url);
  const ssh = web ? null : /^(?:git\+)?ssh:\/\/(?:[^/]*@)?([^/:]+)(?::\d+)?\/(.+?)(?:\.git)?\/?$/i.exec(url) ?? /^(?:[^@/:]+@)?([^@/:]+):(?!\/\/)\/?(.+?)(?:\.git)?\/?$/.exec(url);
  const [, host, name] = web ?? ssh ?? [];
  if (!host || !REPOSITORY.test(name)) return null;
  if (web) return host.toLowerCase() === HOST ? name : null;
  const real = /^hostname (.+)$/m.exec(run("ssh", ["-G", "--", host]).out)?.[1] ?? host;
  return [HOST, `ssh.${HOST}`].includes(real.toLowerCase()) ? name : null;
}

// { name, visibility, url, branches } of origin, or null while there is none.
function onGithub(c, asked) {
  const { root, t } = c;
  const url = git(root, "remote", "get-url", "origin");
  if (!url.ok) return null;
  const at = repositoryAt(url.out);
  if (!at) throw stopped(c, t.notGithub(withoutLogin(url.out)));
  const view = gh(root, "repo", "view", at, "--json", "nameWithOwner,visibility,url");
  if (!view.ok) throw stopped(c, t.unread(at, firstLine(view)));
  const { nameWithOwner: name, visibility, url: page } = JSON.parse(view.out);
  if (asked && !isSameName(asked, name)) throw new Stop(t.otherRepository(name, asked));
  const refs = gitThere(root, "ls-remote", "--heads", "origin");
  if (!refs.ok) throw stopped(c, t.unread(name, firstLine(refs)));
  return { name, visibility, url: page, branches: refs.out.split("\n").filter(Boolean).map((l) => l.split("\trefs/heads/")[1]) };
}

// ---------- the settings at a commit ----------

function settingsAt(root, commit) {
  try { return JSON.parse(git(root, "show", `${commit}:workflow.config.json`).out); } catch { return null; }
}
const commitOf = (root, ref) => { const r = git(root, "rev-parse", "-q", "--verify", `${ref}^{commit}`); return r.ok ? r.out : null; };
const branchesOf = (settings) => (gitConfig(withGitBlock(settings)).mergeInto === "dev" ? ["main", "dev"] : ["main"]);

// The commits of main and, where work is collected there, dev: { main, dev }. refOf: where a branch is read.
function commitsOf({ root, t }, refOf) {
  const main = commitOf(root, refOf("main"));
  const settings = settingsAt(root, main);
  if (!settings) throw new Stop(t.noSettings);
  return Object.fromEntries(branchesOf(settings).map((b) => [b, commitOf(root, refOf(b))]).filter(([, commit]) => commit));
}

// ---------- the upload ----------

function checkReady({ root, t }, scopes) {
  if (scopes && !scopes.includes("workflow")) throw new Stop(`${t.noWorkflowScope}\n  gh auth refresh -h ${HOST} -s workflow`);
  if (commitOf(root, "refs/heads/main")) return;
  const hasMaster = commitOf(root, "refs/heads/master");
  throw new Stop(`${t.noMain}\n  ${hasMaster ? "git branch -m master main" : "git branch main"}`);
}

// The commits that go up, by number: the scan passes a name that does not exist, and a branch may move meanwhile.
function scan({ root, t, say }, commits) {
  say(t.scanning);
  if (!git(root, "--attr-source=HEAD", "version").ok) throw new Stop(t.oldGit);
  const r = run(path.join(root, "scripts", "check-secrets"), ["range", Object.values(commits).join(" ")], { cwd: root });
  if (r.ok) return;
  const said = [r.out, r.err].filter(Boolean).join("\n");
  throw new Stop(`${t.notScanned}\n${indented(said)}${/Secret found/.test(said) ? `\n${t.lookUp}\n  gitleaks git -v --redact` : ""}`);
}

// The emails in these commits that a public repository would show.
function emailsIn(root, commits) {
  const all = git(root, "log", "--format=%ae%n%ce", ...Object.values(commits)).out.split("\n");
  return [...new Set(all)].filter((e) => e && !e.endsWith("noreply.github.com"));
}

// The .env files that any of these commits added, also when a later one took them out.
function envFilesIn(root, commits) {
  const added = git(root, "-c", "log.showRoot=true", "log", "-m", "--no-renames", "--diff-filter=A", "--format=", "--name-only", "-z", ...Object.values(commits)).out;
  return [...new Set(added.split("\0").map((f) => f.trim()))].filter(isEnvFile);
}

// What goes up, before anything does. The scan leaves the listed .env files out, and it knows no ordinary password.
function tellUpload({ root, t, say }, commits, canBePublic) {
  const listed = committedEnvFiles(root);
  const envFiles = envFilesIn(root, commits);
  const [onPurpose, byMistake] = [envFiles.filter((f) => listed.includes(f)), envFiles.filter((f) => !listed.includes(f))];
  const emails = canBePublic ? emailsIn(root, commits) : [];
  say(t.toUpload(Object.keys(commits).join(", ")));
  if (onPurpose.length) say(t.envFiles(onPurpose.join(", ")));
  if (byMistake.length) say(t.otherEnvFiles(byMistake.join(", ")));
  if (emails.length) say(t.emails(emails.slice(0, EMAILS_SHOWN).join(", "), Math.max(0, emails.length - EMAILS_SHOWN)));
}

// What the person has to know before the pick.
function tellBefore(c, name, isAsked, commits) {
  const { t, say } = c;
  say(`\n${t.toMake(name)}`);
  if (!isAsked) say(`${t.otherName}\n  scripts/pmx-config github ${t.ownerName}`);
  tellUpload(c, commits, true);
  say(`\n  1. ${t.private}\n     ${t.planLimit}\n  2. ${t.public}\n`);
}

async function pickVisibility({ t, say, openQuestion }) {
  const { ask, close } = openQuestion();
  try {
    for (;;) {
      const answer = await ask(t.pick);
      if (answer === null) throw new Stop(`\n${t.nothingMade}`);
      if (["", "1"].includes(answer)) return "private";
      if (answer === "2") return "public";
      say(t.again);
    }
  } finally {
    close();
  }
}

async function makeRepository(c, name, isAsked, commits) {
  const { root, t, say } = c;
  tellBefore(c, name, isAsked, commits);
  const visibility = await pickVisibility(c);
  const r = gh(root, "repo", "create", name, `--${visibility}`, "--source", ".", "--remote", "origin");
  if (!r.ok) throw new Stop(`${t.notMade(name)}\n${indented(r.err || r.out)}\n${t.makeOther}\n  scripts/pmx-config github ${t.ownerName}\n${t.useThat}\n  git remote add origin https://${HOST}/${name}.git`);
  c.hasDone = true;
  say(`✔ ${t.made(name, visibility, `https://${HOST}/${name}`)}`);
  return onGithub(c);
}

// An empty repository that this command did not make just now may be the wrong place.
async function confirmPlace(c, there, login, commits) {
  const { t, openQuestion } = c;
  tellUpload(c, commits, there.visibility !== "PRIVATE");
  const isOwn = isSameName(there.name.split("/")[0], login);
  if (there.visibility === "PRIVATE" && isOwn) return;
  const { ask, close } = openQuestion();
  try {
    const answer = await ask(`\n${t.uploadThere(`${there.name} (${there.visibility.toLowerCase()})`)} (y/N) `);
    if (!/^y/i.test(answer ?? "")) throw new Stop(`\n${t.nothingUploaded}`);
  } finally {
    close();
  }
}

function upload(c, there, commits) {
  const { root, t, say } = c;
  const targets = git(root, "remote", "get-url", "--push", "--all", "origin").out.split("\n");
  const wrong = targets.find((url) => !isSameName(repositoryAt(url) ?? "", there.name));
  if (wrong !== undefined) throw new Stop(t.pushesElsewhere(withoutLogin(wrong), there.name));
  say(t.uploading);
  // --no-verify: pre-push refuses main, and its secret scan has been done above for exactly these commits.
  const refs = Object.entries(commits).map(([branch, commit]) => `${commit}:refs/heads/${branch}`);
  const r = gitThere(root, "push", "--no-verify", "--atomic", "--no-follow-tags", "--no-recurse-submodules", "origin", ...refs);
  if (!r.ok) throw new Stop(`✗ ${t.notUploaded(there.name)}\n${indented(r.err || r.out)}`);
  c.hasDone = true;
  for (const branch of Object.keys(commits)) git(root, "branch", "-q", "-u", `origin/${branch}`, branch);
  say(`✔ ${t.uploaded(Object.keys(commits).join(", "), there.url)}`);
}

// Uploads what an empty or a new repository does not have yet.
async function publish(c, { there, name, login, scopes }) {
  checkReady(c, scopes);
  const isAsked = Boolean(name);
  const folder = path.basename(c.root);
  const target = there?.name ?? name ?? `${login}/${folder}`;
  if (!REPOSITORY.test(target)) throw new Stop(`${c.t.badFolder(folder)}\n  scripts/pmx-config github ${login}/${c.t.newName}`);
  const commits = commitsOf(c, (b) => `refs/heads/${b}`);
  scan(c, commits);
  if (there) await confirmPlace(c, there, login, commits);
  const place = there ?? await makeRepository(c, target, isAsked, commits);
  upload(c, place, commits);
  return { place, commits };
}

// What GitHub has now. Commits that are only on this computer stay here.
function received(c, there) {
  const branches = ["main", "dev"].filter((b) => there.branches.includes(b));
  const r = gitThere(c.root, "fetch", "-q", "--no-tags", "origin", ...branches.map((b) => `+refs/heads/${b}:refs/remotes/origin/${b}`));
  if (!r.ok) throw stopped(c, c.t.unread(there.name, firstLine(r)));
  return commitsOf(c, (b) => `refs/remotes/origin/${b}`);
}

// ---------- the rule ----------

// A rule that is there stays, except the one that only blocks force pushes and deletion (what pmx-init sets while pull
// requests are not required): the API replaces a rule as a whole. Returns whether it ended as it should.
function setRule({ root, t, say }, repository, branch, wantsPr, checks) {
  const rule = branchRules(gh, root, repository, branch);
  if (rule.why === "unread") { say(`✗ ${t.rule.unread(branch, rule.said)}`); return false; }
  if (rule.why === "plan") { say(t.rule.plan(branch)); return true; }
  if (rule.why === "partial" && !(wantsPr && rule.onlyBlocks)) {
    const absent = checks.filter((name) => !rule.contexts.includes(name));
    const missing = [...(wantsPr && !rule.pr ? [t.rule.pullRequest] : []), ...(wantsPr && absent.length ? [t.rule.checks(absent.join(", "))] : [])];
    say(`✔ ${t.rule.kept(branch)}${missing.length ? `\n  ${t.rule.missing(missing.join(", "))}` : ""}`);
    return true;
  }
  const input = JSON.stringify(protectionBody(wantsPr, checks));
  const r = run("gh", ["api", "-X", "PUT", `repos/${repository}/branches/${branch}/protection`, "--input", "-"], { cwd: root, input, env: { ...process.env, GH_HOST: HOST } });
  if (!r.ok && /Upgrade to GitHub/.test(r.out + r.err)) { say(t.rule.plan(branch)); return true; }
  if (!r.ok) { say(`✗ ${t.rule.refused(branch, firstLine(r))}`); return false; }
  say(`✔ ${wantsPr ? t.rule.requires(branch, checks.join(", ")) : t.rule.blocks(branch)}`);
  return true;
}

// How a person uploads a branch that GitHub does not have: pre-push refuses it, so its secret scan is run by itself.
function pushBy(root, branch) {
  const first = commitOf(root, `refs/heads/${branch}`) ? "" : `  git branch ${branch} origin/main\n`;
  return `${first}  scripts/check-secrets range ${branch} && git push --no-verify origin ${branch}`;
}

// Whether a pull request is needed, and which checks, is what the branch on GitHub says: a check that its CI does not
// have would keep every pull request from being merged.
function setRules(c, repository, commits) {
  const ended = branchesOf(settingsAt(c.root, commits.main)).map((branch) => {
    const commit = commits[branch];
    if (!commit) { c.say(`${c.t.rule.noBranch(branch)}\n${pushBy(c.root, branch)}`); return true; }
    const g = gitConfig(withGitBlock(settingsAt(c.root, commit) ?? {}));
    return setRule(c, repository, branch, needsPullRequest(g, branch), checksAt(git, c.root, commit));
  });
  return ended.every(Boolean);
}

function tellNext({ root, t, say }, commits) {
  const g = gitConfig(withGitBlock(settingsAt(root, commits.main)));
  if (g.autoMerge) return say(`\n${t.nextCheck}\n  scripts/pmx-auto check`);
  if (g.mergeInto === "main") say(`\n${t.nextAuto}\n  scripts/pmx-config auto`);
}

// ---------- the command ----------

// The account that gh uses on github.com: { login, scopes }. scopes: null for a token that has none. gh auth status would
// answer for every account and host it knows.
function whoIsIn(root, t) {
  const user = gh(root, "api", "user", "-i", "--jq", ".login");
  if (!user.ok && /HTTP 401|gh auth login|ENOENT/.test(user.err)) throw new Stop(`${t.noLogin}\n  gh auth login`);
  if (!user.ok) throw new Stop(t.noAnswer(firstLine(user)));
  const scopes = /^x-oauth-scopes:(.*)$/im.exec(user.out)?.[1].trim();
  return { login: user.out.split("\n").at(-1), scopes: scopes ? scopes.split(",").map((x) => x.trim()) : null };
}

async function setUp(c, name) {
  const { root, t } = c;
  if (name && !REPOSITORY.test(name)) throw new Stop(`${t.badName}\n  scripts/pmx-config github ${t.ownerName}`);
  const { login, scopes } = whoIsIn(root, t);

  const there = onGithub(c, name);
  if (there?.branches.length && !there.branches.includes("main")) throw new Stop(t.onlyOthers(there.name, there.branches.slice(0, 5).join(", ")));
  const isUp = Boolean(there?.branches.length);
  const { place, commits } = isUp ? { place: there, commits: received(c, there) } : await publish(c, { there, name, login, scopes });
  if (!setRules(c, place.name, commits)) return false;
  tellNext(c, commits);
  return true;
}

// The exit code. t: config.github of the text table; openQuestion: opens the input only while something is asked, since
// git and ssh may ask for a key in the same terminal.
export async function setUpGithub(root, { name, t, env, say, openQuestion }) {
  requirePerson(env, "puts a project on GitHub and sets its rules");
  const c = { root, t, say, openQuestion, hasDone: false };
  let isDone = false;
  try {
    isDone = await setUp(c, name);
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    say(e.message);
  }
  if (!isDone && c.hasDone) say(`\n${t.goOn}\n  scripts/pmx-config github${name ? ` ${name}` : ""}`);
  return isDone ? 0 : 1;
}
