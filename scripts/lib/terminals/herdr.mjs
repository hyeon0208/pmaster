// Herdr: herdr-core starts claude as a terminal that outlives this session, then herdr-app shows it beside the
// current pane. The app drops a pane when its program ends, so without closeWhenDone claude runs in a shell that
// stays; with it, claude runs alone and --rm removes the finished terminal.
import { existsSync } from "node:fs";
import path from "node:path";

export const name = "herdr";
export const order = 20;
export const detect = (env) => Boolean(env.HC_TERMINAL_ID);

// Herdr installs to ~/.local/bin, which is not always on PATH.
const find = (ctx, bin) => {
  const local = path.join(ctx.env.HOME ?? "", ".local", "bin", bin);
  return ctx.which(bin) ?? (existsSync(local) ? local : null);
};
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function open(ctx) {
  const core = find(ctx, "herdr-core");
  if (!core) return { ok: false, error: "herdr-core not found on PATH or in ~/.local/bin" };
  // --name: 1-32 of a-z 0-9 - _
  const title = ctx.title.toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 32);
  const program = ctx.closeWhenDone ? ctx.argv : ["/bin/sh", "-c", `${ctx.line}; exec "\${SHELL:-/bin/sh}"`];
  const r = ctx.run([core, "run", "--bg", "--json", "--no-parent", "--outlive-parent", "--no-notify",
    ...(ctx.closeWhenDone ? ["--rm"] : []), "--name", title, "--cwd", ctx.cwd, "--", ...program]);
  if (r.status !== 0) return { ok: false, error: r.stderr.trim() || `herdr-core exited ${r.status}` };
  let address;
  try { address = JSON.parse(r.stdout).address; } catch { /* reported below */ }
  if (!address) return { ok: false, error: `herdr-core gave no terminal address: ${r.stdout.trim()}` };
  // run --bg alone is not on screen: focus this pane, then give the new terminal a pane to its right. The app learns
  // about a new terminal a moment later ("no running terminal" until then), so try a few times.
  const show = `herdr-app do terminal.keep --terminal ${address} --place right`;
  const app = find(ctx, "herdr-app");
  if (!app) return { ok: true, note: `started as ${address}; to see it: ${show}` };
  for (let i = 0; i < 10; i++) {
    if (i) pause(300);
    ctx.run([app, "do", "pane.focus", "--terminal", ctx.env.HC_TERMINAL_ID]);
    if (ctx.run([app, "do", "terminal.keep", "--terminal", address, "--place", "right"]).status === 0) {
      // keep focuses the new pane: give focus back, so what the person is typing stays in their pane (real-use F13).
      ctx.run([app, "do", "pane.focus", "--terminal", ctx.env.HC_TERMINAL_ID]);
      return { ok: true, note: `terminal ${address}` };
    }
  }
  return { ok: true, note: `started as ${address}; to see it: ${show}` };
}
