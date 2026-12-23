// Terminal wizard for pmx-init: arrow keys and Enter, no dependencies. The questions live in answers.mjs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import readline from "node:readline";
import path from "node:path";
import { DATABASE_NOTE, QUESTIONS, visible } from "./answers.mjs";
import { checkOut } from "./install.mjs";

// Choices as the wizard shows them: bools become yes/no.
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

export function moveIndex(opts, i, step) {
  let j = i;
  do j = (j + step + opts.length) % opts.length; while (opts[j].disabled && j !== i);
  return j;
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
export const defaultFolder = (name, env = process.env) => path.join(projectsDir(env) ?? (env.HOME || os.homedir()), name);

const dim = (s) => `\x1b[2m${s}\x1b[22m`;

// Screen rows a line takes: a label longer than the terminal wraps (real-use F1: redraws piled up below otherwise).
export function rowsOf(text, columns) {
  const len = [...text.replace(/\x1b\[[0-9;]*m/g, "")].length;
  return columns > 0 ? Math.max(1, Math.ceil(len / columns)) : 1;
}

export const BACK = Symbol("back");

// Arrow keys and Enter; left arrow or Backspace returns BACK (real-use F2).
export function choose(q, a, input, output) {
  const opts = choicesOf(q);
  let i = defaultIndex(q, a);
  let rows = 0;
  const draw = () => {
    if (rows) output.write(`\x1b[${rows}A`);
    rows = 0;
    for (const [k, o] of opts.entries()) {
      const text = o.disabled ? dim(`  ${o.label} (${o.disabled})`) : `${k === i ? ">" : " "} ${o.label}`;
      output.write(`\x1b[2K${text}\n`);
      rows += rowsOf(text, output.columns);
    }
  };
  output.write(`? ${q.label}  ${dim("(← back)")}\n`);
  draw();
  return new Promise((resolve, reject) => {
    const onKey = (_, key = {}) => {
      if (key.ctrl && key.name === "c") { cleanup(); reject(new Error("cancelled")); return; }
      if (key.name === "up" || key.name === "k") i = moveIndex(opts, i, -1);
      else if (key.name === "down" || key.name === "j") i = moveIndex(opts, i, 1);
      else if (key.name === "return") { cleanup(); resolve(opts[i]); return; }
      else if (key.name === "left" || key.name === "backspace") { cleanup(); resolve(BACK); return; }
      draw();
    };
    const cleanup = () => { input.off("keypress", onKey); input.setRawMode?.(false); input.pause(); };
    readline.emitKeypressEvents(input);
    input.setRawMode?.(true);
    input.resume();
    input.on("keypress", onKey);
  });
}

function ask(label, fallback, input, output) {
  const rl = readline.createInterface({ input, output });
  return new Promise((resolve, reject) => {
    let done = false;
    rl.on("SIGINT", () => { rl.close(); });
    rl.on("close", () => { if (!done) reject(new Error("cancelled")); });
    rl.question(`? ${label}${fallback ? ` (${fallback})` : ""}: `, (v) => { done = true; rl.close(); resolve(v.trim() || fallback || ""); });
  });
}

// Returns { answers (raw, checked again by normalize), out }.
export async function runWizard({ input = process.stdin, output = process.stdout, githubLogin } = {}) {
  output.write("pmx-init: new project from pmaster\n");
  output.write("Go back one question: left arrow on a choice, or type < on a text question.\n");
  const a = {};
  const asked = []; // indexes of the questions answered, so "back" returns to the last one shown
  for (let n = 0; n < QUESTIONS.length; n++) {
    const q = QUESTIONS[n];
    if (!visible(q, a)) continue;
    if (q.asked === false) {
      a[q.key] = q.unasked(a);
      output.write(`${q.note[a[q.key]]}\n`);
      continue;
    }
    if (q.key === "backend") output.write(`${DATABASE_NOTE}\n`);
    let v;
    if (q.kind === "text") {
      const fallback = q.key === "githubOwner" ? githubLogin : q.fallback?.(a);
      v = await ask(q.label, fallback, input, output);
      while (v !== "<" && !q.check(v)) v = await ask(`  not valid. ${q.label}`, fallback, input, output);
      if (v === "<") v = BACK;
    } else {
      const o = await choose(q, a, input, output);
      if (o !== BACK && o.warn) output.write(`  ! ${o.warn}\n`);
      v = o === BACK ? BACK : o.value;
    }
    if (v === BACK) {
      if (asked.length) {
        const prev = asked.pop();
        delete a[QUESTIONS[prev].key];
        n = prev - 1;
      } else n -= 1;
      continue;
    }
    a[q.key] = v;
    asked.push(n);
  }
  if (!projectsDir()) {
    const home = process.env.HOME || os.homedir();
    const dir = path.resolve(await ask("Default folder for new projects (asked once; saved in ~/.config/pmaster/config.json)", home, input, output));
    saveProjectsDir(dir);
  }
  // Checked here, so a wrong folder is asked again instead of ending the wizard after every answer.
  const suggested = defaultFolder(a.name);
  let out = await ask("Folder for the new project", suggested, input, output);
  for (let err = checkOut(path.resolve(out)); err; err = checkOut(path.resolve(out))) {
    output.write(`  ! ${err}\n`);
    out = await ask("Folder for the new project", suggested, input, output);
  }
  output.write(`\nSummary\n${Object.entries(a).map(([k, v]) => `  ${k}: ${v}`).join("\n")}\n  folder: ${out}\n`);
  const go = await choose({ label: "Create the project?", kind: "bool", fallback: () => true }, a, input, output);
  if (!go.value) throw new Error("cancelled");
  return { answers: a, out };
}
