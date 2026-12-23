// Judging tools fixed at the start of a run (intent 4): the checkers and check commands, the merge conditions and the
// hooks are copied outside the project and used until the end, so a pull request that edits scripts/ or .claude/
// cannot loosen the judging of its own merge. The gate compares the copy's hash right before each merge.
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

// The project's hook commands call ${CLAUDE_PROJECT_DIR}/scripts/...; the frozen settings call the copy instead.
export function frozenSettings(settingsText, frozenDir) {
  const s = JSON.parse(settingsText);
  const scripts = path.join(frozenDir, "scripts");
  const rewrite = (cmd) => cmd.replace(/"?\$\{?CLAUDE_PROJECT_DIR\}?\/scripts\/([^"\s]*)"?/g, (_, rest) => JSON.stringify(path.join(scripts, rest)));
  for (const groups of Object.values(s.hooks ?? {})) {
    for (const g of groups) for (const h of g.hooks ?? []) if (typeof h.command === "string") h.command = rewrite(h.command);
  }
  return s;
}

// Everything below dir but its folders, by path. A link is listed as a link and never followed.
function entries(dir, rel = "") {
  return readdirSync(path.join(dir, rel)).sort().flatMap((name) => {
    const file = rel ? `${rel}/${name}` : name;
    const s = lstatSync(path.join(dir, file));
    return s.isDirectory() ? entries(dir, file) : [{ file, plain: s.isFile() }];
  });
}

// A link (or anything else that is no plain file) changes the hash, also when it leads to the same content: node loads
// what a linked script imports from where the link points, and nothing there is hashed. The length keeps one file from
// holding the name and the text of the next.
export function hashDir(dir) {
  const h = createHash("sha256").update(lstatSync(dir).isDirectory() ? "" : "not a folder\0");
  for (const { file, plain } of entries(dir)) {
    const body = plain ? readFileSync(path.join(dir, file)) : "";
    h.update(`${file}\0${plain ? body.length : "not a file"}\0`).update(body);
  }
  return h.digest("hex");
}

function readOnly(dir) {
  for (const { file } of entries(dir)) {
    const p = path.join(dir, file);
    chmodSync(p, statSync(p).mode & 0o555);
  }
}

// Copies scripts/ (what links point to, not the links), the hooks (rewritten), the package.json scripts and
// workflow.config.json into dest and makes the copy read-only. Returns the hash recorded in run.json. (Acceptance
// criteria are fixed per task when its plan is approved: see gate.mjs.)
export function freeze(root, dest) {
  mkdirSync(dest, { recursive: true });
  cpSync(path.join(root, "scripts"), path.join(dest, "scripts"), { recursive: true, dereference: true, filter: (src) => path.basename(src) !== "node_modules" });
  const settings = path.join(root, ".claude", "settings.json");
  if (existsSync(settings)) writeFileSync(path.join(dest, "settings.json"), `${JSON.stringify(frozenSettings(readFileSync(settings, "utf8"), dest), null, 2)}\n`);
  const pkg = path.join(root, "package.json");
  const scripts = existsSync(pkg) ? JSON.parse(readFileSync(pkg, "utf8")).scripts ?? {} : {};
  writeFileSync(path.join(dest, "package-scripts.json"), `${JSON.stringify(scripts, null, 2)}\n`);
  for (const f of ["workflow.config.json", "workflow.schema.json"]) if (existsSync(path.join(root, f))) cpSync(path.join(root, f), path.join(dest, f), { dereference: true });
  readOnly(dest);
  return hashDir(dest);
}
