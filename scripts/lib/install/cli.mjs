// scripts/pmx-init: make a new project from this pmaster clone.
//   scripts/pmx-init                                   terminal wizard
//   scripts/pmx-init --answers <file> --out <folder>   same answers -> same project (CI uses this)
//   ... --github <owner/repo> [--yes]                  first push and branch protection with gh
//   scripts/pmx-init --adopt <repo> [--answers <file>] [--print-answers] [--yes]
//                                                      connect an existing project (preview unless --yes)
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { isAgentSession } from "../git-config.mjs";
import { normalize } from "./answers.mjs";
import { TEXT } from "./screen/text.mjs";
import { ghReady, githubPlan, printable, runPlan } from "./github.mjs";
import { checkIdentity, checkOut, dirtyWarning, enableHooks, firstCommit, projectFiles, startList, writeFiles } from "./install.mjs";
import { makeRecords, tildePath } from "../records.mjs";

const USAGE = "usage: scripts/pmx-init [--answers <file> --out <folder>] [--github <owner/repo>] [--yes]\n       scripts/pmx-init --adopt <repo> [--answers <file>] [--print-answers] [--yes]";
const pasted = (dir) => (/^[\w./-]+$/.test(dir) ? dir : `'${dir.replaceAll("'", "'\\''")}'`); // a folder in a command to paste
const fail = (msg, code = 1) => { console.error(`pmx-init: ${msg}`); process.exit(code); };

const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const k = argv[i];
  if (k === "--yes") args.yes = true;
  else if (k === "--print-answers") args.printAnswers = true;
  else if (["--answers", "--out", "--github", "--adopt"].includes(k) && argv[i + 1]) args[k.slice(2)] = argv[++i];
  else fail(USAGE, 2);
}
if (args.adopt) {
  if (args.out || args.github) fail("--adopt cannot be used with --out or --github", 2);
  const { adoptMain } = await import("./adopt.mjs");
  process.exit(adoptMain(args));
}
if (args.printAnswers) fail("--print-answers needs --adopt <repo>", 2);
if (args.github && !/^[\w.-]+\/[\w.-]+$/.test(args.github)) fail(`--github must be <owner>/<repo>, got ${args.github}`, 2);
// Its push has no secret scan and no question of its own.
if (args.github && isAgentSession()) fail("putting a project on GitHub is a person's: leave --github out here, and a person runs scripts/pmx-config github in the new project, in a terminal of their own", 2);

let raw, autoMerge, out = args.out;
if (args.answers) {
  if (!out) fail("--answers needs --out <folder>", 2);
  try { raw = JSON.parse(readFileSync(args.answers, "utf8")); } catch (e) { fail(`${args.answers}: ${e.message}`, 2); }
} else {
  if (!process.stdin.isTTY) fail("run it in a terminal for the wizard, or pass --answers <file> --out <folder>", 2);
  if (isAgentSession()) fail("the setup screen is a person's, since it asks how far the AI may go: run it in a terminal outside Claude Code, or pass --answers <file> --out <folder>", 2);
  const login = spawnSync("gh", ["api", "user", "--jq", ".login"], { encoding: "utf8" });
  const { runWizard, stoppedText } = await import("./wizard.mjs");
  try {
    const w = await runWizard({ githubLogin: login.status === 0 ? login.stdout.trim() : undefined });
    raw = w.answers;
    autoMerge = w.autoMerge;
    out ??= w.out;
  } catch (e) {
    if (e.message !== "cancelled") throw e;
    console.error(stoppedText(e.lang));
    process.exit(130);
  }
}

const { answers, errors } = normalize(raw);
if (errors.length) fail(`answers are not valid:\n  ${errors.join("\n  ")}`, 2);
out = path.resolve(out);
const outErr = checkOut(out);
if (outErr) fail(outErr, 2);
const idErr = checkIdentity();
if (idErr) fail(idErr, 2);
const dirty = dirtyWarning();
if (dirty) console.error(dirty);

const files = projectFiles(answers, { autoMerge });
writeFiles(out, files);
firstCommit(out, answers);
let list;
try {
  list = tildePath(makeRecords(out, { "TASKS.md": startList(answers) }).dir);
} catch (e) {
  console.error(`pmx-init: the task list was not made: ${e.message}. In a terminal: scripts/pmx-task connect --new`);
}
// After the wizard the messages are in the person's language; with an answers file (scripts, agents) in English.
const says = args.answers ? null : TEXT[answers.docsLanguage].after;
console.log(says ? `✔ ${says.made(files.size, out)}` : `pmx-init: ${files.size} files in ${out}, first commit "chore: pmx-init"`);
if (list) console.log(`Task list (on this computer, not in the repository): ${list}`);

let plan = args.github ? githubPlan(args.github, answers) : githubPlan("<owner>/<repo>", answers);
let pushed = false;
if (args.github && ghReady()) {
  console.log(`About to run in ${out}:\n${printable(plan).replaceAll("--no-verify ", "")}`);
  let ok = args.yes;
  if (!ok && process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    ok = await new Promise((r) => rl.question("Run these? [y/N] ", (v) => { rl.close(); r(/^y(es)?$/i.test(v.trim())); }));
  }
  if (ok) {
    const failed = runPlan(plan, out);
    if (failed === null) pushed = true;
    else {
      console.error(`pmx-init: "${plan.steps[failed].args.join(" ")}" failed; fix it and run the rest yourself (below).`);
      plan = { ...plan, steps: plan.steps.slice(failed) };
    }
  }
}
enableHooks(out);
for (const w of plan.warnings) console.error(`warning: ${w}`);
if (!pushed) {
  const setUp = `cd ${pasted(out)} && scripts/pmx-config github`;
  // The first push skips pre-push once (--no-verify); the agent's guard blocks that, so a person runs these (real-use K2).
  const byHand = `Or create the repository first; then a person runs these in a terminal in ${out} (an AI agent is blocked from --no-verify):\n${printable(plan)}`;
  console.log(says ? `\n${says.github}\n  ${setUp}` : `\nTo put it on GitHub, a person runs this in a terminal. It makes the repository, uploads the project and sets the protection rule:\n  ${setUp}\n${byHand}`);
}
// cross-review: offered only in the terminal wizard; keys are typed there, never in an answers file.
if (!args.answers && process.stdin.isTTY) {
  const { askCrossReview } = await import("./wizard.mjs");
  if (await askCrossReview(answers.docsLanguage)) {
    spawnSync(path.join(out, "scripts", "pmx-config"), ["cross-review"], { cwd: out, stdio: "inherit" });
    // The project starts clean: the changed setting gets its own commit (real-use F7).
    const changed = spawnSync("git", ["status", "--porcelain", "--", "workflow.config.json"], { cwd: out, encoding: "utf8" }).stdout.trim();
    const c = changed ? spawnSync("git", ["commit", "-q", "-m", "chore: cross review settings", "--", "workflow.config.json"], { cwd: out, stdio: "inherit" }) : null;
    if (c && c.status !== 0) console.log(`workflow.config.json is not committed yet: cd ${pasted(out)} && git commit -m "chore: cross review settings" -- workflow.config.json`);
    else if (c && pushed) console.log(`The cross review commit is not pushed yet: cd ${pasted(out)} && git push`);
  }
  else console.log(`\n${says.cross.title} (${says.crossLater}): cd ${pasted(out)} && scripts/pmx-config cross-review`);
}
console.log(`\n${says ? says.git : "How far the AI may go (commit, push, pull request, merge): a person changes it at any time with scripts/pmx-config ai in a terminal."}`);
console.log(`\n${says ? says.next : "Next"}: cd ${pasted(out)} && npm ci${answers.frontend !== "none" ? " && (cd web && npm ci)" : ""} && scripts/verify --all`);
