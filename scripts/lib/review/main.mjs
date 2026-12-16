#!/usr/bin/env node
// One review for plans and code (review-unify, the pmx-review skill):
//   scripts/review [plan|code] [<slug>] [--reviewers N|N-M] [--size tiny|small|normal|large] [--root <path>]
// No stage: the one In Progress task's feature, plan before its approval line and code after.
// Picks 1 to 5 reviewers (the range from --reviewers, the feature's progress.md "reviewers:" line, or
// review.reviewers in workflow.config.json; the size inside it), splits every perspective over them, runs the seats
// outside models take (cross review on, after the secret check) and prints a brief for every other seat, which the
// leader starts as a Claude sub-agent. A model without a key, over its limit or failing is replaced by Claude.
// The record (lineup, outside opinions, decision tables; never the briefs) is appended to the feature's cross-review.md.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { buildMaterial, callReviewer, enabled, loadKeys, neverSent, readConfig, redactor, reviewerProblems, secretProblem } from "../cross-review.mjs";
import { featureState } from "../task-state.mjs";
import { inProgress, readTasks } from "../verify/tasks.mjs";
import { configRange, parseRange, perspectiveText, rangeText, reviewerCount, seats, sizeOf, touchesScreen } from "./lineup.mjs";

const TIMEOUT_MS = 120_000;
const LANG = { en: "English", ko: "Korean", zh: "Chinese" };
const USAGE = "usage: scripts/review [plan|code] [<slug>] [--reviewers N|N-M] [--size tiny|small|normal|large] [--root <path>]";

const git = (root, ...args) => {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
};
const featureDir = (root, slug) => path.join(root, "product", "features", slug);

// plan before the feature's acceptance approval line, code after (the same reading as the plan gate).
export function pickStage(root, slug) {
  return featureState(root, slug).missing.some((m) => m.startsWith("the approval line")) ? "plan" : "code";
}

// The range and where it came from: --reviewers, the last "reviewers:" line of the feature's progress.md, the config.
function rangeOf(root, slug, flag, config) {
  if (flag !== undefined) return { range: parseRange(flag), from: "--reviewers" };
  const file = slug && path.join(featureDir(root, slug), "progress.md");
  const lines = file && existsSync(file) ? [...readFileSync(file, "utf8").matchAll(/^- \S+ reviewers: (.*)$/gm)] : [];
  if (lines.length) {
    try {
      // "<range>" or "<range> (by <who>)": anything else ("2 - 4") is an error, never its first number.
      const value = lines.at(-1)[1].match(/^(\S+)(?:\s+\(by [^)]*\))?\s*$/)?.[1];
      if (value === undefined) throw new Error(`malformed "${lines.at(-1)[1].trim()}" (write "- <date> reviewers: N or N-M (by <who>)")`);
      return { range: parseRange(value), from: "progress.md" };
    } catch (e) {
      throw new Error(`product/features/${slug}/progress.md reviewers line: ${e.message}`);
    }
  }
  return { range: configRange(config), from: "config" };
}

// Task records (plans, progress, the task list) are not code: they do not make a change bigger.
const RECORD = /^(product\/features\/|TASKS\.md$|CHANGELOG\.md$)/;
// Changed files and changed lines of the whole change against the base (tracked diff plus new files). Renames count as
// their old and new paths (--no-renames), never git's "dir/{a => b}" text.
function changeOf(root, base) {
  const changed = [];
  let lines = 0;
  // Paths without renames (both the old and the new path, never "dir/{a => b}"); lines with renames, so a moved
  // file counts only its edits.
  for (const f of (git(root, "diff", "--merge-base", base, "--name-only", "--no-renames") ?? "").split("\n").filter(Boolean)) {
    if (!RECORD.test(f)) changed.push(f);
  }
  for (const row of (git(root, "diff", "--merge-base", base, "--numstat", "-z") ?? "").split("\0").filter(Boolean)) {
    const [a, d, f] = row.split("\t");
    if (f === undefined || (f && RECORD.test(f))) continue; // a rename row's paths follow in the next fields
    lines += (Number(a) || 0) + (Number(d) || 0);
  }
  for (const f of (git(root, "ls-files", "--others", "--exclude-standard") ?? "").split("\n").filter(Boolean)) {
    if (RECORD.test(f)) continue;
    changed.push(f);
    if (!neverSent(f)) {
      try {
        lines += readFileSync(path.join(root, f), "utf8").split("\n").length;
      } catch {
        // unreadable: counts as a file only
      }
    }
  }
  return { changed, lines };
}

function stageAsk(stage) {
  return stage === "plan"
    ? "Sort every finding into one of two kinds: \"fix in the plan\" (the plan itself can answer it; say the fix) or \"needs the person's decision\" (give the choices and your recommended answer)."
    : "List concrete problems only: for each, what, why it matters and a suggestion, with the file and line when you can.";
}

const what = (stage) => (stage === "plan" ? "a feature plan (intent and acceptance criteria) before it is approved" : "a code change after its checks passed");

function outsidePrompt(seat, stage, material, config) {
  return [
    `You are an independent reviewer of ${what(stage)}. Other reviewers see the same material; you do not see their opinions.`,
    `Lead perspective: ${seat.lead}`,
    perspectiveText(seat, stage),
    stageAsk(stage),
    "Say plainly when you find nothing important.",
    `Answer in ${LANG[config.docsLanguage] ?? "English"}. Under 400 words.`,
    "",
    "=== material ===",
    material,
  ].join("\n");
}

// The brief names files and commands, never the material itself (the record is committed; see progress.md).
function claudeBrief(seat, stage, slug, base, config) {
  const spec = slug ? `product/features/${slug}/intent.md and acceptance.json (and implementation.md if there is one)` : "(no feature: review the change on its own)";
  const material = stage === "plan"
    ? [`Read ${spec}, and product/PRODUCT.md for policy. Do not read product/features/${slug}/cross-review.md (other opinions).`]
    : [
      `The change: \`git diff --merge-base ${base} -- . ':(exclude)product/features/*/cross-review.md'\` and new files \`git ls-files --others --exclude-standard\`; commits \`git log ${base}..HEAD --oneline\`. Do not read any product/features/*/cross-review.md (other opinions).`,
      `The spec: ${spec}. Rules: AGENTS.md files and docs/reference-code for this stack.`,
      "You may read files and run tests or commands to confirm a problem. Do not edit files, commit or push.",
    ];
  return [
    `#### ${seat.id} (Claude sub-agent)`,
    "",
    `You are an independent reviewer of ${what(stage)}. You do not see the other reviewers' opinions; the author's claims are not evidence.`,
    perspectiveText(seat, stage),
    ...material,
    stageAsk(stage),
    `Answer in ${LANG[config.docsLanguage] ?? "English"}. Under 400 words.`,
    "",
  ].join("\n");
}

function record({ stage, slug, count, size, range, from, lineup, unused, broken = [], opinions }) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const when = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const lines = [
    `## Review (${stage}) ${when} ${slug ?? "(no feature)"}`,
    "",
    `Reviewers: ${count} (size ${size}, range ${rangeText(range)} from ${from})`,
    "",
    "### Lineup",
    "",
    "| Seat | Perspectives | Persona | By | Note |",
    "|---|---|---|---|---|",
    ...lineup.map((s) => `| ${s.id} | ${s.perspectives.join(", ")} | ${s.persona} | ${s.kind === "external" ? `${s.reviewer.name ?? s.reviewer.provider} (${s.reviewer.model ?? s.reviewer.provider})` : "Claude sub-agent"} | ${s.note ?? ""} |`),
    "",
  ];
  for (const r of broken) lines.push(`${r.name ?? r.provider}: not used, bad config (${reviewerProblems(r).join("; ")})`, "");
  if (unused.length) lines.push(`Not used (more models than seats): ${unused.map((r) => r.name ?? r.provider).join(", ")}`, "");
  lines.push("### Opinions", "");
  if (!opinions.length) lines.push("No outside model answered here; the Claude sub-agents report to the leader.", "");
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
      "<!-- The fresh-start seat gives alternatives, not fixes. For each, pick one: keep (go on as planned), change now, or next task (write it in TASKS.md), and the reason. -->",
      "",
      "| Alternative | Choice | Reason |",
      "|---|---|---|",
      "",
    );
  }
  return lines.join("\n");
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
  const base = config.git?.mergeInto ?? "main";
  let range;
  let from;
  try {
    ({ range, from } = rangeOf(root, slug, reviewers, config));
  } catch (e) {
    return { code: 2, out: "", err: `scripts/review: ${e.message}` };
  }
  let screen = false;
  if (stage === "code") {
    const change = changeOf(root, base);
    screen = touchesScreen(change.changed);
    size ??= sizeOf(change);
  } else {
    screen = Boolean(slug) && existsSync(path.join(root, "frontend", "design", slug));
    size ??= "normal";
  }
  let count;
  try {
    count = reviewerCount({ size, screen, range });
  } catch (e) {
    return { code: 2, out: "", err: `scripts/review: ${e.message}` };
  }
  const models = enabled(config) && Array.isArray(config.crossReview.reviewers) ? config.crossReview.reviewers.filter((r) => !reviewerProblems(r).length) : [];
  const broken = enabled(config) && Array.isArray(config.crossReview.reviewers) ? config.crossReview.reviewers.filter((r) => reviewerProblems(r).length) : [];
  const lineup = seats({ stage, count, screen, external: models });
  const used = lineup.filter((s) => s.kind === "external").length;
  const unused = models.slice(used);
  const m = buildMaterial(root, stage, slug, config);
  if (m.error) return { code: m.error.startsWith("nothing to review") ? 0 : 2, out: m.error.startsWith("nothing to review") ? `review: ${m.error}` : "", err: m.error.startsWith("nothing to review") ? "" : `scripts/review: ${m.error}` };

  const toClaude = (s, note) => Object.assign(s, { kind: "claude", note, reviewer: undefined });
  const opinions = [];
  let warning = "";
  if (used) {
    const keys = loadKeys(root, models, env);
    const redact = redactor(keys);
    const secret = secretProblem(m.material, keys);
    if (secret) {
      if (/contains the value|found a secret/.test(secret)) warning = "WARNING: a secret is in the change. Nothing was sent outside; remove it before landing.";
      for (const s of lineup.filter((x) => x.kind === "external")) toClaude(s, `not sent: ${redact(secret)}`);
    } else {
      const timeoutMs = Number(env.CROSS_REVIEW_TIMEOUT_MS) || TIMEOUT_MS;
      await Promise.all(lineup.filter((s) => s.kind === "external").map(async (s) => {
        const r = s.reviewer;
        const name = r.name ?? r.provider;
        try {
          const text = await callReviewer(r, outsidePrompt(s, stage, m.material, config), keys, timeoutMs);
          opinions.push({ seat: s.id, name: `${name} (${r.model ?? r.provider})`, text: redact(text) });
        } catch (e) {
          const why = e?.name === "TimeoutError" ? `timed out after ${timeoutMs} ms` : e?.message ?? String(e);
          toClaude(s, `replaced ${name}: ${redact(why).replace(/\s*\n\s*/g, " ").replace(/\|/g, "/").slice(0, 200)}`);
        }
      }));
      opinions.sort((a, b) => lineup.findIndex((s) => s.id === a.seat) - lineup.findIndex((s) => s.id === b.seat));
    }
  }
  const text = record({ stage, slug, count, size, range, from, lineup, unused, broken, opinions });
  const claude = lineup.filter((s) => s.kind === "claude");
  const briefs = claude.length ? ["### Claude sub-agent briefs", "", `Start each as its own sub-agent (Agent tool) at the same time, with a fresh context:`, "", ...claude.map((s) => claudeBrief(s, stage, slug, base, config))].join("\n") : "";
  let saved = "";
  if (slug && existsSync(featureDir(root, slug))) {
    appendFileSync(path.join(featureDir(root, slug), "cross-review.md"), `${text}\n`);
    saved = `\nSaved to product/features/${slug}/cross-review.md. Fill in the decision tables there.`;
  }
  const held = m.held?.length ? `\nreview: not sent (secret files): ${m.held.join(", ")}` : "";
  return { code: 0, out: `${text}\n${briefs}${saved}${held}`, err: warning };
}

async function main(argv) {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, options: { reviewers: { type: "string" }, size: { type: "string" }, root: { type: "string" } } });
  } catch (e) {
    console.error(`${e.message}\n${USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  const [stage, slug, extra] = positionals;
  if ((stage !== undefined && !["plan", "code"].includes(stage)) || extra !== undefined) return console.error(USAGE), 2;
  const root = values.root ? path.resolve(values.root) : (git(process.cwd(), "rev-parse", "--show-toplevel") ?? process.cwd()).trim();
  const r = await run({ root, stage, slug, reviewers: values.reviewers, size: values.size });
  if (r.out) console.log(r.out);
  if (r.err) console.error(r.err);
  return r.code;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) process.exitCode = await main(process.argv.slice(2));
