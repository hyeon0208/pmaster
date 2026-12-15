// Evidence of verify runs: .pmaster/evidence/<feature>/<run>/ (result.json and logs). Each run writes only its own
// folder, so parallel runs never overwrite each other. The same-failure count is read back from these results, and old
// runs are pruned here.
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";

const DAY = 24 * 3600 * 1000;
export const KEEP = 5; // newest runs kept per feature (at least maxSameFailure, so the count can be read back)
export const MAX_AGE_DAYS = 30;
const FRESH_MS = 10 * 60 * 1000; // a folder changed this recently may belong to a run still going

export const evidenceDir = (root, feature) => path.join(root, ".pmaster", "evidence", feature);

// A new run folder: YYYYMMDD-HHMMSS-mmm-<4 hex>. Name order is time order; made without recursive, so a clash retries.
export function newRunDir(root, feature, now = new Date()) {
  const base = evidenceDir(root, feature);
  mkdirSync(base, { recursive: true });
  const stamp = now.toISOString().replace(/[-:]/g, "").replace("T", "-").replace(".", "-").slice(0, 19);
  for (let i = 0; ; i++) {
    const dir = path.join(base, `${stamp}-${randomBytes(2).toString("hex")}`);
    try {
      mkdirSync(dir);
      return dir;
    } catch (e) {
      if (e.code !== "EEXIST" || i > 20) throw e;
    }
  }
}

// Earlier runs of the feature with a readable result.json, oldest first. A missing or broken result.json is skipped.
export function priorRuns(root, feature, current) {
  const base = evidenceDir(root, feature);
  let names = [];
  try {
    names = readdirSync(base).sort();
  } catch {
    return [];
  }
  return names.filter((n) => path.join(base, n) !== current).flatMap((n) => {
    try {
      const r = JSON.parse(readFileSync(path.join(base, n, "result.json"), "utf8"));
      return r && typeof r === "object" && typeof r.verdict === "string" ? [r] : [];
    } catch {
      return [];
    }
  });
}

const passedOf = (r) => (typeof r.passed === "number" ? r.passed : (r.acceptance ?? []).filter((a) => a.status === "pass").length);

// Same-failure count (agent-flow AF8) for each signature of the last run: how many runs in a row, ending with it,
// failed with that signature. A VERIFIED run ends the row. A run where more acceptance items pass than in any run since
// the last VERIFIED on the same branch and merge-base starts it again (items are implemented one by one).
export function sameFailureCounts(runs) {
  let best = null;
  let prev = null;
  const progress = runs.map((r) => {
    if (prev && (prev.branch !== r.branch || prev.mergeBase !== r.mergeBase)) best = null;
    const passed = passedOf(r);
    const p = best !== null && passed > best;
    best = r.verdict === "VERIFIED" ? passed : Math.max(best ?? 0, passed);
    prev = r;
    return p;
  });
  const last = runs.at(-1);
  const counts = {};
  if (!last || last.verdict === "VERIFIED") return counts;
  for (const sig of new Set(last.signatures ?? [])) {
    let n = 0;
    for (let i = runs.length - 1; i >= 0; i--) {
      if (runs[i].verdict === "VERIFIED" || !(runs[i].signatures ?? []).includes(sig)) break;
      n++;
      if (progress[i]) break;
    }
    counts[sig] = n;
  }
  return counts;
}

// Keep per feature the newest `keep` runs, the newest `keep` other folders and the last VERIFIED run; drop the rest,
// and anything older than 30 days
// except that last VERIFIED run. The current run, and folders without a result.json changed in the last 10 minutes
// (a run still going, screenshots being taken), are never dropped.
export function prune(root, { keep = KEEP, current, now = Date.now() } = {}) {
  const top = path.join(root, ".pmaster", "evidence");
  let features = [];
  try {
    features = readdirSync(top, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return;
  }
  for (const f of features) {
    const base = path.join(top, f);
    const names = readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    const verdict = (n) => {
      try {
        return JSON.parse(readFileSync(path.join(base, n, "result.json"), "utf8")).verdict;
      } catch {
        return null;
      }
    };
    const lastPass = names.findLast((n) => verdict(n) === "VERIFIED");
    // Runs (a readable result.json) and other folders (screenshots, anything else) are counted apart, so other folders
    // never push runs out (the same-failure count reads the runs back).
    const runs = names.filter((n) => verdict(n) !== null);
    const others = names.filter((n) => verdict(n) === null);
    const newest = new Set([...runs.slice(-keep), ...others.slice(-keep)]);
    for (const n of names) {
      const dir = path.join(base, n);
      if (n === lastPass || dir === current) continue;
      let mtime;
      try {
        mtime = statSync(dir).mtimeMs;
      } catch {
        continue;
      }
      if (now - mtime < FRESH_MS && verdict(n) === null) continue;
      if (!newest.has(n) || now - mtime > MAX_AGE_DAYS * DAY) rmSync(dir, { recursive: true, force: true });
    }
    try {
      if (!readdirSync(base).length) rmSync(base, { recursive: true, force: true });
    } catch {}
  }
}

// Files of earlier versions, no longer used: removed so they cannot be mistaken for live state.
export function removeOldState(root) {
  const f = path.join(root, ".pmaster", "state", "attempts.json");
  if (existsSync(f)) rmSync(f, { force: true });
}
