// What a patch of Codex's apply_patch tool changes (codex-basic-flow). Format: "*** Begin Patch", then a part per file
// ("*** Add File: x", "*** Update File: x" with an optional "*** Move to: y", "*** Delete File: x"), "*** End Patch".
const PART = /^\*\*\* (Add|Update|Delete) File: ([^]+)$/;
const MOVE = /^\*\*\* Move to: ([^]+)$/;
const HIDDEN_MARK = /\*\*\* ((Add|Update|Delete) File|Move to):/;
// Codex also takes U+0085 for a blank, which trim() leaves.
const bare = (line) => line.replace(/^[\s\u0085]+|[\s\u0085]+$/g, "");

// [{ kind: "Add" | "Update" | "Delete", file, to, hunks: [{ lines, removed }] }], lines being what a hunk leaves in the
// file; null when it is not a patch this can read. Codex takes blanks around the marks, so they do not count here either: a
// line of text that looks like a mark names one file too many, never one too few. A mark behind anything else is not read.
export function parsePatch(text) {
  const lines = String(text ?? "").split("\n");
  if (!lines.some((l) => bare(l) === "*** Begin Patch")) return null;
  const parts = [];
  for (const line of lines) {
    const [, kind, file] = PART.exec(bare(line)) ?? [];
    const to = MOVE.exec(bare(line))?.[1];
    const part = parts.at(-1);
    if (kind) parts.push({ kind, file, to: null, hunks: [{ lines: [], removed: [] }] });
    else if (to && !part) return null;
    else if (to) part.to = to;
    else if (!/^[ +-]/.test(line) && HIDDEN_MARK.test(line)) return null;
    else if (part && line.startsWith("@@")) part.hunks.push({ lines: [], removed: [] });
    else if (part && line.startsWith("-")) part.hunks.at(-1).removed.push(line.slice(1));
    else if (part && /^[ +]/.test(line)) part.hunks.at(-1).lines.push(line.slice(1));
  }
  return parts.length ? parts : null;
}

// Every path the patch writes, moves away or deletes.
export const pathsOf = (parts) => parts.flatMap((p) => (p.to ? [p.file, p.to] : [p.file]));
