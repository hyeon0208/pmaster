// The text of a task list (local-tasks): one task line and its fields, and moving a line to another section. Pure.

const ROW = /^\s*- \[[ xX]\] (T-\d+)\b/;
function rowAt(lines, id) {
  let fence = false;
  return lines.findIndex((l) => {
    if (l.startsWith("```")) fence = !fence;
    return !fence && ROW.exec(l)?.[1] === id;
  });
}
export function withField(line, key, value) {
  const re = new RegExp("\\s*->\\s*" + key + ":\\s*.*?(?=\\s*->|$)");
  if (!value) return line.replace(re, "");
  return re.test(line) ? line.replace(re, () => " -> " + key + ": " + value) : line.trimEnd() + " -> " + key + ": " + value;
}
export const withFields = (line, fields) => Object.entries(fields).reduce((l, [k, v]) => withField(l, k, v), line);

// Puts a task line into a section: a new planned task last, everything else first. The section is made when it is missing.
export function putLine(text, section, line, { last = false } = {}) {
  const lines = text.split("\n");
  const heading = (name) => lines.findIndex((l) => l.trim() === "## " + name);
  let at = heading(section);
  if (at < 0) {
    const before = heading("Completed");
    at = before < 0 ? lines.length : before;
    lines.splice(at, 0, "## " + section, "");
  }
  let end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  if (end < 0) end = lines.length;
  let fence = false;
  const rows = [];
  for (let i = at + 1; i < end; i++) {
    if (lines[i].startsWith("```")) fence = !fence;
    else if (!fence && /^\s*- \[[ xX]\] /.test(lines[i])) rows.push(i);
  }
  if (rows.length) lines.splice(last ? rows.at(-1) + 1 : rows[0], 0, line);
  else {
    let body = end;
    while (body > at + 1 && !lines[body - 1].trim()) body--;
    lines.splice(body, end - body, "", line, ...(end < lines.length ? [""] : [""]));
  }
  return lines.join("\n");
}
export function moveLine(text, id, section, change = (l) => l) {
  const lines = text.split("\n");
  const at = rowAt(lines, id);
  const [line] = lines.splice(at, 1);
  if (at > 0 && !lines[at - 1]?.trim() && !lines[at]?.trim()) lines.splice(at, 1); // no two blank lines where it was
  return putLine(lines.join("\n"), section, change(line).replace(/^(\s*- )\[[ xX]\]/, "$1[" + (section === "Completed" ? "x" : " ") + "]"));
}
export const editLine = (text, id, change) => {
  const lines = text.split("\n");
  const at = rowAt(lines, id);
  lines[at] = change(lines[at]);
  return lines.join("\n");
};
