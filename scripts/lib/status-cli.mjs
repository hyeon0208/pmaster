#!/usr/bin/env node
// scripts/pmx-status: prints statusText (status.mjs) for the project at --root, or the current folder.
// "judge-key <feature>" prints what pmx-run 5 records in the judge line (judgeKey); "resume" prints the note the prompt
// hook adds on "이어서 해줘" (pmx-run Resume runs it when the hook did not recognize the words).
import { judgeKey, resumeContext, statusText } from "./status.mjs";

const usage = () => {
  process.stderr.write("usage: scripts/pmx-status [all] [--root <dir>]\n       scripts/pmx-status judge-key <feature> [--root <dir>]\n       scripts/pmx-status resume [--root <dir>]\n");
  process.exit(2);
};
const args = process.argv.slice(2);
const at = args.indexOf("--root");
if (at >= 0 && (!args[at + 1] || args[at + 1].startsWith("--"))) usage();
const root = at >= 0 ? args[at + 1] : process.cwd();
const rest = at >= 0 ? args.filter((a, i) => i !== at && i !== at + 1) : args;
if (rest[0] === "judge-key") {
  if (rest.length !== 2 || !/^[a-z0-9][a-z0-9-]*$/.test(rest[1])) usage();
  const key = judgeKey(root, rest[1]);
  if (!key) {
    process.stderr.write("pmx-status: no commit here (git rev-parse HEAD failed)\n");
    process.exit(1);
  }
  process.stdout.write(`${key}\n`);
} else if (rest[0] === "resume") {
  if (rest.length !== 1) usage();
  process.stdout.write(`${resumeContext(root)}\n`);
} else {
  if (rest.some((a) => a !== "all")) usage();
  process.stdout.write(statusText(root, { all: rest.includes("all") }));
}
