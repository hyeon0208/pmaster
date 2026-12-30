// scripts/verify entry point. Verdict: VERIFIED 0, NOT VERIFIED 1, INCONCLUSIVE 2.
// Any failure makes NOT VERIFIED (fixable problems first); tool problems and flaky passes alone make INCONCLUSIVE.
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { newRunDir, priorRuns, prune, removeOldState, streakOf } from "./evidence.mjs";
import { writeAtomic } from "../state-file.mjs";
import path from "node:path";
import { parseArgs } from "node:util";
import { changedFiles, git, namedBase, resolveBase, showAt, whyNoBase } from "./git.mjs";
import { gitConfig } from "../git-config.mjs";
import { hooksOff } from "../codex/trace.mjs";
import { appNotes, runCheck, selectChecks } from "./checks.mjs";
import { loadAll, runAcceptance, unknownAlone } from "./acceptance.mjs";
import { checkRed, newItems, weakenedCriteria } from "./red.mjs";
import { failureOf } from "./signature.mjs";
import { logFile as mistakeLog, recordable, recordVerify, redPhase, taskKey } from "../mistakes.mjs";
import { compareTestCounts } from "./test-count.mjs";
import { checkVerifyFields, inProgress, numbersUsedTwice, readTasks, twiceText } from "./tasks.mjs";
import { passedInSuite, readSuite, saysItself, SUITE } from "./reuse.mjs";
import { givenParts, PARTS, takeParts } from "./suite-parts.mjs";
import { LIMIT_SEC, runWithRetry, stopRunning, tail } from "./run.mjs";
import { contentNow, forgetVerifiedContent, saveVerifiedContent } from "./last-verified.mjs";
import { wikiRecords } from "./wiki-record.mjs";

let args;
try {
  ({ values: args } = parseArgs({
    options: { root: { type: "string" }, all: { type: "boolean", default: false }, feature: { type: "string" }, base: { type: "string" }, "red-from-tests": { type: "boolean", default: false } },
  }));
} catch (e) {
  // Exit 2, not 1: a usage error says nothing about the code.
  console.error(`verify: ${e.message}\nusage: scripts/verify [--root <path>] [--all] [--feature <slug>] [--base <ref>] [--red-from-tests]`);
  process.exit(2);
}

const root = path.resolve(args.root ?? path.join(import.meta.dirname, "..", "..", ".."));
const topRes = git(root, ["rev-parse", "--show-toplevel"]);
if (!existsSync(root) || !topRes.ok) {
  console.error(`verify: ${root} is not inside a git repository.`);
  process.exit(2);
}
const top = topRes.out;
const off = hooksOff(root);
if (off) {
  console.error(`verify: ${off}. Nothing was verified.`);
  process.exit(2);
}
const rootRel = path.relative(top, root).split(path.sep).join("/");
// An unreadable config falls back to defaults here; check:config reports it as its own failure.
let workflowConfig = {};
try {
  if (existsSync(path.join(root, "workflow.config.json"))) workflowConfig = JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
} catch {}
// --base: the caller names the comparison branch (the judge passes the base it was given); otherwise the default rule.
let base, mergeBase, head;
if (args.base) {
  const mb = git(top, ["merge-base", namedBase(top, args.base), "HEAD"]);
  if (!mb.ok) {
    console.error(`verify: cannot find the base ${args.base}. Nothing was verified.`);
    process.exit(2);
  }
  ({ base, mergeBase, head } = { base: args.base, mergeBase: mb.out, head: git(top, ["rev-parse", "HEAD"]).out });
} else ({ base, mergeBase, head } = resolveBase(top, gitConfig(workflowConfig).mergeInto));
const prefix = rootRel ? `${rootRel}/` : "";
const changed = changedFiles(top, mergeBase)
  .filter((f) => f.startsWith(prefix))
  .map((f) => f.slice(prefix.length));

let configBefore = {};
try {
  configBefore = JSON.parse(showAt(top, mergeBase, `${prefix}workflow.config.json`) ?? "{}");
} catch {}

const contentBefore = contentNow(root);
const tasks = readTasks(root);
const feature = args.feature ?? inProgress(tasks).find((t) => t.feature)?.feature ?? "_run";
const evidence = newRunDir(root, feature);
mkdirSync(path.join(evidence, "logs"), { recursive: true });
const logFile = (name) => path.join(evidence, "logs", `${name}.log`);

// What runs now, so a verify killed from outside (a hook's or a shell's time limit) still leaves where it was.
const runningFile = path.join(evidence, "running.json");
// Acceptance items may run side by side: the one that started first is named, the rest are listed in "others".
const running = new Map();
const saveRunning = () => {
  const [first, ...rest] = running.values();
  if (!first) rmSync(runningFile, { force: true });
  else writeAtomic(runningFile, `${JSON.stringify(rest.length ? { ...first, others: rest.map((r) => r.name) } : first)}\n`);
};
const onStart = (name, command, { beside = false } = {}) => {
  if (!beside) running.clear();
  running.set(name, { name, command, startedAt: new Date().toISOString() });
  saveRunning();
};
for (const [signal, n] of [["SIGHUP", 1], ["SIGINT", 2], ["SIGTERM", 15]]) {
  process.once(signal, () => {
    const procs = stopRunning();
    const at = running.size ? ` while running ${[...running.values()].map((r) => `${r.name} (${Math.round((Date.now() - Date.parse(r.startedAt)) / 1000)}s)`).join(", ")}` : "";
    console.error([`verify: stopped by ${signal}${at}. Nothing was verified.`, ...procs.map((p) => `  still running: ${p}`), `Evidence: ${path.relative(process.cwd(), evidence) || "."}`].join("\n"));
    process.exit(128 + n);
  });
}

const branch = git(top, ["branch", "--show-current"]).out;
const result = { verdict: null, root: rootRel || ".", commit: head, base, mergeBase, branch, startedAt: new Date().toISOString(),
  changed, checks: [], acceptance: [], red: [], schema: [], testCount: null, tasks: null };

// 1. acceptance.json schema
const sets = loadAll(root);
for (const s of sets) result.schema.push({ feature: s.feature, file: s.rel, status: s.errors.length ? "fail" : "pass", errors: s.errors });

// 2. TASKS.md verify fields and numbers; an In Progress feature task needs criteria to check against
result.tasks = { ...checkVerifyFields(tasks), twice: numbersUsedTwice(tasks, showAt(top, mergeBase, `${prefix}TASKS.md`)) };
const twiceNow = result.tasks.twice.filter((t) => t.added), twiceBefore = result.tasks.twice.filter((t) => !t.added);
for (const t of inProgress(tasks)) {
  if (t.feature && !sets.some((s) => s.feature === t.feature)) {
    result.schema.push({ feature: t.feature, file: `product/features/${t.feature}/acceptance.json`, status: "fail",
      errors: [`${t.id} is In Progress for feature ${t.feature}, but product/features/${t.feature}/acceptance.json does not exist. Write the criteria first.`] });
  }
}

// the wiki pages that each finished feature or bug task says it changed
result.wiki = wikiRecords({ top, rootRel, root, mergeBase, changed, mergeInto: gitConfig(workflowConfig).mergeInto });

// 3. test count and skips against the merge-base
result.testCount = compareTestCounts({ top, rootRel, root, mergeBase });

// 4. base checks; the test suite also writes down which tests passed (suite-report.mjs), for step 5
const suiteFile = path.join(evidence, "suite.jsonl");
const given = givenParts();
let partsUnused = null; // why the suite ran here although CI gave the results of its parts
for (const check of selectChecks({ root, changed, all: args.all, mergeBase, head, config: workflowConfig })) {
  if (given && check.name === SUITE) {
    const taken = takeParts({ given, top, rootRel, root, changed, command: check.cmd, log: logFile(SUITE), suiteFile });
    if (taken.row) {
      result.checks.push(taken.row);
      continue;
    }
    partsUnused = taken.why;
    rmSync(suiteFile, { force: true });
  }
  onStart(check.name, check.cmd);
  result.checks.push(await runCheck(check, root, logFile(check.name), check.name === SUITE ? { PMX_VERIFY_SUITE_REPORT: suiteFile } : {}));
}
const suite = !saysItself(changed) && result.checks.some((c) => c.name === SUITE && c.status === "pass") ? readSuite(suiteFile) : null;

// 5. every acceptance item, every run (the regression set), side by side when the project says its items allow it. An item
// that names tests the suite just passed takes that result; one new since the merge-base always runs its own command.
const fresh = new Set(newItems({ top, rootRel, mergeBase, sets }).map((n) => `${n.feature}/${n.item.id}`));
running.clear();
try {
  result.acceptance = await runAcceptance({ sets, config: workflowConfig, run: async (s, item) => {
    const name = `acceptance-${s.feature}-${item.id}`;
    if (!fresh.has(`${s.feature}/${item.id}`) && passedInSuite(item.verify, root, suite)) {
      return { feature: s.feature, id: item.id, command: item.verify, log: logFile(SUITE), status: "pass", exitCode: 0, attempts: 0, from: SUITE };
    }
    onStart(name, item.verify, { beside: true });
    const r = await runWithRetry(item.verify, root, logFile(name), LIMIT_SEC);
    running.delete(name);
    saveRunning();
    return { feature: s.feature, id: item.id, command: item.verify, log: logFile(name), ...r };
  } });
} catch (e) {
  stopRunning(); // one item could not be run at all (its log, for example): the ones beside it must not outlive verify
  throw e;
}

// 6. red check for items new since the merge-base
result.criteriaChanged = weakenedCriteria({ top, rootRel, mergeBase, sets });
// --red-from-tests (the judge): uncommitted criteria are rerun with only the criteria and tests, not the author's record.
const runs = new Map(result.acceptance.map((a) => [`${a.feature}/${a.id}`, a]));
result.red = await checkRed({ onStart, top, rootRel, root, mergeBase, items: newItems({ top, rootRel, mergeBase, sets }), runs, changed, fromTests: args["red-from-tests"] });
for (const r of result.red) {
  if (r.output !== undefined) writeFileSync(logFile(`red-${r.feature}-${r.id}`), r.output);
}
rmSync(runningFile, { force: true });

// Verdict
const noBase = base ? null : whyNoBase(top); // the checks ran all the same: what fails is told too
const rows = [
  ...(noBase ? [{ kind: "base", name: "branch", status: "inconclusive", reason: noBase }] : []),
  ...result.schema.flatMap((s) => (s.status === "fail" ? s.errors.map((e) => ({ kind: "schema", name: s.file, status: "fail", reason: e })) : [])),
  ...(result.tasks.status === "fail" ? [{ kind: "tasks", name: "TASKS.md", status: "fail", reason: result.tasks.reason }] : []),
  ...(twiceNow.length ? [{ kind: "tasks", name: "TASKS.md", status: "fail", reason: twiceText(twiceNow) }] : []),
  ...result.wiki.problems.map((p) => ({ kind: "wiki", name: p.id, status: "fail", reason: p.reason })),
  ...(result.testCount.status === "fail" ? [{ kind: "tests", name: "test count", status: "fail", reason: result.testCount.reason }] : []),
  ...result.checks.map((c) => ({ kind: "check", name: c.name, status: c.status, reason: c.reason, timedOut: c.timedOut, log: c.log, output: c.output, exitCode: c.exitCode, tests: c.tests, failures: c.failures })),
  ...result.acceptance.map((a) => ({ kind: "acceptance", name: `${a.feature}/${a.id}`, status: a.status, reason: a.reason, timedOut: a.timedOut, log: a.log, output: a.output, exitCode: a.exitCode, tests: a.tests, failures: a.failures })),
  ...result.red.map((r) => ({ kind: "red", name: `${r.feature}/${r.id}`, status: r.status, reason: r.reason, timedOut: r.timedOut })),
  ...result.criteriaChanged.map((c) => ({ kind: "criteria", name: `${c.feature}/${c.id}`, status: "fail",
    reason: c.kind === "removed"
      ? `this approved criterion was removed (verify was "${c.was}"). Removing an existing criterion needs human approval.`
      : `verify command changed from "${c.was}" to "${c.now}". Changing an existing criterion needs human approval. Add a new id instead.` })),
];
const bad = rows.filter((r) => r.status === "fail");
const unsure = rows.filter((r) => r.status === "inconclusive" || r.status === "flaky");
// INCONCLUSIVE counts as a failure for the same-failure limit too (agent-flow intent).
// A cut command's signature is fixed: its output so far, the processes and the seconds differ from run to run.
// A failure with nothing to read (no output, no reason) is silent: its cause cannot be told (signature.mjs failureOf).
const failed = (bad.length ? bad : unsure).map(failureOf);
result.signatures = failed.map((f) => f.signature);
result.verdict = bad.length ? "NOT VERIFIED" : unsure.length ? "INCONCLUSIVE" : "VERIFIED";
result.failed = [...bad, ...unsure].map((r) => ({ name: `${r.kind} ${r.name}`, status: r.status, tests: r.tests ?? [] }));
result.passed = result.acceptance.filter((a) => a.status === "pass").length;
const code = { VERIFIED: 0, "NOT VERIFIED": 1, INCONCLUSIVE: 2 }[result.verdict];

const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === "output" || k === "failures" ? undefined : v)));
// The same-failure streak goes into this run's result.json, so the next run carries it on (evidence.mjs streakOf).
result.streak = streakOf(priorRuns(root, feature, evidence), strip(result));
writeAtomic(path.join(evidence, "result.json"), `${JSON.stringify(strip(result), null, 2)}\n`);
let notKept = null;
// Tests that ran on another machine are CI's to believe, not the Stop hook's: anyone can set the variables that say so.
const elsewhere = result.checks.find((c) => c.from === PARTS);
if (result.verdict === "VERIFIED" && !elsewhere) notKept = saveVerifiedContent(root, { commit: head, at: result.startedAt, relRoot: result.root, mergeBase, contentBefore });
else forgetVerifiedContent(root);

// Report
const rel = (p) => path.relative(process.cwd(), p) || ".";
// Same-failure limit (agent-flow AF8): consecutive runs of this feature failing with the same signature, read back
// from the evidence of earlier runs (evidence.mjs streakOf). It never changes the verdict.
const maxSame = Number.isInteger(workflowConfig.maxSameFailure) && workflowConfig.maxSameFailure > 0 ? workflowConfig.maxSameFailure : 3;
removeOldState(root);
const counts = result.streak.counts;
// A silent failure (no output to read) may come from different causes, so it stops only at twice the limit: later, but
// never avoided by swallowing a command's output.
const silentSigs = new Set(failed.filter((f) => f.silent).map((f) => f.signature));
const limitOf = (sig) => (silentSigs.has(sig) ? 2 * maxSame : maxSame);
result.sameFailure = Object.entries(counts).filter(([sig, n]) => n >= limitOf(sig)).map(([sig, n]) => ({ signature: sig, count: n }));
if (result.sameFailure.length) {
  writeAtomic(path.join(evidence, "result.json"), `${JSON.stringify(strip(result), null, 2)}\n`);
  const progress = path.join(root, "product", "features", feature, "progress.md");
  const when = result.startedAt.slice(0, 16).replace("T", " ");
  const note = result.sameFailure.map((f) => `- ${when} same-failure: ${f.signature} ×${f.count} (limit ${limitOf(f.signature)}). Stopped; premises and attempts follow.\n`).join("");
  if (feature !== "_run" && existsSync(path.dirname(progress))) appendFileSync(progress, note);
  else {
    mkdirSync(path.join(root, ".pmaster", "state"), { recursive: true });
    appendFileSync(path.join(root, ".pmaster", "state", "same-failure.log"), note);
  }
}

// Mistake log (self-correct SC3, SC5): failures of one task on a named branch, outside CI and the red phase.
// STOP is recorded in any phase. A logging problem never changes the verdict.
const mistakeLines = [];
if (result.verdict !== "VERIFIED") {
  try {
    const { key, count } = taskKey(rootRel, tasks, args.feature);
    const stopSigs = new Set(result.sameFailure.map((f) => f.signature));
    const file = mistakeLog(top);
    if (!recordable(top) || !file) {
      // judge and CI worktrees, or no git common dir: nothing to record
    } else if (!key) {
      if (count > 1) mistakeLines.push(`  note: ${count} tasks are In Progress; pass --feature <slug> to record this failure in .pmaster/mistakes.jsonl.`);
    } else {
      const red = redPhase({ top, rootRel, root, items: newItems({ top, rootRel, mergeBase, sets }), redRows: result.red });
      // Only real failures are mistakes; INCONCLUSIVE and flaky rows are the environment (they still count toward STOP).
      // A silent failure is never one: its signature would join failures of different causes into one mistake.
      const loud = failed.filter((f) => !f.silent);
      const keep = red || result.verdict !== "NOT VERIFIED" ? loud.filter((f) => stopSigs.has(f.signature)) : loud;
      result.mistakes = recordVerify({ file, task: key, root: rootRel || ".", commit: head, failures: keep, stopSigs, files: changed, at: result.startedAt });
      if (red && !keep.length) mistakeLines.push("  note: red phase (new criteria, no implementation yet): failures are not recorded as mistakes.");
      for (const m of result.mistakes.filter((x) => x.created)) mistakeLines.push(`  mistake ${m.id} recorded. After fixing it, add the cause: scripts/mistakes note ${m.id} --cause "<one line>"`);
    }
  } catch (e) {
    mistakeLines.push(`  warning: could not record the mistake (${e.message}).`);
  }
}

if (result.mistakes) writeAtomic(path.join(evidence, "result.json"), `${JSON.stringify(strip(result), null, 2)}\n`);
try {
  prune(root, { keep: Math.max(5, maxSame), current: evidence });
} catch (e) {
  mistakeLines.push(`  warning: could not prune old evidence (${e.message}).`);
}

const NAMED = 10; // failed tests named under a row; result.json has them all
const lines = [`verify: ${result.verdict} (root ${result.root}, base ${base ?? "none"}, merge-base ${mergeBase.slice(0, 7)})`];
if (mergeBase === head) lines.push("  note: merge-base is HEAD: only uncommitted changes are compared (new items, test counts).");
const ran = result.checks.length + result.acceptance.length + result.red.length;
if (result.testCount.revertOf) lines.push(`  exact revert of ${result.testCount.revertOf.slice(0, 12)}: fewer tests are allowed (a person merges reverts). CI does not allow it.`);
lines.push(`  ran ${result.checks.length} checks, ${result.acceptance.length} acceptance items, ${result.red.length} red checks; tests ${result.testCount.base} -> ${result.testCount.current}`);
for (const note of appNotes({ root, config: workflowConfig, before: configBefore })) lines.push(`  note: ${note}`);
if (twiceBefore.length) lines.push(`  note: already so on the base, not counted against this change: ${twiceText(twiceBefore)}`);
for (const n of result.wiki.notes) lines.push(`  note: ${n.id}: ${n.reason}`);
if (elsewhere) lines.push(`  ${SUITE} was not run here: its result is that of the ${elsewhere.parts ?? "failed"} parts that other machines of this CI run ran on the same files.`);
if (partsUnused) lines.push(`  note: the results of the parts were not used (${partsUnused}), so ${SUITE} ran here.`);
const taken = result.acceptance.filter((a) => a.from === SUITE).length;
if (taken) lines.push(`  ${taken} of the acceptance items name tests that ${SUITE} had just passed: its result was used, they were not run again.`);
for (const x of unknownAlone(workflowConfig, sets)) lines.push(`  note: verify.alone names "${x}" (workflow.config.json), but no acceptance item matches it.`);
if (notKept) lines.push(`  note: ${notKept}, so the Stop hook will verify again.`);
const mayNeed = result.red.filter((r) => r.kept);
if (mayNeed.length) lines.push(`  note: red ${mayNeed.map((r) => `${r.feature}/${r.id}`).join(", ")}: files that git does not have stayed out of the checkout (settings, keys, databases, files that verify may not read) in ${[...new Set(mayNeed.flatMap((r) => r.kept))].join(", ")}. A criterion that needs one of them fails there without being red.`);
if (ran === 0) lines.push("  note: nothing changed since the merge-base and no acceptance items, so nothing ran.");
for (const r of [...bad, ...unsure]) {
  lines.push(`  ${r.status.padEnd(12)} ${r.kind} ${r.name}${r.reason ? `: ${r.reason}` : ""}${r.log ? ` (log ${rel(r.log)})` : ""}`);
  if (r.tests?.length) lines.push(`      failed tests: ${r.tests.slice(0, NAMED).map((t) => t.slice(0, 160)).join("; ")}${r.tests.length > NAMED ? `; and ${r.tests.length - NAMED} more` : ""}`);
  if (r.status !== "flaky" && failureOf(r).silent) {
    lines.push(`      printed nothing (exit ${r.exitCode ?? "?"}): its cause cannot be told, so it is not recorded as a mistake and stops only after ${2 * maxSame} runs in a row. Make the command print what failed (do not swallow it with grep -q or /dev/null).`);
  }
  if (r.status === "fail" && r.output) lines.push(tail(r.output, 12).replace(/^/gm, "      | "));
}
if (unsure.some((r) => r.status === "flaky")) lines.push("  flaky = failed, then passed on rerun. It does not count as a pass; find the cause of the flakiness.");
if (unsure.some((r) => r.timedOut)) lines.push("  timed out = verify cut a command that did not end. The code or the environment may hang: look at the process named above. It is neither a pass nor a failure.");
if (unsure.some((r) => r.status === "inconclusive" && !r.timedOut && r.kind !== "base")) lines.push("  inconclusive = could not decide because of the environment. Run scripts/doctor; verify does not change the environment.");
for (const f of result.sameFailure) lines.push(`  STOP same-failure limit: "${f.signature}" failed ${f.count} times in a row (maxSameFailure ${maxSame}${silentSigs.has(f.signature) ? ", twice that for a failure with no output" : ""}). Stop, write your premises and attempts in progress.md, and ask a person. Do not loosen the check.`);
lines.push(...mistakeLines);
lines.push(`Evidence: ${rel(evidence)}`);
console.log(lines.join("\n"));

if (process.env.GITHUB_STEP_SUMMARY) {
  const md = [`## verify (${result.root}): ${result.verdict}`, "", "| kind | name | status |", "|---|---|---|",
    ...rows.map((r) => `| ${r.kind} | ${r.name} | ${r.status} |`), ""];
  const diff = git(top, ["diff", mergeBase, "--", `${prefix}product/features/*/acceptance.json`]).out;
  md.push("### acceptance.json changes", "", diff ? `\`\`\`diff\n${diff}\n\`\`\`` : "none", "");
  // A baseline bump is the only trace that someone re-checked the reference, so reviewers must see it.
  const refStat = git(top, ["diff", "--stat", mergeBase, "--", `${prefix}docs/reference-code`]).out;
  const baselines = git(top, ["diff", mergeBase, "-G", "^- (Baseline|기준 버전):", "--", `${prefix}docs/reference-code`]).out;
  md.push("### reference-code changes", "", refStat ? `\`\`\`\n${refStat}\n\`\`\`` : "none", "");
  if (baselines) md.push("#### baseline lines", "", `\`\`\`diff\n${baselines}\n\`\`\``, "");
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join("\n"));
}
process.exit(code);
