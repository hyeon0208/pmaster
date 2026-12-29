// State and record files written by several processes at once (parallel verify runs, worktrees, hooks).
// writeAtomic: write a temp file and rename it in, so a reader never sees half a file.
// withLock / updateJson: read-modify-write under a mkdir lock, so no process loses another's change.
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function writeAtomic(file, text) {
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  try {
    writeFileSync(tmp, text);
    renameSync(tmp, file);
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e;
  }
}

export function withLock(file, fn, { tries = 1500 } = {}) {
  mkdirSync(path.dirname(file), { recursive: true });
  const lock = `${file}.lock`;
  const mark = path.join(lock, randomBytes(8).toString("hex")); // whose lock it is: another process may take one that got old
  for (let i = 0; ; i++) {
    try {
      mkdirSync(lock);
      writeFileSync(mark, "");
      break;
    } catch {
      try {
        // A write takes milliseconds: a lock older than 10s was left by a crashed process. Wait up to ~15s.
        if (Date.now() - statSync(lock).mtimeMs > 10_000) rmSync(lock, { recursive: true, force: true });
      } catch {}
      if (i > tries) throw new Error(`could not lock ${lock}`);
      sleep(10);
    }
  }
  try {
    return fn();
  } finally {
    if (existsSync(mark)) rmSync(lock, { recursive: true, force: true });
  }
}

// fn gets the parsed JSON (undefined when the file is missing or unreadable) and returns the new value.
export function updateJson(file, fn) {
  return withLock(file, () => {
    let cur;
    try {
      cur = JSON.parse(readFileSync(file, "utf8"));
    } catch {}
    const next = fn(cur);
    writeAtomic(file, `${JSON.stringify(next, null, 2)}\n`);
    return next;
  });
}
