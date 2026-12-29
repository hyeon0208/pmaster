// The /pmx-status prompt (resume-and-list), in one place: stage-line.mjs answers it, and auto/hook.mjs must know the
// prompt was blocked (its context is dropped). Returns { all } for exactly "/pmx-status" or "/pmx-status all", else null. Codex takes no
// unknown word after a /, so $pmx-status is the same there.
export function statusCommand(prompt) {
  const m = String(prompt ?? "").trim().match(/^[/$]pmx-status(?:\s+(all))?$/);
  return m ? { all: !!m[1] } : null;
}
