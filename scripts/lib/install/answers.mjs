// pmx-init answers: the questions (shared by the terminal wizard and /pmx-start), defaults and validation.
// An answers file is the whole input of an install: the same file always gives the same project.

const NAME = /^[a-z][a-z0-9-]{0,39}$/;
const PACKAGE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

export const defaultPackage = (name) => `com.example.${String(name ?? "").replaceAll("-", "")}`;
export const dbName = (name) => name.replaceAll("-", "_");

// Each question: key, label, kind (text | choice | bool), options (choice), fallback (default), when (shown only if).
// disabled options are shown but cannot be picked; warn is printed when the option is picked.
export const QUESTIONS = [
  { key: "name", label: "Service name (lowercase letters, digits, -)", kind: "text", check: (v) => NAME.test(v) && !v.endsWith("-") },
  {
    key: "docsLanguage", label: "Document language", kind: "choice", fallback: () => "en",
    options: [{ value: "en", label: "English" }, { value: "ko", label: "Korean" }, { value: "zh", label: "Chinese" }],
  },
  {
    key: "branchStrategy", label: "Branch strategy", kind: "choice", fallback: () => "main",
    options: [{ value: "main", label: "main" }, { value: "gitflow", label: "gitflow (feature -> dev by pull request)" }],
  },
  { key: "mainAutoCommit", label: "After VERIFIED, also move main automatically", kind: "bool", fallback: () => false, when: (a) => a.branchStrategy === "main" },
  { key: "autoPush", label: "Push main automatically after it moves", kind: "bool", fallback: () => false, when: (a) => a.branchStrategy === "main" },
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
  { key: "autoApply", label: "Apply self-corrections automatically (protected ones always wait for a person)", kind: "bool", fallback: () => true },
  { key: "githubOwner", label: "GitHub owner for CODEOWNERS", kind: "text", check: (v) => OWNER.test(v) },
];

export const DATABASE_NOTE = "Database: PostgreSQL (fixed, not asked).";

export const visible = (q, a) => !q.when || q.when(a);

// Returns { answers, errors }. answers has a fixed key order and only the keys that apply.
export function normalize(raw) {
  const errors = [];
  const a = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { answers: null, errors: ["answers must be a JSON object"] };
  const known = new Set(QUESTIONS.map((q) => q.key));
  for (const k of Object.keys(raw)) if (!known.has(k)) errors.push(`${k}: unknown key`);
  // Choices first: kotlinPackage and the main-only keys depend on them.
  const order = [...QUESTIONS.filter((q) => q.kind === "choice"), ...QUESTIONS.filter((q) => q.kind !== "choice")];
  for (const q of order) {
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
      if (!opt) errors.push(`${q.key}: must be one of ${q.options.filter((o) => !o.disabled).map((o) => o.value).join(", ")}`);
      else if (opt.disabled) errors.push(`${q.key}: ${v} is ${opt.disabled}`);
    }
    a[q.key] = v;
  }
  if (errors.length) return { answers: null, errors };
  const answers = {};
  for (const q of QUESTIONS) if (q.key in a) answers[q.key] = a[q.key];
  return { answers, errors };
}
