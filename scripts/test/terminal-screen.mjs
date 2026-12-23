// A pretend terminal for wizard tests: takes key presses and keeps what a person would see, row by row.
import { PassThrough } from "node:stream";

export const KEY = { up: "\x1b[A", down: "\x1b[B", left: "\x1b[D", enter: "\r", esc: "\x1b", ctrlC: "\x03", backspace: "\x7f" };
const wide = (ch) => /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/u.test(ch);
export const widthOf = (s) => [...s].reduce((n, ch) => n + (wide(ch) ? 2 : 1), 0);

export function terminal({ columns = 100, rows = 40 } = {}) {
  const input = new PassThrough();
  input.isTTY = true;
  const raw = [];
  input.setRawMode = (on) => { raw.push(on); };
  const output = new PassThrough();
  Object.assign(output, { columns, rows });
  const blank = () => Array(columns).fill(" ");
  let cells = Array.from({ length: rows }, blank);
  let x = 0, y = 0, scrolled = 0, all = "";
  const put = (text) => {
    all += text;
    for (let i = 0; i < text.length;) {
      const m = /^\x1b\[(\??)([\d;]*)([A-Za-z])/.exec(text.slice(i, i + 20));
      if (m) {
        i += m[0].length;
        const n = Number.parseInt(m[2], 10) || 0;
        if (m[1]) continue;
        if (m[3] === "A") y = Math.max(0, y - (n || 1));
        else if (m[3] === "B") y = Math.min(rows - 1, y + (n || 1));
        else if (m[3] === "C") x = Math.min(columns - 1, x + (n || 1));
        else if (m[3] === "D") x = Math.max(0, x - (n || 1));
        else if (m[3] === "G") x = Math.max(0, n - 1);
        else if (m[3] === "H") { x = 0; y = 0; }
        else if (m[3] === "K") cells[y] = n === 2 ? blank() : cells[y].map((c, k) => (k >= x ? " " : c));
        else if (m[3] === "J") cells = cells.map((r, k) => (n === 2 || k > y ? blank() : k === y ? r.map((c, j) => (j >= x ? " " : c)) : r));
        continue;
      }
      const ch = String.fromCodePoint(text.codePointAt(i));
      i += ch.length;
      if (ch === "\r") x = 0;
      else if (ch === "\n") {
        x = 0;
        if (++y >= rows) { cells.shift(); cells.push(blank()); y = rows - 1; scrolled++; }
      } else if (ch >= " " && ch !== "\x7f") {
        const w = wide(ch) ? 2 : 1;
        if (x + w > columns) { x = 0; y = Math.min(rows - 1, y + 1); }
        cells[y][x] = ch;
        if (w === 2) cells[y][x + 1] = "";
        x += w;
      }
    }
  };
  output.on("data", (d) => put(String(d)));
  const settle = () => new Promise((r) => setTimeout(r, 12));
  return {
    input, output, raw,
    text: () => cells.map((r) => r.join("").trimEnd()).join("\n").trimEnd(),
    all: () => all,
    scrolled: () => scrolled,
    // A lone Esc is only known to be one after a pause (readline waits for the rest of an arrow key).
    async press(...keys) {
      for (const k of keys) {
        await settle();
        input.write(KEY[k] ?? k);
        await (k === "esc" ? new Promise((r) => setTimeout(r, 90)) : settle());
      }
    },
  };
}
