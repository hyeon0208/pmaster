#!/usr/bin/env node
// scripts/pmx-status: prints statusText (status.mjs) for the project at --root, or the current folder.
import { statusText } from "./status.mjs";

const args = process.argv.slice(2);
const at = args.indexOf("--root");
const root = at >= 0 ? args[at + 1] : process.cwd();
const rest = at >= 0 ? args.filter((a, i) => i !== at && i !== at + 1) : args;
if (rest.some((a) => a !== "all")) {
  process.stderr.write("usage: scripts/pmx-status [all] [--root <dir>]\n");
  process.exit(2);
}
process.stdout.write(statusText(root, { all: rest.includes("all") }));
