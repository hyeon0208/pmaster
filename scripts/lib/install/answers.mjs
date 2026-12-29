// pmx-init answers: the questions (shared by the terminal wizard and /pmx-start), defaults and validation.
// An answers file is the whole input of an install: the same file always gives the same project.
import { appProblems, STACKS } from "../apps.mjs";
import { LEVELS, MODE_HELP, MODES, modeOf, PRESETS } from "../git-config.mjs";

const NAME = /^[a-z][a-z0-9-]{0,39}$/;
const PACKAGE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

export const defaultPackage = (name) => `com.example.${String(name ?? "").replaceAll("-", "")}`;
export const dbName = (name) => name.replaceAll("-", "_");

// Folder structures of the server code: those apps.mjs knows can be picked, the others are shown.
export const STRUCTURES = [
  { value: "feature-layered", label: "By feature, then by role" },
  { value: "hexagonal", label: "Core and links apart" },
  { value: "layered", label: "By role (layered)" },
].map((s) => (STACKS["spring-boot"].structures.includes(s.value) ? s : { ...s, disabled: "not available yet" }));

// Each question: key, label, kind (text | choice | bool), options (choice), fallback (default), when (shown only if).
// disabled options are shown but cannot be picked; warn is printed when the option is picked.
// asked: false is not asked by the wizard or /pmx-start: they take unasked(answers) and the wizard
// shows it on the last screen. An answers file may still set it, and gets the fallback when it does not.
export const QUESTIONS = [
  { key: "name", label: "Service name (lowercase letters, digits, -)", kind: "text", check: (v) => NAME.test(v) && !v.endsWith("-") },
  {
    key: "docsLanguage", label: "Document language", kind: "choice", fallback: () => "en",
    options: [{ value: "en", label: "English" }, { value: "ko", label: "Korean" }, { value: "zh", label: "Chinese" }],
  },
  {
    key: "gitMode", label: "Git mode (each task gets its own feature branch)", kind: "choice", fallback: () => "fast",
    options: MODES.map((m) => ({ value: m, label: MODE_HELP[m] })),
  },
  { key: "mergeInto", label: "Merge finished work into", kind: "choice", fallback: () => "main", when: (a) => a.gitMode === "custom", options: [{ value: "main", label: "main" }, { value: "dev", label: "dev (gitflow)" }] },
  { key: "needPR", label: "Only through a pull request a person merges", kind: "bool", fallback: () => false, when: (a) => a.gitMode === "custom" },
  { key: "autoCommit", label: "The AI commits (no: it shows the commit commands)", kind: "bool", fallback: () => false, when: (a) => a.gitMode === "custom" },
  { key: "autoPush", label: "The AI pushes the feature branch and opens its pull request", kind: "bool", fallback: () => false, when: (a) => a.gitMode === "custom" },
  {
    key: "backend", label: "Backend", kind: "choice", fallback: () => "spring-boot",
    options: [
      { value: "spring-boot", label: "Kotlin + Spring Boot" },
      { value: "nestjs", label: "NestJS", disabled: "not available yet" },
      { value: "none", label: "None" },
    ],
  },
  {
    key: "kotlinPackage", label: "Kotlin package", kind: "text", check: (v) => PACKAGE.test(v),
    fallback: (a) => defaultPackage(a.name), when: (a) => a.backend === "spring-boot",
  },
  { key: "structure", label: "Folder structure of the server code", kind: "choice", fallback: () => "feature-layered", when: (a) => a.backend === "spring-boot", options: STRUCTURES },
  {
    key: "frontend", label: "Frontend", kind: "choice", fallback: () => "react-vite",
    options: [
      { value: "react-vite", label: "React + Vite" },
      { value: "nextjs", label: "Next.js (experimental)", warn: "Next.js is experimental and outside the v1 scope." },
      { value: "nextjs-fullstack", label: "Next.js full stack", disabled: "not available yet" },
      { value: "none", label: "None" },
    ],
  },
  {
    key: "design", label: "Design", kind: "choice", fallback: () => "ai",
    asked: false, unasked: (a) => (a.frontend === "none" ? "none" : "ai"),
    options: [
      { value: "ai", label: "AI design page (HTML)" },
      { value: "pen", label: "Pen", disabled: "not available yet" },
      { value: "none", label: "None" },
    ],
  },
  {
    key: "infra", label: "Infrastructure", kind: "choice", fallback: () => "terraform",
    options: [{ value: "terraform", label: "Terraform" }, { value: "none", label: "None" }],
  },
  { key: "autoApply", label: "When a mistake repeats, the AI turns it into a check. Add that check right away? (no: it only proposes it. Checks in protected files are always a patch you apply)", kind: "bool", fallback: () => true },
  { key: "githubOwner", label: "GitHub owner for CODEOWNERS", kind: "text", check: (v) => OWNER.test(v) },
];

// Asked before the stacks, and not kept: the answer decides which stacks are asked, and the others become "none".
export const SHAPES = [
  { value: "fullstack", disabled: "not available yet" },
  { value: "split", asks: ["backend", "frontend"] },
  { value: "backend", asks: ["backend"] },
  { value: "frontend", asks: ["frontend"] },
];

export const visible = (q, a) => !q.when || q.when(a);

// pmx-init --adopt (P3): the project already exists, so nothing is renamed or moved (no kotlinPackage, no structure) and the stack names are
// whatever its build files say (free names, Q9). checks are the project's own commands (workflow.config.json "checks").
const STACK = /^[a-z0-9-]+$/;
const REL = (v) => typeof v === "string" && v !== "" && !v.startsWith("/") && !/(^|\/)\.\.(\/|$)/.test(v);
const ADOPT_QUESTIONS = QUESTIONS.filter((q) => !["kotlinPackage", "structure"].includes(q.key)).map((q) =>
  q.key === "backend" || q.key === "frontend" ? { key: q.key, label: `${q.label} (name from the build files, or none)`, kind: "text", check: (v) => STACK.test(v) } : q);

// The "git" block of workflow.config.json for these answers (git-modes).
export function gitBlock(a) {
  if (a.gitMode !== "custom") return { mode: a.gitMode, ...PRESETS[a.gitMode] };
  return { mode: "custom", mergeInto: a.mergeInto, needPR: a.needPR, autoCommit: a.autoCommit, autoPush: a.autoPush };
}

// aiLevel (ai-level): how far the AI may go, in place of the git questions it answers. mergeInto may stand beside it.
const LEVEL_SETS = ["gitMode", "needPR", "autoCommit", "autoPush"];
const FILE_LEVELS = Object.keys(LEVELS).filter((l) => !LEVELS[l].autoMerge); // the AI may write an answers file, so it never turns merging on
export function levelAnswers(level, mergeInto = "main") {
  const { autoMerge, ...sets } = LEVELS[level];
  const values = { ...PRESETS[mergeInto === "dev" ? "team" : "fast"], mergeInto, ...sets };
  const gitMode = modeOf(values);
  return gitMode === "custom" ? { gitMode, ...values } : { gitMode };
}
function levelProblems(raw) {
  if (raw.aiLevel === "auto") return ['aiLevel: "auto" lets the AI merge, and only a person turns that on. Write "pr"; once the project is there the person runs scripts/pmx-config auto in a terminal'];
  if (!FILE_LEVELS.includes(raw.aiLevel)) return [`aiLevel: must be one of ${FILE_LEVELS.join(", ")}`];
  return LEVEL_SETS.filter((k) => k in raw).map((k) => `${k}: "aiLevel" says this now, and the two could differ. Keep one of them`);
}

// The apps of a project that is being connected, as workflow.config.json takes them; [] when it has none.
function checkApps(v, checks) {
  if (!Array.isArray(v)) return ["apps: must be a list"];
  const errors = v.length ? appProblems({ apps: v, checks }).map((p) => `${p.path} ${p.message}`) : [];
  v.forEach((app, i) => { for (const k of Object.keys(app ?? {})) if (!["path", "stack", "roles"].includes(k)) errors.push(`apps/${i}/${k}: unknown key`); });
  return errors;
}

// One stack per area, from the list, for what asks only whether there is a screen or a server at all: the skills and the
// guides are the same for every stack (skillsFor, expertsFor), so the other apps lose nothing. A server of its own comes
// before a Next.js app that is also a server (hasBackendPackage); Spring Boot comes first of all.
function areaStacks(apps) {
  const stacks = (role) => apps.filter((a) => a.roles.includes(role)).map((a) => a.stack);
  const servers = stacks("server");
  return {
    backend: servers.find((s) => s === "spring-boot") ?? servers.find((s) => !STACKS[s]?.canServe) ?? servers[0] ?? "none",
    frontend: stacks("screen")[0] ?? "none",
  };
}

// The answers as they are kept in the project: backend and frontend come from the list, so they are not written beside it.
export function savedAnswers(a) {
  if (!a.apps) return a;
  const { backend, frontend, ...rest } = a;
  return rest;
}

// emptyOk: apps without any command. [] then keeps the default checks from running, which would always fail there.
export function checkChecks(v, { emptyOk = false } = {}) {
  if (!Array.isArray(v) || (!v.length && !emptyOk)) return ["checks: must be a non-empty list"];
  const errors = [];
  v.forEach((c, i) => {
    const at = `checks[${i}]`;
    if (!c || typeof c !== "object" || Array.isArray(c)) return errors.push(`${at}: must be an object`);
    for (const k of Object.keys(c)) if (!["name", "cwd", "command", "paths", "needs"].includes(k)) errors.push(`${at}.${k}: unknown key`);
    if (typeof c.name !== "string" || !STACK.test(c.name)) errors.push(`${at}.name: lowercase letters, digits and -`);
    if (!REL(c.cwd)) errors.push(`${at}.cwd: a folder relative to the project root`);
    if (typeof c.command !== "string" || !c.command) errors.push(`${at}.command: required`);
    if (!Array.isArray(c.paths) || !c.paths.length || !c.paths.every(REL)) errors.push(`${at}.paths: a non-empty list of paths relative to the root`);
    if (c.needs !== undefined && (!Array.isArray(c.needs) || !c.needs.every((n) => typeof n === "string" && STACK.test(n)))) errors.push(`${at}.needs: a list of command names`);
  });
  if (new Set(v.map((c) => c?.name)).size !== v.length) errors.push("checks: names must be different");
  return errors;
}

// Returns { answers, errors }. answers has a fixed key order and only the keys that apply.
// adopt: answers for pmx-init --adopt; the result starts with "adopt": true and may end with apps and checks.
// With apps, backend and frontend of the result come from the list. An older answers file has these two and no apps.
export function normalize(raw, { adopt = false } = {}) {
  const errors = [];
  const a = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { answers: null, errors: ["answers must be a JSON object"] };
  if ("aiLevel" in raw) {
    const problems = levelProblems(raw);
    if (problems.length) return { answers: null, errors: problems };
    const { aiLevel, mergeInto, ...rest } = raw;
    raw = { ...rest, ...levelAnswers(aiLevel, mergeInto) };
  }
  const questions = adopt ? ADOPT_QUESTIONS : QUESTIONS;
  const listed = adopt && raw.apps !== undefined;
  const isInList = (q) => listed && ["backend", "frontend"].includes(q.key);
  const known = new Set([...questions.map((q) => q.key), ...(adopt ? ["adopt", "apps", "checks"] : [])]);
  for (const k of Object.keys(raw)) if (!known.has(k)) errors.push(`${k}: unknown key`);
  if (adopt && raw.adopt !== undefined && raw.adopt !== true) errors.push("adopt: must be true");
  if (listed) {
    errors.push(...checkApps(raw.apps, raw.checks));
    for (const q of questions) if (isInList(q) && q.key in raw) errors.push(`${q.key}: "apps" says this now, and the two could differ. Remove "${q.key}" and keep "apps"`);
    if (errors.length) return { answers: null, errors };
    Object.assign(a, areaStacks(raw.apps));
  }
  if (adopt && raw.checks !== undefined) errors.push(...checkChecks(raw.checks, { emptyOk: listed && raw.apps.length > 0 }));
  // Choices first: kotlinPackage and the main-only keys depend on them.
  const order = [...questions.filter((q) => q.kind === "choice"), ...questions.filter((q) => q.kind !== "choice")];
  for (const q of order) {
    if (isInList(q)) continue;
    let v = raw[q.key];
    if (!visible(q, { ...raw, ...a })) {
      if (v !== undefined) errors.push(`${q.key}: does not apply with these answers; remove it`);
      continue;
    }
    if (v === undefined && q.fallback) v = q.fallback({ ...raw, ...a });
    if (v === undefined) { errors.push(`${q.key}: required`); continue; }
    if (q.kind === "bool" && typeof v !== "boolean") errors.push(`${q.key}: must be true or false`);
    if (q.kind === "text" && (typeof v !== "string" || !q.check(v))) errors.push(`${q.key}: "${v}" is not valid (${q.label})`);
    if (q.kind === "choice") {
      const opt = q.options.find((o) => o.value === v);
      const open = q.options.filter((o) => !o.disabled).map((o) => o.value).join(", ");
      if (!opt) errors.push(`${q.key}: must be one of ${open}`);
      else if (opt.disabled) errors.push(`${q.key}: ${v} is ${opt.disabled}. Pick one of ${open}`);
    }
    a[q.key] = v;
  }
  if (errors.length) return { answers: null, errors };
  const answers = adopt ? { adopt: true } : {};
  for (const q of questions) if (q.key in a) answers[q.key] = a[q.key];
  if (listed) answers.apps = raw.apps;
  if (adopt && raw.checks !== undefined) answers.checks = raw.checks;
  return { answers, errors };
}
