// The failed tests that TAP output shows, for commands whose tests print it (signature.mjs). node writes a test as a line
// "not ok 1 - name", and below it a block from "---" to "..." with where it is and what it said.
import { realpathSync } from "node:fs";
import path from "node:path";
import { failure } from "./test-reports.mjs";

const FAILED = /^( *)not ok \d+ - (?!.*\s#\s(?:TODO|SKIP)\b)(.+)$/i;
const GROUP = /^( *)# Subtest: (.+)$/;
const ERROR = /^# ((?:Uncaught )?[\w$.]*(?:Error|Exception)\b.*)$/;
const LOCATION = /^\s*location: '(.+):\d+:\d+'$/;
const INDENT = 4; // of each group

const plain = (name) => name.replaceAll("\\#", "#");

// Finds the line of the "..." that ends the block below a test's line, or that line itself when there is no block.
function blockEnds(lines) {
  const open = new Set(); // the indents without an end from here on: not looked for again
  return (at) => {
    const [, indent] = /^( *)---$/.exec(lines[at + 1] ?? "") ?? [];
    if (indent === undefined || open.has(indent)) return at;
    const end = lines.indexOf(`${indent}...`, at + 2);
    if (end < 0) open.add(indent);
    return end < 0 ? at : end;
  };
}

const real = (dir) => {
  try {
    return realpathSync(dir);
  } catch {
    return dir;
  }
};

// The file from the folder of the command, as the reports tell it. The command may have run its tests in one below.
function fileOf(location, cwd) {
  const file = path.relative(cwd, location);
  return file.startsWith("..") ? path.basename(location) : file;
}

// { rest: the lines that are not of a failed test, failures }. The block holds what a test said, which can look like
// anything: it is read for its first lines only.
export function readTap(lines, cwd) {
  const top = real(cwd);
  const blockEnd = blockEnds(lines);
  const rest = [];
  const failures = [];
  const names = []; // of the groups around a line
  let error = ""; // the last one since the block of the test before
  for (let at = 0; at < lines.length; at++) {
    const line = lines[at];
    const [, deep, group] = GROUP.exec(line) ?? [];
    if (group) names[deep.length / INDENT] = plain(group);
    error = ERROR.exec(line)?.[1] ?? error;
    const isTest = /^ *(?:not )?ok \d+/.test(line);
    const end = isTest ? blockEnd(at) : at;
    const [, indent, escaped] = FAILED.exec(line) ?? [];
    const about = lines.slice(at + 1, Math.min(end, at + 12));
    if (!escaped) rest.push(line);
    else if (!about.some((l) => l.trim() === "failureType: 'subtestsFailed'")) {
      const name = plain(escaped);
      const location = about.map((l) => LOCATION.exec(l)?.[1]).find(Boolean);
      const file = location && fileOf(location, top);
      // node tells of a file that failed outside its tests as of a test with the file's name.
      const outside = Boolean(location) && !indent && (location === name || location.endsWith(`/${name}`));
      failures.push({ ...failure(file, outside ? [] : [...names.slice(0, indent.length / INDENT), name], outside ? error : ""), shown: !location });
    }
    if (isTest) error = "";
    at = end;
  }
  return { rest, failures };
}
