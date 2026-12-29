// An acceptance item that only names tests of the suite verify has just run (root-test-scripts) takes the suite's result
// instead of running them again (ci-speed). Only a sure pass is taken over: whatever is not plainly one is run as usual,
// so this can never turn a failure, a skipped test or a name that matches nothing into a pass.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";

export const SUITE = "root-test-scripts";

// What says that a test passed: the command, npm's settings for it and the reporter. CI's "Verify (base checks)" runs the
// base's verify over a pull request's files, so a change that touches one of these could write its own passes: then every
// item is run.
export const SAYS = ["package.json", ".npmrc", "scripts/lib/verify/suite-report.mjs"];
export const saysItself = (changed) => changed.some((f) => SAYS.includes(f));

// Exactly `node --test [--test-name-pattern '<regex>'] <file>.test.mjs ...`: no other option, variable, pipe or shell syntax.
const PLAIN = /^node --test(?: --test-name-pattern(?: |=)(?:'([^']*)'|"([^"$`\\]*)"))?((?: [\w.][\w./-]*\.test\.[cm]?js)+)$/;

const real = (f) => { try { return realpathSync(f); } catch { return path.resolve(f); } };

// What the suite's reporter wrote: file -> [{ name, pass }]. null when there is nothing to go by.
export function readSuite(file) {
  try {
    const tests = new Map();
    for (const line of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
      const t = JSON.parse(line);
      const key = real(t.file);
      tests.set(key, [...(tests.get(key) ?? []), t]);
    }
    return tests.size ? tests : null;
  } catch {
    return null;
  }
}

// The tests of a file. node tells of a file without a test as if the file were a test that passed: that is none.
export const testsOf = (suite, file) => (suite?.get(file) ?? []).filter((t) => path.basename(t.name) !== path.basename(file));

// Did the suite run and pass every test this command names, at least one in each file?
export function passedInSuite(command, root, suite) {
  const m = suite && PLAIN.exec(command);
  if (!m) return false;
  const pattern = m[1] ?? m[2];
  let named = () => true;
  if (pattern !== undefined) {
    if (!pattern || pattern.startsWith("/")) return false; // node reads /…/flags in its own way
    try {
      const re = new RegExp(pattern);
      named = (t) => re.test(t.name);
    } catch {
      return false;
    }
  }
  return m[3].trim().split(" ").every((f) => {
    if (!existsSync(path.join(root, f))) return false; // the tests can write to the list too
    // The second file of a long one may have run half of its tests (testInTwo in scripts/test/side-by-side.mjs). Each of the
    // two has to have run something: where the first runs them all, the second has a test that says so.
    const second = f.replace(/(\.test\.[cm]?js)$/, "-2$1");
    const ran = [f, ...(existsSync(path.join(root, second)) ? [second] : [])].map((one) => testsOf(suite, real(path.join(root, one))));
    if (ran.some((tests) => !tests.length)) return false;
    const tests = ran.flat().filter(named);
    return tests.length > 0 && tests.every((t) => t.pass === true);
  });
}
