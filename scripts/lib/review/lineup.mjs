// Who reviews (review-unify intent 2-3), shared by scripts/review and the autonomous runner: how many reviewers (1 to 5,
// the person's min-max range, the size of the work inside it; without a number one, and two or three for risky work),
// which perspectives each takes (every perspective is always covered: fewer reviewers take more each), the expert
// persona of each, and which seats outside models take.

import { ownerOf } from "../apps.mjs";

export const MIN = 1;
export const MAX = 5;

// Perspectives in priority order: the i-th reviewer leads the i-th one (intent 3 size table), the rest are spread.
// Names are looked at from the bugs perspective: its reviewer of a code change is always one who can open the glossary.
export const PERSPECTIVES = {
  bugs: {
    persona: "senior developer (backend or frontend, by the files changed)",
    plan: "Find problems: missing cases, criteria that contradict each other or cannot be checked.",
    code: "Find problems: run the code and try to break it (tests, edge cases, the app or script itself). Bugs, and anything that used to work and stops working. Operations: what is logged when it fails, and slow or wasteful work (performance). Names the change adds: one that differs from its code name in product/GLOSSARY.md (when the file is there), and one that does not say what it is for (AGENTS.md, Naming). Names that were there before are not a problem.",
  },
  fresh: {
    persona: "chief architect",
    plan: "Fresh start: if you started from scratch today, what would you build? Is this feature really needed; is there a smaller or different way? Give alternatives, not fixes.",
    code: "Fresh start: knowing what we know now, would you build it with this structure from scratch today? What code would you throw away? Give alternatives, not fixes.",
  },
  goal: {
    persona: "senior product manager (PM)",
    plan: "Goal and policy: does the plan catch what the person wanted, and does it fit product policy (product/PRODUCT.md)?",
    code: "Goal and policy: was it built as planned (intent, acceptance criteria, the person's words)? Was anything built that nobody asked for?",
  },
  structure: {
    persona: "tech lead (project rules and reference code)",
    plan: "Rules and structure: decisions that are hard to reverse later. Operations: log levels, alerts, performance.",
    code: "Rules and structure: project rules (AGENTS.md, docs/reference-code), structure that will be hard to change.",
  },
  security: {
    persona: "security engineer (thinks like an attacker and tries the attack)",
    plan: "Security and data: personal data, cost, permissions.",
    code: "Security and data: secrets, personal data, permissions, logs that keep personal data or secrets. Is any safety measure (guard, hooks, checks, CI, tests) weakened?",
  },
  tests: {
    persona: "QA engineer",
    plan: "Tests: can each acceptance item be checked by a command, and would it fail before the work?",
    code: "Tests: do the tests really check the behavior? Tests deleted or weakened, checks that pass without checking anything.",
  },
  screen: {
    persona: "UX designer",
    plan: "Screens: states (empty, error, loading), who sees what, the flow a user takes.",
    code: "Screens: blank or error screens, states, the flow a user takes, accessibility.",
  },
};
export const ORDER = ["bugs", "fresh", "goal", "structure", "security", "tests", "screen"];
const RISKY_ORDER = ["bugs", "security", ...ORDER.filter((p) => !["bugs", "security"].includes(p))];

// Reviewers by size (intent 3): tiny 1, small 2, normal 3, large 4, large with a screen 5.
export const SIZES = { tiny: 1, small: 2, normal: 3, large: 4 };

const SCREEN_FILE = /\.(tsx|jsx|css|scss|html|vue|svelte)$/;
const DATA = /(^|\/)(migrations?|migrate|alembic|liquibase|flyway)\/|\.sql$|(^|\/)schema\.prisma$/;
// What a file is part of: the roles of its app in the project's list (change.mjs), or without one the folder names of the
// projects that have no list. An app at the project root also holds what belongs to the whole project
// (documents, scripts, settings): that says nothing.
const WHOLE_PROJECT = /^(docs|scripts|product|infra|\.[^/]+)\/|^\.?[^/]+\.(json|ya?ml|toml)$|\.md$/;
function rolesOf(f, apps) {
  const owner = ownerOf(apps, f);
  if (owner) return owner.path === "." && WHOLE_PROJECT.test(f) ? [] : owner.roles;
  return [/(^|\/)frontend\//.test(f) && "screen", /(^|\/)backend\//.test(f) && "server"].filter(Boolean);
}
const inScreen = (f, apps) => SCREEN_FILE.test(f) || rolesOf(f, apps).includes("screen");
export const touchesScreen = (changed = [], apps = []) => changed.some((f) => inScreen(f, apps));

// The size of a code change from its whole diff against the base (never one commit: a split change stays large).
export function sizeOf({ changed = [], lines = 0, apps = [] }) {
  const inServer = (f) => rolesOf(f, apps).includes("server") && !rolesOf(f, apps).includes("screen");
  const both = touchesScreen(changed, apps) && changed.some(inServer);
  if (both || changed.some((f) => DATA.test(f)) || lines > 800) return "large";
  if (changed.length <= 1 && lines <= 10) return "tiny";
  if (changed.length <= 3 && lines <= 150) return "small";
  return "normal";
}

// Risky work, by the path of a changed file (one-reviewer-default, docs/adr/0022): code that decides or blocks a merge
// (the autonomous runner, the guard, verify, land, the reviewer count, what CI runs, the secret scan) or judges whether
// a person handed work over (also transcript-lines.mjs, which auto/words.mjs reads with), the database, and app code
// whose path has a word for login, permissions, payment or secret values. Not the whole protected-path list: nearly
// every change of pmaster is on it. What a path does not say, a "risky:" line in progress.md does (change.mjs).
const DECIDES = /^(scripts\/(pmx-auto|verify|audit-run|land|check-secrets)$|scripts\/lib\/(auto|verify|audit)\/|scripts\/lib\/(guard|protected-paths|protected-ask|stop-hook|git-config|land|status|apps|env-files|cross-review|transcript-lines)\.mjs$|scripts\/lib\/review\/(lineup|change)\.mjs$|\.githooks\/|\.claude\/settings[^/]*\.json$|\.claude\/agents\/judge\.md$|\.github\/(workflows|actions)\/|\.github\/CODEOWNERS$|\.gitleaks(\.toml|ignore)$|workflow\.config\.json$|package\.json$)/;
const WORDS = /(^|[^a-z])(auth(n|z|entic[a-z]*|ori[sz][a-z]*|orit[a-z]*)?|log-?(in|out)|sign-?(in|up|out)|sessions?|jwt|security|permissions?|roles?|passwords?|credentials?|secrets?|tokens?|[a-z]*crypt(o|or|er|ed|ion)?|pay|payments?|billing|refunds?)(?=[^a-z]|$)/;
// Where a word says nothing: tests, documents, styles, design pages, and pmaster's own scripts (the first rule has them).
const NO_WORDS = /(^|\/)(tests?|__tests__)\/|\.(test|spec)\.[^/]+$|\.(md|css|scss)$|^frontend\/design\/|^design\/.*\.(html|pen)$|^scripts\/(lib\/|pmx-)/;
// UserLoginService.kt -> user-login-service.kt
const spaced = (f) => f.replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
export const decidesMerge = (f) => DECIDES.test(f);
export const riskyPath = (f) => decidesMerge(f) || DATA.test(f) || (!NO_WORDS.test(f) && WORDS.test(spaced(f)));

// Nobody set a number. Kept as this word in an autonomous run's approval and in progress.md: a missing value stays an error.
export const DEFAULT = "default";

// "3", 3, "2-4", { min, max } -> { min, max } within 1..5, and "default" as it is. Throws on anything else (no silent
// default), saying why.
export function parseRange(v) {
  if (v === DEFAULT) return DEFAULT;
  let min;
  let max;
  if (typeof v === "number") min = max = v;
  else if (typeof v === "string" && /^\s*\d+\s*(-\s*\d+\s*)?$/.test(v)) [min, max = min] = v.split("-").map((x) => Number(x.trim()));
  else if (v && typeof v === "object" && !Array.isArray(v)) ({ min, max } = v);
  const whole = Number.isInteger(min) && Number.isInteger(max);
  if (whole && min > max) throw new Error(`reviewers min (${min}) is greater than max (${max}); write a number or a min-max range from ${MIN} to ${MAX} (got ${JSON.stringify(v)})`);
  const ok = whole && MIN <= min && min <= max && max <= MAX;
  if (!ok) throw new Error(`reviewers must be a number or a min-max range from ${MIN} to ${MAX} (got ${JSON.stringify(v)})`);
  return { min, max };
}
export const rangeText = (range) => (range === DEFAULT ? DEFAULT : range.min === range.max ? `${range.min}` : `${range.min}-${range.max}`);

// The configured range (review.reviewers), "default" when not set. The error names where the value is.
export function configRange(config) {
  try {
    return parseRange(config?.review?.reviewers ?? DEFAULT);
  } catch (e) {
    throw new Error(`workflow.config.json review.reviewers: ${e.message}`);
  }
}

// How many reviewers: the size's number moved to the nearest end of the person's range, whatever the work. Without a
// range one, and for risky work two, or three when it is large (every database change is).
export function reviewerCount({ size = "normal", screen = false, range = { min: MIN, max: MAX }, risky = false }) {
  if (!(size in SIZES)) throw new Error(`size must be one of ${Object.keys(SIZES).join(", ")} (got ${size})`);
  const parsed = parseRange(range);
  if (parsed === DEFAULT && !risky) return 1;
  if (parsed === DEFAULT) return size === "large" ? 3 : 2;
  const { min, max } = parsed;
  const want = SIZES[size] + (size === "large" && screen ? 1 : 0);
  return Math.min(max, Math.max(min, want));
}

// Splits a list of perspectives over n reviewers: reviewer i leads list[i], the rest go round the reviewers in turn.
export function split(list, n) {
  const seats = Array.from({ length: Math.min(n, list.length) }, (_, i) => [list[i]]);
  list.slice(seats.length).forEach((p, i) => seats[i % seats.length].push(p));
  // More reviewers than perspectives: the extra ones take a second look from the top of the list.
  for (let i = seats.length; i < n; i++) seats.push([list[i % list.length]]);
  return seats;
}

// More seats for a commit that already had some (kept): those stay as they are, and each new one has the next perspective
// of the list that leads none of them.
const withMore = (kept, list, n) => [...kept, ...list.filter((p) => !kept.some(([lead]) => lead === p)).slice(0, n - kept.length).map((p) => [p])];

// The seats: [{ id, lead, perspectives, persona, kind: "claude" | "external", reviewer? }]. Outside models take seats
// from the front, except a code review's bugs seat, which Claude keeps (it runs the code). A model left over is unused.
// risky: security leads the second seat, and the seat that has it is never an outside model's (docs/adr/0047). Only a code
// review with two seats keeps the ordinary ones while an outside model can be called (not refused, see outsideModels):
// Claude has security there too, and that model, whatever its place in the list, gets the seat the person was told of.
// kept: the perspectives of each seat at an earlier review of the same commit.
export function seats({ stage, count, screen = false, external = [], risky = false, kept }) {
  const canCall = external.some((r) => !r?.refused);
  const order = risky && (kept || !(stage === "code" && count === 2 && canCall)) ? RISKY_ORDER : ORDER;
  const list = order.filter((p) => p !== "screen" || screen);
  const out = (kept ? withMore(kept, list, count) : split(list, count)).map((perspectives, i) => ({
    id: `${perspectives[0]}-${i + 1}`,
    lead: perspectives[0],
    perspectives,
    persona: PERSPECTIVES[perspectives[0]].persona,
    kind: "claude",
  }));
  const queue = external.filter((r) => count > 1 || !r?.subscription); // the only seat goes to someone who can open the code
  if (risky) queue.sort((a, b) => Boolean(a?.refused) - Boolean(b?.refused));
  for (const s of out) {
    if (!queue.length) break;
    if (stage === "code" && s.lead === "bugs") continue;
    if (risky && s.perspectives.includes("security")) continue;
    Object.assign(s, { kind: "external", reviewer: queue.shift() });
  }
  return out;
}

// For every reviewer that may run code (ci-speed).
export const RELATED_TESTS = "Run only the tests that touch the change, never the whole test suite or scripts/verify: that is run apart from you, and several reviewers doing it at once slow each other down.";

// The line about changed secret files that outside models do not get, by name only: an outside model (canRun false) must
// not call them reviewed, and Claude reads them. files: none when every reviewer sees everything.
export function withheldText(files, canRun) {
  if (!files?.length) return [];
  const names = JSON.stringify(files);
  return [canRun ? `An outside reviewer did not get these changed files, because they may hold secrets. Read them yourself, for security too, and quote no value; do not open a .env file, only say whether it should be committed: ${names}` : `Changed files not shown to you, because they may hold secrets (do not call them reviewed): ${names}`];
}

// The brief for one seat: persona, the perspectives it covers, in the stage's words (table: the autonomous final
// check adds its own perspective).
export function perspectiveText(seat, stage, table = PERSPECTIVES) {
  const lines = [`You review as a ${seat.persona}.`, `Your perspective${seat.perspectives.length > 1 ? "s, one after another" : ""}:`];
  for (const p of seat.perspectives) lines.push(`- ${p}: ${table[p][stage]}${p === seat.lead ? "" : ` (as a ${table[p].persona})`}`);
  return lines.join("\n");
}
