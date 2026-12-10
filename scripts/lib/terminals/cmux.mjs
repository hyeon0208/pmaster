// cmux: a new workspace in the worktree. --command is typed into its interactive shell, which stays after claude
// ends; closeWhenDone adds `exit`. Built from the cmux CLI docs (new-workspace --name --cwd --command), not yet run
// against a real cmux.
export const name = "cmux";
export const order = 30;
export const detect = (env) => Boolean(env.CMUX_WORKSPACE_ID);

export function open(ctx) {
  const cmux = ctx.which("cmux");
  if (!cmux) return { ok: false, error: "cmux not found on PATH" };
  const script = ctx.closeWhenDone ? `${ctx.line}; exit` : ctx.line;
  const r = ctx.run([cmux, "new-workspace", "--name", ctx.title, "--cwd", ctx.cwd, "--command", script]);
  return r.status === 0 ? { ok: true } : { ok: false, error: r.stderr.trim() || `cmux exited ${r.status}` };
}
