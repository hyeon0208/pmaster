#!/usr/bin/env node
// oss-docs O3: tracked files must not hold personal paths (macOS or Linux home folders, a work folder under ~) or the names listed
// in the gitignored .pmaster/private-names.txt. pmaster-only (PMASTER_ONLY): new projects do not get it.
// Usage: node scripts/check-private.mjs [root]
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? ".");
// A home path starts the path or follows file:// (not "src/pages/home/x") and names a real folder (not "<name>").
const PATHS = [/(^|[^\w.\/-]|file:\/\/)\/(Users|home)\/[\w.-]+/, /~\/work\b/];
const namesFile = path.join(root, ".pmaster", "private-names.txt");
const names = existsSync(namesFile)
  ? readFileSync(namesFile, "utf8").split("\n").map((l) => l.trim().toLowerCase()).filter((l) => l && !l.startsWith("#"))
  : [];

const ls = spawnSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" });
if (ls.status !== 0) {
  console.error(`check-private: git ls-files failed in ${root}: ${ls.stderr.trim()}`);
  process.exit(2);
}
const hits = [];
for (const rel of ls.stdout.split("\0").filter(Boolean)) {
  const file = path.join(root, rel);
  if (!existsSync(file)) continue;
  const buf = readFileSync(file);
  if (buf.includes(0)) continue; // binary
  buf.toString("utf8").split("\n").forEach((line, i) => {
    const low = line.toLowerCase();
    if (PATHS.some((re) => re.test(line)) || names.some((n) => low.includes(n))) hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 120)}`);
  });
}
if (hits.length) {
  console.error(`check-private: ${hits.length} line(s) in tracked files hold a personal path or a private name:`);
  for (const h of hits) console.error(`  ${h}`);
  console.error("Replace each with a relative path or a <placeholder>.");
  process.exit(1);
}
console.log(`check-private: no personal paths${names.length ? ` or private names (${names.length} listed)` : ""} in tracked files`);
