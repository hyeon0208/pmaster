// Failure signature: the check or acceptance name plus the first error line with numbers, paths and hashes removed.
// Two runs failing the same way get the same signature, so repeated failures can be counted (agent-flow AF8).
export function signature(name, output = "") {
  const line = output.split("\n").map((l) => l.trim()).find((l) => l && !/^(\[|>|-{3,})/.test(l)) ?? "";
  const norm = line
    .replace(/[0-9a-f]{7,}/gi, "#")
    .replace(/(?:[\w.-]+\/)+[\w.-]+/g, "<path>")
    .replace(/\d+/g, "N")
    .slice(0, 160);
  return `${name}: ${norm}`;
}
