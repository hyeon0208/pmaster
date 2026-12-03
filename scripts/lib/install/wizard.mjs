// Terminal wizard for pmx-init: arrow keys and Enter, no dependencies. The questions live in answers.mjs.
import readline from "node:readline";
import { DATABASE_NOTE, QUESTIONS, visible } from "./answers.mjs";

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

const dim = (s) => `\x1b[2m${s}\x1b[22m`;

function choose(q, a, input, output) {
  const opts = choicesOf(q);
  let i = defaultIndex(q, a);
  const draw = (first) => {
    if (!first) output.write(`\x1b[${opts.length}A`);
    for (const [k, o] of opts.entries()) {
      const text = o.disabled ? dim(`  ${o.label} (${o.disabled})`) : `${k === i ? ">" : " "} ${o.label}`;
      output.write(`\x1b[2K${text}\n`);
    }
  };
  output.write(`? ${q.label}\n`);
  draw(true);
  return new Promise((resolve, reject) => {
    const onKey = (_, key = {}) => {
      if (key.ctrl && key.name === "c") { cleanup(); reject(new Error("cancelled")); return; }
      if (key.name === "up" || key.name === "k") i = moveIndex(opts, i, -1);
      else if (key.name === "down" || key.name === "j") i = moveIndex(opts, i, 1);
      else if (key.name === "return") { cleanup(); resolve(opts[i]); return; }
      draw(false);
    };
    const cleanup = () => { input.off("keypress", onKey); input.setRawMode(false); input.pause(); };
    readline.emitKeypressEvents(input);
    input.setRawMode(true);
    input.resume();
    input.on("keypress", onKey);
  });
}

function ask(label, fallback, input, output) {
  const rl = readline.createInterface({ input, output });
  return new Promise((resolve) => rl.question(`? ${label}${fallback ? ` (${fallback})` : ""}: `, (v) => { rl.close(); resolve(v.trim() || fallback || ""); }));
}

// Returns { answers (raw, checked again by normalize), out }.
export async function runWizard({ input = process.stdin, output = process.stdout, githubLogin } = {}) {
  output.write("pmx-init: new project from pmaster\n");
  const a = {};
  for (const q of QUESTIONS) {
    if (!visible(q, a)) continue;
    if (q.key === "backend") output.write(`${DATABASE_NOTE}\n`);
    if (q.kind === "text") {
      const fallback = q.key === "githubOwner" ? githubLogin : q.fallback?.(a);
      let v = await ask(q.label, fallback, input, output);
      while (!q.check(v)) v = await ask(`  not valid. ${q.label}`, fallback, input, output);
      a[q.key] = v;
    } else {
      const o = await choose(q, a, input, output);
      if (o.warn) output.write(`  ! ${o.warn}\n`);
      a[q.key] = o.value;
    }
  }
  const out = await ask("Folder for the new project", `../${a.name}`, input, output);
  return { answers: a, out };
}
