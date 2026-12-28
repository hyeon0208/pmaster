// Terminal wizard for pmx-init. The questions, defaults and checks live in answers.mjs, the texts in screen/text.mjs and
// the drawing in screen/frame.mjs; this file asks them in order and turns the picks into answers. Keys come through
// @clack/core, kept in screen/vendor/ so a fresh clone needs no install.
import { accessSync, constants, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { LEVELS } from "../git-config.mjs";
import { defaultPackage, levelAnswers, QUESTIONS, SHAPES, STRUCTURES, visible } from "./answers.mjs";
import { checkOut } from "./install.mjs";
import { frame } from "./screen/frame.mjs";
import { LANGUAGES, TEXT } from "./screen/text.mjs";
import { isCancel, Prompt } from "./screen/vendor/clack-core.mjs";

// Choices of a question: bools become yes/no.
export function choicesOf(q) {
  if (q.kind === "bool") return [{ value: true, label: "Yes" }, { value: false, label: "No" }];
  return q.options;
}

// Index of the default choice, skipping options that cannot be picked.
export function defaultIndex(q, a) {
  const opts = choicesOf(q);
  const i = opts.findIndex((o) => o.value === q.fallback?.(a));
  return i >= 0 && !opts[i].disabled ? i : opts.findIndex((o) => !o.disabled);
}

// Default folder for new projects (git-modes D4): asked once, kept per person in ~/.config/pmaster/config.json
// ($XDG_CONFIG_HOME/pmaster/config.json), so a new pmaster clone keeps it. Without it, projects go in the home folder.
export const userConfigFile = (env = process.env) => path.join(env.XDG_CONFIG_HOME || path.join(env.HOME || os.homedir(), ".config"), "pmaster", "config.json");
export function projectsDir(env = process.env) {
  try {
    const dir = JSON.parse(readFileSync(userConfigFile(env), "utf8")).projectsDir;
    return typeof dir === "string" && dir ? dir : null;
  } catch {
    return null;
  }
}
export function saveProjectsDir(dir, env = process.env) {
  const file = userConfigFile(env);
  let cfg = {};
  try {
    if (existsSync(file)) cfg = JSON.parse(readFileSync(file, "utf8"));
  } catch {}
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ ...cfg, projectsDir: dir }, null, 2)}\n`);
}
const homeOf = (env) => env.HOME || os.homedir();
export const defaultFolder = (name, env = process.env) => path.join(projectsDir(env) ?? homeOf(env), name);

export const BACK = Symbol("back");

// Whether a folder can be made at (or is) this path: what is there so far is a folder this person can write in.
function canHold(dir) {
  while (!existsSync(dir)) dir = path.dirname(dir);
  try {
    accessSync(dir, constants.W_OK);
    return statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

const canMakeIn = (dir) => canHold(dir) && !checkOut(dir); // checkOut reads the folder, so it must be one

const Q = Object.fromEntries(QUESTIONS.map((q) => [q.key, q]));
// How far the AI may go (ai-level) stands in for the git questions; "own" goes on to them.
const AI_LEVELS = [...Object.keys(LEVELS), "own"].map((value) => ({ value }));
const SIZES = [{ value: "small" }, { value: "medium" }, { value: "large" }];
const BEST_SHAPE = { small: "fullstack", medium: "split", large: "split" };
const BEST_STRUCTURE = { small: "layered", medium: "feature-layered", large: "hexagonal" };
const asks = (a, key) => !a.shape || SHAPES.find((s) => s.value === a.shape).asks.includes(key);
// What fits the size best among what can be picked now.
const firstOpen = (options, want) => (options.find((o) => o.value === want && !o.disabled) ?? options.find((o) => !o.disabled)).value;
const fromQuestion = (key, extra = {}) => ({
  key, options: Q[key].kind === "text" ? null : choicesOf(Q[key]), start: (a) => (Q[key].kind === "text" ? Q[key].fallback?.(a) : choicesOf(Q[key])[defaultIndex(Q[key], a)].value),
  check: Q[key].check, when: (a) => visible(Q[key], a), ...extra,
});

// The language of the first screen: the terminal's, when it is one of ours.
export const startLanguage = (env = process.env) => { const l = (env.LC_ALL || env.LANG || "").slice(0, 2); return l in TEXT ? l : "en"; };

// The questions in the order they are shown. size, shape, structure, aiLevel, projectsDir and out are the wizard's own.
function stepsFor({ env, githubLogin }) {
  const folder = (v) => path.resolve(v.replace(/^~(?=\/|$)/, homeOf(env)));
  const stack = (key) => fromQuestion(key, { options: Q[key].options.filter((o) => o.value !== "none" && o.value !== "nextjs-fullstack"), when: (a) => asks(a, key) });
  return [
    fromQuestion("docsLanguage", { start: () => startLanguage(env) }),
    fromQuestion("name"),
    { key: "size", options: SIZES, start: () => "medium" },
    { key: "shape", options: SHAPES, best: (a) => firstOpen(SHAPES, BEST_SHAPE[a.size]), start: (a) => firstOpen(SHAPES, BEST_SHAPE[a.size]) },
    stack("backend"),
    stack("frontend"),
    { key: "structure", options: STRUCTURES, when: (a) => asks(a, "backend"), best: (a) => firstOpen(STRUCTURES, BEST_STRUCTURE[a.size]), start: (a) => firstOpen(STRUCTURES, BEST_STRUCTURE[a.size]) },
    fromQuestion("kotlinPackage"),
    fromQuestion("infra"),
    { key: "aiLevel", options: AI_LEVELS, start: () => "show" },
    fromQuestion("gitMode", { when: (a) => a.aiLevel === "own" }),
    ...["mergeInto", "needPR", "autoCommit", "autoPush", "autoApply"].map((k) => fromQuestion(k)),
    fromQuestion("githubOwner", { start: () => githubLogin }),
    { key: "projectsDir", start: () => homeOf(env), check: (v) => Boolean(v) && canHold(folder(v)), clean: folder, when: () => !projectsDir(env) },
    { key: "out", start: (a) => path.join(a.projectsDir ?? projectsDir(env) ?? homeOf(env), a.name), check: (v) => Boolean(v) && canMakeIn(folder(v)), clean: folder },
  ];
}

// One question's texts and options in a language.
function worded(step, a, lang) {
  const { ui, q } = TEXT[lang];
  const t = q[step.key];
  const best = step.best?.(a);
  return { ...t, ui, options: step.options?.map((o) => {
    const own = t.options?.[String(o.value)] ?? {};
    const label = own.label ?? (step.key === "docsLanguage" ? LANGUAGES[o.value] : o.value ? ui.yes : ui.no);
    return { ...own, all: t.all, label, value: o.value, disabled: Boolean(o.disabled), tag: own.tag ?? (o.value === best ? ui.best : "") };
  }) };
}
const shownValue = (step, a, lang) => (step.options ? worded(step, a, lang).options.find((o) => o.value === a[step.key]).label : a[step.key]);

function sizeOf(output, env) {
  return { columns: output.columns || 80, rows: output.rows || 24, color: !env.NO_COLOR };
}

// Shows a prompt until it is answered. The end of the input (Ctrl+D, a closed terminal) stops it like Esc.
async function answered(input, signal, p) {
  const stop = () => signal.abort();
  p.on("key", (char) => { if (char === "\x04") p.state = "cancel"; });
  input.once("end", stop);
  try {
    return await p.prompt();
  } finally {
    input.off("end", stop);
  }
}

// A list to pick from. view(cursor) gives the whole screen, so the first question can change its own language.
async function pick({ input, output, env }, view, count, start) {
  let cursor = start;
  const signal = new AbortController();
  output.write("\x1b[2J\x1b[H");
  const p = new Prompt({ input, output, signal: signal.signal, render: () => frame({ ...view(cursor), cursor }, sizeOf(output, env)),
    validate: () => (view(cursor).step.options[cursor].disabled ? "disabled" : undefined) }, false);
  p.on("key", (_, key) => {
    if (key.name === "up" || key.name === "k") cursor = (cursor - 1 + count) % count;
    else if (key.name === "down" || key.name === "j") cursor = (cursor + 1) % count;
    else if (key.name === "left") { p.value = BACK; p.state = "submit"; return; }
    p.value = cursor;
  });
  return answered(input, signal, p);
}

async function type({ input, output, env }, view, start, check, error) {
  let before = start ?? "";
  const signal = new AbortController();
  output.write("\x1b[2J\x1b[H");
  const p = new Prompt({ input, output, signal: signal.signal, initialUserInput: before, validate: (v) => (check(v ?? "") ? undefined : error),
    render() { return frame({ ...view, text: this.userInput, caret: this._cursor, error: this.state === "error" ? this.error : "" }, sizeOf(output, env)); } });
  p.on("userInput", (v) => { p.value = v.trim(); });
  p.value = before;
  p.on("key", (_, key) => {
    if (key.name === "left" && before === "") { p.value = BACK; p.state = "submit"; }
    before = p.userInput;
  });
  return answered(input, signal, p);
}

// The wizard's screens live on the terminal's second screen, so what was there before comes back afterwards.
async function onOwnScreen(output, fn) {
  const restore = () => output.write("\x1b[?25h\x1b[?1049l");
  output.write("\x1b[?1049h");
  process.once("exit", restore); // also when an error ends the process
  try {
    return await fn();
  } finally {
    process.off("exit", restore);
    restore();
  }
}
const stopIfCancelled = (v) => { if (isCancel(v)) throw new Error("cancelled"); return v; };
// What to say after a stop, in the language picked so far.
export const stoppedText = (lang) => TEXT[lang].ui.stopped;

async function askStep(io, steps, a, step) {
  const at = steps.indexOf(step);
  const lang = a.docsLanguage ?? startLanguage(io.env);
  const viewIn = (l) => {
    const words = worded(step, a, l);
    return { ui: words.ui, step: words, at, total: steps.length, past: steps.slice(0, at).filter((s) => a[s.key] !== undefined).map((s) => ({ title: TEXT[l].q[s.key].title, value: shownValue(s, a, l) })) };
  };
  if (!step.options) {
    const v = stopIfCancelled(await type(io, viewIn(lang), a[step.key] ?? step.start?.(a), step.check, TEXT[lang].q[step.key].error));
    return v === BACK || !step.clean ? v : step.clean(v);
  }
  const start = step.options.findIndex((o) => o.value === (a[step.key] ?? step.start(a)));
  const i = stopIfCancelled(await pick(io, (cursor) => viewIn(step.key === "docsLanguage" ? step.options[cursor].value : lang), step.options.length, start));
  return i === BACK ? BACK : step.options[i].value;
}

// The last screen: create, or a question to answer again.
async function review(io, steps, a) {
  const lang = a.docsLanguage;
  const { ui, q } = TEXT[lang];
  const options = [{ label: ui.create }, ...steps.map((s) => ({ title: q[s.key].title, label: shownValue(s, a, lang) }))];
  const note = (asks(a, "backend") ? ui.fixed : ui.fixedNoDb)(designOf(a));
  const view = { ui, step: { ask: ui.confirm, options }, at: steps.length, total: steps.length, past: [], note };
  const i = stopIfCancelled(await pick(io, () => view, options.length, 0));
  return i === BACK || i === 0 ? i : steps[i - 1];
}

const stacksOf = (a) => ({ backend: asks(a, "backend") ? a.backend : "none", frontend: asks(a, "frontend") ? a.frontend : "none" });
const designOf = (a) => Q.design.unasked(stacksOf(a));

// Returns { answers (raw, checked again by normalize), out, autoMerge }. autoMerge is beside the answers: an answers file
// never turns it on, only a person at this screen or scripts/pmx-config. Nothing is written before the person picks "create".
export async function runWizard({ input = process.stdin, output = process.stdout, githubLogin, env = process.env } = {}) {
  const io = { input, output, env };
  const all = stepsFor({ env, githubLogin });
  // backend and frontend are "none" as soon as the shape leaves them out: kotlinPackage depends on it.
  const shown = (a) => all.filter((s) => !s.when || s.when({ ...a, ...(a.shape ? stacksOf(a) : {}) }));
  const a = {};
  const open = () => { const i = shown(a).findIndex((s) => a[s.key] === undefined); return i < 0 ? shown(a).length : i; };
  let n = 0;
  let fixing = false; // from the last screen: ask only what has no answer, then go back to it
  const keep = (step, v) => {
    if (step.key === "name" && a.name !== undefined && a.name !== v) {
      if (a.kotlinPackage === defaultPackage(a.name)) a.kotlinPackage = defaultPackage(v);
      if (a.out && path.basename(a.out) === a.name) {
        const moved = path.join(path.dirname(a.out), v);
        if (canMakeIn(moved)) a.out = moved; else delete a.out;
      }
    }
    if (step.key === "projectsDir" && a.out === path.join(a.projectsDir ?? "", a.name)) {
      const moved = path.join(v, a.name);
      if (canMakeIn(moved)) a.out = moved; else delete a.out;
    }
    a[step.key] = v;
    for (const s of all) if (!shown(a).includes(s)) delete a[s.key];
  };
  await onOwnScreen(output, async () => {
    for (;;) {
      const steps = shown(a);
      if (n < steps.length) {
        const v = await askStep(io, steps, a, steps[n]);
        if (v === BACK) n = fixing && open() === steps.length ? steps.length : Math.max(0, n - 1);
        else { keep(steps[n], v); n = fixing ? open() : n + 1; }
        continue;
      }
      const choice = await review(io, steps, a);
      if (choice === 0) return;
      fixing = choice !== BACK;
      n = fixing ? steps.indexOf(choice) : steps.length - 1;
    }
  }).catch((e) => { e.lang = a.docsLanguage ?? startLanguage(env); throw e; });
  if (a.projectsDir) saveProjectsDir(a.projectsDir, env);
  const picked = { ...a, ...stacksOf(a), ...(a.aiLevel === "own" ? {} : levelAnswers(a.aiLevel)), design: designOf(a) };
  return { autoMerge: a.aiLevel === "auto", answers: Object.fromEntries(QUESTIONS.filter((q) => picked[q.key] !== undefined).map((q) => [q.key, picked[q.key]])), out: a.out };
}

// Asked after the project is made: whether to set up cross review now. Stopping means no.
export async function askCrossReview(lang, { input = process.stdin, output = process.stdout, env = process.env } = {}) {
  const { ui, after } = TEXT[lang];
  const options = [false, true].map((v) => after.cross.options[v]);
  const view = { ui, step: { ask: after.cross.ask, options }, at: 1, total: 1, past: [] };
  return (await onOwnScreen(output, () => pick({ input, output, env }, () => view, 2, 0))) === 1;
}
