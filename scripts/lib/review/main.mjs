#!/usr/bin/env node
// One review for plans and code (review-unify, the pmx-review skill):
//   scripts/review [plan|code] [<slug>] [--reviewers N|N-M] [--size tiny|small|normal|large] [--root <path>]
//   scripts/review subscription [--again]   the question whether reviews may use the person's Codex, or why not to ask
// No stage: the one In Progress task's feature, plan before its approval line and code after.
// Picks 1 to 5 reviewers (the range: in an autonomous run the one the person approved on its start screen, else
// --reviewers, the feature's progress.md "reviewers:" line, or review.reviewers in workflow.config.json; the size
// inside it; without any of them one, and two or three for risky work), splits every perspective over them, runs the seats
// outside models take (cross review on, or the person's subscribed Codex, after the secret check) and prints a brief for
// every other seat, which the leader starts as a sub-agent of the AI whose session runs the review (HOSTS): Claude, or
// Codex when it runs in Codex, where the person's Claude may take a seat (claude-reviewer.mjs). A model without a key,
// over its limit or failing is replaced by such a sub-agent. In the code those seats are "claude", whichever AI it is.
// The record (lineup, outside opinions, decision tables; never the briefs) is appended to the feature's cross-review.md.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { aheadText, buildMaterial, callReviewer, enabled, loadKeys, outsideModels, readConfig, redactor, reviewerProblems, secretProblem } from "../cross-review.mjs";
import { attended } from "../auto/hook.mjs";
import { paths, stateDir } from "../auto/state.mjs";
import { configLang } from "../auto/text.mjs";
import { isCodexSession } from "../git-config.mjs";
import { clip } from "../task-records.mjs";
import { featureState } from "../task-state.mjs";
import { REAL_COMMITS, resolveBase } from "../verify/git.mjs";
import { inProgress, readTasks } from "../verify/tasks.mjs";
import { hasDesign } from "../design-canvas.mjs";
import { changeOf } from "./change.mjs";
import { CLAUDE_REVIEWER, claudeAnswer, claudeLoginProblem, claudeText } from "./claude-reviewer.mjs";
import { configRange, decidesMerge, DEFAULT, parseRange, perspectiveText, rangeText, RELATED_TESTS, reviewerCount, riskyPath, seats, sizeOf, touchesScreen, withheldText } from "./lineup.mjs";
import { missingText, plainDiff, topOf } from "./patch.mjs";
import { autoRun, codexAnswer, loginProblem, markCodexFailed, questionOf, savedAnswer, shortReason } from "./subscription.mjs";

const TIMEOUT_MS = 120_000;
const HOSTS = {
  claude: { by: "Claude sub-agent", own: "Claude's", start: "Start each as its own sub-agent (Agent tool) at the same time, with a fresh context:" },
  codex: { by: "Codex sub-agent", own: "Codex's", start: "Start each as its own sub-agent (spawn_agent) at the same time, with a fresh context, and wait for all of them:" },
};
const LANG = { en: "English", ko: "Korean", zh: "Chinese" };
const USAGE = "usage: scripts/review [plan|code] [<slug>] [--reviewers N|N-M] [--size tiny|small|normal|large] [--root <path>]\n       scripts/review subscription [--again] [--root <path>]";

const git = (root, ...args) => {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};
const featureDir = (root, slug) => path.join(root, "product", "features", slug);

// plan before the feature's acceptance approval line, code after (the same reading as the plan gate).
export function pickStage(root, slug) {
  return featureState(root, slug).missing.some((m) => m.startsWith("the approval line")) ? "plan" : "code";
}

// The question for AskUserQuestion, or one line that says why not to ask. Calls no model. Asked again to turn off a Codex
// that is in use, it needs no login.
async function subscription(root, again, env = process.env) {
  const no = (why) => `review subscription: no question: ${why}`;
  if (isCodexSession(env)) return no("in Codex it is Claude that reviews may use too: a person runs scripts/pmx-config reviewer in a terminal of their own");
  if (!attended(env)) return no("this window cannot keep the answer (only a person's own Claude Code terminal window can)");
  const saved = savedAnswer(root, env);
  if (!again && saved?.current) return no(`already answered for this project: ${saved.codex} (scripts/review subscription --again asks again)`);
  const config = readConfig(root);
  const listed = enabled(config) && [].concat(config.crossReview.reviewers ?? []).some((r) => r?.provider === "codex");
  if (!again && listed) return no("crossReview in workflow.config.json already uses Codex (scripts/review subscription --again lets the person answer for themselves)");
  const problem = again && (saved || listed) ? null : await loginProblem(env);
  if (problem) return no(problem);
  return `Ask the person this with AskUserQuestion, every text exactly as it is (with any other text the answer is not saved):\n${JSON.stringify(questionOf(configLang(root)), null, 2)}`;
}

// The range the person approved for that run.
function autoRange(root, env) {
  const run = autoRun(root, env);
  if (!run) return null;
  try {
    return { range: parseRange(run.reviewers), from: "the autonomous run's start screen" };
  } catch (e) {
    throw new Error(`the autonomous run's approved range: ${e.message}`);
  }
}

// The range and where it came from: an autonomous run's approved range, then --reviewers, the last "reviewers:" line
// of the feature's progress.md (unless it says "default", which is no number), the config, or nowhere: the default.
function rangeOf(root, slug, flag, config, env) {
  const approved = autoRange(root, env);
  if (approved) return approved;
  if (flag !== undefined) {
    try {
      return { range: parseRange(flag), from: "--reviewers" };
    } catch (e) {
      throw new Error(`--reviewers: ${e.message}`);
    }
  }
  const file = slug && path.join(featureDir(root, slug), "progress.md");
  const lines = file && existsSync(file) ? [...readFileSync(file, "utf8").matchAll(/^- \S+ reviewers: (.*)$/gm)] : [];
  if (lines.length) {
    try {
      // "<range>" or "<range> (by <who>)": anything else ("2 - 4") is an error, never its first number.
      const value = lines.at(-1)[1].match(/^(\S+)(?:\s+\(by [^)]*\))?\s*$/)?.[1];
      if (value === undefined) throw new Error(`malformed "${lines.at(-1)[1].trim()}" (write "- <date> reviewers: N or N-M (by <who>)")`);
      const range = parseRange(value);
      if (range !== DEFAULT) return { range, from: "progress.md" };
    } catch (e) {
      throw new Error(`product/features/${slug}/progress.md reviewers line: ${e.message}`);
    }
  }
  const range = configRange(config);
  return { range, from: range === DEFAULT ? null : "config" };
}

// A plan has no change to measure yet: the files its task names in TASKS.md, and what is in a named folder that decides
// a merge (the folder's own name does not say so). null: nothing risky.
function plannedRisk(root, slug) {
  const files = inProgress(readTasks(root)).filter((t) => t.feature === slug).flatMap((t) => t.files);
  if (!files.length) return null;
  const inside = git(root, "ls-files", "-z", "--", ...files.map((f) => `:(literal)${f}`)) ?? "";
  const risky = files.flatMap((f) => [f, `${f}/`]).find(riskyPath) ?? inside.split("\0").find(decidesMerge);
  return risky ? clip(risky) : null;
}

function stageAsk(stage) {
  return stage === "plan"
    ? "Sort every finding into one of two kinds: \"fix in the plan\" (the plan itself can answer it; say the fix) or \"needs the person's decision\" (give the choices and your recommended answer)."
    : "List concrete problems only: for each, what, why it matters and a suggestion, with the file and line when you can.";
}

const what = (stage) => (stage === "plan" ? "a feature plan (intent and acceptance criteria) before it is approved" : "a code change after its checks passed");

function outsidePrompt(seat, stage, { material, held, missing }, config) {
  return [
    `You are an independent reviewer of ${what(stage)}. Other reviewers see the same material; you do not see their opinions.`,
    `Lead perspective: ${seat.lead}`,
    perspectiveText(seat, stage),
    stageAsk(stage),
    "Say plainly when you find nothing important.",
    `Answer in ${LANG[config.docsLanguage] ?? "English"}. Under 400 words.`,
    ...withheldText(held, false),
    ...missingText(missing, false),
    "",
    "=== material ===",
    material,
  ].join("\n");
}

// A sub-agent's shell does not have this process's environment, and it runs git commands of its own.
const SETUP = `export ${Object.entries(REAL_COMMITS).map(([k, v]) => `${k}=${v}`).join(" ")}`;

// The brief names files and commands, never the material itself (the record is committed; see progress.md).
// held: the changed files an outside reviewer of this review did not get. hidden, ahead: see buildMaterial.
function claudeBrief(seat, stage, slug, { base, mergeBase, top }, config, { held, hidden, ahead }, host) {
  const diff = `git ${plainDiff(mergeBase).join(" ")}`;
  const spec = slug ? `product/features/${slug}/intent.md and acceptance.json (and implementation.md if there is one)` : "(no feature: review the change on its own)";
  const material = stage === "plan"
    ? [`Read ${spec}, and product/PRODUCT.md for policy. Do not read product/features/${slug}/cross-review.md (other opinions).`]
    : [
      `Run \`${SETUP}\` first in every shell command that uses git: a repository can make git show other content for a commit than what is pushed.`,
      `The change against ${base}: \`${diff} -- . ':(exclude)product/features/*/cross-review.md'\` and new files \`git ls-files --others --exclude-standard\`; commits \`git log ${mergeBase}..HEAD --oneline\`. Do not read any product/features/*/cross-review.md (other opinions).`,
      ...(hidden?.length ? [`That command does not show here what is changed in these files, or not all of it: git takes them for binary ones, was told not to look at them, or is set up in another way. Look at each, but for pictures and the like, with \`git show ${mergeBase}:<file> | diff -u - "${top}/<file>"\`: ${JSON.stringify(hidden)}`] : []),
      ...(ahead?.length ? [`Look at what is committed too (\`git show HEAD:<file>\`): ${aheadText(ahead)}`] : []),
      `The spec: ${spec}. Rules: AGENTS.md files and docs/reference-code for this stack.`,
      "You may read files and run tests or commands to confirm a problem. Do not edit files, commit or push.",
      RELATED_TESTS,
    ];
  return [
    `#### ${seat.id} (${host.by})`,
    "",
    `You are an independent reviewer of ${what(stage)}. You do not see the other reviewers' opinions; the author's claims are not evidence.`,
    perspectiveText(seat, stage),
    ...material,
    ...withheldText(held, true),
    stageAsk(stage),
    `Answer in ${LANG[config.docsLanguage] ?? "English"}. Under 400 words.`,
    "",
  ].join("\n");
}

// outsideSeats: how many seats the outside models had at first; Claude may have taken them since (note).
function record({ stage, slug, count, size, range, from, risky, lineup, outsideSeats, unused, broken = [], opinions, host }) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const when = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const lines = [
    `## Review (${stage}) ${when} ${slug ?? "(no feature)"}`,
    "",
    `Reviewers: ${count} (size ${size}, range ${rangeText(range)}${from ? ` from ${from}` : ""}${risky ? `, risky: ${risky}` : ""})`,
    "",
    "### Lineup",
    "",
    "| Seat | Perspectives | Persona | By | Note |",
    "|---|---|---|---|---|",
    ...lineup.map((s) => `| ${s.id} | ${s.perspectives.join(", ")} | ${s.persona} | ${s.kind === "external" ? `${s.reviewer.name ?? s.reviewer.provider} (${s.reviewer.model ?? s.reviewer.provider})` : host.by} | ${s.note ?? ""} |`),
    "",
  ];
  for (const r of broken) lines.push(`${r.name ?? r.provider}: not used, bad config (${reviewerProblems(r).join("; ")})`, "");
  for (const r of unused.filter((r) => r.refused)) lines.push(`${r.name ?? r.provider}: not used, ${r.refused}`, "");
  if (unused.length) lines.push(`Not used (${outsideSeats ? "more models than seats" : `every seat is ${host.own}`}): ${unused.map((r) => r.name ?? r.provider).join(", ")}`, "");
  lines.push("### Opinions", "");
  if (!opinions.length) lines.push(`No outside model answered here; the ${host.by}s report to the leader.`, "");
  for (const o of opinions) lines.push(`#### ${o.seat}: ${o.name}`, "", o.text.trim(), "");
  lines.push(
    "### Leader decision",
    "",
    stage === "plan"
      ? "<!-- The leader checks every point itself (no majority vote). Fix in the plan what the plan can answer; put what needs the person's decision, with a recommended answer, into the grilling questions (pmx-grill). -->"
      : "<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->",
    "",
    "| Point (seat) | Decision | Reason |",
    "|---|---|---|",
    "",
  );
  if (count >= 2) {
    lines.push(
      "### Fresh start decision",
      "",
      "<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (in TASKS.md only when it really happens in normal use, with one sentence that says when and what harm it does), and the reason. A security problem that someone can cause on purpose counts, however rare: say what has to be protected, never how to break it, in any file of the repository. -->",
      "",
      "| Alternative | Choice | Reason |",
      "|---|---|---|",
      "",
    );
  }
  return lines.join("\n");
}

// The outside models with the person's answers. In Codex their yes to Codex gives no seat, since Codex has the others, and
// their yes to Claude gives one. An autonomous run has no answer about Claude.
function modelsFor(root, listed, keys, inCodex, env) {
  const codex = codexAnswer(root, env);
  if (!inCodex) return outsideModels(listed, codex, keys);
  const models = outsideModels(listed, codex === "yes" ? null : codex, keys);
  return !env.PMX_AUTO_RUN && claudeAnswer(root, env) === "yes" ? [...models, CLAUDE_REVIEWER] : models;
}

// Says once in a project that the person can turn Claude on, while they did not answer and Claude could be called.
async function tellOfClaude(root, env) {
  const told = path.join(root, ".pmaster", "state", "claude-reviewer-told");
  if (env.PMX_AUTO_RUN || claudeAnswer(root, env) || existsSync(told) || await claudeLoginProblem(env)) return "";
  mkdirSync(path.dirname(told), { recursive: true });
  writeFileSync(told, "");
  return `\nreview: tell the person: ${claudeText(configLang(root)).tell}`;
}

// Returns { code, out, err }; out and err never hold a key value.
export async function run({ root, stage, slug, reviewers, size, env = process.env }) {
  const config = readConfig(root);
  if (stage === undefined || slug === undefined) {
    const tasks = inProgress(readTasks(root)).filter((t) => t.feature);
    if (slug !== undefined) {
      // named: nothing to pick
    } else if (tasks.length === 1) slug = tasks[0].feature;
    else if (tasks.length > 1 || stage === undefined || stage === "plan") return { code: 2, out: "", err: `scripts/review: ${tasks.length} In Progress tasks with a feature; say what to review: scripts/review plan|code <slug>` };
  }
  if (slug !== undefined && !/^[a-z0-9-]+$/.test(slug)) return { code: 2, out: "", err: `scripts/review: bad slug "${slug}"` };
  stage ??= pickStage(root, slug);
  const base = resolveBase(root, config.git?.mergeInto);
  let range;
  let from;
  try {
    ({ range, from } = rangeOf(root, slug, reviewers, config, env));
  } catch (e) {
    return { code: 2, out: "", err: `scripts/review: ${e.message}` };
  }
  let screen = false;
  const change = changeOf(root, base.mergeBase);
  const risky = (stage === "plan" ? plannedRisk(root, slug) : null) ?? change.risky;
  if (stage === "code") {
    screen = touchesScreen(change.changed, change.apps);
    size ??= sizeOf(change);
  } else {
    screen = Boolean(slug) && hasDesign(root, slug);
    size ??= "normal";
  }
  let count;
  try {
    count = reviewerCount({ size, screen, range, risky: Boolean(risky) });
  } catch (e) {
    return { code: 2, out: "", err: `scripts/review: ${e.message}` };
  }
  const listed = enabled(config) && Array.isArray(config.crossReview.reviewers) ? config.crossReview.reviewers : [];
  const keys = listed.length ? loadKeys(root, listed, env) : {};
  const inCodex = isCodexSession(env);
  const host = inCodex ? HOSTS.codex : HOSTS.claude;
  const models = modelsFor(root, listed, keys, inCodex, env);
  const broken = listed.filter((r) => reviewerProblems(r).length);
  const lineup = seats({ stage, count, screen, external: models, risky: Boolean(risky) });
  const used = lineup.filter((s) => s.kind === "external").length;
  const unused = models.filter((r) => !lineup.some((s) => s.reviewer === r));
  const m = buildMaterial(root, stage, slug, config);
  if (m.error) return { code: m.error.startsWith("nothing to review") ? 0 : 2, out: m.error.startsWith("nothing to review") ? `review: ${m.error}` : "", err: m.error.startsWith("nothing to review") ? "" : `scripts/review: ${m.error}` };

  const toClaude = (s, note) => Object.assign(s, { kind: "claude", note, reviewer: undefined });
  const opinions = [];
  let warning = "";
  if (used) {
    const redact = redactor(keys);
    const secret = secretProblem(m.whole, keys);
    if (secret) {
      if (/contains the value|found a secret/.test(secret)) warning = "WARNING: a secret is in the change. Nothing was sent outside; remove it before landing.";
      for (const s of lineup.filter((x) => x.kind === "external")) toClaude(s, `not sent: ${redact(secret)}`);
    } else {
      const timeoutMs = Number(env.CROSS_REVIEW_TIMEOUT_MS) || TIMEOUT_MS;
      await Promise.all(lineup.filter((s) => s.kind === "external").map(async (s) => {
        const r = s.reviewer;
        const name = r.name ?? r.provider;
        try {
          const text = await callReviewer(r, outsidePrompt(s, stage, m, config), keys, timeoutMs);
          opinions.push({ seat: s.id, name: `${name} (${r.model ?? r.provider})`, text: redact(text) });
        } catch (e) {
          const why = e?.name === "TimeoutError" ? `timed out after ${timeoutMs} ms` : e?.message ?? String(e);
          const auto = r.subscription && autoRun(root, env);
          let unkept = "";
          try {
            if (auto) markCodexFailed(paths(stateDir(root, env)).runDir(auto.id), redact(why));
          } catch (err) {
            unkept = ` (not kept for the run: ${err.code ?? err.message})`; // Claude takes the seat all the same
          }
          toClaude(s, `replaced ${name}: ${shortReason(redact(why).replace(/\s*\n\s*/g, " ").replace(/\|/g, "/"))}${unkept}`);
        }
      }));
      opinions.sort((a, b) => lineup.findIndex((s) => s.id === a.seat) - lineup.findIndex((s) => s.id === b.seat));
    }
  }
  const text = record({ stage, slug, count, size, range, from, risky, lineup, outsideSeats: used, unused, broken, opinions, host });
  const claude = lineup.filter((s) => s.kind === "claude");
  const briefs = claude.length ? [`### ${host.by} briefs`, "", host.start, "", ...claude.map((s) => claudeBrief(s, stage, slug, { ...base, top: topOf(root) }, config, { ...m, held: used ? m.held : [] }, host))].join("\n") : "";
  let saved = "";
  if (slug && existsSync(featureDir(root, slug))) {
    appendFileSync(path.join(featureDir(root, slug), "cross-review.md"), `${text}\n`);
    saved = `\nSaved to product/features/${slug}/cross-review.md. Fill in the decision tables there.`;
  }
  const held = m.held?.length ? `\nreview: not sent (secret files): ${m.held.join(", ")}` : "";
  const missing = used && m.missing.length ? `\nreview: not shown whole to an outside model: ${m.missing.join(", ")}` : "";
  const ahead = m.ahead?.length ? `\nreview: ${aheadText(m.ahead)}` : "";
  const asked = inCodex && count > 1 ? await tellOfClaude(root, env) : "";
  return { code: 0, out: `${text}\n${briefs}${saved}${held}${missing}${ahead}${asked}`, err: warning };
}

async function main(argv) {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, options: { reviewers: { type: "string" }, size: { type: "string" }, root: { type: "string" }, again: { type: "boolean", default: false } } });
  } catch (e) {
    console.error(`${e.message}\n${USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  const [stage, slug, extra] = positionals;
  const asking = stage === "subscription" && slug === undefined;
  if ((stage !== undefined && !asking && !["plan", "code"].includes(stage)) || extra !== undefined || (values.again && !asking)) return console.error(USAGE), 2;
  const root = values.root ? path.resolve(values.root) : topOf(process.cwd()) ?? process.cwd();
  if (asking) return console.log(await subscription(root, values.again)), 0;
  const r = await run({ root, stage, slug, reviewers: values.reviewers, size: values.size });
  if (r.out) console.log(r.out);
  if (r.err) console.error(r.err);
  return r.code;
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) process.exitCode = await main(process.argv.slice(2));
