// Draws one wizard screen as text (no input, no output): the header with progress, the answers so far, the choices and
// a box that explains the choice under the cursor. A frame never takes more than the window: lists scroll, boxes shrink.
import stringWidth from "./vendor/fast-string-width.mjs";
import { wrapAnsi } from "./vendor/fast-wrap-ansi.mjs";

const MAX_COLUMNS = 92;
const TITLE = 15; // width of the title column in the answers
const paint = (n) => (s) => "\x1b[" + n + "m" + s + "\x1b[0m";
const cyan = paint(36), green = paint(32), yellow = paint(33), red = paint(31), dim = paint(2), bold = paint(1);

const pad = (s, n) => s + " ".repeat(Math.max(0, n - stringWidth(s)));
const wrap = (s, n) => (s ? wrapAnsi(s, n, { hard: true, trim: false }).split("\n") : [""]);

// The end of a text that is too wide, since the end of a path tells more than its start.
function tail(s, n) {
  if (stringWidth(s) <= n) return s;
  const chars = [...s];
  while (stringWidth(chars.join("")) > n - 1) chars.shift();
  return "…" + chars.join("");
}

function box(title, lines, width, height) {
  const inner = width - 4;
  const rows = (list) => list.flatMap((l) => wrap(l, inner));
  let body = rows(lines);
  if (body.length > height - 2) body = rows(lines.filter(Boolean));
  if (body.length > height - 2) body = [...body.slice(0, Math.max(0, height - 3)), "…"];
  return [dim("╭─ ") + title + dim(" " + "─".repeat(Math.max(0, width - 5 - stringWidth(title))) + "╮"),
    ...body.map((l) => dim("│ ") + pad(l, inner) + dim(" │")), dim("╰" + "─".repeat(width - 2) + "╯")];
}

// The part of the list around the cursor that fits, with how many are above and below.
function list(rows, at, height, more) {
  if (rows.length <= height) return rows;
  const size = height - 2;
  const from = Math.min(Math.max(0, at - Math.floor(size / 2)), rows.length - size);
  const below = rows.length - from - size;
  return [from ? dim("   ↑ " + more(from)) : "", ...rows.slice(from, from + size), below ? dim("   ↓ " + more(below)) : ""];
}

const explain = (o, ui) => [...(o.tree ?? []), ...(o.lines ?? []), ...(o.good ? ["", green(ui.good) + " " + o.good, yellow(ui.bad) + " " + o.bad] : []), ...(o.all ? [...(o.lines ? [""] : []), ...o.all.map(dim)] : [])];

// view: { ui, step: { title, ask, hint, options, boxTitle }, at, total, past: [{ title, value }], cursor, text, caret, error, foot }
export function frame(view, { columns = 80, rows = 24, color = true } = {}) {
  const cols = Math.max(20, Math.min(columns, MAX_COLUMNS));
  const height = rows - 1; // the last row stays free: ending a prompt writes a line break
  const { ui, step, at, total, past } = view;
  const count = at < total ? at + 1 + " / " + total : ui.last;
  const done = Math.round(((cols - 2) * Math.min(at, total)) / Math.max(1, total));
  const small = height < 34;
  const answers = !past.length ? []
    : small ? [" " + green("✔ ") + dim(tail(past.slice(-3).map((p) => p.value).join(" · "), cols - 4))]
      : past.map((p) => " " + green("✔ ") + dim(pad(p.title, TITLE)) + tail(p.value, cols - TITLE - 4));
  const top = [" " + pad(bold(cyan("◆ pmaster")) + "  " + ui.project, cols - 2 - stringWidth(count)) + dim(count),
    " " + cyan("━".repeat(done)) + dim("─".repeat(cols - 2 - done)), "", ...answers, ...(answers.length ? [""] : []), ...wrap(bold(step.ask), cols - 2).map((l) => " " + l), ""];
  const foot = [...(view.note ? [" " + dim(view.note)] : []), "", " " + dim(step.options ? ui.move : ui.type)];
  const space = Math.max(3, height - top.length - foot.length);
  let body;
  if (step.options) {
    const row = (o, k) => {
      const tag = o.disabled ? " " + dim(ui.soon) : o.tag ? " " + yellow(o.tag) : "";
      return (k === view.cursor ? cyan(" ● ") + bold(o.label) : dim(" ○ ") + (o.disabled ? dim(o.label) : o.label)) + tag;
    };
    const options = step.options.map((o) => (o.title ? { ...o, label: pad(o.title, TITLE) + tail(o.label, cols - TITLE - 5) } : o));
    const current = options[view.cursor];
    const lines = explain(current, ui);
    if (current.disabled) lines.push("", yellow(ui.notYet));
    const drawn = options.map(row);
    if (!lines.length) body = list(drawn, view.cursor, space, ui.more);
    else if (cols >= 72) {
      const side = cols >= 90 ? 39 : 33;
      const right = box(current.tree ? ui.looks : ui.about, lines, cols - side - 1, space);
      body = Array.from({ length: Math.max(drawn.length, right.length) }, (_, i) => pad(drawn[i] ?? "", side) + (right[i] ?? ""));
    } else body = [...drawn, ...box(current.tree ? ui.looks : ui.about, lines, cols - 1, Math.max(3, space - drawn.length))];
  } else {
    const before = tail(view.text.slice(0, view.caret), cols - 8);
    const after = view.text.slice(view.caret);
    const line = before + "\x1b[7m" + (after[0] ?? " ") + "\x1b[0m" + after.slice(1, 1 + Math.max(0, cols - 6 - stringWidth(before)));
    body = [" " + cyan("› ") + line, "", ...wrap(view.error ? red("! " + view.error) : dim(step.hint), cols - 2).map((l) => " " + l)];
  }
  const text = [...top, ...body, ...foot].join("\n");
  return color ? text : text.replace(/\x1b\[(?!0m|7m)[0-9;]*m/g, "");
}
