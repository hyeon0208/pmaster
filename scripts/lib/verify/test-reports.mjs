// Which tests failed, read from what the test tools write for machines (exact-test-names): the file and name of a test are
// told, not guessed from the output (signature.mjs does that when there is no report). Every run of a command gets an empty
// folder of its own, named by PMX_TEST_REPORTS. Read in it: JUnit XML (*.xml), which any tool may write there, and the
// lines of failures-report.mjs (*.jsonl). Gradle writes its JUnit XML to a place of its own: only what this run wrote is read.
// The code under test writes the reports, so nothing is decided by them: they name a failure that the exit code told.
import { createHash } from "node:crypto";
import { closeSync, constants, fstatSync, globSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MAX_FILE = 16 * 1024 * 1024;
const MAX_ALL = 64 * 1024 * 1024;
const MAX_FILES = 5000;
const MAX_TEXT = 300;

// node --test with options and files only: words and quoted text, nothing that the shell would read in another way.
const PLAIN_NODE = /^node --test(?: (?:[\w./@:=+-]+(?:'[^'\n]*'|"[^"$`\\\n]*")?|'[^'\n]*'|"[^"$`\\\n]*"))+$/;
const REPORTER = pathToFileURL(path.join(import.meta.dirname, "failures-report.mjs")).href.replaceAll("'", "%27");

const SPEC = "--test-reporter=spec --test-reporter-destination=stdout";
const reporter = (url) => `--test-reporter=${url} --test-reporter-destination=stderr`;

// The script behind an "npm run <name>" when it is a plain node --test: { own: whether it names reporters }. A reporter
// without a destination of its own cannot have another beside it. NODE_OPTIONS also reaches the scripts that npm runs before
// and after this one, so there are none of them, and it names no reporter yet.
function nodeScript(command, cwd) {
  const [, name] = /^npm run ([\w:.-]+)$/.exec(command) ?? [];
  if (!name || !process.allowedNodeEnvironmentFlags.has("--test-reporter")) return null;
  if (process.env.NODE_OPTIONS?.includes("--test-reporter")) return null;
  let scripts;
  try {
    scripts = JSON.parse(readFileSync(path.join(cwd, "package.json"), "utf8")).scripts ?? {};
  } catch {
    return null;
  }
  if (scripts[`pre${name}`] || scripts[`post${name}`]) return null;
  const script = scripts[name];
  const count = (option) => script.split(option).length - 1;
  if (typeof script !== "string" || !PLAIN_NODE.test(script) || count("--test-reporter=") !== count("--test-reporter-destination=")) return null;
  return { own: script.includes("--test-reporter") };
}

// The command, and what to add to its environment, with the reporter of this verify beside node's own or those it names: for
// a plain node --test without a reporter, and for an npm script that is a plain node --test. Any other is left as it is.
export function withReporter(command, cwd) {
  if (PLAIN_NODE.test(command) && !command.includes("--test-reporter")) {
    return { command: command.replace("node --test", () => `node --test ${SPEC} ${reporter(`'${REPORTER}'`)}`), env: {} };
  }
  const script = nodeScript(command, cwd);
  if (!script) return { command, env: {} };
  const before = process.env.NODE_OPTIONS ?? "";
  const options = [before, script.own ? "" : SPEC, reporter(REPORTER)].filter(Boolean).join(" ");
  return { command, env: { NODE_OPTIONS: options, PMX_TEST_NODE_OPTIONS: before } };
}

// Without colors, links and other control sequences, in one pass over the text (docs/wiki/architecture/test-reports.md): use this one here.
export const withoutColors = (text) => text.replace(/(?:\u001b\[|\u009b)[0-?]*[ -/]*[@-~]|\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)|\u001b[ -/]+[0-~]|\u001b[0-Z\\^-~]|[\u001b\u009b]/g, "");

// One line, so a name cannot put lines of its own into progress.md or a report. A long one ends in a hash of all of it.
const oneLine = (text) => withoutColors(text).replace(/[\p{Cc}\p{Cf}\p{Z}\s]+/gu, " ").trim();
const cut = (text) => (text.length <= MAX_TEXT ? text : `${text.slice(0, MAX_TEXT).toWellFormed()}… ${createHash("sha256").update(text).digest("hex").slice(0, 8)}`);

// Without what differs on every run. Other numbers stay: "rule 1" and "rule 2" are two tests.
const sameEachRun = (name) => name
  .replace(/(?:\/private)?(?:\/var\/folders|\/var\/tmp|\/tmp)\/[^\s"'`)]+/g, "<path>")
  .replace(/\b\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?/g, "<time>")
  .replace(/\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi, "#")
  .replace(/\b(?=[a-f]*\d)[0-9a-f]{12,}\b/gi, "#");

// { name, key: the name for a signature, error, outside: the file failed outside its tests }
export function failure(where, names, error) {
  const name = oneLine([where, ...names].filter(Boolean).join(" > "));
  return { name: cut(name), key: cut(sameEachRun(name)), error: cut(oneLine(error)), outside: names.length === 0 };
}

const ENTITIES = new Map([["lt", "<"], ["gt", ">"], ["amp", "&"], ["quot", '"'], ["apos", "'"]]);
const decoded = (text) => text.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w+));/gi, (all, hex, number, name) => {
  if (name) return ENTITIES.get(name) ?? all;
  const code = hex ? parseInt(hex, 16) : Number(number);
  return code <= 0x10ffff ? String.fromCodePoint(code) : "";
});

function attributesOf(text) {
  const found = {};
  const next = /\s*([^\s=/"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
  for (let m; (m = next.exec(text)); ) found[m[1]] = decoded(m[2] ?? m[3]);
  return found;
}

// The tags of an XML text: { name, attributes: as written, opens, closes } (both for <a/>). Throws when it is cut off or no
// plain XML; a DOCTYPE is not read either.
const PASSED_OVER = [["<!--", "-->"], ["<![CDATA[", "]]>"], ["<?", "?>"]];
function* tagsOf(xml) {
  const open = [];
  // The lookahead ends the name in one place only: keep it.
  const tag = /<(\/?)([\w:.-]+)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/y;
  for (let at = xml.indexOf("<"); at >= 0; at = xml.indexOf("<", at)) {
    const [start, end] = PASSED_OVER.find(([s]) => xml.startsWith(s, at)) ?? [];
    if (start) {
      const to = xml.indexOf(end, at + start.length);
      if (to < 0) throw new Error("it is cut off");
      at = to + end.length;
      continue;
    }
    tag.lastIndex = at;
    const [all, slash, name, attributes] = tag.exec(xml) ?? [];
    if (!all) throw new Error("it is no plain XML");
    at += all.length;
    const alone = !slash && attributes.endsWith("/");
    if (slash && open.pop() !== name) throw new Error("its tags do not match");
    if (!slash && !alone) open.push(name);
    yield { name, attributes, opens: !slash, closes: Boolean(slash) || alone };
  }
  if (open.length) throw new Error("it is cut off");
}

function junitFailures(xml) {
  const failures = [];
  let test = null;
  for (const { name, attributes, opens, closes } of tagsOf(xml)) {
    if (opens && name === "testcase") test = { classname: "", name: "", ...attributesOf(attributes), said: null };
    if (opens && test && (name === "failure" || name === "error")) {
      const { message, type } = attributesOf(attributes);
      test.said ??= message ?? type ?? "";
    }
    if (!closes || name !== "testcase" || !test) continue;
    // vitest tells of a file that it could not load as of a test with the file's name.
    if (test.said !== null) failures.push(failure(test.classname, test.name === test.classname ? [] : [test.name], test.said));
    test = null;
  }
  return failures;
}

const nodeFailures = (text) => text.split("\n").filter(Boolean).map((line) => {
  const { file, names, error } = JSON.parse(line);
  return failure(String(file), names.map(String), String(error));
});

// Only a plain file: a link could lead anywhere, and reading a pipe would never end.
function readPlain(file) {
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile()) throw new Error("it is no plain file");
    if (stat.size > MAX_FILE) throw new Error("it is too large");
    return readFileSync(fd, "utf8");
  } finally {
    closeSync(fd);
  }
}

const byKey = (a, b) => (a.key < b.key ? -1 : Number(a.key > b.key));
// The failed test that stands for all of them in a signature: the first by name.
export const firstOf = (failures) => failures.toSorted(byKey)[0];

// Each failed test once, in the order of the names. A report that cannot be read is told and left out.
function failuresIn(files) {
  const found = new Map();
  let size = 0;
  if (files.length > MAX_FILES) console.error(`[verify] read only ${MAX_FILES} of ${files.length} test reports`);
  for (const file of files.slice(0, MAX_FILES)) {
    try {
      const text = readPlain(file);
      size += text.length;
      if (size > MAX_ALL) throw new Error("the reports are too large together");
      for (const f of file.endsWith(".xml") ? junitFailures(text) : nodeFailures(text)) if (!found.has(f.name)) found.set(f.name, f);
    } catch (e) {
      console.error(`[verify] could not read the test report ${path.basename(file)}: ${e.code ?? e.message}`);
    }
  }
  return [...found.values()].sort(byKey);
}

// Not through a link: the command could have put one in the folder's place.
const reportsIn = (dir) => {
  try {
    if (!lstatSync(dir).isDirectory()) return [];
    return readdirSync(dir).filter((f) => /\.(xml|jsonl)$/.test(f)).sort().map((f) => path.join(dir, f));
  } catch {
    return [];
  }
};

// The failed tests in the report folders of runs that ended elsewhere (suite-part.mjs).
export const failuresOf = (dirs) => failuresIn(dirs.flatMap(reportsIn));

// Gradle's results in a folder and up to two below it (backend/, the modules of a build).
const GRADLE_RESULTS = ["", "*/", "*/*/"].map((below) => `${below}build/test-results/*/TEST-*.xml`);
const writtenSince = (since) => (file) => {
  try {
    return statSync(file).mtimeMs >= since;
  } catch {
    return false; // gone meanwhile
  }
};
const gradleResults = (cwd, since) =>
  globSync(GRADLE_RESULTS, { cwd, exclude: (f) => ["node_modules", ".git"].includes(path.basename(f)) }).sort().map((f) => path.join(cwd, f)).filter(writtenSince(since));

const IS_GRADLE = /(?:^|[\s;&|('"/])gradlew?(?=\s|$)/;
const gradleRuns = new Set(); // the Gradle commands running now
const folders = new Set(); // the report folders in use

export function removeReports(dir) {
  folders.delete(dir);
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch (e) {
    console.error(`[verify] could not remove the test reports ${dir}: ${e.code ?? e.message}`);
  }
}

// For a verify that was told to stop.
export const removeOpenReports = () => folders.forEach(removeReports);

// The reports of one run of a command, from before it starts. end(failed) gives its failed tests and removes the folder: CI
// uploads the evidence, and a report can hold output that no log shows.
export function openReports(dir, command, cwd) {
  const since = Date.now();
  const isGradle = IS_GRADLE.test(command);
  const run = { shared: gradleRuns.size > 0 };
  if (isGradle) {
    // Two at a time may write to one folder: whose result is whose cannot be told.
    for (const other of gradleRuns) other.shared = true;
    gradleRuns.add(run);
  }
  folders.add(dir);
  let isOwn = false; // made here, so empty at the start; else there is no report and the output is read
  try {
    mkdirSync(path.dirname(dir), { recursive: true });
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir);
    isOwn = true;
  } catch {}
  return {
    end(failed) {
      gradleRuns.delete(run);
      const files = failed ? [...(isOwn ? reportsIn(dir) : []), ...(isGradle && !run.shared ? gradleResults(cwd, since) : [])] : [];
      const failures = failuresIn(files);
      removeReports(dir);
      return failures;
    },
  };
}
