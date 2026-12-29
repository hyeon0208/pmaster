// Lands a verified change according to the "git" block of workflow.config.json (git-modes; agent-flow AF2):
// - Always on a feature branch. scripts/verify must be VERIFIED and scripts/audit-run must pass first.
// - git.autoCommit false (default): commits nothing. Prints the commands a person runs: a test commit with the criteria
//   and tests (so CI's red check sees them fail first), the change commit, then the merge or the pull request.
// - git.autoCommit true: commits the staged change on the feature branch. With git.needPR and git.autoPush it pushes the
//   branch and opens a pull request to git.mergeInto; otherwise it prints the push or merge command.
// - Merging into main or dev is never done here: a person runs the printed command or merges the pull request.
// - --ci (a project CI judges, git-config.mjs ciJudges): no local verify or audit-run; the last commit is pushed and its
//   pull request opened, once the reviewers read the fixes again (re-review: CLEAR for this content in progress.md).
// - With git.needPR and a pull request template in the project, --body <file> is needed: the text written from the
//   template (pr-body.mjs). It is checked before anything else runs; the check results go under it, folded. A pull
//   request that is already open needs none and then keeps its text.
// Usage: scripts/land [--root <path>] [--message <msg>] [--body <file>] | scripts/land --ci [--root <path>] [--body <file>]
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { draftProblems } from "./design-canvas.mjs";
import { BASE_CHECKS, ciJudges, gitConfig } from "./git-config.mjs";
import { prTemplate, prTextFile, readBody, taskPart, withDetails, withPart } from "./pr-body.mjs";
import { listProblem, isLocal, listText } from "./records.mjs";
import { tasksHere } from "./tasks-here.mjs";
import { notReReviewed } from "./status.mjs";
import { isCriteria, isTestSide } from "./verify/red.mjs";
import { field, parseTaskLines, readTaskLines } from "./task-records.mjs";
import { inProgress, numbersUsedTwice, readTasks, twiceText } from "./verify/tasks.mjs";

const SCRIPTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROTECTED_BRANCHES = new Set(["main", "dev"]);

function run(cmd, args, cwd, env = process.env) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, code: r.status, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
}
const git = (cwd, ...args) => run("git", args, cwd);

function readConfig(root) {
  try {
    return JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
  } catch {
    return {};
  }
}

// The commit message: --message, else the commit: field of the In Progress task,
// else of the one task this change finishes (pmx-run moves the task to Completed before landing): done in TASKS.md now
// and not in the last commit. The file is read, not the index: with git.autoCommit false nothing is staged.
function commitMessage(root, given) {
  if (given) return given;
  if (listText(root) === null) return null;
  if (isLocal(root)) {
    const [mine] = [...tasksHere(root).tasks, ...tasksHere(root, "Waiting for Merge").tasks];
    return (mine && field(mine.line, "commit")) || null;
  }
  const task = inProgress(readTasks(root))[0];
  if (task) return field(task.line, "commit") || null;
  const done = (tasks) => tasks.filter((t) => t.checked || t.section === "Completed");
  const name = (t) => `${t.id} ${t.title}`; // not the whole line: rewording an old one does not finish it again
  const before = new Set(done(parseTaskLines(git(root, "show", "HEAD:./TASKS.md").out)).map(name));
  const finished = done(readTaskLines(root)).filter((t) => !before.has(name(t)));
  return finished.length === 1 ? field(finished[0].line, "commit") || null : null;
}

function prBody(result, audit, evidence, landed) {
  const rows = (result.acceptance ?? []).map((a) => `| ${a.feature}/${a.id} | ${a.status} |`);
  const checks = (result.checks ?? []).map((c) => `| ${c.name} | ${c.status} |`);
  return [
    landed ? `verify: **${result.verdict}** (base ${result.base}, commit ${String(landed).slice(0, 7)}; verify ran on its staged tree)` : `verify: **${result.verdict}** (base ${result.base}; verify ran on the working tree before it was committed)`,
    "",
    "### Acceptance",
    rows.length ? ["| item | status |", "|---|---|", ...rows].join("\n") : "no acceptance items",
    "",
    "### Checks",
    checks.length ? ["| check | status |", "|---|---|", ...checks].join("\n") : "none",
    "",
    `tests ${result.testCount?.base ?? "?"} -> ${result.testCount?.current ?? "?"}`,
    "",
    `Evidence: ${evidence ?? "none"} (result.json and check logs; CI uploads its own run as the verify-evidence artifact)`,
    "",
    "### audit-run",
    "```",
    audit.trim(),
    "```",
    "",
    "Merge is left to a person. Protected paths listed above need CODEOWNERS review.",
  ].join("\n");
}

// Untracked files block land. Hiding local-only output is a one-time step for a person: the guard keeps the agent out of
// .git/info/ so it cannot hide files from the checks (fewer-interventions F6). Paths come from git with -z (no quoting or
// escapes); --untracked-files=normal names a wholly untracked folder once and a new file in a tracked folder exactly, so
// a tracked folder is never hidden. Patterns are anchored at the top (/) and shell-quoted.
const shq = (s) => `'${s.replace(/'/g, "'\\''")}'`;
export function untrackedPaths(root) {
  const r = spawnSync("git", ["status", "--porcelain=v1", "-z", "--untracked-files=normal", "--", "."], { cwd: root, encoding: "utf8" });
  return (r.stdout ?? "").split("\0").filter((e) => e.startsWith("?? ")).map((e) => e.slice(3)).sort();
}
// absolute: false gives the path relative to root (pmx-init --adopt keeps its preview free of absolute paths).
export function excludeHint(root, paths = untrackedPaths(root), { absolute = true } = {}) {
  if (!paths.length) return [];
  const file = git(root, "rev-parse", ...(absolute ? ["--path-format=absolute"] : []), "--git-path", "info/exclude").out;
  return ["If these are local-only files that should never be committed, a person runs once:", `  ! printf '%s\\n' ${paths.map((p) => shq(`/${p}`)).join(" ")} >> ${shq(file)}`];
}

export function land(argv, env = process.env) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { root: { type: "string" }, message: { type: "string" }, body: { type: "string" }, ci: { type: "boolean" } } }));
  } catch (e) {
    const removed = /--to-main|--open-pr/.test(e.message);
    return { code: 2, out: [removed
      ? "land: --to-main and --open-pr were removed (git-modes). scripts/land prints the merge or pull request command for a person to run."
      : `land: ${e.message}. usage: scripts/land [--root <path>] [--message <msg>] [--body <file>] | scripts/land --ci [--root <path>] [--body <file>]`] };
  }
  const root = path.resolve(values.root ?? ".");
  const g = gitConfig(readConfig(root));
  const out = [];
  const say = (s) => out.push(s);

  const branch = git(root, "rev-parse", "--abbrev-ref", "HEAD").out;
  if (PROTECTED_BRANCHES.has(branch) || branch === "HEAD") {
    return { code: 2, out: [`land: you are on ${branch}. Work on a feature branch (feat/<name>), then land.`] };
  }
  const broken = listProblem(root);
  if (broken) return { code: 1, out: [`land: the task list cannot be read: ${broken}`] };
  const drafts = draftProblems(root);
  if (drafts.length) return { code: 1, out: ["land: the design canvas and the task list do not agree. Nothing was committed or pushed.", ...drafts] };
  const { part, problem } = taskPart(root, readConfig(root).docsLanguage);
  if (problem) return { code: 1, out: [`land: ${problem}. Nothing was committed or pushed.`] };
  g.part = part;
  // The pull request's text is checked first: verify takes minutes.
  const asked = pullText(root, branch, g, values, env);
  if (asked.stop) return { code: 2, out: asked.stop };
  const text = asked.text;
  if (values.ci) return landCi(root, branch, g, env, text);
  if (!g.autoCommit) return suggest(root, branch, g, values.message, env, say, text) ? { code: 0, out } : { code: 1, out };

  // The commit must be exactly what verify checked: nothing unstaged or untracked left behind.
  const status = git(root, "status", "--porcelain", "--untracked-files=all", "--", ".").out.split("\n").filter(Boolean);
  const loose = status.filter((l) => !/^[MADRC] /.test(l));
  if (loose.length) {
    return { code: 2, out: ["land: stage every change you mean to commit (git add <files>) and remove the rest. Not staged:", ...loose.map((l) => `  ${l}`), ...excludeHint(root)] };
  }
  // Nothing staged (pmx-run committed the feature and any correction itself): no message is needed to land HEAD.
  const message = status.length ? commitMessage(root, values.message) : null;
  if (status.length && !message) return { code: 2, out: ["land: no commit message. Pass --message or add `-> commit: <message>` to the In Progress task."] };

  const gate = gates(root, env, say);
  if (!gate.ok) {
    say("land: nothing was committed.");
    return { code: 1, out };
  }
  if (status.length) {
    const c = git(root, "commit", "-q", "-m", message, ...(g.part && !g.needPR ? ["-m", g.part] : []));
    if (!c.ok) {
      // git prints its own reason ("nothing to commit") on stdout; hooks print on stderr. Show both (real-use F12).
      say(`land: git commit failed: ${[c.out, c.err].filter(Boolean).join("\n")}`);
      return { code: 1, out };
    }
    say(`land: committed on ${branch}: ${message}`);
  } else say(`land: nothing to commit on ${branch}; landing its last commit.`);

  if (g.needPR && g.autoPush) return openPr(root, branch, g, message, bodyWith(root, g, text, prBody(gate.result, gate.audit.out, gate.evidence, git(root, "rev-parse", "HEAD").out.trim())), env, say, Boolean(text)) ? { code: 0, out } : { code: 1, out };
  if (g.autoPush) {
    const push = git(root, "push", "-u", "origin", branch);
    say(push.ok ? `land: pushed ${branch}` : `land: push failed: ${push.err}`);
    if (!push.ok) return { code: 1, out };
  }
  say("Next, a person runs:");
  nextSteps(root, branch, g, message ?? prTitle(root, g.mergeInto), gate, say, { pushed: g.autoPush, text });
  return { code: 0, out };
}

// The text written from the project's pull request template: { text } (null when none is needed) or { stop: lines }.
function pullText(root, branch, g, values, env) {
  if (!g.needPR) return { text: null };
  const template = prTemplate(root);
  if (!values.body && !template) return { text: null };
  if (!values.body && g.autoPush && openPrOf(root, branch, env)) return { text: null }; // a new push; its text stays
  const r = values.body ? readBody(root, values.body, template) : { problem: "the pull request needs its text" };
  if (!r.problem) return r;
  const file = values.body && r.problem.startsWith(values.body) ? values.body : prTextFile("<task>");
  return { stop: [
    `land: ${r.problem}.`,
    `  1. Read ${template?.file ?? "the project's pull_request_template.md"} and write the text in ${prTextFile("<task>")}: leave out the sections that do not apply, and say what was not checked.`,
    `  2. scripts/land${values.ci ? " --ci" : ""} --body ${file.startsWith(".pmaster/pr/") ? file : prTextFile("<task>")}`,
  ] };
}
const bodyWith = (root, g, text, checks) => (text ? withDetails(withPart(text, g.part), checks, readConfig(root).docsLanguage) : withPart(checks, g.part));

// CI judges: push the last commit and open its pull request. Nothing is committed here, so what the reviewers read
// again is what lands.
function landCi(root, branch, g, env, text) {
  const out = [];
  const say = (s) => out.push(s);
  if (!ciJudges(root, readConfig(root))) {
    return { code: 2, out: [`land: --ci is for a project whose pull requests CI judges: git.needPR, git.autoCommit and git.autoPush true, and a workflow with the job "${BASE_CHECKS}". Use the judge agent and scripts/land without --ci.`] };
  }
  const loose = git(root, "status", "--porcelain", "--untracked-files=all", "--", ".").out.split("\n").filter(Boolean);
  if (loose.length) return { code: 2, out: ["land: --ci lands the last commit. Commit or remove these first:", ...loose.map((l) => `  ${l}`), ...excludeHint(root)] };
  // Before the re-review: solving either changes the content, which makes that record void.
  const { clash, twice } = mergedWith(root, g.mergeInto);
  if (clash.length) {
    return { code: 1, out: [`land: this branch conflicts with the latest ${g.mergeInto}, so CI would not even start. Nothing was pushed. In conflict:`, ...clash.map((f) => `  ${f}`),
      `Make a new branch from origin/${g.mergeInto}, move the commits there (git cherry-pick), solve the conflict, run the related tests again and land that branch.`] };
  }
  if (twice.length) return { code: 1, out: [`land: merged with the latest ${g.mergeInto}, a task number in TASKS.md names more than one task. Nothing was pushed. ${twiceText(twice)}`] };
  const open = notReReviewed(root);
  if (open.length) {
    return { code: 1, out: [`land: no "re-review: CLEAR (<key>)" for the content as it is now: ${open.join(", ")}. Move the task to Completed, let the same reviewers read the fixes again and record it (pmx-run section 5).`] };
  }
  const body = [
    `The checks of this pull request are CI's: "Verify (scripts/verify)" with its own scripts and "${BASE_CHECKS}" with those of ${g.mergeInto}. No full verify was run before it was opened.`,
    "",
    "The reviewers read the change, and read it again after the fixes (cross-review.md of the feature and its progress record).",
    "",
    "Merge is left to a person. Protected paths need CODEOWNERS review: CI's run summary lists them.",
  ].join("\n");
  return { code: openPr(root, branch, g, null, bodyWith(root, g, text, body), env, say, Boolean(text)) ? 0 : 1, out };
}

// This branch merged with origin's latest base. clash: the files that do not merge by themselves. twice: without a clash,
// the task numbers that then name two tasks because of this branch, or that did before and whose task it completes (the
// base's completed line of that number would pass for this one). Only origin's refs are fetched, no branch or file
// changes. Both empty also when git cannot tell (no origin, an old git): GitHub and CI say it then.
function mergedWith(root, base) {
  if (!git(root, "fetch", "-q", "origin", `refs/heads/${base}`).ok) return { clash: [], twice: [] };
  const r = git(root, "merge-tree", "--write-tree", "--name-only", "--no-messages", "-z", "HEAD", "FETCH_HEAD");
  const [tree, ...files] = r.out.split("\0");
  if (r.code !== 0) return { clash: r.code === 1 ? files.filter(Boolean) : [], twice: [] };
  const tasksAt = (at) => git(root, "show", `${at}:./TASKS.md`).out;
  return { clash: [], twice: numbersUsedTwice(parseTaskLines(tasksAt(tree)), tasksAt("FETCH_HEAD")).filter((t) => t.added || t.completes) };
}

const q = (s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : shq(s));

// Uncommitted paths (staged, unstaged, untracked) with renames' old paths, from git with -z. git prints them relative to
// the repository top; they are returned relative to root, where the printed commands run.
function changedPaths(root) {
  const prefix = git(root, "rev-parse", "--show-prefix").out;
  const fields = spawnSync("git", ["status", "--porcelain=v1", "-z", "--untracked-files=all", "--", "."], { cwd: root, encoding: "utf8" }).stdout.split("\0");
  const paths = [];
  for (let i = 0; i < fields.length; i++) {
    const e = fields[i];
    if (!e) continue;
    paths.push(e.slice(3));
    if (/^[RC]/.test(e)) paths.push(fields[++i]); // the old path follows a rename or copy
  }
  return [...new Set(paths.map((p) => (p.startsWith(prefix) ? p.slice(prefix.length) : p)))].sort();
}

// git.autoCommit false: verify the working tree, then print the commits and the next step. Commits nothing.
function suggest(root, branch, g, given, env, say, text) {
  const paths = changedPaths(root);
  if (!paths.length) {
    say(`land: nothing to commit on ${branch}.`);
    const gate = gates(root, env, say);
    if (!gate.ok) return false;
    say("Next, a person runs:");
    nextSteps(root, branch, g, prTitle(root, g.mergeInto), gate, say, { pushed: false, text });
    return true;
  }
  const gate = gates(root, env, say);
  if (!gate.ok) {
    say("land: not ready; nothing to commit yet.");
    return false;
  }
  // Criteria and their tests go first, alone: CI reruns each new criterion at the commit that added it and needs it
  // to fail there (red before green).
  const red = paths.some(isCriteria) ? paths.filter((f) => isCriteria(f) || isTestSide(f)) : [];
  const rest = paths.filter((f) => !red.includes(f));
  const features = [...new Set(red.filter(isCriteria).map((f) => f.split("/").at(-2)))];
  const message = commitMessage(root, given) ?? "<commit message>";
  const top = git(root, "rev-parse", "--show-toplevel").out;
  say(`land: verified. The AI does not commit (git.autoCommit is false). A person runs${top && realpathSync(top) !== realpathSync(root) ? ` in ${root}` : ""}:`);
  const add = (files, msg, more) => say(`  git add -- ${files.map(q).join(" ")} && git commit -m ${shq(msg)}${more ? ` -m ${shq(more)}` : ""}`);
  if (red.length) add(red, `test: ${features.join(", ")} acceptance criteria`);
  if (rest.length) add(rest, message, g.needPR ? "" : g.part);
  if (red.length && rest.length) say("  (keep these two commits apart and in this order: CI checks that the tests failed at the first one.)");
  if (message === "<commit message>") say("  (no commit message found: add `-> commit: <message>` to the task, or pass --message.)");
  const untracked = untrackedPaths(root);
  if (untracked.length) {
    say("  Untracked files are in the commands above. If any is local-only, leave it out and hide it instead:");
    for (const l of excludeHint(root, untracked).slice(1)) say(l);
  }
  say("Then:");
  nextSteps(root, branch, g, message, gate, say, { pushed: false, text });
  return true;
}

// The merge or pull request command. Never run here: a person runs it (or merges the pull request).
function nextSteps(root, branch, g, title, { result, audit, evidence }, say, { pushed, text }) {
  if (g.needPR) {
    const dir = evidence ? path.resolve(root, evidence) : path.join(root, ".pmaster");
    mkdirSync(dir, { recursive: true });
    const body = path.join(dir, "pr-body.md");
    writeFileSync(body, `${bodyWith(root, g, text, prBody(result, audit.out, evidence, null))}\n`);
    say(`  ${pushed ? "" : `git push -u origin ${q(branch)} && `}gh pr create --base ${g.mergeInto} --head ${q(branch)} --title ${shq(title)} --body-file ${q(path.relative(root, body))}`);
    say(`  A person merges the pull request into ${g.mergeInto}.`);
  } else {
    say(`  git switch ${g.mergeInto} && git merge --ff-only ${q(branch)}${git(root, "remote").out ? ` && git push origin ${g.mergeInto}` : ""}`);
  }
}

// The branch's open pull request ({ url, body }), or null.
function openPrOf(root, branch, env) {
  const r = run("gh", ["pr", "view", branch, "--json", "url,state,body"], root, env);
  try {
    const pr = JSON.parse(r.out);
    return r.ok && pr.state === "OPEN" ? { url: pr.url, body: pr.body ?? "" } : null;
  } catch {
    return null;
  }
}

// Push the feature branch and open a pull request to base with this body; written: the body holds a text the agent wrote,
// so an open pull request gets it too. Never merges.
function openPr(root, branch, { mergeInto: base, part }, message, body, env, say, written) {
  const push = git(root, "push", "-u", "origin", branch);
  if (!push.ok) {
    say(`land: push failed: ${push.err}`);
    return false;
  }
  say(`land: pushed ${branch}`);
  const open = openPrOf(root, branch, env);
  if (open) {
    const { url } = open;
    say(`land: pull request already open: ${url}`);
    // Without a new text only the part about the task is brought up to date.
    const next = written ? body : withPart(open.body, part);
    if (next === open.body) return true;
    const edit = run("gh", ["pr", "edit", url, "--body", next], root, env);
    say(edit.ok ? (written ? "land: its text was replaced with the new one (also what a person changed there)." : "land: the part about the task was brought up to date.") : `land: gh pr edit failed: ${edit.err}`);
    return edit.ok;
  }
  const pr = run("gh", ["pr", "create", "--base", base, "--head", branch, "--title", message ?? prTitle(root, base), "--body", body], root, env);
  if (!pr.ok) {
    say(`land: gh pr create failed: ${pr.err}`);
    return false;
  }
  say(`land: pull request to ${base}: ${pr.out}. Merging is left to a person.`);
  return true;
}

// Name the pull request (and its squash commit) after the work: skip the progress and correction commits pmx-run adds last.
function prTitle(root, base) {
  const subjects = git(root, "log", "--no-merges", "--format=%s", `${base}..HEAD`).out.split("\n").filter(Boolean);
  return subjects.find((s) => !/^chore\(correct\):|^chore: .+ progress$/.test(s)) ?? git(root, "log", "-1", "--format=%s").out.trim();
}

// verify must be VERIFIED and audit-run must pass, in that order.
function gates(root, env, say) {
  // Tests that ran on another machine are for CI's own jobs only (verify/suite-parts.mjs).
  const verify = run(path.join(SCRIPTS, "verify"), ["--root", root], root, { ...env, PMX_VERIFY_SUITE_PARTS: undefined });
  const evidence = verify.out.match(/^Evidence: (.+)$/m)?.[1];
  say(verify.out.split("\n")[0] ?? "verify: no output");
  if (verify.code !== 0) {
    say("land: verify is not VERIFIED.");
    return { ok: false };
  }
  const audit = run(path.join(SCRIPTS, "audit-run"), [root], root, env);
  say(audit.out.split("\n").at(-1) ?? "audit-run: no output");
  if (audit.code !== 0) {
    say(audit.out);
    say("land: audit-run did not pass.");
    return { ok: false };
  }
  const result = evidence && existsSync(path.resolve(root, evidence, "result.json")) ? JSON.parse(readFileSync(path.resolve(root, evidence, "result.json"), "utf8")) : { verdict: "VERIFIED" };
  return { ok: true, result, audit, evidence };
}

const isMain = (() => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (isMain) {
  const r = land(process.argv.slice(2));
  console.log(r.out.join("\n"));
  process.exit(r.code);
}
