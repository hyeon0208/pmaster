#!/usr/bin/env node
// Cross review (cross-review): asks other models for an independent opinion on a plan or a code change.
//   scripts/cross-review plan <slug>      product/features/<slug>/intent.md and acceptance.json
//   scripts/cross-review code [<slug>]    the change against git.mergeInto (plus the feature's intent if given)
// Off unless workflow.config.json has "crossReview": { "enabled": true }: then nothing leaves the machine.
// Before sending, the material is scanned with gitleaks and for the configured key values; a hit sends nothing.
// Reviewers never see each other's opinions. A failed reviewer is left out and named; the run still ends 0.
// The leader (the main model) decides per point; the report ends with an empty decision table for that.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { callClaude, CLAUDE_REVIEWER, claudeLoginProblem } from "./review/claude-reviewer.mjs";
import { givenOf, gitWith, inSnapshot, missingText, newFile, notShown, patchOf, topOf, toScan } from "./review/patch.mjs";
import { codexAnswer, loginProblem, runCodex, withCodex } from "./review/subscription.mjs";
import { resolveBase, WHOLE } from "./verify/git.mjs";

export const PROVIDERS = {
  gemini: { baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", keyEnv: "GEMINI_API_KEY" },
  openrouter: { baseUrl: "https://openrouter.ai/api/v1", keyEnv: "OPENROUTER_API_KEY" },
  groq: { baseUrl: "https://api.groq.com/openai/v1", keyEnv: "GROQ_API_KEY" },
  "openai-compatible": {},
  codex: {},
};
const DEFAULT_TIMEOUT_MS = 120_000;
const MAX_FILE_BYTES = 200_000;
// Never sent, tracked or not, whatever gitleaks says: .env files (not .env.example), key and certificate files, and
// earlier cross-review reports (reviewers must not see other opinions).
const SECRET_FILE = /(^|\/)(\.env(?!\.example$)(\.[^/]*)?|[^/]*\.(pem|key|p12|pfx|jks|keystore|ppk)|id_(rsa|dsa|ecdsa|ed25519)[^/]*|\.netrc|\.npmrc|\.pgpass|credentials(\.json)?)$/i;
const OPINIONS = /(^|\/)product\/features\/[^/]+\/cross-review\.md$/;
export const isSecretFile = (f) => SECRET_FILE.test(f);
export const neverSent = (f) => isSecretFile(f) || OPINIONS.test(f);

export function readConfig(root) {
  try {
    return JSON.parse(readFileSync(path.join(root, "workflow.config.json"), "utf8"));
  } catch {
    return {};
  }
}

export const enabled = (config) => config.crossReview?.enabled === true;

// https anywhere, http only to this machine (a local model server).
export function allowedUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || (url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  } catch {
    return false;
  }
}

// KEY=VALUE lines of a .env file ("export", quotes and comments allowed).
export function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, "");
    out[m[1]] = v;
  }
  return out;
}

// The project .env, or the main checkout's .env when this is a worktree without one.
export function envFiles(root) {
  const files = [path.join(root, ".env")];
  const r = spawnSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" });
  if (r.status === 0) {
    const main = path.join(path.dirname(r.stdout.trim()), ".env");
    if (!files.includes(main)) files.push(main);
  }
  return files;
}

export function keyEnvOf(r) {
  return r?.keyEnv ?? PROVIDERS[r.provider]?.keyEnv;
}

// Values for the reviewers' key names: the environment first, then the .env files.
export function loadKeys(root, reviewers, env = process.env) {
  const keys = {};
  const fileVals = {};
  for (const f of envFiles(root).reverse()) if (existsSync(f)) Object.assign(fileVals, parseEnv(readFileSync(f, "utf8")));
  for (const r of reviewers) {
    if (reviewerProblems(r).length) continue;
    const name = keyEnvOf(r);
    if (!name) continue;
    const v = env[name] || fileVals[name];
    if (v) keys[name] = v;
  }
  return keys;
}

export function redactor(keys) {
  const vals = Object.values(keys).filter((v) => v.length >= 4).sort((a, b) => b.length - a.length);
  return (s) => vals.reduce((t, v) => t.split(v).join("***"), String(s));
}

// Problems with a reviewer entry, as text; empty when it can be used.
export function reviewerProblems(r) {
  const p = [];
  if (!r || typeof r !== "object") return ["not an object"];
  if (!PROVIDERS[r.provider]) p.push(`unknown provider "${r.provider}"`);
  if (r.provider !== "codex" && !r.model) p.push("model is required");
  else if (r.model !== undefined && !/^[\w./:@-]+$/.test(String(r.model))) p.push(`model "${r.model}" is not a model id (letters, digits and . / : @ - _ only)`);
  if (r.provider === "openai-compatible" && (!r.baseUrl || !r.keyEnv)) p.push("openai-compatible needs baseUrl and keyEnv");
  if (r.baseUrl && !allowedUrl(r.baseUrl)) p.push("baseUrl must be https, or http to localhost");
  if (r.keyEnv !== undefined && !/^[A-Z][A-Z0-9_]*_API_KEY$/.test(r.keyEnv)) p.push("keyEnv must be a name ending in _API_KEY");
  return p;
}

const noKey = (name) => `no API key: set ${name} in .env (scripts/pmx-config cross-review)`;

// The outside models of a review, the same for scripts/review and the autonomous runner: the project's valid entries with
// the person's answer about Codex applied (withCodex). refused: why one cannot be called, as far as that shows before a
// call; callReviewer throws it. A missing login, a limit or a secret in the change shows only at the call.
export function outsideModels(listed, answer, keys) {
  return withCodex(listed.filter((r) => !reviewerProblems(r).length), answer).map((r) => {
    const name = r.provider === "codex" ? undefined : keyEnvOf(r); // codex has a login of its own
    return r.refused || !name || keys[name] ? r : { ...r, refused: noKey(name) };
  });
}

function git(root, ...args) {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}

function readText(file) {
  try {
    const st = lstatSync(file);
    if (!st.isFile() || st.size > MAX_FILE_BYTES) return null; // symlinks could point outside the project
    const b = readFileSync(file);
    return b.includes(0) ? null : b.toString("utf8");
  } catch {
    return null;
  }
}

function featureText(root, slug) {
  const dir = path.join(root, "product", "features", slug);
  return ["intent.md", "acceptance.json", "implementation.md"]
    .map((f) => [f, readText(path.join(dir, f))])
    .filter(([, t]) => t !== null)
    .map(([f, t]) => `--- product/features/${slug}/${f}\n${t}`)
    .join("\n");
}

const RECORDS = /(^|\/)product\/features\/[^/]+\/(progress|cross-review)\.md$/; // written while the work is reviewed
// The changed files between two commits or trees.
const names = (repo, from, to) => gitWith("", repo, "diff", WHOLE, "--name-only", "--no-renames", "-z", from, to)?.split("\0").filter(Boolean);
// The files that the branch changed in its commits and whose content in the working folder is another one.
function changedSince({ repo, base, head, tree }) {
  const dirty = names(repo, head, tree);
  return dirty && names(repo, base, head)?.filter((f) => dirty.includes(f) && !RECORDS.test(f));
}
export const aheadText = (files) => `a push sends the last commit, which has other content than the working folder in: ${files.join(", ")}`;

// { error }, or material: the text for an outside model. whole: for the secret scan, the same before it was cut. held: the
// secret files, missing: the others that are not in the text or only in part. hidden: see notShown. ahead: see changedSince.
export function buildMaterial(root, mode, slug, config) {
  if (slug !== undefined && !/^[a-z0-9-]+$/.test(slug)) return { error: `bad slug "${slug}"` };
  if (mode === "plan") {
    if (!slug) return { error: "plan needs a feature slug" };
    if (!existsSync(path.join(root, "product", "features", slug, "intent.md"))) return { error: `product/features/${slug}/intent.md not found` };
    const text = featureText(root, slug);
    return { material: text, whole: text, missing: [] };
  }
  // The base verify compares with (exact-base-ref): base is its name to show, mergeBase the commit to give to git.
  const { base, mergeBase } = resolveBase(root, config.git?.mergeInto);
  if (!base) return { error: `no base branch found (${config.git?.mergeInto ?? "main"}, here or on origin)` };
  return inSnapshot(root, mergeBase, (snapshot) => codeMaterial(root, slug, base, snapshot)) ?? { error: `git could not show the change against ${base}` };
}

function codeMaterial(root, slug, base, snapshot) {
  const changed = names(snapshot.repo, snapshot.base, snapshot.tree);
  const ahead = changedSince(snapshot);
  const shown = changed ? patchOf(snapshot, changed.filter((f) => !neverSent(f))) : null;
  if (shown === null || !ahead) return { error: `git could not show the change against ${base}` };
  const held = [...changed, ...snapshot.fresh].filter((f) => SECRET_FILE.test(f));
  const untracked = snapshot.fresh.filter((f) => !neverSent(f)).map((f) => ({ f, text: readText(path.join(root, f)) }));
  if (!shown.trim() && !untracked.length) {
    return { error: ahead.length ? `the working folder has no change against ${base}, but ${aheadText(ahead)}` : `nothing to review: no change against ${base}` };
  }
  const unread = untracked.filter(({ text }) => text === null).map(({ f }) => f);
  const patch = shown + untracked.filter(({ text }) => text !== null).map(({ f, text }) => newFile(f, text)).join("");
  const given = givenOf(patch);
  const material = (diff) => [...(slug ? [featureText(root, slug)] : []), `--- diff against ${base}\n${diff}`].join("\n");
  const hidden = notShown(root, snapshot).filter((f) => !OPINIONS.test(f));
  return { material: material(given.diff), whole: material(toScan(patch)), held, missing: [...given.missing, ...unread], hidden, ahead };
}

// null when clean, otherwise why nothing may be sent. Fails closed when gitleaks cannot run.
export function secretProblem(text, keys) {
  for (const [name, v] of Object.entries(keys)) if (v.length >= 4 && text.includes(v)) return `the material contains the value of ${name}`;
  // Run outside the project with the built-in rules only, so the change under review cannot allowlist itself.
  const { GITLEAKS_CONFIG, GITLEAKS_CONFIG_TOML, ...env } = process.env;
  const r = spawnSync("gitleaks", ["stdin", "--redact", "--no-banner", "--ignore-gitleaks-allow", "--exit-code", "3"], { cwd: os.tmpdir(), env, input: text, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error && r.error.code !== "ENOENT") return `gitleaks could not run (${[r.status !== null && `exit ${r.status}`, r.error.code].filter(Boolean).join(", ")})`;
  if (r.error) return "gitleaks not found, so the material cannot be checked for secrets. Run scripts/doctor for install steps";
  if (r.status === 3) return "gitleaks found a secret in the material. Remove it from the change first";
  if (r.status !== 0) return `gitleaks could not run (exit ${r.status})`;
  return null;
}

const LANG = { en: "English", ko: "Korean", zh: "Chinese" };
export function promptFor(mode, { material, missing }, config) {
  const what = mode === "plan" ? "a feature plan (intent and acceptance criteria) before it is approved" : "a code change after its checks passed";
  return [
    `You are an independent reviewer of ${what}. Other reviewers see the same material; you do not see their opinions.`,
    "List concrete problems only: for each point give what, why it matters, and a suggestion. Point at the file or line when you can.",
    "Say plainly when you find nothing important. Under 400 words.",
    `Answer in ${LANG[config.docsLanguage] ?? "English"}.`,
    ...missingText(missing, false),
    "",
    "=== material ===",
    material,
  ].join("\n");
}

async function callHttp(r, prompt, keys, timeoutMs) {
  const name = keyEnvOf(r);
  const key = keys[name];
  if (!key) throw new Error(noKey(name));
  const base = (r.baseUrl ?? PROVIDERS[r.provider].baseUrl).replace(/\/+$/, "");
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: r.model, messages: [{ role: "user", content: prompt }] }),
    redirect: "error", // a redirect could resend the material to another (plain-http) host
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = await res.text();
  // Mask before cutting: a key cut in half would no longer match and its first part would show.
  if (!res.ok) throw new Error(`HTTP ${res.status}${res.status === 429 ? " (rate limit or quota)" : ""}: ${redactor(keys)(body).slice(0, 200)}`);
  const text = JSON.parse(body).choices?.[0]?.message?.content;
  if (!text) throw new Error("empty answer");
  return text;
}

// What a command that Codex runs may read: the folder it was given and the system files programs need (":minimal"), so
// material that steers it cannot make it copy the person's files into the review. `-s read-only` limits writing only;
// the whole home folder stays readable, and it cannot be used together with these settings. ":minimal" leaves the shared
// temp folders open, so those are closed by name, and the login folder too. Checked with `codex sandbox` 0.163.0 on
// macOS (docs/adr/0021). A codex that does not know a setting fails (--strict-config) and is not called without it.
function codexLimits(dir) {
  const home = path.resolve(process.env.CODEX_HOME || path.join(process.env.HOME || os.homedir(), ".codex"));
  const closed = [home, existsSync(home) ? realpathSync(home) : home, "/tmp", "/private/tmp", "/var/tmp", "/private/var/tmp"];
  const rules = [[":minimal", "read"], [dir, "read"], ...[...new Set(closed)].map((p) => [p, "deny"])];
  const settings = [
    'default_permissions="pmx-review"',
    `permissions.pmx-review.filesystem={${rules.map(([p, how]) => `${JSON.stringify(p)}="${how}"`).join(",")}}`,
    "permissions.pmx-review.network.enabled=false",
  ];
  return ["--ignore-user-config", "--strict-config", ...settings.flatMap((s) => ["-c", s])];
}

// Why codex failed, from what it wrote to stderr: its last "error:" line, or the message when that starts a JSON answer of
// the API, else the last line. After an unknown option or a refused form the last line is only a hint or a bracket. codex
// repeats what it was asked there, so those lines are left out: they may hold the code under review.
function codexProblem(stderr, input) {
  const asked = new Set(input.split("\n").map((l) => l.trim()));
  const lines = stderr.replaceAll(input, "\n").split("\n").filter((l) => l.trim() && !asked.has(l.trim()));
  const at = lines.findLastIndex((l) => /^error:/i.test(l));
  const message = at < 0 ? null : lines.slice(at).join("\n").match(/"message":\s*"((?:[^"\\]|\\.)*)"/);
  return (message?.[1] ?? lines.at(at) ?? "").trim().replaceAll(os.homedir(), "~");
}

// Codex CLI in an empty folder, with the limits above and only its login in the environment, told not to run commands.
// form: the JSON schema of the answer, in OpenAI's strict form; none: it answers in text. Every codex that knows the limits
// knows --output-schema (0.41.0; --strict-config came after 0.130.0), so it is not called again without it.
async function callCodex(r, prompt, timeoutMs, form) {
  const dir = realpathSync(mkdtempSync(path.join(os.tmpdir(), "cross-review-codex-")));
  const out = path.join(dir, "answer.txt");
  const formFile = path.join(dir, "form.json");
  const args = ["exec", "-C", dir, "--skip-git-repo-check", "--ephemeral", ...codexLimits(dir), "-o", out, ...(form ? ["--output-schema", formFile] : []), ...(r.model ? ["-m", r.model] : []), "-"];
  const input = `Do not run any commands or read any files; answer from the text below only.\n\n${prompt}`;
  try {
    if (form) writeFileSync(formFile, JSON.stringify(form));
    const done = await runCodex(args, { cwd: dir, timeoutMs, input });
    if (done.missing) throw new Error("codex CLI not installed");
    if (done.timedOut) throw new Error(`timed out after ${timeoutMs} ms`);
    if (done.code === null) throw new Error("codex was killed"); // maybe in the middle of a line
    if (done.code !== 0) throw new Error(`codex exit ${done.code}: ${codexProblem(done.stderr, input)}`);
    const text = readText(out);
    if (!text?.trim()) throw new Error("empty answer");
    return text;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// refused: see outsideModels. subscription: see withCodex (review/subscription.mjs). The login is looked at again right
// before each call. Claude is called only for the entry that scripts/review adds after a person's yes: the same words in a
// project's config are an unknown provider.
// form: see callCodex; another model is not given it.
export async function callReviewer(r, prompt, keys, timeoutMs, form) {
  if (r === CLAUDE_REVIEWER) {
    const login = await claudeLoginProblem();
    if (login) throw new Error(login);
    return callClaude(prompt, timeoutMs);
  }
  const problems = reviewerProblems(r);
  if (problems.length) throw new Error(`bad config: ${problems.join("; ")}`);
  if (r.refused) throw new Error(r.refused);
  const login = r.subscription ? await loginProblem() : null;
  if (login) throw new Error(login);
  return r.provider === "codex" ? callCodex(r, prompt, timeoutMs, form) : callHttp(r, prompt, keys, timeoutMs);
}

export function report({ mode, date, opinions, failed }) {
  const lines = [`## Cross review (${mode}) ${date}`, "", "### Opinions", ""];
  if (!opinions.length) lines.push("No reviewer answered.", "");
  for (const o of opinions) lines.push(`#### ${o.name}${o.model ? ` (${o.model})` : ""}`, "", o.text.trim(), "");
  if (failed.length) {
    lines.push("### Left out", "");
    for (const f of failed) lines.push(`- ${f.name}: ${f.reason}`);
    lines.push("");
  }
  lines.push(
    "### Leader decision",
    "",
    "<!-- The leader checks every point itself and writes accepted or rejected with the reason. No majority vote. -->",
    "",
    "| Point (reviewer) | Decision | Reason |",
    "|---|---|---|",
    "",
  );
  return lines.join("\n");
}

// Returns { code, out, err }; out and err never hold a key value.
export async function run({ root, mode, slug, env = process.env }) {
  const config = readConfig(root);
  if (!enabled(config)) return { code: 0, out: "cross review: off (crossReview.enabled is not true; nothing was sent)", err: "" };
  const listed = Array.isArray(config.crossReview.reviewers) ? config.crossReview.reviewers : [];
  const answer = codexAnswer(root, env);
  const reviewers = withCodex(listed, answer === "yes" ? null : answer); // a person's yes is for scripts/review only
  if (!reviewers.length) return { code: 0, out: "cross review: on, but no reviewers are set (scripts/pmx-config cross-review). Nothing was sent.", err: "" };
  const keys = loadKeys(root, reviewers, env);
  const redact = redactor(keys);
  const m = buildMaterial(root, mode, slug, config);
  if (m.error) return { code: m.error.startsWith("nothing to review") ? 0 : 2, out: "", err: `cross-review: ${m.error}` };
  const secret = secretProblem(m.whole, keys);
  if (secret) return { code: 1, out: "", err: `cross-review: nothing was sent: ${redact(secret)}` };
  const prompt = promptFor(mode, m, config);
  const timeoutMs = Number(env.CROSS_REVIEW_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const results = await Promise.allSettled(reviewers.map((r) => callReviewer(r, prompt, keys, timeoutMs)));
  const opinions = [];
  const failed = [];
  results.forEach((res, i) => {
    const r = reviewers[i];
    const name = r?.name ?? r?.provider ?? `reviewer ${i + 1}`;
    if (res.status === "fulfilled") opinions.push({ name, model: r.model, text: redact(res.value) });
    else failed.push({ name, reason: redact(res.reason?.name === "TimeoutError" ? `timed out after ${timeoutMs} ms` : res.reason?.message ?? res.reason) });
  });
  const text = report({ mode, date: new Date().toISOString().slice(0, 10), opinions, failed });
  let saved = "";
  const dir = slug && path.join(root, "product", "features", slug);
  if (dir && existsSync(dir)) {
    appendFileSync(path.join(dir, "cross-review.md"), `${text}\n`);
    saved = `\nSaved to product/features/${slug}/cross-review.md. Fill in the leader decision table there.`;
  }
  const heldNote = m.held?.length ? `\ncross review: not sent (secret files): ${m.held.join(", ")}` : "";
  const notes = [...(m.missing.length ? [`not shown whole: ${m.missing.join(", ")}`] : []), ...(m.ahead?.length ? [aheadText(m.ahead)] : [])].map((t) => `\ncross review: ${t}`).join("");
  const note = heldNote + notes + (failed.length ? `\ncross review: left out ${failed.map((f) => f.name).join(", ")} (see "Left out")` : "");
  return { code: 0, out: `${text}${saved}${note}`, err: "" };
}

const USAGE = "usage: scripts/cross-review plan <slug> | code [<slug>] [--root <path>]";

async function main(argv) {
  const args = [...argv];
  let root = null;
  const i = args.indexOf("--root");
  if (i >= 0) { root = path.resolve(args[i + 1] ?? ""); args.splice(i, 2); }
  const [mode, slug, extra] = args;
  if (!["plan", "code"].includes(mode) || extra !== undefined) { console.error(USAGE); return 2; }
  root ??= topOf(process.cwd()) ?? process.cwd();
  const r = await run({ root, mode, slug });
  if (r.out) console.log(r.out);
  if (r.err) console.error(r.err);
  return r.code;
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) process.exitCode = await main(process.argv.slice(2));
