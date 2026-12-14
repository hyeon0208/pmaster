// tmux: a new window in the current session. Without closeWhenDone the window falls back to a shell when claude ends.
export const name = "tmux";
export const order = 10; // checked first: inside Herdr or cmux, a tmux session is the innermost terminal
export const detect = (env) => Boolean(env.TMUX);

export function open(ctx) {
  const tmux = ctx.which("tmux");
  if (!tmux) return { ok: false, error: "tmux not found on PATH" };
  const script = ctx.closeWhenDone ? ctx.line : `${ctx.line}; exec "\${SHELL:-/bin/sh}"`;
  // -d: open the window without switching to it, so the person's typing stays where it was (real-use F13).
  const r = ctx.run([tmux, "new-window", "-d", "-c", ctx.cwd, "-n", ctx.title, script]);
  return r.status === 0 ? { ok: true } : { ok: false, error: r.stderr.trim() || `tmux exited ${r.status}` };
}
